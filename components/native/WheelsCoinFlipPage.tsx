import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-coin-flip.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsCoinFlipPage() {
  const lastModified = findRoute("/wheels/coin-flip/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-coin-flip" updated={updated}>
      <WheelTool toolId="wheel-coin-flip" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Heads\nTails"} />
    </PresetPageBody>
  );
}
