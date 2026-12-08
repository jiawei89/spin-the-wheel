import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-prize-draw.json";

export default function WheelsPrizeDrawPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-prize-draw">
      <WheelTool toolId="wheel-prize-draw" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Maya\nLeo\nPriya\nSam\nAisha\nDiego"} />
    </PresetPageBody>
  );
}
