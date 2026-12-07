import type { Supplier } from "./model";

/**
 * The insurance broker's supplier list (broker edition, B4): the
 * bank's rows with the garage renamed so the company name carries
 * "Demo" (every company in the broker demo is fictional and says so).
 * Ids, tax numbers and dates stay, so every link keeps working.
 */
const RENAMED: Readonly<Record<string, [string, string]>> = {
  "sup-s2": ["Al Noor Demo Auto Garage LLC",
    "ورشة النور التجريبية للسيارات ذ.م.م"],
};

export const brokerSuppliers = (bank: readonly Supplier[]):
  readonly Supplier[] => bank.map((s) => {
  const r = RENAMED[s.id];
  return r === undefined ? s : { ...s, name: r[0], nameAr: r[1] };
});
