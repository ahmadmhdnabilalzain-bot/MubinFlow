import { defineModule } from "../kernel/define";

/**
 * The view of the broker edition's one route section, `#/broker/<page>/...`.
 * The section itself is declared by broker-compliance (the registry lets
 * one module own a section; the shell only draws it). It owns no data
 * and no page of its own: each broker module adds its pages in
 * its own folder (`broker-<name>/pages.tsx`, see BrokerView.tsx), so
 * builders never edit this folder. On for the broker sector only; a bank,
 * insurer or sme company gets the shared "not on for your company" page.
 */
export default defineModule({
  id: "broker-shell",
  title: "Broker pages",
  sectors: ["broker"],
});
