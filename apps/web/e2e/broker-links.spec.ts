import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { expect, test, type Page } from "@playwright/test";

/**
 * Broker cross links (J2): every record opens its own page from the
 * places it appears. The chains are followed as the principal broker
 * (gm), the sales team manager and the producer (employee), at desktop
 * and phone, and each page's heading is checked. The broker company is
 * `?tenant=sahra`. Records (all fictional, from the broker data set):
 * Saif Aziz (cli-105) has policy MZN-2026-00057M and motor claim
 * CLM-2026-0002; cli-042 has medical claim CLM-2026-0026; Dalia Mansoor
 * (cli-081) has quotation qt-001 and live policy pol-056.
 */
const BROKER = "/?tenant=sahra";
const SEATS = ["gm", "manager", "employee"] as const;

const HANDLER = new Map(buildBrokerBook().clients.map((c) =>
  [c.id, c.handler]));

/** The employee seat is a salesperson (OB1) and sees only their own
 * clients, so for a page about one client the employee is the account
 * handler who holds it: Jerome Castillo ("employee") or Aisha Al Muhairi
 * ("emp-019"). Every other seat is itself. */
async function seat(page: Page, role: string, clientId?: string)
  : Promise<void> {
  const word = role === "employee" && clientId !== undefined &&
    HANDLER.get(clientId) === "AH-02" ? "emp-019" : role;
  await page.addInitScript((r) => localStorage.setItem("signedIn", r), word);
}

const heading = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

const link = (page: Page, name: string | RegExp) =>
  page.getByRole("link", { name }).first();

for (const role of SEATS) {
  test.describe(`${role}`, () => {
    test("client, policy, claim and back", async ({ page }) => {
      await seat(page, role, "cli-105");
      await page.goto(`${BROKER}#/broker/clients/cli-105`);
      await heading(page, "Saif Aziz");
      await link(page, /MZN-2026-00057M/).click();
      await expect(page).toHaveURL(/clients\/cli-105\/policy\/pol-049/);
      await heading(page, "MZN-2026-00057M");
      await noSideways(page);
      await link(page, /CLM-2026-0002/).click();
      await expect(page).toHaveURL(/motorclaims\/claims\/clm-002/);
      await heading(page, /CLM-2026-0002/);
      await noSideways(page);
      // The claim names its policy and client; both open their pages.
      await link(page, /MZN-2026-00057M/).click();
      await heading(page, "MZN-2026-00057M");
      await page.goBack();
      await heading(page, /CLM-2026-0002/);
      await page.goBack();
      await heading(page, "MZN-2026-00057M");
      await link(page, /Saif Aziz/).click();
      await heading(page, "Saif Aziz");
    });

    test("a medical claim row opens its page, then the client",
      async ({ page }) => {
        await seat(page, role, "cli-042");
        await page.goto(`${BROKER}#/broker/clients/cli-042`);
        await link(page, /CLM-2026-0026/).click();
        await expect(page).toHaveURL(/medical-claims\/clm-026/);
        await heading(page, /CLM-2026-0026/);
        // The claim names its client; that opens the client's page.
        await page.locator("a[href*='/broker/clients/cli-042']").first()
          .click();
        await expect(page).toHaveURL(/broker\/clients\/cli-042$/);
        await expect(page.getByRole("heading", { level: 1 }))
          .toBeVisible();
        await noSideways(page);
      });

    test("client to quotation, then back to the client",
      async ({ page }) => {
        await seat(page, role, "cli-081");
        await page.goto(`${BROKER}#/broker/clients/cli-081`);
        await heading(page, "Dalia Mansoor");
        await link(page, /qt-001/).click();
        await expect(page).toHaveURL(/#\/broker\/quotes\/qt-001/);
        await heading(page, /Quotation qt-001/);
        await noSideways(page);
        // The opportunity opens in the broker CRM.
        const opp = page.getByRole("link",
          { name: /Dalia Mansoor, medical, quote comparison/ });
        await expect(opp).toBeVisible();
        await opp.click();
        await expect(page).toHaveURL(/crm\/opportunities\/b-opp-024/);
        await expect(page.getByRole("heading", { level: 1 }).first())
          .toBeVisible();
        await page.goBack();
        await link(page, /Dalia Mansoor/).click();
        await heading(page, "Dalia Mansoor");
      });

    test("a policy starts a renewal quotation", async ({ page }) => {
      await seat(page, role, "cli-081");
      await page.goto(`${BROKER}#/broker/clients/cli-081/policy/pol-056`);
      await heading(page, "SDF-2026-00064M");
      await link(page, "Start a renewal quotation").click();
      await expect(page).toHaveURL(/quotes\/new\?renew=pol-056/);
      await heading(page, "New quotation");
      await expect(page.getByText(/Renewal of policy/)).toBeVisible();
      await noSideways(page);
    });

    test("an invoice row opens the invoice, which names its client",
      async ({ page }) => {
        await seat(page, role, "cli-105");
        await page.goto(`${BROKER}#/broker/clients/cli-105`);
        await link(page, /INV-2026-00057/).click();
        await expect(page).toHaveURL(/bkprem\/invoice\//);
        await heading(page, "INV-2026-00057");
        await link(page, /Saif Aziz/).click();
        await heading(page, "Saif Aziz");
      });
  });
}

for (const role of SEATS) {
  test(`${role}: the renewals list opens the client and a quotation`,
    async ({ page }) => {
      await seat(page, role);
      await page.goto(`${BROKER}#/broker/renewals`);
      await expect(page.getByRole("heading", { level: 1 }).first())
        .toBeVisible();
      await link(page, "Start renewal quotation").click();
      await expect(page).toHaveURL(/quotes\/new\?renew=/);
      await heading(page, "New quotation");
    });
}

test("gm: a CRM renewal opens its client and starts a renewal quotation",
  async ({ page }) => {
    await seat(page, "gm");
    await page.goto(`${BROKER}#/crm/renewals`);
    await heading(page, "Due for renewal");
    await link(page, "Open the client").click();
    await expect(page).toHaveURL(/broker\/clients\/cli-/);
    await page.goBack();
    await link(page, "Start a renewal quotation").click();
    await expect(page).toHaveURL(/quotes\/new\?renew=/);
    await heading(page, "New quotation");
    await expect(page.getByText(/Renewal of policy/)).toBeVisible();
  });

test("hr: a claim row falls back to the client's own record page",
  async ({ page }) => {
    await seat(page, "hr");
    await page.goto(`${BROKER}#/broker/clients/cli-105`);
    await heading(page, "Saif Aziz");
    await link(page, /CLM-2026-0002/).click();
    await expect(page).toHaveURL(/clients\/cli-105\/claim\/clm-002/);
    await heading(page, "CLM-2026-0002");
    // HR may not open the motor claim page, so no link to it is drawn.
    await expect(page.getByRole("link", { name: "Open the full claim page" }))
      .toHaveCount(0);
    await expect(page.locator("a[href*='motorclaims']")).toHaveCount(0);
    await expect(page.locator("a[href*='quotes']")).toHaveCount(0);
  });

test("a vehicle and a document open their own pages", async ({ page }) => {
  await seat(page, "gm");
  await page.goto(`${BROKER}#/broker/clients/cli-105`);
  await page.locator("a[href*='/vehicle/']").first().click();
  await expect(page).toHaveURL(/clients\/cli-105\/vehicle\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Plate")).toBeVisible();
  await page.goBack();
  await page.locator("a[href*='/document/']").first().click();
  await expect(page).toHaveURL(/clients\/cli-105\/document\//);
  await expect(page.getByText("SAMPLE - fictional").first()).toBeVisible();
});

test("insights (gm): a figure opens the list behind it", async ({ page }) => {
  await seat(page, "gm");
  await page.goto(`${BROKER}#/broker-insights`);
  await heading(page, "Book and scores");
  await link(page, "Past due invoices").click();
  await expect(page).toHaveURL(/bkprem\/past-due/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goBack();
  await page.getByRole("radio", { name: "Cash flow" }).click();
  await expect(page.getByRole("link", { name: "Insurer statements" })
    .first()).toBeVisible();
});

test("insights (manager): no link to the commission pages",
  async ({ page }) => {
    await seat(page, "manager");
    await page.goto(`${BROKER}#/broker-insights`);
    await page.getByRole("radio", { name: "Cash flow" }).click();
    await expect(page.getByRole("link", { name: "Premium invoices" })
      .first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Insurer statements" }))
      .toHaveCount(0);
  });

test("the bank's renewals page has no broker link", async ({ page }) => {
  await seat(page, "gm");
  await page.goto("/?tenant=zarqan#/crm/renewals");
  await expect(page.getByRole("link",
    { name: /Start a renewal quotation|Open the client|Start a quotation/ }))
    .toHaveCount(0);
});

/** A pressable thing with nowhere to go is a dead click. */
const PAGES = ["#/broker/clients/cli-105",
  "#/broker/clients/cli-105/policy/pol-049",
  "#/broker/clients/cli-105/claim/clm-002",
  "#/broker-motorclaims/claims/clm-002",
  "#/broker-medical-claims/clm-026", "#/broker/quotes/qt-001",
  "#/bkprem/premiums", "#/broker-insights", "#/crm/renewals"];

for (const page of PAGES) {
  test(`no dead link on ${page}`, async ({ page: p }) => {
    await seat(p, "gm");
    await p.goto(`${BROKER}${page}`);
    await expect(p.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    const dead = await p.evaluate(() => [...document.querySelectorAll(
      "main a, main [role=link]")].filter((el) => {
      const href = el.getAttribute("href") ?? el.getAttribute("data-href");
      return href === null || href === "" || href === "#";
    }).map((el) => (el.textContent ?? "").trim().slice(0, 40)));
    expect(dead).toEqual([]);
  });
}
