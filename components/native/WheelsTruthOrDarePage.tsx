import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-truth-or-dare.json";

export default function WheelsTruthOrDarePage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-truth-or-dare">
      <WheelTool toolId="wheel-truth-or-dare" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Truth\nDare"} />
    </PresetPageBody>
  );
}
