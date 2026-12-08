import { useMemo } from "react";
import { brokerBook as dataBook } from "../../broker-clients/source";
import { withFunnelBase } from "../../broker-funnel/overlay";
import { withOnlineSales } from "../../broker-funnel/health/book";
import { withHomeSales } from "../../broker-funnel/home/book";
import { checkAll } from "../../broker-commission/model";
import { booksOfState } from "../../broker-premiums/issued";
import { withCancelled } from "../../broker-premiums/cancel";
import { expiryItems, listsOf } from "../../broker-expiry/model";
import { waitingFor as gmWaiting } from "../../broker-group-medical/waiting";
import { deskNow } from "../../broker-claimdesk/clock";
import { deskRowsOf, type DeskWorld } from "../../broker-claimdesk/world";
import { BROKER_NOW } from "../../broker-claimdesk/source";
import { quoteInBook } from "../../broker-quotes/model";
import { bookOf, scopeBook, withStaffing, type Book, type Staffing }
  from "../../broker-book/rule";
import { unassignedLeads } from "../../broker-book/queue";
import { useBook } from "../../broker-book/hook";
import { useDemo } from "../../demo/state";
import type { DemoState } from "../../demo/state";
import {
  bookGlance, commissionWait, crossSellCount, linksOut,
  deskToCall, messagesWaiting, openClaims,
  overdueOwed, pipelineByStage, premiumsDue, quoteWait, renewalWindows,
  renewalsAtRisk,
} from "./model";

/** Group medical endorsements already in the sample book: confirmed by
 * the insurer and waiting to be invoiced (the back office), and just
 * requested (the account handler). */
function bookEndorsements(book: Pick<ReturnType<typeof dataBook>,
  "policies" | "endorsements">)
  : { handler: number; backOffice: number } {
  const group = new Set(book.policies.filter((p) =>
    p.kind === "medical_group").map((p) => p.id));
  const mine = book.endorsements.filter((e) => group.has(e.policyId));
  return { handler: mine.filter((e) => e.status === "requested").length,
    backOffice: mine.filter((e) => e.status === "confirmed").length };
}

/** The desk's task for a lead given to a salesperson (crm/book-effect). */
const NEW_LEAD = "New lead: ";

/** The slices of the demo state the figures are worked out from. */
type FactState = Pick<DemoState, "bkPrem" | "crm" | "brokerComRes" |
  "brokerComSign" | "brokerQuotes" | "gmEndorsements" | "bkExp" |
  "bfHealth" | "bfHome" |
  "brokerRenewal"> & DeskWorld &
  Partial<Pick<DemoState, "brokerFunnel">>;

/**
 * Everything the four Homes (and the broker inbox) read, worked out
 * from the broker book and the modules' live stores: the premium books,
 * the commission checks and sign-offs, the quotation store and the group
 * medical endorsements. A seat's own figures are the producer slot
 * MY_SLOT's. Pure: the same state gives the same facts.
 */
function work(state: FactState, view: View) {
  // A client who bought from the public quote journey is in the book.
  const raw = withHomeSales(withOnlineSales(withFunnelBase(dataBook(),
    state.brokerFunnel), state.bfHealth?.sales ?? [], {},
  { money: false }), state.bfHome?.sales ?? [], {}, { money: false });
  const book = withCancelled(raw, state.bkPrem);
  // The premium books read the data set as it was: a policy cancelled
  // in the story already has its credit note in the book's own steps.
  const books = booksOfState(raw, state);
  const checks = checkAll(book, state.brokerComRes);
  // "Mine" is the seat's own book (broker-book, OB1): the clients it
  // holds and what hangs off them. A seat that sees all holds all.
  const own = scopeBook(withStaffing(book, view.staffing), view.book,
    view.staffing);
  const mine = new Set(own.clients.map((c) => c.id));
  // Claims past the insurer target: the claims desk's own "To call".
  const desk = deskToCall(deskRowsOf(state, deskNow(BROKER_NOW, 0)));
  const gm = state.gmEndorsements === undefined ? undefined
    : { gmEndorsements: state.gmEndorsements };
  const exp = expiryItems(book);
  const expiry = (mine: boolean) => {
    const l = listsOf(mine ? exp.filter((i) =>
      view.book.client(i.clientId)) : exp);
    return { soon: l.expiring.length, expired: l.expired.length,
      reminded: [...l.expiring, ...l.expired].filter((i) =>
        state.bkExp.reminders[i.id] !== undefined).length };
  };
  return {
    today: book.today,
    expiry: expiry(false),
    expiryMine: expiry(true),
    glance: bookGlance(book),
    windows: renewalWindows(book, undefined, state.brokerRenewal),
    windowsMine: renewalWindows(own, undefined, state.brokerRenewal),
    owed: overdueOwed(books),
    owedMine: overdueOwed(books, mine),
    due: premiumsDue(books),
    links: linksOut(book),
    motorLate: desk.motor,
    medicalLate: desk.medical,
    openMine: openClaims(book, mine).length,
    commission: commissionWait(checks, state.brokerComSign),
    cross: crossSellCount(own),
    // A lead the online journeys or a campaign made, not yet worked or
    // turned down, is in "Lead intake": the figure moves as they arrive.
    stages: pipelineByStage(book).map((r) => r.stage === "lead_intake"
      ? { ...r, count: r.count + state.crm.leads.filter((l) =>
        l.state === "new" || l.state === "working").length } : r),
    quotes: quoteWait(state.brokerQuotes, book.today),
    quotesMine: quoteWait(state.brokerQuotes, book.today, undefined, book,
      (r) => quoteInBook(view.book, view.staffing, r)),
    /** Leads nobody owns yet: the sales team manager hands them out. */
    newLeads: unassignedLeads(state.crm.leads).length,
    atRisk: renewalsAtRisk(book, undefined, state.brokerRenewal).length,
    messagesMine: messagesWaiting(book, mine),
    // The sample book's own group medical changes, by who acts next:
    // the live queue below starts empty until someone adds one.
    bookEndorsed: bookEndorsements(own),
    endorsements: {
      handler: gm === undefined ? 0 : gmWaiting(gm, "handler").filter(
        (e) => view.book.client(e.companyId)).length,
      backOffice: gm === undefined ? 0 : gmWaiting(gm, "back-office")
        .filter((e) => view.book.client(e.companyId)).length },
    /** The leads the manager gave this person (the task "New lead:
     * <name>"): they read it on Home, in All tasks and on the bell. */
    newLeadTasks: view.me === undefined ? [] : state.crm.activities
      .filter((a) => a.owner === view.me && a.doneOn === null &&
        a.subject.startsWith(NEW_LEAD))
      .map((a) => ({ id: a.id, name: a.subject.slice(NEW_LEAD.length) })),
  };
}

export type Facts = ReturnType<typeof work>;

/** The seat's book and the assignments the figures are read through. */
export interface View { book: Book; staffing: Staffing;
  /** The roster person signed in (absent for the all-seeing view). */
  me?: string }

/** Everything seen: the sales team manager's and the principal broker's
 * view, and the one a caller with no seat reads. */
const ALL_VIEW: View = { book: bookOf({ role: "gm", grants: [], emp: null },
  { clientStaff: () => ({ producer: null, handler: null }),
    oppOwner: () => null }),
staffing: { clientStaff: () => ({ producer: null, handler: null }),
  oppOwner: () => null } };

export function factsOf(state: FactState, view: View = ALL_VIEW): Facts {
  return work(state, view);
}

export function useFacts(): Facts {
  const { state } = useDemo();
  const { book, staffing, me } = useBook();
  return useMemo(() => factsOf(state, { book, staffing, me }), [book,
    staffing, me,
    state.bkPrem, state.crm,
    state.brokerFunnel, state.brokerComRes,
    state.brokerComSign, state.brokerQuotes, state.gmEndorsements,
    state.bkExp, state.brokerRenewal,
    state.bcdDispatches, state.bcdFollowUps, state.bcdCalls,
    state.bcdTargets, state.brokerMedical, state.brokerMc,
    state.brokerPortalClaims]);
}
