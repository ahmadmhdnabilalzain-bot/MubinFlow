import { portalHref } from "../broker-portal/routes";

/** The company contact's own pages (broker-client/access.ts). */
const MEMBERS = "#/client/members";
const FLEET = "#/client/fleet";
import { thisMonth, type CategoryRow } from "./company-scope";
import { say, money, type Ctx, type Line, type Reply } from "./types";
import { W } from "./words";

/**
 * A company contact's answers: the company's own cover as counts and
 * dates. Staff medical claims are a count only, and no member is named
 * (the scope has no field for it). Open pages are the client app's.
 */
const used = (c: Ctx): string => c.company === null ? "Your company"
  : `From your company's group medical policy${
    c.company.categories.length > 1 ? "ies" : ""} ${c.company.categories
    .map((x) => x.policyNo).join(", ")}`;

const none = (what: string): Reply => ({ intent: "company.none",
  lines: [say(`I cannot see a ${what} for your company.`)],
  used: "Your company", buttons: [] });

export function headcount(c: Ctx): Reply {
  const cats = c.company?.categories ?? [];
  if (cats.length === 0) return none("group medical policy");
  const e = cats.reduce((n, x) => n + x.employees, 0);
  const d = cats.reduce((n, x) => n + x.dependants, 0);
  return { intent: "headcount", used: used(c), lines: [
    say(`${e} employees and ${d} dependants are covered (${e + d} ` +
      "members in all)."),
    ...cats.map((x) => say(`Category ${x.category} (${x.tier} network): ${
      x.employees} employees, ${x.dependants} dependants.`)),
    say(W.terms)],
  buttons: [{ label: "Add a joiner", href: MEMBERS },
    { label: "Open group medical", href: MEMBERS }] };
}

const detail = (x: CategoryRow): Line[] => [
  say(`Category ${x.category}: ${x.planName}, ${x.tier} network.`),
  money("Annual limit per person", x.limitFils),
  say(`Co-pay on outpatient visits: ${x.coPayPct}%. Maternity: ${
    x.maternity ? "a limit is listed" : "not covered"}.`),
  money("Dental limit", x.dentalFils),
  money("Optical limit", x.opticalFils)];

export function category(c: Ctx, letter: string | undefined): Reply {
  const cats = c.company?.categories ?? [];
  if (cats.length === 0) return none("group medical policy");
  const want = (letter ?? "").toUpperCase();
  const hit = cats.find((x) => x.category === want);
  if (hit === undefined) {
    return { intent: "category", used: used(c), lines: [say(
      want === "" ? "Your company's categories:" : `Your company has no ` +
        `Category ${want}. Its categories:`),
    ...cats.flatMap(detail), say(W.terms)],
    buttons: [{ label: "Open group medical", href: MEMBERS }] };
  }
  return { intent: "category", used: used(c),
    lines: [...detail(hit), say(W.terms)],
    buttons: [{ label: "Open group medical", href: MEMBERS }] };
}

export const joiner = (leaver: boolean): Reply => ({
  intent: leaver ? "leaver" : "joiner", used: "Your company",
  lines: [say(leaver ? "To remove a leaver, send a request with the " +
    "leaving date. Your handler confirms it with the insurer, and a " +
    "credit may follow." : "To add a joiner, send a request with the " +
    "employee's details. Your handler confirms it with the insurer, and " +
    "a charge may follow."), say(W.terms)],
  buttons: [{ label: leaver ? "Request a removal" : "Request an addition",
    href: MEMBERS }] });

export function invoices(c: Ctx): Reply {
  const list = c.company?.invoices ?? [];
  if (list.length === 0) {
    return { intent: "invoices", used: "Your invoices",
      lines: [say("No invoices are due right now.")],
      buttons: [{ label: "Open payments",
        href: portalHref("payments") }] };
  }
  return { intent: "invoices", used: "Your invoices",
    lines: list.map((i) => money(`${i.invoiceNo}, due ${i.dueOn}${
      i.late ? " (late)" : ""}`, i.totalFils)),
    buttons: [{ label: "Open payments", href: portalHref("payments") }] };
}

export function expiring(c: Ctx): Reply {
  const vs = c.company?.vehicles ?? [];
  const today = c.company?.today ?? c.today;
  const reg = vs.filter((v) => thisMonth(today, v.registrationExpiry));
  const pol = vs.filter((v) => thisMonth(today, v.policyEnd));
  const lines: Line[] = [
    ...reg.map((v) => say(`${v.plate} (${v.label}): registration ends ${
      v.registrationExpiry}.`)),
    ...pol.map((v) => say(`${v.plate} (${v.label}): policy ${
      v.policyNo ?? ""} ends ${v.policyEnd}.`))];
  if (lines.length === 0) lines.push(say("No vehicle registration or " +
    "policy ends this month."));
  return { intent: "vehicles-expiring", lines, used: "Your fleet",
    buttons: [{ label: "Open fleet", href: FLEET }] };
}

export const medicalClaims = (c: Ctx): Reply => ({
  intent: "medical-claims", used: "Your company's claims",
  lines: [say(`${c.company?.openMedicalClaims ?? 0} staff medical claims ` +
    `are open. ${W.noDetail}`)],
  buttons: [{ label: "Open claims", href: portalHref("claims") }] });
