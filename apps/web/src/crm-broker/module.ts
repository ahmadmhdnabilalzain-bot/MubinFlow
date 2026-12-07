import { defineModule } from "../kernel/define";

/**
 * The broker switch of the CRM (W3): a module with no screens of its
 * own, whose id is the flag the broker-only CRM pages carry
 * (`flag: "crm-broker"` on an area). ON for the broker sector only, so
 * a bank seat never sees the bind-and-issue page or its link.
 */
export default defineModule({
  id: "crm-broker",
  title: "CRM broker pages",
  sectors: ["broker"],
});
