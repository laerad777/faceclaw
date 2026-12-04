/**
 * How the design A phone screens word a setting's value. Pure, so the
 * wording (and the rule that a secret is never shown) is testable without
 * NativeScript; every string goes through tr() (app/i18n/ko.ts).
 */
import { tr } from "../../i18n/ko";
import type { AssistantBridgePhase } from "../../assistant/bridge-client";
import type { SessionPhase } from "../../g2/ios-preview-controller";
import type { BrightnessSetting, NewNotificationDisplay, ScreenTimeoutSetting } from "../../ui/dashboard-settings";

/** A value shown as written (an address, a port), or "None" while empty. */
export function plainValue(value: string): string {
  const trimmed = value.trim();
  return trimmed || tr("None");
}

/** A secret (the bridge token): only whether one is set, never any of it. */
export function secretValue(value: string): string {
  return tr(value ? "Entered" : "None");
}

const BRIDGE_PHASES: Record<AssistantBridgePhase, string> = {
  idle: "Not connected",
  connecting: "Connecting",
  connected: "Connected",
  failed: "Failed",
};

export function bridgePhaseValue(phase: AssistantBridgePhase): string {
  return tr(BRIDGE_PHASES[phase]);
}

/** The connection row: the main page header's words (main-page.ios.ts), kept in step with it. */
const SESSION_PHASES: Record<SessionPhase, string> = {
  connected: "Connected",
  disconnected: "Preview",
  connecting: "Connecting",
  retrying: "Reconnecting",
  disconnecting: "Disconnecting",
  error: "Failed",
};

export function sessionPhaseValue(phase: SessionPhase): string {
  return tr(SESSION_PHASES[phase]);
}

export function brightnessValue(value: BrightnessSetting): string {
  return value === "auto" ? tr("Auto") : `${value}%`;
}

const SCREEN_TIMEOUTS: Record<ScreenTimeoutSetting, string> = {
  "15s": "15 seconds",
  "30s": "30 seconds",
  "1m": "1 minute",
  "3m": "3 minutes",
  never: "Never",
};

export function screenTimeoutValue(value: ScreenTimeoutSetting): string {
  return tr(SCREEN_TIMEOUTS[value]);
}

const NEW_NOTIFICATIONS: Record<NewNotificationDisplay, string> = {
  off: "Off",
  "until-dismissed": "Until dismissed",
  "5s": "5 seconds",
  "15s": "15 seconds",
  "1m": "1 minute",
};

export function newNotificationValue(value: NewNotificationDisplay): string {
  return tr(NEW_NOTIFICATIONS[value]);
}
