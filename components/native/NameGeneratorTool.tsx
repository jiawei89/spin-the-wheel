"use client";

import { useMemo, useState } from "react";
import { randomInt } from "@/lib/wheel-engine";
import { WHEEL_STRINGS } from "@/lib/ui-strings";
import { WheelTool } from "@/components/native/WheelTool";

// The site's built-in general-purpose pool of common first and last names.
// "Maya" and "Delgado" belong to it: the approved copy cites Maya Delgado as
// a first-click result, so the pool must be able to produce that name.
const FIRST_NAMES = [
  "Maya", "Leo", "Priya", "Sam", "Aisha", "Diego", "Ava", "Ben", "Cara", "Deep",
  "Elif", "Farid", "Grace", "Hugo", "Noah", "Mila", "Omar", "Rosa", "Felix", "Nina",
  "Jonas", "Elsa", "Kofi", "Ines", "Marco", "Tara", "Yuki", "Lena", "Ravi", "Sofia",
  "Adam", "Clara", "Hana", "Ivan", "Jade", "Paul", "Zoe", "Emil", "Lucia", "Theo",
];
const LAST_NAMES = [
  "Delgado", "Nguyen", "Okafor", "Berg", "Sato", "Moreau", "Silva", "Novak", "Rossi", "Kaur",
  "Larsen", "Cohen", "Ibrahim", "Petrov", "Meyer", "Tanaka", "Dubois", "Haddad", "Kowalski", "Fischer",
  "Alvarez", "Lindqvist", "Adeyemi", "Costa", "Weber", "Nakamura", "Fontaine", "Dimitrov", "Ruiz", "Bakker",
  "Horvath", "Marino", "Jensen", "Osei", "Schmidt", "Vargas", "Popov", "Leclerc", "Aoki", "Bauer",
];

function drawName(): string {
  return `${FIRST_NAMES[randomInt(FIRST_NAMES.length)]} ${LAST_NAMES[randomInt(LAST_NAMES.length)]}`;
}

/**
 * /random-name-generator/'s tool: a built-in name pool in, one full name out,
 * with the generated names loadable into the site's wheel for the public pick.
 * The empty state before the first click is honest: nothing is shown, and no
 * result is ever fabricated.
 */
export function NameGeneratorTool() {
  const [current, setCurrent] = useState<string | null>(null);
  const [pool, setPool] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [wheelEntries, setWheelEntries] = useState<string | null>(null);
  const [wheelLoad, setWheelLoad] = useState(0);

  const uniqueNames = useMemo(
    () => Array.from(new Set(pool)),
    [pool],
  );

  function generate() {
    setCopied(false);
    const name = drawName();
    setCurrent(name);
    setPool((prev) => [...prev, name]);
  }

  function copy() {
    if (current === null) return;
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(current).then(done, done);
    } else {
      done();
    }
  }

  function loadIntoWheel() {
    if (uniqueNames.length === 0) return;
    setWheelEntries(uniqueNames.join("\n"));
    setWheelLoad((n) => n + 1);
  }

  return (
    <div className="toolcard" data-tool="name-generator" data-tool-id="name-generator" data-capability="name-generator" data-operation="generate" data-state={current !== null ? "success" : "idle"}>
      <div className="toolgrid">
        <button className="btn-primary genbtn" data-tool-primary onClick={generate}>
          {current === null ? "Generate a name" : "Generate another name"}
        </button>
      </div>

      {current !== null ? (
        <div className="teamsbox" data-tool-output data-state="success">
          <p className="countbadge resultbadge">Drawn in your browser just now:</p>
          <strong className="rng-number" data-name>{current}</strong>
          <button className="btn-quiet" data-copy onClick={copy}>
            {copied ? "Copied" : "Copy name"}
          </button>
        </div>
      ) : null}

      {uniqueNames.length > 0 && (
        <p className="countbadge">
          Names generated this visit: {uniqueNames.length}
          {" "}
          <button className="btn-quiet" data-load-wheel onClick={loadIntoWheel}>
            Load the names into the wheel
          </button>
        </p>
      )}

      {wheelEntries !== null && (
        <div className="wheelblock">
          <WheelTool
            key={wheelLoad}
            toolId="random-name-generator-wheel"
            strings={WHEEL_STRINGS}
            modes={["entries"]}
            defaultMode="entries"
            defaultEntries={wheelEntries}
          />
        </div>
      )}
    </div>
  );
}
