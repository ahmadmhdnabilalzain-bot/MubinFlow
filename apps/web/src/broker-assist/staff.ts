import { day } from "./dates";
import { ROUTE } from "./routes";
import { say, money, type Ctx, type Line, type Reply } from "./types";
import { W } from "./words";

/**
 * A broker seat's answers, by seat rights: sales seats read clients,
 * renewals, claims and quotations; the principal broker and the back
 * office also read premiums owed and commission. The figures come from
 * the same worker as the Home page (staff-data.ts). Nothing is sent: a
 * draft only opens the messages page with the words filled in.
 */
const refuse = (): Reply => ({ intent: "staff.refused",
  lines: [say(W.noRight)], used: "Your seat", buttons: [] });

export function renewals(c: Ctx, days: 15 | 30 | 45): Reply {
  const s = c.staff;
  if (s === null || !s.sales) return refuse();
  const rows = s.due(days);
  return { intent: "renewals", used: "The renewals book",
    lines: [say(`${rows.length} renewals are due in ${days} days ` +
      `(15 days: ${s.renewals.d15}, 30: ${s.renewals.d30}, 45: ${
        s.renewals.d45}).`), ...rows.slice(0, 5).map((r) => say(
      `${r.client}: ${r.policyNo} ends ${day(r.end)}, in ${
        r.daysLeft} days.`))],
    buttons: [{ label: "Open renewals", href: ROUTE.renewals },
      ...(rows[0] === undefined ? [] : [{ label: `Draft a reminder for ${
        rows[0].client}`, ask: `Draft a renewal reminder for ${
        rows[0].client}` }])] };
}

export function overdue(c: Ctx): Reply {
  const o = c.staff?.overdue;
  if (c.staff === null || o === null || o === undefined) return refuse();
  const lines: Line[] = [say(o.length === 0 ? "No client is overdue." :
    `${o.reduce((n, x) => n + x.invoices, 0)} invoices are overdue, from ` +
    `${o.length} clients:`),
  ...o.flatMap((x): Line[] => [money(`${x.name}, ${x.invoices} invoice${
    x.invoices === 1 ? "" : "s"}, ${x.daysLate} days late`, x.owed)])];
  return { intent: "overdue", lines, used: "The premium books",
    buttons: [{ label: "Open past due", href: ROUTE.pastDue },
      ...(o[0] === undefined ? [] : [{ label:
      `Open ${o[0].name}`, href: ROUTE.client(o[0].clientId) }])] };
}

export function claimsLate(c: Ctx): Reply {
  const s = c.staff;
  if (s === null || !s.sales) return refuse();
  const n = s.claimsPastTarget.motor + s.claimsPastTarget.medical;
  return { intent: "claims-late", used: "The claims desk",
    lines: [say(`${n} claims are past the insurer's target: ${
      s.claimsPastTarget.motor} motor and ${s.claimsPastTarget.medical} ` +
      "medical.")],
    buttons: [{ label: "Open the claims desk",
      href: ROUTE.claimDesk }] };
}

export function commission(c: Ctx): Reply {
  const rows = c.staff?.commission;
  if (c.staff === null || rows === null || rows === undefined) {
    return refuse();
  }
  return { intent: "commission", used: "The insurer statements",
    lines: [say("Commission still to resolve, by insurer:"),
      ...rows.map((r): Line => money(`${r.name}, ${r.open} open`,
        r.differenceFils))],
    buttons: [{ label: "Open commission", href: ROUTE.commission }] };
}

export function holds(c: Ctx, id: string | undefined): Reply {
  if (c.staff === null || !c.staff.sales) return refuse();
  if (id === undefined) return { intent: "client-holds", used: "The book",
    lines: [say("Which client? Name one, for example the household or " +
      "company.")], buttons: [] };
  const cl = c.book.clients.find((x) => x.id === id);
  if (cl === undefined) return refuse();
  const ps = c.book.policies.filter((x) => x.clientId === id &&
    (x.status === "live" || x.status === "renewal-due"));
  return { intent: "client-holds", used: "The client's file",
    lines: [say(`${cl.name} holds ${ps.length} live ${
      ps.length === 1 ? "policy" : "policies"}:`),
    ...ps.map((x) => say(`${x.policyNo}, ${x.planName}, ends ${
      day(x.end)}.`))],
  buttons: [{ label: `Open ${cl.name}`,
    href: ROUTE.client(id) }] };
}

export function draft(c: Ctx, id: string | undefined): Reply {
  if (c.staff === null || !c.staff.sales) return refuse();
  const cl = c.book.clients.find((x) => x.id === id);
  if (cl === undefined) return { intent: "draft", used: "The book",
    lines: [say("Which client is the reminder for?")], buttons: [] };
  const pol = c.book.policies.find((x) => x.clientId === cl.id &&
    (x.status === "live" || x.status === "renewal-due"));
  const text = `Dear ${cl.name}, your policy ${pol?.policyNo ?? ""} ends ` +
    `on ${pol === undefined ? "" : day(pol.end)}. Shall we review your ` +
    "options before then?";
  return { intent: "draft", used: "The renewal reminder template",
    lines: [say("A draft is ready. Nothing is sent."), say(text)],
    buttons: [{ label: "Open it in messages",
      href: ROUTE.messages(cl.id),
      fill: { kind: "draft", clientId: cl.id, text } }] };
}

export function quotesWaiting(c: Ctx): Reply {
  const s = c.staff;
  if (s === null || !s.sales) return refuse();
  const q = s.quotes;
  return { intent: "quotes", used: "The quotations",
    lines: [say(`${q.forClient} quotations are waiting for clients, ${
      q.pastDay} are past their day and ${q.toPlace} accepted ones are ` +
      "waiting to be placed.")],
    buttons: [{ label: "Open quotations", href: ROUTE.quotes }] };
}

export function tasks(c: Ctx): Reply {
  const s = c.staff;
  if (s === null) return refuse();
  const lines: Line[] = [];
  if (s.sales) {
    lines.push(say(`${s.renewals.d15} renewals end within 15 days.`));
    lines.push(say(`${s.claimsPastTarget.motor +
      s.claimsPastTarget.medical} claims are past target.`));
    lines.push(say(`${s.quotes.toPlace} accepted quotations to place.`));
    lines.push(say(`${s.messagesWaiting} client replies are waiting.`));
  }
  if (s.overdue !== null) {
    lines.push(say(`${s.overdue.length} clients are overdue on premium.`));
  }
  return { intent: "tasks", used: "Your Home figures", lines,
    buttons: [{ label: "Open Home", href: ROUTE.home }] };
}
