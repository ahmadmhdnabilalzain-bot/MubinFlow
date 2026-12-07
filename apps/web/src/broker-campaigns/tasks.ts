import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { sessionTask } from "../home/inbox/session-rows";
import type { TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";

/**
 * The handler's follow-up tasks from campaigns: one row per person who
 * started the form without buying, for the handler it was made for.
 * Titles hold a name and no phone, email or amount.
 */
export function campaignTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  return s.brokerFollowUps.filter((f) => !f.done && f.assignee === me)
    .map((f) => sessionTask(me, `broker-campaign-task:${f.id}`,
      `Follow up ${f.name}`, "Started a quote and did not buy", f.on,
      `#/broker-campaigns/${f.campaignId}`));
}
