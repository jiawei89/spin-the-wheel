import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheels-umamusume.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/**
 * /wheels/umamusume/ — preset character wheel. The roster in the copy's
 * "roster" section is exactly what the wheel ships loaded with, one name
 * per line, so the page never promises an entry the tool does not have.
 */
const UMAMUSUME_ROSTER = [
  "Special Week",
  "Silence Suzuka",
  "Tokai Teio",
  "El Condor Pasa",
  "Grass Wonder",
  "Fuji Kiseki",
  "Oguri Cap",
  "Mejiro McQueen",
  "Super Creek",
  "Symboli Rudolf",
  "Air Groove",
  "Gold Ship",
  "Vodka",
  "Daiwa Scarlet",
  "Fine Motion",
  "Taiki Shuttle",
  "Agnes Digital",
  "Curren Chan",
  "Sakura Bakushin O",
  "King Halo",
  "Haru Urara",
  "Smart Falcon",
  "Mayano Top Gun",
  "Biwa Hayahide",
  "Narita Brian",
].join("\n");

export default function WheelsUmamusumePage() {
  const lastModified = findRoute("/wheels/umamusume/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheels-umamusume" updated={updated}>
      <WheelTool
        toolId="wheels-umamusume"
        strings={WHEEL_STRINGS}
        modes={["entries"]}
        defaultMode="entries"
        defaultEntries={UMAMUSUME_ROSTER}
      />
    </PresetPageBody>
  );
}
