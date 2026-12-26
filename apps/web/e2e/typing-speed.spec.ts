import { expect, test } from "@playwright/test";
import { openWithText, preview } from "./editor-page";

// The trace records the page at each key: that would be the largest part of the measurement.
test.use({ trace: "off" });

const BLOCK = [
  "\\section{Part}",
  "Some text with $a^2 + b^2 = c^2$ and \\emph{more} text. % a comment",
  "\\begin{align*}",
  "  f(x) &= \\frac{1}{2} \\left( x + \\sqrt{x} \\right) \\\\",
  "  g(x) &= \\begin{cases} 1 & x > 0 \\\\ 0 & x \\le 0 \\end{cases}",
  "\\end{align*}",
  "Text after the formula, with \\textbf{bold} words.",
  "",
].join("\n");
const PREAMBLE = "\\documentclass{article}\n\\newcommand{\\R}{\\mathbb{R}}\n\\begin{document}\n";
const TYPED = "Let $f(x) = \\frac{1}{2} \\left( x + \\sqrt{x^2 + 1} \\right) \\in \\R$ be a map. ";

/** What the user sees at the end of a 2,000-line document: time from a key to the paint. */
test("typing in a 2,000-line document is smooth @perf", async ({ page }) => {
  await openWithText(page, PREAMBLE + Array(250).fill(BLOCK).join("\n") + "\n");

  await page.evaluate(() => {
    const log = { keys: [] as number[], frames: [] as number[] };
    Object.assign(window, { typingLog: log });
    // Event Timing: from the key event to the next paint, rounded to 8 ms by the browser.
    // Events under 16 ms are not reported.
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.name === "keydown") log.keys.push(e.duration);
    }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    let last = performance.now();
    const onFrame = (now: number) => {
      log.frames.push(now - last);
      last = now;
      requestAnimationFrame(onFrame);
    };
    requestAnimationFrame(onFrame);
  });

  // About 30 keys per second: faster than a person types.
  const text = TYPED.repeat(3);
  await page.keyboard.type(text, { delay: 30 });
  await page.keyboard.type(" $x");
  await expect(preview(page)).toBeVisible();
  await page.waitForTimeout(200);

  const log = await page.evaluate(
    () => (window as unknown as { typingLog: { keys: number[]; frames: number[] } }).typingLog,
  );
  const keys = [...log.keys, ...Array<number>(Math.max(0, text.length - log.keys.length)).fill(16)];
  keys.sort((a, b) => a - b);
  const p95 = keys[Math.floor(0.95 * (keys.length - 1))]!;
  const slowFrames = log.frames.filter((f) => f > 34).length;
  console.log(
    `key to paint: median ${keys[Math.floor(keys.length / 2)]} ms, p95 ${p95} ms, max ${keys.at(-1)} ms; ` +
      `frames over 34 ms: ${slowFrames} of ${log.frames.length}`,
  );
  // People notice a delay from about 100 ms. 50 ms is three frames at 60 Hz.
  expect(p95).toBeLessThan(50);
});
