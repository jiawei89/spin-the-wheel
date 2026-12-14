import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheels-animal.json";

// /wheels/animal/ — animal wheel spinner preset. The wheel opens with the ten
// animals the approved copy names, so the page never promises a slice the
// tool does not have.
export default function WheelsAnimalPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-animal">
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
