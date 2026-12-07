import { useSignOut } from "../demo/actions";

/**
 * "Switch view": back to the start screen. It signs out and clears the
 * page from the address, so nobody is signed in and no page is named
 * (start.ts `startScreenShows`). No hash change event is wanted, so the
 * address is replaced, not navigated.
 */
export function useSwitchView(): () => void {
  const signOut = useSignOut();
  return () => {
    history.replaceState(null, "", location.pathname + location.search);
    signOut();
  };
}
