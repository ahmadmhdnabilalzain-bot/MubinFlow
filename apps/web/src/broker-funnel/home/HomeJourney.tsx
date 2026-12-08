import { useEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "../../demo/state";
import { inviteHref, inviteToken } from "../../broker-client/invite";
import type { BrokerReading } from "../../broker-docread/types";
import type { Prefill } from "../known";
import { StepCover } from "./StepCover";
import { StepDone } from "./StepDone";
import { StepHome, StepYou } from "./StepFields";
import { StepPapers } from "./StepPapers";
import { StepPay } from "./StepPay";
import { StepQuotes } from "./StepQuotes";
import { buyActions, saveActions, trackAction } from "./actions";
import {
  aboutProblem, coverProblem, emptyForm, homePartProblem, inputOf, settle,
  type Form,
} from "./form";
import type { PayMethod } from "./model";
import { offersFor } from "./offers";
import { TODAY } from "./source";
import { say } from "./words";
import s from "../health/health.module.css";

type Step = "you" | "home" | "cover" | "papers" | "quotes" | "pay" | "done";
const STEPS: readonly Step[] = ["you", "home", "cover", "papers", "quotes",
  "pay", "done"];

/**
 * The public home journey (individuals): about you, your home, what to
 * cover, your papers, quotes from the Demo insurers side by side, review
 * and pay, done. Outside the shell: the link is the access. Demo: the
 * panel and the payment are simulated. Everything staff see is made in
 * the story (actions.ts, src/crm).
 */
export function HomeJourney(p: { pre: Prefill | null }) {
  const { state, dispatch } = useDemo();
  const [step, setStep] = useState<Step>("you");
  const [form, setForm] = useState<Form>(() => emptyForm(
    p.pre === null ? {} : { name: p.pre.about.name,
      email: p.pre.about.email, phone: p.pre.about.mobile }));
  const [problem, setProblem] = useState<string | null>(null);
  const [insurerId, setInsurerId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [, setReads] = useState<BrokerReading[]>([]);
  const input = inputOf(form);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const offers = useMemo(() => step === "quotes" || step === "pay"
    ? offersFor(input) : [], [step, form]);
  const offer = offers.find((o) => o.insurer.id === insurerId);
  const sale = email === null ? undefined
    : [...state.bfHome.sales].reverse().find((x) =>
      x.contact.email === email);
  const policyNo = sale === undefined ? null : (state.crm.placements ?? [])
    .find((x) => x.id === sale.placementId)?.policyNo ?? null;
  const track = (st: "opened" | "started" | "quotes" | "bought",
    premium = 0): void => {
    const a = trackAction(p.pre, st, TODAY, premium);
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
    setProblem(null);
    setStep(to);
    if (typeof window.scrollTo === "function") {
      try { window.scrollTo(0, 0); } catch { /* jsdom */ }
    }
  };
  const gate = (why: string | null, to: Step, then?: () => void): void => {
    setProblem(why);
    if (why !== null) return;
    then?.();
    go(to);
  };
  const toHome = (): void => gate(aboutProblem(form), "home", () => {
    for (const x of saveActions(form.contact, form.emirate,
      p.pre?.campaignId ?? null, `${form.dwelling}, ${form.emirate}.`,
      TODAY)) dispatch(x);
    track("started");
  });
  const toCover = (): void => {
    const next = settle(form);
    setForm(next);
    gate(homePartProblem(next), "cover");
  };
  const toPapers = (): void => gate(coverProblem(form), "papers", () =>
    track("quotes"));
  const pay = (method: PayMethod): void => {
    if (insurerId === null) return;
    const buy = { form, insurerId, method, on: TODAY,
      campaignId: p.pre?.campaignId ?? null };
    const acts = buyActions(buy, state.bfHome.sales.length + 1);
    if (acts === null) return;
    for (const x of acts) dispatch(x);
    track("bought", offer === undefined ? 0 : offer.quote.netFils);
    setEmail(form.contact.email.trim());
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
        {step === "you" && (
          <StepYou form={form} problem={problem} fromLink={p.pre !== null}
            onChange={setForm} onNext={toHome} />)}
        {step === "home" && (
          <StepHome form={form} problem={problem} onChange={setForm}
            onBack={() => go("you")} onNext={toCover} />)}
        {step === "cover" && (
          <StepCover form={form} problem={problem} onChange={setForm}
            onBack={() => go("home")} onNext={toPapers} />)}
        {step === "papers" && (
          <StepPapers form={form} onRead={(r) => setReads((x) => [...x, r])}
            onBack={() => go("cover")} onNext={() => go("quotes")} />)}
        {step === "quotes" && (
          <StepQuotes input={input} offers={offers}
            onBack={() => go("cover")} onChoose={(id) => {
              setInsurerId(id);
              go("pay");
            }} />)}
        {step === "pay" && offer !== undefined && (
          <StepPay offer={offer} input={input} address={form.address.trim()}
            email={form.contact.email} onPay={pay}
            onBack={() => go("quotes")} />)}
        {step === "done" && sale !== undefined && policyNo !== null && (
          <StepDone sale={sale} policyNo={policyNo} onSetUp={setUp} />)}
      </div>
    </div>);
}
