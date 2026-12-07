/**
 * The pure half of the book rule, for the sales desk's state steps (OB1):
 * no screen, no store, so the desk's reducer may import it without
 * a cycle. The screen half is `./book`. The desk reaches the broker
 * edition through these two files only.
 */
export { deskOwnerOf, giveClient, mayAssign } from "../broker-book/assign";
export { unassignedLeads } from "../broker-book/queue";
export type { Book } from "../broker-book/rule";
export { SLOT_EMP } from "../broker-book/staff";
export { assignError, nextLogId, SHARE_ORDER } from "../broker-book/state";
export type { AssignLine, BookAction } from "../broker-book/state";
