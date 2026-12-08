import { Page, PageHead } from "../ui/templates";
import { useBook } from "./hook";
import { W } from "./words";

/**
 * The ONE refusal page (broker edition, OB2): a salesperson who opens
 * a claim, quotation, policy, invoice, group or fleet that belongs to
 * another person's book reads "This <thing> is in <name>'s book. Ask the
 * sales team manager to reassign it." Nothing of the record is shown.
 */
export function BookRefusal(p: { thing: string; clientId: string | null;
  back: { label: string; href: string } }) {
  const { refusal } = useBook();
  return (
    <Page>
      <div data-testid="book-refusal">
        <PageHead title={W.notInBook}
          lede={refusal(p.clientId ?? "", p.thing)} back={p.back} />
      </div>
    </Page>
  );
}
