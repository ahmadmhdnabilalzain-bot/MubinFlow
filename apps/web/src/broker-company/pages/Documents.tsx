import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import b from "../../ui/button.module.css";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { isLive } from "../../broker-portal/scope";
import type { ClientView } from "../../broker-client/scope";
import { companyOf } from "../../broker-group-medical/source";
import { useDemo } from "../../demo/state";
import { useCompanyScope } from "../hooks";
import { membersOf } from "../view";
import { CompanyPage } from "./Page";
import s from "../company.module.css";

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
    <CompanyPage title="Documents"
      lede="Your company's documents. Every file here is a sample.">
      <section aria-labelledby="co-d1" className={s["stack"]}>
        <SectionHeader id="co-d1" title="Company" />
        <ul className={s["list"]} data-testid="company-documents">
          <li className={s["member"]}>
            <span className={s["item"]}>
              <span className={s["name"]}>Trade licence</span>
              <span className={s["sub"]}>trade-licence-sample.pdf</span>
            </span><Chip tone="neutral">SAMPLE - fictional</Chip></li>
          {members.length > 0 && (
            <li className={s["member"]}>
              <span className={s["item"]}>
                <span className={s["name"]}>Member census</span>
                <span className={s["sub"]}>{members.length} members.
                  Names and categories only.</span></span>
              <a className={`${b["btn"]} ${b["secondary"]}`} href={href}
                download="member-census-sample.csv">Download</a></li>)}
        </ul>
      </section>
      <section aria-labelledby="co-d2" className={s["stack"]}>
        <SectionHeader id="co-d2" title="Policy documents"
          sub={`${String(live)} policies in force`} />
        {rest.length === 0 ? <Empty>No documents yet.</Empty> : (
          <ul className={s["list"]}>
            {rest.map((d) => (
              <li key={d.id} className={s["member"]}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{d.title}</span>
                  <span className={s["sub"]}>{d.fileName}
                    {d.issuedOn !== undefined && <>. Issued{" "}
                      <Day iso={d.issuedOn} /></>}</span></span>
                <Chip tone="neutral">SAMPLE - fictional</Chip>
              </li>))}
          </ul>)}
      </section>
      {cards.length > 0 && (
        <Card informational pad="md">
          <p className={s["name"]}>Vehicle registration cards</p>
          <p className={s["note"]}>{cards.length} sample cards, one for
            each vehicle. Open a vehicle on the Fleet page.</p>
        </Card>)}
    </CompanyPage>);
}
