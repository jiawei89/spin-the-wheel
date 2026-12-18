import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-what-to-eat.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsWhatToEatPage() {
  const lastModified = findRoute("/wheels/what-to-eat/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-what-to-eat" updated={updated}>
      <WheelTool toolId="wheel-what-to-eat" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"Pizza\nSushi\nTacos\nBurgers\nSalad\nNoodles\nCurry\nRamen"} />
    </PresetPageBody>
  );
}
