import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-dice-1-6.json";

export default function WheelsDice16Page() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-dice-1-6">
      <WheelTool toolId="number-wheel" strings={WHEEL_STRINGS} modes={null} defaultMode="range" defaultMin={1} defaultMax={6} />
    </PresetPageBody>
  );
}
