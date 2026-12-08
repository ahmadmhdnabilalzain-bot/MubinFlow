import { portalHref } from "../broker-portal/routes";

/** The company contact's own pages (broker-client/access.ts). */
const MEMBERS = "#/client/members";
const FLEET = "#/client/fleet";
import { thisMonth, type CategoryRow, type CompanyPolicy }
  from "./company-scope";
import { day, dayAndDays } from "./dates";
import { linesIn } from "./kinds";
import { networkAnswer, type NetworkAsk, type Ground } from "./network";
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

const cap = (t: string): string => `${t[0]!.toUpperCase()}${t.slice(1)}`;
/** The plan and network as the Group medical page names them. */
const planOf = (x: CategoryRow): string =>
  `${x.planName} (${cap(x.tier)} network)`;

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
    ...cats.map((x) => say(`${planOf(x)}: ${x.employees} employees, ${
      x.dependants} dependants.`)),
    say(W.terms)],
  buttons: [{ label: "Add a joiner", href: MEMBERS },
    { label: "Open group medical", href: MEMBERS }] };
}

const detail = (x: CategoryRow): Line[] => [
  say(`${x.planName}, ${cap(x.tier)} network.`),
  money("Annual limit per person", x.limitFils),
  say(`Co-pay on outpatient visits: ${x.coPayPct}%. Maternity: ${
    x.maternity ? "a limit is listed" : "not covered"}.`),
  money("Dental limit", x.dentalFils),
  money("Optical limit", x.opticalFils)];

export function category(c: Ctx, pick: { letter?: string | undefined;
  plan?: string | undefined }): Reply {
  const cats = c.company?.categories ?? [];
  if (cats.length === 0) return none("group medical policy");
  const letter = (pick.letter ?? "").toUpperCase();
  const hit = pick.plan !== undefined
    ? cats.find((x) => x.planName === pick.plan)
    : cats.find((x) => x.category === letter);
  if (hit === undefined) {
    return { intent: "category", used: used(c), lines: [say(
      pick.letter === undefined ? "Your company's plans:"
        : "Your company has no plan by that name. Its plans:"),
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
    lines: list.map((i) => money(`Your invoice${i.what === "" ? ""
      : ` for the ${i.what}`}, due ${day(i.dueOn)}${
      i.late ? " (late)" : ""}`, i.totalFils)),
    buttons: [{ label: "Open payments", href: portalHref("payments") }] };
}

/** Registrations ending this month (or already ended), plain dates. */
function registrations(c: Ctx): Line[] {
  const vs = c.company?.vehicles ?? [];
  const today = c.company?.today ?? c.today;
  return vs.filter((v) => thisMonth(today, v.registrationExpiry))
    .map((v) => say(`${v.plate} (${v.label}): registration ${
      v.registrationExpiry < today ? "ended" : "ends"} on ${
      day(v.registrationExpiry)}.`));
}

export function expiring(c: Ctx): Reply {
  const vs = c.company?.vehicles ?? [];
  const today = c.company?.today ?? c.today;
  const pol = vs.filter((v) => thisMonth(today, v.policyEnd));
  const lines: Line[] = [...registrations(c),
    ...pol.map((v) => say(`${v.plate} (${v.label}): policy ends on ${
      day(v.policyEnd!)}.`))];
  if (lines.length === 0) lines.push(say("No vehicle registration or " +
    "policy ends this month."));
  return { intent: "vehicles-expiring", lines, used: "Your fleet",
    buttons: [{ label: "Open fleet", href: FLEET }] };
}

const PLACE = (p: CompanyPolicy): string => p.line === "motor"
  ? "Your fleet policy" : `Your group medical policy, ${p.planName}`;

/** When the company's policies end: the kind named, else each one. The
 * fleet policy's end first, then its registrations as a second line. */
export function renewal(c: Ctx, q: string, how: boolean): Reply {
  const all = c.company?.policies ?? [];
  const named = linesIn(q);
  const ps = named.length === 0 ? all
    : all.filter((p) => named.includes(p.line));
  if (ps.length === 0) return none("policy");
  const lines: Line[] = ps.map((p) => say(`${PLACE(p)} ends on ${
    dayAndDays(p.end, p.daysToEnd)}.`));
  if (ps.some((p) => p.line === "motor")) {
    const regs = registrations(c);
    if (regs.length > 0) {
      lines.push(say("Vehicle registrations to renew:"), ...regs);
    }
  }
  if (how) lines.unshift(say("Your account handler will contact you " +
    "before the end date. Have the vehicle list and the member list " +
    "ready, with any changes."));
  return { intent: how ? "renew-how" : "renewal", lines, used: "Your " +
    "policies", buttons: [{ label: "Open group medical", href: MEMBERS },
    { label: "Open fleet", href: FLEET }] };
}

/** The company's network: the same places the Group medical page lists. */
export function network(c: Ctx, a: NetworkAsk): Reply {
  const cat = c.company?.categories[0];
  if (c.company === null || cat === undefined) {
    return none("group medical policy");
  }
  return networkAnswer(c.book, groundOf(c, cat), a);
}

export function groundOf(c: Ctx, cat: CategoryRow): Ground {
  return { tier: cat.tier, emirate: c.company?.emirate ?? "Dubai",
    used: `From your company's group medical policy ${cat.policyNo}, ${
      planOf(cat)}`, askCare: false, href: MEMBERS };
}

export const addVehicle = (): Reply => ({ intent: "add-vehicle",
  used: "Your fleet", lines: [say("To add a vehicle, send a request " +
    "from the Fleet page with the plate and the registration card. " +
    "Your handler asks the insurer for the change; a charge may " +
    "follow."), say(W.terms)],
  buttons: [{ label: "Open fleet", href: FLEET }] });

export const medicalClaims = (c: Ctx): Reply => ({
  intent: "medical-claims", used: "Your company's claims",
  lines: [say(`${c.company?.openMedicalClaims ?? 0} staff medical claims ` +
    `are open. ${W.noDetail}`)],
  buttons: [{ label: "Open claims", href: portalHref("claims") }] });
