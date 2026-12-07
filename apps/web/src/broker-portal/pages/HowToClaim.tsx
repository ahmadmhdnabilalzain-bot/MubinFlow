import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import s from "../portal.module.css";

/**
 * How to claim and how to ask for pre-authorisation, for a medical policy.
 * A plain guide with the places to go in this app. Fictional and
 * simulated: it names no insurer's rules and promises no outcome.
 */
const STEPS: readonly { id: string; head: string; text: string;
  href: string; go: string }[] = [
  { id: "direct", head: "At a direct billing place",
    text: "Show your member card at a hospital, clinic or pharmacy " +
      "marked direct billing in My network. The insurer settles with " +
      "the place. You pay only your co-pay and any deductible.",
    href: "#/client/cover", go: "See the network" },
  { id: "claim", head: "Anywhere else: pay, then claim back",
    text: "Pay the bill, then start a claim under Claims, choose " +
      "Medical bill, name the member and the treatment date, and add " +
      "the bill. Your account handler follows it with the insurer.",
    href: "#/client/claims", go: "Start a claim" },
  { id: "pre", head: "Before planned treatment: ask for pre-authorisation",
    text: "Some treatment needs the insurer's agreement first, for " +
      "example an operation, a scan or a stay in hospital. Message " +
      "your account handler before the treatment with the member, the " +
      "treatment and the date. The insurer's answer comes back as a " +
      "separate step. Until then the treatment is not agreed.",
    href: "#/client/messages", go: "Message your handler" },
];

const TITLE = "How to claim and ask for pre-authorisation";
const SUB = "Demo: the insurer and administrator are samples.";

export function HowToClaim() {
  return (
    <section aria-labelledby="pt-how" className={s.stack}
      data-testid="how-to-claim">
      <SectionHeader id="pt-how" title={TITLE} sub={SUB} />
      <Card informational pad="md">
        <ol className={s.list}>
          {STEPS.map((x) => (
            <li key={x.id} className={s.item}>
              <span className={s.title}>{x.head}</span>
              <span>{x.text}</span>
              <a href={x.href}>{x.go}</a>
            </li>))}
        </ol>
      </Card>
    </section>);
}
