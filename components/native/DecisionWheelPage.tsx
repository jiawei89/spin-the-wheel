import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/decision-wheel.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/**
 * /decision-wheel/ — the site's own wheel as a decision preset: entries mode
 * locked, the four options the approved copy's example names preloaded and
 * editable, after-spin set to "remove the winner" so each spin eliminates one
 * option until a single answer is left. Approved copy below renders through
 * the shared preset page body, in the same family as the other preset pages.
 */
export default function DecisionWheelPage() {
  const lastModified = findRoute("/decision-wheel/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="decision-wheel" updated={updated}>
      <WheelTool
        toolId="decision-wheel"
        strings={WHEEL_STRINGS}
        modes={["entries"]}
        defaultMode="entries"
        defaultEntries={"Movie night\nBoard games\nTry that new ramen place\nStay in"}
        defaultAfterSpin="remove-winner"
      />
    </PresetPageBody>
  );
}
