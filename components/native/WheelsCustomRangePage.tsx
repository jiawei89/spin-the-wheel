import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-custom-range.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsCustomRangePage() {
  const lastModified = findRoute("/wheels/custom-range/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-custom-range" updated={updated}>
      <WheelTool toolId="number-wheel" strings={WHEEL_STRINGS} modes={["range"]} defaultMode="range" defaultMin={1} defaultMax={100} />
    </PresetPageBody>
  );
}
