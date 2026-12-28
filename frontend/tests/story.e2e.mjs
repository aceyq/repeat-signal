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
const CHAPTERS = { knew: 7, year: 8, contact: 2, missing: 4, reviews: 4, machine: 6, next: 2 };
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
// The chapters after the opening: every step fits the width, keeps its button on screen, and names nobody.
// The names are stored as hashes so that this file doesn't name them either.
const NAMED = new Set(["72995f1052d5", "5495e080b44b", "391f352db621"]);
const NAMES = { test: (s) => s.toLowerCase().split(/[^a-z]+/).some((w) => NAMED.has(createHash("sha256").update(w).digest("hex").slice(0, 12))) };
for (const [w, h] of [[1920, 1080], [1440, 810], [1280, 720], [1024, 768], [390, 844], [360, 640]]) {
  const page = await open(w, h);
  for (const [id, steps] of Object.entries(CHAPTERS)) {
    const box = page.locator(`#${id}`);
    for (let i = 0; i < steps; i++) {
      await page.evaluate((x) => document.getElementById(x).scrollIntoView({ behavior: "instant" }), id);
      await page.waitForTimeout(350);
      const at = `${w}x${h} ${id} ${i}`;
      check((await box.getAttribute("data-step")) === String(i), `${at}: showing step ${await box.getAttribute("data-step")}`);
      const got = await page.evaluate((x) => {
        const b = document.querySelector(`#${x} [data-action=step]`).getBoundingClientRect();
        const cut = [...document.querySelectorAll(`#${x} p, #${x} button, #${x} li`)].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length;
        return { on: b.top >= 0 && b.bottom <= innerHeight, wide: document.documentElement.scrollWidth - innerWidth, cut, text: document.getElementById(x).innerText };
      }, id);
      check(got.on, `${at}: main button is off screen`);
      check(got.wide <= 0 && got.cut === 0, `${at}: ${got.cut} things leave the side, page is ${got.wide}px too wide`);
      check(!NAMES.test(got.text), `${at}: names a person`);
      check(!/NaN|undefined|Infinity/.test(got.text), `${at}: a number is missing`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${w}x${h}-${id}-${i}.png` });
      if (i < steps - 1) await box.locator("[data-action=step]").click();
    }
  }
  await page.context().close();
}
{
  const page = await open(1440, 810);
  await page.evaluate(() => document.getElementById("reviews").scrollIntoView({ behavior: "instant" }));
  for (let i = 0; i < 5; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(150); }
  check((await page.getAttribute("#reviews", "data-step")) === "3", "arrow keys don't stop at the last step");
  await page.click("#reviews >> text=Raising awareness");
  check((await page.innerText("#reviews")).includes("hardly moves"), "choosing a recommendation doesn't change the text");
  await page.evaluate(() => document.getElementById("machine").scrollIntoView({ behavior: "instant" }));
  await page.keyboard.press("ArrowRight");
  await page.click("#machine >> text='Not supported'");
  await page.waitForTimeout(300);
  check((await page.innerText("#machine")).includes("Hindsight"), "answering a claim shows no explanation");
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
  for (const path of ["/study", "/evidence", "/summary", "/method", "/oversight"]) {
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
