import {
  CARE_CHOICES, daysIn, emirateIn, nameIn, norm, pick, placeIn,
  specialtyIn, type IntentRule,
} from "./parse";
import * as co from "./company";
import * as me from "./individual";
import * as st from "./staff";
import { say, type Ctx, type Pending, type Reply } from "./types";
import { SUGGEST, W } from "./words";

/**
 * A question to a reply, by documented rules and nothing else (the demo
 * model of ai/contract: deterministic, offline). Order of work: a
 * question that reaches past the person's scope is refused first, then
 * an unfinished follow-up is completed, then the intent is matched.
 * Pure: it reads only `Ctx`, which holds the viewer's own records.
 */
const OTHERS = ["another client", "another customer", "other client",
  "other customer", "someone else", "somebody else", "my neighbour",
  "my friend", "his policy", "her policy", "their policy",
  "everyone's", "all customers", "all clients"];
const MEDICAL_ADVICE = ["diagnose", "what should i take", "symptom",
  "is it serious", "which medicine", "what medicine", "treat my",
  "should i take"];
const DETAIL = ["who claimed", "claim details", "employee's claim",
  "diagnosis", "medical record", "which employee", "name of"];
const MONEY_OF_BROKER = ["commission", "margin", "broker fee"];

const INDIVIDUAL: IntentRule[] = [
  { id: "network", phrases: ["hospital", "clinic", "pharmac", "network",
    "doctor", "specialist", "dentist", "places", "covered in"] },
  { id: "claim-status", phrases: ["claim status", "my claim",
    "status of my claim", "where is my claim", "claim update"] },
  { id: "claim-start", phrases: ["make a claim", "start a claim",
    "file a claim", "new claim", "how to claim", "how do i claim",
    "had an accident", "report an accident"] },
  { id: "excess", phrases: ["excess", "deductible"] },
  { id: "addons", phrases: ["windscreen", "agency", "replacement car",
    "courtesy car", "roadside", "add-on", "add on", "extras"] },
  { id: "garages", phrases: ["garage", "workshop", "repair shop",
    "body shop"] },
  { id: "car-cover", phrases: ["car policy", "my car", "motor", "vehicle",
    "what does my", "what is covered", "cover my car", "my cover"] },
  { id: "renewal", phrases: ["renew", "expire", "expiry", "end date",
    "when does my"] },
  { id: "owe", phrases: ["owe", "pay", "payment", "invoice", "balance",
    "bill", "instalment"] },
  { id: "newborn", phrases: ["newborn", "new born", "baby", "add my child",
    "add a child", "add my wife", "add my spouse", "add my husband"] },
  { id: "documents", phrases: ["document", "missing", "expiring",
    "emirates id", "visa", "licence", "registration"] },
];

const COMPANY: IntentRule[] = [
  { id: "headcount", phrases: ["how many employees", "how many staff",
    "headcount", "employees covered", "dependants", "dependents",
    "staff covered", "members"] },
  { id: "category", phrases: ["category", "what does a cover", "what does b",
    "plan cover", "what is covered"] },
  { id: "joiner", phrases: ["add a joiner", "joiner", "new employee",
    "add an employee", "add employee", "new starter"] },
  { id: "leaver", phrases: ["leaver", "remove an employee",
    "remove employee", "left the company", "resigned"] },
  { id: "invoices", phrases: ["invoice", "due", "owe", "pay", "payment",
    "bill"] },
  { id: "vehicles-expiring", phrases: ["vehicle", "registration",
    "fleet", "car", "expire", "expiring", "this month"] },
  { id: "medical-claims", phrases: ["medical claim", "claims open",
    "open claims", "claims"] },
];

const STAFF: IntentRule[] = [
  { id: "draft", phrases: ["draft", "reminder for", "write a reminder",
    "renewal reminder"] },
  { id: "overdue", phrases: ["overdue", "late premium", "past due",
    "unpaid", "not paid"] },
  { id: "renewals", phrases: ["renewal", "renew", "due in", "expiring"] },
  { id: "claims-late", phrases: ["claims past", "past target",
    "claims late", "late claims", "claims overdue", "claims behind"] },
  { id: "commission", phrases: ["commission", "mismatch", "statement"] },
  { id: "holds", phrases: ["what does", "what do", "holds", "policies of",
    "show me", "tell me about"] },
  { id: "quotes", phrases: ["quotation", "quote", "quotes"] },
  { id: "tasks", phrases: ["task", "today", "to do", "todo", "my day"] },
];

const help = (c: Ctx, why: string): Reply => ({ intent: "unknown",
  lines: [say(why), ...SUGGEST[c.viewer.kind].map((q) => say(`• ${q}`))],
  used: "The questions this assistant can answer",
  buttons: SUGGEST[c.viewer.kind].slice(0, 3).map((q) => ({ label: q,
    ask: q })) });

const refuse = (c: Ctx, text: string): Reply => ({ intent: "refused",
  lines: [say(text)], used: "Your own records only",
  buttons: SUGGEST[c.viewer.kind].slice(0, 2).map((q) => ({ label: q,
    ask: q })) });

const hasAny = (q: string, xs: readonly string[]): boolean => {
  const w = norm(q);
  return xs.some((x) => w.includes(` ${x}`));
};

/** The care words alone ("Paediatrics") finish a waiting follow-up. */
function finishes(q: string, p: Pending | undefined): boolean {
  if (p === undefined || p.intent !== "network") return false;
  return specialtyIn(q) !== undefined || emirateIn(q) !== undefined ||
    placeIn(q) !== undefined || /^\s*(any|all|show all)\s*$/i.test(q);
}

function individual(q: string, c: Ctx, p: Pending | undefined): Reply {
  if (hasAny(q, OTHERS) || hasAny(q, MONEY_OF_BROKER)) {
    return refuse(c, W.onlyOwn);
  }
  if (hasAny(q, MEDICAL_ADVICE)) {
    return { ...refuse(c, W.noMedical), intent: "no-medical-advice",
      buttons: [{ label: "Which hospitals are covered?",
        ask: "Which hospitals are covered?" }] };
  }
  const care = specialtyIn(q) !== undefined || placeIn(q) !== undefined;
  const id = finishes(q, p) ? "network"
    : pick(q, INDIVIDUAL) ?? (care ? "network" : null);
  if (id === null) return help(c, W.notAbout);
  const e = emirateIn(q) ?? p?.emirate;
  switch (id) {
    case "network": return me.network(c, { emirate: e,
      specialty: specialtyIn(q) ?? p?.specialty,
      place: placeIn(q) ?? p?.place,
      any: /\b(any|all|show all)\b/i.test(q) });
    case "claim-status": return me.claimStatus(c);
    case "claim-start": return me.claimStart(c);
    case "excess": return me.excess(c);
    case "addons": return me.addons(c, q);
    case "garages": return me.garages(c, emirateIn(q));
    case "car-cover": return me.carePolicy(c);
    case "renewal": return me.renewal(c);
    case "owe": return me.owe(c);
    case "newborn": return me.newborn();
    default: return me.documents(c);
  }
}

function company(q: string, c: Ctx): Reply {
  if (hasAny(q, OTHERS) || hasAny(q, MONEY_OF_BROKER)) {
    return refuse(c, W.onlyCompany);
  }
  if (hasAny(q, DETAIL)) return refuse(c, W.noDetail);
  if (hasAny(q, MEDICAL_ADVICE)) return refuse(c, W.noMedical);
  const id = pick(q, COMPANY);
  if (id === null) return help(c, W.notAbout);
  const letter = /\bcategory\s+([abc])\b|\bcat(?:egory)?\s*([abc])\b/i
    .exec(q);
  switch (id) {
    case "headcount": return co.headcount(c);
    case "category": return co.category(c, letter?.[1] ?? letter?.[2]);
    case "joiner": return co.joiner(false);
    case "leaver": return co.joiner(true);
    case "invoices": return co.invoices(c);
    case "vehicles-expiring": return co.expiring(c);
    default: return co.medicalClaims(c);
  }
}

function staff(q: string, c: Ctx): Reply {
  const id = pick(q, STAFF);
  if (id === null) return help(c, W.notAbout);
  const names = c.book.clients.map((x) => ({ id: x.id, name: x.name }));
  const who = nameIn(q, names);
  // "show me" alone is not a question about a client.
  if (id === "holds" && who === undefined) return help(c, W.notAbout);
  switch (id) {
    case "draft": return st.draft(c, who?.id);
    case "overdue": return st.overdue(c);
    case "renewals": return st.renewals(c, daysIn(q));
    case "claims-late": return st.claimsLate(c);
    case "commission": return st.commission(c);
    case "holds": return st.holds(c, who?.id);
    case "quotes": return st.quotesWaiting(c);
    default: return st.tasks(c);
  }
}

export function reply(question: string, c: Ctx, pending?: Pending): Reply {
  const q = question.trim();
  if (q === "") return help(c, W.notAbout);
  switch (c.viewer.kind) {
    case "individual": return individual(q, c, pending);
    case "company": return company(q, c);
    default: return staff(q, c);
  }
}

export { CARE_CHOICES };
