import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { FilterList, StatusPill, type ListSegment } from "../ui/templates";
import { followUpFor } from "./followup";
import { claimHref, HEALTH_TONE, HEALTH_WORD, INBOX_HREF, whenMs }
  from "./format";
import type { DeskRow } from "./rows";
import { stateKey, stepWord } from "./stage";
import s from "./desk.module.css";
import { useDesk } from "./useDesk";
import { useSay } from "./words";
import { WhyDrawer } from "./Why";

/**
 * `#/broker-claimdesk/board`: every motor and medical claim, with the
 * step it waits on, its target and its colour. A claim whose target has
 * passed and that nobody has called about is red. "Send follow-ups" sends
 * the polite follow-up for every claim that is due (simulated).
 */
export function Board() {
  const d = useDesk();
  const say = useSay();
  const { lang } = useLocale();
  const toast = useToast();
  const [why, setWhy] = useState(false);
  const c = d.counts;
  const due = d.rows.filter((r) => r.timer?.late === true && !r.followedUp);
  const sendAll = (): void => {
    for (const r of due) {
      const step = r.stage.step === "register" ? "register" : "second";
      d.dispatch({ type: "broker-claimdesk-followup", followUp: {
        ...d.stamp(), claimId: r.claim.id, step, to: r.deskName,
        text: followUpFor(r.claim, r.deskName, step) } });
    }
    toast.show(say("toast.followUps", { n: due.length }));
  };
  const seg = (id: string, label: Parameters<typeof say>[0],
    match: (r: DeskRow) => boolean): ListSegment<DeskRow> =>
    ({ id, label: say(label), match });
  const segments: ListSegment<DeskRow>[] = [
    seg("all", "seg.all", (r) => r.stage.step !== "done"),
    seg("red", "seg.red", (r) => r.health === "red"),
    seg("send", "seg.send", (r) => r.stage.step === "send"),
    seg("waiting", "seg.waiting", (r) => r.stage.step === "register"
      || r.stage.step === "second" || r.stage.step === "other"),
    seg("ours", "seg.ours", (r) => r.stage.step === "ours"),
    seg("done", "seg.done", (r) => r.stage.step === "done"),
    seg("motor", "seg.motor", (r) => r.claim.kind === "motor"),
    seg("medical", "seg.medical", (r) => r.claim.kind !== "motor"),
  ];
  const lines = [
    say("why.open", { open: c.open }), say("why.send", { n: c.toSend }),
    say("why.red", { n: c.red }),
    say("why.followups", { n: c.followUpsDue }),
    say("why.clock", { now: whenMs(d.now, lang) })];
  return (
    <>
      <FilterList<DeskRow> title={say("title.board")}
        lede={`${say("lede.board")} ${say("demo")}`}
        meta={(
          <span className={s.band}>
            <span>{say("count.open")}: {c.open}</span>
            <span>{say("count.send")}: {c.toSend}</span>
            <span>{say("count.red")}: {c.red}</span>
            <span>{say("count.followups")}: {c.followUpsDue}</span>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setWhy(true)}>{say("btn.why")}</button>
            <a href={INBOX_HREF}>{say("nav.inbox")}</a>
          </span>)}
        actions={d.readOnly || due.length === 0 ? null : (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={sendAll}>
            {say("btn.sendFollowUps", { n: due.length })}</button>)}
        rows={d.rows} rowKey={(r) => r.claim.id}
        searchText={(r) => `${r.claim.claimNo} ${r.clientName} ${
          r.claim.claimantName} ${r.deskName} ${r.insurer.name}`}
        segments={segments}
        rowHref={(r) => claimHref(r.claim.id)}
        columns={[
          { key: "claim", label: say("col.claim"), render: (r) => (
            <span className={s.cell}>{r.claim.claimNo}
              <small>{r.clientName}</small></span>) },
          { key: "line", label: say("col.line"), render: (r) =>
            say(`kind.${r.claim.kind}`) },
          { key: "desk", label: say("col.desk"), render: (r) => r.deskName },
          { key: "step", label: say("col.step"), render: (r) => (
            <span className={s.cell}>
              {say(stepWord(r.claim.kind, r.stage.step))}
              <small>{say(stateKey(r.stage.state))}</small>
              {r.health !== "none" && (
                <small><StatusPill tone={HEALTH_TONE[r.health]}>
                  {say(HEALTH_WORD[r.health])}</StatusPill></small>)}
            </span>) },
          { key: "due", label: say("col.due"), render: (r) =>
            r.timer === null ? say("due.none") : whenMs(r.timer.dueAt, lang) },
          { key: "amt", label: say("col.amount"), end: true,
            render: (r) => <Money value={r.claimed} size="sm" /> },
        ]}
        empty={say("due.none")} />
      <WhyDrawer say={say} open={why} onClose={() => setWhy(false)}
        title="why.title" lede="why.lede" lines={lines} />
    </>
  );
}
