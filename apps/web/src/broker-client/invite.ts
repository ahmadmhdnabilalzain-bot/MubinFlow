import { LINK_TOKEN } from "../b3/links";
import { CLIENT_INVITE_SECTION } from "./access";

/**
 * The invite link of a client (W15a): `#/client-invite/<token>`. The
 * token is worked out from the client and the demo date (no clock, no
 * random), so a reload gives the same link. It carries no personal
 * data; it is a demo link and leads nowhere outside this page.
 */
const hex8 = (text: string, seed: number): string => {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};

export function inviteToken(clientId: string, on: string, send = 1)
  : string {
  const key = `${clientId}|${on}|${send}`;
  const token = "inv_" + [1, 2, 3, 4].map((n) => hex8(key, n * 977)).join("");
  return LINK_TOKEN.test(token) ? token : "inv_" + "0".repeat(32);
}

export const inviteHref = (token: string): string =>
  `#/${CLIENT_INVITE_SECTION}/${token}`;

/** Demo second step: a fixed code shown on the page itself. */
export const DEMO_CODE = "482913";
export const MIN_PASSWORD = 8;

/** What the set-up form says is wrong, or null when it may go on. */
export function passwordProblem(password: string, again: string)
  : "short" | "different" | null {
  if (password.length < MIN_PASSWORD) return "short";
  return password === again ? null : "different";
}
