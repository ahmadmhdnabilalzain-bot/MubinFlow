import { useState, type ReactNode } from "react";
import { navigate } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { BookRefusal } from "../broker-book/Refusal";
import { Outside } from "../pay/parts";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { RecordTabs, type RecordTab } from "../ui/templates";
import { DESK_HOME, HEALTH_TONE, HEALTH_WORD, whenMs } from "./format";
import { ClaimFollow } from "./ClaimFollow";
import { ClaimSend } from "./ClaimSend";
import { ClaimTimeline } from "./ClaimTimeline";
import { useDesk } from "./useDesk";
import { useSay } from "./words";
import { WhyDrawer } from "./Why";

const TABS = ["timeline", "send", "follow"] as const;
type Tab = (typeof TABS)[number];

/** The form of a tab (ClaimSend and ClaimFollow give it this id). */
export const formId = (tab: Tab): string => `desk-form-${tab}`;

/** Already on the tab: bring its form into view and put focus on its
 * first button, so the press never looks like nothing happened. */
function focusForm(tab: Tab): void {
  const form = document.getElementById(formId(tab));
  if (form === null) return;
  form.scrollIntoView({ block: "center" });
  form.querySelector<HTMLElement>("button:not([disabled])")?.focus();
}

/**
 * `#/broker-claimdesk/claim/<id>/<tab>`: one claim. The timeline of
 * what happened (the insurer's steps, our sends, follow-ups, calls and
 * matched replies), the notification to send, and the follow-up for the
 * step the insurer is on.
 */
export function ClaimPage(p: { id: string; tab: string | undefined }) {
  const d = useDesk();
  const say = useSay();
  const { lang } = useLocale();
  const [why, setWhy] = useState<"due" | "amount" | null>(null);
  const row = d.rows.find((r) => r.claim.id === p.id);
  if (row === undefined) {
    // In another salesperson's book: the one refusal page (OB2).
    const owner = d.ownerOf(p.id);
    return owner === null ? <Outside /> : <BookRefusal thing="claim"
      clientId={owner} back={{ label: say("claim.back"), href: DESK_HOME }} />;
  }
  const tab: Tab = (TABS as readonly string[]).includes(p.tab ?? "")
    ? p.tab as Tab : "timeline";
  const c = row.claim;
  const t = row.timer;
  const next = row.stage.step === "send" ? say("claim.next.send")
    : row.stage.step === "ours" ? say("claim.next.ours")
      : t === null ? say("claim.next.done")
        : row.health === "red" ? say(row.followedUp ? "claim.next.call"
          : "claim.next.late", { due: whenMs(t.dueAt, lang) })
          : row.health === "called" ? say("claim.next.called", {
            at: whenMs(row.calledAt ?? t.dueAt, lang) })
            : say("claim.next.wait", { due: whenMs(t.dueAt, lang) });
  const primary: { tab: Tab; word: "btn.send" | "btn.followUp"
    | "btn.call" } | null = d.readOnly ? null
    : row.stage.step === "send" ? { tab: "send", word: "btn.send" }
      : row.health === "red" ? { tab: "follow", word: row.followedUp
        ? "btn.call" : "btn.followUp" } : null;
  const tabs: RecordTab[] = [
    { id: "timeline", label: say("tab.timeline"),
      render: () => <ClaimTimeline row={row} d={d} /> },
    { id: "send", label: say("tab.send"),
      render: () => <ClaimSend row={row} d={d} /> },
    { id: "follow", label: say("tab.follow"),
      render: () => <ClaimFollow row={row} d={d} /> },
  ];
  const lines: ReactNode[] = why === "amount" ? [
    <>{say("why.amount.claimed")} <Money value={row.claimed} size="sm" />
    </>,
    c.settledFils === undefined ? say("why.amount.none")
      : <>{say("why.amount.settled")}{" "}
        <Money value={c.settledFils} size="sm" /></>]
    : t === null ? [say("follow.noTimer")] : [
    ...(c.kind === "motor" ? [] : [say("why.due.rule")]),
    say("why.due.start", { at: whenMs(row.stage.startedAt ?? 0, lang) }),
    say("why.due.hours", { insurer: row.insurer.name, hours: t.hours }),
    say("why.due.sum", { hours: t.hours, due: whenMs(t.dueAt, lang) }),
    say("why.due.now", { now: whenMs(d.now, lang), state: say(t.late
      ? "why.due.passed" : "why.due.notPassed") })];
  return (
    <>
      <RecordTabs title={c.claimNo}
        lede={say("claim.lede", { kind: say(`kind.${c.kind}`),
          client: row.clientName, policy: row.policy.policyNo })}
        back={{ label: say("claim.back"), href: DESK_HOME }}
        status={{ word: say(HEALTH_WORD[row.health]),
          tone: HEALTH_TONE[row.health] }}
        stats={[
          { label: say("stat.claimed"), value: (
            <Money value={row.claimed} size="md" />) },
          { label: say("stat.target"), value: t === null
            ? say("due.none") : whenMs(t.dueAt, lang) },
          { label: say("stat.desk"), value: row.deskName }]}
        tabs={tabs} tab={tab} next={next}
        onTab={(id) => navigate("broker-claimdesk", "claim", c.id, id)}
        actions={(
          <>
            {primary !== null && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => primary.tab === tab ? focusForm(tab)
                  : navigate("broker-claimdesk", "claim", c.id,
                    primary.tab)}>{say(primary.word)}</button>)}
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setWhy("due")}>{say("btn.whyDue")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setWhy("amount")}>
              {say("why.amount.title")}</button>
          </>)}
        />
      <WhyDrawer say={say} open={why !== null} onClose={() => setWhy(null)}
        title={why === "amount" ? "why.amount.title" : "why.due.title"}
        lines={lines} />
    </>
  );
}
