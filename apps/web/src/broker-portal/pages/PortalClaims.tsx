import { useState, type ReactNode } from "react";
import { fils } from "@payroll/engine";
import { AmountInput } from "../../ui/AmountInput";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import { HomeClaimStart, homePolicies }
  from "../../broker-funnel/home/ClaimStart";
import type { OnPortalAction } from "../actions";
import { Chip, Day, Empty, Pick, PortalPage } from "../parts";
import { isLive, type ClientScope, type PortalClaim } from "../scope";
import { CLAIM_KIND, CLAIM_STATUS, useWords } from "../words";
import s from "../portal.module.css";

/** The kind the client picked; null until they pick one. */
type Start = "motor" | "medical" | "home";

/** Whole dirhams typed by the client, to fils; null when not a number. */
export function dirhamsToFils(text: string) {
  const t = text.replace(/,/g, "").trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
  const [d = "0", c = ""] = t.split(".");
  return fils(BigInt(d) * 100n + BigInt(c.padEnd(2, "0") || "0"));
}

/** The kinds of claim this client can start: a medical bill only with
 * live medical cover (a motor-only client never sees that button). */
export function claimOptions(sc: ClientScope): readonly Start[] {
  const home: readonly Start[] = homePolicies(sc).length > 0
    ? ["home"] : [];
  return sc.policies.some((p) => isLive(p) && p.line === "medical")
    ? ["motor", "medical", ...home] : ["motor", ...home];
}

/**
 * Claims: my claims and where each stands, and a way to start one. A
 * motor claim opens the intake form (W13a's component, passed as
 * `motorIntake`; until it is merged a placeholder names it). A medical
 * reimbursement is a short form here.
 */
export function PortalClaims(p: { scope: ClientScope;
  motorIntake?: ReactNode; onAction?: OnPortalAction;
  /** True when the app keeps a sent claim in the story, so the list
   * already holds it and no local copy is added. */
  kept?: boolean }) {
  const sc = p.scope;
  const say = useWords();
  const [start, setStart] = useState<Start | null>(null);
  const [sent, setSent] = useState<PortalClaim[]>([]);
  const all = [...(p.kept === true ? [] : sent), ...sc.claims];
  return (
    <PortalPage title={say("claims.title")}
      lede={say("claims.lede")}>
      <section aria-labelledby="pt-new" className={s.stack}>
        <SectionHeader id="pt-new" title={say("claims.start")} />
        <p className={s.prompt} id="pt-what">{say("claims.choose")}</p>
        <Pick label={say("claims.type")} value={start}
          options={claimOptions(sc).map((o) => ({ value: o,
            label: say(o === "motor" ? "claims.motor"
              : o === "home" ? "claims.home" : "claims.medical") }))}
          onChange={setStart} />
        {start === "motor" && (p.motorIntake ?? (
          <Card informational pad="md">
            <p className={s.note}>{say("claims.motorSoon")}</p>
          </Card>))}
        {start === "home" && <HomeClaimStart scope={sc} />}
        {start === "medical" && (
          <MedicalForm sc={sc} onSent={(c) => {
            setSent((x) => [c, ...x]);
            setStart(null);
          }} {...(p.onAction ? { onAction: p.onAction } : {})} />)}
      </section>
      <section aria-labelledby="pt-my" className={s.stack}>
        <SectionHeader id="pt-my" title={say("claims.mine")}
          count={all.length} />
        {all.length === 0 && <Empty>{say("claims.none")}</Empty>}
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
                    <span className={s.sub}>{c.insurerName}.{" "}
                      {say("claims.filed")}{" "}
                      <Day iso={c.filedOn} /></span>
                    <span>{st.tell}</span>
                    {c.lastNote !== "" && (
                      <span className={s.sub}>
                        {say("claims.latest", { note: c.lastNote })}
                      </span>)}
                    <span className={s.sub}>{c.claimedFils === 0n
                      ? say("claims.noAmount") : <>{say("claims.claimed")}{" "}
                        <Money value={c.claimedFils} /></>}
                      {c.settledFils !== undefined && <>
                        {say("claims.paid")}{" "}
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
  const say = useWords();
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
    return <Card informational pad="md"><p className={s.note}>
      {say("claims.needPolicy")}</p></Card>;
  }
  const people = pol.people.length > 0 ? pol.people
    : p.sc.people.slice(0, 1);
  const person = who || people[0]?.name || "";
  const submit = (): void => {
    const f = dirhamsToFils(amount);
    if (f === null || f <= 0n) { setErr(say("claims.errAmount")); return; }
    if (on > p.sc.today) { setErr(say("claims.errFuture"));
      return; }
    if (!bill) { setErr(say("claims.errBill")); return; }
    setErr("");
    p.onAction?.({ type: "portal-claim-start", policyId: pol.id,
      person, amountFils: f, treatedOn: on, filedOn: p.sc.today });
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
        <label className={s.field}>{say("claims.policy")}
          <select value={polId} onChange={(e) => setPolId(e.target.value)}>
            {pols.map((x) => <option key={x.id} value={x.id}>
              {x.planName} {x.policyNo}</option>)}</select></label>
        <label className={s.field}>{say("claims.who")}
          <select value={person} onChange={(e) => setWho(e.target.value)}>
            {people.map((x) => <option key={x.id}>{x.name}</option>)}
          </select></label>
        <label className={s.field}>{say("claims.visit")}
          <input type="date" value={on} max={p.sc.today}
            onChange={(e) => setOn(e.target.value)} /></label>
        <AmountInput className={s.field} label={say("claims.amount")}
          value={amount} onChange={setAmount} />
        <label className={s.row}>
          <input type="checkbox" checked={bill}
            onChange={(e) => setBill(e.target.checked)} />
          <span>{say("claims.attach")}</span></label>
        {err !== "" && <p className={s.note} role="alert">{err}</p>}
        <Button variant="primary" onClick={submit}>{say("claims.send")}</Button>
        <p className={s.note}>{say("claims.demo")}</p>
      </div>
    </Card>
  );
}
