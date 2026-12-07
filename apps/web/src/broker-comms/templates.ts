import type { Channel } from "@payroll/demo-data/broker/types";

/**
 * Message templates (W5). A template is plain text with named
 * placeholders in braces. `renderTemplate` fills them from one set of
 * values and names any it could not fill, so a message is never sent
 * with a gap in it. Wording makes no promise of a date, price or
 * outcome and names no authority.
 */
export const TEMPLATE_IDS = ["renewal-reminder", "documents-needed",
  "claim-update"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export interface MessageTemplate {
  id: TemplateId;
  name: string;
  use: string;
  text: string;
  /** Channels the template suits, first is the default. */
  channels: readonly Channel[];
}

export const TEMPLATES: readonly MessageTemplate[] = [
  { id: "renewal-reminder", name: "Renewal reminder",
    use: "Sent 45, 30 or 15 days before a policy ends.",
    text: "Dear {client}, your {line} policy {policyNo} ends on " +
      "{endDate}, in {daysLeft} days. Shall we review your options " +
      "before then? {handler}.",
    channels: ["whatsapp", "sms", "email"] },
  { id: "documents-needed", name: "Documents needed",
    use: "Asks for the papers still missing from a file.",
    text: "Dear {client}, to finish your {line} cover we still need " +
      "{documents}. You can send them here or by email. {handler}.",
    channels: ["whatsapp", "email"] },
  { id: "claim-update", name: "Claim update",
    use: "Tells a client where their claim stands.",
    text: "Dear {client}, there is an update on your claim {claimNo}: " +
      "{status}. {handler} will call you to talk it through.",
    channels: ["call", "whatsapp", "email"] },
];

export const templateById = (id: TemplateId): MessageTemplate =>
  TEMPLATES.find((t) => t.id === id)!;

/** The placeholder names in a text, in order, without repeats. */
export function placeholders(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\{([a-zA-Z]+)\}/g)) {
    if (!out.includes(m[1]!)) out.push(m[1]!);
  }
  return out;
}

export type Rendered =
  | { ok: true; text: string }
  | { ok: false; missing: string[] };

/** Fill every placeholder; a missing value is named, never left blank. */
export function renderTemplate(text: string,
  vars: Readonly<Record<string, string | undefined>>): Rendered {
  const missing = placeholders(text).filter((k) =>
    (vars[k] ?? "").trim() === "");
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, text: text.replace(/\{([a-zA-Z]+)\}/g,
    (_, k: string) => vars[k]!) };
}
