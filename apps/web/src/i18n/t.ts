import { ar } from "./ar";
import { en, type EnCatalog } from "./en";
import { wordVars, wpsShown } from "../tenant/tenant";
import { officeWords, officeWordsAr } from "../tenant/workforce";
import type { Lang } from "./types";

type Value = string | Readonly<Record<string, string>>;

/** "namespace.key" for every message of the English catalog. */
export type MessageKey = {
  [N in keyof EnCatalog]: `${N & string}.${keyof EnCatalog[N] & string}`;
}[keyof EnCatalog];

export type Vars = Record<string, string | number>;
export type T = (key: MessageKey, vars?: Vars) => string;

/** `{ ns: { key: v } }` to `{ "ns.key": v }`. */
export function flatten(catalog: object): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const [ns, keys] of Object.entries(catalog)) {
    for (const [k, v] of Object.entries(keys as Record<string, Value>)) {
      out[`${ns}.${k}`] = v;
    }
  }
  return out;
}

const FLAT: Record<Lang, Record<string, Value>> = {
  en: flatten(en),
  ar: flatten(ar),
};

/** Unknown placeholders stay visible, so a missing var is noticed. */
function fill(text: string, vars: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = vars[name];
    return v === undefined ? all : String(v);
  });
}

function pick(value: Value, lang: Lang, vars: Vars): string {
  if (typeof value === "string") return value;
  const count = Number(vars["count"] ?? Number.NaN);
  const rule = new Intl.PluralRules(lang === "ar" ? "ar" : "en")
    .select(count);
  return value[rule] ?? value["other"] ?? "";
}

export function hasMessage(key: string): key is MessageKey {
  return Object.hasOwn(FLAT.en, key);
}

/** The place-of-work words of the active workforce: a bank's
 * `{office}` is "branch", a broker's is "office" (DB7). Arabic has no
 * article to fill `{a}`. */
function officeVars(lang: Lang): Record<string, string> {
  if (lang === "ar") {
    // Arabic stays the bank's words for every company (parked, DB7).
    const [one, many] = officeWordsAr();
    return { office: one, offices: many, Office: one, Offices: many,
      a: "", siteT: many, siteL: many, siteS: one, aSite: one };
  }
  const w = officeWords();
  return { office: w.office, offices: w.offices, Office: w.Office,
    Offices: w.Offices, a: w.a,
    // Shared names with fixed Arabic forms (swShifts DB7): the English
    // follows the workforce, the Arabic word is fixed per name.
    siteT: w.Office, siteL: w.office, siteS: w.office,
    aSite: `${w.a} ${w.office}` };
}

export function createT(lang: Lang): T {
  return (key, vars = {}) => {
    const value = FLAT[lang][key];
    if (value === undefined) return key;
    // The tenant words fill `{theEmployer}`-style placeholders; a
    // variable the caller passes wins.
    return fill(pick(value, lang, vars),
      { ...officeVars(lang), ...wordVars(lang), ...vars });
  };
}

/** The message for an API error code, else the generic message. */
export function errorText(e: { code: string }, t: T): string {
  // The salary-file settings error names the WPS route only for a
  // tenant on that route; for any other it says it in plain words.
  if (e.code === "COMPANY_WPS_SETTINGS_MISSING" && !wpsShown()) {
    return t("errors.COMPANY_SALARY_FILE_SETTINGS_MISSING");
  }
  const key = `errors.${e.code}`;
  return hasMessage(key) ? t(key) : t("errors.generic");
}
