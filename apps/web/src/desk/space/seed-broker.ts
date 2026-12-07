import { placeLabel } from "@payroll/demo-data/workforce";
import type { Zone } from "./seed";

/**
 * The broker's office floors (broker edition, B4). The bank's zones
 * (seed.ts) are untouched. The broker has offices, not branches, and
 * each zone's site must spell the place the way the people list does,
 * so the teams and the floors meet. Built when read: the workforce is
 * chosen after the modules load.
 */
const SITE_KEY: Readonly<Record<string, string>> = {
  "Head office, Abu Dhabi": "hq-abu-dhabi",
  "Khalidiya branch, Abu Dhabi": "br-khalidiya",
  "Al Ain branch": "br-al-ain",
};

export const brokerZones = (bank: readonly Zone[]): readonly Zone[] =>
  bank.map((z) => {
    const key = SITE_KEY[z.site];
    const floor = z.name.en === "Branch floor"
      ? { en: "Office floor", ar: "طابق المكتب" } : z.name;
    return { ...z, site: key === undefined ? z.site : placeLabel(key),
      name: floor };
  });
