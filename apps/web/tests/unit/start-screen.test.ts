import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { clientScope } from "../../src/broker-client/scope";
import { brokerBook, clientSeatOffered, companyContactsOffered,
  isBrokerCompany }
  from "../../src/broker-client/viewer";
import { buildDemoData } from "../../src/demo/data/adapter";
import { mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { INITIAL } from "../../src/demo/state";
import {
  CUSTOMERS, DOORS, clientAddress, contactSignIn, customerSignIn,
  journeyReady, noPage, staffSeats, startScreenShows,
} from "../../src/start/start";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * The broker start screen: which door shows when, and that each
 * person maps to the right seat. Pure rules (src/start/start.ts).
 */
const useTenant = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
afterEach(() => setTenantConfig(null));

const A = { signedIn: false, hash: "", broker: true };

describe("when the start screen shows", () => {
  it("shows for the broker with nobody in and no page in the address", () => {
    for (const hash of ["", "#", "#/", "#/home", "#/home/"]) {
      expect(startScreenShows({ ...A, hash }), hash).toBe(true);
    }
  });

  it("never shows over a deep link", () => {
    for (const hash of ["#/broker/renewals", "#/client-invite/x",
      "#/get-quote/motor", "#/careers"]) {
      expect(noPage(hash), hash).toBe(false);
      expect(startScreenShows({ ...A, hash }), hash).toBe(false);
    }
  });

  it("shows over a customer-app address when nobody is signed in", () => {
    // FX11: signing out of the customer app, or opening its address
    // signed out, goes to the three doors and never to the staff list.
    for (const hash of ["#/client", "#/client/", "#/client/cover",
      "#/client/claims/new", "#/client/get-quote"]) {
      expect(noPage(hash), hash).toBe(false);
      expect(clientAddress(hash), hash).toBe(true);
      expect(startScreenShows({ ...A, hash }), hash).toBe(true);
      expect(startScreenShows({ ...A, hash, signedIn: true }), hash)
        .toBe(false);
      expect(startScreenShows({ ...A, hash, broker: false }), hash)
        .toBe(false);
    }
    expect(clientAddress("#/client-invite/qt_x")).toBe(false);
    expect(clientAddress("#/clients")).toBe(false);
  });

  it("never shows once someone is signed in", () => {
    expect(startScreenShows({ ...A, signedIn: true })).toBe(false);
  });

  it("never shows for the bank, whatever the address", () => {
    for (const hash of ["", "#/", "#/home"]) {
      expect(startScreenShows({ ...A, hash, broker: false })).toBe(false);
    }
    useTenant("zarqan");
    expect(isBrokerCompany()).toBe(false);
    useTenant("sahra");
    expect(isBrokerCompany()).toBe(true);
  });

  it("has the three doors in the told order", () => {
    expect(DOORS).toEqual(["customer", "company", "brokerage"]);
  });
});

describe("the customer door", () => {
  it("names the three people and the new visitor", () => {
    expect(CUSTOMERS.map((c) => [c.name, c.clientId])).toEqual([
      ["Faisal Barakat", "cli-053"], ["Nadia Aziz", "cli-099"],
      ["Mazen Farouk", "cli-016"],
      ["New visitor, no policy yet", null]]);
  });

  it("signs each person in as that client, and the broker offers it", () => {
    useTenant("sahra");
    const book = brokerBook();
    for (const c of CUSTOMERS) {
      if (c.clientId === null) continue;
      expect(customerSignIn(c.clientId)).toEqual({ role: "employee",
        meId: null, clientId: c.clientId });
      expect(clientSeatOffered(c.clientId), c.name).toBe(true);
      expect(book.clients.find((x) => x.id === c.clientId)?.name)
        .toBe(c.name);
    }
  });

  it("each person has cover to show on the dashboard", () => {
    useTenant("sahra");
    const book = brokerBook();
    for (const c of CUSTOMERS) {
      if (c.clientId === null) continue;
      expect(clientScope(book, c.clientId).policyIds.size, c.name)
        .toBeGreaterThan(0);
    }
  });

  it("a signed-in customer reaches the client app, no staff page", () => {
    useTenant("sahra");
    const s = { ...INITIAL, signedIn: true, clientId: "cli-099" };
    expect(mayOpen(seatOf(s), { section: "client", rest: [] }))
      .toBe(true);
    expect(mayOpen(seatOf(s), { section: "pay-run", rest: [] }))
      .toBe(false);
  });

  it("a journey link counts as ready only when its page exists", () => {
    expect(journeyReady("#/home")).toBe(true);
    expect(journeyReady("#/no-such-page-xyz")).toBe(false);
  });
});

describe("the company door", () => {
  it("lists the showcase company's two contacts, nobody for the bank", () => {
    useTenant("sahra");
    const mine = companyContactsOffered()
      .filter((c) => c.companyId === "cli-001");
    expect(mine.map((c) => c.job)).toEqual([
      "HR and Administration Manager", "Fleet and Operations Manager"]);
    useTenant("zarqan");
    expect(companyContactsOffered()).toEqual([]);
  });

  it("each contact signs in as the company, saying who is asking", () => {
    useTenant("sahra");
    for (const c of companyContactsOffered()) {
      const who = contactSignIn(c.companyId, c.id);
      expect(who).toEqual({ role: "employee", meId: null,
        clientId: c.companyId, contactId: c.id });
      expect(clientSeatOffered(c.companyId, c.id), c.name).toBe(true);
      expect(brokerBook().clients.find((x) => x.id === c.companyId)?.name)
        .toMatch(/Demo/);
    }
  });
});

describe("the brokerage door", () => {
  it("maps each seat to the person and role the sign-in page gives", () => {
    useTenant("sahra");
    const d = buildDemoData();
    const seats = staffSeats(d);
    expect(seats.map((x) => x.seat)).toEqual(["Principal broker",
      "Sales team manager", "Account handler", "Account handler",
      "Finance officer",
      "Accountant", "HR"]);
    const by = Object.fromEntries(seats.map((x) => [x.key, x]));
    expect(by["gm"]?.who).toEqual({ role: "gm", meId: null });
    expect(by["manager"]?.who).toEqual({ role: "manager", meId: null });
    expect(by["employee"]?.who).toEqual({ role: "employee", meId: null });
    expect(by["hr"]?.who).toEqual({ role: "hr", meId: null });
    expect(by["finance"]?.who.grants).toContain("finance_officer");
    expect(by["accountant"]?.who.grants).toContain("accountant");
    for (const x of seats) {
      expect(d.people.person(x.personId), x.key).not.toBeNull();
      expect(x.sees.length, x.key).toBeGreaterThan(0);
    }
  });
});
