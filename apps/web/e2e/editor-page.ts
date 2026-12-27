import { expect, type Page } from "@playwright/test";

export const editor = (page: Page) => page.getByRole("textbox", { name: "Source of main.tex" });
export const preview = (page: Page) => page.getByRole("region", { name: "Formula preview" });

/** Open the app and replace the text of main.tex. The cursor is then at the end of the text. */
export async function openWithText(page: Page, text: string) {
  await page.goto("/");
  await paste(page, text);
}

/**
 * Replace the whole text with a paste. Not with keyboard.insertText: Chrome needs seconds to insert
 * 2,000 lines that way.
 */
export async function paste(page: Page, text: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await editor(page).evaluate((el, pasted) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", pasted);
    el.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
    );
  }, text);
}

export const doc = (body: string, preamble = "") =>
  `\\documentclass{article}\n${preamble}\\begin{document}\n${body}\n\\end{document}\n`;

export const compile = (page: Page) =>
  page.getByRole("button", { name: "Compile", exact: true }).click();
export const compileStatus = (page: Page) => page.getByRole("status", { name: "Compile status" });
/** Wait for the end of a compile. The first one in a new browser profile loads the engine. */
export const compiled = (page: Page) =>
  expect(compileStatus(page)).toHaveText(/^OK/, { timeout: 90_000 });
/** The text of the pages that are on the screen, not of a new PDF that is still drawn. */
export const pdf = (page: Page) => page.locator(".pdf-layer:not([style*='opacity: 0']) .textLayer");
