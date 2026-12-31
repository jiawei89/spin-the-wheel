"use client";
// The wheel spinner itself: one bounded tool used by the home page and the tool pages.
// The markup and the class names come from the approved first-screen comp
// (.shipsite/plan/approved-drafts/home.html); the engine is lib/wheel-engine.ts
// (crypto.getRandomValues, uniform pick, ease-out spin).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OfferCard, OfferFeedback } from "@/components/Paywall";
import { track } from "@/lib/funnel";
import { PLUS_RESULT_CARD, plusMonthlyAfterIntro } from "@/lib/plus-offer";
import {
  buildSegments,
  parseEntries,
  pickIndex,
  randomInt,
  finalRotation,
  segmentPath,
  labelFor,
  textColorFor,
  easeOutCubic,
} from "@/lib/wheel-engine";

export type WheelStrings = {
  tapToSpin: string;
  spinning: string;
  winnerLabel: string;
  spinButton: string;
  spinAgain: string;
  removeWinner: string;
  countOne: string;
  spinNow: string;
  addEntries: string;
  setRange: string;
  namesLabel: string;
  namesPlaceholder: string;
  rangeLabel: string;
  minLabel: string;
  maxLabel: string;
  modeLabel: string;
  keepRange: string;
  removeWinnerNumber: string;
  eliminateLabel: string;
  presetLabel: string;
  presetChoose: string;
  shareLink: string;
  downloadLink: string;
  resetLink: string;
  linkCopied: string;
  downloaded: string;
  resetDone: string;
  moreOptions?: string;
  errorMaxMin: string;
  errorEmpty: string;
  fairLine: string;
  namesTab: string;
  rangeTab: string;
  ariaWheel: string;
  wheelTitleLabel: string;
  entriesOnWheel: string;
  rangeOnWheel: string;
  winsLine: string;
  afterSpinLabel: string;
  keepEntries: string;
  removeWinnerOption: string;
  countOption: string;
  spinCount: string;
  /** Short one-click guidance shown beside the spin button, when a page wants it. */
  spinHint?: string;
  /** Quiet fold label that hides the per-entry edit/remove chips from the first screen. */
  editEntries?: string;
  /** The offer card's small dismiss control ("Not now"), experiment exp-offer-feedback. */
  dismissOffer?: string;
  /** The anonymous offer-feedback ask (exp-offer-feedback) shown once the card is dismissed. */
  feedbackAsk?: string;
  /** The thanks line that replaces the ask once a reason is picked. */
  feedbackThanks?: string;
  /** The five reasons' words, in OFFER_FEEDBACK_REASONS' order. */
  feedbackReasons?: readonly string[];
};

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ""));
}

export const WHEEL_PALETTE = ["#FFC24B", "#F6F1E4", "#E8896B", "#7CC6A6"];

export type WheelPreset = {
  id: string;
  label: string;
  mode: "entries" | "range";
  entries?: string;
  min?: number;
  max?: number;
};

type AfterSpin = "normal" | "remove-winner" | "count";

export type WheelToolProps = {
  toolId: string;
  strings: WheelStrings;
  presets?: WheelPreset[];
  defaultEntries?: string;
  defaultMin?: number;
  defaultMax?: number;
  /** Which modes the visitor can pick; null hides the switch and locks the mode. */
  modes?: Array<"entries" | "range"> | null;
  defaultMode?: "entries" | "range";
  /** Where the after-spin select starts; a classroom preset ships elimination on. */
  defaultAfterSpin?: "normal" | "remove-winner" | "count";
  showCount?: boolean;
  showShare?: boolean;
  fairLine?: string;
};

const MAX_SLICES = 500;
const SPIN_MS = 2600;

// Result-moment paywall, once per browser session (chg_ux_f7fbf9bc6a220a9a).
// The first result of a session shows the full OfferCard and stamps
// stw:offerShownTs; the next result shows the small dismissible offer-hint
// once (stw:offerHintShownTs) and never again this session. After any card
// of the session, later triggers stay silent, so spins, remove-winner and
// counting run without interruption. sessionStorage keeps it per session,
// wrapped in try/catch because storage can be unavailable (private mode,
// embeddings).
const OFFER_SHOWN_KEY = "stw:offerShownTs";
const OFFER_HINT_SHOWN_KEY = "stw:offerHintShownTs";

function readOfferTs(key: string): number | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    /* storage unavailable */
    return null;
  }
}

function writeOfferTs(key: string, value: number): void {
  try {
    sessionStorage.setItem(key, String(value));
  } catch {
    /* storage unavailable */
  }
}

type Mode = "entries" | "range";
type ToolState = "ready" | "spinning" | "winner" | "error";

function parseRange(minRaw: string, maxRaw: string): { min: number; max: number } | null {
  const min = Number.parseInt(minRaw, 10);
  const max = Number.parseInt(maxRaw, 10);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  return { min, max };
}

export function WheelTool({
  toolId,
  strings: s,
  presets,
  defaultEntries = "Maya\nLeo\nPriya\nSam\nAisha\nDiego",
  defaultMin = 1,
  defaultMax = 100,
  modes = ["entries", "range"],
  defaultMode = "entries",
  defaultAfterSpin = "normal",
  showCount = true,
  showShare = true,
  fairLine,
}: WheelToolProps) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [entriesRaw, setEntriesRaw] = useState(defaultEntries);
  const [minRaw, setMinRaw] = useState(String(defaultMin));
  const [maxRaw, setMaxRaw] = useState(String(defaultMax));
  const [afterSpin, setAfterSpin] = useState<AfterSpin>(defaultAfterSpin);
  const eliminate = afterSpin === "remove-winner";
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [wins, setWins] = useState<Record<string, number>>({});
  const [state, setState] = useState<ToolState>("ready");
  const [spinCount, setSpinCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [winner, setWinner] = useState<string | null>(null);
  // First-load pulse on the main button (chg_ux_d750d055878f2db9): it invites
  // the one click and stops for good once the wheel has spun this visit.
  const [hasSpun, setHasSpun] = useState(false);
  // The wheel's rotation lives in rotationRef and is painted imperatively on
  // the <g> (single transform source). No React state drives it: a state write
  // after a spin re-rendered the <g> with a reduced target % 360 and snapped
  // the wheel visibly backwards over React's stale virtual value.
  const [status, setStatus] = useState("");
  const rotationRef = useRef(0);
  const rafRef = useRef(0);
  // The spin guard is a ref on purpose: state updates are async, so a second
  // press in the same tick would pass a state-only guard and start a rival
  // rAF loop that fights the first one — the stuttered, jumping spin.
  const spinningRef = useRef(false);
  // The spinning group is painted imperatively, one frame at a time; React
  // state is synced only when the spin lands.
  const spinGRef = useRef<SVGGElement | null>(null);
  // Per-entry edit/delete (chg_ux_0ec82e6b2901f4b7): the textarea ref lets a
  // chip's ✎ focus and select exactly that entry's line; the last removal is
  // kept so one ↺ chip can put it back (replaced on each delete, never a stack).
  const listRef = useRef<HTMLTextAreaElement | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ text: string; index: number } | null>(null);
  // The result paywall's once-per-session state (chg_ux_f7fbf9bc6a220a9a).
  // resultSeq counts landed results (the winner string alone can repeat on a
  // second spin, so it cannot retrigger the decision); offerShownRef starts
  // null until the mount effect reads the session stamp, so a reload
  // mid-session never brings the full card back.
  const [resultSeq, setResultSeq] = useState(0);
  const [offerCardOn, setOfferCardOn] = useState(false);
  const [offerHintOn, setOfferHintOn] = useState(false);
  const offerShownRef = useRef<boolean | null>(null);

  // Restore a shared link's state once on mount.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    if (![...q.keys()].length) return;
    if (q.get("m") === "range" || q.get("m") === "entries") setMode(q.get("m") as Mode);
    if (q.get("e") !== null && q.get("e") !== "") setEntriesRaw(q.get("e") as string);
    if (q.get("min")) setMinRaw(q.get("min") as string);
    if (q.get("max")) setMaxRaw(q.get("max") as string);
  }, []);

  // The pool of labels the wheel is drawn from right now: the list in entries
  // mode, the number range in range mode — the mode decides, never the fallback.
  const pool = useMemo(() => {
    if (mode === "range") {
      const r = parseRange(minRaw, maxRaw);
      if (!r || r.max < r.min) return [];
      const out: string[] = [];
      for (let n = r.min; n <= r.max && out.length < MAX_SLICES; n += 1) out.push(String(n));
      return out;
    }
    return parseEntries(entriesRaw).slice(0, MAX_SLICES).map((e) => e.label);
  }, [mode, entriesRaw, minRaw, maxRaw]);

  const live = useMemo(() => pool.filter((label) => !removed.has(label)), [pool, removed]);

  // Live validation: an impossible range is an error whatever the mode —
  // a spin whose minimum sits above its maximum must never run.
  useEffect(() => {
    const r = parseRange(minRaw, maxRaw);
    if (r && r.max < r.min) {
      setError(s.errorMaxMin);
      setState("error");
    } else {
      setError(null);
      setState((cur) => (cur === "error" ? "ready" : cur));
    }
  }, [minRaw, maxRaw, s.errorMaxMin]);

  const segments = useMemo(
    () => buildSegments(live.map((label) => ({ label, weight: 1 })), WHEEL_PALETTE),
    [live],
  );

  // A chip acts on its own line in the raw textarea text: the first line whose
  // trimmed text is the entry (a "Name ×3" weight line matches its label too).
  const findEntryLine = (lines: string[], label: string) => {
    const plain = lines.findIndex((l) => l.trim() === label);
    if (plain >= 0) return plain;
    return lines.findIndex((l) => l.trim().replace(/\s*[×xX*]\s*\d{1,3}$/, "").trim() === label);
  };

  const editEntry = (label: string) => {
    const lines = entriesRaw.split("\n");
    const i = findEntryLine(lines, label);
    const el = listRef.current;
    if (i < 0 || !el) return;
    const start = lines.slice(0, i).reduce((n, l) => n + l.length + 1, 0);
    el.focus();
    el.setSelectionRange(start, start + lines[i].length);
  };

  const removeEntry = (label: string) => {
    const lines = entriesRaw.split("\n");
    const i = findEntryLine(lines, label);
    if (i < 0) return;
    const [text] = lines.splice(i, 1);
    setEntriesRaw(lines.join("\n"));
    setLastDeleted({ text, index: i });
  };

  const undoRemove = () => {
    if (!lastDeleted) return;
    const lines = entriesRaw.split("\n");
    lines.splice(Math.min(lastDeleted.index, lines.length), 0, lastDeleted.text);
    setEntriesRaw(lines.join("\n"));
    setLastDeleted(null);
  };

  const ready = live.length >= 1 && state !== "spinning" && !error;

  const spin = useCallback(() => {
    if (spinningRef.current || state === "spinning") return;
    let list = live;
    if (live.length === 0) {
      if (mode === "entries" && entriesRaw.trim() === "") {
        if (state !== "error") {
          setError(s.errorEmpty);
          setState("error");
          return;
        }
        // Pressed again after the empty-entries error: bring the starter
        // entries back and spin in the same press, so the press always answers.
        list = parseEntries(defaultEntries).map((e) => e.label);
        if (list.length === 0) return;
        setEntriesRaw(defaultEntries);
        setError(null);
      } else {
        setError(mode === "entries" ? s.errorEmpty : s.errorMaxMin);
        setState("error");
        return;
      }
    }
    const spinSegments = buildSegments(list.map((label) => ({ label, weight: 1 })), WHEEL_PALETTE);
    // Synchronous guard, set before any async state update lands: two presses
    // in the same frame would otherwise start two rAF loops fighting over the
    // same rotation, the visible "abnormal spin".
    spinningRef.current = true;
    setHasSpun(true);
    setState("spinning");
    setWinner(null);
    setStatus("");
    const idx = pickIndex(list.map((label) => ({ label, weight: 1 })));
    const seg = spinSegments[Math.min(idx, spinSegments.length - 1)];
    const target = finalRotation(rotationRef.current, seg, 5, 0.4);
    const from = rotationRef.current;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SPIN_MS);
      const value = from + (target - from) * easeOutCubic(t);
      rotationRef.current = value;
      // Paint imperatively: a per-frame setState re-rendered the whole tool
      // 60x/s and janked the spin on slower devices.
      spinGRef.current?.setAttribute("transform", `rotate(${value} 200 200)`);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        // Keep the internal rotation small for the next spin's maths, but do
        // NOT repaint the reduced value: the last painted frame is `target`,
        // the same visual angle, and rewriting it as target % 360 would snap
        // the wheel visibly backwards (the swing-back the owner reported).
        rotationRef.current = target % 360;
        spinningRef.current = false;
        const chosen = list[idx] ?? list[0];
        setWinner(chosen);
        setResultSeq((n) => n + 1);
        setState("winner");
        setSpinCount((cur) => {
          const next = (cur ?? 0) + 1;
          try {
            localStorage.setItem("stw-spins", String(next));
          } catch {
            /* storage unavailable */
          }
          return next;
        });
        if (eliminate) {
          setRemoved((cur) => new Set(cur).add(chosen));
        }
        if (afterSpin === "count") {
          setWins((cur) => {
            const next = { ...cur, [chosen]: (cur[chosen] ?? 0) + 1 };
            setStatus(fill(s.winsLine, { name: chosen, n: next[chosen] }));
            return next;
          });
        }
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, [state, live, entriesRaw, defaultEntries, eliminate, mode, s.errorEmpty, s.errorMaxMin]);

  // Pre-hydration first press (chg_ux_dc3be6fc8962c62e): before React
  // hydrates, a click on the primary button or the wheel SVG lands on inert
  // SSR markup and is lost. The inline capture script at the top of the
  // section queues such a press and gives instant visual feedback; this
  // mount effect — the first one that runs after `spin` exists — marks
  // hydration done and replays exactly one queued press under the same
  // guard rules the button's onClick applies (spinningRef + spinning state).
  useEffect(() => {
    const w = window as unknown as { __stwHydrated?: boolean; __stwSpinQueued?: boolean };
    w.__stwHydrated = true;
    if (!w.__stwSpinQueued) return;
    w.__stwSpinQueued = false;
    if (spinningRef.current || state === "spinning") return;
    spin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    offerShownRef.current = readOfferTs(OFFER_SHOWN_KEY) !== null;
    try {
      const v = Number(localStorage.getItem("stw-spins") || "0");
      if (v > 0) setSpinCount(v);
    } catch {
      /* storage unavailable */
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
      spinningRef.current = false;
    };
  }, []);

  // The once-per-session paywall decision, made when a result lands: the
  // first result of the session gets the full OfferCard (and stamps
  // stw:offerShownTs); the next result the offer-hint, stamped
  // stw:offerHintShownTs so it shows once per session and never again.
  // Never the full card again this session.
  useEffect(() => {
    if (resultSeq === 0) return;
    if (offerShownRef.current === null) offerShownRef.current = readOfferTs(OFFER_SHOWN_KEY) !== null;
    if (!offerShownRef.current) {
      offerShownRef.current = true;
      writeOfferTs(OFFER_SHOWN_KEY, Date.now());
      setOfferCardOn(true);
      setOfferHintOn(false);
      return;
    }
    setOfferCardOn(false);
    // The light line shows at most once per session, on the same session
    // record pattern the full card uses: shown once, then silent.
    const hintShown = readOfferTs(OFFER_HINT_SHOWN_KEY) !== null;
    setOfferHintOn(!hintShown);
    if (!hintShown) writeOfferTs(OFFER_HINT_SHOWN_KEY, Date.now());
  }, [resultSeq]);

  // "×" on the hint: hide it for the rest of the session (the hint shows at
  // most once per session either way; never the full card again).
  const dismissOfferHint = () => {
    setOfferHintOn(false);
  };

  const removeWinner = () => {
    if (winner === null) return;
    setRemoved((cur) => new Set(cur).add(winner));
    setWinner(null);
    setState("ready");
    setStatus(s.resetDone);
  };

  const countWin = () => {
    if (winner === null) return;
    setWins((cur) => ({ ...cur, [winner]: (cur[winner] ?? 0) + 1 }));
    setStatus(fill(s.winsLine, { name: winner, n: (wins[winner] ?? 0) + 1 }));
  };

  // Share link: a core free action. Copying the share link never triggers the
  // save wall or paywall — every visitor may copy it; the save wall (if any)
  // belongs to the cloud-save action only. The copy is tracked as a normal
  // share success (share_link_copied), never as save_wall_blocked.
  const share = async (e?: React.MouseEvent<HTMLAnchorElement>) => {
    e?.preventDefault();
    const q = new URLSearchParams();
    q.set("m", mode);
    if (mode === "entries") q.set("e", entriesRaw);
    else {
      q.set("min", minRaw);
      q.set("max", maxRaw);
    }
    const url = `${window.location.origin}${window.location.pathname}?${q.toString()}`;
    try {
      window.history.replaceState(null, "", url);
    } catch {
      /* ignore */
    }
    try {
      await navigator.clipboard.writeText(url);
      track("share_link_copied", { tool: toolId });
      setStatus(s.linkCopied);
    } catch {
      setStatus(url);
    }
  };

  const download = () => {
    const lines = [`Result: ${winner ?? "(no spin yet)"}`, `Wheel: ${toolId}`, ""];
    if (mode === "entries") lines.push("Entries:", ...pool.map((l) => `- ${l}`));
    else {
      const r = parseRange(minRaw, maxRaw);
      if (r) lines.push(`Range: ${r.min}-${r.max}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wheel-result.txt";
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus(s.downloaded);
  };

  const resetRemoved = () => {
    setRemoved(new Set());
    setWinner(null);
    setState("ready");
    setStatus(s.resetDone);
  };

  const [presetLoaded, setPresetLoaded] = useState<{ id: string; label: string; summary: string } | null>(null);

  const applyPreset = (id: string) => {
    const preset = presets?.find((p) => p.id === id);
    if (!preset) return;
    setMode(preset.mode);
    if (preset.mode === "entries") {
      const names = (preset.entries ?? "")
        .split(/\r?\n|,/)
        .map((name) => name.trim())
        .filter(Boolean);
      setPresetLoaded({
        id: preset.id,
        label: preset.label,
        summary:
          names.length > 4
            ? `${names.slice(0, 3).join(", ")} … ${names.length} entries in total`
            : names.join(", "),
      });
      setEntriesRaw(preset.entries ?? "");
    } else {
      setMinRaw(String(preset.min ?? 1));
      setMaxRaw(String(preset.max ?? 100));
      setPresetLoaded({ id: preset.id, label: preset.label, summary: `${preset.min ?? 1} to ${preset.max ?? 100}` });
    }
    setRemoved(new Set());
    setWinner(null);
    setState("ready");
  };

  const hubText = state === "spinning" ? s.spinning : winner ? winner : s.tapToSpin;

  const [wheelTitle, setWheelTitle] = useState<string | null>(null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("stw:title");
      if (saved) setWheelTitle(saved);
    } catch {
      /* private mode */
    }
    const onTitle = () => {
      try {
        setWheelTitle(window.localStorage.getItem("stw:title"));
      } catch {
        /* private mode */
      }
    };
    window.addEventListener("stw:title", onTitle);
    return () => window.removeEventListener("stw:title", onTitle);
  }, []);


  const primaryLabel =
    state === "spinning"
      ? s.spinning
      : state === "winner"
        ? s.spinAgain
        : s.spinButton;

  return (
    <section
      className="stage"
      aria-label={s.ariaWheel}
      data-tool={toolId}
      data-tool-id={toolId}
      data-capability={toolId}
      data-operation={mode}
      data-state={state}
    >
      {/* Pre-hydration first-press capture (chg_ux_dc3be6fc8962c62e): before
          React hydrates, clicks on the primary button or the wheel SVG land
          on inert SSR markup and are lost. The parse-time document-level
          listener that queues exactly one such press (with instant visual
          feedback) cannot live in authored JSX — the platform's js_admission
          check refuses <script>/dangerouslySetInnerHTML outside the pinned
          shell — so worker.mjs injects it into every HTML response at the
          edge (this site runs run_worker_first). This component's mount
          effect below replays the queued press once hydration is done. */}
      <div
        className="stage-surface"
        data-state={state === "winner" ? "result" : state}
      >
      <div
        className="wheelzone"
        onClick={() => {
          // The result overlay covers the whole wheel, so on iOS Safari a tap
          // outside the overlay — on the wheel padding or under the buttons —
          // used to land on nothing at all (chg_ux_494ea452d44c9c76). With a
          // result showing, any tap in the wheel zone respins; spin() guards
          // double presses itself (spinningRef + state), so the tap bubbling
          // through the overlay's and the SVG's own handlers cannot start
          // two spins.
          if (winner) spin();
        }}
      >
        {wheelTitle ? <p className="wheel-title">{wheelTitle}</p> : null}
        <div className="wheelwrap">
          <div className="pointer" aria-hidden="true" />
          <svg
            viewBox="0 0 400 400"
            role="button"
            tabIndex={0}
            data-wheelsvg
            aria-label={s.spinButton}
            onClick={spin}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                spin();
              }
            }}
          >
            <g className="wheelspin" ref={spinGRef} transform="rotate(0 200 200)">
              {segments.map((seg) => {
                const lab = labelFor(seg);
                return (
                  <g key={seg.label}>
                    <path
                      d={segmentPath(seg)}
                      fill={seg.fill}
                      stroke="#0F2B23"
                      strokeWidth={1}
                    />
                    {lab.text ? (
                      <text
                        x={lab.x}
                        y={lab.y}
                        transform={`rotate(${lab.rotate} ${lab.x.toFixed(1)} ${lab.y.toFixed(1)})`}
                        fill={textColorFor(seg.fill)}
                        fontSize={lab.size}
                        fontWeight={600}
                        textAnchor="middle"
                        display={lab.hidden ? "none" : undefined}
                      >
                        {lab.text}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </g>
            <circle cx="200" cy="200" r="26" fill="#F6F1E4" />
          </svg>
          <div className="hublabel" aria-hidden="true">
            <span>{hubText}</span>
          </div>
          {winner ? (
            /* The overlay covers the whole wheel, so a tap anywhere on its
               backdrop respins (close-and-respin in one tap — on iOS Safari
               the backdrop used to swallow the tap and the taps landed on
               nothing). The buttons inside stopPropagation so each keeps its
               own behaviour. */
            <div
              className="overlay"
              data-state="winner"
              data-tool-output
              data-result
              onClick={() => {
                if (!spinningRef.current && state !== "spinning") spin();
              }}
            >
              <div className="wlabel">{s.winnerLabel}</div>
              <div className="wname" data-winner>
                {winner}
              </div>
              <div className="wkeys">
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    spin();
                  }}
                >
                  {s.spinAgain}
                </button>
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeWinner();
                  }}
                  data-remove-winner
                >
                  {s.removeWinner}
                </button>
                {showCount ? (
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      countWin();
                    }}
                  >
                    {s.countOne}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
        <p className="fairline">{fairLine ?? s.fairLine}</p>
      </div>

      <div className="toolcol">
      {mode === "entries" ? (
      <div className="panel">
          <div>
            <label htmlFor={`list-${toolId}`}>{s.namesLabel}</label>
          </div>
          <textarea
            id={`list-${toolId}`}
            data-entries
            data-tool-input="entries"
            ref={listRef}
            spellCheck={false}
            value={entriesRaw}
            onChange={(e) => {
              setEntriesRaw(e.target.value);
              setLastDeleted(null);
              if (mode !== "entries") setMode("entries");
            }}
            placeholder={s.namesPlaceholder}
          />
          {/* The per-entry chips are the same list as the textarea above, one
              row of convenience actions each — folded behind one quiet
              disclosure so the first screen keeps one main path: the input,
              then the primary. The ↺ undo stays outside, transient. */}
          {live.length > 0 ? (
            <details className="quietlinks-fold chipfold">
              <summary>{s.editEntries ?? "Edit or remove an entry"}</summary>
              <ul className="chiplist">
                {live.slice(0, 60).map((label, i) => (
                  <li
                    key={`${label}-${i}`}
                    className="chip"
                    data-entry-row
                    role="button"
                    tabIndex={0}
                    aria-label={`Edit ${label}`}
                    onClick={() => editEntry(label)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        editEntry(label);
                      }
                    }}
                  >
                    {label}
                    <span className="chip-actions">
                      <button type="button" className="chip-btn" data-entry-edit aria-label={`Edit ${label}`} onClick={(e) => { e.stopPropagation(); e.preventDefault(); editEntry(label); }}>✎</button>
                      <button type="button" className="chip-btn" data-entry-remove aria-label={`Remove ${label}`} onClick={(e) => { e.stopPropagation(); e.preventDefault(); removeEntry(label); }}>×</button>
                    </span>
                  </li>
                ))}
                {live.length > 60 ? <li className="chip chip-more">+{live.length - 60}</li> : null}
              </ul>
            </details>
          ) : null}
          {lastDeleted ? (
            <button type="button" className="chip chip-undo" data-entry-undo onClick={undoRemove}>↺ {lastDeleted.text.trim()}</button>
          ) : null}
          <p className="countbadge" data-entry-count data-entries-count>
            {fill(s.entriesOnWheel, { n: live.length })}
          </p>
        </div>
      ) : null}

      {/* The presets stay visible at first glance: one small row of buttons
          right under the entries panel (the conversion repair asks for the
          tool and its controls to be findable in one glance). The select in
          the examples block below remains for the sample flow. */}
      {presets && presets.length > 0 ? (
        <div className="presets" role="group" aria-label={s.presetLabel}>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              className="presetbtn"
              data-tool-input="preset"
              aria-pressed={presetLoaded?.id === p.id}
              onClick={() => applyPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      ) : null}

        <div
          data-operation="range"
          data-state={state === "winner" ? "result" : state}
        >
          {mode === "range" ? (
          <>
          <span className="panellabel">{s.rangeLabel}</span>
          <div className="rangebox open">
            <div className="field">
              <label htmlFor={`minN-${toolId}`}>{s.minLabel}</label>
              <input id={`minN-${toolId}`} data-min data-tool-input="min" type="number" value={minRaw} onChange={(e) => { setMinRaw(e.target.value); if (mode !== "range") setMode("range"); }} />
            </div>
            <div className="field">
              <label htmlFor={`maxN-${toolId}`}>{s.maxLabel}</label>
              <input id={`maxN-${toolId}`} data-max data-tool-input="max" type="number" value={maxRaw} onChange={(e) => { setMaxRaw(e.target.value); if (mode !== "range") setMode("range"); }} />
            </div>
          </div>
          <p className="countbadge" data-entry-count data-range-label>
            {live.length > 0
              ? fill(s.rangeOnWheel, { a: Number(minRaw), b: Number(maxRaw), n: live.length })
              : s.errorMaxMin}
          </p>
          </>
          ) : null}

          <div className="afterrow">
            <label htmlFor={`afterSpin-${toolId}`}>{s.afterSpinLabel}</label>
            <select
              id={`afterSpin-${toolId}`}
              data-tool-input="mode"
              value={afterSpin}
              onChange={(e) => {
                const v = e.target.value as AfterSpin;
                setAfterSpin(v);
                if (v !== "remove-winner") setRemoved(new Set());
              }}
            >
              <option value="normal">{s.keepEntries}</option>
              <option value="remove-winner">{s.removeWinnerOption}</option>
              <option value="count">{s.countOption}</option>
            </select>
          </div>

          <div className="spinrow">
            <button
              className="btn-primary"
              type="button"
              data-jtbd-action="start"
              data-tool-primary
              data-tool-input="spin"
              aria-label={s.spinButton}
              data-pulse={hasSpun ? undefined : "true"}
              aria-disabled={state === "spinning" ? "true" : undefined}
              onClick={() => {
                if (spinningRef.current || state === "spinning") return;
                spin();
              }}
            >
              {primaryLabel}
            </button>
            {s.spinHint ? <span className="spinhint">{s.spinHint}</span> : null}
          </div>

          {winner ? (
            <div className="resultwrap" key={winner} data-state="winner">
              <span className="confetti" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
              <p className="countbadge resultbadge" data-tool-output data-state="result">
                {s.winnerLabel}: {winner}
              </p>
            </div>
          ) : null}
          {/* The result moment's one paid choice: the shared entry-offer card.
              The funnel delegate (lib/funnel.ts) reports paywall_shown when it
              becomes visible and cta_click on its checkout button, so it is
              never hand-tracked here. The OfferCard's page registry keeps
              exactly one card per moment. */}
          {/* The result moment's one paid choice (chg_ux_f7fbf9bc6a220a9a):
              the full OfferCard only on the first result of the session; later
              results get the small offer-hint below, so spins, remove-winner
              and counting run without interruption. OfferCard carries the
              data-shipsite-paywall mark the funnel delegate (lib/funnel.ts)
              watches — the hint deliberately carries none, so paywall_shown is
              still reported exactly once per session, on the card. */}
          {winner && offerCardOn ? (
            <OfferCard
              moment="result"
              offer={plusMonthlyAfterIntro()}
              variant="control"
              title={PLUS_RESULT_CARD.title}
              bullets={PLUS_RESULT_CARD.bullets}
              example={PLUS_RESULT_CARD.example}
              workaround={PLUS_RESULT_CARD.workaround}
              dismissLabel={s.dismissOffer ?? "Not now"}
              feedback={
                s.feedbackAsk && s.feedbackThanks && s.feedbackReasons && s.feedbackReasons.length >= 5 ? (
                  <OfferFeedback
                    moment="result"
                    offer={plusMonthlyAfterIntro()}
                    variant="control"
                    question={s.feedbackAsk}
                    thanks={s.feedbackThanks}
                    reasons={s.feedbackReasons}
                  />
                ) : null
              }
            />
          ) : null}
          {winner && offerHintOn ? (
            <p className="fairline offer-hint">
              <span>
                Plus: $5/month —{" "}
                <a href="/pricing/">see plans</a>
              </span>
              <button
                type="button"
                className="offer-hint-close"
                aria-label="Dismiss the Plus offer hint"
                onClick={dismissOfferHint}
              >
                ×
              </button>
            </p>
          ) : null}
          {spinCount !== null ? (
            <p className="fairline" data-spin-count>
              {fill(s.spinCount, { n: spinCount })}
            </p>
          ) : null}
          {error ? (
            <p className="countbadge tool-error" role="alert" data-tool-error data-tool-output data-state="error">
              {error}
            </p>
          ) : null}

          {/* Example lists are a sample of the tool, not a customer step:
              they sit below the spin control and the result, and loading
              one shows what it did. */}
          {presets && presets.length > 0 ? (
            <div className="examples" data-example-block>
              <div>
                <label htmlFor={`preset-${toolId}`}>{s.presetLabel}</label>
                <select
                  id={`preset-${toolId}`}
                  data-preset
                  data-shipsite-example
                  defaultValue=""
                  onChange={(e) => applyPreset(e.target.value)}
                >
                  <option value="">{s.presetChoose}</option>
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              {presetLoaded ? (
                <p className="fairline" data-example-output data-state="ready">
                  Example loaded: {presetLoaded.label} — {presetLoaded.summary}
                </p>
              ) : null}
              <p className="fairline" data-shipsite-example-credit>
                Example lists are public domain (CC0).
              </p>
            </div>
          ) : null}
        </div>

        {/* Share / download / reset are secondary: folded behind one
            disclosure so the first screen keeps six decisions or fewer.
            The details opens by itself once a result exists, so the
            download action is visible at the result moment (P6). */}
        <div className="quietlinks">
          <details className="quietlinks-fold" open={winner ? true : undefined}>
            <summary>{s.moreOptions ?? "More options"}</summary>
            <div>
              {showShare ? (
                <a
                  href="#share"
                  onClick={(e) => {
                    e.preventDefault();
                    void share();
                  }}
                >
                  {s.shareLink}
                </a>
              ) : null}
              <a
                href="#download"
                data-download-result
                data-shipsite-export="txt"
                onClick={(e) => {
                  e.preventDefault();
                  download();
                }}
              >
                {s.downloadLink}
              </a>
              <a
                href="#reset"
                onClick={(e) => {
                  e.preventDefault();
                  resetRemoved();
                }}
              >
                {s.resetLink}
              </a>
            </div>
          </details>
        </div>

        <p className="countbadge" id="statusLine" aria-live="polite">
          {status}
        </p>
      </div>
      </div>
    </section>
  );
}
