import { Card, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { PageHead, KeyValues } from "../ui/templates";
import { RulesBanner } from "./Banner";
import { GaragePanel } from "./GaragePanel";
import { useLoaded } from "./hooks";
import { IntakeForm } from "./intake/IntakeForm";
import { Outbox } from "./Outbox";
import { SCENARIO_WORD, scenarioFor } from "./Scenario";
import { Tracker } from "./Tracker";
import { useBook } from "./hooks";
import s from "./broker-motorclaims.module.css";

/** `#/broker-motorclaims/claims/<id>`: one motor claim. */
export function ClaimPage(p: { id: string }) {
  const book = useBook();
  const loaded = useLoaded(book, p.id);
  if (loaded === null) {
    return <PageHead title="Claim not found"
      lede="This claim is not in the broker's book."
      back={{ label: "Motor claims", href: "#/broker-motorclaims/claims" }} />;
  }
  const { linked, c } = loaded;
  const fault = c.report !== null && c.confirmed.fault === true
    ? c.report.fault : null;
  const route = c.route;
  const Scenario = route === null || route === "garage" ? null
    : scenarioFor(route);
  return (
    <div className={s.stack}>
      <PageHead title={`Motor claim ${c.claimNo}`}
        lede={`${linked.client.name}, ${linked.vehicle?.plate ?? ""}`}
        back={{ label: "Motor claims", href: "#/broker-motorclaims/claims" }}
        badge={<StatusChip tone={route === null ? "attention" : "positive"}>
          {route === null ? "Intake in progress" : SCENARIO_WORD[route]}
        </StatusChip>} />
      {route === null ? (
        <IntakeForm loaded={loaded} staff today={book.today} />
      ) : (
        <>
          <RulesBanner terms={linked.terms} fault={fault} />
          <Card as="section" labelledBy="mc-route" container>
            <h2 id="mc-route" className={s.h}>Where this claim goes</h2>
            <p>{SCENARIO_WORD[route]}. {c.routeReason}</p>
            {c.handlerNotes.map((n) => <p key={n} className={s.small}>{n}</p>)}
            <KeyValues items={[
              { label: "Insurer", value: linked.insurerName },
              { label: "Policy", value: linked.policy.policyNo },
              { label: "Submitted", value: c.submittedOn ?? "" },
              ...(linked.claim === null ? [] : [{ label: "Claimed",
                value: <Money value={linked.claim.claimedFils}
                  size="sm" /> }]),
            ]} />
          </Card>
          {route === "garage" ? (
            <>
              <GaragePanel loaded={loaded} today={book.today} />
              <Tracker loaded={loaded} />
            </>
          ) : Scenario === null ? (
            <Card informational>
              <p>The {SCENARIO_WORD[route].toLowerCase()} screens are
                built in a separate step (W13b) and appear here once
                added.</p>
            </Card>
          ) : <Scenario loaded={loaded} />}
          <Outbox c={c} />
        </>
      )}
    </div>
  );
}
