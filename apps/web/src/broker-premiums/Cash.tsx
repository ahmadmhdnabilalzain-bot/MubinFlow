import { fils } from "@payroll/engine";
import { useLocale } from "../i18n/LocaleProvider";
import { ReportPage, type Cell } from "../ui/templates";
import { useBooks } from "./hooks";
import { cashByLine } from "./world";

/** Cash flow by line of business: broker records only. */
export function Cash() {
  const { t } = useLocale();
  const b = useBooks();
  const rows = cashByLine(b);
  const sum = (f: (r: (typeof rows)[number]) => bigint): Cell =>
    ({ fils: fils(rows.reduce((n, r) => n + f(r), 0n)) });
  const body: Cell[][] = rows.map((r) => [
    r.line === "motor" ? t("bkPrem.lineMotor") : r.line === "home"
      ? t("bkPrem.lineHome") : r.line === "property"
        ? t("bkPrem.lineProperty") : t("bkPrem.lineMedical"),
    { fils: r.billed }, { fils: r.collected }, { fils: r.credited },
    { fils: r.outstanding }, { fils: r.net }]);
  return (
    <ReportPage title={t("bkPrem.cashTitle")}
      period={t("bkPrem.cashPeriod")}
      columns={[{ label: t("bkPrem.colLine") },
        { label: t("bkPrem.colBilled"), end: true },
        { label: t("bkPrem.colCollected"), end: true },
        { label: t("bkPrem.colCredited"), end: true },
        { label: t("bkPrem.colOutstanding"), end: true },
        { label: t("bkPrem.colNet"), end: true }]}
      rows={body}
      total={[t("bkPrem.total"), sum((r) => r.billed),
        sum((r) => r.collected), sum((r) => r.credited),
        sum((r) => r.outstanding), sum((r) => r.net)]}
      note={t("bkPrem.cashNote")} csvName="broker-cash-flow-by-line"
      crumbs={[{ label: t("bkPrem.title"), href: "#/bkprem/premiums" }]} />
  );
}
