/**
 * Navigate's guidance in the compact Korean HUD (ui/fork-hud/hud.ts), read in
 * a second: a 72px box with the maneuver arrow, beside it the distance and
 * turn in the large face and the road under it; under a rule, the turn after
 * it on the left and what is left of the trip on the right. It replaces the
 * map pane while guiding (a tap shows Navigate's own map and panel, another
 * comes back), which keeps the screen at a fraction of the map's lit pixels.
 */
import type { GrayImage, UiFont } from "../../graphics/image";
import { truncateText } from "../../graphics/textwrap";
import { drawManeuverGlyph } from "../../apps/navigate/maneuver-icons";
import { tr, uiLanguage } from "../../i18n/ko";
import { drawHudChrome, drawHudLine, drawHudRight, HUD_L1, HUD_L2, HUD_L3, HUD_RULE, HUD_SEPARATOR } from "./hud";

/** The arrow box, its line, and the arrow's inset inside it. */
const BOX_SIZE = 72;
const BOX_LINE = 2;
const GLYPH_INSET = 8;
/** Gap between the box and the text beside it, and around the bottom bar's rule. */
const HERO_GAP = 20;
const BAR_PADDING = 8;
const HERO_TOP = 10;
const LINE_GAP = 6;

/** English source for each Directions modifier (app/i18n/ko.ts has the Korean). */
const MODIFIER_TEXT: Record<string, string> = {
  right: "Turn right",
  left: "Turn left",
  "slight right": "Bear right",
  "slight left": "Bear left",
  "sharp right": "Sharp right",
  "sharp left": "Sharp left",
  straight: "Go straight",
  uturn: "Make a U-turn",
};

/** The turn in words: "우회전", "회전교차로", "도착" (English: "Turn right", ...). */
export function maneuverText(type: string, modifier: string): string {
  const kind = type.toLowerCase();
  if (kind === "arrive") return tr("Arrive");
  if (kind === "depart") return tr("Depart");
  if (kind.includes("roundabout") || kind.includes("rotary")) return tr("Roundabout");
  return tr(MODIFIER_TEXT[modifier.toLowerCase()] ?? "Go straight");
}

/** "8분", "1시간 5분" (English: "8 min", "1h05"). */
export function tripMinutes(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (uiLanguage() === "ko") return minutes < 60 ? `${minutes}분` : `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`;
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
}

export type NavigateHudState =
  | { kind: "waiting"; status: string }
  | { kind: "arrived"; destination: string; status: string }
  | {
    kind: "guiding";
    maneuverType: string;
    modifier: string;
    /** "180 m": the distance to the maneuver, as Navigate formats it. */
    distance: string;
    road: string;
    /** The maneuver after this one, and how far past this one it is. */
    next: { maneuverType: string; modifier: string; distance: string } | null;
    remaining: string;
    remainingSec: number;
    arrival: string;
    status: string;
  };

export function paintNavigateHud(image: GrayImage, fonts: { small: UiFont; large: UiFont }, state: NavigateHudState): void {
  const { small, large } = fonts;
  const frame = drawHudChrome(image, small, {
    title: "Navigate",
    status: state.status,
    hints: ["tap for the map"],
  });
  const boxX = frame.left;
  const boxY = frame.top + HERO_TOP;
  for (let inset = 0; inset < BOX_LINE; inset++) image.drawRect(boxX + inset, boxY + inset, BOX_SIZE - 2 * inset, BOX_SIZE - 2 * inset, HUD_L3);
  const textX = boxX + BOX_SIZE + HERO_GAP;
  const textWidth = frame.right - textX;
  if (state.kind === "waiting") {
    image.drawText(small, textX, boxY + LINE_GAP, tr("Waiting for GPS"), HUD_L2);
    return;
  }
  const glyphSize = BOX_SIZE - 2 * GLYPH_INSET;
  if (state.kind === "arrived") {
    drawManeuverGlyph(image, boxX + GLYPH_INSET, boxY + GLYPH_INSET, glyphSize, "arrive", "", HUD_L3);
    image.drawText(large, textX, boxY + LINE_GAP, tr("Arrive"), HUD_L3);
    image.drawText(small, textX, boxY + LINE_GAP + large.lineHeight + LINE_GAP, truncateText(small, state.destination, textWidth), HUD_L2);
    return;
  }
  drawManeuverGlyph(image, boxX + GLYPH_INSET, boxY + GLYPH_INSET, glyphSize, state.maneuverType, state.modifier, HUD_L3);
  const heroY = boxY + Math.max(0, Math.floor((BOX_SIZE - large.lineHeight - LINE_GAP - small.lineHeight) / 2));
  drawHudLine(image, large, textX, heroY, truncateText(large, `${state.distance} ${maneuverText(state.maneuverType, state.modifier)}`, textWidth), HUD_L3, "ahead");
  if (state.road) image.drawText(small, textX, heroY + large.lineHeight + LINE_GAP, truncateText(small, state.road, textWidth), HUD_L2);

  const barY = frame.bottom - BAR_PADDING - small.lineHeight;
  image.fillRect(frame.left, barY - BAR_PADDING - HUD_RULE, frame.right - frame.left, HUD_RULE, HUD_L1);
  const trip = [`${tr("Remaining")} ${state.remaining}`, `${tripMinutes(state.remainingSec)} (${state.arrival})`].join(HUD_SEPARATOR);
  const tripLeft = drawHudRight(image, small, frame.right, barY, trip, HUD_L2);
  if (state.next) {
    const next = `${tr("Next turn")}: ${state.next.distance} ${maneuverText(state.next.maneuverType, state.next.modifier)}`;
    drawHudLine(image, small, frame.left, barY, truncateText(small, next, tripLeft - frame.left - 2 * HERO_GAP), HUD_L2, "item");
  }
}
