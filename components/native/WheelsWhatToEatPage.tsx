import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-what-to-eat.json";

export default function WheelsWhatToEatPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-what-to-eat">
      <WheelTool toolId="wheel-what-to-eat" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Pizza\nSushi\nTacos\nBurgers\nSalad\nNoodles\nCurry\nRamen"} />
    </PresetPageBody>
  );
}
