"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TEAM_STRINGS, type TeamStringsType, formatMessage } from "@/lib/ui-strings";

/** Cryptographically random Fisher–Yates shuffle of an index list. */
function shuffledIndices(n: number): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const rand = new Uint32Array(1);
    crypto.getRandomValues(rand);
    const j = rand[0] % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

export function TeamGeneratorTool({ strings = TEAM_STRINGS }: { strings?: TeamStringsType }) {
  const s = strings;
  const [namesRaw, setNamesRaw] = useState("Ava\nBen\nCara\nDan\nEli\nFay");
  const [teamsRaw, setTeamsRaw] = useState("2");
  const [draw, setDraw] = useState<{ team: number; name: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const names = useMemo(
    () =>
      namesRaw
        .split("\n")
        .map((n) => n.trim())
        .filter(Boolean),
    [namesRaw],
  );

  const teamCount = parseInt(teamsRaw, 10);
  /** Derived, not click-set: an invalid team count shows its error as soon as it is typed. */
  const derivedError = Number.isFinite(teamCount) && teamCount < 1 ? s.errorTeamsFew : null;
  const shownError = derivedError ?? error;

  function generate() {
    if (shownError) {
      setDraw(null);
      return;
    }
    if (!Number.isFinite(teamCount) || teamCount < 1) {
      setError(s.errorTeamsFew);
      setDraw(null);
      return;
    }
    if (names.length === 0) {
      setError(s.errorTeamsEmpty);
      setDraw(null);
      return;
    }
    setError(null);
    const order = shuffledIndices(names.length);
    const assigned = order.map((originalIdx, pos) => ({ team: pos % teamCount, name: names[originalIdx] }));
    setDraw(assigned);
  }

  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Pre-hydration skeleton: reveal the real (SSR-rendered) fields once React is live.
    cardRef.current?.setAttribute("data-hydrated", "true");
  }, []);

  return (
    <div ref={cardRef} className="toolcard" data-hydrated="false" data-tool="team-generator" data-tool-id="team-generator" data-capability="team-generator" data-operation="generate" data-state={shownError ? "error" : draw ? "success" : "idle"}>
      <div className="tool-skeleton" aria-hidden="true">
        <span className="tool-skeleton-text"></span>
        <span className="tool-skeleton-row"></span>
      </div>
      <div className="toolgrid">
        <div className="field">
          <label htmlFor="tg-names">{s.namesLabel}</label>
          <textarea
            id="tg-names"
            data-tool-input="names"
            rows={8}
            value={namesRaw}
            placeholder={s.namesPlaceholder}
            onChange={(e) => setNamesRaw(e.target.value)}
          />
          <p className="countbadge" data-names-count>
            {formatMessage(s.namesCount, { n: names.length })}
          </p>
        </div>
        <div className="field field-narrow">
          <label htmlFor="tg-teams">{s.teamsLabel}</label>
          <input
            id="tg-teams"
            data-tool-input="teams"
            type="number"
            min={1}
            max={20}
            value={teamsRaw}
            onChange={(e) => setTeamsRaw(e.target.value)}
          />
          <button className="btn-primary genbtn" data-tool-primary onClick={generate}>
            {s.generateButton}
          </button>
          <p className="countbadge">{s.privacyLine}</p>
        </div>
      </div>

      {shownError && (
        <p className="countbadge tool-error" role="alert" data-tool-output data-state="error">
          {shownError}
        </p>
      )}

      {draw && !shownError && (
        <div className="teamsbox" data-tool-output data-state="result">
          <p className="countbadge resultbadge">
            {formatMessage(s.drawnLine, { n: names.length, t: Math.min(parseInt(teamsRaw, 10) || 1, names.length) })}
          </p>
          <div className="teamsgrid" data-teams>
            {Array.from({ length: Math.min(parseInt(teamsRaw, 10) || 1, names.length) }, (_, t) => (
              <div className="teamcol" key={t}>
                <h3>{formatMessage(s.teamName, { n: t + 1 })}</h3>
                <ul>
                  {draw
                    .filter((a) => a.team === t)
                    .map((a, i) => (
                      <li key={`${a.name}-${i}`}>{a.name}</li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
          <button className="btn-quiet" data-redraw onClick={generate}>
            {s.redraw}
          </button>
        </div>
      )}
    </div>
  );
}
