import { useState, type ReactNode } from "react";
import { fils } from "@payroll/engine";
import { AmountInput } from "../../ui/AmountInput";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import type { OnPortalAction } from "../actions";
import { Chip, Day, Empty, Pick, PortalPage } from "../parts";
import { isLive, type ClientScope, type PortalClaim } from "../scope";
import { CLAIM_KIND, CLAIM_STATUS } from "../words";
import s from "../portal.module.css";

type Start = "none" | "motor" | "medical";

/** Whole dirhams typed by the client, to fils; null when not a number. */
export function dirhamsToFils(text: string) {
  const t = text.replace(/,/g, "").trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
  const [d = "0", c = ""] = t.split(".");
  return fils(BigInt(d) * 100n + BigInt(c.padEnd(2, "0") || "0"));
}

/**
 * Claims: my claims and where each stands, and a way to start one. A
 * motor claim opens the intake form (W13a's component, passed as
 * `motorIntake`; until it is merged a placeholder names it). A medical
 * reimbursement is a short form here.
 */
export function PortalClaims(p: { scope: ClientScope;
  motorIntake?: ReactNode; onAction?: OnPortalAction }) {
  const sc = p.scope;
  const [start, setStart] = useState<Start>("none");
  const [sent, setSent] = useState<PortalClaim[]>([]);
  const all = [...sent, ...sc.claims];
  return (
    <PortalPage title="Claims"
      lede="Start a claim and follow it here.">
      <section aria-labelledby="pt-new" className={s.stack}>
        <SectionHeader id="pt-new" title="Start a claim" />
        <Pick label="Claim type" value={start}
          options={[{ value: "none", label: "Choose" },
            { value: "motor", label: "Motor accident" },
            { value: "medical", label: "Medical bill" }]}
          onChange={setStart} />
        {start === "motor" && (p.motorIntake ?? (
          <Card informational pad="md">
            <p className={s.note}>The motor claim form (client intake)
              opens here once it is connected. Until then, message your
              account handler.</p>
          </Card>))}
        {start === "medical" && (
          <MedicalForm sc={sc} onSent={(c) => {
            setSent((x) => [c, ...x]);
            setStart("none");
          }} {...(p.onAction ? { onAction: p.onAction } : {})} />)}
      </section>
      <section aria-labelledby="pt-my" className={s.stack}>
        <SectionHeader id="pt-my" title="My claims" count={all.length} />
        {all.length === 0 && <Empty>You have no claims.</Empty>}
        <ul className={s.list}>
          {all.map((c) => {
            const st = CLAIM_STATUS[c.status];
            return (
              <li key={c.id} id={`claim-${c.id}`}>
                <Card container pad="md">
                  <div className={s.item}>
                    <div className={s.itemHead}>
                      <span className={s.title}>{CLAIM_KIND[c.kind]}
                      </span>
                      <Chip tone={st.tone}>{st.word}</Chip>
                    </div>
                    <span>{c.claimNo}, {c.claimantName}</span>
                    <span className={s.sub}>{c.insurerName}. Filed{" "}
                      <Day iso={c.filedOn} /></span>
                    <span>{st.tell}</span>
                    {c.lastNote !== "" && (
                      <span className={s.sub}>Latest: {c.lastNote}</span>)}
                    <span className={s.sub}>Claimed{" "}
                      <Money value={c.claimedFils} />
                      {c.settledFils !== undefined && <>. Paid{" "}
                        <Money value={c.settledFils} /></>}</span>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>
    </PortalPage>
  );
}

function MedicalForm(p: { sc: ClientScope; onSent: (c: PortalClaim) => void;
  onAction?: OnPortalAction }) {
  const pols = p.sc.policies.filter((x) => x.line === "medical"
    && isLive(x));
  const [polId, setPolId] = useState(pols[0]?.id ?? "");
  const pol = pols.find((x) => x.id === polId);
  const [who, setWho] = useState("");
  const [amount, setAmount] = useState("");
  const [on, setOn] = useState(p.sc.today);
  const [bill, setBill] = useState(false);
  const [err, setErr] = useState("");
  if (!pol) {
    return <Card informational pad="md"><p className={s.note}>You need
      an active medical policy to claim a medical bill.</p></Card>;
  }
  const people = pol.people.length > 0 ? pol.people
    : p.sc.people.slice(0, 1);
  const person = who || people[0]?.name || "";
  const submit = (): void => {
    const f = dirhamsToFils(amount);
    if (f === null || f <= 0n) { setErr("Enter the bill amount."); return; }
    if (on > p.sc.today) { setErr("The visit cannot be in the future.");
      return; }
    if (!bill) { setErr("Attach the bill."); return; }
    setErr("");
    p.onAction?.({ type: "portal-claim-start", policyId: pol.id,
      person, amountFils: f, treatedOn: on });
    p.onSent({ id: `new-${pol.id}-${on}`, claimNo: "Pending number",
      kind: "medical_reimbursement", policyId: pol.id,
      policyNo: pol.policyNo, claimantName: person,
      insurerName: pol.insurerName, incidentOn: on, filedOn: p.sc.today,
      claimedFils: f, status: "submitted", lastNote: "Sent from the app.",
      lastAt: p.sc.today, summary: "Medical reimbursement" });
  };
  return (
    <Card container pad="md">
      <div className={s.stack}>
        <label className={s.field}>Policy
          <select value={polId} onChange={(e) => setPolId(e.target.value)}>
            {pols.map((x) => <option key={x.id} value={x.id}>
              {x.planName} {x.policyNo}</option>)}</select></label>
        <label className={s.field}>Who was treated
          <select value={person} onChange={(e) => setWho(e.target.value)}>
            {people.map((x) => <option key={x.id}>{x.name}</option>)}
          </select></label>
        <label className={s.field}>Date of visit
          <input type="date" value={on} max={p.sc.today}
            onChange={(e) => setOn(e.target.value)} /></label>
        <AmountInput className={s.field} label="Amount on the bill (AED)"
          value={amount} onChange={setAmount} />
        <label className={s.row}>
          <input type="checkbox" checked={bill}
            onChange={(e) => setBill(e.target.checked)} />
          <span>Attach the bill (sample file)</span></label>
        {err !== "" && <p className={s.note} role="alert">{err}</p>}
        <Button variant="primary" onClick={submit}>Send claim</Button>
        <p className={s.note}>Demo: the claim is simulated. Your account
          handler follows it with the insurer.</p>
      </div>
    </Card>
  );
}
