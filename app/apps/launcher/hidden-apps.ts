/**
 * Built-in apps the wearer has hidden from the launcher grid (and the watch
 * remote, which mirrors it). Stored as one JSON array of app ids in the
 * settings store, so it persists and its changes broadcast to every isolate;
 * the launcher repaints on that broadcast. Unset means nothing is hidden, and
 * an app added in a later release shows until it is hidden.
 *
 * Hiding only declutters: a hidden app still boots, keeps any open window,
 * and the assistant's apps.launch can still open it.
 */
import { getStringSetting, setStringSetting } from "../../native/settings-store";

const STORAGE_KEY = "launcher.hiddenApps";

/** Hidden app ids. Malformed stored JSON reads as "nothing hidden". */
export function getHiddenApps(): Set<string> {
  const raw = getStringSetting(STORAGE_KEY, "");
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((appId): appId is string => typeof appId === "string" && appId.length > 0));
  } catch {
    return new Set();
  }
}

export function setAppHidden(appId: string, hidden: boolean): void {
  const ids = getHiddenApps();
  if (hidden) ids.add(appId);
  else ids.delete(appId);
  setStringSetting(STORAGE_KEY, JSON.stringify(Array.from(ids).sort()));
}

/** The apps not hidden, in their original order. */
export function withoutHiddenApps<T extends { appId: string }>(apps: readonly T[]): T[] {
  const hidden = getHiddenApps();
  return apps.filter((app) => !hidden.has(app.appId));
}
