import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-coin-flip.json";

export default function WheelsCoinFlipPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-coin-flip">
      <WheelTool toolId="wheel-coin-flip" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Heads\nTails"} />
    </PresetPageBody>
  );
}
