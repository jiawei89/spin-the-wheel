"use client";

// The site's own tool watcher. The kit's SiteEvents (components/SiteEvents.tsx) reports the tool's
// steps only from the kit's ToolFrame (".ss-tool[data-state]"); this site's tools render their state
// on their own [data-tool][data-state] elements (the wheel's section.stage and the other native
// tools' cards), which the kit deliberately ignores so a site's own helper never counts twice. This
// watcher is that helper: task_start when a run begins, task_complete or task_error (the element's
// data-error code) when it ends — never for a state the element already had on load, and never for a
// result restored on load. It reports through the kit's track(), so attempt_id and probe ride along,
// and lib/shipsite-events drops a step the kit also saw, so nothing counts twice.
import { useEffect } from "react";
import { track } from "../lib/shipsite-events";

/** The state words the site's tools use, mapped to the four kit phases. "ready" is the wheel's idle. */
const WORKING = new Set(["spinning", "working", "running", "processing", "loading", "busy"]);
const SUCCESS = new Set(["winner", "success", "result", "done", "complete", "completed"]);
const ERROR = new Set(["error", "failed", "failure"]);
const SELECTOR = "[data-tool][data-state]";

type Phase = "idle" | "working" | "success" | "error";
type Run = { started: number; open: boolean };

function phase(el: Element): Phase {
  const word = String(el.getAttribute("data-state") ?? "").trim().toLowerCase();
  if (WORKING.has(word)) return "working";
  if (SUCCESS.has(word)) return "success";
  if (ERROR.has(word)) return "error";
  return "idle";
}

function errorReason(el: Element): string {
  const code = String(el.getAttribute("data-error") ?? "").trim().toLowerCase();
  return /^[a-z][a-z0-9_]{1,39}$/.test(code) ? code : "unknown";
}

function watch(): void {
  const w = window as any;
  if (w.__shipsiteToolWatch) return;
  w.__shipsiteToolWatch = true;
  const runs = new WeakMap<Element, Run>();
  const phases = new WeakMap<Element, Phase>();
  const runOf = (el: Element): Run => {
    let run = runs.get(el);
    if (!run) {
      run = { started: 0, open: false };
      runs.set(el, run);
    }
    return run;
  };
  const step = (el: Element, before: Phase, after: Phase): void => {
    const run = runOf(el);
    if (after === "working") {
      run.started += 1;
      run.open = true;
      track("task_start", run.started > 1 ? { retry: true } : {});
      return;
    }
    if (after === "success" || after === "error") {
      if (run.open) {
        run.open = false;
        if (after === "success") track("task_complete", {});
        else track("task_error", { reason: errorReason(el) });
      } else if (before === "idle" && run.started === 0) {
        // A tool that answers in one visitor action, with no working state in between:
        // the run began and ended on that action.
        run.started = 1;
        track("task_start", {});
        if (after === "success") track("task_complete", {});
        else track("task_error", { reason: errorReason(el) });
      }
      return;
    }
    // Back to idle ("ready"): a reset closes any run, with no report.
    run.open = false;
  };
  const read = (el: Element, baseline: boolean): void => {
    const after = phase(el);
    if (baseline) {
      if (!phases.has(el)) phases.set(el, after);
      return;
    }
    const before = phases.get(el) ?? after;
    phases.set(el, after);
    if (before !== after) step(el, before, after);
  };
  // An element already showing a state on load (restored, server-rendered) is its starting state, not a step.
  document.querySelectorAll(SELECTOR).forEach((el) => read(el, true));
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === "attributes") read(change.target as Element, false);
      else change.addedNodes.forEach((node) => {
        if (node instanceof Element) node.querySelectorAll?.(SELECTOR).forEach((el) => read(el, true));
      });
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state"] });
}

export function ToolEvents() {
  useEffect(() => {
    watch();
  }, []);
  return null;
}
