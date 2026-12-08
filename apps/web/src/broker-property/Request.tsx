import { useState } from "react";
import { DocumentUpload } from "../broker-docread/DocumentUpload";
import type { BrokerReading } from "../broker-docread/types";
import { brokerBook } from "../broker-client/viewer";
import { Licence } from "../broker-funnel/corporate/Parts";
import { DESK_OWNER, formProblems, plainList,
  type CompanyForm } from "../broker-funnel/corporate/submit";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { ACTIVITIES_OF, emptyForm, locationsFromSchedule, problems,
  riskOf, type PropertyForm } from "./form";
import { LocationsEditor } from "./LocationsEditor";
import { Check, Pick, Text } from "./Parts";
import { COVERS_OF } from "./panel";
import { totalInsured } from "./rating";
import { ACTIVITY_NAME, COVER_NAME, LINE_LEDE, LINE_NAME, say, W }
  from "./words";
import { aedText } from "./view";
import { EMIRATES, type CoverCode, type PropertyLine } from "./types";
import s from "./property.module.css";

const LINES: readonly PropertyLine[] = ["office", "factory"];

export interface Prefill { company: string; contact: string;
  email: string; phone: string; emirate: string;
  clientId: string | null; licenceFile: string }

const BLANK: Prefill = { company: "", contact: "", email: "", phone: "",
  emirate: "Dubai", clientId: null, licenceFile: "" };

/**
 * `#/get-quote/property`: a company asks for a property quotation, and
 * the same form inside the company's own app. The company, its trade
 * licence (read by the demo reader), what it does, each location with
 * its protection and sums, the covers wanted and the loss history. A
 * sample location schedule and a sample civil defence certificate are
 * read with notes that never block. It makes an unowned lead, an
 * opportunity and the task "Prepare the property quotation".
 */
export function PropertyRequest(p: { prefill?: Partial<Prefill>;
  embedded?: boolean; line?: PropertyLine }) {
  const { dispatch, state } = useDemo();
  const today = brokerBook().today;
  const pre = { ...BLANK, ...p.prefill };
  const [co, setCo] = useState<CompanyForm>({ company: pre.company,
    contact: pre.contact, email: pre.email, phone: pre.phone,
    emirate: pre.emirate, licenceFile: pre.licenceFile,
    currentInsurer: "", renewalOn: "" });
  const [form, setForm] = useState<PropertyForm>(emptyForm(p.line ??
    "office"));
  const [filled, setFilled] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const setC = (k: keyof CompanyForm) => (v: string): void =>
    setCo((x) => ({ ...x, [k]: v }));
  const setLine = (line: PropertyLine): void => setForm({
    ...emptyForm(line), detail: form.detail });
  const toggle = (c: CoverCode, on: boolean): void => setForm((f) => ({
    ...f, covers: on ? [...f.covers.filter((x) => x !== c &&
      !(c === "par" && x === "fire") && !(c === "fire" && x === "par")),
    c] : f.covers.filter((x) => x !== c) }));
  const fromSchedule = (r: BrokerReading): void => {
    const rows = locationsFromSchedule(r, form.line);
    if (rows.length === 0) return;
    setFilled(rows.length);
    setForm((f) => ({ ...f, locations: rows }));
  };
  const fromCivil = (r: BrokerReading): void => {
    const expired = r.notes.some((n) => n.rule === "expired");
    setForm((f) => ({ ...f, locations: f.locations.map((l) => ({ ...l,
      civilDefence: expired ? "expired" : "valid" })) }));
  };
  const send = (): void => {
    const why = [...formProblems(co), ...problems(form)];
    if (why.length > 0) {
      setError(say("need", { what: plainList(why) }));
      return;
    }
    setError(null);
    const risk = riskOf(form);
    const places = [...new Set(risk.locations.map((l) => l.emirate))];
    dispatch({ type: "bkp-request", owner: DESK_OWNER, request: {
      company: co.company.trim(), clientId: pre.clientId,
      contact: co.contact.trim(), email: co.email.trim(),
      phone: co.phone.trim(), emirate: co.emirate, on: today, risk,
      summary: `Trade licence ${co.licenceFile} (SAMPLE). ` +
        `${LINE_NAME[form.line]}: ${ACTIVITY_NAME[form.activity]}, ` +
        `${form.detail.trim()}. ${String(risk.locations.length)} ` +
        `location${risk.locations.length === 1 ? "" : "s"} in ` +
        `${places.join(", ")}. Total sum insured ${aedText(
          totalInsured(risk))}. Covers: ${risk.covers.map((c) =>
          COVER_NAME[c]).join(", ")}. Claims in three years: ${String(
          risk.claims3y)}.` } });
    setRef(`preq-${String(state.bkProperty.next.request).padStart(3,
      "0")}`);
  };
  const inner = (<>
    <h1 className={s["title"]}>{W.title}</h1>
    <p className={s["lede"]}>{W.lede}</p>
    <p className={s["demo"]}>{W.demo}</p>
    {ref !== null ? (
      <div className={s["done"]} role="status" data-testid="quote-done">
        <h2 className={s["h2"]}>{W.doneTitle}</h2>
        <p>{W.doneText}</p>
        <p className={s["demo"]}>{say("doneRef", { ref })}</p>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={() => setRef(null)}>{W.again}</button>
      </div>) : (
      <form className={s["form"]} onSubmit={(e) => {
        e.preventDefault();
        send();
      }}>
        <fieldset className={s["group"]}>
          <legend>{W.company}</legend>
          <Text label={W.coName} value={co.company} id="co-name"
            onChange={setC("company")} />
          <Licence onRead={(r) => {
            setC("licenceFile")(r.fileName);
            const read = r.fields["company"] ?? "";
            if (read !== "" && co.company === "") setC("company")(read);
          }} onRemove={() => setC("licenceFile")("")} />
          <div className={s["two"]}>
            <Text label={W.coContact} value={co.contact}
              onChange={setC("contact")} />
            <Pick label={W.coEmirate} value={co.emirate}
              options={EMIRATES as readonly string[]} name={(v) => v}
              onChange={setC("emirate")} />
            <Text label={W.coEmail} value={co.email} type="email"
              onChange={setC("email")} />
            <Text label={W.coPhone} value={co.phone} type="tel"
              onChange={setC("phone")} />
          </div>
        </fieldset>
        <fieldset className={s["group"]}>
          <legend>{W.line}</legend>
          <div className={s["two"]}>
            <Pick label={W.line} value={form.line} options={LINES}
              name={(v) => LINE_NAME[v]} onChange={setLine} id="line" />
            <Pick label={W.activity} value={form.activity}
              options={ACTIVITIES_OF[form.line]}
              name={(v) => ACTIVITY_NAME[v]} id="activity"
              onChange={(v) => setForm({ ...form, activity: v })} />
          </div>
          <p className={s["sub"]}>{LINE_LEDE[form.line]}</p>
          <Text label={form.line === "factory" ? W.detailFactory
            : W.detailOffice} value={form.detail} id="detail"
          onChange={(v) => setForm({ ...form, detail: v })} />
        </fieldset>
        <fieldset className={s["group"]}>
          <legend>{W.schedule}</legend>
          <p className={s["demo"]}>{W.scheduleHelp}</p>
          <DocumentUpload kind="asset_schedule" label={W.schedule}
            onRead={fromSchedule} onRemove={() => setFilled(0)} />
          {filled > 0 && <p role="status" className={s["sub"]}>
            {say("scheduleUsed", { n: filled })}</p>}
        </fieldset>
        <LocationsEditor form={form} set={setForm} />
        <fieldset className={s["group"]}>
          <legend>{W.civilUpload}</legend>
          <DocumentUpload kind="civil_defence" label={W.civilUpload}
            onRead={fromCivil} />
        </fieldset>
        <fieldset className={s["group"]}>
          <legend>{W.covers}</legend>
          <p className={s["demo"]}>{W.coverNote}</p>
          <div className={s["two"]}>
            {COVERS_OF[form.line].map((c) => (
              <Check key={c} label={COVER_NAME[c]} id={`cover-${c}`}
                checked={form.covers.includes(c)}
                onChange={(v) => toggle(c, v)} />))}
          </div>
          <div className={s["two"]}>
            {form.covers.includes("bi") && <>
              <Text label={W.grossProfit} value={form.grossProfit}
                inputMode="numeric" id="gross"
                onChange={(v) => setForm({ ...form, grossProfit: v })} />
              <Pick label={W.months} value={String(form.months)}
                options={["6", "12", "18", "24"]} name={(v) => v}
                onChange={(v) => setForm({ ...form,
                  months: Number(v) })} /></>}
            {form.covers.includes("money") && <Text label={W.money}
              value={form.money} inputMode="numeric"
              onChange={(v) => setForm({ ...form, money: v })} />}
            {form.covers.includes("fidelity") && <Text
              label={W.fidelity} value={form.fidelity}
              inputMode="numeric"
              onChange={(v) => setForm({ ...form, fidelity: v })} />}
            {form.covers.includes("liability") && <Text
              label={W.liability} value={form.liability}
              inputMode="numeric"
              onChange={(v) => setForm({ ...form, liability: v })} />}
            {form.covers.includes("transit") && <Text
              label={W.transit} value={form.transit}
              inputMode="numeric"
              onChange={(v) => setForm({ ...form, transit: v })} />}
          </div>
        </fieldset>
        <fieldset className={s["group"]}>
          <legend>{W.history}</legend>
          <div className={s["two"]}>
            <Pick label={W.claims3y} value={String(form.claims3y)}
              options={["0", "1", "2", "3"]}
              name={(v) => v === "3" ? "3 or more" : v}
              onChange={(v) => setForm({ ...form, claims3y: Number(v) })} />
            <Text label={W.claimsAed} value={form.claimsAed}
              inputMode="numeric"
              onChange={(v) => setForm({ ...form, claimsAed: v })} />
          </div>
        </fieldset>
        {error !== null && <p className={s["error"]} role="alert">
          {error}</p>}
        <div className={s["row"]}>
          <button type="submit" data-testid="send-request"
            className={`${b["btn"]} ${b["primary"]}`}>{W.send}</button>
        </div>
      </form>)}
  </>);
  if (p.embedded === true) return <div className={s["inner"]}>{inner}</div>;
  return <main className={s["main"]}>{inner}</main>;
}
