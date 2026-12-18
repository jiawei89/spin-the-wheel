import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheels-animal.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

// /wheels/animal/ — animal wheel spinner preset. The wheel opens with the ten
// animals the approved copy names, so the page never promises a slice the
// tool does not have.
export default function WheelsAnimalPage() {
  const lastModified = findRoute("/wheels/animal/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-animal" updated={updated}>
      <WheelTool
        toolId="wheel-animal"
        strings={WHEEL_STRINGS}
        modes={["entries"]}
        defaultMode="entries"
        defaultEntries={"Cat\nDog\nElephant\nTiger\nPanda\nDolphin\nLion\nPenguin\nKangaroo\nOwl"}
      />
    </PresetPageBody>
  );
}
