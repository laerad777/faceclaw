/**
 * The launcher in the compact Korean HUD (ui/fork-hud/hud.ts): the title bar,
 * the one-row grid with each icon in a 2px box (L3 for the selected cell, L2
 * for the rest), and a focus line under it saying what the selected app does,
 * with how many core apps are shown and how many others are hidden.
 */
import { GrayImage, type UiFont } from "../../graphics/image";
import { truncateText } from "../../graphics/textwrap";
import type { AppDefinition } from "../../apps/app-definition";
import { CORE_APP_IDS, visibleLauncherApps } from "../../apps/launcher/app-visibility";
import { tr } from "../../i18n/ko";
import { drawHudChrome, drawHudLine, drawHudRight, HUD_L1, HUD_L2, HUD_L3, HUD_SEPARATOR, HUD_SYMBOL_SIZE, forkHudEnabled, type HudFrame } from "./hud";
import { hudStatusLine } from "./hud-status";
import { QuickMenuLayer } from "./quick-menu";

/** Icon box line width. */
const BOX_LINE = 2;
/** Space between the grid's row and the focus line under it. */
const FOCUS_LINE_GAP = 10;

/** What each core app does, for the focus line (English source; app/i18n/ko.ts has the Korean). */
const APP_SUMMARIES: Record<string, string> = {
  "ai-chat": "Ask by voice; the answer shows on the glasses",
  notifications: "Your phone's notifications at a glance",
  glanceboard: "Time, next event and batteries",
  navigate: "Turn-by-turn directions, one glance at a time",
  music: "Control what the phone is playing",
  terminal: "Your terminal sessions",
  evenhub: "Open Even Hub apps",
};

/** The focus line's text for a grid entry (an app id, or null for a folder). */
export function launcherSummary(appId: string | null, label: string): string {
  const summary = appId ? APP_SUMMARIES[appId] : undefined;
  return `${tr("Description")}: ${summary ? tr(summary) : label}`;
}

const boxed = new WeakMap<GrayImage, { selected: GrayImage; plain: GrayImage }>();

/** The icon inside its 2px box, L3 when selected; rendered once per icon. */
export function boxedLauncherIcon(icon: GrayImage | null, size: number, selected: boolean): GrayImage {
  const source = icon ?? new GrayImage(size, size, 0);
  let pair = boxed.get(source);
  if (!pair) {
    const frame = (value: number) => {
      const image = new GrayImage(size, size, 0);
      image.bitBlt(source.withDrawsBaked(), 0, 0);
      for (let inset = 0; inset < BOX_LINE; inset++) image.drawRect(inset, inset, size - 2 * inset, size - 2 * inset, value);
      return image;
    };
    pair = { selected: frame(HUD_L3), plain: frame(HUD_L2) };
    boxed.set(source, pair);
  }
  return selected ? pair.selected : pair.plain;
}

/** A grid cell in the compact HUD: the icon boxed, the selected one (and its label) brightest. */
export function boxedLauncherCell(label: string, icon: GrayImage | null, size: number, selected: boolean) {
  return { label, icon: boxedLauncherIcon(icon, size, selected), labelValue: selected ? HUD_L3 : HUD_L2 };
}

/**
 * "Shown 7/7 | Hidden 9": the core apps shown, and how many other apps the
 * launcher leaves out. `apps` is the host's built-in app list (LauncherOptions.builtInApps);
 * importing apps/all-apps here instead would close a cycle through the launcher.
 */
export function launcherCounts(apps: readonly AppDefinition[]): string {
  const launchable = apps.filter((app) => app.showInLauncher !== false && app.isSupported?.() !== false);
  const shown = new Set(visibleLauncherApps(apps).map((app) => app.appId));
  const shownCore = CORE_APP_IDS.filter((appId) => shown.has(appId)).length;
  return `${tr("Shown")} ${shownCore}/${CORE_APP_IDS.length}${HUD_SEPARATOR}${tr("Hidden")} ${launchable.length - shown.size}`;
}

/**
 * The launcher's chrome and focus line around the grid; returns the box the
 * grid paints in (one row tall, under the title bar).
 */
export function paintLauncherHud(
  image: GrayImage, font: UiFont, rowHeight: number,
  focus: { appId: string | null; label: string } | null,
  builtInApps: readonly AppDefinition[],
): HudFrame {
  const frame = drawHudChrome(image, font, {
    title: "Launcher | 7 core apps",
    status: hudStatusLine(),
    hints: ["swipe to move", "tap to open", "hold to talk"],
  });
  const gridTop = frame.top + FOCUS_LINE_GAP;
  const focusY = gridTop + rowHeight + FOCUS_LINE_GAP;
  const countsLeft = drawHudRight(image, font, frame.right, focusY, launcherCounts(builtInApps), HUD_L1);
  if (focus) {
    const summary = truncateText(font, launcherSummary(focus.appId, focus.label), countsLeft - frame.left - 2 * HUD_SYMBOL_SIZE);
    drawHudLine(image, font, frame.left, focusY, summary, HUD_L3, "focus");
  }
  return { left: frame.left, right: frame.right, top: gridTop, bottom: gridTop + rowHeight };
}


export { forkHudEnabled, QuickMenuLayer };
