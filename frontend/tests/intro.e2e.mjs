/**
 * Plays the introduction in a real browser and checks what is on the screen.
 *
 *   npm run build && npx next start -p 3100      in one terminal
 *   npm run test:intro                           in another
 *
 * Needs Playwright (`npx playwright install chromium`), or CHROME=/path/to/chrome.
 * SHOTS=folder saves a picture of every scene.
 */
import { chromium } from "playwright";

const URL = process.env.URL ?? "http://localhost:3100";
const SHOTS = process.env.SHOTS;
const SIZES = [[1920, 1080], [1536, 864], [1440, 900], [1440, 810], [1366, 768], [1280, 800], [1280, 720], [1024, 768], [390, 844], [375, 812], [390, 660], [1440, 620]];
const SCENES = ["start", "call-1", "call-2", "roommate", "call-3", "visit-1", "call-4", "visit-2", "cell", "calls-5-6", "visit-3", "end", "review", "account", "record", "one", "all", "repeats", "inspect", "title"];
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
    await page.waitForTimeout(i > 14 ? 1900 : 900);
    const got = await inspect(page, SCENES[i], i, `${w}x${h}`);
    const extra = Math.round((await page.evaluate(() => document.querySelector(".intro").offsetHeight)) - h);
    if (extra > 2) tall.push(`${SCENES[i]} +${extra}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${w}x${h}-${String(i).padStart(2, "0")}-${got.scene}.png` });
  }
  await next(page);
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => Math.abs(document.getElementById("question").getBoundingClientRect().top) < 120), `${w}x${h}: the last button doesn't reach the investigation`);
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
  await page.click("text=Skip to the investigation");
  await page.waitForTimeout(1400);
  check(await page.evaluate(() => Math.abs(document.getElementById("question").getBoundingClientRect().top) < 120), "Skip doesn't reach the investigation");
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
  check((await page.locator("[data-primary-scene]").count()) === 2, "without a stylesheet: extra scenes in the page"); // one here, one in the ending
  await context.close();
}
{
  // Larger text: the layout grows and scrolls instead of overlapping.
  const page = await open(1440, 810);
  await page.addStyleTag({ content: "html{font-size:150%}" });
  for (let i = 0; i < 13; i++) {
    if (i) await next(page);
    await settle(page);
    await inspect(page, SCENES[i], i, "text at 150%");
  }
  await page.context().close();
}
await browser.close();
console.log(`${passed} checks passed, ${failures.length} failed`);
failures.forEach((f) => console.log("  FAILED", f));
const real = [...new Set(errors)].filter((e) => !e.includes("ERR_FAILED") && !e.includes("net::"));
console.log("page errors:", real.length ? real : "none");
process.exit(failures.length || real.length ? 1 : 0);
