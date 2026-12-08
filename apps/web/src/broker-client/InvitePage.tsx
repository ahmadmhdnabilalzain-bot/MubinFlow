import { useEffect, useState, type FormEvent } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useSignInGate } from "../shell/sign-in-gate";
import b from "../ui/button.module.css";
import { CLIENT_INVITE_SECTION, CLIENT_SECTION } from "./access";
import { DEMO_CODE, passwordProblem } from "./invite";
import { inviteFor, stateToday } from "./state";
import { brokerBook } from "./viewer";
import { useLiveBook } from "./useClientView";
import { useSay } from "./words";
import s from "./client.module.css";

/**
 * The client opens the invite (a simulated link, outside the shell)
 * and sets up sign-in: choose a password, then the second step, then
 * sign in. Nothing is saved but the fact that each step was taken; the
 * password is checked for length and dropped.
 */
export function InvitePage(p: { rest: string[] }) {
  const say = useSay();
  const { state, dispatch } = useDemo();
  const gate = useSignInGate();
  const live = useLiveBook();
  const token = p.rest[0] ?? "";
  const invite = inviteFor(state, token, state.clientId);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [code, setCode] = useState("");
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (invite !== null) dispatch({ type: "broker-invite-open", token });
  }, [invite === null, token]); // eslint-disable-line
  // The address shows the page, not the invite's own id: the id is
  // kept in the open page, so the visitor never reads or copies it.
  useEffect(() => {
    if (invite !== null && location.hash.includes(token)) {
      history.replaceState(null, "", `#/${CLIENT_INVITE_SECTION}`);
    }
  }, [invite === null, token]); // eslint-disable-line
  if (invite === null || stateToday(invite, brokerBook().today) ===
    "expired") {
    return (
      <main className={s["main"]}>
        <h1 className={s["title"]}>{say("invite.unknown")}</h1>
        <p className={s["lede"]}>{say("invite.unknownText")}</p>
      </main>);
  }
  const me = live.clients.find((c) => c.id === invite.clientId);
  const problem = tried ? passwordProblem(pw, again) : null;
  const next = (e: FormEvent): void => {
    e.preventDefault();
    setTried(true);
    if (passwordProblem(pw, again) === null) {
      setPw("");
      setAgain("");
      setTried(false);
      setStep(2);
    }
  };
  const finish = (e: FormEvent): void => {
    e.preventDefault();
    setTried(true);
    if (code.trim() !== DEMO_CODE) return;
    dispatch({ type: "broker-invite-ready", token });
    setStep(3);
  };
  const signIn = (): void => {
    const out = gate.enter("face", { role: "employee", meId: null,
      clientId: invite.clientId });
    if (out.kind === "signed-in") navigate(CLIENT_SECTION);
  };
  return (
    <main className={s["main"]}>
      <h1 className={s["title"]}>{say("invite.title")}</h1>
      <p className={s["lede"]}>
        {say("invite.hello", { name: me?.name ?? "" })}</p>
      {step === 1 && (
        <form className={s["form"]} onSubmit={next} noValidate>
          <h2>{say("invite.step1")}</h2>
          <label className={s["field"]}>{say("invite.password")}
            <input type="password" value={pw} autoComplete="new-password"
              onChange={(e) => setPw(e.target.value)} /></label>
          <label className={s["field"]}>{say("invite.again")}
            <input type="password" value={again}
              autoComplete="new-password"
              onChange={(e) => setAgain(e.target.value)} /></label>
          {problem !== null && (
            <p role="alert" className={s["error"]}>
              {say(problem === "short" ? "invite.short"
                : "invite.different")}</p>)}
          <p className={s["demo"]}>{say("invite.nothingSaved")}</p>
          <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
            {say("invite.next")}</button>
        </form>)}
      {step === 2 && (
        <form className={s["form"]} onSubmit={finish} noValidate>
          <h2>{say("invite.step2")}</h2>
          <p>{say("invite.codeHelp", { code: DEMO_CODE })}</p>
          <label className={s["field"]}>{say("invite.code")}
            <input inputMode="numeric" value={code}
              autoComplete="one-time-code"
              onChange={(e) => setCode(e.target.value)} /></label>
          {tried && code.trim() !== DEMO_CODE && (
            <p role="alert" className={s["error"]}>
              {say("invite.wrongCode")}</p>)}
          <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
            {say("invite.finish")}</button>
        </form>)}
      {step === 3 && (<>
        <p role="status">{say("invite.done")}</p>
        <button type="button" className={`${b["btn"]} ${b["primary"]}`}
          onClick={signIn}>{say("invite.signIn")}</button>
      </>)}
      <p className={s["demo"]}>{say("invite.demo")}</p>
    </main>);
}
