import { navigate } from "../demo/route";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { RecordTabs } from "../ui/templates";
import { AddForm } from "./AddForm";
import { Census } from "./Census";
import {
  censusOf, deadlinesOf, inCover, totalsOf,
} from "./census";
import { Deadlines } from "./Deadlines";
import { History } from "./History";
import { openCount } from "./history";
import { book, companyOf } from "./source";
import type { GmAdded } from "./state";
import { Upload } from "./Upload";
import { useGm } from "./useGm";
import { say } from "./words";
import { Missing } from "./Missing";

const TABS = ["census", "add", "endorsements", "dates", "upload"] as const;
type Tab = (typeof TABS)[number];

/** One company: the census, changes, history, dates and the upload. */
export function CompanyPage(p: { id: string; tab: string | undefined }) {
  const { lang } = useLocale();
  const { state, today } = useGm();
  const c = companyOf(p.id);
  if (c === null) return <Missing />;
  const census = censusOf(c.client.id, state);
  const t = totalsOf(census, today);
  const near = deadlinesOf(census, c.policy.end, today);
  const tab: Tab = (TABS as readonly string[]).includes(p.tab ?? "")
    ? p.tab as Tab : "census";
  const open = openCount(state, c.client.id);
  return (
    <RecordTabs title={c.client.name} lede={say("demo")}
      back={{ label: say("back"), href: "#/broker-group-medical" }}
      stats={[
        { label: say("stat.members"), value: `${String(t.members)} (${
          String(t.employees)} + ${String(t.dependants)})` },
        { label: say("stat.annual"), value: <Money value={t.annualFils}
          size="sm" /> },
        { label: say("col.ends"), value: formatDate(c.policy.end, lang) },
      ]}
      tab={tab}
      onTab={(id) => navigate("broker-group-medical", c.client.id, id)}
      next={open > 0 ? `${String(open)} endorsements recorded here.`
        : `${c.insurer.name}, ${c.plan.name}.`}
      tabs={[
        { id: "census", label: say("tab.census"), count: census.filter(
          (r) => inCover(r, today)).length, render: () =>
          <Census rows={census} today={today} /> },
        { id: "add", label: say("add.title"), render: () =>
          <AddForm c={c} census={census} /> },
        { id: "endorsements", label: say("tab.endorsements"),
          render: () => <History companyId={c.client.id} /> },
        { id: "dates", label: say("tab.deadlines"), count: near.length,
          render: () => <Deadlines rows={near} /> },
        { id: "upload", label: say("tab.upload"), render: () =>
          <Upload c={c} census={census}
            emiratesIds={emiratesIdsOf(c.client.id,
            state.gmAdded)} /> },
      ]} />
  );
}

/** Every Emirates ID already on the company's census (data set and
 * members added in this session), for the duplicate check. */
const emiratesIdsOf = (companyId: string, added: readonly GmAdded[])
  : ReadonlySet<string> => new Set([
  ...book().members.filter((m) => m.companyId === companyId)
    .map((m) => m.emiratesId),
  ...added.filter((m) => m.companyId === companyId)
    .map((m) => m.emiratesId)]);
