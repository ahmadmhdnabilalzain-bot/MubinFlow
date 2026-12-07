import { describe, expect, it } from "vitest";
import { cards, cylinderBp, riskOf, tickKey }
  from "../../src/broker-funnel/price";
import { BLANK_CAR } from "../../src/broker-funnel/samples";
import type { AboutForm, CarForm } from "../../src/broker-funnel/types";

/** The instant quotes: the rating calls the journey makes. */
const TODAY = "2026-10-27";
const about: AboutForm = { name: "Sara Demo", mobile: "0501234567",
  email: "s@demo.example", emirate: "dubai" };
const car: CarForm = { ...BLANK_CAR, make: "Toyota", model: "Corolla",
  year: "2021", plate: "DX A 7012", chassis: "SMP9C2L3R4N5T6V70",
  firstReg: "2021-03-14", testDate: "2026-03-02", dob: "1990-05-14",
  licenceIssue: "2010-06-01", yearsNoClaim: "3", value: "55000" };

describe("the risk the panel rates", () => {
  it("turns the answers into the builder's motor risk", () => {
    const r = riskOf(car, about, TODAY, "comprehensive");
    expect(r).toMatchObject({ line: "motor", vehicleClass: "sedan",
      year: 2021, use: "private", driverAge: 36, yearsNoClaim: 3,
      cover: "comprehensive", emirate: "dubai" });
    expect(r.valueFils).toBe(5_500_000n);
    expect(riskOf({ ...car, body: "sports", privateUse: false,
      plateEmirate: "sharjah" }, about, TODAY, "third_party"))
      .toMatchObject({ vehicleClass: "luxury", use: "business",
        emirate: "sharjah", cover: "third_party" });
  });
});

describe("one card per panel insurer, cheapest first", () => {
  const list = cards(car, about, TODAY, "comprehensive", {});

  it("rates each insurer that takes the car, sorted by total", () => {
    expect(list.length).toBeGreaterThanOrEqual(3);
    const totals = list.map((c) => c.rated.total);
    expect(totals).toEqual([...totals].sort((a, b) =>
      a < b ? -1 : a > b ? 1 : 0));
  });

  it("keeps each insurer's own minimum premium", () => {
    const cheap = cards({ ...car, value: "10000", year: "2020" }, about,
      TODAY, "comprehensive", {});
    expect(new Set(cheap.map((c) => c.rated.premium)).size)
      .toBeGreaterThan(1);
  });

  it("VAT is 5% of premium and extras, in whole fils", () => {
    for (const c of list) {
      const sub = c.rated.subtotal;
      expect(c.rated.vat).toBe((sub * 5n + 50n) / 100n);
      expect(c.rated.total).toBe(sub + c.rated.vat);
    }
  });

  it("badges come only from the figures", () => {
    const low = list.filter((c) => c.badges.includes("lowest"));
    expect(low.length).toBeLessThanOrEqual(1);
    if (low[0] !== undefined) {
      expect(low[0].rated.total).toBeLessThan(list[1]!.rated.total);
    }
    const most = Math.max(...list.map((c) => c.included.length));
    for (const c of list.filter((x) => x.badges.includes("most-covers"))) {
      expect(c.included.length).toBe(most);
    }
  });

  it("an optional extra adds its price and VAT to the total", () => {
    const first = list[0]!;
    const opt = first.rated.addOns.find((a) => a.status === "optional")!;
    const withIt = cards(car, about, TODAY, "comprehensive",
      { [tickKey("comprehensive", first.insurerId)]: [opt.code] })
      .find((c) => c.insurerId === first.insurerId)!;
    expect(withIt.rated.addOnsTotal).toBe(opt.listPrice);
    expect(withIt.rated.total).toBeGreaterThan(first.rated.total);
  });

  it("agency repair wanted ticks the add-on where it is on offer", () => {
    const wanted = cards({ ...car, agency: true }, about, TODAY,
      "comprehensive", {});
    expect(wanted.some((c) => c.rated.addOns.some((a) =>
      a.code === "agency_repair" && a.selected))).toBe(true);
  });
});

describe("third party depends on the engine", () => {
  it("a bigger engine costs more, a small one less", () => {
    const at = (cyl: string) => cards({ ...car, cylinders: cyl }, about,
      TODAY, "third_party", {})[0]!.rated.premium;
    expect(at("6")).toBeGreaterThan(at("4"));
    expect(at("8")).toBeGreaterThan(at("6"));
    expect(at("3")).toBeLessThan(at("4"));
    expect(cylinderBp(4)).toBe(10000);
  });
});
