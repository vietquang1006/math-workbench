import { expect, test } from "@playwright/test";
import { editor, openWithText, preview } from "./editor-page";

const errorMark = { name: /Formula error/ };

test("typing a half-finished fraction shows it, with no error", async ({ page }) => {
  await openWithText(page, "Text ");
  await expect(preview(page)).toBeHidden();
  await page.keyboard.type("$\\frac{1}{");
  await expect(preview(page).locator(".mfrac")).toBeVisible();
  await expect(preview(page).getByRole("img", errorMark)).toBeHidden();

  // The popup is under the line of the cursor and does not take the focus.
  const popup = await preview(page).boundingBox();
  const line = await page.locator(".cm-activeLine").boundingBox();
  expect(popup!.y).toBeGreaterThanOrEqual(line!.y + line!.height);
  await expect(editor(page)).toBeFocused();
});

test("the fraction is there in the first frame after the key", async ({ page }) => {
  await openWithText(page, "$\\frac{1}");
  const shown = await page.evaluate(async () => {
    document.execCommand("insertText", false, "{");
    // CodeMirror sees the change in a microtask and asks for a frame. Ask for the same frame after
    // it: this callback then runs after the render and before the browser paints.
    await Promise.resolve();
    await new Promise(requestAnimationFrame);
    return document.querySelector(".formula-preview .mfrac") !== null;
  });
  expect(shown).toBe(true);
});

test("a macro from the preamble renders", async ({ page }) => {
  await openWithText(
    page,
    "\\newcommand{\\R}{\\mathbb{R}}\n\\DeclareMathOperator{\\rank}{rank}\n\\begin{document}\n",
  );
  await page.keyboard.type("$x \\in \\R, \\rank");
  await expect(preview(page).locator(".mathbb")).toHaveText("R");
  await expect(preview(page).locator(".mop")).toHaveText("rank");
});

test("an align* block renders as aligned rows", async ({ page }) => {
  await openWithText(page, "\\begin{align*}\n  a &= b + c \\\\\n  d + e &= f\n\\end{align*}");
  await page.keyboard.press("ArrowUp");
  // The equals signs are under each other, and the rows are not.
  const signs = preview(page).locator(".katex-html .mrel");
  await expect(signs).toHaveCount(2);
  const [first, second] = [await signs.nth(0).boundingBox(), await signs.nth(1).boundingBox()];
  expect(Math.abs(first!.x - second!.x)).toBeLessThan(1);
  expect(second!.y).toBeGreaterThan(first!.y + 10);
  const hasScrollBar = await preview(page)
    .locator(".formula-body")
    .evaluate((el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
  expect(hasScrollBar).toBe(false);
});

test("no popup outside math or in a comment", async ({ page }) => {
  await openWithText(page, "a $x$ b\n% note $y$");
  await page.keyboard.press("ArrowLeft");
  await expect(preview(page)).toBeHidden();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Home");
  await expect(preview(page)).toBeHidden();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(preview(page)).toBeVisible();
});

test("a syntax error keeps the last good render and shows a mark", async ({ page }) => {
  await openWithText(page, "$x^2");
  await expect(preview(page).locator(".msupsub")).toBeVisible();
  await page.keyboard.type("^3");
  await expect(preview(page).getByRole("img", errorMark)).toBeVisible();
  await expect(preview(page).locator(".msupsub")).toBeVisible();
});

test("the preview mode and the text are still there after a reload", async ({ page }) => {
  await openWithText(page, "$x");
  const select = page.getByRole("combobox", { name: "Formula preview" });
  await select.selectOption("bar");
  await editor(page).focus();
  await page.keyboard.type(" + y");
  await expect(page.locator(".cm-panels-bottom").locator(preview(page))).toBeVisible();
  await expect(preview(page).locator(".katex")).toBeVisible();
  // The worst case of a reload: the page is gone before IndexedDB can write anything.
  await page.evaluate(() => {
    IDBDatabase.prototype.transaction = () => {
      throw new Error("The page is closing");
    };
  });
  await page.keyboard.type("!");
  await page.reload();
  await expect(select).toHaveValue("bar");
  await expect(editor(page)).toHaveText("$x + y!");
  await select.selectOption("off");
  await expect(preview(page)).toBeHidden();
});

test("undo, search and line numbers work", async ({ page }) => {
  await openWithText(page, "alpha\nbeta");
  await expect(page.locator(".cm-lineNumbers")).toContainText("2");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(editor(page)).toContainText("documentclass");
  await page.keyboard.press("ControlOrMeta+f");
  await page.keyboard.type("triangle");
  await expect(page.locator(".cm-searchMatch")).toHaveCount(1);
});
