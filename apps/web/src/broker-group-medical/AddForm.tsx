import { useState } from "react";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { type CensusRow } from "./census";
import { addAction, leaveAction } from "./build";
import {
  additionFigures, effectiveProblem, leaverFigures, memberOf,
  type NewMemberInput,
} from "./endorse";
import s from "./group-medical.module.css";
import { isEmiratesId } from "./upload";
import { useGm } from "./useGm";
import { type GroupCompany } from "./source";
import { FormPage } from "./Tabs";
import { say } from "./words";

const isDay = (v: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(v);
const EMIRATES = ["Dubai", "Abu Dhabi", "Sharjah"] as const;

/** One joiner or newborn, and one leaver: each a recorded endorsement
 * with the pro-rata premium worked out before it is saved. */
export function AddForm(p: { c: GroupCompany; census: CensusRow[] }) {
  const { state, dispatch, today, stamp, readOnly } = useGm();
  const toast = useToast();
  const employees = p.census.filter((r) => r.relation === "employee" &&
    r.leftOn === null);
  const [f, setF] = useState({ name: "", relation: "employee",
    dependantOfId: "", gender: "female", dob: "", emiratesId: "",
    emirate: p.c.client.emirate as string, visaExpiry: "",
    joinedOn: today });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }):
    void => { setF({ ...f, [k]: e.target.value }); setError(null); };
  const input = (): NewMemberInput => ({ name: f.name.trim(),
    relation: f.relation as NewMemberInput["relation"],
    ...(f.dependantOfId !== "" ? { dependantOfId: f.dependantOfId } : {}),
    gender: f.gender as NewMemberInput["gender"], dob: f.dob,
    emiratesId: f.emiratesId.trim(), emirate: f.emirate as
      NewMemberInput["emirate"], visaExpiry: f.visaExpiry,
    joinedOn: f.joinedOn });
  const problem = (): string | null => {
    if (f.name.trim() === "") return "Enter the member's name.";
    if (!isDay(f.dob) || f.dob > today) return "Enter a date of birth " +
      "in the past, year-month-day.";
    if (!isEmiratesId(f.emiratesId.trim())) return "The Emirates ID " +
      "must look like 784-YYYY-NNNNNNN-C.";
    if (!isDay(f.visaExpiry)) return "Enter the visa end date as " +
      "year-month-day.";
    if (f.relation !== "employee" && f.dependantOfId === "") {
      return "Choose the employee this person depends on.";
    }
    return effectiveProblem(p.c, f.joinedOn, today);
  };
  const preview = problem() === null
    ? additionFigures(p.c, memberOf(p.c, "preview", input())) : null;
  const add = (): void => {
    const why = problem();
    if (why !== null) { setError(why); return; }
    dispatch(addAction(p.c, input(), state.nextGmEndorsement, stamp));
    toast.show(say("recorded", { name: f.name.trim() }));
    setF({ ...f, name: "", dob: "", emiratesId: "", visaExpiry: "" });
  };
  const [leaver, setLeaver] = useState({ id: "", on: today });
  const row = employees.concat(p.census.filter((r) =>
    r.relation !== "employee" && r.leftOn === null))
    .find((r) => r.id === leaver.id);
  const leaveProblem = row === undefined ? "Choose the member who leaves."
    : effectiveProblem(p.c, leaver.on, today);
  const credit = row !== undefined && leaveProblem === null
    ? leaverFigures(p.c, row, leaver.on) : null;
  const deps = row === undefined || row.relation !== "employee" ? 0
    : p.census.filter((r) => r.dependantOfId === row.id &&
      r.leftOn === null).length;
  const leave = (): void => {
    if (row === undefined || leaveProblem !== null) return;
    dispatch(leaveAction(p.c, row, leaver.on, stamp));
    toast.show(say("recorded", { name: row.name }));
    setLeaver({ id: "", on: today });
  };
  const field = (id: string, label: string, el: React.ReactNode) => (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{label}</label>{el}</div>);
  const live = p.census.filter((r) => r.leftOn === null);
  return (
    <FormPage title={p.c.client.name} lede={say("add.title")}
      companyId={p.c.client.id} tab="add">
      <section className={s.form} aria-labelledby="gm-add">
        <h2 id="gm-add" className={s.label}>{say("add.title")}</h2>
        {field("gm-name", say("add.name"), <input id="gm-name"
          className={s.input} value={f.name} onChange={set("name")} />)}
        {field("gm-rel", say("add.relation"), <select id="gm-rel"
          className={s.input} value={f.relation} onChange={set("relation")}>
          {(["employee", "spouse", "child"] as const).map((k) => (
            <option key={k} value={k}>{say(`relation.${k}`)}</option>))}
        </select>)}
        {f.relation !== "employee" && field("gm-emp",
          say("add.employee"), <select id="gm-emp" className={s.input}
            value={f.dependantOfId} onChange={set("dependantOfId")}>
            <option value="">-</option>
            {employees.map((r) => <option key={r.id} value={r.id}>
              {r.name}</option>)}</select>)}
        {field("gm-dob", say("add.dob"), <input id="gm-dob"
          className={s.input} value={f.dob} onChange={set("dob")} />)}
        {field("gm-gender", say("add.gender"), <select id="gm-gender"
          className={s.input} value={f.gender} onChange={set("gender")}>
          <option value="female">{say("add.female")}</option>
          <option value="male">{say("add.male")}</option></select>)}
        {field("gm-eid", say("add.eid"), <input id="gm-eid"
          className={s.input} value={f.emiratesId}
          onChange={set("emiratesId")} />)}
        {field("gm-visa", say("add.visa"), <input id="gm-visa"
          className={s.input} value={f.visaExpiry}
          onChange={set("visaExpiry")} />)}
        {field("gm-emirate", say("add.emirate"), <select id="gm-emirate"
          className={s.input} value={f.emirate} onChange={set("emirate")}>
          {EMIRATES.map((e) => <option key={e}>{e}</option>)}</select>)}
        {field("gm-start", say("add.effective"), <input id="gm-start"
          className={s.input} value={f.joinedOn}
          onChange={set("joinedOn")} />)}
        {preview !== null && (
          <p className={s.note} data-testid="gm-preview">
            {say("step.total")}: <Money value={preview.totalFils}
              size="sm" /></p>)}
        {error !== null && <p className={s.error} role="alert">{error}</p>}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={readOnly} onClick={add}>{say("add.submit")}</button>
        </div>
      </section>
      <section className={s.form} aria-labelledby="gm-leave">
        <h2 id="gm-leave" className={s.label}>{say("leave.title")}</h2>
        {field("gm-who", say("col.name"), <select id="gm-who"
          className={s.input} value={leaver.id} onChange={(e) =>
            setLeaver({ ...leaver, id: e.target.value })}>
          <option value="">-</option>
          {live.map((r) => <option key={r.id} value={r.id}>{r.name}
          </option>)}</select>)}
        {field("gm-left", say("leave.date"), <input id="gm-left"
          className={s.input} value={leaver.on} onChange={(e) =>
            setLeaver({ ...leaver, on: e.target.value })} />)}
        {deps > 0 && <p className={s.note} role="status"
          data-testid="gm-deps">{deps === 1 ? say("leave.dep1")
          : say("leave.deps", { n: deps })}</p>}
        {credit !== null && (
          <p className={s.note} data-testid="gm-credit">
            {say("step.total")}: <Money value={credit.totalFils}
              size="sm" /></p>)}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={readOnly || credit === null}
            onClick={leave}>{say("leave.submit")}</button>
        </div>
      </section>
    </FormPage>
  );
}
