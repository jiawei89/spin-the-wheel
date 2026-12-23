import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheels-color-wheel-picker.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

// /wheels/color-wheel-picker/ — color wheel picker preset. The wheel opens
// with the ten colors the approved copy names, each slice labelled with its
// name, so the page never promises a slice the tool does not have.
export default function WheelsColorWheelPickerPage() {
  const lastModified = findRoute("/wheels/color-wheel-picker/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-color" updated={updated}>
      <WheelTool
        toolId="wheel-color"
        strings={WHEEL_STRINGS}
        modes={["entries"]}
        defaultMode="entries"
        defaultEntries={"Red\nBlue\nGreen\nYellow\nOrange\nPurple\nPink\nBlack\nWhite\nBrown"}
      />
    </PresetPageBody>
  );
}
