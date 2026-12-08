import { useMemo, useState } from "react";
import { Field, FilePick, Problems, Template } from "./Parts";
import { brokerBook } from "../../broker-client/viewer";
import type { QuoteLink } from "../link";
import {
  CENSUS_SAMPLE, readCensus, summariseCensus, type CensusSummary,
} from "./parse";
import { CompanyFields, RequestPage, useCompanyForm } from "./Request";
import { groupMedicalRequestIn, type CompanyForm } from "./submit";
import { say, type WKey } from "./words";
import s from "./corporate.module.css";

const TIERS = ["premier", "standard", "essential"] as const;

const count = (o: Record<string, number>): string =>
  Object.entries(o).map(([k, n]) => `${k}: ${String(n)}`).join(", ");

function Summary(p: { c: CensusSummary }) {
  const { c } = p;
  return (
    <dl className={s["figures"]} data-testid="census-summary">
      <div className={s["figure"]}><dt>{say("fig.members")}</dt>
        <dd>{c.members}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.employees")}</dt>
        <dd>{c.employees}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.dependants")}</dt>
        <dd>{c.dependants}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.ages")}</dt>
        <dd>{count(c.byAgeBand)}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.gender")}</dt>
        <dd>{`Female: ${String(c.byGender.female)}, Male: ${
          String(c.byGender.male)}`}</dd></div>
      <div className={s["figure"]}><dt>{say("fig.category")}</dt>
        <dd>{count(c.byCategory)}</dd></div>
    </dl>);
}

/**
 * `#/get-quote/group-medical`: a company asks for staff medical cover.
 * The census is read by the simulated reader into members by age band,
 * gender, category and dependants; with the current insurer, renewal
 * date and the wanted network it makes one CRM opportunity and a task.
 */
export function GroupMedicalRequest(p: { link: QuoteLink | null;
  /** The company's own app: its details come filled in. */
  prefill?: Partial<CompanyForm>; embedded?: boolean }) {
  const today = brokerBook().today;
  const { f, set } = useCompanyForm(p.prefill);
  const [file, setFile] = useState({ text: "", name: "" });
  const [tier, setTier] = useState<(typeof TIERS)[number]>("standard");
  const read = useMemo(() => file.text === "" ? null
    : readCensus(file.text, today), [file.text, today]);
  const rows = read?.rows ?? [];
  const sum = useMemo(() => summariseCensus(rows, today), [rows, today]);
  return (
    <RequestPage title={say("gm.title")} lede={say("gm.lede")} f={f}
      embedded={p.embedded === true} today={today}
      missing={rows.length === 0 ? say("needCensus") : null}
      build={() => groupMedicalRequestIn(f, sum,
        say(`tier.${tier}` as WKey), file.name, today, p.link)}>
      <CompanyFields f={f} set={set} today={today} />
      <fieldset className={s["group"]}>
        <legend>{say("census")}</legend>
        <p className={s["demo"]}>{say("census.help")}</p>
        <div className={s["row"]}>
          <Template text={CENSUS_SAMPLE} fileName="census-sample.csv" />
        </div>
        <FilePick kind="census"
          sample={CENSUS_SAMPLE} sampleName="census-sample.csv"
          onText={(text, name) => setFile({ text, name })} />
        <Problems rows={read?.problems ?? []} />
        {rows.length > 0 && <Summary c={sum} />}
        <Field label={say("tier")}>
          <select value={tier} onChange={(e) =>
            setTier(e.target.value as (typeof TIERS)[number])}>
            {TIERS.map((t) => <option key={t} value={t}>
              {say(`tier.${t}` as WKey)}</option>)}
          </select></Field>
      </fieldset>
    </RequestPage>);
}
