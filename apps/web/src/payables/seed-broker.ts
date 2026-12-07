import type { Supplier } from "./model";
import { BROKER_SUPPLIER_NAMES } from "./names-broker";

/**
 * The insurance broker's supplier list (broker edition, B4 and LK5):
 * the bank's rows with every company renamed so its name carries
 * "Demo" (every company in the broker demo is fictional and says so;
 * the names are in names-broker.ts, shared with the asset register and
 * the sample files). Ids, tax numbers and dates stay, so every link
 * keeps working. The garage keeps B4's Arabic name; the other Arabic
 * names stay as shipped (Arabic is parked).
 */
const ARABIC: Readonly<Record<string, string>> = {
  "sup-s2": "ورشة النور التجريبية للسيارات ذ.م.م",
};

export const brokerSuppliers = (bank: readonly Supplier[]):
  readonly Supplier[] => bank.map((s) => ({ ...s,
  name: BROKER_SUPPLIER_NAMES[s.name] ?? s.name,
  nameAr: ARABIC[s.id] ?? s.nameAr }));
