import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { useLocale } from "../i18n/LocaleProvider";
import { Related } from "../broker-links/Related";
import { relatedOfClaim } from "../broker-links/model";
import { BookRefusal } from "../broker-book/Refusal";
import { Outside } from "../pay/parts";
import { brokerBook } from "../broker-clients/source";
import { Clock } from "../ui/kit/icons";
import { Card, Timeline } from "../ui/kit";
import type { TimelineItem } from "../ui/kit";
import { Money } from "../ui/Money";
import { KeyValues, RecordTabs, type RecordTab } from "../ui/templates";
import { toneOf } from "./MedicalList";
import { Steps } from "./Steps";
import type { MedicalClaimRow, MedicalFollowUp } from "./source";
<<<<<<< HEAD
import { useMedicalOwner, useMedicalRows } from "./hook";
=======
import { useBook } from "../broker-book/hook";
import { handlerName } from "./handler";
import { useMedicalRows } from "./hook";
import s from "./medical.module.css";
>>>>>>> origin/claude/broker-int
import * as W from "./words";
import { pick } from "./words";

/** `#/broker-medical-claims/<id>`: one claim, its history and follow-ups,
 * in the claims desk's record layout (summary and next step at the
 * side, the claim's cards in tabs). */
export function MedicalDetail({ id }: { id: string }) {
  const { lang } = useLocale();
  const { nameOf } = useBook();
  const rows = useMedicalRows();
  const L = (p: W.Pair): string => pick(p, lang);
  const who = (slot: string): string => handlerName(slot, nameOf);
  const r = rows.find((x) => x.id === id);
<<<<<<< HEAD
  const back = { label: L(W.BACK), href: "#/broker-medical-claims" };
  const owner = useMedicalOwner(id);
  if (r === undefined) {
    // In another salesperson's book: the one refusal page (OB2).
    return owner === null ? <Outside /> : <BookRefusal thing="claim"
      clientId={owner} back={back} />;
  }
=======
  if (r === undefined) return <Outside />;
>>>>>>> origin/claude/broker-int
  const clientLine = r.kind === "pre_auth" && r.status === "submitted"
    ? L(W.CLIENT_PRE_AUTH_SENT) : L(W.CLIENT_WORDS[r.status]);
  const history: TimelineItem[] = r.history.map((h, i) => ({
    id: `${r.id}-h${i}`, date: formatDate(h.at.slice(0, 10), lang),
    title: L(W.statusWord(h.status)), body: h.note,
    meta: who(h.by), icon: Clock,
    informational: true,
  }));
  // One tab: its cards stand on their own, so nothing is hidden behind
  // a tab (the whole claim reads top to bottom, as a handler walks it).
  const tabs: RecordTab[] = [
    { id: "claim", label: L(W.DETAILS), render: () => (
      <div className={s.cards}>
        <Card as="section" labelledBy="mc-client" container>
          <h2 id="mc-client" className={s.cardTitle}>{L(W.CLIENT_LINE)}</h2>
          <p className={s.hint}>{L(W.CLIENT_LINE_HINT)}</p>
          <p>{clientLine}</p>
        </Card>
        <Card as="section" labelledBy="mc-details" container>
          <h2 id="mc-details" className={s.cardTitle}>{L(W.DETAILS)}</h2>
          <KeyValues items={details(r, L, lang, who)} />
          <p className={s.hint}>{L(r.kind === "pre_auth"
            ? W.CLAIMED_WHY_PRE : W.CLAIMED_WHY)}</p>
        </Card>
        <Card as="section" labelledBy="mc-history" container>
          <h2 id="mc-history" className={s.cardTitle}>{L(W.HISTORY)}</h2>
          <Timeline label={L(W.HISTORY)} items={history} />
        </Card>
        <Card as="section" labelledBy="mc-follow" container>
          <h2 id="mc-follow" className={s.cardTitle}>{L(W.FOLLOW_UPS)}</h2>
          <FollowUps rows={r.followUps} L={L} lang={lang} who={who} />
        </Card>
        <Related groups={relatedOfClaim(brokerBook(), r.id)} />
      </div>) },
  ];
  return (
    <RecordTabs title={r.claimNo}
      lede={`${L(W.KIND_WORD[r.kind])}, ${r.claimantName}`}
      back={{ label: L(W.BACK), href: "#/broker-medical-claims" }}
      status={{ word: L(W.STATUS_WORD[r.status]), tone: toneOf(r) }}
      stats={[
        { label: L(W.COL_CLAIMED), value: (
          <Money value={r.claimedFils} size="md" />) },
        { label: L(W.F_ADMIN), value: r.tpaName },
        { label: L(W.F_HANDLER), value: who(r.handler) }]}
      tabs={tabs} actions={<Steps r={r} />} />
  );
}

function details(r: MedicalClaimRow, L: (p: W.Pair) => string,
  lang: Lang, who: (slot: string) => string) {
  return [
    { label: L(W.F_CLAIMANT), value: r.claimantName },
    { label: L(W.F_CLIENT), value: r.clientName },
    { label: L(W.F_TYPE), value: L(W.KIND_WORD[r.kind]) },
    { label: L(W.F_INSURER), value: r.insurerName },
    { label: L(W.F_ADMIN), value: r.tpaName },
    { label: L(W.F_FACILITY), value: r.facilityName || "-" },
    { label: L(W.F_FILED), value: formatDate(r.filedOn, lang) },
    { label: L(W.COL_CLAIMED), value: <Money value={r.claimedFils}
      size="sm" /> },
    { label: L(r.kind === "pre_auth" ? W.F_AUTHORISED : W.F_PAID),
      value: r.settledFils === undefined
      ? L(W.NOT_PAID) : <Money value={r.settledFils} size="sm" /> },
    { label: L(W.F_HANDLER), value: who(r.handler) },
  ];
}

function FollowUps(p: { rows: readonly MedicalFollowUp[];
  L: (x: W.Pair) => string; lang: Lang;
  who: (slot: string) => string }) {
  if (p.rows.length === 0) return <p>{p.L(W.NO_FOLLOW_UPS)}</p>;
  return (
    <ul className={s.followUps}>
      {p.rows.map((f) => (
        <li key={f.id}>
          {formatDate(f.dueOn, p.lang)}: {f.note}, {p.who(f.owner)},{" "}
          {f.doneOn !== undefined
            ? p.L(W.FOLLOW_STATE_WORD.done)
            : p.L(W.FOLLOW_STATE_WORD[f.state])}
        </li>
      ))}
    </ul>
  );
}
