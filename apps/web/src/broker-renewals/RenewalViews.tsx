import { useListLinks } from "../broker-links/useLinks";
import { W } from "./words";
import s from "./renewal-views.module.css";

/**
 * The two views of the one renewals place: the desk (policies grouped
 * by days to go) and the list the sales desk reads. One store, one
 * count; the same words on both pages, so a viewer sees they are one
 * thing. A view the seat may not open is left out; with no second view
 * there is no switch at all.
 */
export function RenewalViews(p: { at: "desk" | "list" }) {
  const link = useListLinks();
  const views = [
    { id: "desk", label: W.viewDesk, href: link("renewals") },
    { id: "list", label: W.viewList, href: link("pipeline-renewals") }]
    .filter((v) => v.href !== null);
  if (views.length < 2) return null;
  return (
    <nav className={s.views} aria-label={W.viewsLabel}>
      {views.map((v) => (
        <a key={v.id} href={v.href ?? undefined}
          aria-current={v.id === p.at ? "page" : undefined}>{v.label}</a>
      ))}
    </nav>
  );
}
