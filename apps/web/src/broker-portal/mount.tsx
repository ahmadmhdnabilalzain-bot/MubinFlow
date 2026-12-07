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
  return sc ? <PortalHome scope={sc} /> : <></>;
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

export const PORTAL_PAGES: Partial<Record<ClientButtonId, Page>> = {
  home: Home, cover: Cover, claims: Claims, payments: Payments,
  documents: Documents, messages: Messages,
};
