import { useMemo } from "react";
import { brokerBook } from "../../broker-clients/source";
import { checkAll } from "../../broker-commission/model";
import { booksOf } from "../../broker-premiums/world";
import { waitingFor as gmWaiting } from "../../broker-group-medical/waiting";
import { useDemo } from "../../demo/state";
import type { DemoState } from "../../demo/state";
import {
  bookGlance, clientsOf, commissionWait, crossSellCount, linksOut,
  medicalOverdue, messagesWaiting, motorPastTarget, MY_SLOT, openClaims,
  overdueOwed, pipelineByStage, premiumsDue, quoteWait, renewalWindows,
  renewalsAtRisk,
} from "./model";

/** Group medical endorsements already in the sample book: confirmed by
 * the insurer and waiting to be invoiced (the back office), and just
 * requested (the account handler). */
function bookEndorsements(book: ReturnType<typeof brokerBook>)
  : { handler: number; backOffice: number } {
  const group = new Set(book.policies.filter((p) =>
    p.kind === "medical_group").map((p) => p.id));
  const mine = book.endorsements.filter((e) => group.has(e.policyId));
  return { handler: mine.filter((e) => e.status === "requested").length,
    backOffice: mine.filter((e) => e.status === "confirmed").length };
}

/** The slices of the demo state the figures are worked out from. */
type FactState = Pick<DemoState, "bkPrem" | "brokerComRes" |
  "brokerComSign" | "brokerQuotes" | "gmEndorsements">;

/**
 * Everything the four Homes (and the broker inbox) read, worked out
 * from the broker book and the modules' live stores: the premium books,
 * the commission checks and sign-offs, the quotation store and the group
 * medical endorsements. A seat's own figures are the producer slot
 * MY_SLOT's. Pure: the same state gives the same facts.
 */
function work(state: FactState) {
  const book = brokerBook();
  const books = booksOf(book, state.bkPrem);
  const checks = checkAll(book, state.brokerComRes);
  const mine = clientsOf(book, MY_SLOT);
  const gm = state.gmEndorsements === undefined ? undefined
    : { gmEndorsements: state.gmEndorsements };
  return {
    today: book.today,
    glance: bookGlance(book),
    windows: renewalWindows(book),
    windowsMine: renewalWindows(book, MY_SLOT),
    owed: overdueOwed(books),
    owedMine: overdueOwed(books, mine),
    due: premiumsDue(books),
    links: linksOut(book),
    motorLate: motorPastTarget(book).length,
    medicalLate: medicalOverdue(book).length,
    openMine: openClaims(book, mine).length,
    commission: commissionWait(checks, state.brokerComSign),
    cross: crossSellCount(book),
    stages: pipelineByStage(book),
    quotes: quoteWait(state.brokerQuotes, book.today),
    quotesMine: quoteWait(state.brokerQuotes, book.today, MY_SLOT, book),
    atRisk: renewalsAtRisk(book).length,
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

let last: { key: readonly unknown[]; facts: Facts } | null = null;

/** The facts for a state, kept until one of its slices changes (the
 * inbox asks on every render of every Home). */
export function factsOf(state: FactState): Facts {
  const key = [state.bkPrem, state.brokerComRes, state.brokerComSign,
    state.brokerQuotes, state.gmEndorsements];
  if (last !== null && last.key.every((x, i) => x === key[i])) {
    return last.facts;
  }
  last = { key, facts: work(state) };
  return last.facts;
}

export function useFacts(): Facts {
  const { state } = useDemo();
  return useMemo(() => factsOf(state), [state.bkPrem, state.brokerComRes,
    state.brokerComSign, state.brokerQuotes, state.gmEndorsements]);
}
