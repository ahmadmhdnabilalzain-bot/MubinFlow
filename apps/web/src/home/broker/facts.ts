import { useMemo } from "react";
import { brokerBook as dataBook } from "../../broker-clients/source";
import { withFunnelBase } from "../../broker-funnel/overlay";
import { withOnlineSales } from "../../broker-funnel/health/book";
import { checkAll } from "../../broker-commission/model";
import { booksOfState } from "../../broker-premiums/issued";
import { withCancelled } from "../../broker-premiums/cancel";
import { expiryItems, listsOf } from "../../broker-expiry/model";
import { waitingFor as gmWaiting } from "../../broker-group-medical/waiting";
import { deskNow } from "../../broker-claimdesk/clock";
import { deskRowsOf, type DeskWorld } from "../../broker-claimdesk/world";
import { BROKER_NOW } from "../../broker-claimdesk/source";
import { useDemo } from "../../demo/state";
import type { DemoState } from "../../demo/state";
import {
  bookGlance, clientsOf, commissionWait, crossSellCount, linksOut,
  deskToCall, messagesWaiting, MY_SLOT, openClaims,
  overdueOwed, pipelineByStage, premiumsDue, quoteWait, renewalWindows,
  renewalsAtRisk,
} from "./model";

/** Group medical endorsements already in the sample book: confirmed by
 * the insurer and waiting to be invoiced (the back office), and just
 * requested (the account handler). */
function bookEndorsements(book: ReturnType<typeof dataBook>)
  : { handler: number; backOffice: number } {
  const group = new Set(book.policies.filter((p) =>
    p.kind === "medical_group").map((p) => p.id));
  const mine = book.endorsements.filter((e) => group.has(e.policyId));
  return { handler: mine.filter((e) => e.status === "requested").length,
    backOffice: mine.filter((e) => e.status === "confirmed").length };
}

/** The slices of the demo state the figures are worked out from. */
type FactState = Pick<DemoState, "bkPrem" | "crm" | "brokerComRes" |
  "brokerComSign" | "brokerQuotes" | "gmEndorsements" | "bkExp" |
  "bfHealth" |
  "brokerRenewal"> & DeskWorld &
  Partial<Pick<DemoState, "brokerFunnel">>;

/**
 * Everything the four Homes (and the broker inbox) read, worked out
 * from the broker book and the modules' live stores: the premium books,
 * the commission checks and sign-offs, the quotation store and the group
 * medical endorsements. A seat's own figures are the producer slot
 * MY_SLOT's. Pure: the same state gives the same facts.
 */
function work(state: FactState) {
  // A client who bought from the public quote journey is in the book.
  const raw = withOnlineSales(withFunnelBase(dataBook(),
    state.brokerFunnel), state.bfHealth?.sales ?? [], {},
  { money: false });
  const book = withCancelled(raw, state.bkPrem);
  // The premium books read the data set as it was: a policy cancelled
  // in the story already has its credit note in the book's own steps.
  const books = booksOfState(raw, state);
  const checks = checkAll(book, state.brokerComRes);
  const mine = clientsOf(book, MY_SLOT);
  // Claims past the insurer target: the claims desk's own "To call".
  const desk = deskToCall(deskRowsOf(state, deskNow(BROKER_NOW, 0)));
  const gm = state.gmEndorsements === undefined ? undefined
    : { gmEndorsements: state.gmEndorsements };
  const exp = expiryItems(book);
  const expiry = (mine: boolean) => {
    const l = listsOf(mine ? exp.filter((i) => i.mine) : exp);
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
    windowsMine: renewalWindows(book, MY_SLOT, state.brokerRenewal),
    owed: overdueOwed(books),
    owedMine: overdueOwed(books, mine),
    due: premiumsDue(books),
    links: linksOut(book),
    motorLate: desk.motor,
    medicalLate: desk.medical,
    openMine: openClaims(book, mine).length,
    commission: commissionWait(checks, state.brokerComSign),
    cross: crossSellCount(book),
    stages: pipelineByStage(book),
    quotes: quoteWait(state.brokerQuotes, book.today),
    quotesMine: quoteWait(state.brokerQuotes, book.today, MY_SLOT, book),
    atRisk: renewalsAtRisk(book, undefined, state.brokerRenewal).length,
    messagesMine: messagesWaiting(book, mine),
    // The sample book's own group medical changes, by who acts next:
    // the live queue below starts empty until someone adds one.
    bookEndorsed: bookEndorsements(book),
    endorsements: {
      handler: gm === undefined ? 0 : gmWaiting(gm, "handler").length,
      backOffice: gm === undefined ? 0
        : gmWaiting(gm, "back-office").length },
  };
}

export type Facts = ReturnType<typeof work>;

export function factsOf(state: FactState): Facts {
  return work(state);
}

export function useFacts(): Facts {
  const { state } = useDemo();
  return useMemo(() => factsOf(state), [state.bkPrem, state.crm,
    state.brokerFunnel, state.brokerComRes,
    state.brokerComSign, state.brokerQuotes, state.gmEndorsements,
    state.bkExp, state.brokerRenewal,
    state.bcdDispatches, state.bcdFollowUps, state.bcdCalls,
    state.bcdTargets, state.brokerMedical, state.brokerMc,
    state.brokerPortalClaims]);
}
