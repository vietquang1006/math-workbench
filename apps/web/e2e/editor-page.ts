import type { Page } from "@playwright/test";

export const editor = (page: Page) => page.getByRole("textbox", { name: "Source of main.tex" });
export const preview = (page: Page) => page.getByRole("region", { name: "Formula preview" });

/** Open the app and replace the text of main.tex. The cursor is then at the end of the text. */
export async function openWithText(page: Page, text: string) {
  await page.goto("/");
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  // A paste, not keyboard.insertText: Chrome needs seconds to insert 2,000 lines that way.
  await editor(page).evaluate((el, pasted) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", pasted);
    el.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
    );
  }, text);
}
