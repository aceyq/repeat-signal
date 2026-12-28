/**
 * Plays the whole site in a real browser and checks what is on the screen.
 *
 *   npm run build && npx next start -p 3100      in one terminal
 *   npm run test:story                           in another
 *
 * Needs Playwright (`npx playwright install chromium`), or CHROME=/path/to/chrome.
 * SHOTS=folder saves a picture of every scene.
 */
import { createHash } from "node:crypto";
import { chromium } from "playwright";

const URL = process.env.URL ?? "http://localhost:3100";
const SHOTS = process.env.SHOTS;
const SIZES = [[1920, 1080], [1536, 864], [1440, 900], [1440, 810], [1366, 768], [1280, 800], [1280, 720], [1024, 768], [390, 844], [375, 812], [390, 660], [1440, 620]];
const SCENES = ["start", "call-1", "call-2", "roommate", "call-3", "visit-1", "call-4", "visit-2", "cell", "calls-5-6", "visit-3", "end", "review"];
const RECORD = ["account", "record", "one", "all", "repeats", "inspect", "title"];
const CLOCK = { "call-1": "8:37 p.m.", "call-2": "9:14 p.m.", roommate: "9:19 p.m.", "call-3": "9:33 p.m.", "visit-1": "9:33 p.m.", "call-4": "10:10 p.m.", "visit-2": "10:20 p.m.", cell: "3:41 a.m.", "calls-5-6": "4:00 a.m.", "visit-3": "4:00 a.m.", end: "4:55 a.m." };
const OUTCOME = "shot her";

let passed = 0;
const failures = [];
const check = (ok, what) => (ok ? passed++ : failures.push(what));

/** Everything a scene has to satisfy, read from the rendered page. */
async function inspect(page, want, reached, where) {
  const got = await page.evaluate(() => {
    const intro = document.querySelector(".intro");
    const box = (el) => el && el.getBoundingClientRect();
    const region = (n) => box(intro.querySelector(`[data-region=${n}]`));
    const text = [];
    const walk = document.createTreeWalker(intro.querySelector("[data-region=scene]"), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      if (!walk.currentNode.data.trim() || walk.currentNode.parentElement.closest(".sr-only")) continue;
      const range = document.createRange();
      range.selectNodeContents(walk.currentNode);
      for (const r of range.getClientRects()) if (r.width > 1) text.push(r);
    }
    const marks = [...new Set([...intro.querySelectorAll("[data-timeline] [data-event]")].map((e) => e.dataset.event))];
    return {
      scene: intro.dataset.scene,
      primary: intro.querySelectorAll("[data-primary-scene]").length,
      story: intro.querySelector("[data-region=scene]").innerText,
      time: intro.querySelector("[data-time]")?.dataset.time ?? null,
      clock: intro.querySelector("[data-time] .tabular-nums")?.innerText ?? null,
      marks,
      current: [...new Set([...intro.querySelectorAll("[data-timeline] button[data-event][aria-current=step]")].map((e) => e.dataset.event))],
      top: Math.min(...text.map((r) => r.top)),
      bottom: Math.max(...text.map((r) => r.bottom)),
      left: Math.min(...text.map((r) => r.left)),
      right: Math.max(...text.map((r) => r.right)),
      header: box(document.querySelector("header")).bottom,
      context: region("context").bottom,
      timeline: region("timeline"),
      controls: region("controls"),
      next: box(intro.querySelector("[data-action=next]")),
      wide: document.documentElement.scrollWidth - innerWidth,
      width: innerWidth,
      height: innerHeight,
      scroll: scrollY,
    };
  });
  const at = `${where} ${want}`;
  check(got.scene === want, `${at}: showing ${got.scene}`);
  check(got.primary === 1, `${at}: ${got.primary} primary scenes in the page`);
  check((got.time ?? null) === (CLOCK[want] ?? null), `${at}: clock says ${got.time}`);
  if (CLOCK[want]) check(CLOCK[want].startsWith(got.clock), `${at}: digits say ${got.clock}`);
  if (SCENES.indexOf(want) < SCENES.indexOf("end")) check(!got.story.includes(OUTCOME), `${at}: the outcome is visible early`);
  if (SCENES.indexOf(want) <= SCENES.indexOf("review")) {
    const due = SCENES.slice(1, Math.min(SCENES.indexOf("end"), reached) + 1).sort().join();
    check(got.marks.sort().join() === due, `${at}: timeline shows ${got.marks}`);
    check(got.current.join() === (CLOCK[want] ? want : ""), `${at}: active mark is ${got.current}`);
    check(got.bottom <= got.timeline.top + 1, `${at}: text runs ${Math.round(got.bottom - got.timeline.top)}px into the timeline`);
  }
  check(got.scroll > 0 || got.top >= got.header - 1, `${at}: text is under the menu`);
  check(got.top >= got.context - 1, `${at}: text overlaps the progress row`);
  check(got.left >= 0 && got.right <= got.width + 1, `${at}: text leaves the side of the screen`);
  check(got.wide <= 0, `${at}: page is ${got.wide}px too wide`);
  check(got.next.top >= 0 && got.next.bottom <= got.height, `${at}: main button is off screen`);
  return got;
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : {});
const errors = [];
async function open(width, height, options = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 160)));
  await page.goto(URL);
  await page.waitForLoadState("networkidle");
  return page;
}
const next = (page) => page.click("[data-action=next]");
const settle = (page) => page.waitForTimeout(900);

for (const [w, h] of SIZES) {
  const page = await open(w, h);
  const tall = [];
  for (let i = 0; i < SCENES.length; i++) {
    if (i) await next(page);
    await page.waitForTimeout(900);
    const got = await inspect(page, SCENES[i], i, `${w}x${h}`);
    const extra = Math.round((await page.evaluate(() => document.querySelector(".intro").offsetHeight)) - h);
    if (extra > 2) tall.push(`${SCENES[i]} +${extra}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${w}x${h}-${String(i).padStart(2, "0")}-${got.scene}.png` });
  }
  await next(page);
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => Math.abs(document.getElementById("knew").getBoundingClientRect().top) < 120), `${w}x${h}: the last button doesn't reach the next chapter`);
  console.log(`${w}x${h}`, tall.length ? `taller than the screen, so it scrolls: ${tall.join(", ")}` : "every scene fits the screen");
  await page.context().close();
}

{
  const page = await open(1440, 810);
  for (let i = 0; i < 9; i++) await next(page);
  await settle(page);
  await page.click("[data-action=back]");
  await settle(page);
  await inspect(page, "cell", 9, "after Back");
  await page.click("button[data-event=call-2]");
  await settle(page);
  await inspect(page, "call-2", 9, "after choosing a mark");
  await page.click("button[data-event=roommate]");
  await settle(page);
  await inspect(page, "roommate", 9, "after choosing its neighbor");
  await page.click("[data-action=return]");
  await settle(page);
  await inspect(page, "calls-5-6", 9, "after Return");

  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page);
  await inspect(page, "calls-5-6", 9, "resized to a phone");
  await page.setViewportSize({ width: 1280, height: 720 });
  await settle(page);
  await inspect(page, "calls-5-6", 9, "resized back");

  await page.evaluate(() => { for (let i = 0; i < 60; i++) document.querySelector("[data-action=back]")?.click(); });
  await settle(page);
  await inspect(page, "start", 9, "60 fast clicks back");
  for (let i = 0; i < 6; i++) { await next(page); await page.click("[data-action=back]"); }
  await next(page);
  await settle(page);
  await inspect(page, "call-1", 9, "alternating forward and back");
  await page.evaluate(() => { for (let i = 0; i < 11; i++) document.querySelector("[data-action=next]").click(); });
  await settle(page);
  await inspect(page, "review", 12, "11 clicks at once");
  await page.click("[data-action=replay]");
  await settle(page);
  await inspect(page, "start", 0, "replay");
  await next(page);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await settle(page);
  await inspect(page, "start", 0, "refresh");
  await page.click("text=Skip the account");
  await page.waitForTimeout(1400);
  check(await page.evaluate(() => Math.abs(document.getElementById("knew").getBoundingClientRect().top) < 120), "Skip doesn't reach the next chapter");
  await page.context().close();
}
{
  const page = await open(1440, 810);
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await settle(page);
  await inspect(page, "roommate", 4, "arrow keys");
  await page.focus("button[data-event=call-1]");
  await page.keyboard.press("Enter");
  await settle(page);
  await inspect(page, "call-1", 4, "Enter on a mark");
  await page.context().close();
}
{
  const page = await open(390, 844, { hasTouch: true, isMobile: true });
  for (let i = 0; i < 6; i++) { await page.tap("[data-action=next]"); await page.waitForTimeout(120); }
  await settle(page);
  await page.tap("[data-timeline] ol button >> nth=1");
  await settle(page);
  await inspect(page, "call-2", 6, "touch");
  const small = await page.evaluate(() => [...document.querySelectorAll("[data-timeline] ol button, [data-region=controls] button")].filter((b) => b.offsetHeight < 44 || b.offsetWidth < 28).length);
  check(small === 0, `touch: ${small} buttons are too small to tap`);
  await page.context().close();
}
{
  const page = await open(1366, 768, { reducedMotion: "reduce" });
  for (let i = 0; i < SCENES.length; i++) {
    if (i) await next(page);
    await page.waitForTimeout(80);
    await inspect(page, SCENES[i], i, "reduced motion");
  }
  await page.context().close();
}
{
  // The fault of December 26: the page must still show one scene if its stylesheet is out of date.
  const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
  const page = await context.newPage();
  await page.route("**/*.css", (route) => route.abort());
  await page.goto(URL);
  await page.waitForLoadState("networkidle");
  await next(page);
  const text = await page.innerText(".intro [data-region=scene]");
  check(text.includes("She has asked him to leave") && !text.includes(OUTCOME) && !text.includes("escalating"), "without a stylesheet: more than one scene shows");
  check((await page.locator("[data-primary-scene]").count()) === 1, "without a stylesheet: extra scenes in the page");
  await context.close();
}
{
  // Larger text: the layout grows and scrolls instead of overlapping.
  const page = await open(1440, 810);
  await page.addStyleTag({ content: "html{font-size:150%}" });
  for (let i = 0; i < SCENES.length; i++) {
    if (i) await next(page);
    await settle(page);
    await inspect(page, SCENES[i], i, "text at 150%");
  }
  await page.context().close();
}
// The chapters after the opening. Each interaction is worked the way a reader would, and its numbers are checked.
// The names are stored as hashes so that this file doesn't name them either.
const NAMED = new Set(["72995f1052d5", "5495e080b44b", "391f352db621"]);
const NAMES = { test: (s) => s.toLowerCase().split(/[^a-z]+/).some((w) => NAMED.has(createHash("sha256").update(w).digest("hex").slice(0, 12))) };
const at = (page, id) => page.evaluate((x) => document.getElementById(x).scrollIntoView({ behavior: "instant" }), id).then(() => page.waitForTimeout(250));
const words = (page, sel) => page.locator(sel).innerText();
async function sound(page, where) {
  const got = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, text: document.querySelector(".story").innerText }));
  check(got.wide <= 0, `${where}: page is ${got.wide}px too wide`);
  check(!NAMES.test(got.text), `${where}: names a person`);
  check(!/NaN|undefined|Infinity/.test(got.text), `${where}: a number is missing`);
}
async function sweep(page, sel, points, touch) {
  await page.locator(sel).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(150);
  const b = await page.locator(sel).boundingBox();
  const spot = ([x, y]) => [b.x + b.width * x, b.y + b.height * y];
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: spot(p)[0], y: spot(p)[1] }] : [] });
    await send("touchStart", points[0]);
    for (const p of points.slice(1)) await send("touchMove", p);
    await send("touchEnd");
  } else {
    await page.mouse.move(...spot(points[0]));
    await page.mouse.down();
    for (const p of points.slice(1)) await page.mouse.move(...spot(p), { steps: 6 });
    await page.mouse.up();
  }
}
const VIEWS = [[1920, 1080, {}], [1440, 810, {}], [1280, 640, {}], [1024, 768, {}], [390, 844, { hasTouch: true, isMobile: true }], [360, 640, { reducedMotion: "reduce" }]];
for (const [w, h, options] of VIEWS) {
  const page = await open(w, h, options);
  const where = (x) => `${w}x${h} ${x}`;
  const touch = Boolean(options.hasTouch);

  await at(page, "knew");
  for (const [visit, line] of [[0, "two of the five"], [1, "three of the six"], [2, "three of the eight"]]) {
    await page.click(`[data-visit="${visit}"]`);
    check((await words(page, "#knew")).includes(line), where(`board visit ${visit}: should say ${line}`));
  }
  await page.click("[data-holder=dispatch]");
  check((await words(page, "#knew")).includes("three of the eight"), where("board: 911 view is wrong"));
  check(!(await words(page, "#knew")).includes("saw him with a gun"), where("board: 911 view shows what only a roommate knew"));
  await page.click("[data-view=now]");
  check((await words(page, "#knew")).includes("saw him with a gun"), where("board: retrospect hides a piece"));
  await page.click("[data-view=together]");
  await page.waitForTimeout(800);
  const spill = await page.evaluate(() => { const cards = [...document.querySelectorAll("[data-card]")].filter((c) => c.getAttribute("aria-hidden") !== "true").map((c) => c.getBoundingClientRect()).sort((a, b) => a.top - b.top); return cards.filter((c, i) => i && c.top < cards[i - 1].bottom - 1).length; });
  check(spill === 0, where(`board together: ${spill} rows overlap`));

  await at(page, "year");
  await page.click("[data-flag=gun]");
  check((await words(page, "#year")).includes("aimed a gun"), where("year: choosing a flag shows nothing"));
  if (!touch) {
    await sweep(page, "[data-year]", [[0.58, 0.9], [0.75, 0.9]]);
    check(/\d+ calls in \d+ days/.test(await words(page, "#year")), where("year: dragging doesn't count calls"));
  }
  await page.click("#year [data-action=reset]");

  await at(page, "reviews");
  const total = async () => (await page.locator("#reviews [data-group]").evaluateAll((g) => g.map((x) => Number(x.innerText.match(/(\d+)\s*$/)?.[1] ?? 0)))).reduce((a, b) => a + b, 0);
  for (const lens of ["who", "count", "mix", "gaps"]) {
    await page.click(`[data-lens=${lens}]`);
    await page.waitForTimeout(100);
    check((await total()) === 453, where(`field ${lens}: groups hold ${await total()} reviews, not 453`));
  }
  await page.click("[data-lens=count]");
  await page.click("[data-service='0']");
  check((await words(page, "[data-group='1']")).includes("58 of 74"), where("field: police alone should be 58 of 74"));
  await page.click("[data-group='1']");
  check((await words(page, "[data-service='0']")).replace(/\s+/g, " ").includes("58 of 74"), where("field: selecting a group doesn't change the denominator"));
  await page.click("[data-lens=advice]");
  check(await page.getByText("Draw my guess").isVisible(), where("field: the advice is shown before the guess is offered"));
  check(!(await words(page, "#reviews")).includes("88%"), where("field: the answer leaks before the guess"));

  await at(page, "draw");
  await sweep(page, "[data-chart]", [[0.35, 0.45], [0.6, 0.42], [0.9, 0.36]], touch);
  const drawn = await page.locator("[data-chart] [role=slider]").evaluateAll((e) => e.map((x) => x.getAttribute("aria-valuetext")));
  check(drawn.every((v) => /percent/.test(v)), where(`draw: one sweep set ${drawn}`));
  await page.click("[data-action=reveal]");
  await page.waitForTimeout(1000);
  const chart = await words(page, "#draw");
  for (const n of ["70%", "71%", "88%", "180 reviews".replace("180 reviews", w < 640 ? "n=180" : "180 reviews")]) check((await page.locator("[data-chart] svg").textContent()).includes(n), where(`draw: ${n} is missing`));
  check(/You expected|You ended/.test(chart), where("draw: says nothing about the reader's line"));
  await page.click("[data-compare=length]");
  check((await words(page, "#draw")).includes("41% (35 of 85) to 78% (18 of 23)"), where("draw: wrong figures for similar length"));

  await at(page, "reviews");
  for (const [g, t] of [["s0", "51%, 91 of 180"], ["s1", "70%, 52 of 74"], ["s2", "71%, 40 of 56"], ["s3", "88%, 123 of 140"]]) check((await words(page, `[data-group=${g}]`)).includes(t), where(`field advice ${g}: should be ${t}`));
  await page.selectOption("[data-length]", "1");
  check((await words(page, "[data-group=s3]")).includes("78%, 18 of 23"), where("field: the length filter keeps the old denominator"));
  await page.click("[data-action=reset]");

  await at(page, "contact");
  for (const [id, n] of [["fairfax", "20%"], ["nys", "91%"], ["washington", "39%"]]) { await page.click(`[data-contact=${id}]`); check((await page.locator("#contact").textContent()).includes(n), where(`contact ${id}: should be ${n}`)); }

  await at(page, "turn");
  await sweep(page, "[data-turn]", [[0.5, 0.5], [0.3, 0.5]], touch);
  const low = await words(page, "#turn");
  await sweep(page, "[data-turn]", [[0.3, 0.5], [0.9, 0.5]], touch);
  const high = await words(page, "#turn");
  check(low.includes("looks dangerous") && high.includes("looks protective"), where("turn: moving the line doesn't flip the reading"));
  check(low.includes("60%") && high.includes("60%"), where("turn: the count among the killed moved"));
  check(high.includes("Invented numbers"), where("turn: the invented numbers aren't labeled"));

  await at(page, "machine");
  for (const c of ["meeting", "whose", "silence", "licence", "father", "years"]) {
    await page.click(`[data-claim=${c}]`);
    check(!(await words(page, "#machine")).includes("Official label\n"), where(`desk ${c}: the label shows before an answer`));
    await page.click("[data-verdict=short]");
    check((await words(page, "#machine")).includes("Official label"), where(`desk ${c}: no explanation`));
  }
  for (const [f, of, n] of [["known_police", "yes", "86 of 107"], ["on_probation", "yes", "15 of 53"], ["on_probation", "unlabelled", "38 of 165"], ["known_police", "labelled", "86 of 102"], ["stalking", "all", "156 of 182"]]) {
    await page.click(`[data-field-q=${f}]`);
    await page.click(`[data-of=${of}]`);
    check((await words(page, "#machine")).includes(n), where(`piles ${f} ${of}: should be ${n}`));
  }
  await at(page, "questions");
  check(/You drew \d+%/.test(await words(page, "#questions")), where("questions: the reader's guess isn't carried back"));
  await sound(page, where("whole page"));
  await page.context().close();
}
{
  // Keyboard only, fast repeated input, and resizing in the middle of a move.
  const page = await open(1440, 810);
  await at(page, "draw");
  for (const [i, n] of [[0, 5], [1, 8], [2, 12]]) {
    await page.locator("[data-chart] [role=slider]").nth(i).focus();
    for (let k = 0; k < n; k++) await page.keyboard.press("ArrowUp");
  }
  check((await page.locator("[data-chart] [role=slider]").last().getAttribute("aria-valuenow")) === "75", "draw by keyboard: wrong value");
  await page.focus("[data-action=reveal]");
  await page.keyboard.press("Enter");
  check((await words(page, "#draw")).includes("You expected a rise of 24"), "draw by keyboard: no comparison");
  await page.click("[data-action=again]");
  await page.click("[data-action=reveal]");
  check((await words(page, "#draw")).includes("half of reviews to nearly nine in ten"), "draw: skipping the guess says nothing");
  await at(page, "turn");
  await page.focus("[data-turn] [role=slider]");
  for (let k = 0; k < 3; k++) await page.keyboard.press("PageUp");
  check((await words(page, "#turn")).includes("801 called"), "turn by keyboard: wrong count");
  await at(page, "reviews");
  await page.evaluate(() => { const b = [...document.querySelectorAll("[data-lens]")]; for (let i = 0; i < 80; i++) b[i % b.length].click(); document.querySelector("[data-lens=count]").click(); });
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(200);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(1300);
  check((await words(page, "[data-group='1']")).includes("74"), "field: 80 fast changes and two resizes break it");
  await sound(page, "after fast input");
  // Dragging the night along its hours moves the story, and stops before the last entry.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await sweep(page, ".intro [data-hours]", [[0.01, 0.3], [0.3, 0.3], [0.995, 0.3]]);
  await settle(page);
  check((await page.getAttribute(".intro", "data-scene")) === "visit-3", "dragging the night should stop at the third visit");
  check(!(await words(page, ".intro")).includes(OUTCOME), "dragging the night shows the outcome");
  await page.context().close();
}
{
  // The first study keeps working at its new address, and old links reach it.
  const page = await open(1440, 810);
  for (const id of ["deal", "doubt", "question"]) {
    await page.goto(`${URL}/#${id}`);
    await page.waitForURL(`**/research/recurrence#${id}`, { timeout: 8000 }).catch(() => check(false, `/#${id} doesn't reach the first study`));
    passed++;
  }
  await page.goto(`${URL}/research/recurrence`);
  await page.waitForLoadState("networkidle");
  for (let i = 0; i < RECORD.length; i++) {
    if (i) await next(page);
    await page.waitForTimeout(i ? 1900 : 600);
    check((await page.getAttribute(".intro", "data-scene")) === RECORD[i], `first study: expected ${RECORD[i]}`);
  }
  await next(page);
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => Math.abs(document.getElementById("question").getBoundingClientRect().top) < 120), "first study: the last button doesn't reach the first chapter");
  for (const path of ["/brief", "/study", "/evidence", "/summary", "/method", "/oversight"]) {
    for (const w of [1440, 360]) {
      await page.setViewportSize({ width: w, height: 800 });
      const res = await page.goto(URL + path);
      check(res.status() === 200, `${path}: status ${res.status()}`);
      check((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${path} at ${w}: too wide`);
      check(!NAMES.test(await page.innerText("body")), `${path}: names a person`);
    }
  }
  await page.context().close();
}
await browser.close();
console.log(`${passed} checks passed, ${failures.length} failed`);
failures.forEach((f) => console.log("  FAILED", f));
const real = [...new Set(errors)].filter((e) => !e.includes("ERR_FAILED") && !e.includes("net::"));
console.log("page errors:", real.length ? real : "none");
process.exit(failures.length || real.length ? 1 : 0);
