import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig, findRoute } from "@/lib/site-config";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool, type WheelPreset } from "@/components/native/WheelTool";
import { ToolFinder } from "@/components/native/ToolFinder";
import { richCopy } from "@/components/site/RichCopy";
import { ContentSections } from "@/components/site/ContentSections";
import { SpinRecord } from "@/components/site/SpinRecord";
import content from "@/content/home.json";

const UPDATED_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

const HOME_PRESETS: WheelPreset[] = [
  { id: "yes-no", label: "Yes / No", mode: "entries", entries: "Yes\nNo" },
  { id: "dice", label: "Dice 1–6", mode: "range", min: 1, max: 6 },
  { id: "coin", label: "Coin flip", mode: "entries", entries: "Heads\nTails" },
  { id: "letters", label: "Letters A–Z", mode: "entries", entries: "A\nB\nC\nD\nE\nF\nG\nH\nI\nJ\nK\nL\nM\nN\nO\nP\nQ\nR\nS\nT\nU\nV\nW\nX\nY\nZ" },
  { id: "food", label: "What to eat", mode: "entries", entries: "Pizza\nSushi\nTacos\nBurgers\nSalad\nNoodles" },
];

/** / — the wheel spinner on the first screen, the site's approved copy below it. */
export default function HomePage() {
  const config = siteConfig;
  const lastModified = findRoute("/")?.lastModified;
  const updated = lastModified
    ? { iso: lastModified, label: UPDATED_FORMAT.format(new Date(lastModified)) }
    : null;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="wrap">
          <section className="hero">
            <h1>{content.h1}</h1>
          </section>

          <div id="tool">
            <WheelTool
              toolId="wheel-spinner"
              strings={WHEEL_STRINGS}
              presets={HOME_PRESETS}
              defaultEntries={"Maya\nLeo\nPriya\nSam\nAisha\nDiego"}
            />
          </div>

          <p className="lead under-tool">{richCopy(content.heroText)}</p>

          {updated && (
            <p className="page-updated">
              Last updated:{" "}
              <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}

          <SpinRecord />

          <ToolFinder />

          <ContentSections
            sections={content.sections}
            headingIdPrefix="home"
            faq={content.faq}
            closing={
              <section className="closing" aria-labelledby="home-closing">
                <h2 id="home-closing">Ready when you are</h2>
                <p>
                  Type your options, press Spin, and let the wheel make the call — free, no account, right here.
                </p>
                <a className="btn-primary closingbtn" href="#tool">
                  Spin the wheel now
                </a>
              </section>
            }
          />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
