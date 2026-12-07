import { defineUi } from "../kernel/ui";
import { sectionOn } from "../tenant/modules";
import { NotOn } from "../tenant/NotOn";
import { ClientMessages } from "./ClientMessages";
import { Inbox } from "./Inbox";
import { Templates } from "./Templates";
import { EN } from "./words";

/**
 * The views of section `broker-comms`: the inbox (`client`), one
 * client's conversation (`client/<id>`) and the templates. A company
 * that has not switched the module on gets the plain "not on" page.
 */
export function BrokerComms(p: { rest: string[] }) {
  if (!sectionOn("broker-comms")) return <NotOn title={EN.pageNotOn} />;
  const [head, id] = p.rest;
  if (head === "templates") return <Templates />;
  if (head === "client" && id !== undefined) {
    return <ClientMessages clientId={id} />;
  }
  return <Inbox />;
}

export default defineUi({
  id: "broker-comms",
  views: () => ({ "broker-comms": BrokerComms }),
});
