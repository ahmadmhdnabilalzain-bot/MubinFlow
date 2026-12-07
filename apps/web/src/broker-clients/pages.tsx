import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { ClientList } from "./ClientList";
import { Detail } from "./Detail";
import { isDetailKind } from "./detail";
import { Messages } from "./Messages";
import { Missing } from "./Missing";
import { Profile } from "./Profile";

/**
 * `#/broker/clients...`. The broker shell (src/broker-shell) hands the
 * path after "broker/clients" to this view.
 */
function ClientsView(p: ViewProps) {
  const [id, kind, record] = p.rest;
  if (id === undefined) return <ClientList />;
  if (kind === undefined) return <Profile id={id} />;
  if (kind === "messages" && record === undefined) {
    return <Messages clientId={id} />;
  }
  if (isDetailKind(kind) && record !== undefined) {
    return <Detail clientId={id} kind={kind} id={record} />;
  }
  return <Missing />;
}

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  clients: ClientsView,
};
export default pages;
