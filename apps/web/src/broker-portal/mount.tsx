import type { ReactElement } from "react";
import type { ClientButtonId } from "../broker-client/access";
import type { ClientView } from "../broker-client/scope";
import { brokerBook } from "../broker-client/viewer";
import { useRoute } from "../demo/route";
import { useDemo } from "../demo/state";
import type { OnPortalAction } from "./actions";
import { MyCover } from "./pages/MyCover";
import { MyNetwork } from "./pages/MyNetwork";
import { PortalClaims } from "./pages/PortalClaims";
import { PortalDocuments } from "./pages/PortalDocuments";
import { PortalHome } from "./pages/PortalHome";
import { PortalMessages } from "./pages/PortalMessages";
import { PortalPayments } from "./pages/PortalPayments";
import { PortalQuotes } from "./pages/PortalQuotes";
import { acceptByClient, clientQuotes } from "./quotes";
import { portalScope } from "./scope";

/**
 * The portal pages as the client shell mounts them (broker-client
 * ClientPages.tsx). Each reads the client's own `ClientView` (the one
 * door to the book) and turns it into portal records; a client action
 * goes to the demo store as one action, which writes its audit line.
 */
type Page = (p: { v: ClientView }) => ReactElement;

function useScope(v: ClientView) {
  return portalScope(v, brokerBook());
}

function useAct(): OnPortalAction {
  const { dispatch } = useDemo();
  return (a) => dispatch(a);
}

const Home: Page = ({ v }) => {
  const sc = useScope(v);
  const { quotes } = useQuotes(v);
  return sc ? <PortalHome scope={sc} quotes={quotes} /> : <></>;
};

const Cover: Page = ({ v }) => {
  const sc = useScope(v);
  const id = useRoute().rest[1];
  return sc ? (<>
    <MyCover scope={sc} book={brokerBook()} policyId={id} />
    <MyNetwork scope={sc} book={brokerBook()} embedded />
  </>) : <></>;
};

const Claims: Page = ({ v }) => {
  const sc = useScope(v);
  const act = useAct();
  return sc ? <PortalClaims scope={sc} onAction={act} /> : <></>;
};

const Payments: Page = ({ v }) => {
  const sc = useScope(v);
  const act = useAct();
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
  return sc ? <PortalMessages scope={sc} onAction={act} /> : <></>;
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

export const PORTAL_PAGES: Partial<Record<ClientButtonId, Page>> = {
  home: Home, quotes: Quotes, cover: Cover, claims: Claims, payments: Payments,
  documents: Documents, messages: Messages,
};
