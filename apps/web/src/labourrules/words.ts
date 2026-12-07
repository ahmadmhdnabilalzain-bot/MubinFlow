import { labourrules as AR } from "../i18n/ar/labourrules";
import { labourrules as EN } from "../i18n/en/labourrules";
import { isBrokerNow } from "../demo/data/by-workforce";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The module's words in the page's language: the catalogue files
 * `i18n/en/labourrules.ts` and `i18n/ar/labourrules.ts`, read here so
 * the module needs no shared registry line to work.
 */
export type Key = keyof typeof EN;
type Vars = Record<string, string | number>;
export type Say = (key: Key, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

/** The broker's wording of three exit lines: no authority name and no
 * fine amount. The bank's keys and text stay as they are. */
const BROKER_KEY: Partial<Record<Key, Key>> = {
  icpLabel: "icpLabelCompany", graceLine: "graceLineCompany",
  exExit2: "exExit2Company" };

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[isBrokerNow() ? BROKER_KEY[k] ?? k : k],
    v);

/** A key made from text (a pack key), or null when there is none. */
export const keyOf = (prefix: string, name: string): Key | null => {
  const k = `${prefix}${name}`;
  return k in EN ? (k as Key) : null;
};

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
