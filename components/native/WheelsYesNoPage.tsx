import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-yes-no.json";

export default function WheelsYesNoPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-yes-no">
      <WheelTool toolId="wheel-yes-no" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Yes\nNo"} />
    </PresetPageBody>
  );
}
