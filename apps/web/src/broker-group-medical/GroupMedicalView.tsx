import { Money } from "../ui/Money";
import { FilterList } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { PhoneLabel } from "../broker-shell/PhoneLabel";
import { Outside } from "../shell/Outside";
import type { ViewProps } from "../views";
import { censusOf, deadlinesOf, totalsOf } from "./census";
import { CompanyPage } from "./CompanyPage";
import { policyPremium } from "./premium";
import { changesThisMonth } from "./history";
import s from "./group-medical.module.css";
import { useBook } from "../broker-book/hook";
import { book, groupCompanies, type GroupCompany } from "./source";
import { useGm } from "./useGm";
import { say } from "./words";

/**
 * `#/broker-group-medical`: the companies with group medical.
 * `#/broker-group-medical/<company id>[/tab]`: one company's census,
 * changes, endorsement history, dates to act on and census upload.
 * The principal broker, the sales manager and the account handlers
 * only; HR and IT are refused (premiums and members' papers).
 */
export function GroupMedicalView(p: ViewProps) {
  const { allowed } = useGm();
  const [id, tab] = p.rest;
  if (!allowed) return <Outside />;
  return id === undefined ? <Companies />
    : <CompanyPage id={id} tab={tab} />;
}

function Companies() {
  const { lang } = useLocale();
  const { state, today } = useGm();
  const { scoped } = useBook();
  const rows = groupCompanies(scoped(book()));
  const figures = (g: GroupCompany) => {
    const census = censusOf(g.client.id, state);
    return { t: totalsOf(census, today),
      net: policyPremium(g.client.id, state, today)?.netFils ??
        g.policy.premiumFils,
      near: deadlinesOf(census, g.policy.end, today).length,
      open: changesThisMonth(state, g.client.id, today) };
  };
  return (
    <FilterList title={say("title")} lede={`${say("lede")} ${say("demo")}`}
      rows={rows} rowKey={(g) => g.client.id}
      searchText={(g) => `${g.client.name} ${g.insurer.name} ${
        g.plan.name}`}
      rowHref={(g) => `#/broker-group-medical/${g.client.id}`}
      columns={[
        { key: "c", label: say("col.company"), render: (g: GroupCompany) => (
          <span className={s.cell}>{g.client.name}
            <small>{g.client.emirate}</small></span>) },
        { key: "i", label: say("col.insurer"), render: (g) => (
          <span className={s.cell}>{g.insurer.name}
            <small>{g.plan.name}</small></span>) },
        { key: "m", label: say("col.members"), end: true,
          render: (g) => (
          <PhoneLabel label={say("col.members")}>
            {figures(g).t.members}</PhoneLabel>) },
        { key: "p", label: say("stat.annual"), end: true,
          render: (g) => (
          <PhoneLabel label={say("stat.annual")}>
            <Money value={figures(g).net} size="sm" />
          </PhoneLabel>) },
        { key: "e", label: say("col.ends"), render: (g) => (
          <PhoneLabel label={say("col.ends")}>
            {formatDate(g.policy.end, lang)}</PhoneLabel>) },
        { key: "o", label: say("col.open"), end: true,
          render: (g) => (
          <PhoneLabel label={say("col.open")}>
            {figures(g).open}</PhoneLabel>) },
        { key: "n", label: say("col.near"), end: true,
          render: (g) => (
          <PhoneLabel label={say("col.near")}>
            {figures(g).near}</PhoneLabel>) },
      ]}
      empty={say("unknown")} />
  );
}
