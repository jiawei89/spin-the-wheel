import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-dice-1-6.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function WheelsDice16Page() {
  const lastModified = findRoute("/wheels/dice-1-6/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-dice-1-6" updated={updated}>
      <WheelTool toolId="number-wheel" strings={WHEEL_STRINGS} modes={null} defaultMode="range" defaultMin={1} defaultMax={6} />
    </PresetPageBody>
  );
}
