import { useMemo, useState } from "react";
import { quoteHref } from "../broker-funnel/link";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { buttonClass } from "../ui/Button";
import { StatTile } from "../ui/kit";
import { Money } from "../ui/Money";
import { Empty, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { useBook, useCampaigns } from "./hooks";
import { STEPS, type Step } from "./model";
import { funnelOf, pct, startedNotBought } from "./results";
import { slotOwner } from "./people";
import s from "./campaigns.module.css";
import { CHANNEL_WORD, EN, GOAL_WORD, LINE_WORD, STEP_WORD } from "./words";

const total = (r: { recipients: unknown[]; withdrawn: number }): string =>
  `${EN.of} ${r.recipients.length + r.withdrawn} ${EN.matched}`;

const TOKEN = (t: string): string => quoteHref(t);

/**
 * One campaign's results: the five steps of the quote journey with the
 * conversion at each, the premium won and the expected commission from
 * sales that came through its links, the people at each step with their
 * personal links, the open link to copy, and "Follow up" for people who
 * started but did not buy.
 */
export function CampaignResults(p: { id: string }) {
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const book = useBook();
  const all = useCampaigns(book);
  const c = all.find((x) => x.record.id === p.id);
  const [step, setStep] = useState<Step>("sent");
  const f = useMemo(() => c === undefined ? undefined
    : funnelOf(c.record, state.brokerCampaignEvents, c.seed),
  [c, state.brokerCampaignEvents]);
  if (c === undefined || f === undefined) {
    return <Empty title={EN.notFound} action={<a
      className={buttonClass("secondary")}
      href="#/broker-campaigns">{EN.back}</a>} />;
  }
  const r = c.record;
  const stuck = startedNotBought(f);
  const made = state.brokerFollowUps.filter((x) => x.campaignId === r.id);
  const readOnly = state.readOnly === true;
  const open = quoteHref(r.line);
  const copyText = (text: string): void => {
    try { void navigator.clipboard.writeText(text); } catch { /* shown */ }
    toast.show(EN.copied);
  };
  const copy = (): void => copyText(open);
  const followUp = (): void => {
    dispatch({ type: "broker-campaign-followup", campaignId: r.id,
      on: r.sentOn, people: stuck.map((x) => ({ key: x.key,
        name: x.name, assignee: assigneeOf(x.id, book) })) });
    toast.show(EN.followUpDone);
  };
  const shown = f.people[step];
  return (
    <div className={s.stack}>
      <PageHead title={r.name}
        lede={`${GOAL_WORD[r.goal]} · ${LINE_WORD[r.line]} · ` +
          `${CHANNEL_WORD[r.channel]} · ${EN.sentOn} ${
            formatDate(r.sentOn, lang)}`}
        back={{ label: EN.back, href: "#/broker-campaigns" }}
        meta={<p className={s.demo}>{EN.demo}</p>} />
      <ol className={s.steps} aria-label={EN.resultsTitle}>
        {STEPS.map((k, i) => {
          const prev = i === 0 ? undefined : STEPS[i - 1];
          return (
            <li key={k}>
              <StatTile flat label={STEP_WORD[k]}
                value={String(f.counts[k])}
                sub={prev === undefined ? total(r)
                  : `${pct(f.counts[k], f.counts[prev])}% ${
                    EN.conversion}`} />
            </li>);
        })}
      </ol>
      <div className={s.two}>
        <StatTile flat label={EN.won} sub={EN.wonNote}
          value={<Money value={f.premium} size="lg" />} />
        <StatTile flat label={EN.commission}
          value={<Money value={f.commission} size="lg" />} />
      </div>
      <p className={s.note}>{EN.openedNote}</p>

      <section className={s.panel} aria-labelledby="cmp-share">
        <h2 id="cmp-share" className={s.h2}>{EN.openLink}</h2>
        <code className={s.code}>{open}</code>
        <div className={s.actions}>
          <button type="button" className={buttonClass("secondary")}
            onClick={copy}>{EN.copy}</button></div>
      </section>

      <section className={s.panel} aria-labelledby="cmp-fu">
        <h2 id="cmp-fu" className={s.h2}>{EN.followUp}</h2>
        <p className={s.note}>{stuck.length === 0 ? EN.followUpNone
          : EN.followUpHelp}</p>
        <div className={s.actions}>
          <button type="button" className={buttonClass("primary")}
            disabled={readOnly || stuck.length === 0} onClick={followUp}>
            {EN.followUp} ({stuck.length})</button></div>
        {made.length > 0 && (
          <div><h3 className={s.h3}>{EN.followUpTasks}</h3>
            <ul className={s.plain} data-testid="cmp-tasks">
              {made.map((x) => <li key={x.id}>{x.name}</li>)}</ul></div>)}
      </section>

      <section className={s.panel} aria-labelledby="cmp-people">
        <h2 id="cmp-people" className={s.h2}>{EN.people}</h2>
        <div className={s.seg} role="group" aria-label={EN.people}>
          {STEPS.map((k) => (
            <button key={k} type="button" className={s.segBtn}
              aria-pressed={step === k} onClick={() => setStep(k)}>
              {STEP_WORD[k]} ({f.counts[k]})</button>))}
        </div>
        <p className={s.note}>{EN.linkNote}</p>
        {shown.length === 0 ? <p className={s.note}>{EN.noPeople}</p> : (
          <ul className={s.people}>
            {shown.map((x) => (
              <li key={x.key} className={s.person}>
                <span className={s.pname}>{x.name}</span>
                <span className={s.token}>{EN.linkShort}</span>
                <button type="button" className={buttonClass("secondary")}
                  data-link={TOKEN(x.token)}
                  aria-label={EN.copyFor.replace("{name}", x.name)}
                  onClick={() => copyText(TOKEN(x.token))}>
                  {EN.copy}</button>
                {x.kind === "client" && <a className={s.rowLink}
                  href={`#/broker-comms/client/${x.id}`}>{EN.messages}</a>}
              </li>))}
          </ul>)}
      </section>
    </div>
  );
}

/** The roster id of the handler of a client, else the sales desk's. */
function assigneeOf(id: string, book: ReturnType<typeof useBook>)
  : string {
  const k = book.clients.find((x) => x.id === id);
  return k === undefined ? "emp-016" : slotOwner(k.handler);
}
