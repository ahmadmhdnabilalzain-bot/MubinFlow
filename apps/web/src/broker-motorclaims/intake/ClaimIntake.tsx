import { useMemo, useState } from "react";
import { navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { PageFoot, PageHead } from "../../ui/templates";
import { RulesBanner } from "../Banner";
import { newCase, started } from "../flow";
import { useBook, useLoaded, useStep } from "../hooks";
import { BROKER_CLOCK, claimablePolicies, link } from "../source";
import { IntakeForm } from "./IntakeForm";
import { pickRows, searchRows } from "./pick";
import tp from "../../ui/templates/templates.module.css";
import s from "../broker-motorclaims.module.css";
import { W } from "../words";

/**
 * The client's claims form: opened from a WhatsApp link (simulated) or
 * embedded by the client portal (W15b), on a phone first. It follows
 * one claim of one policy: the first press starts the claim, the form
 * does the rest. `staff` is false for a client, who sees what was read
 * and that the handler will confirm it.
 */
export function ClaimIntake(p: { policyId: string; staff?: boolean;
  onSubmitted?: (claimNo: string) => void }) {
  const book = useBook();
  const { state } = useDemo();
  const step = useStep();
  const staff = p.staff ?? true;
  const open = Object.values(state.brokerMc.cases).find((c) =>
    c.policyId === p.policyId && c.submittedOn === null);
  const loaded = useLoaded(book, open?.id ?? "");
  const l = link(book, p.policyId, null);
  if (l === null) return <p>{W.notMotor}</p>;
  if (loaded !== null) {
    return <IntakeForm loaded={loaded} staff={staff} today={book.today}
      {...(p.onSubmitted ? { onDone: p.onSubmitted } : {})} />;
  }
  const no = state.brokerMc.nextNo;
  const start = (): void => {
    const c = newCase(`mc-${no}`, `MC-${String(no).padStart(4, "0")}`,
      p.policyId, BROKER_CLOCK);
    step(started(c), `Started claim ${c.claimNo}`);
  };
  return (
    <div className={s.stack}>
      <RulesBanner terms={l.terms} fault={null} />
      <Card container>
        <p>{W.policyWith(l.policy.policyNo, l.insurerName)}</p>
        <Button variant="primary" onClick={start}>{W.startClaim}</Button>
      </Card>
    </div>
  );
}

const COVER_WORD: Record<string, string> = {
  motor_comprehensive: "Comprehensive", motor_third_party: "Third party" };

/** `#/broker-motorclaims/intake` and `.../intake/<policy id>`. */
export function IntakePage(p: { policyId: string | undefined }) {
  const book = useBook();
  const [q, setQ] = useState("");
  const rows = useMemo(() => pickRows(book, claimablePolicies(book)),
    [book]);
  const shown = searchRows(rows, q);
  return (
    <div className={tp.page}>
      <PageHead title={W.startTitle} lede={W.startLede} />
      {p.policyId === undefined ? (
        <>
          <label className={s.search}>
            <span>{W.searchPolicies}</span>
            <input type="search" value={q} autoComplete="off"
              placeholder={W.searchHint}
              onChange={(e) => setQ(e.target.value)} />
          </label>
          <p role="status" className={s.small}>
            {W.policiesShown(shown.length, rows.length)}</p>
          {shown.length === 0 ? <p>{W.noPolicyMatch}</p> : (
            <ul className={s.choices} aria-label={W.startTitle}>
              {shown.map((x) => (
                <li key={x.id}>
                  <button type="button" className={s.choice}
                    onClick={() => navigate("broker-motorclaims", "intake",
                      x.id)}>
                    <span className={s.choiceNo}>{x.policyNo}</span>
                    <span className={s.choiceName}>{x.client}</span>
                    <span className={s.choiceMeta}>{x.car === ""
                      ? W.noVehicle : `${x.car}, ${x.plate}`}</span>
                    <span className={s.choiceMeta}>
                      {W.coverOf(COVER_WORD[x.kind])}</span>
                  </button>
                </li>))}
            </ul>)}
        </>
      ) : <ClaimIntake policyId={p.policyId} />}
      <PageFoot />
    </div>
  );
}
