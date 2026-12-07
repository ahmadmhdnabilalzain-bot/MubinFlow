import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import b from "../../ui/button.module.css";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { isLive } from "../../broker-portal/scope";
import type { ClientView } from "../../broker-client/scope";
import { companyOf } from "../../broker-group-medical/source";
import { useDemo } from "../../demo/state";
import { DownloadPdf } from "../../pdf";
import { brokerBook } from "../../broker-client/viewer";
import { useCompanyScope } from "../hooks";
import { companyPolicyDoc, tradeLicenceDoc } from "../docs";
import { membersOf } from "../view";
import { CompanyPage } from "./Page";
import s from "../company.module.css";
import { say } from "../words";

/** The census as a plain text file: names, category, plan, joining
 * date. No date of birth, Emirates ID or premium. */
export function censusCsv(rows: ReturnType<typeof membersOf>): string {
  return ["name,relation,category,plan,joined",
    ...rows.map((m) => [m.name, m.relation, m.category, m.plan,
      m.joinedOn].join(","))].join("\n");
}

/**
 * Documents for the company: the trade licence (a SAMPLE), the member
 * census, the policy schedules and certificates, and the fleet's
 * registration cards. Every file is a sample with fictional data.
 */
export function Documents(p: { v: ClientView }) {
  const sc = useCompanyScope(p.v);
  const { state } = useDemo();
  const co = companyOf(p.v.scope.clientId);
  if (sc === null) return null;
  const members = co === null ? [] : membersOf(co.client.id, state,
    co.plan.name, sc.today);
  const cards = sc.documents.filter((d) => d.kind === "registration_card");
  const rest = sc.documents.filter((d) => d.kind !== "registration_card");
  const live = sc.policies.filter(isLive).length;
  const href = `data:text/csv;charset=utf-8,${
    encodeURIComponent(censusCsv(members))}`;
  return (
    <CompanyPage title={say("docs")}
      lede={say("docs.lede")}>
      <section aria-labelledby="co-d1" className={s["stack"]}>
        <SectionHeader id="co-d1" title={say("docs.company")} />
        <ul className={s["list"]} data-testid="company-documents">
          <li className={s["member"]}>
            <span className={s["item"]}>
              <span className={s["name"]}>{say("docs.licence")}</span>
              <span className={s["sub"]}>{say("docs.licence.note")}</span>
            </span>
            <span className={s["row"]}>
              <Chip tone="neutral">{say("docs.sample")}</Chip>
              <DownloadPdf menu={false} label={say("docs.open")}
                filename="trade-licence.sample.pdf"
                doc={() => tradeLicenceDoc(brokerBook(),
                  p.v.scope.clientId, sc.today)} /></span></li>
          {members.length > 0 && (
            <li className={s["member"]}>
              <span className={s["item"]}>
                <span className={s["name"]}>{say("docs.census")}</span>
                <span className={s["sub"]}>{say("docs.census.note",
                  { n: members.length })}</span></span>
              <a className={`${b["btn"]} ${b["secondary"]}`} href={href}
                download="member-census-sample.csv">
                {say("docs.download")}</a></li>)}
        </ul>
      </section>
      <section aria-labelledby="co-d2" className={s["stack"]}>
        <SectionHeader id="co-d2" title={say("docs.policy")}
          sub={say("docs.live", { n: live })} />
        {rest.length === 0 ? <Empty>{say("docs.none")}</Empty> : (
          <ul className={s["list"]}>
            {rest.map((d) => (
              <li key={d.id} className={s["member"]}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{d.title}</span>
                  <span className={s["sub"]}>
                    {d.issuedOn !== undefined && <>{say("docs.issued")}{" "}
                      <Day iso={d.issuedOn} /></>}</span></span>
                <span className={s["row"]}>
                  <Chip tone="neutral">{say("docs.sample")}</Chip>
                  <DownloadPdf menu={false} label={say("docs.open")}
                    filename={d.fileName}
                    doc={() => companyPolicyDoc(d, sc)} /></span>
              </li>))}
          </ul>)}
      </section>
      {cards.length > 0 && (
        <Card informational pad="md">
          <p className={s["name"]}>{say("docs.cards")}</p>
          <p className={s["note"]}>{say("docs.cards.note",
            { n: cards.length })}</p>
        </Card>)}
    </CompanyPage>);
}
