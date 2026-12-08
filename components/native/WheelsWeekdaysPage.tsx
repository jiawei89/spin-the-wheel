import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-weekdays.json";

export default function WheelsWeekdaysPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-weekdays">
      <WheelTool toolId="wheel-weekdays" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Monday\nTuesday\nWednesday\nThursday\nFriday\nSaturday\nSunday"} />
    </PresetPageBody>
  );
}
