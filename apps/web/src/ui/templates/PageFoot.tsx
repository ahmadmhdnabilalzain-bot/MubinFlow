import { useLocale } from "../../i18n/LocaleProvider";
import { tenantConfig } from "../../tenant/tenant";
import s from "./templates.module.css";

/**
 * The page's one sources line, quiet, at the foot: provenance lives
 * here, never in body copy, letters or anything a third party gets.
 * `extra` goes before it (a row count, a scope). A broker company reads
 * only "Fictional demo data.": no line about rules.
 */
export function PageFoot(p: { extra?: string | undefined;
  className?: string | undefined }) {
  const { t } = useLocale();
  return (
    <footer className={`${s.foot} ${p.className ?? ""}`}
      data-page-foot="">
      {p.extra !== undefined && <span>{p.extra}</span>}
      <span>{t(tenantConfig().sector.profile === "broker"
        ? "tpl.sourcesDemo" : "tpl.sources")}</span>
    </footer>
  );
}
