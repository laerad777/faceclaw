/**
 * The Notifications list in the compact Korean HUD (ui/fork-hud/hud.ts): a
 * bell and how many are new (the bell alone when none are), then up to four rows on fixed columns (the app's icon, the
 * sender, a one-line summary, the time at the right edge). The selected row
 * is the brightest with a bar on the left axis, unread rows a level down and
 * read ones the dimmest. A notification counts as read once it has been
 * opened here (per app run). New notifications never open by themselves: the
 * list stays put and only a tap opens one.
 */
import type { GrayImage } from "../../graphics/image";
import type { AndroidNotification } from "../../native/notification-types";
import { tr, uiLanguage } from "../../i18n/ko";
import { HUD_SIZE_BODY, HUD_SIZE_CHROME, HUD_SIZE_LEAD } from "./hud-fonts";
import { drawHudIcon, hudIconSizeForInk, type HudIconName } from "./hud-icons";
import { drawHudChrome, drawHudSelectionBar, HUD_HI, HUD_LO, HUD_MID, HUD_X0, hudFit, hudRight, hudText, hudTextRight, type HudStatus } from "./hud";
import { forkHudEnabled } from "./hud-mode";
import { hudStatus } from "./hud-status";

const MAX_ROWS = 4;
/** The count line's baseline, its bell (size, top) and the figure's x; the first row's baseline and the row pitch. */
const HEADER_BASELINE = 64;
const HEADER_BELL_SIZE = 20;
const HEADER_BELL_TOP = 48;
const HEADER_FIGURE_X = HUD_X0 + 28;
const FIRST_ROW_BASELINE = 104;
const ROW_PITCH = 36;
/** Columns: the icon (its ink, inside a 16px square with the antialiased edge, centred at ICON_CENTER_X and ICON_CENTER_RISE above the baseline), the sender, the summary. */
const ICON_INK_PX = 15;
const ICON_CENTER_X = 34;
const ICON_CENTER_RISE = 6;
const SENDER_X = 54;
const SUMMARY_X = 136;
/** Space kept before the next column, and before the time. */
const COLUMN_GAP = 8;
const TIME_GAP = 12;
/** The selection bar, from the baseline. */
const BAR_RISE = 16;
const BAR_DROP = 5;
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

/** The row's icon, from the notification's category or its app. */
const APP_ICON_PATTERNS: readonly [RegExp, HudIconName][] = [
  [/slack/i, "hash"],
  [/calendar|캘린더|달력/i, "calendar"],
  [/mail|메일/i, "mail"],
  [/deliver|parcel|courier|coupang|logistics|epost|택배|배송/i, "truck"],
  [/messag|sms|mms|kakao|whatsapp|telegram|linecorp|메시지|문자/i, "message-square"],
];
const CATEGORY_ICONS: Readonly<Record<string, HudIconName>> = {
  msg: "message-square",
  email: "mail",
  event: "calendar",
  reminder: "calendar",
};

export function notificationIcon(notification: AndroidNotification): HudIconName {
  const app = `${notification.packageName} ${notification.appName}`;
  return APP_ICON_PATTERNS.find(([pattern]) => pattern.test(app))?.[1] ?? CATEGORY_ICONS[notification.category] ?? "bell";
}

/** "방금", "15분", "2시간", "12월 3일" (English: "now", "15 min", "2 h", "12/3"). */
export function notificationTime(postTime: number, now: number): string {
  const age = Math.max(0, now - postTime);
  const korean = uiLanguage() === "ko";
  if (age < MINUTE_MS) return korean ? "방금" : "now";
  if (age < HOUR_MS) {
    const minutes = Math.floor(age / MINUTE_MS);
    return korean ? `${minutes}분` : `${minutes} min`;
  }
  if (age < DAY_MS) {
    const hours = Math.floor(age / HOUR_MS);
    return korean ? `${hours}시간` : `${hours} h`;
  }
  const posted = new Date(postTime);
  return korean ? `${posted.getMonth() + 1}월 ${posted.getDate()}일` : `${posted.getMonth() + 1}/${posted.getDate()}`;
}

export type NotificationsHudState = {
  notifications: readonly AndroidNotification[];
  selectedIndex: number;
  now: number;
  status: HudStatus;
  /** Why there are none when the user has to act on the phone (notification access), else null. */
  blockedReason: string | null;
};

export function paintNotificationsHud(image: GrayImage, state: NotificationsHudState): void {
  drawHudChrome(image, {
    title: "Notifications",
    status: state.status,
    hints: [["scroll-v", "Move"], ["tap", "Open"], ["double", "Back"]],
  });
  const { notifications, selectedIndex } = state;
  const right = hudRight(image);
  const unread = notifications.filter((notification) => !opened.has(notification.key)).length;
  if (notifications.length === 0) {
    hudText(image, HUD_X0, HEADER_BASELINE, tr("No notifications"), HUD_SIZE_LEAD, HUD_MID, true);
    if (state.blockedReason) {
      hudText(image, HUD_X0, FIRST_ROW_BASELINE, hudFit(tr(state.blockedReason), HUD_SIZE_BODY, right - HUD_X0), HUD_SIZE_BODY, HUD_MID);
    }
    return;
  }
  drawHudIcon(image, "bell", HUD_X0, HEADER_BELL_TOP, HEADER_BELL_SIZE, unread ? HUD_HI : HUD_MID);
  if (unread) hudText(image, HEADER_FIGURE_X, HEADER_BASELINE, String(unread), HUD_SIZE_LEAD, HUD_HI, true);
  const first = Math.max(0, Math.min(selectedIndex - MAX_ROWS + 1, notifications.length - MAX_ROWS));
  notifications.slice(first, first + MAX_ROWS).forEach((notification, row) => {
    const baseline = FIRST_ROW_BASELINE + row * ROW_PITCH;
    const selected = first + row === selectedIndex;
    const value = selected ? HUD_HI : opened.has(notification.key) ? HUD_LO : HUD_MID;
    if (selected) drawHudSelectionBar(image, baseline - BAR_RISE, baseline + BAR_DROP);
    const icon = notificationIcon(notification);
    const iconSize = hudIconSizeForInk(icon, ICON_INK_PX);
    drawHudIcon(image, icon, ICON_CENTER_X - iconSize / 2, baseline - ICON_CENTER_RISE - iconSize / 2, iconSize, value);
    const timeWidth = hudTextRight(image, right, baseline, notificationTime(notification.postTime, state.now), HUD_SIZE_CHROME,
      selected ? HUD_HI : HUD_LO);
    hudText(image, SENDER_X, baseline, hudFit(sender(notification), HUD_SIZE_BODY, SUMMARY_X - COLUMN_GAP - SENDER_X, selected),
      HUD_SIZE_BODY, value, selected);
    hudText(image, SUMMARY_X, baseline, hudFit(summary(notification), HUD_SIZE_BODY, right - timeWidth - TIME_GAP - SUMMARY_X),
      HUD_SIZE_BODY, value);
  });
}

/** The list's paint in the compact HUD, now. */
export function paintNotificationsScreen(
  image: GrayImage, notifications: readonly AndroidNotification[], selectedIndex: number, blockedReason: string | null,
): void {
  paintNotificationsHud(image, { notifications, selectedIndex, now: Date.now(), status: hudStatus(), blockedReason });
}

export { forkHudEnabled };
