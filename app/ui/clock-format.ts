/**
 * Clock/date text shared by the shell's top bar and the Glanceboard's System
 * Card, so the two never disagree on the time-format setting or the date
 * spelling. Korean (app/i18n/ko.ts) puts 오전/오후 before the time and spells
 * the date "12월 4일 (금)".
 */
import { koreanDate, trFormat, uiLanguage } from "../i18n/ko";
import { MONTH_ABBREVIATIONS, WEEKDAY_ABBREVIATIONS } from "../util/date-util";
import { timeFormatSetting } from "./dashboard-settings";

/** Korean weekday names, Sunday first (as Date.getDay counts). */
export const KOREAN_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** Format a clock time, honoring the 12/24-hour setting ("14:05" / "2:05 PM", "오후 2:05" in Korean). */
export function formatClockTime(now: Date): string {
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const hour24 = now.getHours();
  if (timeFormatSetting.get() === "12h") {
    const hour12 = ((hour24 + 11) % 12) + 1;
    return trFormat(hour24 < 12 ? "{0} AM" : "{0} PM", `${hour12}:${minutes}`);
  }
  return `${hour24}:${minutes}`;
}

/** Short date as the top bar shows it: "Thu 11 Sep", "9월 11일 (목)" in Korean. */
export function formatClockDate(now: Date): string {
  if (uiLanguage() === "ko") return koreanDate(now, "short");
  return `${WEEKDAY_ABBREVIATIONS[now.getDay()]} ${now.getDate()} ${MONTH_ABBREVIATIONS[now.getMonth()]}`;
}
