import { expect, test } from "@playwright/test";
import {
  compile,
  compiled,
  compileStatus,
  doc,
  editor,
  openWithText,
  paste,
  pdf,
} from "./editor-page";

// The trace would record the engine files (130 MB) in each test.
test.use({ trace: "off" });

/**
 * Tests with the real TeX engine. They need "pnpm assets" and the package server, so they do not
 * run in CI (see playwright.config.ts).
 */
test.describe("@tex", () => {
  test.describe.configure({ timeout: 120_000 });
  test("the starter project compiles; a second visit downloads no package again", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (r) => void (r.url().includes("texlyre.org") && requests.push(r.url())));
    await page.goto("/");
    await compile(page);
    await compiled(page);
    await expect(pdf(page).first()).toContainText("The area of a triangle");
    expect(requests.length).toBeGreaterThan(0);
    // Only package files: never a name from the project.
    expect(requests.filter((url) => url.includes("main."))).toEqual([]);

    await page.waitForTimeout(500);
    requests.length = 0;
    let bigDownloads = 0;
    page.on("response", (r) => void (r.url().endsWith(".data") && bigDownloads++));
    await page.reload();
    await compiled(page); // by itself
    expect(requests).toEqual([]);
    expect(bigDownloads).toBe(0);
  });

  test("a document with tikz and amsmath compiles", async ({ page }) => {
    const picture =
      "\\begin{tikzpicture}\\draw (0,0) -- (2,0) node[right]{Bpoint} -- (1,2) -- cycle;\\end{tikzpicture}";
    await openWithText(
      page,
      doc(
        `${picture}\n\\begin{align*} a &= b \\\\ c &= d \\end{align*}`,
        "\\usepackage{tikz,amsmath}\n",
      ),
    );
    await compile(page);
    await compiled(page);
    await expect(pdf(page).first()).toContainText("Bpoint");
  });

  test("an error shows its line, a click goes there, and the old PDF stays", async ({ page }) => {
    await openWithText(page, doc("First version."));
    await compile(page);
    await compiled(page);
    await expect(pdf(page).first()).toContainText("First version");

    await paste(page, doc("Second.\n\nHere is $\\frac{1}$ wrong."));
    await expect(compileStatus(page)).toHaveText("Failed: 1 error", { timeout: 20_000 });
    await expect(pdf(page).first()).toContainText("First version");
    await page.getByRole("button", { name: /Error.*main\.tex:5/ }).click();
    await expect(page.locator(".cm-activeLine")).toHaveText("Here is $\\frac{1}$ wrong.");
    await expect(editor(page)).toBeFocused();
  });

  test("a new PDF keeps the scroll position and the zoom", async ({ page }) => {
    const pages = (word: string) =>
      doc(Array.from({ length: 6 }, (_, i) => `${word} ${i + 1}`).join("\\newpage\n"));
    await openWithText(page, pages("Alpha"));
    await compile(page);
    await compiled(page);
    await expect(pdf(page).first()).toContainText("Alpha 1");
    await page.getByRole("combobox", { name: "Zoom" }).selectOption("1.5");
    const layer = page.locator(".pdf-layer").last();
    await layer.evaluate((el) => el.scrollTo(0, 3500));
    await expect(pdf(page).filter({ hasText: "Alpha 3" })).toBeVisible();

    await paste(page, pages("Beta"));
    await expect(pdf(page).filter({ hasText: "Beta 3" })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".pdf-layer")).toHaveCount(1);
    expect(await layer.evaluate((el) => el.scrollTop)).toBe(3500);
  });

  test("an old PDF leaves no listeners on the page", async ({ page }) => {
    await page.addInitScript(() => {
      const live = { count: 0 };
      Object.assign(window, { liveListeners: live });
      for (const target of [window, document]) {
        const add = target.addEventListener.bind(target);
        target.addEventListener = (
          type: string,
          fn: EventListener,
          options?: boolean | AddEventListenerOptions,
        ) => {
          add(type, fn, options);
          // PDF.js removes its listeners with an abort signal.
          const signal = typeof options === "object" ? options.signal : undefined;
          if (!signal) return;
          live.count++;
          signal.addEventListener("abort", () => live.count--);
        };
      }
    });
    const show = async (word: string) => {
      await paste(page, doc(word));
      await expect(pdf(page).first()).toContainText(word, { timeout: 20_000 });
      await expect(page.locator(".pdf-layer")).toHaveCount(1);
      return page.evaluate(
        () => (window as unknown as { liveListeners: { count: number } }).liveListeners.count,
      );
    };
    await openWithText(page, doc("Zero"));
    await compile(page);
    await compiled(page);
    const first = await show("One");
    expect(first).toBeGreaterThan(0);
    await show("Two");
    expect(await show("Three")).toBe(first);
  });

  for (const engine of ["XeLaTeX", "LuaLaTeX"]) {
    test(`${engine} compiles Vietnamese text`, async ({ page }) => {
      await openWithText(page, doc("Xin chao, tam giác $ABC$ vuông."));
      await page.getByRole("combobox", { name: "TeX engine" }).selectOption(engine);
      await compile(page);
      await compiled(page);
      await expect(pdf(page).first()).toContainText("tam giác");
    });
  }
});

test("missing engine files give a clear message", async ({ page }) => {
  await page.route("**/core/busytex/**", (route) => route.fulfill({ status: 404 }));
  await page.goto("/");
  await page.getByRole("button", { name: "Compile", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("pnpm assets");
});
