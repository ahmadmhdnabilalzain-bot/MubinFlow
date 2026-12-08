import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildRegistry, registry } from "../../src/kernel/registry";

/**
 * Deleting the module leaves the rest standing (LEDGER 24dm: the master
 * has everything on and no switches; what makes a client copy safe is
 * the one-way dependency, ports with a fallback and industry as data).
 * "Delete" here means: take the crm module out of the registry, as
 * deleting its folders does, and see that nothing else notices.
 */
const all = registry().modules;
const without = all.filter((m) => m.id !== "crm");
const kept = buildRegistry(without);

describe("the registry without the crm module", () => {
  it("has the module to take out, and the rest after it", () => {
    expect(all.map((m) => m.id)).toContain("crm");
    expect(without).toHaveLength(all.length - 1);
  });

  it("passes check(): no clash, no module requiring crm", () => {
    expect(() => kept.check()).not.toThrow();
    for (const m of without) {
      expect(m.requires ?? [], m.id).not.toContain("crm");
    }
  });

  it("has no crm area, section, item kind, slice or action type", () => {
    const ids = kept.areas().map((a) => a.id);
    expect(ids.filter((i) => i.startsWith("crm."))).toEqual([]);
    expect(ids).not.toContain("setup.crm-templates");
    expect(kept.areas().filter((a) => a.group === "sales")).toEqual([]);
    expect(kept.sections()).not.toContain("crm");
    expect(kept.itemKinds().filter((k) => /crm/.test(k))).toEqual([]);
    expect(Object.keys(kept.slices().initial)).not.toContain("crm");
    expect([...kept.slices().reducers.keys()]
      .filter((t) => t.startsWith("crm-"))).toEqual([]);
    expect([...kept.audit().keys()].filter((t) => t.startsWith("crm-")))
      .toEqual([]);
  });

  it("the full registry did have all of them (the test can fail)", () => {
    const ids = registry().areas().map((a) => a.id);
    expect(ids.filter((i) => i.startsWith("crm."))).toHaveLength(9);
    expect(ids).toContain("setup.crm-templates");
    expect(registry().sections()).toContain("crm");
    expect(Object.keys(registry().slices().initial)).toContain("crm");
    expect(registry().ownerOf("area", "crm.quotes")).toBe("crm");
  });

  it("no other module's areas, notes, tasks or tiles name crm", () => {
    const named = (id: string): boolean => /^crm([.\-]|$)/.test(id);
    for (const m of without) {
      const own = [
        ...(m.areas?.() ?? []).flatMap((g) => g.areas.map((a) => a.id)),
        ...(m.notes?.() ?? []).map((n) => n.id),
        ...(m.tailNotes?.() ?? []).map((n) => n.id),
        ...(m.tasks?.() ?? []).map((t) => t.id),
        ...(m.tiles?.() ?? []).map((t) => t.id),
      ];
      expect(own.filter(named), m.id).toEqual([]);
      for (const g of m.areas?.() ?? []) {
        for (const a of g.areas) {
          if (typeof a.route !== "function") {
            expect(a.route.section, a.id).not.toBe("crm");
          }
        }
      }
    }
    expect(kept.notes().filter((n) => named(n.id))).toEqual([]);
    expect(kept.tasks().filter((t) => named(t.id))).toEqual([]);
  });

  it("the other notes and tasks still come from the others", () => {
    expect(kept.notes().length).toBe(registry().notes().length - 1);
    expect(kept.tasks().length).toBe(registry().tasks().length - 1);
    expect(registry().notes().map((n) => n.id)).toContain("crm");
    expect(kept.areas().length).toBe(registry().areas().length -
      registry().areas().filter((a) => registry().ownerOf("area", a.id)
        === "crm").length);
  });
});

/* ---- the registrations to remove ---------------------------------- */

const REPO = resolve(import.meta.dirname, "..", "..", "..", "..");
const OWN_NAME = /(^|[-_.])crm([-_.]|$)/i;
/** The module's own files: a folder or a file named for it. */
const ownedPath = (rel: string): boolean =>
  rel.split("/").some((seg) => OWN_NAME.test(seg));

/** What a real registration looks like: a path, an id, an identifier or
 * a quoted module name. The bare word "CRM" in a CV or a sentence, or
 * letters that happen to spell it, are not registrations. */
const REGISTRATION = new RegExp("(/crm\\b|\\bcrm[-._]|[-._\"']crm\\b|" +
  "\\bCrm[A-Z]|\\bCRM_|\\bcrm[A-Z]|registerCrm|\"crm\"|sales_(manager|rep))");

/** Files the test suite writes itself (leak-route lists .d, .t and .x,
 * golden text):
 * the removal kit regenerates them (LEAK_ROUTES_WRITE=1, the golden
 * spec), so they are one registration, not one per file. */
const GENERATED = /^apps\/web\/e2e\/(leak-routes\.[dstx]\/|golden\/)/;

function mentions(): string[] {
  const roots = ["apps/web/src", "apps/web/tests", "apps/web/e2e",
    "apps/web/scripts", "apps/web/package.json"];
  for (const p of readdirSync(join(REPO, "packages"))) {
    for (const d of ["src", "tests", "migrations", "package.json"]) {
      roots.push(`packages/${p}/${d}`);
    }
  }
  const out: string[] = [];
  const walk = (abs: string): void => {
    let st;
    try { st = statSync(abs); } catch { return; }
    const rel = relative(REPO, abs);
    if (st.isDirectory()) {
      if (/(^|\/)(node_modules|dist)$/.test(rel)) return;
      for (const n of readdirSync(abs)) walk(join(abs, n));
      return;
    }
    if (ownedPath(rel) || GENERATED.test(rel) ||
      !/\.(ts|tsx|json|mjs|sql|css|md)$/.test(rel)) {
      return;
    }
    if (REGISTRATION.test(readFileSync(abs, "utf8"))) out.push(rel);
  };
  roots.forEach((r) => walk(join(REPO, r)));
  return out.sort();
}

/**
 * Every file outside the crm folders and the files named for it that
 * says "crm" (real findings from a search of the sources, 30 Nov 2026).
 * A new stray registration fails this test loudly: add it here only
 * with a reason, and so to the list of things a client copy removes.
 */
const REGISTRATIONS_TO_REMOVE: Record<string, string> = {
  // The web app.
  "apps/web/src/api/contract.ts": "re-exports the crm shapes and the " +
    "shipped templates from @payroll/contract",
  "apps/web/src/nav/seats.ts": "seat grants sales_manager and " +
    "sales_rep, and crm area ids on the finance read grants",
  "apps/web/src/setup/home/summary.ts": "the Setup home line for " +
    "setup.crm-templates",
  "apps/web/src/i18n/en/errors.ts": "CRM_* error texts (English)",
  "apps/web/src/i18n/ar/errors.ts": "CRM_* error texts (Arabic)",
  "apps/web/scripts/e2e-shards.mjs": "the crm e2e spec in a shard",
  "apps/web/e2e/shards.d/sales.json": "the sales group's shard list " +
    "(deleted whole by the kit)",
  // Generated lists (e2e/leak-routes.d, .s and .t, e2e/golden) are not listed
  // here: the kit regenerates them (LEAK_ROUTES_WRITE=1, golden spec).
  // Web tests that list every module, area, action or state slice.
  // Broker links (the broker edition's cross-module links): it points at
  // the broker CRM's opportunity pages and applies its access rule, so a
  // client copy without the crm module removes the whole folder.
  "apps/web/src/broker-client/useClientView.ts": "the client app's book " +
    "reads the crm placements for an online buyer's policy number",
  "apps/web/src/broker-funnel/health/HealthJourney.tsx": "reads the issued " +
    "placement's policy number from the crm slice",
  "apps/web/src/broker-funnel/health/state.ts": "the health slice writes " +
    "the crm slice through staff.crm.ts",
  "apps/web/src/broker-funnel/health/useBook.ts": "reads the crm " +
    "placements for the staff book",
  "apps/web/src/broker-assist/visible.ts": "the assistant's book reads the " +
    "crm placements for an online home buyer's policy number",
  "apps/web/src/broker-funnel/home/HomeJourney.tsx": "reads the issued " +
    "placement's policy number from the crm slice",
  "apps/web/src/broker-funnel/home/state.ts": "the home slice reads the " +
    "crm record of the story it just told",
  "apps/web/src/broker-funnel/home/useBook.ts": "reads the crm " +
    "placements for the staff book",
  "apps/web/tests/unit/broker-funnel-home.test.ts": "walks the crm " +
    "story of an online home purchase",
  "apps/web/e2e/broker-home-journey.spec.ts": "opens the crm leads an " +
    "online home purchase made",
  "apps/web/tests/unit/broker-funnel-health.test.ts": "walks the crm " +
    "story of an online purchase",
  "apps/web/tests/unit/broker-fx11.test.ts": "buys an online health plan " +
    "through the crm actions, then asks the assistant as that buyer",
  "apps/web/tests/unit/broker-fx7.test.ts": "walks the crm story of an " +
    "online purchase (owner, value, numbers)",
  "apps/web/e2e/broker-health-journey.spec.ts": "opens the crm leads and " +
    "activities an online purchase made",
  "apps/web/src/broker-clients/live.ts": "Client 360 reads the crm " +
    "placements for an online buyer's policy number",
  "apps/web/src/broker-links/model.ts": "reads a crm opportunity id",
  "apps/web/src/broker-premiums/hooks.ts": "the premium book reads " +
    "the crm placements issued in Bind and issue",
  "apps/web/src/broker-premiums/issued.ts": "issued crm placements " +
    "become premium invoices",
  // Broker quotations made for a sales opportunity (CR1): the quotation
  // keeps the desk's opportunity id and asks the desk to link it. A
  // client copy without the crm module removes the link steps; an id
  // with no opportunity reads "None linked".
  "apps/web/src/broker-quotes/Builder.tsx": "starts a quotation from a " +
    "crm opportunity (?opp=) and keeps its id on the quotation",
  "apps/web/src/broker-quotes/Detail.tsx": "shows the crm opportunity " +
    "the quotation is on",
  "apps/web/src/broker-quotes/desk.ts": "passes the crm opportunity id " +
    "to the acceptance step",
  "apps/web/src/broker-quotes/opp-link.ts": "reads a crm opportunity's " +
    "name and stage through the pipeline port",
  "apps/web/src/broker-quotes/state.ts": "the quotation's meta keeps " +
    "the crm opportunity id",
  "apps/web/src/broker-quotes/useBq.tsx": "asks the crm desk to link a " +
    "saved quotation to its opportunity",
  "apps/web/tests/unit/broker-company.test.ts": "wires the crm pipeline " +
    "port to check the opportunity a quote request makes",
  "apps/web/e2e/broker-co1.spec.ts": "opens the crm pipeline to see " +
    "the opportunity a company's quote request made",
  "apps/web/tests/unit/broker-comms-inbound.test.ts": "wires the crm " +
    "pipeline port to check the task a client's message makes",
  "apps/web/e2e/broker-fx12.spec.ts": "opens the crm activities to " +
    "see the task a company's message made",
  "apps/web/e2e/broker-fx5.spec.ts": "opens the crm activities to see " +
    "the task a company's vehicle request made for the handler",
  "apps/web/tests/unit/broker-fx5.test.ts": "wires the crm pipeline " +
    "port to check the handler task a vehicle request makes",
  "apps/web/src/broker-property/useProperty.ts": "reads the owner of " +
    "the lead a property request made, for the own-book rule",
  "apps/web/tests/unit/broker-property.test.ts": "wires the crm " +
    "pipeline port to check the lead and task a property request makes",
  "apps/web/src/home/broker/facts.ts": "broker Home facts read the " +
    "crm slice for issued placements",
  "apps/web/src/home/broker/BrokerHome.tsx": "the manager's Home lists " +
    "the crm leads nobody owns yet (New leads to assign)",
  "apps/web/src/broker-links/targets.ts": "link targets in the crm " +
    "pages and the crm access rule",
  "apps/web/tests/unit/broker-links.test.ts": "checks the crm access rule",
  "apps/web/src/broker-funnel/Unfinished.tsx": "the online quotes page " +
    "reads the desk's leads to find who holds each online buyer (OB2); " +
    "goes with the broker-funnel folder",
  "apps/web/src/home/broker/inbox.ts": "the broker To-do and bell name " +
    "the desk's task \"New lead\" given to a salesperson (OB2)",
  "apps/web/tests/unit/broker-ob2-book.test.ts": "builds a desk task and " +
    "leads to check Home, the bell and Lead intake (OB2)",
  "apps/web/e2e/broker-ob2.spec.ts": "walks the sales overview and the " +
    "desk's online buyers as each seat (OB2)",
  "apps/web/e2e/broker-book.spec.ts": "opens the crm leads page as the " +
    "manager and as a salesperson to check the book rule",
  "apps/web/tests/unit/broker-book.test.ts": "checks the crm desk follows " +
    "an assignment (leads, tasks, a client's opportunities and renewals)",
  "apps/web/tests/unit/broker-book-consistency.test.ts": "checks the crm " +
    "pipeline totals equal the rows a salesperson sees",
  "apps/web/e2e/broker-links.spec.ts": "opens crm pages from broker pages",
  "apps/web/e2e/broker-client.spec.ts": "checks a client is refused the " +
    "crm pages",
  "apps/web/tests/unit/boundaries.test.ts": "allows @payroll/engine/crm",
  "apps/web/tests/unit/helpers/optional-ids.ts": "id list the boundary " +
    "test scans; a missing folder is skipped, so harmless to leave",
  "apps/web/src/ui/moneyScan.ts": "a comment names the crm templates " +
    "route; harmless to leave",
  "apps/web/tests/unit/module-boundary.test.ts": "fixtures and the " +
    "known-exception list name crm; harmless to leave",
  "apps/web/tests/unit/helpdesk-boundary.test.ts": "the helpdesk's own " +
    "boundary test names the crm folder it must never import",
  "apps/web/src/broker-funnel/Journey.tsx": "reads the demo store's crm " +
    "leads to know a personal quote link's lead; with no crm there are no " +
    "leads, so only the open links work (the file goes with the " +
    "broker-funnel folder)",
  "apps/web/src/broker-funnel/known.ts": "reads the crm leads (a " +
    "structural type, no crm import) for personal quote links; goes " +
    "with the broker-funnel folder",
  "apps/web/e2e/broker-funnel.spec.ts": "opens crm pages (Bind and " +
    "issue, leads, follow-ups) to check the desk side of an online " +
    "purchase; goes with the broker-funnel folder",
  "apps/web/e2e/broker-fx1.spec.ts": "opens crm pages (follow-ups, " +
    "contacts, Bind and issue) to check the desk side of the AW9 " +
    "fixes; goes with the broker-funnel folder",
  "apps/web/tests/unit/broker-funnel-staff.test.ts": "walks the crm " +
    "steps of an online purchase; goes with the broker-funnel folder",
  "apps/web/src/nav/broker-places.ts": "places crm areas under the broker " +
    "word by id; an id with no area is never listed, so harmless to leave",
  "apps/web/src/home/broker/groups.tsx": "broker Home tiles open crm pages " +
    "by area id; a tile whose area is gone is left out, harmless to leave",
  "apps/web/tests/unit/broker-nav.test.ts": "the broker nav test names crm " +
    "pages; harmless to leave",
  "apps/web/tests/unit/module-state.test.ts": "the helpdesk's crm adapter " +
    "is a reviewed module-level state",
  "apps/web/tests/unit/kernel-registry.test.ts": "the inbox note and " +
    "task id lists name crm (its areas, action types and state keys " +
    "live in src/crm/kernel.expect.ts and go with the folder)",
  // The packages.
  "packages/api/src/app.ts": "mounts registerCrmRoutes",
  "packages/api/tests/helpers/api-flow.ts": "crm in the flow helper",
  "packages/api/tests/helpers/seed-rows.ts": "crm seed rows",
  "packages/api/tests/leak.test.ts": "crm tables in the leak test",
  "packages/api/tests/wfh-settings.test.ts": "lists crm_contacts.title " +
    "as a personal-data column",
  "packages/contract/src/errors.ts": "re-exports the crm error codes",
  "packages/contract/src/examples.ts": "re-exports the crm examples",
  "packages/contract/src/index.ts": "re-exports crm, crm-templates, " +
    "crm-api",
  "packages/contract/src/registry.ts": "adds the crm routes to the table",
  "packages/contract/src/routes.ts": "adds the crm route paths",
  "packages/engine/package.json": "the ./crm export",
  "packages/engine/tests/purity.test.ts": "lists the crm engine files " +
    "and the ./crm entry point map",
};
/* Also removed with the module, but with no "crm" in the text:
 * apps/web/src/nav/groups.ts holds the group "sales" (only crm areas
 * use it: asserted above), and migration 951_crm.sql, the crm folders
 * of packages/api and packages/engine, and the crm-named files of
 * packages/contract are found by name. */

describe("the registrations a client copy removes", () => {
  it("are exactly the listed files (a stray one fails here)", () => {
    expect(mentions()).toEqual(Object.keys(REGISTRATIONS_TO_REMOVE).sort());
  });

  it("the module's own files are found by folder and by name", () => {
    const names = (dir: string): string[] => readdirSync(join(REPO, dir));
    expect(names("apps/web/src")).toContain("crm");
    expect(names("packages/api/src")).toContain("crm");
    expect(names("packages/engine/src")).toContain("crm");
    expect(names("packages/api/migrations")).toContain("951_crm.sql");
    expect(names("packages/contract/src")).toEqual(expect.arrayContaining([
      "crm.ts", "crm-api.ts", "crm-templates.ts", "routes-crm.ts"]));
  });

  it("the kernel, the shell and finance are not on the list", () => {
    const keys = Object.keys(REGISTRATIONS_TO_REMOVE);
    for (const k of keys) {
      expect(k).not.toMatch(
        /\/(kernel|shell|ledger|payables|recon|payrun|pay|people)\//);
    }
    expect(readFileSync(join(REPO, "apps/web/src/nav/groups.ts"), "utf8"))
      .toContain('"sales"');
  });
});
