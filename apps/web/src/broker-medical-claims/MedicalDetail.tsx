import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { useLocale } from "../i18n/LocaleProvider";
import { Related } from "../broker-links/Related";
import { relatedOfClaim } from "../broker-links/model";
import { BookRefusal } from "../broker-book/Refusal";
import { Outside } from "../pay/parts";
import { brokerBook } from "../broker-clients/source";
import { Clock } from "../ui/kit/icons";
import { SectionHeader } from "../ui/kit";
import { Timeline } from "../ui/kit";
import type { TimelineItem } from "../ui/kit";
import { Money } from "../ui/Money";
import {
  KeyValues,
  PageHead,
  StatusPill,
} from "../ui/templates";
import { toneOf } from "./MedicalList";
import { Steps } from "./Steps";
import type { MedicalClaimRow, MedicalFollowUp } from "./source";
import { useMedicalOwner, useMedicalRows } from "./hook";
import * as W from "./words";
import { handlerWord, pick } from "./words";

/** `#/broker-medical-claims/<id>`: one claim, its history and follow-ups. */
export function MedicalDetail({ id }: { id: string }) {
  const { lang } = useLocale();
  const rows = useMedicalRows();
  const L = (p: W.Pair): string => pick(p, lang);
  const r = rows.find((x) => x.id === id);
  const back = { label: L(W.BACK), href: "#/broker-medical-claims" };
  const owner = useMedicalOwner(id);
  if (r === undefined) {
    // In another salesperson's book: the one refusal page (OB2).
    return owner === null ? <Outside /> : <BookRefusal thing="claim"
      clientId={owner} back={back} />;
  }
  const clientLine = r.kind === "pre_auth" && r.status === "submitted"
    ? L(W.CLIENT_PRE_AUTH_SENT) : L(W.CLIENT_WORDS[r.status]);
  const history: TimelineItem[] = r.history.map((h, i) => ({
    id: `${r.id}-h${i}`, date: formatDate(h.at.slice(0, 10), lang),
    title: L(W.statusWord(h.status)), body: h.note,
    meta: handlerWord(h.by), icon: Clock,
    informational: true,
  }));
  return (
    <>
      <PageHead title={r.claimNo} back={back}
        lede={`${L(W.KIND_WORD[r.kind])}, ${r.claimantName}`}
        badge={<StatusPill tone={toneOf(r)}>
          {L(W.STATUS_WORD[r.status])}</StatusPill>} />
      <SectionHeader title={L(W.CLIENT_LINE)} level={2}
        sub={L(W.CLIENT_LINE_HINT)} />
      <p>{clientLine}</p>
      <Steps r={r} />
      <SectionHeader title={L(W.DETAILS)} level={2} />
      <KeyValues items={details(r, L, lang)} />
      <p>{L(r.kind === "pre_auth" ? W.CLAIMED_WHY_PRE
        : W.CLAIMED_WHY)}</p>
      <SectionHeader title={L(W.HISTORY)} level={2} />
      <Timeline label={L(W.HISTORY)} items={history} />
      <SectionHeader title={L(W.FOLLOW_UPS)} level={2}
        count={r.overdueCount > 0 ? `${r.overdueCount}` : undefined} />
      <FollowUps rows={r.followUps} L={L} lang={lang} />
      <Related groups={relatedOfClaim(brokerBook(), r.id)} />
    </>
  );
}

function details(r: MedicalClaimRow, L: (p: W.Pair) => string,
  lang: Lang) {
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
    { label: L(W.F_HANDLER), value: handlerWord(r.handler) },
  ];
}

function FollowUps(p: { rows: readonly MedicalFollowUp[];
  L: (x: W.Pair) => string; lang: Lang }) {
  if (p.rows.length === 0) return <p>{p.L(W.NO_FOLLOW_UPS)}</p>;
  return (
    <ul>
      {p.rows.map((f) => (
        <li key={f.id}>
          {formatDate(f.dueOn, p.lang)}: {f.note}, {handlerWord(f.owner)},{" "}
          {f.doneOn !== undefined
            ? p.L(W.FOLLOW_STATE_WORD.done)
            : p.L(W.FOLLOW_STATE_WORD[f.state])}
        </li>
      ))}
    </ul>
  );
}
