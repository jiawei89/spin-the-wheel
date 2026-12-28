import { findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";
import { PresetPageBody } from "@/components/site/PresetPage";
import content from "@/content/random-country-generator.json";

/**
 * /random-country-generator/ — preset countries wheel. The copy promises a
 * wheel "already loaded with country names", so the list below is real,
 * independent countries across every inhabited continent (alphabetical,
 * Peru included for the copy's worked quiz example), and the same editor
 * that fits every other preset page lets the reader trim or extend it.
 */
const COUNTRIES = [
  "Argentina",
  "Australia",
  "Austria",
  "Belgium",
  "Brazil",
  "Canada",
  "Chile",
  "China",
  "Colombia",
  "Croatia",
  "Czechia",
  "Denmark",
  "Egypt",
  "Ethiopia",
  "Finland",
  "France",
  "Germany",
  "Ghana",
  "Greece",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Ireland",
  "Israel",
  "Italy",
  "Japan",
  "Kenya",
  "Mexico",
  "Morocco",
  "Netherlands",
  "New Zealand",
  "Nigeria",
  "Norway",
  "Pakistan",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Saudi Arabia",
  "Singapore",
  "South Africa",
  "South Korea",
  "Spain",
  "Sweden",
  "Switzerland",
  "Thailand",
  "Turkey",
  "Ukraine",
  "Vietnam",
].join("\n");

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function RandomCountryGeneratorPage() {
  const lastModified = findRoute("/random-country-generator/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <PresetPageBody
      content={content}
      headingIdPrefix="rcg"
      updated={updated}
      tool={
        <WheelTool
          toolId="random-country-generator"
          strings={WHEEL_STRINGS}
          modes={["entries"]}
          defaultMode="entries"
          defaultEntries={COUNTRIES}
        />
      }
    >
      {null}
    </PresetPageBody>
  );
}
