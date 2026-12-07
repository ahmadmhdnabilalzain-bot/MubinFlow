import {
  BROKER_TEMPLATE_ID, CRM_BROKER_TEMPLATES, CRM_TEMPLATES,
  type CrmTemplate,
} from "../api/contract";
import type { CrmState } from "./model";
import { crmIsBroker } from "./sector";

/** The template a company starts on when its settings still hold the
 * state's initial id (CRM_INITIAL, the bank's). */
const BANK_DEFAULT = "bank-products";

/** The shipped templates and the ones a client added as pure data. The
 * broker's own template is listed for a broker company only, so the
 * bank's Setup page lists exactly the four it always did. */
export const allTemplates = (s: CrmState): CrmTemplate[] =>
  [...CRM_TEMPLATES, ...(crmIsBroker() ? CRM_BROKER_TEMPLATES : []),
    ...s.customTemplates];

export const templateById = (s: CrmState, id: string):
  CrmTemplate | undefined => allTemplates(s).find((t) => t.id === id);

/** The chosen template id; a broker whose settings were never changed
 * (still the bank's initial id) is on the broker template. */
export const templateIdOf = (s: CrmState): string =>
  crmIsBroker() && s.settings.templateId === BANK_DEFAULT
    ? BROKER_TEMPLATE_ID : s.settings.templateId;

/**
 * The template in force: the chosen one (generic when its id is not
 * known), with the client's edits on top. Edits replace whole lists
 * (stages, fields) or whole rules (renewal, nudge, quote); the rest of
 * the template stays as shipped.
 */
export function resolveTemplate(s: CrmState): CrmTemplate {
  const base = templateById(s, templateIdOf(s)) ??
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
