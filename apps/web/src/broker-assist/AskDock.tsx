import { useEffect, useMemo, useRef, useState } from "react";
import { useAssistantAsked } from "../broker-portal/askOpen";
import { setNetworkPreset } from "../broker-portal/preset";
import { holdDraft } from "../broker-comms/draft";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { useMaskText } from "../ui/mask";
import { ctxOf } from "./ctx";
import { reply } from "./engine";
import { brokerBookOnce } from "./book";
import type { Button, Pending, Reply } from "./types";
import { suggestionsOf } from "./suggest";
import { W } from "./words";
import s from "./ask.module.css";

/**
 * The floating "Ask" button and its panel: a side panel on a laptop,
 * a full-screen sheet on a phone. One component for the three sides
 * (customer, company contact, broker seat); what it can answer is
 * decided by the viewer in `ctxOf`, never by the screen. The chat is
 * kept in this component only: a reload starts a new one.
 */
interface Turn { id: number; q: string; r: Reply }

function Lines(p: { r: Reply }) {
  const mask = useMaskText();
  return (<>
    {p.r.lines.map((l, i) => l.t === "text"
      ? <p key={i}>{mask(l.text)}</p>
      : <p key={i}>{l.label}: <Money value={l.fils} size="sm" /></p>)}
  </>);
}

export function AskDock() {
  const { state } = useDemo();
  const book = brokerBookOnce();
  const ctx = useMemo(() => ctxOf(state, book), [state, book]);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const pending = useRef<Pending | undefined>(undefined);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLLIElement>(null);
  const who = ctx?.viewer.kind ?? "individual";

  const asked = useAssistantAsked();
  useEffect(() => {
    if (asked > 0) setOpen(true);
  }, [asked]);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [turns]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  if (ctx === null) return null;
  const ask = (q: string): void => {
    if (q.trim() === "") return;
    const r = reply(q, ctx, pending.current);
    pending.current = r.pending;
    setTurns((t) => [...t, { id: t.length + 1, q, r }]);
    setText("");
  };
  const go = (b: Extract<Button, { href: string }>): void => {
    if (b.fill?.kind === "network") {
      setNetworkPreset({ emirate: b.fill.emirate,
        specialty: b.fill.specialty });
    } else if (b.fill?.kind === "draft") {
      holdDraft(b.fill.clientId, b.fill.text);
    }
    setOpen(false);
  };
  if (!open) {
    return <button type="button" className={s.fab} data-testid="ask-open"
      onClick={() => setOpen(true)}>{W.ask}</button>;
  }
  return (
    <aside className={s.panel} role="dialog" aria-label={W.title}
      data-testid="ask-panel" data-viewer={who}>
      <div className={s.head}>
        <div>
          <h2 className={s.title}>{W.title}</h2>
          <p className={s.demo} data-testid="ask-demo">{W.demo}</p>
        </div>
        <button type="button" className={s.close} onClick={() =>
          setOpen(false)}>{W.close}</button>
      </div>
      <ol className={s.log} aria-live="polite" data-testid="ask-log">
        {turns.length === 0 && (<li className={s.app}>
          <p>{W.empty}</p>
          <ul className={s.steps}>
            {suggestionsOf(ctx).map((q) => (<li key={q}>
              <button type="button" className={s.step}
                onClick={() => ask(q)}>{q}</button></li>))}
          </ul></li>)}
        {turns.map((t) => (<li key={t.id} className={s.turn}>
          <p className={s.me}>{t.q}</p>
          <div className={s.app} data-intent={t.r.intent}>
            <Lines r={t.r} />
            <p className={s.used}>{t.r.used}</p>
            {t.r.buttons.length > 0 && (<ul className={s.steps}>
              {t.r.buttons.map((b) => (<li key={b.label}>
                {"href" in b
                  ? <a className={s.step} href={b.href}
                    onClick={() => go(b)}>{b.label}</a>
                  : <button type="button" className={s.step}
                    onClick={() => ask(b.ask)}>{b.label}</button>}
              </li>))}
            </ul>)}
          </div></li>))}
        <li ref={end} aria-hidden="true" />
      </ol>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        ask(text);
      }}>
        <input ref={input} className={s.input} type="text" value={text}
          autoComplete="off" enterKeyHint="send"
          aria-label={W.placeholder} placeholder={W.placeholder}
          onChange={(e) => setText(e.target.value)} />
        <button type="submit" className={s.send}
          disabled={text.trim() === ""}>{W.send}</button>
      </form>
    </aside>
  );
}

export default AskDock;
