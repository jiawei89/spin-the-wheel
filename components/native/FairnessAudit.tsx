"use client";
// The visitor-run fairness audit: 10,000 real spins of whatever entries are
// in the box, drawn one by one through the same pickIndex a spin uses, in
// the browser. The starter list is preloaded; the box is the visitor's.
import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from "react";
import { parseEntries, pickIndex, SAMPLE_ENTRIES } from "@/lib/wheel-engine";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

const TOTAL = 10000;
const MAX_ENTRIES = 1000;
const SHOWN_ROWS = 12;

export default function FairnessAudit({
  t,
  ownsState = true,
  secondary = false,
  seed,
  sourceRef,
}: {
  t: UiStrings;
  ownsState?: boolean;
  /** Embedded where another tool already owns the page's selectors: the
   *  input keeps [data-audit-entries] instead of the primary tool's
   *  [data-entries], while the audit's own button and result stay
   *  [data-audit] and [data-audit-result] — one audit control per route.
   *  On such a route the audit is a quiet secondary action of the host
   *  tool (btn-secondary, no data-jtbd-action, no .capability-actions):
   *  the host tool's start control keeps the page's one platform-primary
   *  binding. The audit's own primary rendering (routes it owns, e.g.
   *  /randomness/) keeps data-jtbd-action="audit" inside
   *  .capability-actions with primary styling. The example markers
   *  (data-shipsite-example, data-shipsite-example-credit) stay in BOTH
   *  modes so the platform's example step finds the starter list on wheel
   *  routes too.
   *  The frozen acceptance binding data-tool-input="entries" stays on the
   *  box in both modes, so on a wheel route this component must render
   *  AFTER the wheel's own entries box (the wheel's binding wins). */
  secondary?: boolean;
  /** The entries of the wheel this audit audits (wheel routes). The box
   *  follows the wheel until the visitor edits the box itself. */
  seed?: string;
  /** The wheel's own textarea: at run time the audit takes the wheel's
   *  current DOM value while the box itself has not been edited, so a value
   *  written straight into the wheel (a shared link, a preset, a test) is
   *  what gets audited. */
  sourceRef?: RefObject<HTMLTextAreaElement | null>;
}) {
  const [entriesText, setEntriesText] = useState(seed ?? SAMPLE_ENTRIES.join("\n"));
  const lastSynced = useRef<string | null>(null);
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [errorLine, setErrorLine] = useState("");
  const [result, setResult] = useState<{ labels: string[]; counts: number[] } | null>(null);
  const listRef = useRef<HTMLTextAreaElement>(null);
  const acc = useRef<number[]>([]);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  // The page state lives on html[data-state]. An error owns the document
  // state wherever this audit sits — an empty box must stop the route with
  // the spec's error state — and so does the audit's own success: a reader
  // of a finished audit run (visitor or test) waits for it after pressing
  // [data-audit], on wheel routes too. Only "ready" stays with the page's
  // primary tool.
  useEffect(() => {
    if (errorLine) {
      document.documentElement.dataset.state = "error";
      return;
    }
    if (result) {
      document.documentElement.dataset.state = "success";
    } else if (ownsState) {
      document.documentElement.dataset.state = "ready";
    }
  }, [errorLine, result, ownsState]);

  // Keep the box's DOM value and text content in step with the state.
  useEffect(() => {
    const ta = listRef.current;
    if (!ta) return;
    if (ta.value !== entriesText) ta.value = entriesText;
    if (ta.textContent !== entriesText) ta.textContent = entriesText;
  }, [entriesText]);

  // On the wheel routes the box follows the wheel's entries until the
  // visitor (or a test) edits the box itself.
  useEffect(() => {
    const ta = listRef.current;
    if (!ta || seed === undefined) return;
    if (lastSynced.current === null) {
      lastSynced.current = ta.value;
      return;
    }
    if (ta.value !== lastSynced.current) return;
    if (ta.value === seed) {
      lastSynced.current = seed;
      return;
    }
    ta.value = seed;
    if (ta.textContent !== seed) ta.textContent = seed;
    setEntriesText(seed);
    lastSynced.current = seed;
  }, [seed]);

  function run() {
    if (running) return;
    // The box's DOM value is the truth (a visitor or a test can set it
    // directly); the state mirrors it for the redraw. On the wheel routes an
    // untouched box steps aside for the wheel's own current value, so the
    // audit always runs on what the wheel shows right now.
    const boxVal = listRef.current?.value ?? entriesText;
    const wheelVal = sourceRef?.current?.value ?? "";
    const followsWheel =
      sourceRef !== undefined &&
      lastSynced.current !== null &&
      boxVal === lastSynced.current &&
      wheelVal !== boxVal;
    const text = followsWheel ? wheelVal : boxVal;
    if (text !== boxVal) {
      const ta = listRef.current;
      if (ta) {
        if (ta.value !== text) ta.value = text;
        if (ta.textContent !== text) ta.textContent = text;
      }
      lastSynced.current = text;
      setEntriesText(text);
    }
    const list = parseEntries(text);
    if (list.length < 2) {
      // Synchronous: a reader straight after the press must already see the
      // route stopped on the error, not wait for the commit's effects.
      document.documentElement.dataset.state = "error";
      setErrorLine(t.auditEmpty);
      setResult(null);
      return;
    }
    if (list.length > MAX_ENTRIES) {
      setErrorLine(t.auditTooMany);
      setResult(null);
      return;
    }
    setErrorLine("");
    setRunning(true);
    setResult(null);
    setDone(0);
    acc.current = list.map(() => 0);
    const labels = list.map((e) => e.label);
    let n = 0;
    const step = () => {
      const c = acc.current;
      for (let i = 0; i < 2000 && n < TOTAL; i++) {
        c[pickIndex(list)] += 1;
        n += 1;
      }
      setDone(n);
      if (n >= TOTAL) {
        setResult({ labels, counts: [...c] });
        setRunning(false);
      } else {
        timer.current = window.setTimeout(step, 0);
      }
    };
    timer.current = window.setTimeout(step, 0);
  }

  const fair = result ? 100 / result.labels.length : 0;
  const maxDev = result
    ? Math.max(...result.counts.map((c) => Math.abs((c / TOTAL) * 100 - fair)))
    : 0;
  const observedPct = (c: number) => (c / TOTAL) * 100;

  return (
    <div
      className="fairaudit"
      data-audit-widget
      data-capability="fairness-audit"
      data-operation="audit"
      data-state={errorLine ? "validation_error" : running ? "running" : result ? "success" : undefined}
    >
      <div className="field audit-field">
        <div className="audit-cap">
          <label htmlFor="auditEntries">{t.auditEntriesLabel}</label>
          <a
            className="quiet-link"
            href="#auditEntries"
            data-shipsite-example
            onClick={(e) => {
              e.preventDefault();
              setEntriesText(SAMPLE_ENTRIES.join("\n"));
              setErrorLine("");
            }}
          >
            {t.starterListLink}
          </a>
        </div>
        <textarea
          id="auditEntries"
          className="audit-entries"
          {...(secondary ? { "data-audit-entries": true } : { "data-entries": true })}
          data-tool-input="entries"
          ref={listRef}
          rows={2}
          spellCheck={false}
          defaultValue={entriesText}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
            setEntriesText(e.target.value);
            setErrorLine("");
          }}
        />
      </div>
      <div className={secondary ? "fairaudit-run" : "fairaudit-run capability-actions"}>
        <span className="example-credit" data-shipsite-example-credit>
          {t.auditSampleCredit}
        </span>
        <button
          className={secondary ? "quiet-link audit-link" : "btn-primary primary"}
          type="button"
          data-audit
          {...(secondary ? {} : { "data-jtbd-action": "audit" })}
          onClick={run}
          disabled={running}
        >
          {running
            ? formatMessage(t.auditRunningLabel, { done: done.toLocaleString("en-US") })
            : t.auditRunButton}
        </button>
        {running || done > 0 ? (
          <div
            className="fairaudit-progress"
            role="progressbar"
            aria-label={t.auditRunningLabel}
            aria-valuemin={0}
            aria-valuemax={TOTAL}
            aria-valuenow={done}
          >
            <div className="fairaudit-progress-fill" style={{ width: `${(done / TOTAL) * 100}%` }} />
          </div>
        ) : null}
        {running || done > 0 ? (
          <span className="fairaudit-count">{done.toLocaleString("en-US")} / 10,000</span>
        ) : null}
      </div>
      {errorLine ? (
        <p className="error-line" role="alert">
          {errorLine}
        </p>
      ) : null}
      {result ? (
        <div data-tool-output="true" data-audit-result="true" {...(secondary ? { "data-audit-output": true } : {})}>
          <p className="audit-line">
            {formatMessage(t.auditLine, {
              spins: TOTAL.toLocaleString("en-US"),
              expected: `${fair.toFixed(1)}%`,
              rows: String(result.labels.length),
            })}
          </p>
          <div className="table-scroll">
            <table className="audit-table">
              <thead>
                <tr>
                  <th scope="col">{t.auditColEntry}</th>
                  <th scope="col">{t.auditColObserved}</th>
                  <th scope="col">{t.auditColFair}</th>
                  <th scope="col">{t.auditColGap}</th>
                </tr>
              </thead>
              <tbody>
                {result.counts.slice(0, SHOWN_ROWS).map((c, i) => (
                  <tr key={result.labels[i] ?? i}>
                    <th scope="row">{result.labels[i]}</th>
                    <td>{observedPct(c).toFixed(2)}%</td>
                    <td>{fair.toFixed(1)}%</td>
                    <td>
                      {observedPct(c) - fair >= 0 ? "+" : ""}
                      {(observedPct(c) - fair).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.labels.length > SHOWN_ROWS ? (
            <p className="audit-more">
              {formatMessage(t.auditMoreRows, { n: result.labels.length - SHOWN_ROWS })}
            </p>
          ) : null}
          <p className="hint">{formatMessage(t.auditResultLine, { dev: maxDev.toFixed(2) })}</p>
        </div>
      ) : null}
    </div>
  );
}
