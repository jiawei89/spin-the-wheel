import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/wheel-letters.json";

export default function WheelsLettersPage() {
  return (
    <PresetPageBody content={content} headingIdPrefix="wheel-letters">
      <WheelTool toolId="wheel-letters" strings={WHEEL_STRINGS} modes={["entries"]} defaultMode="entries" defaultEntries={"A\nB\nC\nD\nE\nF\nG\nH\nI\nJ\nK\nL\nM\nN\nO\nP\nQ\nR\nS\nT\nU\nV\nW\nX\nY\nZ"} />
    </PresetPageBody>
  );
}
