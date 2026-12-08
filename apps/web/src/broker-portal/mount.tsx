import { useMemo, type ReactElement } from "react";
import type { ClientPageId } from "../broker-client/access";
import type { ClientView } from "../broker-client/scope";
import { useLiveBook } from "../broker-client/useClientView";
import { useRoute } from "../demo/route";
import { useDemo } from "../demo/state";
import { payActions } from "./pay";
import type { OnPortalAction } from "./actions";
import { NewQuote } from "./pages/NewQuote";
import { MotorStart } from "./pages/MotorStart";
import { MyCover } from "./pages/MyCover";
import { MyNetwork } from "./pages/MyNetwork";
import { PortalClaims } from "./pages/PortalClaims";
import { PortalDocuments } from "./pages/PortalDocuments";
import { PortalHome } from "./pages/PortalHome";
import { PortalMessages } from "./pages/PortalMessages";
import { PortalPayments } from "./pages/PortalPayments";
import { PortalQuotes } from "./pages/PortalQuotes";
import { BROKER_NOW } from "../broker-comms/source";
import { storedThread } from "../broker-comms/thread";
import { useContact } from "../broker-company/hooks";
import { acceptByClient, clientQuotes } from "./quotes";
import { portalScope, withStoryClaims, type ClientScope } from "./scope";

/**
 * The portal pages as the client shell mounts them (broker-client
 * ClientPages.tsx). Each reads the client's own `ClientView` (the one
 * door to the book) and turns it into portal records; a client action
 * goes to the demo store as one action, which writes its audit line.
 */
type Page = (p: { v: ClientView }) => ReactElement;

function useScope(v: ClientView) {
  const book = useLiveBook();
  return useMemo(() => portalScope(v, book), [v, book]);
}

function useAct(): OnPortalAction {
  const { dispatch } = useDemo();
  return (a) => dispatch(a);
}

/** Paying also pays the invoice in the premium books (Demo): the
 * payment is the story's, so the back office sees it too. */
function usePayAct(sc: ClientScope | null): OnPortalAction {
  const { state, dispatch } = useDemo();
  return (a) => {
    dispatch(a);
    if (a.type !== "portal-pay" || sc === null) return;
    const stamp = { by: "Client app", role: state.role, on: sc.today };
    let links = state.bkPrem.links.length;
    for (const x of payActions(sc, a, stamp, links)) {
      dispatch(x);
      if (x.type === "bkprem-client-pay") links += 1;
    }
  };
}

/** The scope with the claims the client started in the app counted. */
function useStoryScope(v: ClientView) {
  const base = useScope(v);
  const { state } = useDemo();
  return useMemo(() => base === null ? null
    : withStoryClaims(base, state.brokerMc.cases,
      state.brokerPortalClaims), [base, state.brokerMc.cases,
    state.brokerPortalClaims]);
}

const Home: Page = ({ v }) => {
  const sc = useStoryScope(v);
  const { quotes } = useQuotes(v);
  return sc ? <PortalHome scope={sc} quotes={quotes} /> : <></>;
};

const Cover: Page = ({ v }) => {
  const sc = useScope(v);
  const live = useLiveBook();
  const word = useRoute().rest[1];
  // "#/client/cover/network" is My cover scrolled to its network.
  const toNetwork = word === "network";
  return sc ? (
    <MyCover scope={sc} book={live} toNetwork={toNetwork}
      policyId={toNetwork ? undefined : word}
      network={(policyId) => <MyNetwork scope={sc} book={live} embedded
        only={toNetwork ? undefined : policyId} />} />
  ) : <></>;
};

const Claims: Page = ({ v }) => {
  const sc = useStoryScope(v);
  const act = useAct();
  return sc ? <PortalClaims scope={sc} onAction={act} kept
    motorIntake={<MotorStart scope={sc} />} /> : <></>;
};

const Payments: Page = ({ v }) => {
  const sc = useScope(v);
  const act = usePayAct(sc);
  return sc ? <PortalPayments scope={sc} onAction={act} /> : <></>;
};

const Documents: Page = ({ v }) => {
  const sc = useScope(v);
  const act = useAct();
  return sc ? <PortalDocuments scope={sc} onAction={act} /> : <></>;
};

const Messages: Page = ({ v }) => {
  const sc = useScope(v);
  const act = useAct();
  const { state, dispatch } = useDemo();
  const clientId = v.scope.clientId;
  const stored = useMemo(() => storedThread(state.brokerSent, clientId),
    [state.brokerSent, clientId]);
  const from = useContact()?.name ?? sc?.headName ?? "";
  return sc ? (
    <PortalMessages scope={sc} onAction={act} stored={stored}
      onSend={(body) => dispatch({ type: "broker-comms-receive", clientId,
        from, body, at: BROKER_NOW })} />
  ) : <></>;
};

/** The client's own quotations from the store, and the accept step. */
export function useQuotes(v: ClientView) {
  const { state, data, dispatch } = useDemo();
  const today = data.payCalendar().asOf;
  const quotes = clientQuotes(state.brokerQuotes, v.scope.personIds, today);
  const accept: Parameters<typeof PortalQuotes>[0]["onAccept"] =
    (quoteId, optionId) => {
      const r = acceptByClient(state.brokerQuotes, v.scope.personIds,
        v.scope.clientId, quoteId, optionId, today);
      if (!r.ok) return r.reason === "EXPIRED" ? "EXPIRED" : "ERROR";
      dispatch(r.put);
      dispatch(r.desk);
      return null;
    };
  return { quotes, accept };
}

const Quotes: Page = ({ v }) => {
  const { quotes, accept } = useQuotes(v);
  const id = useRoute().rest[1];
  return <PortalQuotes quotes={quotes} only={id ?? null}
    onAccept={accept} />;
};

export const PORTAL_PAGES: Partial<Record<ClientPageId, Page>> = {
  home: Home, quotes: Quotes, getquote: () => <NewQuote />, cover: Cover,
  claims: Claims, payments: Payments, documents: Documents,
  messages: Messages,
};
