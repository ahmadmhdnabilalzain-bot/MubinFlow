import { navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { RulesBanner } from "../Banner";
import { newCase, started } from "../flow";
import { useBook, useLoaded, useStep } from "../hooks";
import { link, motorClaims } from "../source";
import { IntakeForm } from "./IntakeForm";
import s from "../broker-motorclaims.module.css";

/**
 * The client's claims form: opened from a WhatsApp link (simulated) or
 * embedded by the client portal (W15b), on a phone first. It follows
 * one claim of one policy: the first press starts the claim, the form
 * does the rest. `staff` is false for a client, who sees what was read
 * and that the handler will confirm it.
 */
export function ClaimIntake(p: { policyId: string; staff?: boolean }) {
  const book = useBook();
  const { state } = useDemo();
  const step = useStep();
  const staff = p.staff ?? true;
  const open = Object.values(state.brokerMc.cases).find((c) =>
    c.policyId === p.policyId && c.submittedOn === null);
  const loaded = useLoaded(book, open?.id ?? "");
  const l = link(book, p.policyId, null);
  if (l === null) return <p>That policy is not a motor policy.</p>;
  if (loaded !== null) {
    return <IntakeForm loaded={loaded} staff={staff} today={book.today} />;
  }
  const no = state.brokerMc.nextNo;
  const start = (): void => {
    const c = newCase(`mc-${no}`, `MC-${String(no).padStart(4, "0")}`,
      p.policyId);
    step(started(c), `Started claim ${c.claimNo}`);
  };
  return (
    <div className={s.stack}>
      <RulesBanner terms={l.terms} fault={null} />
      <Card container>
        <p>Policy {l.policy.policyNo} with {l.insurerName}.</p>
        <Button variant="primary" onClick={start}>Start the claim</Button>
      </Card>
    </div>
  );
}

/** `#/broker-motorclaims/intake` and `.../intake/<policy id>`. */
export function IntakePage(p: { policyId: string | undefined }) {
  const book = useBook();
  const policies = book.policies.filter((x) => x.kind.startsWith("motor")
    && x.status === "live").slice(0, 12);
  return (
    <div>
      <PageHead title="Start a motor claim"
        lede="Pick the client's policy. The policy rules show at once." />
      {p.policyId === undefined ? (
        <ul className={s.stack}>
          {policies.map((x) => (
            <li key={x.id}>
              <Button onClick={() => navigate("broker-motorclaims",
                "intake", x.id)}>{x.policyNo}: {book.clients.find((c) =>
                c.id === x.clientId)?.name ?? ""}</Button>
            </li>
          ))}
        </ul>
      ) : <ClaimIntake policyId={p.policyId} />}
    </div>
  );
}
