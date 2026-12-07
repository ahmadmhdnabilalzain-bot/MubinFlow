import type { Page } from "@playwright/test";

/**
 * The broker company opens on its start screen (three doors) when
 * nobody is signed in and the address names no page. A spec that wants
 * the sign-in page calls this after it opens the address: it passes
 * the start screen through the brokerage door (and "More sign-in
 * options" for a person its cards do not list), so the "Sign in as ..."
 * button it looks for is on screen. With no start screen (the bank, a
 * deep link) it does nothing, and every check the spec makes after it
 * is unchanged.
 */
export async function pastStart(page: Page,
  who: RegExp | string): Promise<void> {
  const target = page.getByRole("button", { name: who });
  const door = page.getByRole("button", { name: /I work at the brokerage/ });
  await door.or(target.first()).first().waitFor({ timeout: 15000 })
    .catch(() => undefined);
  if (await door.count() === 0) return;
  await door.click();
  if (await target.count() === 0) {
    await page.getByRole("button", { name: "More sign-in options" }).click();
  }
}
