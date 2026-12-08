import { dayWords } from "../broker-links/text";
import { Related } from "../broker-links/Related";
import { relatedOfIds } from "../broker-links/model";
import { Card, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
<<<<<<< HEAD
import { KeyValues, PageFoot, PageHead } from "../ui/templates";
import { BookRefusal } from "../broker-book/Refusal";
import { buildBrokerBook } from "./source";
=======
import { KeyValues, Page, PageFoot, PageHead } from "../ui/templates";
>>>>>>> origin/claude/broker-int
import { RulesBanner } from "./Banner";
import { GaragePanel } from "./GaragePanel";
import { useLoaded } from "./hooks";
import { IntakeForm } from "./intake/IntakeForm";
import { History } from "./History";
import { Outbox } from "./Outbox";
import { SCENARIO_WORD, scenarioFor } from "./Scenario";
import { Tracker } from "./Tracker";
import { useBook } from "./hooks";
import s from "./broker-motorclaims.module.css";
import { W } from "./words";

/** `#/broker-motorclaims/claims/<id>`: one motor claim. */
export function ClaimPage(p: { id: string }) {
  const book = useBook();
  const loaded = useLoaded(book, p.id);
  const back = { label: W.listTitle, href: "#/broker-motorclaims/claims" };
  if (loaded === null) {
<<<<<<< HEAD
    // In another salesperson's book: the one refusal page (OB2).
    const other = buildBrokerBook().claims.find((x) => x.id === p.id);
    return other !== undefined
      ? <BookRefusal thing="claim" clientId={other.clientId} back={back} />
      : <PageHead title={W.notFound} lede={W.notFoundLede} back={back} />;
=======
    return <Page><PageHead title={W.notFound} lede={W.notFoundLede}
      back={{ label: W.listTitle, href: "#/broker-motorclaims/claims" }} />
    </Page>;
>>>>>>> origin/claude/broker-int
  }
  const { linked, c } = loaded;
  const fault = c.report !== null && c.confirmed.fault === true
    ? c.report.fault : null;
  const route = c.route;
  const Scenario = route === null || route === "garage" ? null
    : scenarioFor(route);
  return (
    <Page>
      <PageHead title={W.claim(c.claimNo)}
        lede={`${linked.client.name}, ${linked.vehicle?.plate ?? ""}`}
        back={{ label: W.listTitle, href: "#/broker-motorclaims/claims" }}
        badge={<StatusChip tone={route === null ? "attention" : "positive"}>
          {route === null ? c.submittedOn !== null ? W.submittedByClient
            : W.stageIntake : SCENARIO_WORD[route]}
        </StatusChip>} />
      {route === null ? (
        <IntakeForm loaded={loaded} staff today={book.today} />
      ) : (
        <>
          <RulesBanner terms={linked.terms} fault={fault} />
          <Card as="section" labelledBy="mc-route" container>
            <h2 id="mc-route" className={s.h}>{W.whereTo}</h2>
            <p>{SCENARIO_WORD[route]}. {c.routeReason}</p>
            {c.handlerNotes.map((n) => <p key={n} className={s.small}>{n}</p>)}
            <KeyValues items={[
              { label: W.insurer, value: linked.insurerName },
              { label: W.policy, value: linked.policy.policyNo },
              { label: W.submitted, value: dayWords(c.submittedOn ?? "") },
              ...(linked.claim?.motor?.insurerReference === undefined ? []
                : [{ label: W.insurerRef,
                  value: linked.claim.motor.insurerReference }]),
              ...(linked.claim === null ? [] : [{ label: W.claimed,
                value: <Money value={linked.claim.claimedFils}
                  size="sm" /> }]),
            ]} />
          </Card>
          {route === "garage" ? (
            <>
              <GaragePanel loaded={loaded} book={book} today={book.today} />
              <Tracker loaded={loaded} today={book.today} />
            </>
          ) : Scenario === null ? (
            <Card informational>
              <p>{W.scenarioLater(SCENARIO_WORD[route].toLowerCase())}</p>
            </Card>
          ) : <Scenario loaded={loaded} />}
          {linked.claim === null ? null
            : <History book={book} claim={linked.claim} />}
          <Outbox c={c} />
        </>
      )}
      <Related groups={relatedOfIds(book, { clientId: linked.client.id,
        policyId: linked.policy.id, vehicleId: linked.vehicle?.id })} />
      <PageFoot />
    </Page>
  );
}
