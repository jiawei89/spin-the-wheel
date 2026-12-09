"use client";

import { useState } from "react";
import { randomInt } from "@/lib/wheel-engine";

// One crypto draw covers every whole number in [0, 2^32) exactly, so the
// widest range the tool can draw honestly is 4,294,967,296 numbers wide.
const MAX_SPAN = 0x100000000;

function fallbackCopy(text: string, done: () => void) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
    done();
  } catch {
    /* private mode without clipboard access: the number stays on screen */
  }
  document.body.removeChild(area);
}

/** /random-number-generator/'s tool: a range in, one crypto-random number out. */
export function NumberGeneratorTool() {
  const [minRaw, setMinRaw] = useState("1");
  const [maxRaw, setMaxRaw] = useState("100");
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const min = Number(minRaw);
  const max = Number(maxRaw);
  const derivedError =
    minRaw.trim() === "" || maxRaw.trim() === "" || !Number.isFinite(min) || !Number.isFinite(max)
      ? "Type a number in each box."
      : !Number.isInteger(min) || !Number.isInteger(max)
        ? "Whole numbers only — drop the decimals and draw again."
        : min > max
          ? "The minimum is greater than the maximum — swap the two boxes."
          : max - min + 1 > MAX_SPAN
            ? "That range is wider than one draw can cover — keep it within 4,294,967,296 numbers."
            : null;

  function generate() {
    setCopied(false);
    if (derivedError) {
      setResult(null);
      setError(derivedError);
      return;
    }
    setError(null);
    setResult(min + randomInt(max - min + 1));
  }

  function copy() {
    if (result === null) return;
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(String(result)).then(done, () => fallbackCopy(String(result), done));
    } else {
      fallbackCopy(String(result), done);
    }
  }

  return (
    <div
      className="toolcard"
      data-tool="number-generator"
      data-tool-id="number-generator"
      data-capability="number-generator"
      data-operation="generate"
      data-state={error ? "error" : result !== null ? "success" : "idle"}
    >
      <div className="toolgrid">
        <div className="field field-narrow">
          <label htmlFor="rng-min">Smallest number</label>
          <input
            id="rng-min"
            data-tool-input="min"
            type="number"
            value={minRaw}
            onChange={(e) => setMinRaw(e.target.value)}
          />
        </div>
        <div className="field field-narrow">
          <label htmlFor="rng-max">Largest number</label>
          <input
            id="rng-max"
            data-tool-input="max"
            type="number"
            value={maxRaw}
            onChange={(e) => setMaxRaw(e.target.value)}
          />
          <button className="btn-primary genbtn" data-tool-primary onClick={generate}>
            Generate number
          </button>
        </div>
      </div>

      {error ? (
        <p className="countbadge tool-error" role="alert" data-tool-output data-state="error">
          {error}
        </p>
      ) : result !== null ? (
        <div className="teamsbox" data-tool-output data-state="success">
          <p className="countbadge resultbadge">
            Drawn in your browser from {min} to {max}, just now:
          </p>
          <strong className="rng-number" data-number>
            {result}
          </strong>
          <button className="btn-quiet" data-copy onClick={copy}>
            {copied ? "Copied" : "Copy number"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
