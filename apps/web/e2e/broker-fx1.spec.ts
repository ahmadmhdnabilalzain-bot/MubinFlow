import { expect, test, type Page } from "@playwright/test";

/* FX1: the walk fixes of the broker edition, one assertion each (the
 * numbers are AW9's). Runs on the broker company (`?tenant=sahra`). */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const BROKER = "/?tenant=sahra";
const OPEN = `${BROKER}#/get-quote/motor`;
const store = (word: string) => ({ storageState: { cookies: [],
  origins: [{ origin: ORIGIN, localStorage: [
    { name: "opening", value: "seen" },
    { name: "signedIn", value: word }] }] } });
const HR = "client:cli-001~ctc-001-hr";
const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);
const mainText = async (page: Page): Promise<string> =>
  (await page.locator("main").first().innerText()).replace(/\s+/g, " ");

async function visitor(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem("opening", "seen");
    if (localStorage.getItem("staffNow") === null) {
      localStorage.removeItem("signedIn");
    }
  });
}

/** Sign in as a staff seat from the next load. */
async function asStaff(page: Page, seat: string, path: string)
  : Promise<void> {
  await page.evaluate((r) => {
    localStorage.setItem("staffNow", "1");
    localStorage.setItem("signedIn", r);
  }, seat);
  await page.goto(`${BROKER}#/${path}`);
  await page.reload();
}

async function toQuotes(page: Page): Promise<void> {
  await page.goto(OPEN);
  await h1(page, "About you");
  await page.getByLabel("Full name").fill("Mariam Al Demo");
  await page.getByLabel("Mobile number").fill("050 123 4567");
  await page.getByLabel("Email").fill("mariam@demo.example");
  await page.getByRole("button", { name: "Continue" }).click();
  await h1(page, "Your car");
  await page.getByRole("button", { name: /Upload registration card/ })
    .click();
  await page.getByRole("button", { name: /Upload test certificate/ })
    .click();
  await page.getByLabel("Date of birth").fill("1990-05-14");
  await page.getByLabel("Licence issue date").fill("2010-06-01");
  await page.getByLabel("Years without a claim").fill("3");
  await page.getByRole("button", { name: "Continue" }).click();
  await h1(page, "Your quotes");
}

const order = (page: Page): Promise<(string | null)[]> =>
  page.locator("li[data-insurer]").evaluateAll((els) =>
    els.map((e) => e.getAttribute("data-insurer")));

test.describe("the visitor who leaves at the quotes (1, 2, 3)", () => {
  test("cards keep their order, a task exists once, the list is filled",
    async ({ page }) => {
      await visitor(page);
      await toQuotes(page);
      const before = await order(page);
      expect(before.length).toBeGreaterThanOrEqual(3);
      // Tick an extra on the first card: it stays where it is.
      const first = page.locator("li[data-insurer]").first();
      await first.getByRole("checkbox").first().check();
      expect(await order(page)).toEqual(before);
      // Tick one on the last card: still the same order.
      await page.locator("li[data-insurer]").last().getByRole("checkbox")
        .first().check();
      expect(await order(page)).toEqual(before);
      // The visitor leaves here. An online lead has no owner until the
      // sales team manager assigns it (OB1, FX7), so the manager's own
      // book (everything) is where its one follow-up task is listed.
      await asStaff(page, "manager", "crm/activities");
      await page.reload();
      const task = "Follow up the unfinished online quote";
      await expect(page.getByText(task, { exact: true })).toHaveCount(1);
      await page.goto(`${BROKER}#/broker/online-quotes`);
      const text = await mainText(page);
      expect(text).toContain("27 October 2026");
      expect(text).not.toContain("2026-10-27");
      expect(text).toContain("Toyota Corolla 2021");
      // The step reached and the cheapest price seen are filled in
      // (the phone view of a row has no column heads).
      expect(text).toMatch(/Toyota Corolla 2021 Quotes /);
      expect(text).toMatch(/Demo Insurance AED\s?[\d,]+\.\d\d/);
    });
});

test.describe("an online purchase seen by the desk (7, 8)", () => {
  test("Client 360 names the receipt; the contact carries the source",
    async ({ page }) => {
      await visitor(page);
      await toQuotes(page);
      await page.locator("li[data-insurer]").first()
        .getByRole("button", { name: /Choose this quote/ }).click();
      await page.getByLabel("I have read the terms").check();
      await page.getByRole("button", { name: /Pay by card/ }).first()
        .click();
      await page.getByRole("button", { name: /^Pay AED/ }).click();
      await h1(page, "Your policy is issued");
      await asStaff(page, "manager", "broker/clients/fnc-0001");
      await expect(page.getByText("Receipt RCT-2026-90001")).toBeVisible();
      await go(page, "#/crm/contacts");
      await page.getByRole("searchbox").fill("Mariam");
      await expect(page.locator("li").filter({ hasText: "Mariam Al Demo" })
        .first()).toContainText("Source: Online quote");
    });
});

test.describe("the company contact (4, 9)", () => {
  test.use(store(HR));

  test("a joiner request shows in place; the counts add up; the card " +
    "opens in view", async ({ page }) => {
    await page.goto(`${BROKER}#/client/members`);
    await h1(page, "Group medical");
    const fig = async (label: string): Promise<number> =>
      Number(await page.locator("dl > div").filter({ hasText: label })
        .locator("dd").first().innerText());
    const cover = await fig("Members in cover");
    expect(cover).toBe(await fig("Employees") + await fig("Dependants"));
    await page.getByRole("button", { name: "Request a joiner" }).click();
    await page.getByLabel("Full name").fill("Samir Qadri");
    await page.getByLabel("Date of birth").fill("1990-05-05");
    await page.getByLabel("Emirates ID").fill("784-1990-1234567-1");
    await page.getByLabel("Visa ends").fill("2028-01-01");
    await page.getByLabel("Joining date").fill("2026-11-01");
    await page.getByRole("button", { name: "Send the request" }).click();
    await expect(page.getByTestId("request-sent")).toHaveText(
      "Request sent: Samir Qadri. Your account handler checks it today.");
    await expect(page.getByTestId("joiners-waiting"))
      .toHaveText("1 joiner waiting");
    // Members in cover stay the members in cover, and still add up.
    expect(await fig("Members in cover")).toBe(cover);
    expect(cover).toBe(await fig("Employees") + await fig("Dependants"));
    // The e-card opens at the top, in sight, with its SAMPLE line.
    await page.getByRole("button", { name: /E-card of Imran Younis/ })
      .click();
    const card = page.getByTestId("member-card");
    await expect(card).toContainText("SAMPLE - fictional");
    await expect(card).toBeInViewport();
  });
});

test.describe("staff pages (5, 6)", () => {
  test.use(store("gm"));

  test("premium book: no column of None", async ({ page }) => {
    await page.goto(`${BROKER}#/bkprem/premiums`);
    await expect(page.locator("main").first()).toContainText("INV-");
    expect(await mainText(page)).not.toContain("None");
  });

  test("group medical: bases named, heading count equals the cards",
    async ({ page }) => {
      await page.goto(`${BROKER}#/broker-group-medical/cli-001`);
      await expect(page.getByText(/Members in cover/).first())
        .toBeVisible();
      const text = await mainText(page);
      expect(text).toContain("net of VAT");
      const cards = /Members in cover[^:]*: (\d+)/.exec(text);
      expect(cards).not.toBeNull();
      expect(text).toContain(`${cards![1]} in cover`);
    });
});

const tall = async (loc: ReturnType<Page["locator"]>): Promise<void> => {
  const n = await loc.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i += 1) {
    const box = await loc.nth(i).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
};

test.describe("phone width targets (10, 11)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.describe("the company contact", () => {
    test.use(store(HR));
    test("the claim form's inputs are 44 px", async ({ page }) => {
      await page.goto(`${BROKER}#/client/claims`);
      await h1(page, "Claims");
      await page.getByRole("button", { name: "Start the claim" }).click();
      await tall(page.locator("input[type='date'], input[type='text']"));
    });
  });

  test.describe("the account handler", () => {
    // The sales team manager's Bind and issue lists every accepted
    // quotation; a handler's lists only those in their own book (OB1),
    // and none is accepted there in the demo data.
    test.use(store("manager"));
    test("the insurer picks of Bind and issue are 44 px", async ({
      page }) => {
      await page.goto(`${BROKER}#/crm/issue`);
      await expect(page.getByText("Place with insurer").first())
        .toBeVisible();
      await tall(page.locator("main select"));
    });
  });
});

test.describe("the public company requests (12)", () => {
  test("an empty send names every missing field; a plain reference",
    async ({ page }) => {
      await visitor(page);
      await page.goto(`${BROKER}#/get-quote/fleet`);
      await page.getByRole("button", { name: "Send the request" }).click();
      await expect(page.getByRole("alert")).toContainText(
        "the company name, the trade licence, the contact name, " +
        "a valid email, the phone and a vehicle list");
      await page.getByLabel("Company name").fill("Falcon Demo Cargo LLC");
      await page.getByRole("button", {
        name: "Use this sample: Sample: trade licence" }).click();
      await page.getByLabel("Contact name").fill("Hind Sabry");
      await page.getByLabel("Email").fill("hind@falcon.demo.example");
      await page.getByLabel("Phone").fill("+971 4 555 0100");
      await page.getByRole("button", { name: "Use the sample file" })
        .click();
      await page.getByRole("button", { name: "Send the request" }).click();
      const done = page.getByTestId("quote-done");
      await expect(done).toContainText(/Request \d{3}/);
      await expect(done).not.toContainText("bkco-qr");
    });
});
