import { defineModule } from "../../kernel/define";
import type { Area } from "../../nav/types";

/** The bank records page: the SWIFT code check of each bank record. */
const AREAS: readonly Area[] = [
  { id: "pay.bank-records", section: "pay", group: "imports",
    label: { en: "SWIFT bank records",
      ar: "السجلات البنكية وسويفت" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "payhist", rest: ["banks"] },
    keywords: "swift bic code bank record iban account bank details" },
];

/**
 * The SWIFT bank records page of pay history (`#/payhist/banks`). A
 * module of its own so a company with no bank sector, the insurance
 * broker, does not get it (F0c): `sectors` leaves the broker out, the
 * area is hidden by the module flag, and the page answers "not on for
 * your company" (payhist/View.tsx). The salary history import and its
 * state stay with `payhist`.
 */
export default defineModule({
  id: "payhist-banks",
  title: "SWIFT bank records",
  sectors: ["bank", "insurer", "sme"],
  areas: () => [{ group: "payhist-banks", areas: AREAS }],
});
