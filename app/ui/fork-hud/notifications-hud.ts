/**
 * The Notifications list in the compact Korean HUD (ui/fork-hud/hud.ts): a
 * badge line with how many are new and how many there are, then up to four
 * rows on three fixed columns (sender, one-line summary, time at the right
 * edge). Selection and read state each have a shape as well as a brightness:
 * ▶/▷ for the selected row, ●/○ for unread/read. A notification counts as
 * read once it has been opened here (per app run). New notifications never
 * open by themselves: the list stays put and only a tap opens one.
 */
import type { GrayImage, UiFont } from "../../graphics/image";
import { truncateText } from "../../graphics/textwrap";
import type { AndroidNotification } from "../../native/notification-types";
import { tr, uiLanguage } from "../../i18n/ko";
import { drawHudChrome, drawHudRight, drawHudSymbol, HUD_L1, HUD_L2, HUD_L3, HUD_SEPARATOR, HUD_SYMBOL_SIZE, forkHudEnabled, hudCount } from "./hud";
import { hudStatusLine } from "./hud-status";

const MAX_ROWS = 4;
/** Row pitch beyond the line, and the gap under the badge line. */
const ROW_GAP = 8;
const BADGE_GAP = 8;
/** Column widths and the gap between columns. */
const SENDER_WIDTH = 112;
const TIME_WIDTH = 56;
const COLUMN_GAP = 10;
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const opened = new Set<string>();

/** Mark a notification read (opened from the list). */
export function markNotificationRead(key: string): void {
  opened.add(key);
}

export function isNotificationRead(key: string): boolean {
  return opened.has(key);
}

function sender(notification: AndroidNotification): string {
  return notification.title || notification.appName || notification.packageName;
}

function summary(notification: AndroidNotification): string {
  return (notification.text || notification.bigText || notification.lines[0] || notification.subText || "").replace(/\s+/g, " ").trim();
}

/** "방금", "15분 전", "09:41", "12/3" (English: "now", "15 min ago", ...). */
export function notificationTime(postTime: number, now: number): string {
  const age = Math.max(0, now - postTime);
  const korean = uiLanguage() === "ko";
  if (age < MINUTE_MS) return korean ? "방금" : "now";
  if (age < HOUR_MS) {
    const minutes = Math.floor(age / MINUTE_MS);
    return korean ? `${minutes}분 전` : `${minutes} min ago`;
  }
  const posted = new Date(postTime);
  if (age < DAY_MS) return `${String(posted.getHours()).padStart(2, "0")}:${String(posted.getMinutes()).padStart(2, "0")}`;
  return `${posted.getMonth() + 1}/${posted.getDate()}`;
}

export type NotificationsHudState = {
  notifications: readonly AndroidNotification[];
  selectedIndex: number;
  now: number;
  status: string;
  /** Shown under the badge line when there are none (the platform's own reason). */
  emptyMessage: string;
};

export function paintNotificationsHud(image: GrayImage, font: UiFont, state: NotificationsHudState): void {
  const frame = drawHudChrome(image, font, {
    title: "Notification summary",
    status: state.status,
    hints: ["swipe to select", "tap for details", "hold to talk"],
  });
  const { notifications, selectedIndex } = state;
  const unread = notifications.filter((notification) => !opened.has(notification.key)).length;
  const badgeY = frame.top + ROW_GAP / 2;
  const totals = [hudCount("All", notifications.length), tr("Auto-open off")].join(HUD_SEPARATOR);
  const totalsLeft = drawHudRight(image, font, frame.right, badgeY, totals, HUD_L1);
  const symbolY = (y: number) => y + Math.round((font.lineHeight - HUD_SYMBOL_SIZE) / 2);
  const badgeX = frame.left + drawHudSymbol(image, "badge", frame.left, symbolY(badgeY), HUD_SYMBOL_SIZE, unread ? HUD_L3 : HUD_L2);
  image.drawText(font, badgeX, badgeY, truncateText(font, hudCount("New notifications", unread), totalsLeft - badgeX - COLUMN_GAP),
    unread ? HUD_L3 : HUD_L2);

  const listTop = badgeY + font.lineHeight + BADGE_GAP;
  if (notifications.length === 0) {
    image.drawText(font, frame.left, listTop, truncateText(font, tr(state.emptyMessage), frame.right - frame.left), HUD_L2);
    return;
  }
  const step = font.lineHeight + ROW_GAP;
  const rows = Math.max(1, Math.min(MAX_ROWS, Math.floor((frame.bottom - listTop) / step)));
  const first = Math.max(0, Math.min(selectedIndex - rows + 1, notifications.length - rows));
  const textX = frame.left + SENDER_WIDTH + COLUMN_GAP;
  const timeLeft = frame.right - TIME_WIDTH;
  for (let row = 0; row < rows; row++) {
    const index = Math.max(0, first) + row;
    const notification = notifications[index];
    if (!notification) break;
    const y = listTop + row * step;
    const selected = index === selectedIndex;
    const read = opened.has(notification.key);
    const value = selected ? HUD_L3 : read ? HUD_L1 : HUD_L2;
    let x = frame.left;
    x += drawHudSymbol(image, selected ? "focus" : "item", x, symbolY(y), HUD_SYMBOL_SIZE, value);
    x += drawHudSymbol(image, read ? "ring" : "dot", x, symbolY(y), HUD_SYMBOL_SIZE, value);
    image.drawText(font, x, y, truncateText(font, sender(notification), frame.left + SENDER_WIDTH - x), value);
    image.drawText(font, textX, y, truncateText(font, summary(notification), timeLeft - COLUMN_GAP - textX), value);
    drawHudRight(image, font, frame.right, y, notificationTime(notification.postTime, state.now), selected ? HUD_L2 : HUD_L1, TIME_WIDTH);
  }
}

/** The list's paint in the compact HUD, now, with the battery and clock status. */
export function paintNotificationsScreen(
  image: GrayImage, font: UiFont, notifications: readonly AndroidNotification[], selectedIndex: number, emptyMessage: string,
): void {
  paintNotificationsHud(image, font, { notifications, selectedIndex, now: Date.now(), status: hudStatusLine(), emptyMessage });
}

export { forkHudEnabled };
