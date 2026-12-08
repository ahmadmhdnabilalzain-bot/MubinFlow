import type { ComponentType, ReactNode } from "react";
import { isBrokerCompany } from "../broker-client/viewer";
import s from "./tap44.module.css";

/**
 * Makes the links and buttons of a page 44 px to touch on a phone, for
 * the broker company's finance pages only. The wrapper draws no box
 * (display: contents), so no layout moves; any other company gets its
 * children back as they were, with no wrapper at all.
 */
export function Tap44(p: { children: ReactNode }) {
  return isBrokerCompany()
    ? <div className={s.tap}>{p.children}</div> : <>{p.children}</>;
}

/** A page view wrapped in `Tap44`, keeping its props. */
export function withTap44<P extends object>(View: ComponentType<P>):
  ComponentType<P> {
  const Wrapped = (p: P) => <Tap44><View {...p} /></Tap44>;
  Wrapped.displayName = `Tap44(${View.displayName ?? View.name})`;
  return Wrapped;
}
