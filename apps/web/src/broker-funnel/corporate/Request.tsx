import { useState, type ReactNode } from "react";
import b from "../../ui/button.module.css";
import { useDemo } from "../../demo/state";
import { world } from "../../crm/world";
import type { QuoteLink } from "../link";
import type { QuoteRequestIn } from "../../broker-company/state";
import {
  InsurerSelect, Licence, Text, Field,
} from "./Parts";
import { formProblem, type CompanyForm } from "./submit";
import { say } from "./words";
import s from "./corporate.module.css";

const EMIRATES = ["Dubai", "Abu Dhabi", "Sharjah"] as const;

/** The company part every request starts with, filled from the lead
 * when the visitor came from a personal link. */
export function useCompanyForm(link: QuoteLink | null) {
  const { state } = useDemo();
  const lead = link === null ? undefined
    : world(state.crm).leads.find((l) => l.id === link.leadId);
  const [f, setF] = useState<CompanyForm>({
    company: lead?.name ?? "", contact: lead?.contactName ?? "",
    email: lead?.email ?? "", phone: lead?.phone ?? "",
    emirate: "Dubai", licenceFile: "",
    currentInsurer: say("insurer.none"), renewalOn: "" });
  const set = (k: keyof CompanyForm) => (v: string): void =>
    setF((x) => ({ ...x, [k]: v }));
  return { f, set };
}

/** The company, contact and current cover fields (shared by the two
 * requests). */
export function CompanyFields(p: { f: CompanyForm;
  set: (k: keyof CompanyForm) => (v: string) => void;
  today: string }) {
  const { f, set } = p;
  return (
    <>
      <fieldset className={s["group"]}>
        <legend>{say("company")}</legend>
        <Text label={say("co.name")} value={f.company}
          onChange={set("company")} />
        <Licence value={f.licenceFile} onChange={set("licenceFile")} />
        <div className={s["two"]}>
          <Text label={say("co.contact")} value={f.contact}
            onChange={set("contact")} />
          <Field label={say("co.emirate")}>
            <select value={f.emirate}
              onChange={(e) => set("emirate")(e.target.value)}>
              {EMIRATES.map((e) => <option key={e}>{e}</option>)}
            </select></Field>
          <Text label={say("co.email")} value={f.email} type="email"
            onChange={set("email")} />
          <Text label={say("co.phone")} value={f.phone} type="tel"
            onChange={set("phone")} />
        </div>
      </fieldset>
      <fieldset className={s["group"]}>
        <legend>{say("cover")}</legend>
        <div className={s["two"]}>
          <InsurerSelect value={f.currentInsurer}
            onChange={set("currentInsurer")} />
          <Text label={say("renewal")} value={f.renewalOn} type="date"
            min={p.today} onChange={set("renewalOn")} />
        </div>
      </fieldset>
    </>);
}

/** The page frame, the form's submit and the thank-you. */
export function RequestPage(p: { title: string; lede: string;
  f: CompanyForm; missing: string | null; today: string;
  build: () => QuoteRequestIn | null; children: ReactNode }) {
  const { dispatch, state, data } = useDemo();
  const [error, setError] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const send = (): void => {
    const why = formProblem(p.f) ?? p.missing;
    const req = why === null ? p.build() : null;
    if (why !== null || req === null) {
      setError(say("need", { what: why ?? "the form" }));
      return;
    }
    setError(null);
    dispatch({ type: "bkco-quote-request", request: req });
    setRef(`bkco-qr-${String(state.nextBkCo).padStart(3, "0")}`);
  };
  return (
    <div className={s["page"]}>
      <header className={s["bar"]}>
        <span className={s["brand"]}>{data.companyName.en}</span>
      </header>
      <main className={s["main"]}>
        <h1 className={s["title"]}>{p.title}</h1>
        <p className={s["lede"]}>{p.lede}</p>
        <p className={s["demo"]}>{say("demo")}</p>
        {ref !== null ? (
          <div className={s["done"]} role="status" data-testid="quote-done">
            <h2 className={s["title"]}>{say("done.title")}</h2>
            <p>{say("done.text")}</p>
            <p className={s["demo"]}>{say("done.ref", { ref })}</p>
            <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
              onClick={() => setRef(null)}>{say("again")}</button>
          </div>) : (
          <form className={s["form"]} onSubmit={(e) => {
            e.preventDefault();
            send();
          }}>
            {p.children}
            {error !== null && <p className={s["error"]} role="alert">
              {error}</p>}
            <div className={s["row"]}>
              <button type="submit"
                className={`${b["btn"]} ${b["primary"]}`}>
                {say("send")}</button>
            </div>
          </form>)}
      </main>
    </div>);
}
