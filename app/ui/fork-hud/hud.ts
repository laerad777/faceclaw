/**
 * This fork's compact Korean HUD frame, shared by the launcher, AI Chat,
 * Notifications, Glanceboard, Navigate and the ring menu (the final HUD
 * design): a top bar (the screen's title left; glasses and R1 battery and the
 * clock right) over a 1px rule, the screen's ring gestures along the bottom
 * as drawn marks with a word each, and three brightness levels. Nothing glows
 * and no shape stands in for state: the focused thing is the brightest (and
 * bold), a selected row also gets a 2px bar on the left axis.
 *
 * Every screen lays out on the same axes: content starts at HUD_X0 and
 * right-aligned figures end HUD_MARGIN in from the right edge. Text is placed
 * by baseline. A screen lights at most a quarter of its pixels
 * (tests/fork-tuning.test.cjs renders each and checks).
 *
 * Copy is English source passed through tr() (app/i18n/ko.ts), so English
 * mode shows the original. Whether it is on: hud-mode.ts.
 */
import { GrayImage } from "../../graphics/image";
import { truncateText } from "../../graphics/textwrap";
import { tr, uiLanguage } from "../../i18n/ko";
import { timeFormatSetting } from "../dashboard-settings";
import { HUD_SIZE_CHROME, HUD_SIZE_HINT, hudFont } from "./hud-fonts";
import { drawHudIcon } from "./hud-icons";

/** The focused thing: the selected item, the answer, the clock, the distance. (4-bit level 15.) */
export const HUD_HI = 255;
/** Body text, unselected items, the title and clock in the top bar, gesture words. (Level 9.) */
export const HUD_MID = 144;
/** Rules, battery figures, gesture marks, read items. (Level 5.) */
export const HUD_LO = 80;

/** The left axis, and the margin from the right edge to the right axis. */
export const HUD_X0 = 16;
export const HUD_MARGIN = 16;
/** The top bar's text baseline, and its rule's row. */
export const HUD_CHROME_BASELINE = 20;
export const HUD_CHROME_RULE_Y = 30;
/** Rules are one pixel; a selection bar or underline is two. */
export const HUD_RULE = 1;
export const HUD_BAR = 2;
/** The gesture hints' baseline, up from the bottom edge (277 on the 288px window). */
const HINT_BASELINE_FROM_BOTTOM = 11;

/** Top bar status: the glasses' icon 20x14 at top 5, the ring's 18x18 at top 6 (centred on the figures). */
const GLASSES_ICON_SIZE = 20;
const GLASSES_ICON_TOP = 5;
const RING_ICON_SIZE = 18;
const RING_ICON_TOP = 6;
/** Gaps: clock to the ring's figure, a figure to its icon, the ring's icon to the glasses' figure. */
const STATUS_CLOCK_GAP = 14;
const STATUS_ICON_GAP = 4;
const STATUS_PAIR_GAP = 12;

/** The window's right axis. */
export function hudRight(image: GrayImage): number {
  return image.width - HUD_MARGIN;
}

/** The clock as the HUD shows it: "09:41", or "오전 9:41" ("9:41 AM" in English) with the 12-hour setting. */
export function hudClock(now: Date): string {
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const hours = now.getHours();
  if (timeFormatSetting.get() !== "12h") return `${String(hours).padStart(2, "0")}:${minutes}`;
  const time = `${((hours + 11) % 12) + 1}:${minutes}`;
  if (uiLanguage() === "ko") return `${hours < 12 ? "오전" : "오후"} ${time}`;
  return `${time} ${hours < 12 ? "AM" : "PM"}`;
}

/** Text with its baseline at `baseline`; returns its width. */
export function hudText(image: GrayImage, x: number, baseline: number, text: string, size: number, value: number, bold = false): number {
  const font = hudFont(size, bold);
  image.drawText(font, Math.round(x), baseline - font.ascent, text, value);
  return font.measureText(text);
}

/** UTF-16 low surrogates: the second unit of a code point above U+FFFF. */
const LOW_SURROGATE_FIRST = 0xdc00;
const LOW_SURROGATE_LAST = 0xdfff;

/**
 * Text whose ink ends at `right` (its last lit column is right - 1): the last
 * glyph's trailing side bearing is left out, so right-aligned figures meet the
 * right axis whatever they end in. Returns the width from where it starts to
 * `right`.
 */
export function hudTextRight(image: GrayImage, right: number, baseline: number, text: string, size: number, value: number, bold = false): number {
  const font = hudFont(size, bold);
  // The last code point: back one more unit when the text ends in a surrogate pair.
  const end = text.length - 1;
  const lowSurrogate = end > 0 && text.charCodeAt(end) >= LOW_SURROGATE_FIRST && text.charCodeAt(end) <= LOW_SURROGATE_LAST;
  const last = text.codePointAt(lowSurrogate ? end - 1 : end);
  const glyph = last === undefined ? undefined : font.getGlyph(last);
  const trailing = glyph && glyph.bbxWidth > 0
    ? Math.max(0, Math.floor((glyph.advance ?? glyph.dwidthX) - glyph.bbxX - glyph.bbxWidth)) : 0;
  const width = Math.ceil(font.measureText(text)) - trailing;
  hudText(image, right - width, baseline, text, size, value, bold);
  return width;
}

/** Text centred on `center`; returns its width. */
export function hudTextCenter(image: GrayImage, center: number, baseline: number, text: string, size: number, value: number, bold = false): number {
  const width = hudFont(size, bold).measureText(text);
  hudText(image, Math.round(center - width / 2), baseline, text, size, value, bold);
  return width;
}

/** `text` cut with "..." to `maxWidth` in that face. */
export function hudFit(text: string, size: number, maxWidth: number, bold = false): string {
  return truncateText(hudFont(size, bold), text, Math.max(0, maxWidth));
}

/** The side bearing of the large Roboto Bold digits: they are drawn this far left of an axis so their ink meets it. */
export const HUD_BOLD_DIGIT_BEARING = 4;

/** Ring gestures (app/ui/gestures.ts R1 input), each drawn as capsules of a length and count. */
export type HudGesture = "tap" | "double" | "hold" | "scroll-h" | "scroll-v";
/** A gesture and what it does here (English source). */
export type HudHint = readonly [HudGesture, string];

/**
 * The marks, in a box CELL wide and MARK_HEIGHT tall (centre line y = 8), as
 * the design spec's notation A: a press is a capsule 5px thick (radius 2.5)
 * TAP_LENGTH long, two of them GAP apart for a double tap, three taps long
 * for a hold; a scroll is that capsule with 2px lines ending in chevrons,
 * across for a row of items (the launcher) and up/down for a list. Each is a
 * list of capsules (segments with round ends) of the given radius, on the
 * spec's 1 unit = 1px grid. Keep in sync with the iPhone settings legend
 * (phone-ui/fork-shell/icons.ios.ts).
 */
type Capsule = readonly [x0: number, y0: number, x1: number, y1: number, radius: number];
/** The spec's T = 5 capsule (radius 2.5) as a centre segment, and its 2px lines (radius 1). */
const PRESS_X0 = 2.5;
const PRESS_X1 = 5.5;
const PRESS_RADIUS = 2.5;
const LINE = 1;
const DOUBLE_OFFSET = 11;
const HOLD_END = 21.5;
const GESTURE_MARKS: Readonly<Record<HudGesture, { width: number; capsules: readonly Capsule[] }>> = {
  tap: { width: 8, capsules: [[PRESS_X0, 8, PRESS_X1, 8, PRESS_RADIUS]] },
  double: {
    width: 19,
    capsules: [[PRESS_X0, 8, PRESS_X1, 8, PRESS_RADIUS], [PRESS_X0 + DOUBLE_OFFSET, 8, PRESS_X1 + DOUBLE_OFFSET, 8, PRESS_RADIUS]],
  },
  hold: { width: 24, capsules: [[PRESS_X0, 8, HOLD_END, 8, PRESS_RADIUS]] },
  // Spec §2: "M4 4.5 1 8l3 3.5", "M1.5 8h7", the capsule at x10, "M19.5 8h7", "M24 4.5 27 8l-3 3.5".
  "scroll-h": {
    width: 28,
    capsules: [
      [4, 4.5, 1, 8, LINE], [1, 8, 4, 11.5, LINE], [1.5, 8, 8.5, 8, LINE],
      [12.5, 8, 15.5, 8, PRESS_RADIUS],
      [19.5, 8, 26.5, 8, LINE], [24, 4.5, 27, 8, LINE], [27, 8, 24, 11.5, LINE],
    ],
  },
  // Spec §2: "M2 3.5 5.5 0.8 9 3.5", the capsule at x3, "M2 12.5 5.5 15.2 9 12.5".
  "scroll-v": {
    width: 11,
    capsules: [
      [2, 3.5, 5.5, 0.8, LINE], [5.5, 0.8, 9, 3.5, LINE],
      [5.5, 8, 5.5, 8, PRESS_RADIUS],
      [2, 12.5, 5.5, 15.2, LINE], [5.5, 15.2, 9, 12.5, LINE],
    ],
  },
};
const MARK_HEIGHT = 16;
/** Marks right-align in a column this wide; the word starts WORD_GAP after it, the next column NEXT_GAP after the word. */
const MARK_CELL = 30;
const WORD_GAP = 8;
const NEXT_GAP = 28;
/** The mark's box top, up from the hint baseline. */
const MARK_RISE = 14;
/** Antialiasing: samples per pixel side. */
const MARK_SUPERSAMPLE = 4;

function segmentDistance(px: number, py: number, [x0, y0, x1, y1]: Capsule): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length2 = dx * dx + dy * dy;
  const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / length2));
  return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}

const markImages = new Map<string, GrayImage>();

/** A gesture's mark in brightness `value`, antialiased, rendered once. */
export function gestureMark(gesture: HudGesture, value: number): GrayImage {
  const key = `${gesture}:${value}`;
  let image = markImages.get(key);
  if (image) return image;
  const { width, capsules } = GESTURE_MARKS[gesture];
  image = new GrayImage(width, MARK_HEIGHT, 0);
  const samples = MARK_SUPERSAMPLE * MARK_SUPERSAMPLE;
  for (let y = 0; y < MARK_HEIGHT; y++) {
    for (let x = 0; x < width; x++) {
      let inside = 0;
      for (let sy = 0; sy < MARK_SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < MARK_SUPERSAMPLE; sx++) {
          const px = x + (sx + 0.5) / MARK_SUPERSAMPLE;
          const py = y + (sy + 0.5) / MARK_SUPERSAMPLE;
          if (capsules.some((capsule) => segmentDistance(px, py, capsule) <= capsule[4])) inside++;
        }
      }
      if (inside) image.pixels[y * width + x] = Math.round((value * inside) / samples);
    }
  }
  markImages.set(key, image);
  return image;
}

/** The top of the gesture hints' marks in a window `height` tall: content above it keeps clear. */
export function hudHintsTop(height: number): number {
  return height - HINT_BASELINE_FROM_BOTTOM - MARK_RISE;
}

/** The gesture hints along the bottom, from the left axis. */
export function drawHudHints(image: GrayImage, hints: readonly HudHint[]): void {
  const baseline = image.height - HINT_BASELINE_FROM_BOTTOM;
  let x = HUD_X0;
  for (const [gesture, word] of hints) {
    const mark = gestureMark(gesture, HUD_LO);
    image.drawImage(mark, x + MARK_CELL - mark.width, baseline - MARK_RISE);
    const wordX = x + MARK_CELL + WORD_GAP;
    x = wordX + Math.round(hudText(image, wordX, baseline, tr(word), HUD_SIZE_HINT, HUD_MID)) + NEXT_GAP;
  }
}

/** The top bar's right side: glasses and R1 battery (each left out while unknown) and the clock. */
export type HudStatus = { glasses: number | null; ring: number | null; clock: string };

function drawHudStatus(image: GrayImage, status: HudStatus): void {
  let x = hudRight(image);
  x -= Math.round(hudTextRight(image, x, HUD_CHROME_BASELINE, status.clock, HUD_SIZE_CHROME, HUD_MID)) + STATUS_CLOCK_GAP;
  const pairs = [
    { level: status.ring, icon: "ring", size: RING_ICON_SIZE, top: RING_ICON_TOP },
    { level: status.glasses, icon: "glasses", size: GLASSES_ICON_SIZE, top: GLASSES_ICON_TOP },
  ] as const;
  for (const pair of pairs) {
    if (pair.level === null) continue;
    x -= Math.round(hudTextRight(image, x, HUD_CHROME_BASELINE, String(pair.level), HUD_SIZE_CHROME, HUD_LO)) + STATUS_ICON_GAP;
    drawHudIcon(image, pair.icon, x - pair.size, pair.top, pair.size, HUD_LO);
    x -= pair.size + STATUS_PAIR_GAP;
  }
}

/** The top bar: the title (English source), the status, and the rule under them. */
export function drawHudTopBar(image: GrayImage, title: string, status: HudStatus): void {
  hudText(image, HUD_X0, HUD_CHROME_BASELINE, tr(title), HUD_SIZE_CHROME, HUD_MID);
  drawHudStatus(image, status);
  image.fillRect(HUD_X0, HUD_CHROME_RULE_Y, hudRight(image) - HUD_X0, HUD_RULE, HUD_LO);
}

/** The top bar and the gesture hints; titles and hint words are English source. */
export function drawHudChrome(image: GrayImage, chrome: { title: string; status: HudStatus; hints: readonly HudHint[] }): void {
  drawHudTopBar(image, chrome.title, chrome.status);
  drawHudHints(image, chrome.hints);
}

/** The selected row's bar on the left axis, from `top` to `bottom` (exclusive). */
export function drawHudSelectionBar(image: GrayImage, top: number, bottom: number): void {
  image.fillRect(HUD_X0, top, HUD_BAR, bottom - top, HUD_HI);
}
