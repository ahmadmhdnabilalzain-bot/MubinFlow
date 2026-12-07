import { useMemo } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { Card, SectionHeader } from "../ui/kit";
import { NotFound } from "../people/papers/Outside";
import { checklistOf, requiredDocs } from "./onboarding";
import { demoSender } from "./port";
import type { OnboardStep } from "./state";
import { useBrokerBook } from "./useBrokerBook";
import { WHY_MISSING } from "./words";
import type { ScanKind } from "./sample";
import s from "./broker-docs.module.css";

const STEP_WORD: Record<OnboardStep, string> = {
  intake: "Intake questionnaire sent",
  welcome: "Welcome pack sent",
  document: "Document requested",
};

/**
 * One client's checklist: the intake questionnaire and welcome pack, and
 * a request for each paper still missing. Every send is simulated and
 * written to the log below, with its receipt.
 */
export function OnboardingDetail(p: { clientId: string }) {
  const book = useBrokerBook();
  const { state, dispatch } = useDemo();
  const client = useMemo(() => book.clients.find((c) =>
    c.id === p.clientId), [book, p.clientId]);
  const back = { label: "New client onboarding",
    href: "#/broker-docs/onboarding" };
  if (client === undefined) {
    return <NotFound what="client" back={back.label} href={back.href} />;
  }
  const list = checklistOf(book, state.brokerFiled, state.brokerOnboard,
    client.id, book.today);
  const log = state.brokerOnboard.filter((e) => e.clientId === client.id);
  const need = requiredDocs(book, client.id);

  const send = (step: OnboardStep, docKind: ScanKind | null = null,
    vehicleId: string | null = null): void => {
    const receipt = demoSender.send({ step, channel: client.preferredChannel,
      seq: state.brokerNextOnboard });
    dispatch({ type: "broker-docs-onboard", entry: { clientId: client.id,
      step, docKind, vehicleId, channel: client.preferredChannel,
      ref: receipt.ref, role: state.role, on: book.today } });
  };

  return (
    <div className={s.page}>
      <button type="button" className={s.link}
        onClick={() => navigate("broker-docs", "onboarding")}>
        {back.label}</button>
      <SectionHeader level={2} title={client.name}
        sub={`${client.kind === "company" ? "Company" : "Individual"}, ` +
          `preferred channel ${client.preferredChannel}`} />
      <Card className={s.form}>
        <p className={s.lede}>{demoSender.statement} {WHY_MISSING}</p>
        <ul className={s.steps}>
          <li><span>{list.intakeSent ? "Done" : "To do"}</span>
            Intake questionnaire
            <button type="button" className={s.primary}
              onClick={() => send("intake")}>Send intake</button></li>
          <li><span>{list.welcomeSent ? "Done" : "To do"}</span>
            Welcome pack
            <button type="button" className={s.primary}
              onClick={() => send("welcome")}>Send welcome pack</button>
          </li>
        </ul>
        <h3 className={s.subhead}>Papers the cover needs</h3>
        <ul className={s.steps}>
          {need.map((r) => {
            const open = list.missing.some((m) => m.key === r.key);
            return (
              <li key={r.key}>
                <span>{open ? "Missing" : "On file"}</span>{r.label}
                {open && (
                  <button type="button" className={s.link}
                    onClick={() => send("document", r.kind, r.vehicleId)}>
                    Request</button>)}
              </li>);
          })}
        </ul>
        <p className={s.lede}>Still missing: {list.missing.length}.</p>
      </Card>
      <h3 className={s.subhead}>Log</h3>
      {log.length === 0 ? <p className={s.lede}>Nothing sent yet.</p> : (
        <ol className={s.log}>
          {log.map((e) => (
            <li key={e.id}>{e.on}, {STEP_WORD[e.step]}
              {e.docKind !== null ? `: ${e.docKind.replace(/_/g, " ")}`
                : ""}, {e.channel}, receipt {e.ref}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
