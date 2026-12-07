import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { nextWorkingDay } from "../../src/broker-funnel/days";
import { cards, tickKey, withBadges, type Card }
  from "../../src/broker-funnel/price";
import { BLANK_CAR } from "../../src/broker-funnel/samples";
import { seenOf } from "../../src/broker-funnel/seen";
import { newJourney } from "../../src/broker-funnel/useJourney";
import { FUNNEL_INITIAL } from "../../src/broker-funnel/state";
import { formProblems, plainList }
  from "../../src/broker-funnel/corporate/submit";
import type { CompanyForm } from "../../src/broker-funnel/corporate/submit";
import { receiptOf } from "../../src/broker-clients/model";
import { receiptNo } from "../../src/broker-portal/docs";
import { withFunnel } from "../../src/broker-funnel/overlay";
import { paid } from "../../src/broker-funnel/complete";

/** FX1: the small fixes from the AW9 walk, in the pure parts. */
const TODAY = "2026-10-27";
const about = { name: "Sara Demo", mobile: "0501234567",
  email: "s@demo.example", emirate: "dubai" as const };
const car = { ...BLANK_CAR, make: "Toyota", model: "Corolla", year: "2021",
  plate: "DX A 7012", chassis: "SMP9C2L3R4N5T6V70",
  firstReg: "2021-03-14", testDate: "2026-03-02", dob: "1990-05-14",
  licenceIssue: "2010-06-01", yearsNoClaim: "3", value: "55000" };

describe("1. quote cards keep the base-price order", () => {
  const base = cards(car, about, TODAY, "comprehensive", {});

  it("ticking an extra changes that card's total, not its place", () => {
    const first = base[0]!;
    const opt = first.rated.addOns.find((a) => a.status === "optional")!;
    const ticked = cards(car, about, TODAY, "comprehensive",
      { [tickKey("comprehensive", first.insurerId)]: [opt.code] });
    expect(ticked.map((c) => c.insurerId))
      .toEqual(base.map((c) => c.insurerId));
    expect(ticked[0]!.rated.total).toBeGreaterThan(first.rated.total);
  });

  it("ticking every card's first extra still keeps the order", () => {
    const all: Record<string, string[]> = {};
    for (const c of base) {
      const o = c.rated.addOns.find((a) => a.status === "optional");
      if (o !== undefined) all[tickKey("comprehensive", c.insurerId)] =
        [o.code];
    }
    expect(cards(car, about, TODAY, "comprehensive", all)
      .map((c) => c.insurerId)).toEqual(base.map((c) => c.insurerId));
  });

  const fake = (id: string, total: bigint): Card => ({ insurerId: id,
    insurerName: id, cover: "comprehensive", included: [], badges: [],
    rated: { total } as unknown as Card["rated"] });

  it("a different cheapest card is tagged, not moved", () => {
    const out = withBadges([fake("a", 200n), fake("b", 150n),
      fake("c", 300n)]);
    expect(out.map((c) => c.insurerId)).toEqual(["a", "b", "c"]);
    expect(out[1]!.badges).toEqual(["cheapest-extras"]);
    expect(out[0]!.badges).not.toContain("lowest");
  });

  it("when the first card stays cheapest it keeps Lowest price", () => {
    const out = withBadges([fake("a", 100n), fake("b", 150n)]);
    expect(out[0]!.badges).toEqual(["lowest"]);
  });
});

describe("2. the follow-up is due the next working day", () => {
  it("skips Saturday and Sunday (the Demo's weekend)", () => {
    expect(nextWorkingDay("2026-10-27")).toBe("2026-10-28"); // Tue
    expect(nextWorkingDay("2026-10-30")).toBe("2026-11-02"); // Fri
    expect(nextWorkingDay("2026-10-31")).toBe("2026-11-02"); // Sat
    expect(nextWorkingDay("2026-11-01")).toBe("2026-11-02"); // Sun
  });
});

describe("3. what the desk sees of an unfinished journey", () => {
  const j0 = newJourney(FUNNEL_INITIAL.brokerFunnel, "motor", null);
  it("shows the car and the cheapest price once quotes were seen", () => {
    const j = { ...j0, about, car, step: "quotes" as const,
      startedOn: TODAY };
    const s = seenOf(j);
    expect(s.car).toBe("Toyota Corolla 2021");
    expect(s.cheapestFils).toBe(Number(cards(car, about, TODAY,
      "comprehensive", {})[0]!.rated.total));
    expect(s.cheapestInsurer).not.toBe("");
  });
  it("shows no price before the quotes step", () => {
    expect(seenOf({ ...j0, about, car, step: "car" }).cheapestFils)
      .toBeNull();
  });
});

describe("12. an empty request form names every missing field", () => {
  const empty: CompanyForm = { company: "", contact: "", email: "",
    phone: "", emirate: "Dubai", licenceFile: "", currentInsurer: "",
    renewalOn: "" };
  it("lists all five at once, in plain words", () => {
    expect(formProblems(empty)).toEqual(["the company name",
      "the trade licence", "the contact name", "a valid email",
      "the phone"]);
    expect(plainList(formProblems(empty))).toBe("the company name, " +
      "the trade licence, the contact name, a valid email and the phone");
  });
  it("a complete company part has none", () => {
    expect(formProblems({ ...empty, company: "Harbour Demo LLC",
      licenceFile: "l.pdf", contact: "A", email: "a@demo.example",
      phone: "050" })).toEqual([]);
    expect(plainList(["one"])).toBe("one");
  });
});

describe("7. Client 360 can name the receipt of an online purchase", () => {
  it("finds the journey's receipt by the invoice number", () => {
    const book = buildBrokerBook();
    const j0 = { ...newJourney(FUNNEL_INITIAL.brokerFunnel, "motor", null),
      about, car };
    const card = cards(car, about, TODAY, "comprehensive", {})[0]!;
    const done = paid(j0, [], card, "card", TODAY, "fnc-0001");
    const f = { journeys: { [done.id]: done }, order: [done.id], next: 2 };
    const live = withFunnel(book as never, f);
    expect(receiptOf(live as never, done.invoiceNo!))
      .toBe(done.receiptNo);
    expect(receiptOf(book as never, "INV-NONE")).toBeNull();
  });
  it("the client app shows the same number as the visitor was given",
    () => {
      expect(receiptNo({ id: "RCT-F0001" } as never)).toBe("RCT-F0001");
      expect(receiptNo({ id: "RC-L-0002" } as never)).toBe("RC-L-0002");
      expect(receiptNo({ id: "pay-abc" } as never)).toBe("RC-ABC");
    });
});
