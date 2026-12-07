/**
 * Where the buttons of a staff answer open (hash routes, one place).
 * Change them here only.
 */
export const ROUTE = {
  home: "#/home",
  renewals: "#/broker/renewals",
  claimDesk: "#/broker/claimdesk/board",
  pastDue: "#/bkprem/past-due",
  quotes: "#/broker/quotes",
  commission: "#/broker/commission/overview",
  client: (id: string): string => `#/broker/clients/${id}`,
  messages: (id: string): string => `#/broker/comms/client/${id}`,
} as const;
