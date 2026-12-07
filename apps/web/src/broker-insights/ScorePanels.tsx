import { Explainable, ExplainLink } from "../components/explain";
import { Money } from "../ui/Money";
import { SectionHeader, StatusChip } from "../ui/kit";
import type { Explanation } from "../components/explain";
import type { KitTone } from "../ui/kit/tone";
import s from "./broker-insights.module.css";
import type { Ctx } from "./ctx";
import { churnExplain, crossExplain, leadExplain } from "./explain";
import {
  CHURN_MAX,
  LEAD_MAX,
  type Band,
  type ChurnRow,
  type CrossRow,
  type LeadRow,
} from "./model";
import { CrossActions } from "../broker-links/CrossActions";
import { RecordLink } from "../broker-links/RecordLink";
import { Lists } from "./Lists";
import { DataTable } from "./Table";

const TONE: Record<Band, KitTone> = { high: "attention", medium: "info",
  low: "neutral" };

/** A score as a figure over its maximum and a band word. */
function Score(p: { c: Ctx; points: number; max: number; band: Band }) {
  return (
    <span className={s.score}>
      <span className={s.points}>{p.points}/{p.max}</span>
      <StatusChip tone={TONE[p.band]} size="sm">
        {p.c.say(`bi.band.${p.band}`)}</StatusChip>
    </span>
  );
}

function leadWhy(c: Ctx, r: LeadRow): Explanation {
  return leadExplain(c.say, r, { source: c.sourceName,
    budget: c.budgetName, line: c.lineName(r.line === "motor" ? "motor"
      : "medical") });
}

export function LeadsPanel({ c }: { c: Ctx }) {
  const first = c.ins.leads[0];
  return (
    <div className={s.block}>
      <SectionHeader level={3} title={c.say("bi.lead.title")}
        sub={c.say("bi.lead.lede")} />
      <DataTable label={c.say("bi.lead.title")} rows={c.ins.leads}
        rowKey={(r: LeadRow) => r.opportunityId}
        cols={[
          { key: "p", label: c.say("bi.lead.col.prospect"), render: (r) => (
            <span className={s.name}>
              <RecordLink to={{ kind: "opportunity", id: r.opportunityId,
                lead: r.stage === "lead_intake" }}>{r.prospect}</RecordLink>
              <span className={s.sub}>{c.lineName(r.line)}</span></span>) },
          { key: "g", label: c.say("bi.lead.col.stage"),
            render: (r) => c.stageName(r.stage) },
          { key: "e", label: c.say("bi.lead.col.expected"), end: true,
            render: (r) => <Money value={r.expectedPremiumFils}
              size="sm" /> },
          { key: "s", label: c.say("bi.lead.col.score"), end: true,
            render: (r) => (
              <Explainable className={s.hit} explanation={leadWhy(c, r)}>
                <Score c={c} points={r.score} max={LEAD_MAX}
                  band={r.band} />
              </Explainable>) },
        ]}
        why={first === undefined ? undefined : (
          <ExplainLink className={s.hit} explanation={leadWhy(c, first)}>
            {c.say("bi.why")}</ExplainLink>)} />
      <Lists say={c.say} ids={["quotations"]} />
    </div>
  );
}

export function ChurnPanel({ c }: { c: Ctx }) {
  const first = c.ins.churn[0];
  return (
    <div className={s.block}>
      <SectionHeader level={3} title={c.say("bi.churn.title")}
        sub={c.say("bi.churn.lede")} />
      <DataTable label={c.say("bi.churn.title")} rows={c.ins.churn}
        rowKey={(r: ChurnRow) => r.policyId}
        cols={[
          { key: "p", label: c.say("bi.churn.col.policy"), render: (r) => (
            <span className={s.name}>
              <RecordLink to={{ kind: "policy", id: r.policyId,
                clientId: r.clientId }}>{r.policyNo}</RecordLink>
              <span className={s.sub}>{c.lineName(r.line)}, {
                c.insurerName(r.insurerId)}</span></span>) },
          { key: "c", label: c.say("bi.churn.col.client"),
            render: (r) => (
              <RecordLink to={{ kind: "client", id: r.clientId }}>
                {c.clientName(r.clientId)}</RecordLink>) },
          { key: "d", label: c.say("bi.churn.col.ends"),
            render: (r) => c.say("bi.churn.ends", { n: r.daysLeft }) },
          { key: "m", label: c.say("bi.col.premium"), end: true,
            render: (r) => <Money value={r.premiumFils} size="sm" /> },
          { key: "s", label: c.say("bi.churn.col.score"), end: true,
            render: (r) => (
              <Explainable className={s.hit} explanation={churnExplain(
                c.say, r, c.clientName(r.clientId))}>
                <Score c={c} points={r.score} max={CHURN_MAX}
                  band={r.band} />
              </Explainable>) },
        ]}
        why={first === undefined ? undefined : (
          <ExplainLink className={s.hit} explanation={churnExplain(c.say,
            first, c.clientName(first.clientId))}>
            {c.say("bi.why")}</ExplainLink>)} />
      <Lists say={c.say} ids={["renewals"]} />
    </div>
  );
}

function crossNote(c: Ctx, r: CrossRow): string {
  const notes = [
    ...(r.bareVehicles > 0 ? [c.say(r.bareVehicles === 1
      ? "bi.cross.noteBare1" : "bi.cross.noteBare",
    { n: r.bareVehicles })] : []),
    ...(r.dependants > 0 ? [c.say(r.dependants === 1
      ? "bi.cross.noteKids1" : "bi.cross.noteKids",
    { n: r.dependants })] : []),
  ];
  return notes.length === 0 ? c.say("bi.cross.noteNone") : notes.join("; ");
}

export function CrossPanel({ c }: { c: Ctx }) {
  const first = c.ins.cross[0];
  return (
    <div className={s.block}>
      <SectionHeader level={3} title={c.say("bi.cross.title")}
        sub={c.say("bi.cross.lede")} />
      <DataTable label={c.say("bi.cross.title")} rows={c.ins.cross}
        rowKey={(r: CrossRow) => `${r.direction}:${r.clientId}`}
        empty={c.say("bi.cross.empty")}
        cols={[
          { key: "c", label: c.say("bi.cross.col.client"), render: (r) => (
            <span className={s.name}>
              <RecordLink to={{ kind: "client", id: r.clientId }}>
                {c.clientName(r.clientId)}</RecordLink></span>) },
          { key: "d", label: c.say("bi.cross.col.direction"),
            render: (r) => c.say(`bi.cross.${r.direction}`) },
          { key: "p", label: c.say("bi.cross.col.cover"), end: true,
            render: (r) => (
              <Explainable className={s.hit} explanation={crossExplain(
                c.say, r, c.clientName(r.clientId))}>
                <Money value={r.existingFils} size="sm" /></Explainable>) },
          { key: "n", label: c.say("bi.cross.col.note"),
            render: (r) => crossNote(c, r) },
          { key: "a", label: "", render: (r) => {
            const cl = c.book.clients.find((x) => x.id === r.clientId);
            return cl === undefined ? null : <CrossActions client={cl}
              line={r.direction === "motor_to_medical" ? "medical"
                : "motor"} />;
          } },
        ]}
        why={first === undefined ? undefined : (
          <ExplainLink className={s.hit} explanation={crossExplain(c.say,
            first, c.clientName(first.clientId))}>
            {c.say("bi.why")}</ExplainLink>)} />
    </div>
  );
}
