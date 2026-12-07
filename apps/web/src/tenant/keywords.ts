import { tenantConfig } from "./tenant";

/**
 * Menu and search keywords as this tenant should match them. The
 * keyword lists in nav/areas are written once, for every sector, and
 * some name the Central Bank or a bank's exit rule. A broker places
 * risk with insurers and names no authority, so for a broker those
 * words are dropped from what search matches (the area itself, its
 * label and its other words stay). Every other tenant gets the list
 * unchanged.
 */
const BANK_RULEBOOK = new RegExp("\\b(cbuae|central bank|" +
  "authorised individual|non-objection|banks insurers)\\b", "gi");

export const searchKeywords = (kw: string | undefined): string => {
  const own = kw ?? "";
  return tenantConfig().sector.profile === "broker"
    ? own.replace(BANK_RULEBOOK, " ").replace(/\s+/g, " ").trim() : own;
};
