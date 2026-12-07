import { Empty } from "../ui/templates";
import { say } from "./words";

/** A reference that names no company with group medical. */
export function Missing() {
  return <Empty title={say("unknown")} />;
}
