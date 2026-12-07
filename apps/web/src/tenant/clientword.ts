import { term } from "../demo/data/by-workforce";

/**
 * The company's word for the people it sells to. The shipped (bank)
 * word is "customer"; a broker says "client". The shared Sales and
 * Ledger screens are written once with "customer", so this lever
 * rewrites the ENGLISH text as it is read: the bank's strings stay
 * byte-identical (for the bank it returns the same text), and the
 * broker reads "client". It reads the trade term at call time, never
 * at module load, as the workforce is chosen after the modules load.
 * Arabic already says "al-omala" for both and is left alone.
 */
export const clientWords = (text: string): string => {
  const w = term("client");
  if (w === "customer") return text;
  const cap = w.charAt(0).toUpperCase() + w.slice(1);
  return text.replace(/\bcustomer/g, w).replace(/\bCustomer/g, cap);
};
