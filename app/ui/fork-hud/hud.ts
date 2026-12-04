/**
 * This fork's compact Korean HUD frame, shared by the launcher, AI Chat,
 * Notifications, Glanceboard, Navigate and the R1 quick menu: a 24px title
 * bar and a 22px hint bar, each set off by a 2px rule, three brightness
 * levels with a shape beside every state that brightness alone would carry,
 * and nothing else lit. A screen lights at most a quarter of its pixels
 * (tests/fork-tuning.test.cjs renders each and checks).
 *
 * The shapes are drawn here, not taken from a font: the UI faces and the
 * bundled Source Han Sans LVGL font do not all have them, and a missing glyph
 * would show as nothing. Copy is English source passed through tr()
 * (app/i18n/ko.ts), so English mode shows the original.
 *
 * Settings > Input & language > Compact HUD (FORK_HUD_KEY) turns these
 * layouts off, back to the upstream screens.
 */
import type { GrayImage, UiFont } from "../../graphics/image";
import { truncateText } from "../../graphics/textwrap";
import { getBooleanSetting } from "../../native/settings-store";
import { tr, uiLanguage } from "../../i18n/ko";

/** The one focused thing on a screen (with ▶ ● ▲ ▣). */
export const HUD_L3 = 255;
/** Body text and active, unfocused items (with ▷). */
export const HUD_L2 = 200;
/** Rules, times, secondary metadata and read items (with ○). */
export const HUD_L1 = 110;

/** Inset of the HUD's content from the window's sides, and from its top and bottom. */
export const HUD_PAD_X = 14;
export const HUD_PAD_Y = 8;
/** The title bar (above its rule) and the hint bar (below its rule), rule included. */
const TOP_BAR_HEIGHT = 24;
const BOTTOM_BAR_HEIGHT = 22;
/** Rule thickness, and the gap between a rule and the hint text under it. */
export const HUD_RULE = 2;
const HINT_GAP = 4;
/** Shape size beside text, and the gap after it. */
export const HUD_SYMBOL_SIZE = 10;
const SYMBOL_GAP = 4;
/** Separator between parts of a status or hint line (ASCII: no middle dot in the LVGL font). */
export const HUD_SEPARATOR = " | ";

export const FORK_HUD_KEY = "hud.compactKorean";

/** Whether the compact HUD layouts replace the upstream screens (on unless turned off). */
export function forkHudEnabled(): boolean {
  return getBooleanSetting(FORK_HUD_KEY, true);
}

/** ▶ focus, ▷ unfocused item, ● unread/active, ○ read/idle, ▣ badge, ▲ ahead (navigation). */
export type HudSymbol = "focus" | "item" | "dot" | "ring" | "badge" | "ahead";

/** Draw a shape in a `size` box with its top-left at (x, y); returns the pen advance past it. */
export function drawHudSymbol(image: GrayImage, symbol: HudSymbol, x: number, y: number, size: number, value: number): number {
  const half = size / 2;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const px = col + 0.5;
      const py = row + 0.5;
      let on = false;
      switch (symbol) {
        case "focus":
        case "item": {
          // Right-pointing triangle; ▷ keeps a 2px outline.
          const inside = px >= 0 && Math.abs(py - half) <= half * (1 - px / size);
          const inner = px >= 2 && Math.abs(py - half) <= half * (1 - px / size) - 2;
          on = inside && (symbol === "focus" || !inner);
          break;
        }
        case "ahead": {
          on = Math.abs(px - half) <= half * (py / size);
          break;
        }
        case "dot":
        case "ring": {
          const distance = Math.hypot(px - half, py - half);
          on = distance <= half && (symbol === "dot" || distance >= half - 2);
          break;
        }
        case "badge": {
          const edge = Math.min(px, py, size - px, size - py);
          on = edge <= 2 || (edge >= 3.5 && edge <= size);
          break;
        }
      }
      if (on) image.setPixel(x + col, y + row, value);
    }
  }
  return size + SYMBOL_GAP;
}

/** Text after an optional shape, vertically centered on the line; returns the x after it. */
export function drawHudLine(
  image: GrayImage, font: UiFont, x: number, y: number, text: string, value: number,
  symbol?: HudSymbol, symbolValue = value,
): number {
  let pen = x;
  if (symbol) pen += drawHudSymbol(image, symbol, pen, y + Math.round((font.lineHeight - HUD_SYMBOL_SIZE) / 2), HUD_SYMBOL_SIZE, symbolValue);
  image.drawText(font, pen, y, text, value);
  return pen + Math.ceil(font.measureText(text));
}

/** Text ending at `right`, cut with "..." to `maxWidth`; returns its left edge. */
export function drawHudRight(image: GrayImage, font: UiFont, right: number, y: number, text: string, value: number, maxWidth = right): number {
  const shown = truncateText(font, text, maxWidth);
  const left = right - Math.ceil(font.measureText(shown));
  image.drawText(font, left, y, shown, value);
  return left;
}

/** A labelled count: "새 알림 3건" in Korean, "New notifications 3" in English. */
export function hudCount(label: string, count: number): string {
  return uiLanguage() === "ko" ? `${tr(label)} ${count}건` : `${label} ${count}`;
}

/** The translated parts of a hint or status line, joined with HUD_SEPARATOR. */
export function hudJoin(parts: readonly string[]): string {
  return parts.filter((part) => part.length > 0).map(tr).join(HUD_SEPARATOR);
}

export type HudFrame = {
  /** The content box between the bars, inside the side insets. */
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/**
 * Draw the title bar (title left, status right) and the hint bar (the screen's
 * R1 hints left, "double-tap back" right), and return the box between them.
 * Title and hints are English source; status is shown as given.
 */
export function drawHudChrome(image: GrayImage, font: UiFont, chrome: { title: string; status?: string; hints: readonly string[] }): HudFrame {
  const left = HUD_PAD_X;
  const right = image.width - HUD_PAD_X;
  const width = right - left;
  const topRule = HUD_PAD_Y + TOP_BAR_HEIGHT - HUD_RULE;
  const bottomRule = image.height - HUD_PAD_Y - BOTTOM_BAR_HEIGHT;
  const titleY = HUD_PAD_Y + Math.max(0, Math.floor((topRule - HUD_PAD_Y - font.lineHeight) / 2));
  const title = tr(chrome.title);
  image.drawText(font, left, titleY, title, HUD_L2);
  if (chrome.status) {
    drawHudRight(image, font, right, titleY, chrome.status, HUD_L1, width - Math.ceil(font.measureText(title)) - HUD_PAD_X);
  }
  image.fillRect(left, topRule, width, HUD_RULE, HUD_L1);
  image.fillRect(left, bottomRule, width, HUD_RULE, HUD_L1);
  const hintY = bottomRule + HUD_RULE + HINT_GAP;
  const back = tr("double-tap back");
  const backLeft = drawHudRight(image, font, right, hintY, back, HUD_L2);
  image.drawText(font, left, hintY, truncateText(font, hudJoin(chrome.hints), backLeft - left - HUD_PAD_X), HUD_L1);
  return { left, right, top: topRule + HUD_RULE, bottom: bottomRule };
}
