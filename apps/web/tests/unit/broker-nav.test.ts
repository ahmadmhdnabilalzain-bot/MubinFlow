import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { crmAccess, seatOfState } from "../../src/crm/access";
import { roleKeyFor } from "../../src/nav/broker-places";
import { areasFor, barFor, mayOpen, panelOf }
  from "../../src/nav/registry";
import type { Seat } from "../../src/nav/seats";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * The broker company's navigation (J1): one Insurance word with plain
 * groups, the sales pages open to the sales seats, the back office seats
 * open to premiums and commission, and the bank's navigation untouched.
 */
const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
};
afterEach(() => setTenantConfig(null));

const finance: Seat = { role: "employee", grants: ["finance_officer"] };
const accountant: Seat = { role: "employee", grants: ["accountant"] };
const ids = (who: Parameters<typeof areasFor>[0]): string[] =>
  areasFor(who, "broker").map((a) => a.id);

describe("the broker company", () => {
  it("lists the broker's pages in plain groups under one word", () => {
    use("sahra");
    expect(barFor("gm").slice(0, 2)).toEqual(["home", "broker"]);
    expect(panelOf("gm", "broker").map((g) => g.group.id)).toEqual([
      "clients", "sales", "claims", "group-medical", "fleet",
      "back-office", "insights", "compliance"]);
    const sales = panelOf("gm", "broker")
      .find((g) => g.group.id === "sales")!.areas.map((a) => a.id);
    expect(sales).toEqual(expect.arrayContaining(["crm.pipeline",
      "broker-quotes.list", "crm.renewals"]));
  });

  it("keeps HR, payroll and finance areas under their own words", () => {
    use("sahra");
    expect(barFor("hr")).toEqual(expect.arrayContaining(["people", "pay",
      "reports", "setup"]));
    expect(areasFor("gm", "pay").length).toBeGreaterThan(0);
    // A moved area is listed once, under Insurance, not under Pay.
    expect(areasFor("gm", "pay").map((a) => a.id))
      .not.toContain("crm.pipeline");
  });

  it("the sales team manager and the producers open the sales pages",
    () => {
      use("sahra");
      for (const who of ["manager", "employee"] as const) {
        expect(ids(who)).toEqual(expect.arrayContaining(["crm.pipeline",
          "crm.renewals", "broker-quotes.list"]));
        expect(mayOpen(who, { section: "crm", rest: ["pipeline"] }))
          .toBe(true);
      }
    });

  it("the back office opens premiums and commission, the rest do not",
    () => {
      use("sahra");
      for (const seat of [finance, accountant]) {
        expect(ids(seat)).toEqual(expect.arrayContaining([
          "bkprem.premiums", "bkprem.pastdue", "bkprem.cash",
          "broker-commission.overview", "broker-commission.statements"]));
        expect(mayOpen(seat, { section: "broker-commissions",
          rest: ["overview"] })).toBe(true);
      }
      // A producer and the sales team manager never see commission.
      for (const who of ["employee", "manager"] as const) {
        expect(ids(who)).not.toContain("broker-commission.overview");
        expect(mayOpen(who, { section: "broker-commissions",
          rest: ["overview"] })).toBe(false);
      }
    });

  it("insights are refused by address to a producer", () => {
    use("sahra");
    const r = { section: "broker-insights" as const, rest: [] };
    expect(mayOpen("gm", r)).toBe(true);
    expect(mayOpen("manager", r)).toBe(true);
    expect(mayOpen("employee", r)).toBe(false);
  });

  it("the IT seat sees no broker page and no sales page", () => {
    use("sahra");
    expect(ids("it")).toEqual([]);
    expect(barFor("it")).not.toContain("broker");
    expect(mayOpen("it", { section: "crm", rest: ["pipeline"] }))
      .toBe(false);
  });

  it("names the seats as a broker does", () => {
    use("sahra");
    expect(roleKeyFor("gm", "shell.roleGm")).toBe("shell.roleBrokerGm");
    expect(roleKeyFor("manager", "shell.roleManager"))
      .toBe("shell.roleBrokerManager");
    expect(roleKeyFor("employee", "shell.roleEmployee"))
      .toBe("shell.roleBrokerEmployee");
    // HR and IT keep their words.
    expect(roleKeyFor("hr", "shell.roleHr")).toBe("shell.roleHr");
  });

  it("the CRM is worked by the sales seats, read by the back office",
    () => {
      const st = (role: Seat["role"], grants: Seat["grants"] = []) =>
        seatOfState({ role, seatGrants: grants, readOnly: false,
          crm: { sector: "broker" } });
      expect(crmAccess(st("manager"))).toBe("manager");
      expect(crmAccess(st("employee"))).toBe("rep");
      expect(crmAccess(st("employee", ["finance_officer"]))).toBe("read");
      expect(crmAccess(st("it"))).toBe("none");
    });
});

describe("the bank", () => {
  it("has no Insurance word, no broker page and no new access", () => {
    expect(barFor("gm")).not.toContain("broker");
    expect(barFor("manager")).not.toContain("broker");
    expect(areasFor("gm", "broker")).toEqual([]);
    expect(mayOpen("manager", { section: "crm", rest: ["pipeline"] }))
      .toBe(false);
    expect(roleKeyFor("gm", "shell.roleGm")).toBe("shell.roleGm");
    expect(crmAccess(seatOfState({ role: "manager", seatGrants: [],
      readOnly: false }))).toBe("none");
  });
});
