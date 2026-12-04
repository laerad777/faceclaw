/**
 * The launcher in the compact Korean HUD (ui/fork-hud/hud.ts): the top bar
 * titled "Apps", then one row of seven cells across the axes, each a 48px
 * outline icon over its name. The selected cell is the brightest, its name
 * bold and underlined; the others are a level down. More than seven apps page
 * by seven, following the selection.
 */
import type { GrayImage } from "../../graphics/image";
import type { IconName } from "../../graphics/icons";
import { CORE_APP_IDS } from "../../apps/launcher/app-visibility";
// Installs the listening-sensitivity setting into voice capture: the launcher is always booted.
import "../listen-sensitivity";
import { HUD_SIZE_BODY } from "./hud-fonts";
import { drawHudIcon, tintedImage, type HudIconName } from "./hud-icons";
import { drawHudChrome, HUD_BAR, HUD_HI, HUD_MARGIN, HUD_MID, HUD_X0, hudFit, hudTextCenter, type HudStatus } from "./hud";
import { forkHudEnabled } from "./hud-mode";

/** Cells per row (the design's seven core apps), and their icons' size. */
export const LAUNCHER_HUD_COLUMNS = 7;
export const LAUNCHER_HUD_ICON_SIZE = 48;
/** Icon top; the name's baseline; the underline's drop below it and half its length. */
const ICON_TOP = 104;
const LABEL_BASELINE = 178;
const UNDERLINE_DROP = 7;
const UNDERLINE_HALF = 14;
/** Room kept between neighbouring names. */
const LABEL_GAP = 4;

/** The HUD's own outline for each core app; any other app keeps its launcher icon. */
const APP_ICONS: Readonly<Record<string, HudIconName>> = {
  "ai-chat": "sparkles",
  notifications: "bell",
  glanceboard: "layout-dashboard",
  navigate: "navigation",
  music: "music",
  terminal: "square-terminal",
  evenhub: "package",
};

export type LauncherHudCell = {
  /** Null for a folder. */
  appId: string | null;
  label: string;
  icon: IconName;
  /** An installed app's own artwork, drawn instead of the icon. */
  artwork?: GrayImage | null;
};

/** Launcher order: the core apps in the design's order, then everything else by label. */
export function compareLauncherHudEntries(a: { label: string; appId?: string }, b: { label: string; appId?: string }): number {
  const rank = (entry: { appId?: string }) => {
    const index = entry.appId ? CORE_APP_IDS.indexOf(entry.appId) : -1;
    return index < 0 ? CORE_APP_IDS.length : index;
  };
  return rank(a) - rank(b) || a.label.localeCompare(b.label);
}

/** Column `column`'s left edge: the span between the axes over seven, on whole pixels so the last cell ends on the right axis. */
function cellEdge(windowWidth: number, column: number): number {
  return HUD_X0 + Math.round((column * (windowWidth - HUD_X0 - HUD_MARGIN)) / LAUNCHER_HUD_COLUMNS);
}

/** The first cell on the page showing `selected`. */
function pageStart(selected: number | null): number {
  return selected === null ? 0 : Math.floor(selected / LAUNCHER_HUD_COLUMNS) * LAUNCHER_HUD_COLUMNS;
}

/** The core apps' own outline first, then an installed app's artwork, then its launcher icon. */
function drawCellIcon(image: GrayImage, cell: LauncherHudCell, x: number, value: number): void {
  const own = cell.appId ? APP_ICONS[cell.appId] : undefined;
  if (own && drawHudIcon(image, own, x, ICON_TOP, LAUNCHER_HUD_ICON_SIZE, value)) return;
  if (cell.artwork) {
    image.drawImage(tintedImage(cell.artwork, value), x, ICON_TOP);
    return;
  }
  drawHudIcon(image, cell.icon, x, ICON_TOP, LAUNCHER_HUD_ICON_SIZE, value);
}

/** The whole launcher screen: chrome and the page of cells holding the selection. */
export function paintLauncherHud(image: GrayImage, cells: readonly LauncherHudCell[], selected: number | null, status: HudStatus): void {
  drawHudChrome(image, {
    title: "Apps",
    status,
    hints: [["scroll-h", "Move"], ["tap", "Open"], ["hold", "Menu"]],
  });
  const first = pageStart(selected);
  for (let column = 0; column < LAUNCHER_HUD_COLUMNS; column++) {
    const index = first + column;
    const cell = cells[index];
    if (!cell) break;
    const left = cellEdge(image.width, column);
    const pitch = cellEdge(image.width, column + 1) - left;
    const center = left + pitch / 2;
    const focused = index === selected;
    const value = focused ? HUD_HI : HUD_MID;
    drawCellIcon(image, cell, Math.round(center - LAUNCHER_HUD_ICON_SIZE / 2), value);
    hudTextCenter(image, center, LABEL_BASELINE, hudFit(cell.label, HUD_SIZE_BODY, pitch - LABEL_GAP, focused), HUD_SIZE_BODY, value, focused);
    if (focused) image.fillRect(Math.round(center - UNDERLINE_HALF), LABEL_BASELINE + UNDERLINE_DROP, 2 * UNDERLINE_HALF, HUD_BAR, HUD_HI);
  }
}

/** The cell index under a touch on the phone's mirror at (x, y), or null. */
export function launcherHudCellAt(image: { width: number }, x: number, y: number, count: number, selected: number | null): number | null {
  if (y < ICON_TOP || y > LABEL_BASELINE + UNDERLINE_DROP + HUD_BAR || x < HUD_X0) return null;
  let column = 0;
  while (column < LAUNCHER_HUD_COLUMNS && x >= cellEdge(image.width, column + 1)) column++;
  const index = pageStart(selected) + column;
  return column < LAUNCHER_HUD_COLUMNS && index < count ? index : null;
}

export { forkHudEnabled };
