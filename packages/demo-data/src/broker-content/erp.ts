import { registerContent } from "../content-registry";

/**
 * The broker's own accounts for the ERP and general ledger pages
 * (broker edition, DB8): the money a broker holds for insurers and the
 * commission it is owed. Sample codes, invented for the demo and not
 * any company's real chart; the accountant maps them. The page says
 * what each is in plain words and states nothing about any rule.
 *
 * Read in wpe-erp.ts with `content("erp.accounts", [])`.
 */
export interface BrokerAccount {
  code: string;
  name: string;
  kind: "asset" | "liability";
  help: string;
}

export const BROKER_ACCOUNTS: readonly BrokerAccount[] = [
  { code: "2160", name: "Premium trust account", kind: "liability",
    help: "Premium collected from clients for insurers, held until it " +
      "is paid across. Sample code." },
  { code: "1180", name: "Commission receivable", kind: "asset",
    help: "Commission earned on placed policies and not yet received " +
      "from the insurer. Sample code." },
];

registerContent("broker", "erp.accounts", BROKER_ACCOUNTS);
