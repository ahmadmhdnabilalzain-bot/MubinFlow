import { useEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "../../demo/state";
import { inviteHref, inviteToken } from "../../broker-client/invite";
import type { Prefill } from "../known";
import { StepCompare } from "./StepCompare";
import { StepDeclare } from "./StepDeclare";
import { StepDone } from "./StepDone";
import { StepPay } from "./StepPay";
import { StepWho } from "./StepWho";
import { applicantOf, emptyForm, formProblem, type Form } from "./form";
import type { Answer, Answers, PayMethod } from "./model";
import { offers, toggleCompare } from "./plans";
import { buyActions, saveActions, trackAction } from "./actions";
import { TODAY } from "./source";
import { deskEmirate } from "./state";
import { say } from "./words";
import s from "./health.module.css";

type Step = "who" | "compare" | "declare" | "pay" | "done";
const STEPS: readonly Step[] = ["who", "compare", "declare", "pay", "done"];

/**
 * The public health journey (individuals and families): who to cover,
 * compare plans, the declaration, review and pay, done. Outside the
 * shell: the link is the access. Demo: the panel and the payment are
 * simulated. Everything staff see is made in the story (state.ts).
 */
export function HealthJourney(p: { pre: Prefill | null }) {
  const { state, dispatch } = useDemo();
  const [step, setStep] = useState<Step>("who");
  const [form, setForm] = useState<Form>(() => emptyForm(
    p.pre === null ? {} : { name: p.pre.about.name,
      email: p.pre.about.email, phone: p.pre.about.mobile }));
  const [problem, setProblem] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [planId, setPlanId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [email, setEmail] = useState<string | null>(null);
  const applicant = applicantOf(form);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const all = useMemo(() => offers(applicant, TODAY), [form]);
  const offer = all.find((o) => o.plan.id === planId);
  const sale = email === null ? undefined
    : [...state.bfHealth.sales].reverse().find((x) =>
      x.contact.email === email);
  const policyNo = sale === undefined ? null : (state.crm.placements ?? [])
    .find((x) => x.id === sale.placementId)?.policyNo ?? null;
  const track = (s: "opened" | "started" | "quotes" | "bought",
    premium = 0): void => {
    const a = trackAction(p.pre, s, TODAY, premium);
    if (a !== null) dispatch(a);
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    track("opened");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const go = (to: Step): void => {
    setStep(to);
    if (typeof window.scrollTo === "function") {
      try { window.scrollTo(0, 0); } catch { /* jsdom */ }
    }
  };
  const next = (): void => {
    const why = formProblem(form, TODAY);
    setProblem(why);
    if (why !== null) return;
    for (const x of saveActions(applicant.contact,
      applicant.people.length > 1, applicant.emirate,
      p.pre?.campaignId ?? null, `${applicant.people.length} member${
        applicant.people.length === 1 ? "" : "s"}, ${deskEmirate(
        applicant.emirate)}.`, TODAY)) dispatch(x);
    track("started");
    track("quotes");
    setPicked([]);
    go("compare");
  };
  const pay = (method: PayMethod): void => {
    if (planId === null) return;
    const buy = { applicant, planId, answers, method, on: TODAY,
      campaignId: p.pre?.campaignId ?? null };
    const acts = buyActions(buy, state.bfHealth.sales.length + 1);
    if (acts === null) return;
    for (const x of acts) dispatch(x);
    track("bought", offer === undefined ? 0 : Number(offer.price.net));
    setEmail(applicant.contact.email.trim());
    go("done");
  };
  const setUp = (): void => {
    if (sale === undefined) return;
    const token = inviteToken(sale.clientId, TODAY);
    dispatch({ type: "broker-invite-send", clientId: sale.clientId, token,
      on: TODAY, by: "employee" });
    window.location.hash = inviteHref(token);
  };
  return (
    <div className={s["page"]}>
      <div className={s["wrap"]}>
        <header className={s["head"]}>
          <h1 className={s["title"]}>{say("title")}</h1>
          <p className={s["lede"]}>{say("lede")}</p>
          <p className={s["demo"]}>{say("demo.panel")}</p>
        </header>
        <ol className={s["steps"]} aria-label={say("steps.label")}>
          {STEPS.map((x) => (
            <li key={x} {...(x === step ? { "aria-current": "step" as const }
              : {})}>{say(`step.${x}`)}</li>))}
        </ol>
        {step === "who" && (
          <StepWho form={form} problem={problem} fromLink={p.pre !== null}
            onChange={setForm} onNext={next} />)}
        {step === "compare" && (
          <StepCompare applicant={applicant} all={all} picked={picked}
            onPick={(id) => setPicked(toggleCompare(picked, id))}
            onClear={() => setPicked([])} onBack={() => go("who")}
            onChoose={(id) => {
              setPlanId(id);
              go("declare");
            }} />)}
        {step === "declare" && (
          <StepDeclare answers={answers} onBack={() => go("compare")}
            onAnswer={(id: string, a: Answer) =>
              setAnswers({ ...answers, [id]: a })}
            onNext={() => go("pay")} />)}
        {step === "pay" && offer !== undefined && (
          <StepPay offer={offer} applicant={applicant} answers={answers}
            onPay={pay} onBack={() => go("declare")} />)}
        {step === "done" && sale !== undefined && (
          <StepDone sale={sale} policyNo={policyNo} onSetUp={setUp} />)}
      </div>
    </div>);
}
