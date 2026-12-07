import type { Role } from "../demo/state";

/** Who may open the group medical pages: the principal broker (gm), the
 * sales manager and the account handlers. HR and IT never do. */
export const MAY_OPEN: readonly Role[] = ["gm", "manager", "employee"];
export const mayOpen = (r: Role): boolean => MAY_OPEN.includes(r);
