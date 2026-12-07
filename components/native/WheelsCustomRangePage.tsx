import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-custom-range.json";

export default function WheelsCustomRangePage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-custom-range">
      <WheelTool toolId="number-wheel" strings={WHEEL_STRINGS} modes={["range"]} defaultMode="range" defaultMin={1} defaultMax={100} />
    </PresetPageBody>
  );
}
