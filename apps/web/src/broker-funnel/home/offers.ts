import { inputOf, type Form } from "./form";
import {
  homeInsurerById, insurerName, quoteAll, type HomeInput, type HomeInsurer,
  type HomeQuote,
} from "./source";

/** One insurer's offer, side by side with the others. */
export interface Offer {
  insurer: HomeInsurer;
  name: string;
  quote: HomeQuote;
  badges: readonly ("cheapest" | "lowest-excess" | "most-cover")[];
}

const aed = (n: number): string => `AED ${n.toLocaleString("en-GB")}`;
export { aed };

/** Offers for a home, cheapest first. Badges come from the figures
 * only: a badge needs a strictly better figure than every other. */
export function offersFor(h: HomeInput): Offer[] {
  const quotes = quoteAll(h);
  const mk = (q: HomeQuote): Offer => {
    const insurer = homeInsurerById(q.insurerId)!;
    return { insurer, name: insurerName(q.insurerId), quote: q,
      badges: [] };
  };
  const list = quotes.map(mk);
  const cheapest = list[0];
  const out: Offer[] = list.map((o) => ({ ...o, badges: [] }));
  const best = <T,>(pick: (o: Offer) => T, better: (a: T, b: T) => boolean,
    tag: Offer["badges"][number]): void => {
    for (const o of out) {
      if (out.every((x) => x === o || better(pick(o), pick(x)))) {
        (o.badges as ("cheapest" | "lowest-excess" | "most-cover")[])
          .push(tag);
      }
    }
  };
  if (cheapest !== undefined) {
    best((o) => o.quote.totalFils, (a, b) => a < b, "cheapest");
  }
  best((o) => o.insurer.excessContentsAed, (a, b) => a < b,
    "lowest-excess");
  best((o) => o.insurer.itemLimitAed + o.insurer.accommodationAed,
    (a, b) => a > b, "most-cover");
  return out;
}

export const offersOfForm = (f: Form): Offer[] => offersFor(inputOf(f));

/** The differences a buyer compares, in one fixed order. */
export function differences(o: Offer, h: HomeInput): {
  key: string; label: string; value: string }[] {
  const i = o.insurer;
  const rows: { key: string; label: string; value: string }[] = [];
  if (h.contentsFils > 0 || h.belongingsFils > 0) {
    rows.push({ key: "excess", label: "Excess, contents and belongings",
      value: `${aed(i.excessContentsAed)} each claim` });
  }
  if (h.buildingFils > 0) {
    rows.push({ key: "excessB", label: "Excess, building",
      value: `${aed(i.excessBuildingAed)} each claim` });
  }
  if (h.contentsFils > 0) {
    rows.push({ key: "item", label: "Most paid for one item",
      value: aed(i.itemLimitAed) });
    rows.push({ key: "accidental", label: "Accidental damage",
      value: i.accidental === "included" ? "Included"
        : h.accidental ? "Added (in the price)" : "Optional extra" });
  }
  rows.push({ key: "rent", label: "Rent and hotel if you cannot live " +
    "at home", value: aed(h.moreAccommodation
    ? i.accommodationPlusAed : i.accommodationAed) });
  if (h.helpers > 0) {
    rows.push({ key: "helper", label: "Domestic helper cover",
      value: `${h.helpers} included in the price` });
  }
  if (h.liabilityAed > 0) {
    rows.push({ key: "liab", label: "Third-party liability",
      value: aed(h.liabilityAed) });
  }
  return rows;
}
