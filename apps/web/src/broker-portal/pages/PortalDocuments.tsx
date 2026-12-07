import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { DownloadPdf } from "../../pdf";
import type { OnPortalAction } from "../actions";
import { sampleDoc } from "../docs";
import { Day, Empty, PortalPage } from "../parts";
import type { ClientScope, PortalDocument } from "../scope";
import s from "../portal.module.css";

/** What I may download: certificates, policy schedules, my own ID and
 * vehicle papers. Invoices are on the Payments page. */
const GROUPS: readonly { title: string;
  kinds: readonly PortalDocument["kind"][] }[] = [
  { title: "Certificates", kinds: ["certificate"] },
  { title: "Policy schedules", kinds: ["policy_schedule"] },
  { title: "My papers", kinds: ["emirates_id", "licence",
    "registration_card"] },
];

export function PortalDocuments(p: { scope: ClientScope;
  onAction?: OnPortalAction }) {
  const sc = p.scope;
  return (
    <PortalPage title="Documents"
      lede="Your certificates and policy papers. Sample files.">
      {GROUPS.map((g) => {
        const docs = sc.documents.filter((d) => g.kinds.includes(d.kind));
        return (
          <section key={g.title} className={s.stack}
            aria-label={g.title}>
            <SectionHeader title={g.title} count={docs.length} />
            {docs.length === 0 && <Empty>Nothing here yet.</Empty>}
            <ul className={s.list}>
              {docs.map((d) => (
                <li key={d.id}>
                  <Card container pad="md">
                    <div className={s.item}>
                      <span className={s.title}>{d.title}</span>
                      {d.issuedOn && <span className={s.sub}>Issued{" "}
                        <Day iso={d.issuedOn} /></span>}
                      {d.expiresOn && <span className={s.sub}>Valid until{" "}
                        <Day iso={d.expiresOn} /></span>}
                      <DownloadPdf doc={() => sampleDoc(d, sc)}
                        filename={d.fileName}
                        onRun={() => p.onAction?.({
                          type: "portal-document-download",
                          documentId: d.id })} />
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </PortalPage>
  );
}
