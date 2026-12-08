"use client";

import { useMemo, useState } from "react";
import finderData from "@/lib/datasets/wheel-finder.json";

type FinderRow = {
  name: string;
  url: string;
  ads?: string;
  share?: string;
  pricing?: string;
  notes: string;
  observedAt: string;
  sourceUrl: string;
};

const ROWS = finderData.records as FinderRow[];

const SELECTS = [
  {
    id: "ads",
    label: "Ads while I spin",
    options: [
      { value: "any", label: "No preference" },
      { value: "none", label: "No ads or pop-ups" },
    ],
  },
  {
    id: "share",
    label: "Sharing",
    options: [
      { value: "any", label: "No preference" },
      { value: "link", label: "Share by link without an account" },
    ],
  },
  {
    id: "paid",
    label: "Pricing",
    options: [
      { value: "any", label: "No preference" },
      { value: "free-core", label: "Core tool free" },
      { value: "paid-tiers", label: "Has paid tiers" },
    ],
  },
] as const;

type FilterId = (typeof SELECTS)[number]["id"];

/** [data-capability="tool-finder"] — three requirement filters over the site's own
 * comparison dataset; every row carries its observation date and source link. */
export function ToolFinder() {
  const [filters, setFilters] = useState<Record<FilterId, string>>({
    ads: "any",
    share: "any",
    paid: "any",
  });

  const matches = useMemo(
    () =>
      ROWS.filter((row) =>
        SELECTS.every((s) => {
          const want = filters[s.id];
          return want === "any" ? true : row[s.id] === want;
        }),
      ),
    [filters],
  );

  return (
    <section className="toolcard finder" id="finder" data-tool="tool-finder" data-capability="tool-finder" data-operation="filter" data-state={matches.length > 0 ? "success" : "idle"} aria-labelledby="finder-heading">
      <h2 id="finder-heading">Find your wheel</h2>
      <div className="toolgrid findergrid">
        {SELECTS.map((s) => (
          <div className="field" key={s.id}>
            <label htmlFor={`finder-${s.id}`}>{s.label}</label>
            <select
              id={`finder-${s.id}`}
              data-tool-input={s.id}
              value={filters[s.id]}
              onChange={(e) => setFilters((f) => ({ ...f, [s.id]: e.target.value }))}
            >
              {s.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <div data-tool-output data-state={matches.length > 0 ? "result" : "empty"}>
        <p className="countbadge resultbadge">
          Matching tools ({matches.length})
        </p>
        {matches.length > 0 ? (
          <ul className="finderlist">
            {matches.map((r) => (
              <li key={r.name}>
                <a href={r.url}>{r.name}</a>
                <span className="findernote">{r.notes}</span>
                <span className="findermeta">
                  Observed {r.observedAt} ·{" "}
                  <a href={r.sourceUrl}>{r.sourceUrl === "/" ? "this site" : new URL(r.sourceUrl).hostname}</a>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="countbadge">
            No tool in the comparison meets every ticked requirement yet — loosen one filter and try again.
          </p>
        )}
      </div>
      <p className="countbadge">The comparison ships with this page; nothing about your choices leaves your browser.</p>
    </section>
  );
}

export default ToolFinder;
