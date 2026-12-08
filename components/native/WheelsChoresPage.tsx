import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-chores.json";

export default function WheelsChoresPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-chores">
      <WheelTool toolId="wheel-chores" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Sweep the floor\nDo the dishes\nTake out the trash\nDo the laundry\nVacuum\nWalk the dog\nTidy your room"} />
    </PresetPageBody>
  );
}
