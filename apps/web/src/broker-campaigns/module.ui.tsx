import { defineUi } from "../kernel/ui";
import { useDemo } from "../demo/state";
import { sectionOn } from "../tenant/modules";
import { NotOn } from "../tenant/NotOn";
import { SEATS } from "./areas";
import { CampaignList } from "./CampaignList";
import { CampaignResults } from "./CampaignResults";
import { NewCampaign } from "./NewCampaign";
import { EN } from "./words";

/**
 * The views of section `broker-campaigns`: the list, `new` and one
 * campaign's results (`<id>`). A company that has not switched the
 * module on gets the plain "not on" page, and a seat that does not run
 * campaigns is told so (the link is only in the principal's and the
 * sales manager's menus, but a typed address is checked too).
 */
export function BrokerCampaigns(p: { rest: string[] }) {
  const { state } = useDemo();
  if (!sectionOn("broker-campaigns")) return <NotOn title={EN.title} />;
  if (!SEATS.includes(state.role)) return <NotOn title={EN.notYourSeat} />;
  const [head] = p.rest;
  if (head === "new") return <NewCampaign />;
  if (head !== undefined && head !== "") return <CampaignResults id={head} />;
  return <CampaignList />;
}

export default defineUi({
  id: "broker-campaigns",
  views: () => ({ "broker-campaigns": BrokerCampaigns }),
});
