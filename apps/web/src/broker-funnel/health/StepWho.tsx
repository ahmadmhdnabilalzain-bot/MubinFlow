import { DayInput } from "../../broker-docread/DayInput";
import type { ChangeEvent } from "react";
import b from "../../ui/button.module.css";
import {
  addPerson, editPerson, removePerson, type Form,
} from "./form";
import {
  NATIONALITY_GROUPS, SALARY_BANDS, VISA_EMIRATES, type Gender,
  type NationalityGroup, type Relation, type SalaryBand, type VisaEmirate,
} from "./model";
import { TODAY } from "./source";
import { say, type WordKey } from "./words";
import s from "./health.module.css";

const ADD: readonly Relation[] = ["spouse", "child", "parent"];
const REL: Record<Relation, WordKey> = { self: "who.you",
  spouse: "who.spouse", child: "who.child", parent: "who.parent" };
const ADDWORD: Record<Relation, WordKey> = { self: "who.you",
  spouse: "who.add.spouse", child: "who.add.child",
  parent: "who.add.parent" };

/** Step a: who to cover, where the visa is, the salary band, contact. */
export function StepWho(p: { form: Form; fromLink: boolean;
  problem: string | null; onChange: (f: Form) => void;
  onNext: () => void }) {
  const f = p.form;
  const text = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>):
    string => e.target.value;
  const contact = (k: "name" | "email" | "phone", v: string): void =>
    p.onChange({ ...f, contact: { ...f.contact, [k]: v } });
  const bad = p.problem !== null;
  return (
    <form className={s["form"]} noValidate onSubmit={(e) => {
      e.preventDefault();
      p.onNext();
    }}>
      <h2 className={s["h2"]}>{say("who.title")}</h2>
      <fieldset className={s["group"]}>
        <legend>{say("who.contact")}</legend>
        <div className={s["grid"]}>
          <label className={s["field"]}>{say("who.contactName")}
            <input value={f.contact.name} autoComplete="name"
              aria-invalid={bad && f.contact.name.trim() === ""}
              onChange={(e) => contact("name", text(e))} /></label>
          <label className={s["field"]}>{say("who.email")}
            <input type="email" value={f.contact.email}
              autoComplete="email"
              onChange={(e) => contact("email", text(e))} /></label>
          <label className={s["field"]}>{say("who.phone")}
            <input type="tel" value={f.contact.phone}
              autoComplete="tel"
              onChange={(e) => contact("phone", text(e))} /></label>
        </div>
        {p.fromLink && <p className={s["hint"]}>{say("who.prefilled")}</p>}
      </fieldset>
      {f.people.map((x) => (
        <fieldset className={s["person"]} key={x.id} data-person={x.id}>
          <legend>{say(REL[x.relation])}</legend>
          <div className={s["grid"]}>
            {x.relation !== "self" && (
              <label className={s["field"]}>{say("who.name")}
                <input value={x.name}
                  onChange={(e) => p.onChange(editPerson(f, x.id,
                    { name: text(e) }))} /></label>)}
            <label className={s["field"]}>{say("who.dob")}
              <DayInput value={x.dob} invalid={bad && x.dob === ""}
                hintClass={s["hint"]} onChange={(v) => p.onChange(
                  editPerson(f, x.id, { dob: v }))} /></label>
            <label className={s["field"]}>{say("who.gender")}
              <select value={x.gender} aria-invalid={bad &&
                x.gender === ""} onChange={(e) =>
                p.onChange(editPerson(f, x.id,
                  { gender: text(e) as Gender | "" }))}>
                <option value="">{say("who.choose")}</option>
                <option value="female">{say("who.female")}</option>
                <option value="male">{say("who.male")}</option>
              </select></label>
          </div>
          <p className={s["hint"]}>{say(x.relation === "child"
            ? "who.dobChild" : "who.genderHelp")}</p>
          {x.relation !== "self" && (
            <div className={s["row"]}>
              <button type="button"
                className={`${b["btn"]} ${b["secondary"]}`}
                onClick={() => p.onChange(removePerson(f, x.id))}>
                {say("who.remove")}</button></div>)}
        </fieldset>))}
      <div className={s["row"]}>
        {ADD.map((r) => (
          <button type="button" key={r}
            className={`${b["btn"]} ${b["secondary"]}`}
            disabled={r === "spouse" && f.people.some((x) =>
              x.relation === "spouse")}
            onClick={() => p.onChange(addPerson(f, r))}>
            {say(ADDWORD[r])}</button>))}
      </div>
      <fieldset className={s["group"]}>
        <div className={s["grid"]}>
          <label className={s["field"]}>{say("who.nationality")}
            <select value={f.nationality} aria-invalid={bad &&
              f.nationality === ""} onChange={(e) =>
              p.onChange({ ...f,
                nationality: text(e) as NationalityGroup | "" })}>
              <option value="">{say("who.choose")}</option>
              {NATIONALITY_GROUPS.map((n) => (
                <option key={n} value={n}>{say(`nat.${n}`)}</option>))}
            </select></label>
          <label className={s["field"]}>{say("who.emirate")}
            <select value={f.emirate} onChange={(e) =>
              p.onChange({ ...f, emirate: text(e) as VisaEmirate })}>
              {VISA_EMIRATES.map((n) => (
                <option key={n} value={n}>{say(`emirate.${n}`)}</option>))}
            </select></label>
          <label className={s["field"]}>{say("who.salary")}
            <select value={f.salary} aria-invalid={bad &&
              f.salary === ""} onChange={(e) =>
              p.onChange({ ...f, salary: text(e) as SalaryBand | "" })}>
              <option value="">{say("who.choose")}</option>
              {SALARY_BANDS.map((n) => (
                <option key={n} value={n}>{say(`salary.${n}`)}</option>))}
            </select></label>
        </div>
        <p className={s["hint"]}>{say("who.salaryHelp")}</p>
      </fieldset>
      <p className={s["hint"]}>{say("who.kept")}</p>
      {p.problem !== null && (
        <p role="alert" className={s["error"]}>
          {say("who.error", { why: p.problem })}</p>)}
      <div className={s["actions"]}>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
          {say("who.next")}</button>
      </div>
    </form>);
}
