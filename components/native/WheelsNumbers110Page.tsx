import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-numbers-1-10.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsNumbers110Page() {
  const lastModified = findRoute("/wheels/numbers-1-10/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-numbers-1-10" updated={updated}>
      <WheelTool toolId="number-wheel" strings={WHEEL_STRINGS} modes={null} defaultMode="range" defaultMin={1} defaultMax={10} />
    </PresetPageBody>
  );
}
