import { useEffect, useMemo, useState, type FormEvent } from "react";
import { quoteHref, type QuoteLine } from "../broker-funnel/link";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { buttonClass } from "../ui/Button";
import { PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { audienceOf } from "./audience";
import { BROKER_TODAY } from "./source";
import { useBook, usePeople } from "./hooks";
import { hasLink, personalLink, renderMessage, unknownFields }
  from "./message";
import { ANY_AUDIENCE, CHANNELS, GOALS, type AudienceFilter,
  type CampaignChannel, type Goal } from "./model";
import { nextCampaignId } from "./state";
import { AudienceFields } from "./AudienceFields";
import s from "./campaigns.module.css";
import { CHANNEL_WORD, EN, GOAL_BODY, GOAL_WORD, LINE_WORD } from "./words";

/** What a goal starts the form with: the line and who to write to. */
const GOAL_START: Record<Goal, { line: QuoteLine;
  filter: Partial<AudienceFilter> }> = {
  "new-motor": { line: "motor", filter: { holding: "no-motor",
    who: "people" } },
  "new-health": { line: "health", filter: { holding: "no-medical",
    who: "people" } },
  renewals: { line: "motor", filter: {} },
  "cross-sell-medical": { line: "health", filter: { kinds: ["client"],
    holding: "motor", who: "people" } },
  "company-fleet": { line: "fleet", filter: { who: "companies" } },
  "company-group-medical": { line: "group-medical",
    filter: { who: "companies" } },
  "company-property": { line: "property", filter: { who: "companies" } },
};

/**
 * Write a campaign: a name, a goal, a line, a channel, a message with
 * merge fields and an audience from filters. Marketing consent is
 * applied before anything is sent, and the page says how many were left
 * out. A send is simulated: each person gets their own quote link, the
 * message is logged on their messages, and the open link of the line is
 * shown for social posts.
 */
export function NewCampaign() {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const book = useBook();
  const people = usePeople(book);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<Goal>("renewals");
  const [line, setLine] = useState<QuoteLine>("motor");
  const [channel, setChannel] = useState<CampaignChannel>("whatsapp");
  const [body, setBody] = useState(GOAL_BODY.renewals);
  const [filter, setFilter] = useState<AudienceFilter>(ANY_AUDIENCE);
  const [tried, setTried] = useState(false);
  const readOnly = state.readOnly === true;
  const id = nextCampaignId(state);

  // A goal starts the line, the filters and the message; they stay
  // editable afterwards.
  const pickGoal = (g: Goal): void => {
    const st = GOAL_START[g];
    setGoal(g); setLine(st.line); setBody(GOAL_BODY[g]);
    setFilter({ ...ANY_AUDIENCE, ...st.filter });
  };
  useEffect(() => { setTried(false); }, [name, body, filter]);

  const aud = useMemo(() => audienceOf(people, filter), [people, filter]);
  const sample = aud.send[0];
  const problems: string[] = [];
  const bad = unknownFields(body);
  if (name.trim() === "") problems.push(EN.errName);
  if (body.trim() === "") problems.push(EN.errBody);
  else if (!hasLink(body)) problems.push(EN.errLink);
  if (bad.length > 0) problems.push(`${EN.errField} ${bad.join(" ")}`);
  if (aud.send.length === 0) problems.push(EN.errNobody);

  const onSend = (e: FormEvent): void => {
    e.preventDefault();
    if (readOnly) return;
    if (problems.length > 0) { setTried(true); return; }
    const recipients = aud.send.map((p) => ({ key: p.key, id: p.id,
      kind: p.kind, name: p.name,
      token: personalLink(p, id, line).replace(/^#\/get-quote\//, "") }));
    dispatch({ type: "broker-campaign-send", campaign: {
      name: name.trim(), goal, line, channel, body: body.trim(),
      sentOn: BROKER_TODAY, by: state.role, filter, recipients,
      withdrawn: aud.withdrawn.length },
    messages: aud.send.map((p) => renderMessage(body.trim(), p,
      personalLink(p, id, line))) });
    toast.show(EN.sentToast);
    navigate("broker-campaigns", id);
  };

  return (
    <div className={s.stack}>
      <PageHead title={EN.formTitle} lede={EN.formLede}
        back={{ label: EN.back, href: "#/broker-campaigns" }}
        meta={<p className={s.demo}>{EN.demo}</p>} />
      <form className={s.stack} onSubmit={onSend} noValidate>
        <section className={s.panel} aria-labelledby="cmp-what">
          <h2 id="cmp-what" className={s.h2}>{EN.formTitle}</h2>
          <label className={s.field}>{EN.fName}
            <input className={s.control} value={name}
              onChange={(e) => setName(e.target.value)} maxLength={80} />
          </label>
          <div className={s.row}>
            <label className={s.field}>{EN.fGoal}
              <select className={s.control} value={goal}
                onChange={(e) => pickGoal(e.target.value as Goal)}>
                {GOALS.map((g) => (
                  <option key={g} value={g}>{GOAL_WORD[g]}</option>))}
              </select></label>
            <label className={s.field}>{EN.fLine}
              <select className={s.control} value={line}
                onChange={(e) => setLine(e.target.value as QuoteLine)}>
                {(Object.keys(LINE_WORD) as QuoteLine[]).map((l) => (
                  <option key={l} value={l}>{LINE_WORD[l]}</option>))}
              </select></label>
            <label className={s.field}>{EN.fChannel}
              <select className={s.control} value={channel}
                onChange={(e) => setChannel(
                  e.target.value as CampaignChannel)}>
                {CHANNELS.map((c) => (
                  <option key={c} value={c}>{CHANNEL_WORD[c]}</option>))}
              </select></label>
          </div>
          <label className={s.field}>{EN.fMessage}
            <textarea className={s.control} value={body} rows={4}
              onChange={(e) => setBody(e.target.value)} />
          </label>
          <p className={s.note}>{EN.fieldsHelp}</p>
          <div className={s.preview}>
            <h3 className={s.h3}>{EN.preview}</h3>
            <p className={s.body} data-testid="cmp-preview">
              {sample === undefined ? body : renderMessage(body, sample,
                EN.linkShort)}</p>
            {sample !== undefined && (
              <p className={s.note}>{EN.previewFor} {sample.name}</p>)}
          </div>
        </section>

        <AudienceFields filter={filter} onChange={setFilter}
          people={people} aud={aud} />

        <section className={s.panel} aria-labelledby="cmp-open">
          <h2 id="cmp-open" className={s.h2}>{EN.openLink}</h2>
          <code className={s.code}>{quoteHref(line)}</code>
        </section>

        {readOnly && <p className={s.note}>{EN.readOnly}</p>}
        {tried && problems.length > 0 && (
          <ul className={s.errors} role="alert">
            {problems.map((p) => <li key={p}>{p}</li>)}</ul>)}
        <div className={s.actions}>
          <button type="submit" className={buttonClass("primary")}
            disabled={readOnly}>
            {EN.send} ({EN.sending})</button>
          <a className={buttonClass("secondary")}
            href="#/broker-campaigns">{EN.back}</a>
        </div>
      </form>
    </div>
  );
}
