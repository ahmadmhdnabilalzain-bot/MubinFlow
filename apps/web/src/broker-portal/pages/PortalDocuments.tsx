import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { FileDocuments } from "../../broker-docread/FileDocuments";
import { PORTAL_KINDS } from "../../broker-docread/kinds";
import { DownloadPdf } from "../../pdf";
import type { OnPortalAction } from "../actions";
import { docFileName, sampleDoc } from "../docs";
import { Day, Empty, PortalPage } from "../parts";
import { certificateReady, type ClientScope, type PortalDocument }
  from "../scope";
import { useWords, type WordKey } from "../words";
import s from "../portal.module.css";

/** What I may download: certificates, policy schedules, my own ID and
 * vehicle papers. Invoices are on the Payments page. */
const GROUPS: readonly { title: WordKey;
  kinds: readonly PortalDocument["kind"][] }[] = [
  { title: "docs.certificates", kinds: ["certificate"] },
  { title: "docs.schedules", kinds: ["policy_schedule"] },
  { title: "docs.papers", kinds: ["emirates_id", "licence",
    "registration_card"] },
];

export function PortalDocuments(p: { scope: ClientScope;
  onAction?: OnPortalAction }) {
  const sc = p.scope;
  const say = useWords();
  return (
    <PortalPage title={say("docs.title")}
      lede={say("docs.lede")}>
      <section className={s.stack} aria-label={say("docs.add")}>
        <SectionHeader title={say("docs.add")} />
        <FileDocuments clientId={sc.headId} kinds={PORTAL_KINDS}
          purpose="other" />
      </section>
      {GROUPS.map((g) => {
        const docs = sc.documents.filter((d) => g.kinds.includes(d.kind));
        return (
          <section key={g.title} className={s.stack}
            aria-label={say(g.title)}>
            <SectionHeader title={say(g.title)} count={docs.length} />
            {docs.length === 0 && <Empty>{say("docs.none")}</Empty>}
            <ul className={s.list}>
              {docs.map((d) => (
                <li key={d.id}>
                  <Card container pad="md">
                    <div className={s.item}>
                      <span className={s.title}>{d.title}</span>
                      <span className={s.sub}>{say("docs.holder")}{" "}
                        {d.holder}</span>
                      {d.issuedOn && <span className={s.sub}>
                        {say("docs.issued")} <Day iso={d.issuedOn} />
                      </span>}
                      {d.expiresOn && <span className={s.sub}>
                        {say("docs.valid")} <Day iso={d.expiresOn} />
                      </span>}
                      {d.kind === "certificate" && d.policyId !== undefined
                        && !certificateReady(sc, d.policyId) ? (
                          <span className={s.note}>
                            {say("docs.certWait")}</span>) : (
                      <DownloadPdf doc={() => sampleDoc(d, sc)}
                        filename={docFileName(d, sc)}
                        onRun={() => p.onAction?.({
                          type: "portal-document-download",
                          documentId: d.id })} />)}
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
