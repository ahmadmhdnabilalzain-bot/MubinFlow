import { Money } from "../ui/Money";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { AddForm } from "./AddForm";
import { Census } from "./Census";
import {
  appliedOnly, censusOf, deadlinesOf, pendingOf, totalsOf,
} from "./census";
import { Deadlines } from "./Deadlines";
import { History } from "./History";
import { BookRefusal } from "../broker-book/Refusal";
import { useBook } from "../broker-book/hook";
import { Missing } from "./Missing";
import { policyPremium } from "./premium";
import { book, companyOf } from "./source";
import type { GmAdded } from "./state";
import { TABS, type Tab } from "./Tabs";
import { Upload } from "./Upload";
import { useGm } from "./useGm";
import { say } from "./words";

/** Every Emirates ID already on the company's census (data set and
 * members added in this session), for the duplicate check. */
const emiratesIdsOf = (companyId: string, added: readonly GmAdded[])
  : ReadonlySet<string> => new Set([
  ...book().members.filter((m) => m.companyId === companyId)
    .map((m) => m.emiratesId),
  ...added.filter((m) => m.companyId === companyId)
    .map((m) => m.emiratesId)]);

/** One company, one page per tab (a link each): census, add or remove
 * a member, endorsement history, dates to act on, census upload. */
export function CompanyPage(p: { id: string; tab: string | undefined }) {
  const { lang } = useLocale();
  const { state, today } = useGm();
  const { book: mine } = useBook();
  const c = companyOf(p.id);
  if (c === null) return <Missing />;
  // Another salesperson's company: the one refusal page (OB2).
  if (!mine.client(c.client.id)) {
    return <BookRefusal thing="group" clientId={c.client.id}
      back={{ label: say("title"), href: "#/broker-group-medical" }} />;
  }
  const tab: Tab = (TABS as readonly string[]).includes(p.tab ?? "")
    ? p.tab as Tab : "census";
  const census = censusOf(c.client.id, state);
  switch (tab) {
    case "add": return <AddForm c={c} census={census} />;
    case "endorsements": return <History c={c} />;
    case "upload": return <Upload c={c} census={census}
      emiratesIds={emiratesIdsOf(c.client.id, state.gmAdded)} />;
    case "dates": return <Deadlines c={c} rows={deadlinesOf(census,
      c.policy.end, today)} />;
    case "census": {
      const t = totalsOf(census, today);
      const states = new Map(state.gmEndorsements.filter((e) => !e.undone)
        .map((e) => [e.subjectId, e.status] as const));
      const waiting = pendingOf(state, c.client.id);
      const a = totalsOf(censusOf(c.client.id, appliedOnly(state)), today);
      const net = policyPremium(c.client.id, state, today)!.netFils;
      const netApplied = policyPremium(c.client.id, appliedOnly(state),
        today)!.netFils;
      const tag = (k: "stat.members" | "stat.annual"): string => waiting === 0
        ? say(k) : say("stat.ifApply", { label: say(k) });
      return <Census c={c} rows={census} today={today} states={states}
        inCover={t.members}
        summary={[
        { label: tag("stat.members"), value: `${String(t.members)} (${
          String(t.employees)} + ${String(t.dependants)})` },
        { label: tag("stat.annual"), value: <Money value={net} size="sm" /> },
        ...(waiting === 0 ? [] : [
          { label: say("stat.applied"), value: <>{`${String(a.members)}, `}
            <Money value={netApplied} size="sm" /></> },
          { label: waiting === 1 ? say("stat.pending1")
            : say("stat.pending", { n: waiting }), value: "" }]),
        { label: say("col.ends"), value: formatDate(c.policy.end, lang) },
      ]} />;
    }
  }
}
