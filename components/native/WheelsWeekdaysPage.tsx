import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-weekdays.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsWeekdaysPage() {
  const lastModified = findRoute("/wheels/weekdays/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-weekdays" updated={updated}>
      <WheelTool toolId="wheel-weekdays" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Monday\nTuesday\nWednesday\nThursday\nFriday\nSaturday\nSunday"} />
    </PresetPageBody>
  );
}
