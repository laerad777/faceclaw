/**
 * The compact HUD's title-bar status (ui/fork-hud/hud.ts): glasses and R1
 * battery when the shell knows them, then the clock, e.g.
 * "안경 88% | 링 74% | 09:41". Main-thread screens only: the shell's battery
 * levels live there (worker screens show the clock alone).
 */
import { formatClockTime } from "../clock-format";
import { shell } from "../shell/shell";
import { tr } from "../../i18n/ko";
import { HUD_SEPARATOR } from "./hud";

export function hudStatusLine(now = new Date()): string {
  const levels = shell.getBatteryLevels();
  const parts: string[] = [];
  if (levels.headset !== null) parts.push(`${tr("Glasses")} ${levels.headset}%`);
  if (levels.ring !== null) parts.push(`${tr("Ring")} ${levels.ring}%`);
  parts.push(formatClockTime(now));
  return parts.join(HUD_SEPARATOR);
}
