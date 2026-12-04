/**
 * Whether the compact HUD (ui/fork-hud/hud.ts) is on, and which windows it
 * draws edge to edge. Kept free of drawing code so the shell's geometry
 * (ui/shell/geometry.ts) can ask without pulling the HUD's fonts and icons in.
 *
 * Settings > Input & language > Compact HUD (FORK_HUD_KEY) turns the compact
 * layouts off, back to the upstream screens.
 */
import { getBooleanSetting } from "../../native/settings-store";

export const FORK_HUD_KEY = "hud.compactKorean";

/** Whether the compact HUD layouts replace the upstream screens (on unless turned off). */
export function forkHudEnabled(): boolean {
  return getBooleanSetting(FORK_HUD_KEY, true);
}

/**
 * Windows showing a compact HUD screen with its own top bar (clock and
 * batteries) fill the whole 576x288 band the design is drawn for while the
 * compact HUD is on: the shell's status bar shows over them only with the app
 * switcher up, and no frame is drawn round them. Every other window keeps the
 * shell's bars and frame (shell/geometry.ts asks hudFillsBand).
 *
 * The launcher, AI Chat and the Notifications list are HUD screens through
 * and through. Glanceboard and Navigate are only on some screens (the live
 * board; guidance), so they say when (setHudScreenShowing) and their menus
 * keep the bars.
 */
const HUD_APP_IDS: readonly string[] = ["launcher", "ai-chat", "notifications"];
const showingHudScreen = new Set<string>();

/** Mark an app's window as showing a HUD screen now, or not; true if that changed (the window must then resize). */
export function setHudScreenShowing(appId: string, showing: boolean): boolean {
  if (showingHudScreen.has(appId) === showing) return false;
  if (showing) showingHudScreen.add(appId);
  else showingHudScreen.delete(appId);
  return forkHudEnabled();
}

export function hudFillsBand(appId?: string): boolean {
  return appId !== undefined && (HUD_APP_IDS.includes(appId) || showingHudScreen.has(appId)) && forkHudEnabled();
}
