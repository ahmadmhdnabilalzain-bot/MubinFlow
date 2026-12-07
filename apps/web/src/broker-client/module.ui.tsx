import { defineUi } from "../kernel/ui";
import { BrokerAccess } from "./BrokerAccess";
import { ClientRoute } from "./ClientRoute";
import { InvitePage } from "./InvitePage";

export default defineUi({
  id: "broker-client",
  views: () => ({ client: ClientRoute, "client-invite": InvitePage,
    "broker-access": BrokerAccess }),
});
