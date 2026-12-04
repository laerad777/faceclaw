/**
 * What the compact Glanceboard (ui/fork-hud/glance-hud.ts) shows, read when
 * the board paints: the clock, the cached weather reading and its place, the
 * next calendar event, unread notifications (as the compact Notifications
 * list counts them) and the shell's battery levels.
 */
import { readUpcomingEvents } from "../../native/calendar";
import { readActiveNotifications } from "../../native/notification-icons";
import { weatherBridge } from "../../native/weather";
import { formatEventTime } from "../../apps/calendar/calendar";
import { weatherReading } from "../../apps/weather/weather-icons";
import { formatClockDate } from "../clock-format";
import type { GrayImage } from "../../graphics/image";
import { paintGlanceHud, type GlanceHudState } from "./glance-hud";
import { hudClock } from "./hud";
import { forkHudEnabled } from "./hud-mode";
import { hudStatus } from "./hud-status";
import { isNotificationRead } from "./notifications-hud";

export function glanceHudState(now = new Date()): GlanceHudState {
  const nowMs = now.getTime();
  const next = readUpcomingEvents().find((event) => event.endMs > nowMs) ?? null;
  const snapshot = weatherBridge.snapshot();
  const reading = weatherReading(snapshot, nowMs);
  return {
    now,
    time: hudClock(now),
    englishDate: formatClockDate(now),
    weather: reading && { place: snapshot.locationName, temperature: reading.temperature, condition: reading.condition },
    nextEvent: next && { startMs: next.startMs, time: formatEventTime(next.startMs), title: next.title, place: next.location },
    newNotifications: readActiveNotifications().filter((notification) => !isNotificationRead(notification.key)).length,
    status: hudStatus(now),
  };
}

/** The board's paint in the compact HUD. */
export function paintGlanceScreen(image: GrayImage): void {
  paintGlanceHud(image, glanceHudState());
}

export { forkHudEnabled };
