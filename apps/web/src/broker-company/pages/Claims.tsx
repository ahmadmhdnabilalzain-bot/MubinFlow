import { useMemo } from "react";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { MotorStart } from "../../broker-portal/pages/MotorStart";
import { withStoryClaims } from "../../broker-portal/scope";
import { CLAIM_STATUS } from "../../broker-portal/words";
import type { ClientView } from "../../broker-client/scope";
import { useDemo } from "../../demo/state";
import { useCompanyScope } from "../hooks";
import { CompanyPage } from "./Page";
import s from "../company.module.css";

/**
 * Claims for the company: motor claims on the company's vehicles can be
 * started and followed. Staff medical claims are private to each
 * employee: the company sees only how many there are.
 */
export function Claims(p: { v: ClientView }) {
  const base = useCompanyScope(p.v);
  const { state } = useDemo();
  const sc = useMemo(() => base === null ? null
    : withStoryClaims(base, state.brokerMc.cases), [base,
    state.brokerMc.cases]);
  if (sc === null) return null;
  const motor = sc.claims.filter((c) => c.kind === "motor");
  return (
    <CompanyPage title="Claims"
      lede="Motor claims on your company vehicles.">
      <section aria-labelledby="co-cl" className={s["stack"]}>
        <SectionHeader id="co-cl" title="Your motor claims" />
        {motor.length === 0 ? <Empty>No motor claims yet.</Empty> : (
          <ul className={s["list"]} data-testid="company-claims">
            {motor.map((c) => (
              <li key={c.id} className={s["member"]}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{c.claimNo}</span>
                  <span className={s["sub"]}>{c.summary}. Incident{" "}
                    <Day iso={c.incidentOn} /></span></span>
                <Chip tone="info">{CLAIM_STATUS[c.status]?.word ??
                  c.status.replace(/-/g, " ")}</Chip>
              </li>))}
          </ul>)}
      </section>
      <section aria-labelledby="co-med" className={s["stack"]}>
        <SectionHeader id="co-med" title="Staff medical claims" />
        <Card informational pad="md">
          <p data-testid="medical-count">{p.v.medicalClaimCount === 1
            ? "1 staff medical claim" : `${String(p.v.medicalClaimCount)
            } staff medical claims`} this year.</p>
          <p className={s["note"]}>Medical claims are private to each
            employee, so only the number is shown.</p>
        </Card>
      </section>
      <section aria-labelledby="co-new" className={s["stack"]}>
        <SectionHeader id="co-new" title="Start a motor claim" />
        <MotorStart scope={sc} />
      </section>
    </CompanyPage>);
}
