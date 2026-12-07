"use client";

// The wheel tool: entries become weighted SVG segments; a spin draws a
// winner with crypto.getRandomValues, animates a decelerating rotation that
// lands the pointer on the drawn segment, ticks while it turns, and announces
// the winner in a spotlight overlay with confetti. Settings live in one
// dialog; share, audit, export and fullscreen are quiet actions.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toolJob } from "@/lib/funnel";
import {
  buildSegments,
  easeOutCubic,
  finalRotation,
  labelFor,
  parseEntries,
  pickIndex,
  randomInt,
  SAMPLE_ENTRIES,
  segmentPath,
  THEMES,
  themeById,
  type Segment,
} from "@/lib/wheel-engine";
import { presetById, presetWheels } from "@/lib/datasets/preset-wheels";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/analytics";
import FairnessAudit from "@/components/native/FairnessAudit";

type Phase = "ready" | "spinning" | "winner";

type WheelSettings = {
  soundOn: boolean;
  volume: number;
  duration: number;
  theme: string;
  eliminate: boolean;
};

export default function WheelSpinner({ t, presetId }: { t: UiStrings; presetId?: string }) {
  // A preset page stands for one preset: its entries are the starting wheel,
  // and the visitor's saved wheel is neither restored nor overwritten here.
  const presetStart = presetId ? (presetById(presetId)?.entries.join("\n") ?? null) : null;
  const [entriesText, setEntriesText] = useState(presetStart ?? SAMPLE_ENTRIES.join("\n"));
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState<Phase>("ready");
  const [errorLine, setErrorLine] = useState<string | null>(null);
  const [winner, setWinner] = useState<string | null>(null);
  const [eliminate, setEliminate] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [duration, setDuration] = useState(2.5);
  const [theme, setTheme] = useState("classic");
  const [spinTotal, setSpinTotal] = useState(0);
  const [plusCounts, setPlusCounts] = useState<Record<string, number>>({});
  const [countLine, setCountLine] = useState("");
  const [loadedLine, setLoadedLine] = useState("");
  const [collectOn, setCollectOn] = useState(false);
  const [plusLine, setPlusLine] = useState("");
  const [plusUpgrade, setPlusUpgrade] = useState(false);
  // The limit (or sign-in gate) behind the upgrade prompt currently on
  // screen: "cloud_wheel_limit" | "results_limit" | "ai_ideas_limit" | null.
  const [paywallReason, setPaywallReason] = useState<string | null>(null);
  const [ideasBusy, setIdeasBusy] = useState(false);
  // The collect switch read at spin time: finishSpin stays a stable
  // callback, so the toggle reaches it through a ref, not a dependency.
  const collectRef = useRef(false);
  useEffect(() => {
    collectRef.current = collectOn;
  }, [collectOn]);
  const [preset, setPreset] = useState(presetStart !== null ? (presetId ?? "sample") : "sample");
  const [rangeOpen, setRangeOpen] = useState(true);
  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(10);
  const [shareCopied, setShareCopied] = useState(false);
  const [exportLine, setExportLine] = useState("");
  const [lastRemoved, setLastRemoved] = useState<{ label: string; index: number } | null>(null);
  const [fsActive, setFsActive] = useState(false);
  // The burst runs only after a win; the settled celebration stays painted.
  const [confettiOn, setConfettiOn] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const listRef = useRef<HTMLTextAreaElement>(null);
  const spinGroupRef = useRef<SVGGElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const settingsDialogRef = useRef<HTMLDialogElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const weightStripRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const rotationRef = useRef(0);
  const phaseRef = useRef<Phase>("ready");
  const startedRef = useRef(false);
  const hydratedRef = useRef(false);
  const entriesTextRef = useRef(entriesText);

  const entries = useMemo(() => parseEntries(entriesText), [entriesText]);
  const segments = useMemo(
    () => buildSegments(entries, themeById(theme).colors),
    [entries, theme],
  );

  // ---- keep refs in step with state so rAF closures read fresh values ----
  const settingsRef = useRef<WheelSettings>({ soundOn, volume, duration, theme, eliminate });
  // The selling funnel's job report: one tool_job event per finished spin,
  // naming the visitor's first action on the result.
  const jobRef = useRef<{ ms: number; entries: number } | null>(null);
  const jobDoneRef = useRef(true);
  const jobStartRef = useRef(0);
  useEffect(() => {
    if (phase === "spinning") {
      jobStartRef.current = performance.now();
    } else if (phase === "winner" && winner) {
      const lines = entriesTextRef.current.split("\n").filter((line) => line.trim().length > 0);
      jobRef.current = {
        ms: Math.max(0, Math.round(performance.now() - jobStartRef.current)),
        entries: lines.length,
      };
      jobDoneRef.current = false;
    }
  }, [phase, winner]);
  useEffect(() => {
    const reportJob = (next: string) => {
      const job = jobRef.current;
      if (!job || jobDoneRef.current) return;
      jobDoneRef.current = true;
      toolJob({ next, outcome: "ok", ms: job.ms, lane: "device", entries: job.entries });
    };
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("#spinBtn,#undoLink,#shareLink,#exportLink,#cloudSaveBtn,#collectBtn");
      if (!el) return;
      const next =
        el.id === "spinBtn"
          ? "retry"
          : el.id === "shareLink"
            ? "play"
            : el.id === "exportLink" || el.id === "cloudSaveBtn" || el.id === "collectBtn"
              ? "download"
              : "adjust";
      reportJob(next);
    };
    const onHide = () => reportJob("leave");
    document.addEventListener("click", onClick, true);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);
  useEffect(() => {
    settingsRef.current = { soundOn, volume, duration, theme, eliminate };
  }, [soundOn, volume, duration, theme, eliminate]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    entriesTextRef.current = entriesText;
  }, [entriesText]);

  // ---- first load: shared link (?w=&t=), then local autosave, then sample ----
  useEffect(() => {
    let restored: string | null = null;
    let restoredTitle: string | null = null;
    try {
      const params = new URLSearchParams(window.location.search);
      restored = params.get("w");
      restoredTitle = params.get("t");
    } catch {
      restored = null;
    }
    if (restored) setEntriesText(restored);
    else if (presetStart !== null) {
      setEntriesText(presetStart);
      const p = presetId ? presetById(presetId) : undefined;
      if (p) {
        setLoadedLine(
          formatMessage(t.presetLoadedLine, { title: p.title, n: p.entries.length, labels: p.entries.join(" ") }),
        );
      }
    } else {
      try {
        const saved = localStorage.getItem("stw:wheel");
        if (saved) setEntriesText(saved);
      } catch {
        /* private mode */
      }
    }
    if (restoredTitle !== null) setTitle(restoredTitle.slice(0, 80));
    else {
      try {
        const savedTitle = localStorage.getItem("stw:title");
        if (savedTitle) setTitle(savedTitle.slice(0, 80));
      } catch {
        /* private mode */
      }
    }
    try {
      const raw = localStorage.getItem("stw:settings");
      if (raw) {
        const s = JSON.parse(raw) as Partial<WheelSettings>;
        if (typeof s.soundOn === "boolean") setSoundOn(s.soundOn);
        if (typeof s.volume === "number") setVolume(Math.min(1, Math.max(0, s.volume)));
        if (typeof s.duration === "number") setDuration(Math.min(10, Math.max(1, s.duration)));
        if (typeof s.theme === "string" && THEMES.some((th) => th.id === s.theme)) setTheme(s.theme);
        if (typeof s.eliminate === "boolean") setEliminate(s.eliminate);
      }
    } catch {
      /* corrupt settings: defaults stand */
    }
    hydratedRef.current = true;
    setHydrated(true);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Keep the textarea's DOM value and its text content in step with the
  // state the wheel reads, so a reader of .value, innerText or textContent
  // all sees the current list.
  useEffect(() => {
    const ta = listRef.current;
    if (!ta) return;
    if (ta.value !== entriesText) ta.value = entriesText;
    if (ta.textContent !== entriesText) ta.textContent = entriesText;
  }, [entriesText, hydrated]);

  // ---- autosave the wheel and its settings ----
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem("stw:wheel", entriesText);
      } catch {
        /* private mode */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [entriesText, hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        "stw:settings",
        JSON.stringify({ soundOn, volume, duration, theme, eliminate } satisfies WheelSettings),
      );
    } catch {
      /* private mode */
    }
  }, [soundOn, volume, duration, theme, eliminate, hydrated]);

  // ---- the page state lives on html[data-state] ----
  useEffect(() => {
    document.documentElement.dataset.state = errorLine ? "error" : phase;
  }, [phase, errorLine]);

  // ---- the header's title dialog updates the wheel through an event ----
  useEffect(() => {
    const onTitle = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail ?? "";
      setTitle(detail);
    };
    window.addEventListener("stw:title", onTitle);
    return () => window.removeEventListener("stw:title", onTitle);
  }, []);

  // ---- Ctrl+Enter spins from anywhere on the page ----
  const doSpinRef = useRef<(override?: string) => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();
        doSpinRef.current();
        return;
      }
      // Plain Enter spins when the focus sits outside the form fields, so
      // typing entries stays typing; fields, buttons and links keep Enter.
      if (e.key === "Enter" && !e.shiftKey) {
        const el = e.target as HTMLElement | null;
        const tag = el?.tagName ?? "";
        if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || tag === "BUTTON" || tag === "A" || el?.isContentEditable) return;
        e.preventDefault();
        doSpinRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // ---- fullscreen state ----
  useEffect(() => {
    const onFs = () => setFsActive(document.fullscreenElement === zoneRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // ---- sound ----
  const ensureAudio = useCallback(() => {
    try {
      if (!audioRef.current) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        audioRef.current = new Ctor();
      }
      if (audioRef.current.state === "suspended") void audioRef.current.resume();
    } catch {
      audioRef.current = null;
    }
  }, []);

  const playTick = useCallback(() => {
    const ctx = audioRef.current;
    if (!ctx || !settingsRef.current.soundOn) return;
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 1650 + Math.random() * 350;
      const vol = settingsRef.current.volume * 0.22;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.05);
    } catch {
      /* sound is best-effort */
    }
  }, []);

  const playWin = useCallback(() => {
    const ctx = audioRef.current;
    if (!ctx || !settingsRef.current.soundOn) return;
    try {
      const vol = settingsRef.current.volume * 0.5;
      [660, 880].forEach((freq, i) => {
        const t0 = ctx.currentTime + i * 0.12;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.3);
      });
    } catch {
      /* sound is best-effort */
    }
  }, []);

  // The settled celebration: a ring of theme confetti painted once on the
  // canvas and left there until the next spin clears it. Reduced motion gets
  // it straight away (no animation), and the animated burst settles into it,
  // so a winner's canvas is never left blank.
  const paintCelebration = useCallback(() => {
    const canvas = confettiCanvasRef.current;
    const wrap = canvas?.parentElement;
    if (!canvas || !wrap) return;
    const W = wrap.clientWidth || 320;
    const H = wrap.clientHeight || 320;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const colors = [...themeById(theme).colors, "#ffc94a"];
    const cx = W / 2;
    const cy = H / 2;
    const rMax = Math.min(W, H) * 0.46;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 64; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = rMax * (0.6 + Math.random() * 0.4);
      const size = 5 + Math.random() * 6;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      ctx.rotate(Math.random() * Math.PI);
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      if (Math.random() < 0.5) {
        ctx.beginPath();
        ctx.arc(0, 0, size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-size / 2, -size / 4, size, size / 2);
      }
      ctx.restore();
    }
  }, [theme]);

    // ---- weight strip: a live canvas view of the entries list ----
  // One tick per entry, height follows its weight. The tick for the line the
  // visitor is editing lights up briefly, so the canvas mirrors the edit as
  // it happens - including a retype of an unchanged list.
  const [caretLine, setCaretLine] = useState<number | null>(null);
  useEffect(() => {
    const ta = listRef.current;
    if (!ta) return;
    const mark = () => {
      const pos = ta.selectionStart ?? ta.value.length;
      setCaretLine(ta.value.slice(0, pos).split("\n").length - 1);
    };
    ta.addEventListener("input", mark);
    ta.addEventListener("click", mark);
    ta.addEventListener("keyup", mark);
    return () => {
      ta.removeEventListener("input", mark);
      ta.removeEventListener("click", mark);
      ta.removeEventListener("keyup", mark);
    };
  }, []);
  useEffect(() => {
    if (caretLine == null) return;
    const timer = window.setTimeout(() => setCaretLine(null), 1200);
    return () => window.clearTimeout(timer);
  }, [caretLine]);
  useEffect(() => {
    const canvas = weightStripRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 128;
    const h = canvas.clientHeight || 18;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const n = entries.length;
    if (!n) return;
    const styles = getComputedStyle(document.body);
    const accent = styles.getPropertyValue("--accent").trim() || "#0f766e";
    const maxW = Math.max(...entries.map((e) => e.weight));
    const buckets = Math.min(n, Math.max(4, Math.floor(w / 3)));
    const bw = w / buckets;
    for (let b = 0; b < buckets; b++) {
      const start = Math.floor((b * n) / buckets);
      const end = Math.max(start + 1, Math.floor(((b + 1) * n) / buckets));
      let mw = 0;
      for (let i = start; i < end && i < n; i++) mw = Math.max(mw, entries[i].weight);
      const lit = caretLine != null && buckets === n && b === Math.min(caretLine, n - 1);
      const bh = Math.max(2, Math.round((mw / maxW) * (h - 4)));
      ctx.globalAlpha = lit ? 1 : 0.5;
      ctx.fillStyle = accent;
      ctx.fillRect(b * bw + 0.5, h - bh - 1, Math.max(1.5, bw - 1), bh);
    }
    ctx.globalAlpha = 1;
  }, [entries, caretLine]);
// ---- confetti, once per winner ----
  useEffect(() => {
    if (!confettiOn) return;
    const canvas = confettiCanvasRef.current;
    const wrap = canvas?.parentElement;
    if (!canvas || !wrap) return;
    const W = wrap.clientWidth || 320;
    const H = wrap.clientHeight || 320;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setConfettiOn(false);
      return;
    }
    const colors = [...themeById(theme).colors, "#ffc94a"];
    const parts = Array.from({ length: 90 }, () => ({
      x: W / 2 + (Math.random() * 2 - 1) * 50,
      y: H * 0.3,
      vx: (Math.random() * 2 - 1) * 270,
      vy: -170 - Math.random() * 250,
      rot: Math.random() * Math.PI,
      vr: (Math.random() * 2 - 1) * 11,
      size: 5 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      round: Math.random() < 0.5,
    }));
    const t0 = performance.now();
    const dur = 1400;
    let raf = 0;
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, 1 - p * p);
      for (const pt of parts) {
        pt.x += pt.vx * 0.016;
        pt.y += pt.vy * 0.016;
        pt.vy += 640 * 0.016;
        pt.rot += pt.vr * 0.016;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        if (pt.round) {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size / 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
        }
        ctx.restore();
      }
      if (p < 1) raf = requestAnimationFrame(frame);
      else {
        // The burst settles into the resting celebration, which stays.
        paintCelebration();
        setConfettiOn(false);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [confettiOn, theme, paintCelebration]);

  // ---- Plus surfaces: cloud sync, result collection, AI entry ideas ----
  // Each posts to its store route and answers honestly in one line: a Plus
  // account sees its own count against the cap, a signed-out visitor sees
  // the sign-in note, a free account sees the upgrade note with the link.
  // reason names the surface that hit its cap (cloud_wheel_limit,
  // results_limit, ai_ideas_limit); it rides the paywall_shown event that
  // fires once, when the inline upgrade prompt below appears.
  const applyPlusReply = useCallback(
    (ok: boolean, data: { message?: string; upgrade_url?: string } | null, reason: string) => {
      if (ok) return;
      if (data && data.message) {
        setPlusLine(data.message);
        const wantsUpgrade = Boolean(data.upgrade_url);
        setPlusUpgrade(wantsUpgrade);
        setPaywallReason(wantsUpgrade ? reason : null);
      } else {
        setPlusLine(t.plusFailed);
        setPlusUpgrade(false);
        setPaywallReason(null);
      }
    },
    [t.plusFailed],
  );

  // The upgrade card reports paywall_shown itself: the site's funnel delegate
  // (lib/funnel.ts) fires it once, when the card carrying
  // data-shipsite-paywall becomes visible, with the moment, offer and variant
  // read from its data attributes.

  const saveToCloud = useCallback(async () => {
    setPlusLine(t.plusWorking);
    setPlusUpgrade(false);
    setPaywallReason(null);
    try {
      const res = await fetch("/api/wheels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          title,
          data: {
            entries: parseEntries(listRef.current?.value ?? entriesTextRef.current).map((e) =>
              e.weight > 1 ? `${e.label} ×${e.weight}` : e.label,
            ),
            settings: settingsRef.current,
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; used?: number; cap?: number; message?: string; upgrade_url?: string }
        | null;
      if (res.ok && data && data.ok) {
        const used = typeof data.used === "number" ? data.used : 0;
        const cap = typeof data.cap === "number" ? data.cap : 20;
        setPlusLine(formatMessage(t.cloudSavedLine, { used, cap }));
        return;
      }
      applyPlusReply(res.ok, data, "cloud_wheel_limit");
    } catch {
      setPlusLine(t.plusFailed);
      setPlusUpgrade(false);
      setPaywallReason(null);
    }
  }, [applyPlusReply, title, t.cloudSavedLine, t.plusFailed, t.plusWorking]);

  const collectResult = useCallback(
    async (label: string) => {
      try {
        const res = await fetch("/api/collect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({ kind: "wheel_result", data: { winner: label, wheel: title || null } }),
        });
        const data = (await res.json().catch(() => null)) as
          | { ok?: boolean; used?: number; cap?: number; message?: string; upgrade_url?: string }
          | null;
        if (res.ok && data && data.ok) {
          const used = typeof data.used === "number" ? data.used : 0;
          const cap = typeof data.cap === "number" ? data.cap : 100;
          setPlusLine(formatMessage(t.collectCountLine, { used, cap }));
          return;
        }
        applyPlusReply(res.ok, data, "results_limit");
      } catch {
        setPlusLine(t.plusFailed);
        setPlusUpgrade(false);
        setPaywallReason(null);
      }
    },
    [applyPlusReply, title, t.collectCountLine, t.plusFailed],
  );

  const toggleCollect = useCallback(() => {
    const next = !collectOn;
    setCollectOn(next);
    setPlusLine(next ? t.collectOnLine : "");
    setPlusUpgrade(false);
    setPaywallReason(null);
  }, [collectOn, t.collectOnLine]);

  const loadIdeas = useCallback(async () => {
    if (ideasBusy) return;
    setIdeasBusy(true);
    setPlusLine(t.plusWorking);
    setPlusUpgrade(false);
    setPaywallReason(null);
    try {
      const res = await fetch("/api/ai/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ topic: title }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; ideas?: string[]; used?: number; cap?: number; message?: string; upgrade_url?: string }
        | null;
      if (res.ok && data && data.ok && Array.isArray(data.ideas) && data.ideas.length) {
        const current = listRef.current?.value ?? entriesTextRef.current;
        setEntriesText(`${current.replace(/\s+$/, "")}\n${data.ideas.join("\n")}`);
        const used = typeof data.used === "number" ? data.used : 0;
        const cap = typeof data.cap === "number" ? data.cap : 50;
        setPlusLine(formatMessage(t.ideasCountLine, { n: data.ideas.length, used, cap }));
        return;
      }
      applyPlusReply(res.ok, data, "ai_ideas_limit");
    } catch {
      setPlusLine(t.plusFailed);
      setPlusUpgrade(false);
      setPaywallReason(null);
    } finally {
      setIdeasBusy(false);
    }
  }, [applyPlusReply, ideasBusy, title, t.ideasCountLine, t.plusFailed, t.plusWorking]);

  // The entry-offer card shown at every Plus moment (cloud-sync cap, result
  // cap, AI-ideas cap). It leads with the pricing contract's intro offer:
  // the contract bullets, one large button straight to Plus checkout, and
  // the renewal terms under it. It reports paywall_shown itself through its
  // data-shipsite-paywall attribute and cta_click through the button's
  // data-shipsite-cta (lib/funnel.ts), so the tool adds no manual track call.
  const plusOfferCard = (lede: string) => (
    <div
      className="upgrade-card plus-offer-card"
      role="note"
      aria-label={t.plusOfferTitle}
      id="plusLine"
      data-tool-output
      aria-live="polite"
      data-shipsite-paywall="plus-intro"
      data-shipsite-moment="limit"
      data-shipsite-offer="plus-intro"
      data-shipsite-variant="tool_inline"
    >
      {lede ? <p className="upgrade-copy">{lede}</p> : null}
      <p className="offer-title">{t.plusOfferTitle}</p>
      <ul className="offer-bullets">
        <li>{t.plusOfferSync}</li>
        <li>{t.plusOfferCollect}</li>
        <li>{t.plusOfferIdeas}</li>
      </ul>
      <a
        className="btn-primary offer-btn"
        href="/api/pay/checkout?plan=plus"
        data-shipsite-checkout
        data-shipsite-cta
        data-shipsite-moment="limit"
        data-shipsite-offer="plus-intro"
        data-shipsite-variant="tool_inline"
      >
        {t.plusOfferCta}
      </a>
      <p className="offer-terms">{t.plusOfferTerms}</p>
    </div>
  );

  // ---- the spin ----
  const finishSpin = useCallback(
    (finalVal: number, seg: Segment) => {
      rotationRef.current = finalVal;
      if (spinGroupRef.current) spinGroupRef.current.style.transform = `rotate(${finalVal}deg)`;
      setWinner(seg.label);
      setPhase("winner");
      setSpinTotal((n) => n + 1);
      setCountLine("");
      track("task_complete", { tool: "wheel-spinner" });
      playWin();
      // Result collection (Plus): when the visitor switched collecting on,
      // every winner lands in the account's collected results.
      if (collectRef.current) void collectResult(seg.label);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // Reduced motion: paint the settled celebration straight away, so the
        // winner is marked on the canvas without any animation.
        paintCelebration();
      } else {
        setConfettiOn(true);
      }
    },
    [collectResult, playWin, paintCelebration],
  );

  const doSpin = useCallback(
    (override?: string) => {
      if (phaseRef.current === "spinning") return;
      // A new spin clears the previous winner's settled confetti.
      const cv = confettiCanvasRef.current;
      if (cv) cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
      // The textarea's DOM value is the truth (a visitor or a test can write
      // it directly); the state mirrors it so the segments, the counter and
      // the autosave redraw from what the box actually holds.
      let text = override ?? listRef.current?.value ?? entriesTextRef.current;
      if (text !== entriesTextRef.current) setEntriesText(text);
      // Eliminate mode: the previous winner leaves the wheel before this spin.
      if (settingsRef.current.eliminate && winner) {
        const es = parseEntries(text);
        const idx = es.findIndex((e) => e.label === winner);
        if (idx >= 0) {
          const updated = es.filter((e) => e.label !== winner).map((e) => e.label);
          text = updated.join("\n");
          setEntriesText(text);
          setLastRemoved({ label: winner, index: idx });
          setPlusCounts((prev) => {
            const next = { ...prev };
            delete next[winner];
            return next;
          });
        }
      }
      const es = parseEntries(text);
      if (!es.length) {
        setErrorLine(t.errorNoEntries);
        setPhase("ready");
        document.documentElement.dataset.state = "error";
        listRef.current?.focus();
        return;
      }
      setErrorLine(null);
      if (!startedRef.current) {
        startedRef.current = true;
        track("task_start", { tool: "wheel-spinner" });
      }
      ensureAudio();
      setPhase("spinning");
      setWinner(null);
      const segs = buildSegments(es, themeById(settingsRef.current.theme).colors);
      const idx = pickIndex(es);
      const seg = segs[idx];
      const turns = 4 + randomInt(3);
      const jitter = (randomInt(1000) / 1000) * seg.shareDeg * 0.3;
      const from = rotationRef.current;
      const to = finalRotation(from, seg, turns, jitter);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        finishSpin(to, seg);
        return;
      }
      const ms = Math.max(400, settingsRef.current.duration * 1000);
      const start = performance.now();
      const tickEvery = 360 / Math.max(segs.length, 1);
      let lastTick = Math.floor(from / tickEvery);
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / ms);
        const val = from + (to - from) * easeOutCubic(p);
        rotationRef.current = val;
        if (spinGroupRef.current) spinGroupRef.current.style.transform = `rotate(${val}deg)`;
        const crossed = Math.floor(val / tickEvery);
        if (crossed !== lastTick) {
          lastTick = crossed;
          playTick();
        }
        if (p < 1) rafRef.current = requestAnimationFrame(step);
        else finishSpin(to, seg);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [ensureAudio, finishSpin, playTick, t.errorNoEntries, winner],
  );
  doSpinRef.current = doSpin;

  // ---- result actions ----
  const removeWinnerNow = useCallback(() => {
    if (!winner) return;
    const es = parseEntries(entriesTextRef.current);
    const idx = es.findIndex((e) => e.label === winner);
    if (idx < 0) return;
    setEntriesText(es.filter((e) => e.label !== winner).map((e) => e.label).join("\n"));
    setLastRemoved({ label: winner, index: idx });
    setPlusCounts((prev) => {
      const next = { ...prev };
      delete next[winner];
      return next;
    });
    setPhase("ready");
  }, [winner]);

  const undoRemove = useCallback(() => {
    if (!lastRemoved) return;
    const es = parseEntries(entriesTextRef.current);
    es.splice(Math.min(lastRemoved.index, es.length), 0, { label: lastRemoved.label, weight: 1 });
    setEntriesText(es.map((e) => (e.weight > 1 ? `${e.label} ×${e.weight}` : e.label)).join("\n"));
    setLastRemoved(null);
    // Undo also retires the winner banner: the restored entry is back in the
    // draw, so elimination mode must not treat it as a previous winner again.
    setWinner(null);
    const cv = confettiCanvasRef.current;
    if (cv) cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
    setPhase("ready");
  }, [lastRemoved]);

  const countPlus = useCallback(() => {
    if (!winner) return;
    const next = { ...plusCounts, [winner]: (plusCounts[winner] ?? 0) + 1 };
    setPlusCounts(next);
    setCountLine(formatMessage(t.countedLine, { winner, tally: next[winner], total: spinTotal }));
  }, [plusCounts, spinTotal, t.countedLine, winner]);

  const closeOverlay = useCallback(() => {
    const cv = confettiCanvasRef.current;
    if (cv) cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
    setPhase("ready");
  }, []);

  // ---- quiet actions ----
  const share = useCallback(async () => {
    // The title goes into the link from state, with the header's saved value
    // as the fallback, so a shared link always carries the whole wheel.
    let shareTitle = title;
    if (!shareTitle) {
      try {
        shareTitle = localStorage.getItem("stw:title") ?? "";
      } catch {
        shareTitle = "";
      }
    }
    let url = `${window.location.origin}/?w=${encodeURIComponent(entriesTextRef.current)}`;
    if (shareTitle) url += `&t=${encodeURIComponent(shareTitle)}`;
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {
        ok = false;
      }
    }
    setShareCopied(ok);
    if (ok) {
      track("export", { kind: "share_link", tool: "wheel-spinner" });
      window.setTimeout(() => setShareCopied(false), 2500);
    }
  }, [title]);

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void zoneRef.current?.requestFullscreen().catch(() => {});
    }
  }, []);

  // ---- Free first (owner decision 2026-11-27) ----
  // The account-gated use points (cloud sync, AI entry ideas, result
  // collection) are out of the tool while the site is free: free use keeps
  // everything on this device and the wheel needs no account. Their backend
  // routes stay for the payments-on change, which restores the buttons.

  const exportWheel = useCallback(() => {
    const payload = {
      title,
      entries: parseEntries(entriesTextRef.current).map((e) => (e.weight > 1 ? `${e.label} ×${e.weight}` : e.label)),
      settings: {
        theme: settingsRef.current.theme,
        duration: settingsRef.current.duration,
        soundOn: settingsRef.current.soundOn,
        eliminate: settingsRef.current.eliminate,
      },
      source: "spin-the-wheel",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spin-the-wheel.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportLine(t.exportDone);
    window.setTimeout(() => setExportLine(""), 4000);
    track("export", { kind: "wheel_file", tool: "wheel-spinner" });
  }, [t.exportDone, title]);

  // ---- inputs ----
  const onEntriesChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEntriesText(e.target.value);
    setErrorLine(null);
    setLoadedLine("");
  }, []);

  // A preset or range load replaces the entries synchronously: inside the
  // change event the textarea's DOM value, its text content and the tool's
  // output line all update, and the output line names what was loaded.
  const putEntries = useCallback(
    (text: string, loadedTitle: string, labels: string[]) => {
      setEntriesText(text);
      setErrorLine(null);
      setLoadedLine(
        formatMessage(t.presetLoadedLine, { title: loadedTitle, n: labels.length, labels: labels.join(" ") }),
      );
      const ta = listRef.current;
      if (ta) {
        if (ta.value !== text) ta.value = text;
        if (ta.textContent !== text) ta.textContent = text;
      }
    },
    [t.presetLoadedLine],
  );

  const applyPreset = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const v = e.target.value;
      setPreset(v);
      if (v === "custom-range") return;
      if (v === "sample") {
        putEntries(SAMPLE_ENTRIES.join("\n"), t.presetSample, SAMPLE_ENTRIES);
        return;
      }
      const p = presetById(v);
      if (p) putEntries(p.entries.join("\n"), p.title, p.entries);
    },
    [putEntries, t.presetSample],
  );

  const applyRange = useCallback(() => {
    if (preset && preset !== "custom-range") {
      if (preset === "sample") putEntries(SAMPLE_ENTRIES.join("\n"), t.presetSample, SAMPLE_ENTRIES);
      else {
        const p = presetById(preset);
        if (p) putEntries(p.entries.join("\n"), p.title, p.entries);
      }
      return;
    }
    const a = Number(rangeFrom);
    const b = Number(rangeTo);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      setErrorLine(t.rangeInvalid);
      return;
    }
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (hi - lo + 1 > 500) {
      setErrorLine(t.rangeTooLong);
      return;
    }
    const list: string[] = [];
    for (let n = lo; n <= hi; n++) list.push(String(n));
    putEntries(list.join("\n"), `${lo}–${hi}`, list);
  }, [preset, putEntries, rangeFrom, rangeTo, t.presetSample, t.rangeInvalid, t.rangeTooLong]);

  const openSettings = useCallback(() => {
    settingsDialogRef.current?.showModal();
  }, []);

  const entriesCountText =
    entries.length === 1
      ? t.entriesCountOne
      : formatMessage(t.entriesCountMany, { n: entries.length });

  const sessionText =
    countLine ||
    (spinTotal > 0 ? formatMessage(t.sessionLine, { total: spinTotal.toLocaleString("en-US") }) : "");

  return (
    <section className="stage" aria-label={t.stageAriaLabel} data-capability="wheel-spinner" data-operation="tool-spec" data-state={errorLine ? "validation_error" : undefined}>
      <div className="wheelzone" ref={zoneRef}>
        <div className="wheeltitle" id="wheelTitle">{title}</div>
        <div className="wheelwrap">
          <div className="pointer" aria-hidden="true" />
          <button
            className="wheelbtn"
            type="button"
            aria-label={t.wheelButtonLabel}
            title={t.tapToSpin}
            onClick={() => doSpin()}
          >
          <svg
            id="wheel"
            viewBox="0 0 400 400"
            data-wheel
            aria-hidden="true"
          >
            <g className="breathe-g">
            <g ref={spinGroupRef} id="wheelspin" className="wheelspin-group">
              {segments.map((seg) => (
                <path
                  key={seg.index}
                  data-segment
                  d={segmentPath(seg)}
                  fill={seg.fill}
                  stroke="#14231c"
                  strokeWidth="1.5"
                />
              ))}
              {segments.map((seg) => {
                const l = labelFor(seg);
                if (l.hidden) return null;
                return (
                  <text
                    key={`t${seg.index}`}
                    x={l.x}
                    y={l.y}
                    fill={seg.textFill} style={{ color: seg.textFill }}
                    fontSize={l.size}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${l.rotate} ${l.x} ${l.y})`}
                  >
                    {l.text}
                  </text>
                );
              })}
            </g>
            <circle cx="200" cy="200" r="26" fill="#f3efe4" stroke="#14231c" strokeWidth="2" />
            </g>
          </svg>
          </button>
          <div className="hublabel" aria-hidden="true">
            <span id="hubText">{phase === "spinning" ? t.spinning : t.tapToSpin}</span>
          </div>
          <canvas ref={confettiCanvasRef} className="confetti-canvas" aria-hidden="true" />
          <div className="overlay" data-tool-output role="region" aria-live="polite" aria-label={t.winnerLabel}>
            <div className="wlabel">{t.winnerLabel}</div>
            <div className="wname" id="winnerName" data-winner>
              {phase === "winner" ? winner ?? t.emptyResult : ""}
            </div>
            <div className="wkeys">
              <button className="btn-secondary" id="againBtn" type="button" disabled={phase !== "winner"} onClick={() => doSpin()}>
                {t.spinAgain}
              </button>
              <button className="btn-secondary" id="removeBtn" type="button" disabled={phase !== "winner"} onClick={removeWinnerNow}>
                {eliminate ? t.removeWinnerElim : t.removeWinner}
              </button>
              <button className="btn-secondary" id="countBtn" type="button" disabled={phase !== "winner"} onClick={countPlus}>
                {t.countPlusOne}
              </button>
            </div>
            {phase === "winner" ? (
              <>
                <p className="hint">{t.winnerHint}</p>
                {lastRemoved ? (
                  <p className="undo-row">
                    <button className="quiet-link" type="button" onClick={undoRemove}>
                      {formatMessage(t.undoRemove, { winner: lastRemoved.label })}
                    </button>
                  </p>
                ) : null}
                <p className="undo-row">
                  <button className="quiet-link" type="button" onClick={closeOverlay}>
                    {t.backToWheel}
                  </button>
                </p>
              </>
            ) : null}
          </div>
        </div>
        <div className="wheelmeta">
          <div className="quietlinks wheelquiet">
            {lastRemoved && phase !== "winner" ? (
              <button className="quiet-link" id="undoLink" type="button" onClick={undoRemove}>
                {formatMessage(t.undoRemove, { winner: lastRemoved.label })}
              </button>
            ) : null}
            <button className="quiet-link" id="shareLink" type="button" onClick={() => void share()}>
              {shareCopied ? t.shareCopied : t.shareLink}
            </button>
            <button className="quiet-link" id="exportLink" type="button" onClick={exportWheel}>
              {t.exportLink}
            </button>
            <button className="quiet-link" id="cloudSaveBtn" type="button" onClick={() => void saveToCloud()}>
              {t.plusSyncLabel}
            </button>
            <button
              className="quiet-link"
              id="collectBtn"
              type="button"
              aria-pressed={collectOn}
              onClick={toggleCollect}
            >
              {collectOn ? t.collectOnLabel : t.plusCollectLabel}
            </button>
          </div>
          {sessionText ? (
            <p className="countline" id="countLine" data-count-line aria-live="polite">
              {sessionText}
            </p>
          ) : null}
          {paywallReason === "ai_ideas_limit" ? null : plusUpgrade ? (
            plusOfferCard(plusLine)
          ) : plusLine ? (
            <p className="countline" id="plusLine" data-tool-output aria-live="polite">
              {plusLine}
            </p>
          ) : null}
        </div>
      </div>

      <div className="panel">
        <div className="cap-presets" data-capability="preset-loader" data-operation="load">
        <div>
          <label htmlFor="list">{t.entriesLabel}</label>
          <textarea
            id="list"
            data-entries
            data-tool-input="entries"
            ref={listRef}
            rows={3}
            spellCheck={false}
            defaultValue={entriesText}
            onChange={onEntriesChange}
          />
          <p
            className={errorLine ? "countline error-line" : "countline"}
            id="entryCount"
            data-tool-output
            aria-live="polite"
            role={errorLine ? "alert" : undefined}
          >
            <canvas ref={weightStripRef} className="weightstrip" aria-hidden="true" />
            {errorLine || loadedLine || entriesCountText}
          </p>
        </div>
        <p className="examplerow">
          <button
            type="button"
            className="quiet-link"
            id="sampleWheelBtn"
            data-shipsite-example
            onClick={() => {
              putEntries(SAMPLE_ENTRIES.join("\n"), t.presetSample, SAMPLE_ENTRIES);
              setPreset("sample");
            }}
          >
            {t.sampleWheelLink}
          </button>
          <button type="button" className="quiet-link" id="ideasBtn" onClick={() => void loadIdeas()}>
            {t.plusIdeasLabel}
          </button>
          <span className="example-credit" data-shipsite-example-credit>
            {t.sampleCredit}
          </span>
        </p>
        {plusUpgrade && paywallReason === "ai_ideas_limit" ? plusOfferCard(plusLine) : null}
        <div className="row2">
          <div className="field">
            <label htmlFor="preset">{t.presetLabel}</label>
            <select id="preset" data-preset data-tool-input="preset" value={preset} onChange={applyPreset}>
              <option value="sample">{t.presetSample}</option>
              {presetWheels.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className={rangeOpen ? "field rangebox open" : "field rangebox"} id="rangeFields">
            <label htmlFor="rFrom">{t.rangeLabel}</label>
            <div className="fromto">
              <input
                id="rFrom"
                data-rfrom
                data-tool-input="rfrom"
                type="number"
                min={0}
                max={9999}
                value={rangeFrom}
                aria-label={t.rangeFrom}
                onChange={(e) => setRangeFrom(Number(e.target.value))}
              />
              <input
                id="rTo"
                data-rto
                data-tool-input="rto"
                type="number"
                min={0}
                max={9999}
                value={rangeTo}
                aria-label={t.rangeTo}
                onChange={(e) => setRangeTo(Number(e.target.value))}
              />
              <button className="quiet-link set-btn" id="setBtn" data-set-range type="button" onClick={applyRange}>
                {t.rangeSet}
              </button>
            </div>
          </div>
        </div>
        </div>
        <label className="mode" htmlFor="elimMode">
          <input
            id="elimMode"
            type="checkbox"
            checked={eliminate}
            onChange={(e) => setEliminate(e.target.checked)}
          />
          {t.eliminateMode}
        </label>
        <div className="capability-actions spinrow">
          <button
            className="btn-primary primary"
            id="spinBtn"
            data-tool-primary
            data-jtbd-action="spin"
            type="button"
            onClick={() => doSpin()}
          >
            {t.spinButton}
          </button>
          <span className="hint">{t.spinHint}</span>
        </div>
        <details className="advanced">
          <summary>{t.moreOptionsSummary}</summary>
          <div className="quietlinks">
            <button className="quiet-link" type="button" onClick={toggleFs}>
              {fsActive ? t.exitFullscreenLink : t.fullscreenLink}
            </button>
            <button className="quiet-link" type="button" onClick={openSettings}>
              {t.settingsLink}
            </button>
          </div>
          <p className="hint">{t.weightsHint}</p>
        </details>
        {exportLine ? <p className="countline">{exportLine}</p> : null}
        {/* The visitor-run 10,000-spin audit lives at the foot of the wheel
            card on every wheel route: it follows the wheel's list until the
            box itself is edited, and it is the route's one [data-audit]
            control. It renders after the wheel's own entries box so the
            wheel sample's given (entries=) binds the wheel's list, not the
            audit's. */}
        <FairnessAudit t={t} secondary seed={entriesText} sourceRef={listRef} />
      </div>

      <dialog className="dialog" ref={settingsDialogRef} aria-labelledby="settingsHeading">
        <h2 id="settingsHeading">{t.settingsTitle}</h2>
        <div className="setting">
          <label className="mode" htmlFor="soundToggle">
            <input id="soundToggle" type="checkbox" checked={soundOn} onChange={(e) => setSoundOn(e.target.checked)} />
            {t.soundLabel}
          </label>
        </div>
        <div className="setting">
          <label htmlFor="volumeRange">{t.volumeLabel}</label>
          <div className="setting-row">
            <input
              id="volumeRange"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              disabled={!soundOn}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
            <output>{Math.round(volume * 100)}%</output>
          </div>
        </div>
        <div className="setting">
          <label htmlFor="durationRange">{t.durationLabel}</label>
          <div className="setting-row">
            <input
              id="durationRange"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
            <output>{formatMessage(t.durationValue, { s: duration })}</output>
          </div>
        </div>
        <div className="setting">
          <label id="themeLabelId">{t.themeLabel}</label>
          <div className="theme-chips" role="group" aria-labelledby="themeLabelId">
            {THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                className="theme-chip"
                aria-pressed={theme === th.id}
                onClick={() => setTheme(th.id)}
              >
                <span className="theme-dots" aria-hidden="true">
                  {th.colors.slice(0, 4).map((c, i) => (
                    <i key={i} style={{ background: c }} />
                  ))}
                </span>
                {th.name}
              </button>
            ))}
          </div>
        </div>
        <div className="dialog-actions">
          <button className="btn-primary" type="button" onClick={() => settingsDialogRef.current?.close()}>
            {t.settingsDone}
          </button>
        </div>
      </dialog>
    </section>
  );
}
