/**
 * The Glanceboard in the compact Korean HUD (ui/fork-hud/hud.ts): two
 * columns split by a rule. Left: the date, the clock in large bold digits,
 * and the weather. Right: how soon the next calendar event starts, its time
 * and title, its place, and under a rule how many notifications are new.
 * Batteries are in the top bar.
 */
import type { GrayImage } from "../../graphics/image";
import type { WeatherCondition } from "../../native/weather";
import { tr, uiLanguage } from "../../i18n/ko";
import { KOREAN_WEEKDAYS } from "../clock-format";
import { HUD_SIZE_BODY, HUD_SIZE_CLOCK, HUD_SIZE_LEAD } from "./hud-fonts";
import { drawHudIcon } from "./hud-icons";
import { drawHudChrome, HUD_HI, HUD_LO, HUD_MID, HUD_RULE, HUD_X0, hudFit, HUD_BOLD_DIGIT_BEARING, hudRight, hudText, type HudStatus } from "./hud";

/** Left column: the date's and the clock's baselines; the weather icon (size, top) and its text (x, baseline). */
const DATE_BASELINE = 98;
const CLOCK_BASELINE = 170;
const WEATHER_ICON_SIZE = 20;
const WEATHER_ICON_TOP = 184;
const WEATHER_X = 44;
const WEATHER_BASELINE = 200;
/** The column rule (x, rows), and the right column's x. */
const COLUMN_RULE_X = 276;
const COLUMN_RULE_TOP = 78;
const COLUMN_RULE_BOTTOM = 208;
const RIGHT_X = 300;
/** Right column: the countdown, event and place baselines; the place's icon (size, top) and text x. */
const COUNTDOWN_BASELINE = 98;
const EVENT_BASELINE = 128;
const EVENT_TITLE_GAP = 8;
const PLACE_ICON_SIZE = 18;
const PLACE_ICON_TOP = 142;
const PLACE_X = 326;
const PLACE_BASELINE = 157;
/** The rule over the notifications figure, its bell (size, top), the figure's x and baseline, and the gap before its label. */
const FIGURE_RULE_Y = 171;
const BELL_SIZE = 20;
const BELL_TOP = 184;
const FIGURE_X = 328;
const FIGURE_BASELINE = 200;
const FIGURE_LABEL_GAP = 5;
/** Gap kept before the column rule. */
const COLUMN_GAP = 12;
/** Two spaces between the temperature and the sky, as the design writes it. */
const WEATHER_SEPARATOR = "  ";
const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;

/** English source for each sky (app/i18n/ko.ts has the Korean). */
const CONDITION_TEXT: Readonly<Record<WeatherCondition, string>> = {
  clear: "Clear skies",
  "partly-cloudy": "Partly cloudy",
  cloudy: "Cloudy",
  fog: "Fog",
  wind: "Windy",
  drizzle: "Drizzle",
  showers: "Showers",
  rain: "Rain",
  thunderstorm: "Thunderstorms",
  snow: "Snow",
  sleet: "Sleet",
};

export type GlanceHudState = {
  now: Date;
  /** The clock as the HUD writes it ("09:41"). */
  time: string;
  /** The date in the English UI ("Thu 4 Dec"); Korean builds its own. */
  englishDate: string;
  /** Null with no recent reading. */
  weather: { place: string; temperature: string; condition: WeatherCondition | null } | null;
  nextEvent: { startMs: number; time: string; title: string; place: string } | null;
  newNotifications: number;
  status: HudStatus;
};

/** "12월 4일 목요일" in Korean. */
export function glanceDate(state: Pick<GlanceHudState, "now" | "englishDate">): string {
  if (uiLanguage() !== "ko") return state.englishDate;
  const { now } = state;
  return `${now.getMonth() + 1}월 ${now.getDate()}일 ${KOREAN_WEEKDAYS[now.getDay()]}요일`;
}

/** How soon an event starts: "49분 후", "1시간 5분 후", "진행 중" (English: "in 49 min", "in 1 h 5 min", "now"). */
export function eventCountdown(startMs: number, nowMs: number): string {
  const minutes = Math.ceil((startMs - nowMs) / MINUTE_MS);
  const korean = uiLanguage() === "ko";
  if (minutes <= 0) return korean ? "진행 중" : "now";
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (korean) return `${hours ? `${hours}시간 ` : ""}${rest || !hours ? `${rest}분 ` : ""}후`;
  return `in ${hours ? `${hours} h ` : ""}${rest || !hours ? `${rest} min` : ""}`.trim();
}

export function paintGlanceHud(image: GrayImage, state: GlanceHudState): void {
  drawHudChrome(image, { title: "Glanceboard", status: state.status, hints: [["tap", "Change"], ["double", "Back"]] });

  // Left: date, clock (its ink on the axis), weather.
  const leftWidth = COLUMN_RULE_X - COLUMN_GAP - HUD_X0;
  hudText(image, HUD_X0, DATE_BASELINE, hudFit(glanceDate(state), HUD_SIZE_BODY, leftWidth), HUD_SIZE_BODY, HUD_MID);
  const clockX = HUD_X0 - HUD_BOLD_DIGIT_BEARING;
  hudText(image, clockX, CLOCK_BASELINE, state.time, HUD_SIZE_CLOCK, HUD_HI, true);
  if (state.weather) {
    const { place, temperature, condition } = state.weather;
    const text = [[place, temperature].filter(Boolean).join(" "), condition ? tr(CONDITION_TEXT[condition]) : ""]
      .filter(Boolean).join(WEATHER_SEPARATOR);
    drawHudIcon(image, "cloud-sun", HUD_X0, WEATHER_ICON_TOP, WEATHER_ICON_SIZE, HUD_MID);
    hudText(image, WEATHER_X, WEATHER_BASELINE, hudFit(text, HUD_SIZE_BODY, COLUMN_RULE_X - COLUMN_GAP - WEATHER_X), HUD_SIZE_BODY, HUD_MID);
  }

  image.fillRect(COLUMN_RULE_X, COLUMN_RULE_TOP, HUD_RULE, COLUMN_RULE_BOTTOM - COLUMN_RULE_TOP, HUD_LO);

  // Right: the next event, then new notifications under a rule.
  const right = hudRight(image);
  const event = state.nextEvent;
  if (event) {
    hudText(image, RIGHT_X, COUNTDOWN_BASELINE, eventCountdown(event.startMs, state.now.getTime()), HUD_SIZE_BODY, HUD_MID);
    const titleX = Math.floor(RIGHT_X + hudText(image, RIGHT_X, EVENT_BASELINE, event.time, HUD_SIZE_LEAD, HUD_HI, true)) + EVENT_TITLE_GAP;
    hudText(image, titleX, EVENT_BASELINE, hudFit(event.title, HUD_SIZE_LEAD, right - titleX, true), HUD_SIZE_LEAD, HUD_HI, true);
    if (event.place) {
      drawHudIcon(image, "map-pin", RIGHT_X, PLACE_ICON_TOP, PLACE_ICON_SIZE, HUD_MID);
      hudText(image, PLACE_X, PLACE_BASELINE, hudFit(event.place, HUD_SIZE_BODY, right - PLACE_X), HUD_SIZE_BODY, HUD_MID);
    }
  } else {
    hudText(image, RIGHT_X, COUNTDOWN_BASELINE, tr("No events"), HUD_SIZE_BODY, HUD_MID);
  }
  image.fillRect(RIGHT_X, FIGURE_RULE_Y, right - RIGHT_X, HUD_RULE, HUD_LO);
  if (state.newNotifications === 0) {
    drawHudIcon(image, "bell", RIGHT_X, BELL_TOP, BELL_SIZE, HUD_MID);
    hudText(image, FIGURE_X, FIGURE_BASELINE, tr("No notifications"), HUD_SIZE_BODY, HUD_MID);
    return;
  }
  drawHudIcon(image, "bell", RIGHT_X, BELL_TOP, BELL_SIZE, HUD_HI);
  const figureWidth = hudText(image, FIGURE_X, FIGURE_BASELINE, String(state.newNotifications), HUD_SIZE_LEAD, HUD_HI, true);
  hudText(image, Math.round(FIGURE_X + figureWidth) + FIGURE_LABEL_GAP, FIGURE_BASELINE, tr("New notifications"), HUD_SIZE_BODY, HUD_MID);
}
