import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-chores.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsChoresPage() {
  const lastModified = findRoute("/wheels/chores/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-chores" updated={updated}>
      <WheelTool toolId="wheel-chores" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Sweep the floor\nDo the dishes\nTake out the trash\nDo the laundry\nVacuum\nWalk the dog\nTidy your room"} />
    </PresetPageBody>
  );
}
