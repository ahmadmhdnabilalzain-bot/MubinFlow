import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import {
  FilterList,
  StatusPill,
  type StatusTone,
} from "../ui/templates";
import type { ListColumn } from "../ui/templates";
import type { MedicalClaimRow } from "./source";
import { useMedicalRows } from "./hook";
import * as W from "./words";
import { pick } from "./words";

/** The tone of a claim's status pill: open and late reads as a stop. */
export function toneOf(r: MedicalClaimRow): StatusTone {
  if (r.status === "declined") return "stop";
  if (r.open) return r.overdueCount > 0 ? "stop" : "warn";
  if (r.status === "closed") return "done";
  return "ok";
}

/** `#/broker-medical-claims`: every medical claim, newest change first. */
export function MedicalList() {
  const { lang } = useLocale();
  const rows = useMedicalRows();
  const L = (p: W.Pair): string => pick(p, lang);
  const columns: ListColumn<MedicalClaimRow>[] = [
    { key: "claim", label: L(W.COL_CLAIM), render: (r) => (
      <span>{r.claimNo}<br /><small>{r.claimantName}</small></span>) },
    { key: "type", label: L(W.COL_TYPE), render: (r) =>
      L(W.KIND_WORD[r.kind]) },
    { key: "client", label: L(W.COL_CLIENT), render: (r) => r.clientName },
    { key: "tpa", label: L(W.COL_TPA), render: (r) => r.tpaName },
    { key: "status", label: L(W.COL_STATUS), render: (r) => (
      <StatusPill tone={toneOf(r)}>{L(W.STATUS_WORD[r.status])}
      </StatusPill>) },
    { key: "claimed", label: L(W.COL_CLAIMED), end: true, render: (r) => (
      <Money value={r.claimedFils} size="sm" />) },
    { key: "last", label: L(W.COL_LAST), render: (r) =>
      formatDate(r.lastChangeAt.slice(0, 10), lang) },
  ];
  return (
    <FilterList title={L(W.TITLE)} lede={L(W.LEDE)} rows={rows}
      rowKey={(r) => r.id} columns={columns}
      searchText={(r) => `${r.claimNo} ${r.claimantName} ${r.clientName} ${
        r.tpaName} ${r.facilityName}`}
      searchPlaceholder={L(W.SEARCH)}
      rowHref={(r) => `#/broker-medical-claims/${r.id}`}
      summary={[]} empty={L(W.EMPTY)} />
  );
}
