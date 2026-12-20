"use client";

import { useEffect, useState } from "react";
import { parseEntries, pickIndex } from "@/lib/wheel-engine";

/** The default six-entry wheel the homepage opens with — the record below is
 * drawn from exactly these entries, so anyone can reproduce it. */
const RECORD_ENTRIES = "Maya\nLeo\nPriya\nSam\nAisha\nDiego";
const SPIN_COUNT = 30;

const RECORD_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * The citable direct answer for "spin the wheel", right after the hero, plus
 * a real spin record: every page load draws 30 fresh spins with the same
 * crypto-random engine the tool above uses, so the published sequence is
 * genuinely produced by the wheel, never written by hand.
 */
export function SpinRecord() {
  const [spins, setSpins] = useState<string[] | null>(null);
  const [drawnOn, setDrawnOn] = useState<{ iso: string; label: string } | null>(null);

  useEffect(() => {
    const entries = parseEntries(RECORD_ENTRIES);
    const results: string[] = [];
    for (let i = 0; i < SPIN_COUNT; i++) {
      results.push(entries[pickIndex(entries)].label);
    }
    setSpins(results);
    const now = new Date();
    setDrawnOn({ iso: now.toISOString().slice(0, 10), label: RECORD_FORMAT.format(now) });
  }, []);

  const tally = spins
    ? Object.entries(
        spins.reduce<Record<string, number>>((acc, label) => {
          acc[label] = (acc[label] ?? 0) + 1;
          return acc;
        }, {}),
      )
    : null;

  return (
    <section className="notes" id="direct-answer" aria-labelledby="home-direct-answer">
      <h2 id="home-direct-answer">What is spin the wheel?</h2>
      <p className="direct-answer">
        Spin the wheel means letting a spinning wheel decide for you: load your options, tap to spin, and the slice
        the pointer lands on is the random result.
      </p>
      <h3 id="home-spin-record">A real spin record: 30 spins, drawn live</h3>
      {spins && drawnOn && tally ? (
        <>
          <p className="notes-lede">
            Recorded <time dateTime={drawnOn.iso}>{drawnOn.label}</time>: {SPIN_COUNT} consecutive spins of the
            six-entry wheel this page opens with — Maya, Leo, Priya, Sam, Aisha and Diego — every spin drawn by the
            same crypto-random engine the wheel above runs. This record is produced by the wheel itself, not written
            by hand.
          </p>
          <p data-spin-seq>
            <strong>Spin by spin:</strong> {spins.join(", ")}.
          </p>
          <div className="tablewrap">
            <p className="tbl-caption">Tally of the run — each of the 6 entries expects 5 of {SPIN_COUNT}</p>
            <table className="datatable">
              <thead>
                <tr>
                  <th scope="col">Entry</th>
                  <th scope="col">Wins of {SPIN_COUNT}</th>
                  <th scope="col">Expected</th>
                </tr>
              </thead>
              <tbody>
                {tally.map(([label, count]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{count}</td>
                    <td>5</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="countbadge">
            Anyone can reproduce this: load the same six names in the wheel above and spin it {SPIN_COUNT} times.
            Your sequence will not match the one here — every spin draws fresh randomness from crypto.getRandomValues,
            so no two runs share a sequence.
          </p>
        </>
      ) : (
        <p className="notes-lede" data-spin-record-pending>
          Drawing {SPIN_COUNT} real spins with the wheel engine…
        </p>
      )}
    </section>
  );
}
