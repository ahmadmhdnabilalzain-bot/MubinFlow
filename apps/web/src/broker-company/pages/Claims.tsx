import { useMemo } from "react";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { MotorStart } from "../../broker-portal/pages/MotorStart";
import { withStoryClaims } from "../../broker-portal/scope";
import { CLAIM_STATUS } from "../../broker-portal/words";
import type { ClientView } from "../../broker-client/scope";
import { useDemo } from "../../demo/state";
import { useMedicalCount, useCompanyScope } from "../hooks";
import { CompanyPage } from "./Page";
import s from "../company.module.css";
import { say } from "../words";

/**
 * Claims for the company: motor claims on the company's vehicles can be
 * started and followed. Staff medical claims are private to each
 * employee: the company sees only how many there are.
 */
export function Claims(p: { v: ClientView }) {
  const base = useCompanyScope(p.v);
  const medical = useMedicalCount(p.v);
  const { state } = useDemo();
  const sc = useMemo(() => base === null ? null
    : withStoryClaims(base, state.brokerMc.cases), [base,
    state.brokerMc.cases]);
  if (sc === null) return null;
  const motor = sc.claims.filter((c) => c.kind === "motor");
  return (
    <CompanyPage title={say("claims")}
      lede={say("claims.lede")}>
      <section aria-labelledby="co-cl" className={s["stack"]}>
        <SectionHeader id="co-cl" title={say("claims.motor")} />
        {motor.length === 0 ? <Empty>{say("claims.none")}</Empty> : (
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
        <SectionHeader id="co-med" title={say("claims.med")} />
        <Card informational pad="md">
          <p data-testid="medical-count">
            {medical === 1 ? say("claims.med.one")
              : say("claims.med.many", { n: medical })}</p>
          <p className={s["note"]}>{say("claims.med.note")}</p>
        </Card>
      </section>
      <section aria-labelledby="co-new" className={s["stack"]}>
        <SectionHeader id="co-new" title={say("claims.start")} />
        <MotorStart scope={sc} />
      </section>
    </CompanyPage>);
}
