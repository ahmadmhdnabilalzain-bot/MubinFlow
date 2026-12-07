/**
 * Broker content, DB5 (letters from authorities). The health insurance
 * regulator's letter is named neutrally for the broker ("The
 * regulator"): no authority name is written for a broker, and the
 * letter is not a finding. Keyed by letter id (wpe-gov-letters.ts).
 */
import { registerContent } from "../content-registry";

registerContent("broker", "gov.authority", { "gl-004": "The regulator" });
