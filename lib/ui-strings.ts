// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // toolStart: "Start",
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

// The wheel tool's own words (labels, states, results), by key, passed into
// the client tool as props — never literals inside the component.
export type WheelStringsType = {
  tapToSpin: string;
  spinning: string;
  winnerLabel: string;
  spinButton: string;
  spinAgain: string;
  removeWinner: string;
  countOne: string;
  addEntries: string;
  namesLabel: string;
  namesPlaceholder: string;
  rangeLabel: string;
  minLabel: string;
  maxLabel: string;
  keepRange: string;
  eliminateLabel: string;
  presetLabel: string;
  presetChoose: string;
  shareLink: string;
  downloadLink: string;
  resetLink: string;
  linkCopied: string;
  downloaded: string;
  resetDone: string;
  errorMaxMin: string;
  errorEmpty: string;
  fairLine: string;
  namesTab: string;
  rangeTab: string;
  ariaWheel: string;
  wheelTitleLabel: string;
  spinNow: string;
  setRange: string;
  modeLabel: string;
  removeWinnerNumber: string;
  entriesOnWheel: string;
  rangeOnWheel: string;
  winsLine: string;
  afterSpinLabel: string;
  keepEntries: string;
  removeWinnerOption: string;
  countOption: string;
  spinCount: string;
  spinHint?: string;
  moreOptions?: string;
  editEntries: string;
  /** The Plus offer card's small dismiss control (experiment exp-offer-feedback). */
  dismissOffer?: string;
  /** The offer-feedback ask shown after the offer card is dismissed (exp-offer-feedback). */
  feedbackAsk?: string;
  /** The short line that replaces the ask once a reason is picked. */
  feedbackThanks?: string;
  /** The five reasons' words, in OFFER_FEEDBACK_REASONS' order: once, price, quality, feature, privacy. */
  feedbackReasons?: readonly string[];
};

export const WHEEL_STRINGS: WheelStringsType = {
  tapToSpin: "Tap to spin",
  spinning: "Spinning…",
  winnerLabel: "Winner",
  spinButton: "Spin the wheel",
  spinAgain: "Spin again",
  removeWinner: "Remove winner",
  countOne: "Count +1",
  addEntries: "Add at least one option",
  namesLabel: "Names or options, one per line",
  namesPlaceholder: "Maya\nLeo\nPriya\nSam",
  rangeLabel: "Number range",
  minLabel: "Minimum",
  maxLabel: "Maximum",
  keepRange: "Keep the range",
  eliminateLabel: "Remove the winner each spin (elimination)",
  presetLabel: "Load a preset",
  presetChoose: "Choose…",
  shareLink: "Copy share link",
  downloadLink: "Download result as text",
  resetLink: "Reset removed entries",
  linkCopied: "Share link copied to your clipboard",
  downloaded: "Result downloaded as wheel-result.txt",
  resetDone: "Removed entries restored",
  spinNow: "Spin now",
  setRange: "Set a range",
  modeLabel: "Wheel type",
  removeWinnerNumber: "Remove the winning number",
  entriesOnWheel: "{n} entries on the wheel",
  rangeOnWheel: "Numbers {a}–{b}: {n} slices on the wheel",
  winsLine: "{name}: {n} wins",
  afterSpinLabel: "After the spin",
  keepEntries: "Keep all options",
  removeWinnerOption: "Remove the winner",
  countOption: "Keep and count wins",
  spinCount: "Spins completed here: {n}",
  spinHint: "One click or tap spins it.",
  moreOptions: "More options",
  editEntries: "Edit or remove an entry",
  dismissOffer: "Not now",
  feedbackAsk: "Not for you? Tell us why — it takes one tap.",
  feedbackThanks: "Thanks — noted.",
  feedbackReasons: ["Once", "Price", "Quality", "Feature", "Privacy"],
  errorMaxMin: "Maximum must be greater than minimum",
  errorEmpty: "Add at least one entry to spin",
  fairLine: "Fresh crypto-random draw every spin — nothing is uploaded.",
  namesTab: "Names / options",
  rangeTab: "Number range",
  ariaWheel: "Wheel spinner",
  wheelTitleLabel: "Wheel name",
};

/** The team generator tool's own words, by key, passed into it as props. */
export type TeamStringsType = {
  namesLabel: string;
  namesPlaceholder: string;
  teamsLabel: string;
  generateButton: string;
  redraw: string;
  errorTeamsFew: string;
  errorTeamsEmpty: string;
  privacyLine: string;
  namesCount: string;
  drawnLine: string;
  teamName: string;
};

export const TEAM_STRINGS: TeamStringsType = {
  namesLabel: "Names, one per line",
  namesPlaceholder: "Ava\nBen\nCara\nDan\nEli\nFay",
  teamsLabel: "Number of teams",
  generateButton: "Generate teams",
  redraw: "Re-draw",
  errorTeamsFew: "Pick at least 1 team",
  errorTeamsEmpty: "Add at least one name",
  privacyLine: "Names stay on your device — nothing is uploaded.",
  namesCount: "{n} names ready",
  drawnLine: "{n} names split into {t} teams",
  teamName: "Team {n}",
};

