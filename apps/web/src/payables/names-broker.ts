import { isBrokerNow } from "../demo/data/by-workforce";

/**
 * The broker company's names for the demo suppliers (broker edition):
 * the same suppliers, TRNs and addresses, with "Demo" in each name so
 * no company reads as a real one. One table, read by the payables seed,
 * the asset register, the e-invoice sample and the document reader's
 * sample files; the bank's names are never edited (the map is used only
 * while the broker company is on). No Arabic is written (it stays
 * parked): the Arabic slot repeats the English.
 */
export const BROKER_SUPPLIER_NAMES: Readonly<Record<string, string>> = {
  "Gulf Peak Technology Trading LLC": "Gulf Peak Demo Technology Trading LLC",
  "Al Noor Auto Garage LLC": "Al Noor Demo Auto Garage LLC",
  "Desert Rose Stationery Trading": "Desert Rose Demo Stationery Trading",
  "Cloudline Software FZ-LLC": "Cloudline Demo Software FZ-LLC",
  "Tamkeen Training Institute": "Tamkeen Demo Training Institute",
  "Harbour Gate Document Services LLC":
    "Harbour Gate Demo Document Services LLC",
  "Blue Dune Office Furniture LLC": "Blue Dune Demo Office Furniture LLC",
  "Oasis Print Works LLC": "Oasis Demo Print Works LLC",
};

/** The supplier's name as the company in force shows it. */
export const supplierName = (name: string): string =>
  isBrokerNow() ? BROKER_SUPPLIER_NAMES[name] ?? name : name;
