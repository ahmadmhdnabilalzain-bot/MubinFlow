import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { expect, test, type Page } from "@playwright/test";

/**
 * The own-book rule on the pages that still showed every book (OB2, the
 * owner's decision of 7 December 2026). Signed in as the sales team
 * manager (Vikram), and as the two account handlers (Jerome, Aisha), each
 * page is opened at 1440x900 and 390x844: a handler's page names no
 * client of the other handler and nothing the manager does not see, and
 * the manager sees both books. Pictures go to docs/broker/look/ob2 and
 * the counts to counts.json beside them (the report quotes them).
 * Finance seats keep the whole book. The broker company is `sahra`.
 */
const BROKER = "/?tenant=sahra";
const OUT = join(process.cwd(), "..", "..", "docs", "broker", "look", "ob2");

const SEATS = [
  { name: "Vikram", seat: "manager" },
  { name: "Jerome", seat: "employee" },
  { name: "Aisha", seat: "emp-019" },
] as const;
type Name = (typeof SEATS)[number]["name"];

const PAGES = [
  { id: "home", path: "home" },
  { id: "tasks", path: "home/tasks" },
  { id: "premiums", path: "bkprem/premiums" },
  { id: "past-due", path: "bkprem/past-due" },
  { id: "cash", path: "bkprem/cash" },
  { id: "group-medical", path: "broker/group-medical" },
  { id: "fleets", path: "broker/fleets" },
  { id: "expiry", path: "broker/expiry/list" },
  { id: "access", path: "broker/access/clients" },
  { id: "overview", path: "crm" },
  { id: "online-quotes", path: "broker/online-quotes" },
] as const;

/** OB2_BEFORE=1 runs the same walk on the code before OB2: nothing is
 * asserted or photographed, the counts go to counts-before.json. */
const BEFORE = process.env["OB2_BEFORE"] === "1";

/** The figure each page states, read from its text (the report quotes
 * them). Absent when the page does not state it. */
const METRICS: Record<string, RegExp> = {
  tasks: /Tasks (\d+) in the list/,
  premiums: /Premiums (\d+) in the list/,
  "past-due": /Overdue premiums (\d+) in the list/,
  cash: /Motor (AED [\d,.]+)/,
  "group-medical": /Group medical (\d+) in the list/,
  fleets: /Fleets (\d+) in the list/,
  expiry: /Client documents expiring (\d+) in the list/,
  overview: /Renewals due (\d+)/,
  home: /(\d+) renewals? (?:is|are) due in 30 days|(\d+) renewals are at risk/,
  "online-quotes": /(\d+) in the list/,
};
const metricOf = (id: string, text: string): string => {
  const m = METRICS[id]?.exec(text);
  return m === null || m === undefined ? "" : m.slice(1).find((x) =>
    x !== undefined) ?? "";
};

const WIDTHS = [{ id: "1440", width: 1440, height: 900 },
  { id: "390", width: 390, height: 844 }] as const;

const book = buildBrokerBook();
/** The two handlers split the clients: AH-01 is Jerome's, AH-02 Aisha's. */
const OWN: Record<Name, string[]> = {
  Vikram: book.clients.map((c) => c.name),
  Jerome: book.clients.filter((c) => c.handler === "AH-01")
    .map((c) => c.name),
  Aisha: book.clients.filter((c) => c.handler === "AH-02")
    .map((c) => c.name),
};
const FOREIGN: Record<Name, string[]> = {
  Vikram: [],
  Jerome: OWN.Aisha.filter((n) => !OWN.Jerome.includes(n)),
  Aisha: OWN.Jerome.filter((n) => !OWN.Aisha.includes(n)),
};

async function signIn(page: Page, seat: string): Promise<void> {
  await page.goto(`${BROKER}#/home`);
  await page.evaluate((r) => {
    localStorage.setItem("staffNow", "1");
    localStorage.setItem("signedIn", r);
  }, seat);
  await page.reload();
}

const textOf = async (page: Page): Promise<string> =>
  (await page.locator("main").first().innerText()).replace(/\s+/g, " ");

const namesIn = (text: string, all: readonly string[]): string[] =>
  all.filter((n) => text.includes(n));

interface Seen { text: string; own: string[]; foreign: string[];
  metric: string; rows: number }
const seen: Record<string, Seen> = {};
const key = (w: string, who: Name, id: string): string => `${w}/${who}/${id}`;

test.describe.configure({ mode: "serial" });

for (const w of WIDTHS) {
  test.describe(`pages at ${w.id}`, () => {
    for (const who of SEATS) {
      test(`${who.name}: every page, no other book`, async ({ page }) => {
        mkdirSync(OUT, { recursive: true });
        await page.setViewportSize({ width: w.width, height: w.height });
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await signIn(page, who.seat);
        for (const p of PAGES) {
          await page.goto(`${BROKER}#/${p.path}`);
          await page.locator("main").first().waitFor();
          await page.waitForTimeout(250);
          const text = await textOf(page);
          const own = namesIn(text, OWN[who.name]);
          const foreign = namesIn(text, FOREIGN[who.name]);
          const rows = await page.locator("main tr[data-client]").count();
          seen[key(w.id, who.name, p.id)] = { text, own, foreign, rows,
            metric: metricOf(p.id, text) };
          if (BEFORE) continue;
          expect(foreign, `${who.name} ${p.id} names the other book`)
            .toEqual([]);
          const over = await page.evaluate(() =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth);
          expect(over, `${p.id} scrolls sideways`).toBeLessThanOrEqual(0);
          if (!BEFORE) await page.screenshot({ path: join(OUT,
            `${p.id}-${who.name.toLowerCase()}-${w.id}.png`) });
        }
        expect(errors).toEqual([]);
      });
    }
  });
}

/** The pages that list clients: the manager's list holds both books.
 * (Home and the task list are a seat's own work, the manager has none.) */
const LISTS = ["premiums", "past-due", "group-medical", "fleets", "expiry",
  "access"];

test("a handler's rows are a subset of the manager's, and add up", () => {
  const counts: Record<string, Record<string, unknown>> = {};
  for (const p of PAGES) {
    counts[p.id] = {};
    for (const who of SEATS) {
      const x = seen[key("1440", who.name, p.id)];
      counts[p.id]![who.name] = x === undefined ? null
        : { figure: x.metric, clients: x.own.length, rows: x.rows };
    }
  }
  writeFileSync(join(OUT, BEFORE ? "counts-before.json" : "counts.json"),
    JSON.stringify(counts, null, 2));
  if (BEFORE) return;
  for (const p of PAGES.filter((x) => LISTS.includes(x.id))) {
    const v = seen[key("1440", "Vikram", p.id)];
    const j = seen[key("1440", "Jerome", p.id)];
    const a = seen[key("1440", "Aisha", p.id)];
    if (v === undefined || j === undefined || a === undefined) continue;
    for (const n of [...j.own, ...a.own]) {
      expect(v.own, `${p.id}: ${n} is on a handler's page, not the ` +
        "manager's").toContain(n);
    }
    // Jerome's and Aisha's names never overlap (their books are split).
    expect(j.own.filter((n) => a.own.includes(n)), p.id).toEqual([]);
  }
  const rows = (id: string) => ({
    v: seen[key("1440", "Vikram", id)]!.own.length,
    j: seen[key("1440", "Jerome", id)]!.own.length,
    a: seen[key("1440", "Aisha", id)]!.own.length });
  // Premiums: the handlers' client names add up to the manager's.
  const prem = rows("premiums");
  expect(prem.j + prem.a).toBeLessThanOrEqual(prem.v);
  expect(prem.j).toBeGreaterThan(0);
  expect(prem.a).toBeGreaterThan(0);
});

test("the pinned company figures stay for finance and the manager",
  async ({ page }) => {
    test.skip(BEFORE, "the walk before OB2 records counts only");
    for (const seat of ["gm", "manager", "emp-026", "emp-027"]) {
      await signIn(page, seat);
      if (seat !== "manager") {
        // The principal broker and the finance seats read it on Home.
        await page.goto(`${BROKER}#/home`);
        await page.locator("main").first().waitFor();
        expect(await textOf(page), seat).toContain("AED 45,659.25");
      }
      await page.goto(`${BROKER}#/bkprem/past-due`);
      await page.locator("main").first().waitFor();
      expect(await textOf(page), seat).toContain("6 in the list");
    }
  });

/** Jerome's (AH-01) client, so Aisha is refused. */
const jerome = (id: string): boolean =>
  book.clients.find((c) => c.id === id)?.handler === "AH-01";
const nameOf = (id: string): string =>
  book.clients.find((c) => c.id === id)?.name ?? "";
const invoice = book.invoices.find((x) => jerome(x.clientId))!;
const group = book.policies.find((x) => x.kind === "medical_group" &&
  jerome(x.clientId))!;
const claim = book.claims.find((x) => jerome(x.clientId))!;
const fleetOwner = book.clients.find((c) => c.kind === "company" &&
  jerome(c.id) && book.vehicles.filter((v) => v.ownerId === c.id)
    .length >= 2)!;

test.describe("one refusal page for anything in another book", () => {
  const cases: [string, string, string, string][] = [
    ["invoice", `bkprem/invoice/${invoice.id}`, "invoice",
      nameOf(invoice.clientId)],
    ["group", `broker-group-medical/${group.clientId}`, "group",
      nameOf(group.clientId)],
    ["fleet", `broker-fleets/company:${fleetOwner.id}`, "fleet",
      fleetOwner.name],
    ["claim", `broker-claimdesk/claim/${claim.id}`, "claim",
      nameOf(claim.clientId)],
  ];
  for (const [name, path, thing, client] of cases) {
    test(`${name}: Aisha reads whose book it is`, async ({ page }) => {
      test.skip(BEFORE, "the walk before OB2 records counts only");
      await signIn(page, "emp-019");
      await page.goto(`${BROKER}#/${path}`);
      await page.locator("main").first().waitFor();
      const text = await textOf(page);
      expect(text).toMatch(new RegExp(`This ${thing} is in .*'s book\\. ` +
        "Ask the sales team manager to reassign it\\."));
      expect(text).not.toContain(client);
    });
  }
});

/* ---- an online buyer, given out by the manager -------------------- */

const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

/** The whole online journey to a paid policy (a new client and lead). */
async function buyOnline(page: Page): Promise<void> {
  await page.goto(`${BROKER}#/get-quote/motor`);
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
  await page.locator("li[data-insurer]").first()
    .getByRole("button", { name: /Choose this quote/ }).click();
  await page.getByLabel("I have read the terms").check();
  await page.getByRole("button", { name: /Pay by card/ }).first().click();
  await page.getByRole("button", { name: /^Pay AED/ }).click();
  await h1(page, "Your policy is issued");
}

async function asStaff(page: Page, seat: string, path: string)
  : Promise<void> {
  await page.evaluate((r) => {
    localStorage.setItem("staffNow", "1");
    localStorage.setItem("signedIn", r);
  }, seat);
  await page.goto(`${BROKER}#/${path}`);
  await page.reload();
  await page.locator("main").first().waitFor();
}

/** The online quotes page, on its "Bought online" list. */
async function bought(page: Page, seat: string): Promise<string> {
  await asStaff(page, seat, "broker/online-quotes");
  // An empty page has no lists to pick from.
  const tab = page.getByRole("button", { name: /Bought online/ });
  if (await tab.count() > 0) await tab.first().click();
  return textOf(page);
}

test.describe("an online buyer", () => {
  test.skip(BEFORE, "the walk before OB2 records counts only");

  test("is the manager's until given out, then only the handler's, with " +
    "its task on Home, in All tasks and on the bell", async ({ page }) => {
    await page.addInitScript(() => {
      if (localStorage.getItem("staffNow") === null) {
        localStorage.removeItem("signedIn");
      }
    });
    await buyOnline(page);

    // Nobody holds it: the manager reads it, a handler does not.
    expect(await bought(page, "manager")).toContain("Mariam Al Demo");
    for (const seat of ["employee", "emp-019"]) {
      expect(await bought(page, seat), seat).not.toContain("Mariam Al Demo");
    }

    // The new lead moves the manager's figures (it is "New", not
    // "Converted").
    await asStaff(page, "manager", "home");
    const queue = page.getByTestId("new-leads");
    await expect(queue).toContainText("New leads to assign (1)");
    await expect(page.locator("main")).toContainText(/Lead intake\s*10/);

    // Given to Aisha: hers alone.
    await queue.getByRole("combobox").selectOption("emp-019");
    await queue.getByRole("button", { name: "Assign", exact: true })
      .click();
    await expect(queue).toContainText("New leads to assign (0)");
    expect(await bought(page, "employee")).not.toContain("Mariam Al Demo");
    expect(await bought(page, "emp-019")).toContain("Mariam Al Demo");

    // Her task is on Home, in All tasks and on the bell.
    await page.goto(`${BROKER}#/home`);
    await expect(page.locator("main")).toContainText(
      "New lead: Mariam Al Demo");
    await page.goto(`${BROKER}#/home/tasks`);
    expect(await textOf(page)).toContain("New lead: Mariam Al Demo");
    await page.getByRole("button", { name: /^Notifications/ }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "New lead: Mariam Al Demo");
  });
});
