import { expect, test, type Page } from "@playwright/test";

/* Group medical (broker W7): the census, an endorsement with every step
 * of its pro-rata premium, a census upload with its errors, the dates to
 * act on. Seats that may open it, seats that may not, Hide amounts, no
 * sideways scroll, and the bank never shows it. Desktop and phone. Pages
 * are changed through the hash: a reload would lose the demo state. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const seat = (role: string) => ({ storageState: { cookies: [],
  origins: [{ origin: ORIGIN, localStorage: [
    { name: "opening", value: "seen" },
    { name: "signedIn", value: role }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);
const noSideways = async (page: Page) => {
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(wide).toBe(false);
};

test.describe("the principal broker", () => {
  test.use(seat("gm"));

  test("lists the companies, with a real figure", async ({ page }) => {
    await page.goto("/?tenant=sahra#/broker-group-medical");
    await expect(h1(page)).toHaveText("Group medical");
    await expect(page.getByText("Harbour Demo Logistics LLC").first())
      .toBeVisible();
    await expect(page.getByText(/AED\s?[\d,]+\.\d\d/).first())
      .toBeVisible();
    await noSideways(page);
  });

  test("Hide amounts masks the premiums", async ({ page }, info) => {
    await page.goto("/?tenant=sahra#/broker-group-medical");
    await expect(h1(page)).toHaveText("Group medical");
    if (info.project.name === "phone") {
      // On a phone the switch is in the person menu.
      await page.getByRole("button", { name: /Signed in as/ }).click();
      await page.getByRole("menuitemcheckbox", { name: /Hide amounts/ })
        .click();
      await page.keyboard.press("Escape");
    } else {
      await page.getByRole("button", { name: /Hide amounts/ }).first()
        .click();
    }
    await expect(page.getByText(/AED\s?[\d,]+\.\d\d/)).toHaveCount(0);
  });

  test("a joiner is worked out, recorded, shown and undone", async ({
    page }) => {
    await page.goto("/?tenant=sahra#/broker-group-medical/cli-001/add");
    await expect(h1(page)).toHaveText("Harbour Demo Logistics LLC");
    await page.getByLabel("Full name").fill("Dana Demo-Karam");
    await page.getByLabel("Date of birth (year-month-day)")
      .fill("1992-03-04");
    await page.getByLabel(/^Emirates ID/).fill("784-1992-1234567-1");
    await page.getByLabel("Visa ends (year-month-day)").fill("2027-06-01");
    await page.getByLabel("Cover starts (year-month-day)")
      .fill("2026-11-01");
    await expect(page.getByTestId("gm-preview")).toContainText("AED");
    await page.getByRole("button",
      { name: /Work out and record the endorsement/ }).click();
    await go(page, "#/broker-group-medical/cli-001/endorsements");
    await expect(page.getByText("New joiner: Dana Demo-Karam"))
      .toBeVisible();
    await page.getByRole("button", { name: "Why this figure" }).first()
      .click();
    const why = page.getByRole("dialog");
    await expect(why).toContainText("Days of cover left in the policy year");
    await expect(why).toContainText("Pro-rata premium");
    await expect(why).toContainText("VAT on the pro-rata premium");
    await page.keyboard.press("Escape");
    await expect(page.getByText("Waiting for the account handler").first())
      .toBeVisible();
    await page.getByRole("button", { name: /Send to the insurer \(demo\)/ })
      .first().click();
    await expect(page.getByText("Waiting for the insurer's reply (demo)")
      .first()).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).first().click();
    await expect(page.getByText("Undone").first()).toBeVisible();
    await go(page, "#/reports/audit");
    await expect(page.getByText(/recorded an endorsement for a new joiner/i)
      .first()).toBeVisible();
    await noSideways(page);
  });

  test("Raise the charge makes a premium invoice in the book", async ({
    page }) => {
    await page.goto("/?tenant=sahra#/broker-group-medical/cli-001/add");
    await page.getByLabel("Full name").fill("Dana Demo-Karam");
    await page.getByLabel("Date of birth (year-month-day)")
      .fill("1992-03-04");
    await page.getByLabel(/^Emirates ID/).fill("784-1992-1234567-1");
    await page.getByLabel("Visa ends (year-month-day)").fill("2027-06-01");
    await page.getByLabel("Cover starts (year-month-day)")
      .fill("2026-11-01");
    await page.getByRole("button",
      { name: /Work out and record the endorsement/ }).click();
    await go(page, "#/broker-group-medical/cli-001/endorsements");
    for (const step of [/Send to the insurer \(demo\)/,
      /Record the insurer's reply \(demo\)/, /Raise the charge/]) {
      await page.getByRole("button", { name: step }).first().click();
    }
    const link = page.getByRole("link", { name: /^INV-2026-\d{5}$/ });
    await expect(link).toBeVisible();
    const no = (await link.textContent()) ?? "";
    await link.click();
    await expect(page).toHaveURL(/#\/bkprem\/invoice\/inv-own-001/);
    await expect(h1(page)).toContainText(no);
    await go(page, "#/bkprem/premiums");
    await expect(page.getByText(no).first()).toBeVisible();
    await go(page, "#/ledger/journals/broker:prem:issue:inv-own-001");
    await expect(page.getByText(/1310 Trade receivables/).first())
      .toBeVisible();
    await expect(page.getByText(/2310 Output VAT/).first()).toBeVisible();
    await noSideways(page);
  });

  test("a census upload names every problem, then applies", async ({
    page }) => {
    await page.goto("/?tenant=sahra#/broker-group-medical/cli-001/upload");
    await page.getByLabel("Paste the CSV here, or choose a file")
      .fill("name,relation\nA,employee");
    await page.getByRole("button", { name: "Check the file" }).click();
    await expect(page.getByRole("alert").first())
      .toContainText("The header is missing");
    await page.getByRole("button", { name: "Fill in a sample" }).click();
    await page.getByRole("button", { name: "Check the file" }).click();
    await expect(page.getByTestId("gm-up-ok")).toContainText("2 rows");
    await page.getByRole("button", { name: /Apply 2 additions/ }).click();
    await expect(page.getByText(/sample.csv, 2 rows/)).toBeVisible();
  });

  test("dates to act on name the emirate and no authority", async ({
    page }) => {
    await page.goto("/?tenant=sahra#/broker-group-medical/cli-003/dates");
    await expect(h1(page)).toBeVisible();
    await expect(page.getByText(/Dubai: medical cover is needed for the visa/)
      .first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/fine|DHA|DOH/);
    await noSideways(page);
  });
});

for (const role of ["manager", "employee"]) {
  test.describe(`the ${role} seat`, () => {
    test.use(seat(role));
    test("may open group medical", async ({ page }) => {
      await page.goto("/?tenant=sahra#/broker-group-medical");
      await expect(h1(page)).toHaveText("Group medical");
    });
  });
}

for (const role of ["hr", "it"]) {
  test.describe(`the ${role} seat`, () => {
    test.use(seat(role));
    test("is refused by link and sees no members or premiums", async ({
      page }) => {
      await page.goto("/?tenant=sahra#/broker-group-medical/cli-001");
      await expect(h1(page)).toBeVisible();
      await expect(page.getByText("Harbour Demo Logistics LLC"))
        .toHaveCount(0);
      await expect(page.getByText(/AED\s?\d/)).toHaveCount(0);
    });
  });
}

test.describe("the bank", () => {
  test.use(seat("gm"));
  test("never shows group medical, by link or in the menu", async ({
    page }) => {
    await page.goto("/?tenant=zarqan#/broker-group-medical");
    await expect(h1(page)).toBeVisible();
    await expect(h1(page)).not.toHaveText("Group medical");
    await expect(page.getByText("Harbour Demo Logistics LLC"))
      .toHaveCount(0);
    await expect(page.getByRole("link", { name: "Group medical" }))
      .toHaveCount(0);
  });
});
