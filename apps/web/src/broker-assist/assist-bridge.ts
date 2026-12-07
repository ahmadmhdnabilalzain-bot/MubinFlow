import type { AiLine, ProviderAnswer } from "@payroll/ai";
import type { DemoState } from "../demo/state";
import { tenantConfig } from "../tenant/tenant";
import { brokerBookOnce } from "./book";
import { ctxOf } from "./ctx";
import { reply } from "./engine";

/**
 * The broker's questions inside the existing staff Assistant page
 * (assist/ai/demo-model.ts calls this first, so the page has one
 * assistant, not two). Only for a broker staff seat and only when the
 * question is one the broker engine knows: anything else returns null
 * and the page's own documented rules answer as before. The bank never
 * gets here (the sector check).
 */
export function brokerAnswer(prompt: string, state: DemoState)
  : ProviderAnswer | null {
  if (tenantConfig().sector.profile !== "broker") return null;
  const c = ctxOf(state, brokerBookOnce());
  if (c === null || c.viewer.kind !== "staff") return null;
  const r = reply(prompt, c);
  if (r.intent === "unknown") return null;
  const lines: AiLine[] = r.lines.map((l) => l.t === "text"
    ? { kind: "text", text: l.text }
    : { kind: "money", label: l.label, fils: BigInt(l.fils) });
  return { path: { kind: "rules", ruleId: `broker.${r.intent}`, score: 1,
    scope: "company" }, lines,
  records: r.buttons.flatMap((b) => "href" in b ? [{ label: b.label,
    href: b.href }] : []),
  steps: [r.used], nearest: [] };
}
