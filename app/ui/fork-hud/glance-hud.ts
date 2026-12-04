/**
 * The Glanceboard in the compact Korean HUD (ui/fork-hud/hud.ts): two
 * columns split by a 2px rule. Left: the date, the time in the large face,
 * and the temperature. Right: the next calendar event, and under a rule three
 * figures, each with its label under it (new notifications, glasses battery,
 * R1 battery). A figure nobody has reported shows "--".
 */
import type { GrayImage, UiFont } from "../../graphics/image";
import { truncateText } from "../../graphics/textwrap";
import { tr, uiLanguage } from "../../i18n/ko";
import { drawHudChrome, drawHudLine, drawHudSymbol, HUD_L1, HUD_L2, HUD_L3, HUD_RULE, HUD_SYMBOL_SIZE } from "./hud";

/** Left column width, and the gaps either side of the column rule. */
const LEFT_WIDTH = 220;
const COLUMN_GAP = 24;
/** Vertical gap between the left column's lines, and between a figure and its label. */
const LINE_GAP = 6;
/** Space above the figures' rule's text, and between the figures. */
const FIGURES_PADDING = 10;
const FIGURE_GAP = 22;
const UNKNOWN = "--";
const KOREAN_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export type GlanceHudState = {
  now: Date;
  /** The clock as the Time format setting writes it. */
  time: string;
  /** The date in the English UI ("Thu Dec 4"); Korean builds its own. */
  englishDate: string;
  /** "18°", or null with no recent reading. */
  temperature: string | null;
  nextEvent: { time: string; title: string; place: string } | null;
  newNotifications: number;
  glassesBattery: number | null;
  ringBattery: number | null;
  status: string;
};

/** "12월 4일 목요일" in Korean. */
export function glanceDate(state: Pick<GlanceHudState, "now" | "englishDate">): string {
  if (uiLanguage() !== "ko") return state.englishDate;
  const { now } = state;
  return `${now.getMonth() + 1}월 ${now.getDate()}일 ${KOREAN_WEEKDAYS[now.getDay()]}요일`;
}

export function paintGlanceHud(image: GrayImage, fonts: { small: UiFont; large: UiFont }, state: GlanceHudState): void {
  const { small, large } = fonts;
  const frame = drawHudChrome(image, small, {
    title: "Glanceboard",
    status: state.status,
    hints: ["swipe to switch widgets", "tap to open", "hold to talk"],
  });
  const step = small.lineHeight + LINE_GAP;

  // Left: date, time, temperature, centred vertically.
  const leftLines = state.temperature ? 3 : 2;
  const leftHeight = small.lineHeight * (leftLines - 1) + large.lineHeight + LINE_GAP * (leftLines - 1);
  let y = frame.top + Math.max(0, Math.floor((frame.bottom - frame.top - leftHeight) / 2));
  const leftWidth = LEFT_WIDTH - COLUMN_GAP / 2;
  image.drawText(small, frame.left, y, truncateText(small, glanceDate(state), leftWidth), HUD_L2);
  y += small.lineHeight + LINE_GAP;
  image.drawText(large, frame.left, y, state.time, HUD_L3);
  y += large.lineHeight + LINE_GAP;
  if (state.temperature) image.drawText(small, frame.left, y, `${tr("Temperature")} ${state.temperature}`, HUD_L1);

  const ruleX = frame.left + LEFT_WIDTH;
  image.fillRect(ruleX, frame.top + LINE_GAP, HUD_RULE, frame.bottom - frame.top - 2 * LINE_GAP, HUD_L1);

  // Right top: the next event.
  const x = ruleX + HUD_RULE + COLUMN_GAP;
  const width = frame.right - x;
  let top = frame.top + FIGURES_PADDING;
  drawHudLine(image, small, x, top, tr("Next event"), HUD_L1, "focus");
  top += step;
  if (state.nextEvent) {
    image.drawText(small, x, top, truncateText(small, `${state.nextEvent.time} ${state.nextEvent.title}`, width), HUD_L3);
    top += step;
    if (state.nextEvent.place) image.drawText(small, x, top, truncateText(small, state.nextEvent.place, width), HUD_L2);
  } else {
    image.drawText(small, x, top, tr("No upcoming events"), HUD_L2);
  }

  // Right bottom: three labelled figures under a rule.
  const labelY = frame.bottom - LINE_GAP - small.lineHeight;
  const valueY = labelY - LINE_GAP - small.lineHeight;
  const figuresRule = valueY - FIGURES_PADDING - HUD_RULE;
  image.fillRect(x, figuresRule, width, HUD_RULE, HUD_L1);
  const percent = (value: number | null) => (value === null ? UNKNOWN : `${value}%`);
  const count = uiLanguage() === "ko" ? `${state.newNotifications}건` : String(state.newNotifications);
  const figures: { value: string; label: string; tone: number; badge?: boolean }[] = [
    { value: count, label: "New notifications", tone: state.newNotifications > 0 ? HUD_L3 : HUD_L2, badge: true },
    { value: percent(state.glassesBattery), label: "Glasses battery", tone: HUD_L2 },
    { value: percent(state.ringBattery), label: "Ring battery", tone: HUD_L2 },
  ];
  let figureX = x;
  for (const figure of figures) {
    const label = tr(figure.label);
    let pen = figureX;
    if (figure.badge) {
      pen += drawHudSymbol(image, "badge", pen, valueY + Math.round((small.lineHeight - HUD_SYMBOL_SIZE) / 2), HUD_SYMBOL_SIZE, figure.tone);
    }
    image.drawText(small, pen, valueY, figure.value, figure.tone);
    image.drawText(small, figureX, labelY, label, HUD_L1);
    const used = Math.max(pen - figureX + small.measureText(figure.value), small.measureText(label));
    figureX += Math.ceil(used) + FIGURE_GAP;
  }
}
