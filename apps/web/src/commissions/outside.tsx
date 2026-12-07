import type { ReactNode } from "react";
import { isBrokerCompany } from "../broker-client/viewer";
import { useLocale } from "../i18n/LocaleProvider";
import s from "./commissions.module.css";

/**
 * In the broker company this module is the outside agents: sample
 * agents and brokers who are paid on their own, apart from the
 * insurer statements and the producer commission under Back office.
 * It is labelled so (Demo), its brokers carry "Demo", and a line on
 * every page says it is separate. Any other company keeps its words.
 */
export const OUTSIDE = {
  statements: "Outside agents (Demo)",
  clawbacks: "Outside agents: cancelled policies (Demo)",
  report: "Outside agents: commission report (Demo)",
  settings: "Outside agents: settings (Demo)",
  note: "Demo: these outside agents and brokers are sample data. They " +
    "are separate from the insurer statements and the producer " +
    "commission under Back office, and they change none of those " +
    "figures.",
} as const;

/** Page words the broker company says its own way, by message key. */
const TITLES: Readonly<Record<string, string>> = {
  "swMisc.comTitle": OUTSIDE.statements,
  "swMisc.comCancelled": OUTSIDE.clawbacks,
  "swMisc.comReportTitle": OUTSIDE.report,
  "swMisc.comSettingsTitle": OUTSIDE.settings,
};

/** `t` for the commission pages: the broker's own page titles. */
export function useCommissionT() {
  const { lang, t } = useLocale();
  type T = typeof t;
  const own = ((k: string, ...rest: unknown[]) => {
    const word = isBrokerCompany() ? TITLES[k] : undefined;
    return word ?? (t as unknown as (...a: unknown[]) => string)(k, ...rest);
  }) as unknown as T;
  return { lang, t: own };
}

/** The line that says the outside agents are apart (broker only). */
export function OutsideNote(): ReactNode {
  return isBrokerCompany()
    ? <p className={s.outside} data-state="outside-agents">{
      OUTSIDE.note}</p> : null;
}
