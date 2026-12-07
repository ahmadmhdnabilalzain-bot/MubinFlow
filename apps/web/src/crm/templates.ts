import {
  CRM_BROKER_TEMPLATES, CRM_TEMPLATES, type CrmTemplate,
} from "../api/contract";
import type { CrmState } from "./model";

/** The shipped templates and the ones a client added as pure data. A
 * broker company lists its own pipeline template only (motor, medical,
 * group medical and fleet cover), never the bank's or the insurer's; the
 * bank's Setup page lists exactly the four it always did. */
export const allTemplates = (s: CrmState): CrmTemplate[] =>
  s.sector === "broker"
    ? [...CRM_BROKER_TEMPLATES, ...s.customTemplates]
    : [...CRM_TEMPLATES, ...s.customTemplates];

export const templateById = (s: CrmState, id: string):
  CrmTemplate | undefined => allTemplates(s).find((t) => t.id === id);

/**
 * The template in force: the chosen one (generic when its id is not
 * known), with the client's edits on top. Edits replace whole lists
 * (stages, fields) or whole rules (renewal, nudge, quote); the rest of
 * the template stays as shipped.
 */
export function resolveTemplate(s: CrmState): CrmTemplate {
  const base = templateById(s, s.settings.templateId) ??
    templateById(s, "generic") ?? CRM_TEMPLATES[0]!;
  const e = s.settings.edits;
  if (e === null) return base;
  return { ...base,
    ...(e.stages === undefined ? {} : { stages: e.stages }),
    ...(e.fields === undefined ? {} : { fields: e.fields }),
    ...(e.renewal === undefined ? {} : { renewal: e.renewal }),
    ...(e.nudge === undefined ? {} : { nudge: e.nudge }),
    ...(e.quote === undefined ? {} : { quote: e.quote }) };
}
