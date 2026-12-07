import { useMemo } from "react";
import { brokerBook } from "../../broker-clients/source";
import { checkAll } from "../../broker-commission/model";
import { useBooks } from "../../broker-premiums/hooks";
import { waitingFor as gmWaiting } from "../../broker-group-medical/waiting";
import { useDemo } from "../../demo/state";
import {
  bookGlance, clientsOf, commissionWait, crossSellCount, linksOut,
  medicalOverdue, messagesWaiting, motorPastTarget, MY_SLOT, openClaims,
  overdueOwed, pipelineByStage, premiumsDue, quoteWait, renewalWindows,
  renewalsAtRisk,
} from "./model";

/**
 * Everything the four Homes read, worked out once per render of the
 * Home from the broker book and the modules' live stores: the premium
 * books, the commission checks and sign-offs, the quotation store and
 * the group medical endorsements. A seat's own figures are the
 * producer slot MY_SLOT's.
 */
export function useFacts() {
  const { state } = useDemo();
  const book = brokerBook();
  const books = useBooks();
  const checks = useMemo(() => checkAll(book, state.brokerComRes),
    [book, state.brokerComRes]);
  return useMemo(() => {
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
      quotesMine: quoteWait(state.brokerQuotes, book.today, MY_SLOT,
        book),
      atRisk: renewalsAtRisk(book).length,
      messagesMine: messagesWaiting(book, mine),
      endorsements: {
        handler: gm === undefined ? 0 : gmWaiting(gm, "handler").length,
        backOffice: gm === undefined ? 0
          : gmWaiting(gm, "back-office").length },
    };
  }, [book, books, checks, state.brokerComSign, state.brokerQuotes,
    state.gmEndorsements]);
}

export type Facts = ReturnType<typeof useFacts>;
