/**
 * What the compact Glanceboard (ui/fork-hud/glance-hud.ts) shows, read when
 * the board paints: the clock, the cached weather reading, the next calendar
 * event, unread notifications (as the compact Notifications list counts
 * them) and the shell's battery levels.
 */
import { readUpcomingEvents } from "../../native/calendar";
import { readActiveNotifications } from "../../native/notification-icons";
import { weatherBridge } from "../../native/weather";
import { formatEventTime } from "../../apps/calendar/calendar";
import { weatherReading } from "../../apps/weather/weather-icons";
import { formatClockDate, formatClockTime } from "../clock-format";
import { shell } from "../shell/shell";
import { glanceFont } from "../../apps/glanceboard/glance-font";
import type { GrayImage } from "../../graphics/image";
import { paintGlanceHud, type GlanceHudState } from "./glance-hud";
import { forkHudEnabled } from "./hud";
import { hudStatusLine } from "./hud-status";
import { isNotificationRead } from "./notifications-hud";

export function glanceHudState(now = new Date()): GlanceHudState {
  const nowMs = now.getTime();
  const next = readUpcomingEvents().find((event) => event.endMs > nowMs) ?? null;
  const levels = shell.getBatteryLevels();
  return {
    now,
    time: formatClockTime(now),
    englishDate: formatClockDate(now),
    temperature: weatherReading(weatherBridge.snapshot(), nowMs)?.temperature ?? null,
    nextEvent: next && { time: formatEventTime(next.startMs), title: next.title, place: next.location },
    newNotifications: readActiveNotifications().filter((notification) => !isNotificationRead(notification.key)).length,
    glassesBattery: levels.headset,
    ringBattery: levels.ring,
    status: hudStatusLine(now),
  };
}

/** The board's paint in the compact HUD, in the Glanceboard's own font. */
export function paintGlanceScreen(image: GrayImage): void {
  paintGlanceHud(image, { small: glanceFont.small(), large: glanceFont.large() }, glanceHudState());
}

export { forkHudEnabled };
