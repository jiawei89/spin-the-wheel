import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/classroom-random-name-picker.json";

/**
 * Sample class roster the wheel ships preloaded with — editable, one name
 * per line, same names the approved copy's worked example walks through.
 */
const CLASSROOM_ROSTER = [
  "Amara",
  "Dev",
  "Sofia",
  "Marcus",
  "Priya",
  "Jonah",
  "Lena",
  "Tomás",
  "Ruby",
  "Kofi",
  "Ines",
  "Jack",
].join("\n");

/**
 * /classroom-random-name-picker/ — the site's own wheel as a classroom
 * preset: entries mode locked, roster preloaded and editable, after-spin
 * set to "remove the winner" so no student is called twice in one round.
 * Approved copy below renders through the shared preset page body.
 */
export default function ClassroomRandomNamePickerPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="classroom">
      <WheelTool
        toolId="classroom-random-name-picker"
        strings={WHEEL_STRINGS}
        modes={["entries"]}
        defaultMode="entries"
        defaultEntries={CLASSROOM_ROSTER}
        defaultAfterSpin="remove-winner"
      />
    </PresetPageBody>
  );
}
