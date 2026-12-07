import { term } from "./by-workforce";

/**
 * The company's word for the people it sells to. The shipped (bank)
 * word is "customer"; a broker says "client". Shared screens are
 * written once with "customer", so this lever rewrites the ENGLISH
 * text as it is read: the bank's strings stay byte-identical (for the
 * bank it returns the same text). It reads the trade term at call
 * time, never at module load, as the workforce is chosen after the
 * modules load. Arabic already says "al-omala" for both.
 *
 * Lives under demo/data so a module that may not import the tenant
 * folder (the sales module's boundary test) can use it;
 * tenant/clientword.ts re-exports it.
 */
export const clientWords = (text: string): string => {
  const w = term("client");
  if (w === "customer") return text;
  const cap = w.charAt(0).toUpperCase() + w.slice(1);
  return text.replace(/\bcustomer/g, w).replace(/\bCustomer/g, cap);
};
