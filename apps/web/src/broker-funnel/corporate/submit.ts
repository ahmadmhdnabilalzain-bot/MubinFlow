import { fils, mulDiv } from "@payroll/engine";
import type { QuoteLink } from "../link";
import type { QuoteRequestIn } from "../../broker-company/state";
import {
  fleetValue, type CensusSummary, type VehicleRow,
} from "./parse";

/**
 * Turning a company's request into the one action the store takes
 * (broker-company/state.ts `bkco-quote-request`): a CRM opportunity
 * with the line, the company and an attachment summary, and the task
 * "Prepare the quotation". The estimate only places the opportunity in
 * the pipeline; it is not a price and the page never shows it.
 */
export interface CompanyForm {
  company: string;
  contact: string;
  email: string;
  phone: string;
  emirate: string;
  licenceFile: string;
  currentInsurer: string;
  renewalOn: string;
}

/** The owner of a new corporate opportunity and its task: the
 * producer seat's person (crm/broker-seed.ts SLOT_EMP). */
export const DESK_OWNER = "emp-017";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is missing from the company part of a form, or null. */
export function formProblem(f: CompanyForm): string | null {
  if (f.company.trim() === "") return "the company name";
  if (f.licenceFile === "") return "the trade licence";
  if (f.contact.trim() === "") return "the contact name";
  if (!EMAIL.test(f.email.trim())) return "a valid email";
  if (f.phone.trim() === "") return "the phone";
  return null;
}

/** A yearly premium estimate of 3% of the fleet's value, for the
 * pipeline only (whole fils, half up). */
export const fleetEstimate = (rows: readonly VehicleRow[]): number =>
  Number(mulDiv(fleetValue(rows), 3n, 100n, "HALF_UP"));

/** A yearly estimate of AED 5,200 a member, for the pipeline only. */
export const medicalEstimate = (members: number): number =>
  Number(fils(BigInt(members) * 520_000n));

const common = (f: CompanyForm, today: string) => ({
  company: f.company.trim(), contact: f.contact.trim(),
  email: f.email.trim(), phone: f.phone.trim(), emirate: f.emirate,
  currentInsurer: f.currentInsurer, renewalOn: f.renewalOn, on: today,
  owner: DESK_OWNER });

/** Where the visitor came from: a personal link names its lead and
 * campaign; the open link of a line names neither. */
const linkNote = (link: QuoteLink | null | undefined): string =>
  link === null || link === undefined ? ""
    : ` Opened from the personal link of lead ${link.leadId}${
      link.campaignId === null ? "" : `, campaign ${link.campaignId}`}.`;

const kv = (o: Record<string, number>): string =>
  Object.entries(o).map(([k, n]) => `${k} ${String(n)}`).join(", ");

export function fleetRequestIn(f: CompanyForm, rows: readonly VehicleRow[],
  fileName: string, today: string, link?: QuoteLink | null)
  : QuoteRequestIn {
  return { ...common(f, today), line: "fleet",
    offerType: "motor-comprehensive", valueFils: fleetEstimate(rows),
    summary: `Trade licence ${f.licenceFile} (SAMPLE). Vehicle list ` +
      `${fileName}: ${String(rows.length)} vehicles, insured value ` +
      `${String(fleetValue(rows) / 100n)} AED. Current insurer ` +
      `${f.currentInsurer}.${linkNote(link)}` };
}

export function groupMedicalRequestIn(f: CompanyForm,
  s: CensusSummary, tier: string, fileName: string, today: string,
  link?: QuoteLink | null): QuoteRequestIn {
  return { ...common(f, today), line: "group-medical",
    offerType: "medical-group", valueFils: medicalEstimate(s.members),
    summary: `Trade licence ${f.licenceFile} (SAMPLE). Census ` +
      `${fileName}: ${String(s.members)} members (${String(s.employees)
      } employees, ${String(s.dependants)} dependants). Age bands: ` +
      `${kv(s.byAgeBand)}. Gender: female ${String(s.byGender.female)}, ` +
      `male ${String(s.byGender.male)}. Categories: ${kv(s.byCategory)}. ` +
      `Wanted network: ${tier}. Current insurer ${f.currentInsurer}.${
      linkNote(link)}` };
}
