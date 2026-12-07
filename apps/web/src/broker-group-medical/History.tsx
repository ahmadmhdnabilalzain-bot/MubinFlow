import { useState } from "react";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { StatusPill, FilterList } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { historyOf, type HistoryRow } from "./history";
import { nextStatus } from "./state";
import { waitingOn } from "./waiting";
import { Tabs } from "./Tabs";
import type { GroupCompany } from "./source";
import { useGm } from "./useGm";
import { Why } from "./Why";
import { say } from "./words";

/** The endorsement history: the data set's and this session's. */
export function History(p: { c: GroupCompany }) {
  const { lang } = useLocale();
  const { state, dispatch, readOnly, stamp } = useGm();
  const toast = useToast();
  const [why, setWhy] = useState<HistoryRow | null>(null);
  const rows = historyOf(p.c.client.id, state);
  const word = (r: HistoryRow): string => r.undone ? say("undone")
    : say(`state.${r.status}`);
  const next = (r: HistoryRow): string => {
    const who = r.undone ? null : waitingOn(r.status);
    return say(who === null ? "wait.none" : `wait.${who}`);
  };
  const advance = (r: HistoryRow): void => {
    const to = nextStatus(r.status, r.totalFils);
    if (to === null) return;
    dispatch({ type: "broker-gm-advance", id: r.id, to, step: stamp });
    toast.show(say(`state.${to}`));
  };
  const undo = (r: HistoryRow): void => {
    dispatch({ type: "broker-gm-undo", id: r.id });
    toast.show(say("taken"));
  };
  return (
    <>
      <FilterList title={p.c.client.name} lede={say("hist.title")}
        back={{ label: say("back"), href: "#/broker-group-medical" }}
        meta={<Tabs companyId={p.c.client.id} tab="endorsements" />}
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.subjectName} ${say(`kind.${r.kind}`)}`}
        columns={[
          { key: "d", label: say("hist.col.date"), render: (r:
            HistoryRow) => formatDate(r.effectiveOn, lang) },
          { key: "w", label: say("hist.col.what"), render: (r) => (
            <span>{say(`kind.${r.kind}`)}: {r.subjectName}</span>) },
          { key: "s", label: say("hist.col.status"), render: (r) => (
            <StatusPill tone={r.undone ? "neutral"
              : r.status === "applied" ? "ok" : "warn"}>
              {word(r)}</StatusPill>) },
          { key: "x", label: say("hist.col.next"), render: next },
          { key: "t", label: say("hist.col.total"), end: true,
            render: (r) => <Money value={r.totalFils} size="sm" /> },
        ]}
        rowActions={(r) => (
          <>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setWhy(r)}>{say("why")}</button>
            {r.source === "session" && !r.undone && !readOnly &&
              r.status !== "applied" && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => advance(r)}>{say(r.status === "confirmed"
                  && r.totalFils < 0n ? "next.confirmed.credit"
                  : `next.${r.status}`)}</button>)}
            {r.source === "session" && !r.undone && !readOnly &&
              r.status !== "applied" && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => undo(r)}>{say("undo")}</button>)}
          </>)}
        empty={say("hist.none")} />
      <Why e={why} onClose={() => setWhy(null)} />
    </>
  );
}
