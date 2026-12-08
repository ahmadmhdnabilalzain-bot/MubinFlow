import { useLocale } from "../i18n/LocaleProvider";
import { oppRef } from "../broker-links/model";
import { OPEN_CLIENT, pick } from "../broker-links/words";
import { dayWords } from "../broker-links/text";
import { RecordLink } from "../broker-links/RecordLink";
import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import {
  QuoteBuilderError, addOption, create, issue, removeOption,
  setBrokerFee, setNotes, setRecommended, validityFrom,
  type MedicalRisk, type MotorRisk, type Quotation, type QuoteOption,
  type QuoteRisk,
} from "../quotebuilder";
import { fils } from "@payroll/engine";
import { PageHead } from "../ui/templates";
import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { AedField, SelectField } from "./fields";
import { metaOf, nextId, quoteOf } from "./model";
import { BUILT_IN_TEMPLATES, optionFor, type Chosen } from "./panel";
import { Picked } from "./Picked";
import { Results } from "./Results";
import { MedicalForm, MotorForm, vehicleRisk } from "./RiskForm";
import { oppLinkOf } from "./opp-link";
import { medicalRiskOf, membersOf, motorRiskOf, yearOf } from "./risk";
import { brokerBook, type BrokerClient } from "./source";
import type { BqMeta, BqTemplate } from "./state";
import { useBq } from "./useBq";
import { DEFAULT_TERMS } from "./docs";
import { DEMO_PANEL, EMIRATE_WORD, W } from "./words";
import s from "./bq.module.css";
import tp from "../ui/templates/templates.module.css";

const DEFAULT_MOTOR = (year: number): MotorRisk => ({ line: "motor",
  vehicleClass: "sedan", valueFils: fils(7_500_000n), year: year - 2,
  use: "private", driverAge: 35, yearsNoClaim: 2,
  cover: "comprehensive", emirate: "dubai" });

const DEFAULT_MEDICAL: MedicalRisk = { line: "medical", emirate: "dubai",
  kind: "individual", members: [{ ageBand: "26-35", relation: "self" }] };

/**
 * The builder: the client, the risk, the insurer panel's results, up to
 * three options, the broker's fee and the totals. New (`#/broker/quotes/
 * new`, from a client or `?renew=<policy>`) or a draft being edited.
 * Nothing is saved until "Save draft" or "Issue".
 */
export function Builder(p: { id: string | null; client: string | null;
  renew: string | null; opp: string | null; line: string | null }) {
  const bqx = useBq();
  const { lang } = useLocale();
  const book = brokerBook();
  const year = yearOf(bqx.today);
  const stored = p.id === null ? null : quoteOf(bqx.bq, p.id);
  const policy = p.renew === null ? undefined
    : book.policies.find((x) => x.id === p.renew);
  // A draft made for a prospect keeps "A new prospect" and the name.
  const storedProspect = stored?.clientRef.startsWith("prospect:") === true
    ? stored.clientRef.slice("prospect:".length) : null;
  // The sales desk's opportunity this quotation is made for: asked for
  // in the address, or kept from the draft being edited.
  const crmOppId = p.opp ?? (stored === null ? null
    : metaOf(bqx.bq, stored.id).crmOppId ?? null);
  const link = oppLinkOf(bqx.state, crmOppId, book);
  const startClient = storedProspect !== null ? ""
    : stored?.clientRef ?? policy?.clientId ?? p.client ??
      link?.clientId ?? "";
  const [clientRef, setClientRef] = useState(startClient);
  const [prospect, setProspect] = useState(storedProspect ??
    (startClient === "" && stored === null ? link?.prospect ?? "" : ""));
  const clientOf = (ref: string): BrokerClient | undefined =>
    book.clients.find((c) => c.id === ref);
  const riskFor = (c: BrokerClient | undefined, line: "motor" | "medical")
    : QuoteRisk => {
    if (line === "motor") {
      const v = book.vehicles.find((x) => x.ownerId === c?.id);
      return v === undefined ? DEFAULT_MOTOR(year)
        : motorRiskOf(v, c, book, bqx.today);
    }
    return c === undefined ? DEFAULT_MEDICAL
      : medicalRiskOf(c, membersOf(book, c, bqx.today));
  };
  const startLine = stored?.risk.line ?? (policy === undefined
    ? link?.line ?? (p.line === "medical" ? "medical" : "motor")
    : policy.kind.startsWith("motor") ? "motor" : "medical");
  const [q, setQ] = useState<Quotation>(() => {
    if (stored !== null) return stored;
    const x = create({
      id: nextId(bqx.bq), clientRef: startClient === "" ? "prospect:" :
        startClient, risk: riskFor(clientOf(startClient), startLine),
      createdOn: bqx.today });
    // A renewal starts from the cover it renews: the same plan (or
    // insurer, for motor) is already on the quotation as an option.
    const pickId = policy === undefined ? undefined
      : x.risk.line === "medical" ? policy.medicalPlanId : policy.insurerId;
    const carried = pickId === undefined ? null
      : optionFor(x.id, x.risk, pickId, year);
    return carried === null ? x : addOption(x, carried);
  });
  const [chosen, setChosen] = useState<Chosen>({});
  const [days, setDays] = useState("30");
  const [error, setError] = useState<string | null>(null);
  const [tplName, setTplName] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const client = clientOf(clientRef);
  const opp = book.opportunities.find((o) => o.clientId === clientRef &&
    o.line === q.risk.line && o.stage !== "issued");
  const guard = (f: () => Quotation): void => {
    try { setQ(f()); setError(null); } catch (e) {
      if (!(e instanceof QuoteBuilderError)) throw e;
      setError(e.message);
    }
  };
  const setRisk = (risk: QuoteRisk): void => {
    if (q.options.length > 0) setNote("The risk changed, so the options " +
      "were cleared: rate them again below.");
    setQ({ ...q, risk, options: [], recommendedId: null });
  };
  const pickClient = (ref: string): void => {
    setClientRef(ref);
    const c = clientOf(ref);
    setQ({ ...q, clientRef: ref === "" ? "prospect:" : ref,
      risk: riskFor(c, q.risk.line), options: [], recommendedId: null });
  };
  const pickLine = (line: "motor" | "medical"): void => {
    setQ({ ...q, risk: riskFor(client, line), options: [],
      recommendedId: null });
  };
  const withName = (x: Quotation): Quotation => clientRef !== "" ? x
    : { ...x, clientRef: `prospect:${prospect.trim()}` };
  const meta: BqMeta = { oppId: opp?.id ?? null, renewOf: policy?.id ?? null,
    crmOppId, by: bqx.by };
  const inStore = quoteOf(bqx.bq, q.id) !== null;
  const needClient = clientRef === "" && prospect.trim() === "";
  const save = (): void => {
    if (needClient) { setError("Name the client or the prospect first.");
      return; }
    const x = withName(q);
    bqx.put(inStore ? "save" : "create", x, `Saved a draft of ${x.id}.`,
      { meta });
    navigate("broker", "quotes", x.id);
  };
  const go = (): void => {
    if (needClient) { setError("Name the client or the prospect first.");
      return; }
    try {
      const on = bqx.today;
      const x = issue(withName(q), { on,
        validUntil: validityFrom(on, Number(days)) });
      bqx.put("issue", x, `Issued ${x.id}, version ${x.version}.`,
        { meta });
      navigate("broker", "quotes", x.id);
    } catch (e) {
      if (!(e instanceof QuoteBuilderError)) throw e;
      setError(e.message);
    }
  };
  const addTemplate = (t: BqTemplate): void => {
    let x: Quotation = { ...q, risk: t.risk, options: [],
      recommendedId: null };
    for (const pick of t.picks) {
      const o = optionFor(q.id, t.risk, pick, year);
      if (o !== null && x.options.length < 3) x = addOption(x, o);
    }
    setQ(x);
    setNote(`Started from the template "${t.name}".`);
  };
  const saveTemplate = (): void => {
    if (tplName.trim() === "") { setError("Give the template a name.");
      return; }
    const picks = q.options.map((o) => q.risk.line === "motor"
      ? o.insurerId : o.id.slice(q.id.length + 1).replace(/-group$/, ""));
    bqx.dispatch({ type: "bq-template-add", by: bqx.by, on: bqx.today,
      t: { id: `tpl-${bqx.bq.templates.length + 1}`, name: tplName.trim(),
        line: q.risk.line, risk: q.risk, picks, builtIn: false } });
    setTplName("");
    setNote(`Saved the template "${tplName.trim()}".`);
  };
  const templates = [...BUILT_IN_TEMPLATES, ...bqx.bq.templates]
    .filter((t) => t.line === q.risk.line);
  const risk = q.risk;
  return (
    <div className={tp.page}>
      <PageHead title={p.id === null ? W.newQuotation
        : `Quotation ${q.id}, version ${q.version} (draft)`}
        lede={DEMO_PANEL}
        back={{ label: W.quotations, href: hrefOf("broker", "quotes") }} />
      {policy !== undefined && <p className={s.banner}>{W.renewalOf}{" "}
        <RecordLink to={{ kind: "policy", id: policy.id,
          clientId: policy.clientId }}>{policy.policyNo}</RecordLink>
        {W.renewalRest(dayWords(policy.end))}{" "}
        {W.carried(policy.planName, EMIRATE_WORD[q.risk.emirate]
          ?? q.risk.emirate)}</p>}
      <Card as="section" container pad="md" ariaLabel="Client and risk">
        <div className={s.stack}>
          <h2 className={s.h2}>{W.clientRisk}</h2>
          <div className={s.grid}>
            <SelectField label={W.client} value={clientRef}
              options={[["", "A new prospect"], ...book.clients.map((c) =>
                [c.id, c.name] as const)]} onChange={pickClient} />
            {clientRef === "" && (
              <label className={s.field}>{W.prospectName}
                <input type="text" value={prospect}
                  onChange={(e) => setProspect(e.target.value)} /></label>)}
            <SelectField label={W.line} value={risk.line}
              options={[["motor", "Motor"], ["medical", "Medical"]]}
              onChange={pickLine} />
          </div>
          <div className={s.bar}>
            {templates.map((t) => (
              <button key={t.id} type="button" className={s.chip}
                onClick={() => addTemplate(t)}>
                {W.startFrom(t.name)}</button>))}
          </div>
          {client !== undefined && <p className={s.muted}>
            <RecordLink to={{ kind: "client", id: client.id }}>
              {pick(OPEN_CLIENT, lang)}: {client.name}</RecordLink></p>}
          {link !== null && <p className={s.muted}>{W.onOppLead}{" "}
            <a href={hrefOf("crm", "opportunities", link.id)}>
              {link.name}</a>{W.stageOf(link.stageLabel)}</p>}
          {link === null && opp !== undefined && <p className={s.muted}>
            {W.onOppLead}{" "}
            <RecordLink to={oppRef(opp)}>{opp.id}</RecordLink>
            {W.stageOf(opp.stage.replace(/_/g, " "))}</p>}
          {risk.line === "motor" ? (
            <MotorForm risk={risk} thisYear={year}
              vehicles={book.vehicles.filter((v) =>
                v.ownerId === clientRef)}
              onChange={setRisk}
              onVehicle={(v) => setRisk(vehicleRisk(v, risk))} />
          ) : (
            <MedicalForm risk={risk} onChange={setRisk}
              onLoad={client === undefined ? null : () => setRisk({
                ...medicalRiskOf(client, membersOf(book, client,
                  bqx.today)) })}
              loadLabel={client?.kind === "company"
                ? "Use the company census" : "Use the household"} />)}
          {note !== null && <p className={s.banner} role="status">{note}</p>}
        </div>
      </Card>
      <Card as="section" container pad="md" ariaLabel="Insurer results">
        <div className={s.stack}>
          <h2 className={s.h2}>{W.compare}</h2>
          <Results q={q} asOfYear={year} chosen={chosen}
            onChosen={setChosen}
            onAdd={(o: QuoteOption) => guard(() => {
              const had = q.options.find((x) => x.id === o.id ||
                (o.line === "motor" && x.insurerId === o.insurerId));
              return addOption(had === undefined ? q
                : removeOption(q, had.id), o);
            })} />
        </div>
      </Card>
      <Card as="section" container pad="md" ariaLabel="The quotation">
        <div className={s.stack}>
          <h2 className={s.h2}>{W.theQuotation}</h2>
          <Picked q={q} locked={false}
            onRecommend={(id) => guard(() => setRecommended(q, id))}
            onRemove={(id) => guard(() => removeOption(q, id))} />
          <div className={s.grid}>
            <AedField label={W.brokerFeeVat} allowZero
              value={q.brokerFee}
              onCommit={(f) => guard(() => setBrokerFee(q, f))} />
            <SelectField label={W.openFor} value={days}
              options={[["14", "14 days"], ["30", "30 days"],
                ["60", "60 days"]]} onChange={setDays} />
          </div>
          <label className={s.field}>{W.notesFor}
            <textarea value={q.notes}
              onChange={(e) => guard(() => setNotes(q, e.target.value,
                q.terms))} /></label>
          <label className={s.field}>{W.termsLabel}
            <textarea value={q.terms} placeholder={DEFAULT_TERMS}
              onChange={(e) => guard(() => setNotes(q, q.notes,
                e.target.value))} /></label>
          {error !== null && <p className={s.error} role="alert">{error}</p>}
          {!bqx.readOnly && (
            <div className={s.bar}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={go}>{W.issueQuotation}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={save}>{W.saveDraft}</button>
            </div>)}
          {!bqx.readOnly && q.options.length > 0 && (
            <div className={s.bar}>
              <label className={s.field}>{W.saveChoices}
                <input type="text" value={tplName}
                  onChange={(e) => setTplName(e.target.value)} /></label>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={saveTemplate}>{W.saveTemplate}</button>
            </div>)}
        </div>
      </Card>
    </div>
  );
}
