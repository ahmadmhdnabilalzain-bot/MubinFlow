import { defineModule } from "../kernel/define";

declare module "../demo/state" {
  interface SectionMap { "get-quote": true }
}

/**
 * The public quote journey's route (broker edition): `#/get-quote/...`
 * opens outside the shell, because the link is the access. On for the
 * broker sector only; a bank, insurer or SME company has no such page.
 */
export default defineModule({
  id: "broker-funnel",
  title: "Online quotes",
  sectors: ["broker"],
  sections: ["get-quote"],
});
