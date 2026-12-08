import { useRef, useState, type ReactNode } from "react";
import b from "../../ui/button.module.css";
import { useDemo } from "../../demo/state";
import type { QuoteRequestIn } from "../../broker-company/state";
import {
  InsurerSelect, Licence, Text, Field,
} from "./Parts";
import { formProblems, plainList, type CompanyForm } from "./submit";
import { say } from "./words";
import s from "./corporate.module.css";

const EMIRATES = ["Dubai", "Abu Dhabi", "Sharjah"] as const;

/** The company part every request starts with. */
export function useCompanyForm(initial?: Partial<CompanyForm>) {
  const [f, setF] = useState<CompanyForm>({
    company: "", contact: "", email: "", phone: "",
    emirate: "Dubai", licenceFile: "",
    currentInsurer: say("insurer.none"), renewalOn: "", ...initial });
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
  const prefilled = useRef("");
  return (
    <>
      <fieldset className={s["group"]}>
        <legend>{say("company")}</legend>
        <Text label={say("co.name")} value={f.company}
          onChange={set("company")} />
        <Licence onRead={(r) => {
          set("licenceFile")(r.fileName);
          // The company on the licence fills the company box, unless the
          // visitor has already typed one of their own.
          const read = r.fields["company"] ?? "";
          if (read !== "" && (f.company === "" || f.company === prefilled.
            current)) {
            set("company")(read);
            prefilled.current = read;
          }
        }} onRemove={() => set("licenceFile")("")} />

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
            onChange={set("renewalOn")} />
        </div>
      </fieldset>
    </>);
}

/** The page frame, the form's submit and the thank-you. */
export function RequestPage(p: { title: string; lede: string;
  f: CompanyForm; missing: string | null; today: string;
  build: () => QuoteRequestIn | null; children: ReactNode;
  /** Inside the company's own app: no page frame of its own. */
  embedded?: boolean }) {
  const { dispatch, state, data } = useDemo();
  const [error, setError] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const send = (): void => {
    // Every missing field at once, not only the first.
    const why = [...formProblems(p.f),
      ...(p.missing === null ? [] : [p.missing])];
    const req = why.length === 0 ? p.build() : null;
    if (why.length > 0 || req === null) {
      setError(say("need", { what: why.length > 0 ? plainList(why)
        : "the form" }));
      return;
    }
    setError(null);
    dispatch({ type: "bkco-quote-request", request: req });
    setRef(say("done.request", { n: String(state.nextBkCo)
      .padStart(3, "0") }));
  };
  const inner = (<>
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
  </>);
  if (p.embedded === true) return <div>{inner}</div>;
  return (
    <div className={s["page"]}>
      <header className={s["bar"]}>
        <span className={s["brand"]}>{data.companyName.en}</span>
      </header>
      <main className={s["main"]}>{inner}</main>
    </div>);
}
