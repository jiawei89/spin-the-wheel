import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-numbers-1-10.json";

export default function WheelsNumbers110Page() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-numbers-1-10">
      <WheelTool toolId="number-wheel" strings={WHEEL_STRINGS} modes={null} defaultMode="range" defaultMin={1} defaultMax={10} />
    </PresetPageBody>
  );
}
