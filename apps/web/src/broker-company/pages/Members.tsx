import { useEffect, useRef, useState } from "react";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { isLive } from "../../broker-portal/scope";
import { benefitRows } from "../../broker-portal/cover";
import { MyNetwork } from "../../broker-portal/pages/MyNetwork";
import { Facts } from "../../broker-portal/parts";
import { brokerBook } from "../../broker-client/viewer";
import type { ClientView } from "../../broker-client/scope";
import { companyOf } from "../../broker-group-medical/source";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useCompanyScope } from "../hooks";
import { membersOf, type CompanyMember } from "../view";
import { CompanyPage, Figure } from "./Page";
import { Requests } from "./MemberRequests";
import s from "../company.module.css";
import { say } from "../words";

const SHOWN = 12;

const STATE_WORD = { "in-cover": "In cover", joining: "Joining",
  leaving: "Leaving" } as const;

/**
 * Group medical for the company: the members (employees and
 * dependants) with category, plan and joining date, a request for a
 * joiner, a newborn or a leaver, a SAMPLE e-card per member and the
 * network and benefits. A member's dates, Emirates ID and premium stay
 * with the broker; a request becomes an endorsement the account handler
 * sees as "Requested by the company".
 */
export function Members(p: { v: ClientView }) {
  const sc = useCompanyScope(p.v);
  const { lang } = useLocale();
  const { state } = useDemo();
  const [all, setAll] = useState(false);
  const [find, setFind] = useState("");
  const [card, setCard] = useState<string | null>(null);
  const co = companyOf(p.v.scope.clientId);
  const pol = sc?.policies.find((x) => x.kind === "medical_group" &&
    isLive(x));
  if (sc === null || co === null || pol === undefined) {
    return (<CompanyPage title={say("gm")}>
      <Empty>{say("gm.none")}</Empty>
    </CompanyPage>);
  }
  const list = membersOf(co.client.id, state, co.plan.name, sc.today);
  const hits = list.filter((m) => m.name.toLowerCase()
    .includes(find.trim().toLowerCase()));
  const shown = all || find !== "" ? hits : hits.slice(0, SHOWN);
  const cover = list.filter((m) => m.state !== "joining");
  const joining = list.length - cover.length;
  const emp = cover.filter((m) => m.relation === "employee").length;
  const open = list.find((m) => m.id === card);
  return (
    <CompanyPage title={say("gm")}
      lede={`${pol.insurerName}, ${pol.planName}. Cover ends ${
        formatDate(pol.end, lang)}.`}>
      {open !== undefined && (
        <ECard m={open} insurer={pol.insurerName} no={pol.policyNo}
          end={pol.end} onClose={() => setCard(null)} />)}
      <dl className={s["figures"]}>
        <Figure label={say("gm.cover")} value={cover.length} />
        <Figure label={say("gm.employees")} value={emp} />
        <Figure label={say("gm.dependants")} value={cover.length - emp} />
      </dl>
      {joining > 0 && (
        <p className={s["note"]} data-testid="joiners-waiting">
          {say(joining === 1 ? "gm.joining.one" : "gm.joining.many",
            { n: joining })}</p>)}
      <Requests co={co} list={list} />
      <section aria-labelledby="co-mem" className={s["stack"]}>
        <SectionHeader id="co-mem" title={say("gm.members")}
          sub={"Names, category and joining date only. Medical detail " +
            "and claims stay private to each employee."} />
        <label className={s["field"]}>{say("gm.find")}
          <input value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
        <ul className={s["list"]} data-testid="member-list">
          {shown.map((m) => <Row key={m.id} m={m}
            onCard={() => setCard(m.id)} />)}
        </ul>
        {!all && find === "" && hits.length > SHOWN && (
          <button type="button" className={s["pick"]}
            onClick={() => setAll(true)}>
            {say("gm.all", { n: hits.length })}</button>)}
      </section>
      <section aria-labelledby="co-ben" className={s["stack"]}>
        <SectionHeader id="co-ben" title={say("gm.network")}
          sub="The same for every category on this plan." />
        <Card informational pad="md">
          <Facts rows={benefitRows(brokerBook(), pol)} /></Card>
        <MyNetwork book={brokerBook()} embedded scope={{ ...sc,
          policies: sc.policies.filter((x) => x.line === "medical") }} />
      </section>
    </CompanyPage>);
}

function Row(p: { m: CompanyMember; onCard: () => void }) {
  const { m } = p;
  return (
    <li className={s["member"]} data-member={m.id}>
      <span className={s["item"]}>
        <span className={s["name"]}>{m.name}</span>
        <span className={s["sub"]}>{m.category} · {m.plan} ·{" "}
          {say("gm.joined")}{" "}
          <Day iso={m.joinedOn} /></span>
      </span>
      <span className={s["row"]}>
        <Chip tone={m.state === "in-cover" ? "positive" : "attention"}>
          {STATE_WORD[m.state]}</Chip>
        <button type="button" className={s["pick"]} onClick={p.onCard}
          aria-label={`E-card of ${m.name}`}>E-card</button>
      </span>
    </li>);
}

function ECard(p: { m: CompanyMember; insurer: string; no: string;
  end: string; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  // The card opens at the top of the view, so bring it into sight.
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "start" });
  }, [p.m.id]);
  return (
    <section ref={ref} aria-label={`E-card of ${p.m.name}`}
      className={s["stack"]}>
      <div className={s["card"]} data-testid="member-card">
        <span className={s["sub"]}>{p.insurer}</span>
        <span className={s["name"]}>{p.m.name}</span>
        <span>{p.m.category}, {p.m.plan}</span>
        <span className={s["sub"]}>{p.no}. Valid to <Day iso={p.end} />
        </span>
        <span className={s["sub"]}>{say("gm.card.sample")}</span>
      </div>
      <button type="button" className={s["pick"]}
        onClick={p.onClose}>{say("gm.card.close")}</button>
    </section>);
}
