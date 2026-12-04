/**
 * Listening sensitivity, -2 to +2 (0 when unset): how readily voice capture
 * hears speech begin. Each step up lowers the speech-onset threshold of
 * native/speech-pause.ts by SENSITIVITY_STEP, so quieter speech counts; each
 * step down ignores more background noise. Set from the glasses Settings app
 * (Input & language) and the phone's Settings page.
 *
 * Importing this installs the setting into SpeechPauseDetector; the launcher
 * (always booted, on both phone hosts) imports it through its compact HUD
 * (ui/fork-hud/launcher-hud.ts).
 */
import { getStringSetting, setStringSetting } from "../native/settings-store";
import { SpeechPauseDetector } from "../native/speech-pause";

export const LISTEN_SENSITIVITY_KEY = "voice.listenSensitivity";
export const LISTEN_SENSITIVITY_MIN = -2;
export const LISTEN_SENSITIVITY_MAX = 2;
/** Threshold factor per step. */
const SENSITIVITY_STEP = 1.25;

export function listenSensitivity(): number {
  const level = Number.parseInt(getStringSetting(LISTEN_SENSITIVITY_KEY, "0"), 10);
  return Number.isFinite(level) ? Math.min(LISTEN_SENSITIVITY_MAX, Math.max(LISTEN_SENSITIVITY_MIN, level)) : 0;
}

export function setListenSensitivity(level: number): void {
  const clamped = Math.min(LISTEN_SENSITIVITY_MAX, Math.max(LISTEN_SENSITIVITY_MIN, Math.round(level)));
  setStringSetting(LISTEN_SENSITIVITY_KEY, String(clamped));
}

/** "+1", "0", "-2". */
export function formatListenSensitivity(level = listenSensitivity()): string {
  return level > 0 ? `+${level}` : String(level);
}

/** The onset-threshold factor for a level: SENSITIVITY_STEP to the minus level. */
export function listenThresholdScale(level = listenSensitivity()): number {
  return SENSITIVITY_STEP ** -level;
}

SpeechPauseDetector.thresholdScale = () => listenThresholdScale();
