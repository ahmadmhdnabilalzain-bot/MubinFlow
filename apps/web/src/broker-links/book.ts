/**
 * The broker edition's book rule, for the sales desk (OB1). The CRM may
 * reach the broker edition through this one file only (the same door
 * its renewal rows use), so the desk's own boundary stays as it was:
 * it imports `broker-links` and no other broker folder.
 */
export { AssignBox } from "../broker-book/AssignBox";
export { deskOwnerOf, giveClient, mayAssign } from "../broker-book/assign";
export { useBook } from "../broker-book/hook";
export { NewLeads } from "../broker-book/NewLeads";
export { unassignedLeads } from "../broker-book/queue";
export type { Book } from "../broker-book/rule";
export { SLOT_EMP } from "../broker-book/staff";
export { assignError, nextLogId, SHARE_ORDER } from "../broker-book/state";
export type { AssignLine, BookAction } from "../broker-book/state";
export { W as ASSIGN_WORDS } from "../broker-book/words";
