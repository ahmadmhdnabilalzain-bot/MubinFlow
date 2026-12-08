import type { ReactNode } from "react";
import s from "./templates.module.css";

/**
 * The page frame every screen template uses (one column, the page
 * gutter, the head's rhythm), for a page that is not one of the
 * templates: a record page with its own cards. Without it the title
 * and cards touch the sidebar and the screen edge.
 */
export function Page(p: { children: ReactNode }) {
  return <div className={s.page}>{p.children}</div>;
}
