import { fils } from "@payroll/engine";
import { benefitRows } from "../broker-portal/cover";
import { isLive, openInvoices, renewalsDue }
  from "../broker-portal/scope";
import type { PortalPolicy } from "../broker-portal/scope";
import { portalHref } from "../broker-portal/routes";
import { quoteHref } from "../broker-funnel/link";
import { day, dayAndDays } from "./dates";
import { bareName, cap, linesIn, nameIn } from "./kinds";
import { say, money, type Ctx, type Line, type Reply } from "./types";
import { A, RELATION } from "./words-me";
import { W } from "./words";

/**
 * A customer's cover answers, built from their own household's policies.
 * The policy is picked by the kind the question names; with none named
 * every live policy answers, each with its name in its first line.
 */
const live = (c: Ctx): PortalPolicy[] =>
  c.scope?.policies.filter(isLive) ?? [];

const openCover = { label: W.openCover, href: portalHref("cover") };
const handler = { label: W.messageHandler, href: portalHref("messages") };

/** No policy of the kind the question names (or none at all). */
export function none(intent: string,
  line: "motor" | "medical" | "home" | "any")
  : Reply {
  if (line === "medical") {
    return { intent, lines: [say(W.noMedicalPolicy)], used: "Your policies",
      buttons: [{ label: W.healthQuote, href: quoteHref("health") },
        openCover] };
  }
  if (line === "home") {
    return { intent, lines: [say("I cannot see a current home policy " +
      "on your account.")], used: "Your policies",
    buttons: [{ label: "Get a home quote", href: quoteHref("home") },
      openCover] };
  }
  const what = line === "motor" ? "motor " : "";
  return { intent, lines: [say(`I cannot see a current ${what}policy on ` +
    "your account.")], used: "Your policies", buttons: [openCover] };
}

/** The policies a question is about: the kind it names, else all. */
export function chosen(c: Ctx, q: string): PortalPolicy[] {
  const named = linesIn(q);
  const all = live(c);
  return named.length === 0 ? all
    : all.filter((p) => named.includes(p.line));
}

const usedOf = (ps: readonly PortalPolicy[]): string => ps.length === 1
  ? `From your policy ${ps[0]!.policyNo}`
  : `From your policies ${ps.slice(0, -1).map((p) => p.policyNo)
    .join(", ")} and ${ps[ps.length - 1]!.policyNo}`;

const missing = (intent: string, q: string): Reply => {
  const named = linesIn(q);
  return none(intent, named.length === 1 ? named[0]! : "any");
};

export function cover(c: Ctx, q: string): Reply {
  const ps = chosen(c, q);
  if (ps.length === 0) return missing("car-cover", q);
  const lines: Line[] = [];
  for (const p of ps) {
    lines.push(say(A.title(cap(nameIn(ps, p)), p.insurerName)));
    for (const r of benefitRows(c.book, p)) {
      lines.push(r.money !== undefined ? money(r.label, r.money)
        : say(`${r.label}: ${r.text ?? ""}`));
    }
  }
  lines.push(say(W.terms));
  return { intent: "car-cover", lines, used: usedOf(ps),
    buttons: [{ label: W.openCover, href: portalHref("cover",
      ps.length === 1 ? ps[0]!.id : undefined) },
    ...(ps.some((p) => p.line === "motor")
      ? [{ label: "Start a claim", href: portalHref("claims") }] : [])] };
}

/** Excess on a car, deductible and co-pay on a medical policy. */
export function excess(c: Ctx, q: string): Reply {
  const ps = chosen(c, q);
  if (ps.length === 0) return missing("excess", q);
  const lines: Line[] = [];
  for (const p of ps) {
    lines.push(say(`${cap(nameIn(ps, p))}:`));
    if (p.line === "motor") {
      const t = c.book.motorTerms.find((x) => x.policyId === p.id);
      if (t === undefined) continue;
      lines.push(money(A.excess, t.excessFils), say(
        t.excessAppliesWhen === "always" ? A.always : A.atFault));
      continue;
    }
    const rows = benefitRows(c.book, p);
    if (p.line === "home") {
      for (const r of rows.filter((x) => x.label === "Excess")) {
        lines.push(say(`${r.text ?? ""}.`));
      }
      lines.push(say("The excess comes off each claim before the " +
        "insurer pays."));
      continue;
    }
    const ded = rows.find((r) => r.label === "Deductible");
    const pay = rows.find((r) => r.label.startsWith("Co-pay"));
    if (ded?.money !== undefined) lines.push(money(A.deductible,
      ded.money));
    if (pay?.text !== undefined) lines.push(say(A.coPay(pay.text)));
  }
  lines.push(say(W.terms));
  return { intent: "excess", lines, used: usedOf(ps),
    buttons: [openCover] };
}

/** Who is covered: the members on the client's medical policy. */
export function members(c: Ctx, q: string): Reply {
  const ps = live(c).filter((p) => p.line === "medical");
  if (ps.length === 0) return none("members", "medical");
  const w = q.toLowerCase();
  const spouse = /\b(wife|husband|spouse|partner)\b/.test(w);
  const child = /\b(child|children|son|daughter|kids?)\b/.test(w);
  const lines: Line[] = [];
  for (const p of ps) {
    const name = nameIn(ps, p);
    const rel = spouse ? "spouse" : child ? "child" : undefined;
    const hit = p.people.filter((x) => rel === undefined ||
      x.relation.toLowerCase() === rel);
    if (rel !== undefined && hit.length === 0) {
      lines.push(say(rel === "spouse" ? A.noSpouse(name)
        : A.noChild(name)));
    } else if (rel !== undefined) {
      for (const x of hit) lines.push(say(A.listed(x.name,
        RELATION[rel] ?? rel, name)));
    } else {
      lines.push(say(A.members(name)), ...p.people.map((x) => say(
        `${x.name}, ${RELATION[x.relation] ?? x.relation}.`)));
    }
  }
  lines.push(say(W.terms));
  return { intent: "members", lines, used: usedOf(ps),
    buttons: [handler, openCover] };
}

export const addCar = (): Reply => ({ intent: "add-car", used:
  "Your motor policy", lines: [say(A.addCar), say(W.terms)],
buttons: [handler, openCover] });

const endLine = (all: readonly PortalPolicy[]) =>
  (p: PortalPolicy): Line => say(A.ends(cap(nameIn(all, p)),
    dayAndDays(p.end, p.daysToEnd)));

export function renewal(c: Ctx, q: string, how = false): Reply {
  const ps = chosen(c, q);
  if (ps.length === 0) return missing("renewal", q);
  const soon = c.scope === null ? [] : renewalsDue(c.scope);
  const list = linesIn(q).length > 0 ? ps : soon.length > 0 ? soon : ps;
  const lines: Line[] = [...(how ? [say(A.renewHow)] : []),
    ...list.map(endLine(ps))];
  return { intent: how ? "renew-how" : "renewal", lines,
    used: "Your policies", buttons: [openCover, handler] };
}

export function owe(c: Ctx): Reply {
  const open = c.scope === null ? [] : openInvoices(c.scope);
  if (open.length === 0) {
    return { intent: "owe", used: "Your invoices",
      lines: [say(A.nothing)],
      buttons: [{ label: "Open payments", href: portalHref("payments") }] };
  }
  const lines: Line[] = open.map((i) => {
    const p = c.scope?.policies.find((x) => x.id === i.policyId);
    const what = i.kind === "premium" ? "Your premium" : "Your invoice";
    return money(`${what}${p === undefined ? "" : ` for the ${
      bareName(p)}`}, due ${day(i.dueOn)}${i.pastDue ? " (late)" : ""}`,
    i.dueFils);
  });
  return { intent: "owe", lines, used: "Your invoices",
    buttons: [{ label: "Pay now", href: portalHref("payments") }] };
}

/** "Is my laptop covered outside home?": personal belongings cover on
 * the home policy, from the policy's own covers and terms. */
export function belongings(c: Ctx): Reply {
  const pol = live(c).find((p) => p.line === "home");
  if (pol === undefined) return none("belongings", "home");
  const h = pol.home;
  const cv = h?.covers.find((x) => x.id === "belongings");
  const used = `From your policy ${pol.policyNo}`;
  if (h === undefined || cv === undefined) {
    return { intent: "belongings", used, lines: [
      say("Your home policy covers what is inside the home. Personal " +
        "belongings away from home, such as a laptop you take out, are " +
        "not on your policy."),
      say("Your handler can add them: ask for belongings cover."),
      say(W.terms)], buttons: [handler, openCover] };
  }
  const away = h.terms.find((t) => t.startsWith("Belongings away"));
  const item = h.terms.find((t) => t.startsWith("One item"));
  return { intent: "belongings", used, lines: [
    say("Yes, a laptop is a personal belonging. Your home policy " +
      "covers personal belongings away from home up to:"),
    money("Personal belongings", fils(BigInt(cv.sumFils))),
    say(away ?? ""), say(`${item ?? ""}.`),
    say(`Excess: ${h.excess[0] ?? ""}.`), say(W.terms)],
  buttons: [openCover, { label: "Start a claim",
    href: portalHref("claims") }] };
}
