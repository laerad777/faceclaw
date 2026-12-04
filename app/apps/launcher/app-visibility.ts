/**
 * Which built-in apps the launcher grid, sidebar, watch remote and
 * apps.launch tool offer. Unset storage shows CORE_APP_IDS only. A hidden
 * app is not deleted: Settings lists every app and turning one on puts it
 * back. Hidden apps also skip their boot hook, so they do not poll or ask
 * for permissions until shown.
 *
 * The stored value is the full shown-set (not a delta), so turning an app
 * off sticks even if a later release adds it to CORE_APP_IDS.
 */
import { getStringSetting, onSettingsStoreChanged, setStringSetting } from "../../native/settings-store";
import type { AppDefinition } from "../app-definition";

export const APP_VISIBILITY_KEY = "launcher.visibleApps";

/**
 * Shown while the setting is unset. Daily surfaces only: voice, notifications,
 * the sleep board, navigation, media, and the terminal mirror. Everything
 * else stays installed and can be turned on.
 */
export const CORE_APP_IDS: readonly string[] = [
  "ai-chat",
  "notifications",
  "glanceboard",
  "navigate",
  "music",
  "terminal",
  "evenhub",
];

function parseShown(raw: string): Set<string> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const ids = new Set<string>();
    for (const id of parsed) {
      if (typeof id === "string" && id.length > 0) ids.add(id);
    }
    return ids;
  } catch {
    return null;
  }
}

/** App ids offered in the launcher. Unset storage means the core set. */
export function shownAppIds(): Set<string> {
  return parseShown(getStringSetting(APP_VISIBILITY_KEY, "")) ?? new Set(CORE_APP_IDS);
}

/** Persist the full shown set. */
export function setShownAppIds(ids: ReadonlySet<string>): void {
  setStringSetting(APP_VISIBILITY_KEY, JSON.stringify(Array.from(ids).sort()));
}

export function setAppShown(appId: string, shown: boolean): void {
  const ids = shownAppIds();
  if (shown) ids.add(appId);
  else ids.delete(appId);
  setShownAppIds(ids);
}

/**
 * Apps the wearer can open from the grid, sidebar, watch and assistant.
 * The launcher itself stays out (showInLauncher: false). An unsupported app
 * stays out even if the stored set still names it.
 */
export function visibleLauncherApps(apps: readonly AppDefinition[]): AppDefinition[] {
  const shown = shownAppIds();
  return apps.filter(
    (app) => app.showInLauncher !== false && app.isSupported?.() !== false && shown.has(app.appId),
  );
}

/**
 * Run boot for the launcher and for apps that are shown. When Settings turns
 * an app on later, boot it once then. extraSkip drops apps this host cannot
 * run (iOS leaves some out).
 */
export function bootVisibleApps(
  apps: readonly AppDefinition[],
  boot: (app: AppDefinition) => void,
  extraSkip?: (app: AppDefinition) => boolean,
): void {
  const booted = new Set<string>();
  const run = (app: AppDefinition) => {
    if (booted.has(app.appId)) return;
    booted.add(app.appId);
    boot(app);
  };
  const shownNow = () => Array.from(shownAppIds()).sort().join("\n");
  let last = shownNow();
  for (const app of apps) {
    if (extraSkip?.(app)) continue;
    if (app.showInLauncher !== false && !shownAppIds().has(app.appId)) continue;
    run(app);
  }
  onSettingsStoreChanged((key) => {
    if (key !== APP_VISIBILITY_KEY) return;
    const current = shownNow();
    if (current === last) return;
    const was = new Set(last.length === 0 ? [] : last.split("\n"));
    last = current;
    const shown = shownAppIds();
    for (const app of apps) {
      if (extraSkip?.(app) || app.showInLauncher === false) continue;
      if (!shown.has(app.appId) || was.has(app.appId)) continue;
      run(app);
    }
  });
}
