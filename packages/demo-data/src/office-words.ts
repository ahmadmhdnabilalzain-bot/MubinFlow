/**
 * The active workforce's word for a place of work (broker edition,
 * DB7): a bank says "branch", a broker says "office". Read it when the
 * text is built, never at module load (the workforce is chosen after
 * the modules load).
 *
 * The bank's values come out as "branch" and "branches", so a string
 * built from these words reads exactly as it did before.
 */
import { Term, term } from "./workforce";

export interface OfficeWords {
  /** "branch" or "office" */
  office: string;
  /** "branches" or "offices" */
  offices: string;
  /** "Branch" or "Office" */
  Office: string;
  /** "Branches" or "Offices" */
  Offices: string;
  /** "a" or "an", before `office` */
  a: string;
}

const plural = (w: string): string => (w.endsWith("ch") ? `${w}es` : `${w}s`);
const capital = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);

/** Arabic words for the two terms (both masculine, so an Arabic text
 * reads the same with either). An unknown term reads as a branch. */
const ARABIC: Readonly<Record<string, readonly [string, string]>> = {
  branch: ["فرع", "فروع"],
  office: ["مكتب", "مكاتب"],
};

/** The Arabic place-of-work words of the active workforce: [one, many]. */
export function officeWordsAr(): readonly [string, string] {
  return ARABIC[term("office")] ?? ARABIC["branch"]!;
}

/** The place-of-work words of the active workforce. */
export function officeWords(): OfficeWords {
  const office = term("office");
  return {
    office,
    offices: plural(office),
    Office: Term("office"),
    Offices: capital(plural(office)),
    a: /^[aeiou]/i.test(office) ? "an" : "a",
  };
}
