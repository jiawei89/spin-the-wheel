import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-prize-draw.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsPrizeDrawPage() {
  const lastModified = findRoute("/wheels/prize-draw/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-prize-draw" updated={updated}>
      <WheelTool toolId="wheel-prize-draw" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Maya\nLeo\nPriya\nSam\nAisha\nDiego"} />
    </PresetPageBody>
  );
}
