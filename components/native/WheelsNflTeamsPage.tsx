import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheels-nfl-teams.json";

/**
 * /wheels/nfl-teams/ — preset NFL teams wheel. The roster below is exactly
 * what the copy's "The full 32-team roster" section names, all 32 teams in
 * division order, so the page never promises an entry the tool does not have.
 */
const NFL_ROSTER = [
  "Buffalo Bills",
  "Miami Dolphins",
  "New England Patriots",
  "New York Jets",
  "Baltimore Ravens",
  "Cincinnati Bengals",
  "Cleveland Browns",
  "Pittsburgh Steelers",
  "Houston Texans",
  "Indianapolis Colts",
  "Jacksonville Jaguars",
  "Tennessee Titans",
  "Denver Broncos",
  "Kansas City Chiefs",
  "Las Vegas Raiders",
  "Los Angeles Chargers",
  "Dallas Cowboys",
  "New York Giants",
  "Philadelphia Eagles",
  "Washington Commanders",
  "Chicago Bears",
  "Detroit Lions",
  "Green Bay Packers",
  "Minnesota Vikings",
  "Atlanta Falcons",
  "Carolina Panthers",
  "New Orleans Saints",
  "Tampa Bay Buccaneers",
  "Arizona Cardinals",
  "Los Angeles Rams",
  "San Francisco 49ers",
  "Seattle Seahawks",
].join("\n");

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsNflTeamsPage() {
  const lastModified = findRoute("/wheels/nfl-teams/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheels-nfl-teams" updated={updated}>
      <WheelTool
        toolId="wheels-nfl-teams"
        strings={WHEEL_STRINGS}
        modes={["entries"]}
        defaultMode="entries"
        defaultEntries={NFL_ROSTER}
      />
    </PresetPageBody>
  );
}
