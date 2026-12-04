/**
 * The compact HUD's top-bar status (ui/fork-hud/hud.ts): glasses and R1
 * battery when the shell knows them, and the clock. Main-thread screens only:
 * the shell's battery levels live there (worker screens pass the clock alone).
 */
import { shell } from "../shell/shell";
import { hudClock, type HudStatus } from "./hud";

export function hudStatus(now = new Date()): HudStatus {
  const levels = shell.getBatteryLevels();
  return { glasses: levels.headset, ring: levels.ring, clock: hudClock(now) };
}
