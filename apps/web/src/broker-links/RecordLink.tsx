import type { ReactNode } from "react";
import { useLinks, useListLinks } from "./useLinks";
import type { ListId, Ref } from "./targets";
import b from "../ui/button.module.css";
import s from "./links.module.css";

/**
 * A record's name as a link to its page when this seat may open it,
 * else the name alone: for a fact line, a heading lede or a table cell.
 */
export function RecordLink(p: { to: Ref; children: ReactNode }) {
  const href = useLinks()(p.to);
  return href === null ? <>{p.children}</>
    : <a className={s.link} href={href}>{p.children}</a>;
}

/** A link in an action row, drawn only when the seat may open it. */
export function ActionLink(p: { to: Ref; label: string; query?: string;
  /** Drawn as a 44 px button (the page's main action), not a link. */
  button?: "primary" | "secondary" }) {
  const href = useLinks()(p.to);
  return href === null ? null
    : <a className={p.button === undefined ? s.link
      : `${b.btn} ${b[p.button]}`}
    href={`${href}${p.query ?? ""}`}>{p.label}</a>;
}

/** Links to the lists behind a page's figures, each drawn only when the
 * seat may open that list. Draws nothing when the seat may open none. */
export function ListLinks(p: { label: string;
  items: readonly { id: ListId; text: string }[] }) {
  const href = useListLinks();
  const shown = p.items.map((i) => ({ ...i, to: href(i.id) }))
    .filter((i): i is typeof i & { to: string } => i.to !== null);
  if (shown.length === 0) return null;
  return (
    <nav className={s.bar} aria-label={p.label}>
      {shown.map((i) => <a key={i.id} className={s.link}
        href={i.to}>{i.text}</a>)}
    </nav>
  );
}
