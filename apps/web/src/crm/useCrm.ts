import { fils } from "@payroll/engine";
import type { CrmStage, CrmVocabulary } from "../api/contract";
import { useMemo } from "react";
import { useBook } from "../broker-links/book";
import { useDemo } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { useMaskText } from "../ui/mask";
import { restrictWorld } from "./book-world";
import { crmAccess, mayManage, mayWork, seatOfState } from "./access";
import type { CrmAction } from "./actions";
import { resolveTemplate } from "./templates";
import { useWords } from "./words";
import { world } from "./world";

const PLURAL: Partial<Record<keyof CrmVocabulary, keyof CrmVocabulary>> = {
  lead: "leads", opportunity: "opportunities", quote: "quotes",
  renewal: "renewals" };

/**
 * Everything a CRM screen reads, in one place: the state, the world
 * (seed rows in front of state rows), the template in force with its
 * edits, the demo clock's day, the seat and what it may do. Screens
 * never read the clock: `today` is the demo's day (the AS_OF clock).
 */
export function useCrm() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords(state.crm.sector === "broker");
  const mask = useMaskText();
  const me = meOf(data, state);
  const seat = seatOfState(state);
  const access = crmAccess(seat);
  const { book } = useBook();
  // A salesperson sees their own book on every desk page (OB1).
  const w = useMemo(() => restrictWorld(world(state.crm), book),
    [state.crm, book]);
  const tpl = useMemo(() => resolveTemplate(state.crm), [state.crm]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, access, w, tpl, today,
    allowed: access !== "none", canWork: mayWork(access),
    canManage: mayManage(access),
    act: (a: CrmAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null || id === "" ? ""
      : data.people.person(id)?.name[lang] ?? say("core.who.unknown"),
    day: (iso: string | null): string => iso === null || iso === ""
      ? "" : formatDate(iso, lang),
    /** The client's own noun for a thing (the template's vocabulary). */
    word: (k: keyof CrmVocabulary, plural = false): string =>
      tpl.vocabulary[plural ? PLURAL[k] ?? k : k][lang],
    /** The same noun for the middle of a sentence ("New lead"), in the
     * broker edition; the bank's own wording is left as it is. */
    mid: (k: keyof CrmVocabulary, plural = false): string => {
      const w = tpl.vocabulary[plural ? PLURAL[k] ?? k : k][lang];
      return state.crm.sector === "broker" ? w.toLocaleLowerCase(lang) : w;
    },
    label: (x: { en: string; ar: string }): string => x[lang],
    stage: (id: string): CrmStage | undefined =>
      tpl.stages.find((x) => x.id === id),
    /** Plain text for PDFs and aria; masked while amounts are hidden. */
    money: (n: number): string => mask(formatMoney(fils(BigInt(n)), lang)),
  };
}

export type Crm = ReturnType<typeof useCrm>;
