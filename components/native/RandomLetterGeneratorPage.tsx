import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/random-letter-generator.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** /random-letter-generator/ — the wheel engine with an editable A–Z set loaded. Approved copy below. */
export default function RandomLetterGeneratorPage() {
  const lastModified = findRoute("/random-letter-generator/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody
      content={content}
      headingIdPrefix="rlg"
      updated={updated}
      tool={
        <WheelTool
          toolId="random-letter-generator"
          strings={WHEEL_STRINGS}
          modes={["entries"]}
          defaultMode="entries"
          defaultEntries={"A\nB\nC\nD\nE\nF\nG\nH\nI\nJ\nK\nL\nM\nN\nO\nP\nQ\nR\nS\nT\nU\nV\nW\nX\nY\nZ"}
        />
      }
    >
      {null}
    </PresetPageBody>
  );
}
