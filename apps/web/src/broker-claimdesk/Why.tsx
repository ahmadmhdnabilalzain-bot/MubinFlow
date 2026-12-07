import type { ReactNode } from "react";
import { Drawer } from "../ui/Drawer";
import type { Say, WordKey } from "./words";

/** "Why this figure": a drawer of plain lines (the inputs, the rule and
 * the arithmetic), each already worded. */
export function WhyDrawer(p: { say: Say; open: boolean; onClose(): void;
  title: WordKey; lede?: WordKey; lines: readonly ReactNode[] }) {
  return (
    <Drawer open={p.open} onClose={p.onClose} title={p.say(p.title)}
      {...(p.lede === undefined ? {} : { lede: p.say(p.lede) })}>
      <ol>
        {p.lines.map((l, i) => <li key={i}>{l}</li>)}
      </ol>
    </Drawer>
  );
}
