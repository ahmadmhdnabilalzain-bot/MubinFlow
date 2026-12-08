import { useState } from "react";
import { DayInput } from "../../broker-docread/DayInput";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { addAction, leaveAction } from "../../broker-group-medical/build";
import { effectiveProblem, type NewMemberInput }
  from "../../broker-group-medical/endorse";
import type { CensusRow } from "../../broker-group-medical/census";
import { censusOf } from "../../broker-group-medical/census";
import { isEmiratesId } from "../../broker-group-medical/upload";
import type { GroupCompany } from "../../broker-group-medical/source";
import type { BrokerGmAction } from "../../broker-group-medical/state";
import { brokerBook } from "../../broker-client/viewer";
import { useDemo } from "../../demo/state";
import { useContact } from "../hooks";
import { dependantsOf, markedByCompany, type CompanyMember }
  from "../view";
import s from "../company.module.css";
import { say } from "../words";

type Mode = "joiner" | "newborn" | "leaver";
const isDay = (v: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(v);

const field = (label: string, el: React.ReactNode) =>
  <label className={s["field"]}>{label}{el}</label>;

/** The request forms: each one is a group medical endorsement marked as
 * asked for by the company (broker-group-medical `requestedBy`). */
export function Requests(p: { co: GroupCompany;
  list: readonly CompanyMember[] }) {
  const { state, dispatch } = useDemo();
  const contact = useContact();
  const toast = useToast();
  const today = brokerBook().today;
  const [mode, setMode] = useState<Mode | null>(null);
  const [f, setF] = useState({ name: "", relation: "employee",
    owner: "", gender: "female", dob: "", eid: "", visa: "",
    on: today });
  const [leaver, setLeaver] = useState({ id: "", on: today });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }):
    void => { setF({ ...f, [k]: e.target.value }); setError(null); };
  /** A date typed day first (27/10/2026) keeps an ISO day. */
  const day = (k: keyof typeof f) => (v: string): void =>
    set(k)({ target: { value: v } });
  const census = censusOf(p.co.client.id, state);
  const by = contact?.name ?? "Company contact";
  const stamp = { by: `${by} (company)`, role: state.role, on: today };
  const marked = <A extends BrokerGmAction>(a: A): A =>
    markedByCompany(a, by);
  const ownerRow = census.find((r) => r.id === f.owner);
  const newborn = mode === "newborn";
  const input = (): NewMemberInput => ({ name: f.name.trim(),
    relation: newborn ? "child" : f.relation as NewMemberInput["relation"],
    ...(f.owner !== "" && (newborn || f.relation !== "employee")
      ? { dependantOfId: f.owner } : {}),
    gender: f.gender as NewMemberInput["gender"], dob: f.dob,
    emiratesId: f.eid.trim(), emirate: p.co.client.emirate,
    visaExpiry: f.relation !== "employee" || newborn
      ? ownerRow?.visaExpiry ?? "" : f.visa, joinedOn: f.on });
  const problem = (): string | null => {
    if (f.name.trim() === "") return "Enter the member's name.";
    if (!isDay(f.dob) || f.dob > today) {
      return "Enter a date of birth in the past, year-month-day.";
    }
    if (f.eid.trim() !== "" && !isEmiratesId(f.eid.trim())) {
      return "The Emirates ID must look like 784-YYYY-NNNNNNN-C.";
    }
    if (!newborn && f.eid.trim() === "") return "Enter the Emirates ID.";
    if ((newborn || f.relation !== "employee") && f.owner === "") {
      return "Choose the employee this person depends on.";
    }
    if (!newborn && f.relation === "employee" && !isDay(f.visa)) {
      return "Enter the visa end date, year-month-day.";
    }
    return effectiveProblem(p.co, f.on, today);
  };
  const send = (): void => {
    const why = problem();
    if (why !== null) { setError(why); return; }
    const a = marked(addAction(p.co, input(), state.nextGmEndorsement,
      stamp));
    dispatch(a);
    toast.show(say("ask.sent", { name: f.name.trim() }));
    setSent(say("ask.sent", { name: f.name.trim() }));
    setF({ ...f, name: "", dob: "", eid: "", visa: "" });
    setMode(null);
  };
  const row: CensusRow | undefined = census.find((r) => r.id === leaver.id);
  const leaveWhy = row === undefined ? "Choose the member who leaves."
    : effectiveProblem(p.co, leaver.on, today);
  const kin = row === undefined ? [] : dependantsOf(census, row, today);
  const leave = (): void => {
    if (row === undefined || leaveWhy !== null) {
      setError(leaveWhy);
      return;
    }
    // Dependants lose cover with the employee they depend on.
    for (const x of [row, ...kin]) {
      dispatch(marked(leaveAction(p.co, x, leaver.on, stamp)));
    }
    toast.show(say("ask.sent.leaver", { name: row.name }));
    setSent(say("ask.sent.leaver", { name: row.name }));
    setLeaver({ id: "", on: today });
    setMode(null);
  };
  const employees = p.list.filter((m) => m.relation === "employee" &&
    m.state !== "leaving");
  const leavable = p.list.filter((m) => m.state === "in-cover");
  return (
    <section aria-labelledby="co-ask" className={s["stack"]}>
      <h2 id="co-ask" className={s["name"]}>{say("ask")}</h2>
      <div className={s["tabs"]}>
        {(["joiner", "newborn", "leaver"] as const).map((m) => (
          <button key={m} type="button" className={s["pick"]}
            aria-pressed={mode === m} onClick={() => {
              setMode(mode === m ? null : m);
              setError(null);
              setSent(null);
            }}>{say(m === "joiner" ? "ask.joiner"
              : m === "newborn" ? "ask.newborn"
                : "ask.leaver")}</button>))}
      </div>
      {sent !== null && (
        <p role="status" className={s["note"]} data-testid="request-sent">
          {sent}</p>)}
      {(mode === "joiner" || newborn) && (
        <form className={s["form"]} onSubmit={(e) => {
          e.preventDefault();
          send();
        }}>
          {field("Full name", <input value={f.name} onChange={set("name")}
            />)}
          <div className={s["two"]}>
            {!newborn && field("Relation", <select value={f.relation}
              onChange={set("relation")}>
              <option value="employee">{say("relation.employee")}</option>
              <option value="spouse">{say("relation.spouse")}</option>
              <option value="child">{say("relation.child")}</option></select>)}
            {(newborn || f.relation !== "employee") &&
              field("Employee they depend on", <select value={f.owner}
                onChange={set("owner")}>
                <option value="">{say("choose")}</option>
                {employees.map((m) => <option key={m.id} value={m.id}>
                  {m.name}</option>)}</select>)}
            {field("Gender", <select value={f.gender}
              onChange={set("gender")}>
              <option value="female">{say("female")}</option>
              <option value="male">{say("male")}</option></select>)}
            {field("Date of birth", <DayInput value={f.dob}
              onChange={day("dob")} />)}
            {field(newborn ? "Emirates ID (if issued)" : "Emirates ID",
              <input value={f.eid} placeholder="784-1990-1234567-1"
                onChange={set("eid")} />)}
            {!newborn && f.relation === "employee" &&
              field("Visa ends", <DayInput value={f.visa}
                onChange={day("visa")} />)}
            {field("Joining date", <DayInput value={f.on}
              onChange={day("on")} />)}
          </div>
          <p className={s["note"]}>{say("joiner.note")}</p>
          {error !== null && <p role="alert" className={s["error"]}>
            {error}</p>}
          <div className={s["row"]}>
            <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
              {say("send")}</button></div>
        </form>)}
      {mode === "leaver" && (
        <form className={s["form"]} onSubmit={(e) => {
          e.preventDefault();
          leave();
        }}>
          {field("Member who leaves", <select value={leaver.id}
            onChange={(e) => setLeaver({ ...leaver, id: e.target.value })}>
            <option value="">{say("choose")}</option>
            {leavable.map((m) => <option key={m.id} value={m.id}>
              {m.name}</option>)}</select>)}
          {field("Last day of cover", <DayInput value={leaver.on}
            onChange={(v) => setLeaver({ ...leaver, on: v })} />)}
          {kin.length > 0 && (
            <p className={s["note"]} data-testid="leaver-kin">
              {say("leaver.kin", { names: kin.map((k) => k.name)
                .join(", ") })}</p>)}
          {error !== null && <p role="alert" className={s["error"]}>
            {error}</p>}
          <div className={s["row"]}>
            <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
              {say("send")}</button></div>
        </form>)}
    </section>);
}
