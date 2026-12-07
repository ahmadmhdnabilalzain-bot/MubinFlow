import { useState, type FormEvent } from "react";
import b from "../ui/button.module.css";
import { Field, Pick } from "./Fields";
import { FUNNEL_EMIRATES, type AboutForm, type FunnelEmirate }
  from "./types";
import { aboutProblems } from "./validate";
import { useSay } from "./words";
import s from "./funnel.module.css";

/** Step one: name, mobile, email and emirate (a personal link fills
 * what the desk already knows). */
export function StepAbout(p: { about: AboutForm; prefilled: boolean;
  onNext(a: AboutForm): void }) {
  const say = useSay();
  const [a, setA] = useState<AboutForm>(p.about);
  const [tried, setTried] = useState(false);
  const bad = aboutProblems(a);
  const err = (k: string): string | undefined =>
    tried ? bad[k] : undefined;
  const go = (e: FormEvent): void => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(bad).length === 0) p.onNext(a);
  };
  return (
    <form className={s["form"]} onSubmit={go} noValidate>
      <h1 className={s["title"]}>{say("about.title")}</h1>
      <p className={s["lede"]}>{say("about.lede")}</p>
      {p.prefilled && <p className={s["help"]}>{say("about.prefilled")}</p>}
      <Field label={say("f.name")} name="name" value={a.name}
        autoComplete="name" error={err("name")}
        onChange={(v) => setA({ ...a, name: v })} />
      <div className={s["row2"]}>
        <Field label={say("f.mobile")} name="mobile" value={a.mobile}
          type="tel" inputMode="tel" autoComplete="tel"
          error={err("mobile")}
          onChange={(v) => setA({ ...a, mobile: v })} />
        <Field label={say("f.email")} name="email" value={a.email}
          type="email" inputMode="email" autoComplete="email"
          error={err("email")}
          onChange={(v) => setA({ ...a, email: v })} />
      </div>
      <Pick label={say("f.emirate")} name="emirate" value={a.emirate}
        options={FUNNEL_EMIRATES.map((x) => ({ value: x,
          label: say(`emirate.${x}`) }))}
        onChange={(v) => setA({ ...a, emirate: v as FunnelEmirate })} />
      <div className={s["actions"]}>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
          {say("next")}</button>
      </div>
    </form>);
}
