import b from "../../ui/button.module.css";
import {
  aboutProblem, homePartProblem, toggleSecurity, type Form,
} from "./form";
import {
  HOME_EMIRATES, SECURITY_FEATURES, type Dwelling, type HomeEmirate,
  type Tenure,
} from "./source";
import { say } from "./words";
import s from "../health/health.module.css";

type Change = (f: Form) => void;

/** Step one: who you are (no account). */
export function StepYou(p: { form: Form; fromLink: boolean;
  problem: string | null; onChange: Change; onNext: () => void }) {
  const f = p.form;
  const set = (k: "name" | "email" | "phone", v: string): void =>
    p.onChange({ ...f, contact: { ...f.contact, [k]: v } });
  return (
    <form className={s["form"]} noValidate onSubmit={(e) => {
      e.preventDefault();
      p.onNext();
    }}>
      <h2 className={s["h2"]}>{say("you.title")}</h2>
      <p className={s["hint"]}>{say("you.lede")}</p>
      <div className={s["grid"]}>
        <label className={s["field"]}>{say("you.name")}
          <input value={f.contact.name} autoComplete="name"
            onChange={(e) => set("name", e.target.value)} /></label>
        <label className={s["field"]}>{say("you.email")}
          <input type="email" value={f.contact.email} autoComplete="email"
            onChange={(e) => set("email", e.target.value)} /></label>
        <label className={s["field"]}>{say("you.phone")}
          <input type="tel" value={f.contact.phone} autoComplete="tel"
            onChange={(e) => set("phone", e.target.value)} /></label>
      </div>
      {p.fromLink && <p className={s["hint"]}>{say("you.prefilled")}</p>}
      {p.problem !== null && (
        <p role="alert" className={s["error"]}>{p.problem}</p>)}
      <div className={s["actions"]}>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
          {say("next")}</button>
      </div>
    </form>);
}

/** Step two: the home, and how it is protected. */
export function StepHome(p: { form: Form; problem: string | null;
  onChange: Change; onBack: () => void; onNext: () => void }) {
  const f = p.form;
  return (
    <form className={s["form"]} noValidate onSubmit={(e) => {
      e.preventDefault();
      p.onNext();
    }}>
      <h2 className={s["h2"]}>{say("home.title")}</h2>
      <p className={s["hint"]}>{say("home.lede")}</p>
      <div className={s["grid"]}>
        <label className={s["field"]}>{say("home.address")}
          <input value={f.address} autoComplete="street-address"
            onChange={(e) => p.onChange({ ...f, address: e.target.value })}
          />
          <span className={s["hint"]}>{say("home.addressHelp")}</span>
        </label>
        <label className={s["field"]}>{say("home.emirate")}
          <select value={f.emirate} onChange={(e) => p.onChange({ ...f,
            emirate: e.target.value as HomeEmirate })}>
            {HOME_EMIRATES.map((x) => (
              <option key={x} value={x}>{say(`emirate.${x}`)}</option>))}
          </select></label>
        <label className={s["field"]}>{say("home.dwelling")}
          <select value={f.dwelling} onChange={(e) => p.onChange({ ...f,
            dwelling: e.target.value as Dwelling })}>
            <option value="apartment">{say("dwelling.apartment")}</option>
            <option value="villa">{say("dwelling.villa")}</option>
          </select></label>
        <label className={s["field"]}>{say("home.tenure")}
          <select value={f.tenure} onChange={(e) => p.onChange({ ...f,
            tenure: e.target.value as Tenure })}>
            <option value="owner">{say("tenure.owner")}</option>
            <option value="tenant">{say("tenure.tenant")}</option>
          </select></label>
        <label className={s["field"]}>{say("home.area")}
          <input inputMode="numeric" value={f.area}
            onChange={(e) => p.onChange({ ...f, area: e.target.value })} />
        </label>
        <label className={s["field"]}>{say("home.built")}
          <input inputMode="numeric" value={f.built}
            onChange={(e) => p.onChange({ ...f, built: e.target.value })} />
        </label>
      </div>
      <fieldset className={s["group"]}>
        <legend>{say("home.security")}</legend>
        <div className={s["row"]}>
          {SECURITY_FEATURES.map((x) => (
            <label className={s["check"]} key={x}>
              <input type="checkbox" checked={f.security.includes(x)}
                onChange={() => p.onChange(toggleSecurity(f, x))} />
              {say(`security.${x}`)}</label>))}
        </div>
        <p className={s["hint"]}>{say("home.securityHelp")}</p>
      </fieldset>
      {p.problem !== null && (
        <p role="alert" className={s["error"]}>{p.problem}</p>)}
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
          {say("next")}</button>
      </div>
    </form>);
}

export { aboutProblem, homePartProblem };
