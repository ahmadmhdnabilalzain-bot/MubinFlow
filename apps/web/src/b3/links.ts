/**
 * Which routes are private links (B3): they open outside the shell and
 * need no sign-in, because the link token is the access. Only a route
 * with a well-formed token segment counts; the view itself then checks
 * the token against the stored hash and refuses otherwise.
 *   joiner:    #/preboarding/join/<token>
 *   candidate: #/candidate/<token>
 */
export const LINK_TOKEN = /^[a-z]{2,8}_[0-9a-f]{32}$/;

const QUOTE_LINE_KEYS: readonly string[] =
  ["motor", "health", "fleet", "group-medical"];

export function isPrivateLink(section: string,
  rest: readonly string[]): boolean {
  // The broker's client app invite (W15a): #/client-invite/<token>.
  if (section === "client-invite") {
    return rest.length === 1 && LINK_TOKEN.test(rest[0] ?? "");
  }
  // The broker's public quote journey (PF1, PF2): an open link per line
  // or a personal link per lead: #/get-quote/<line|token>.
  if (section === "get-quote") {
    return rest.length === 1 && (QUOTE_LINE_KEYS.includes(rest[0] ?? "")
      || LINK_TOKEN.test(rest[0] ?? ""));
  }
  if (section === "candidate") {
    return rest.length === 1 && LINK_TOKEN.test(rest[0] ?? "");
  }
  return section === "preboarding" && rest.length === 2 &&
    rest[0] === "join" && LINK_TOKEN.test(rest[1] ?? "");
}
