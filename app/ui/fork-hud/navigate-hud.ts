/**
 * Navigate's guidance in the compact Korean HUD (ui/fork-hud/hud.ts), read in
 * a second: a 96px turn arrow on the left axis, beside it the distance in
 * large bold digits with its unit and the turn in words, the road under them;
 * under a rule, the turn after it on the left and the minutes left and
 * arrival time on the right. It replaces the map pane while guiding (a tap
 * shows Navigate's own map and panel, another comes back), which keeps the
 * screen at a fraction of the map's lit pixels.
 */
import type { GrayImage } from "../../graphics/image";
import { tr, uiLanguage } from "../../i18n/ko";
import { HUD_SIZE_BODY, HUD_SIZE_DISTANCE, HUD_SIZE_LEAD, HUD_SIZE_UNIT } from "./hud-fonts";
import { drawHudIcon, HUD_ARROW_STROKE_PX, type HudIconName } from "./hud-icons";
import { drawHudChrome, HUD_HI, HUD_LO, HUD_MID, HUD_RULE, HUD_X0, hudFit, HUD_BOLD_DIGIT_BEARING, hudRight, hudText, hudTextRight, type HudStatus } from "./hud";

/**
 * The turn arrow: its size and top, and its box's x. Lucide's corner arrows
 * start 4 units in; at 96px with the 6px line their ink starts 13px inside
 * the box, and the design puts the box at 16 + 1 - 13 so the ink's
 * antialiased edge meets the left axis.
 */
const ARROW_SIZE = 96;
const ARROW_TOP = 54;
const ARROW_INK_INSET = 13;
const ARROW_X = HUD_X0 + 1 - ARROW_INK_INSET;
/** The text beside the arrow: its x (the distance's ink), baseline, and the road's baseline. */
const HERO_X = 124;
const HERO_BASELINE = 124;
const ROAD_BASELINE = 158;
/**
 * The unit follows the distance with no gap ("180m", as the next turn writes
 * it; the digits' side bearing leaves about their own spacing). The design's
 * picture (05-navigate.png, the reference) has the turn 12px after the unit.
 */
const TURN_GAP = 12;
/** The rule above the bottom line, and that line's baseline; its icons' size and top above the baseline. */
const BOTTOM_RULE_Y = 182;
const BOTTOM_BASELINE = 214;
const SMALL_ICON_SIZE = 18;
const SMALL_ICON_RISE = 15;
/** Gaps on the bottom line: icon to text, arrival to minutes, the next turn to the flag, flag to arrival. */
const ICON_TEXT_GAP = 8;
const ARRIVAL_GAP = 6;
const TRIP_GAP = 14;
const FLAG_GAP = 8;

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

/** The Lucide arrow for each Directions modifier. */
const MODIFIER_ICONS: Record<string, HudIconName> = {
  right: "corner-up-right",
  "sharp right": "corner-up-right",
  left: "corner-up-left",
  "sharp left": "corner-up-left",
  "slight right": "arrow-up-right",
  "slight left": "arrow-up-left",
  straight: "arrow-up",
  uturn: "undo-2",
};

/** The turn in words: "우회전", "회전교차로", "도착" (English: "Turn right", ...). */
export function maneuverText(type: string, modifier: string): string {
  const kind = type.toLowerCase();
  if (kind === "arrive") return tr("Arrive");
  if (kind === "depart") return tr("Depart");
  if (kind.includes("roundabout") || kind.includes("rotary")) return tr("Roundabout");
  return tr(MODIFIER_TEXT[modifier.toLowerCase()] ?? "Go straight");
}

function maneuverIcon(type: string, modifier: string): HudIconName {
  const kind = type.toLowerCase();
  if (kind === "arrive") return "flag";
  if (kind === "depart") return "navigation";
  if (kind.includes("roundabout") || kind.includes("rotary")) return "rotate-cw";
  return MODIFIER_ICONS[modifier.toLowerCase()] ?? "arrow-up";
}

/** "8분", "1시간 5분" (English: "8 min", "1h05"). */
export function tripMinutes(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (uiLanguage() === "ko") return minutes < 60 ? `${minutes}분` : `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`;
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
}

/** "450m 후 좌회전" (English: "Turn left in 450m"). */
export function nextTurnText(distance: string, type: string, modifier: string): string {
  const compact = distance.replace(/\s+/g, "");
  const turn = maneuverText(type, modifier);
  return uiLanguage() === "ko" ? `${compact} 후 ${turn}` : `${turn} in ${compact}`;
}

/** "09:53 도착" (English: "Arrive 09:53"). */
function arrivalText(arrival: string): string {
  return uiLanguage() === "ko" ? `${arrival} ${tr("Arrive")}` : `${tr("Arrive")} ${arrival}`;
}

export type NavigateHudState =
  | { kind: "waiting"; status: HudStatus }
  | { kind: "arrived"; destination: string; status: HudStatus }
  | {
    kind: "guiding";
    maneuverType: string;
    modifier: string;
    /** "180 m": the distance to the maneuver, as Navigate formats it. */
    distance: string;
    road: string;
    /** The maneuver after this one, and how far past this one it is. */
    next: { maneuverType: string; modifier: string; distance: string } | null;
    remainingSec: number;
    /** The arrival clock time. */
    arrival: string;
    status: HudStatus;
  };

/** The big figure and its unit: "180 m" → ["180", "m"]; anything else stays whole. */
function splitDistance(distance: string): [string, string] {
  const match = /^([\d.,]+)\s*(\D+)$/.exec(distance.trim());
  return match ? [match[1]!, match[2]!.trim()] : [distance, ""];
}

/** The hero: the arrow, then `figure` large (bold digits), `unit`, and `words` bold. */
function drawHero(image: GrayImage, icon: HudIconName, figure: string, unit: string, words: string): void {
  drawHudIcon(image, icon, ARROW_X, ARROW_TOP, ARROW_SIZE, HUD_HI, HUD_ARROW_STROKE_PX);
  let x = HERO_X - HUD_BOLD_DIGIT_BEARING;
  x += Math.round(hudText(image, x, HERO_BASELINE, figure, HUD_SIZE_DISTANCE, HUD_HI, true));
  if (unit) x += Math.round(hudText(image, x, HERO_BASELINE, unit, HUD_SIZE_UNIT, HUD_MID)) + TURN_GAP;
  hudText(image, x, HERO_BASELINE, hudFit(words, HUD_SIZE_LEAD, hudRight(image) - x, true), HUD_SIZE_LEAD, HUD_HI, true);
}

export function paintNavigateHud(image: GrayImage, state: NavigateHudState): void {
  drawHudChrome(image, { title: "Navigate", status: state.status, hints: [["tap", "Map"], ["double", "Back"]] });
  const right = hudRight(image);
  if (state.kind === "waiting") {
    hudText(image, HERO_X, HERO_BASELINE, tr("Waiting for GPS"), HUD_SIZE_LEAD, HUD_MID);
    return;
  }
  if (state.kind === "arrived") {
    drawHudIcon(image, "flag", ARROW_X, ARROW_TOP, ARROW_SIZE, HUD_HI, HUD_ARROW_STROKE_PX);
    hudText(image, HERO_X, HERO_BASELINE, tr("Arrive"), HUD_SIZE_LEAD, HUD_HI, true);
    hudText(image, HERO_X, ROAD_BASELINE, hudFit(state.destination, HUD_SIZE_BODY, right - HERO_X), HUD_SIZE_BODY, HUD_MID);
    return;
  }
  const [figure, unit] = splitDistance(state.distance);
  drawHero(image, maneuverIcon(state.maneuverType, state.modifier), figure, unit, maneuverText(state.maneuverType, state.modifier));
  if (state.road) hudText(image, HERO_X, ROAD_BASELINE, hudFit(state.road, HUD_SIZE_BODY, right - HERO_X), HUD_SIZE_BODY, HUD_MID);

  image.fillRect(HUD_X0, BOTTOM_RULE_Y, right - HUD_X0, HUD_RULE, HUD_LO);
  const iconTop = BOTTOM_BASELINE - SMALL_ICON_RISE;
  // The trip (arrival and minutes) a level under the next turn.
  let tripLeft = right - Math.round(hudTextRight(image, right, BOTTOM_BASELINE, tripMinutes(state.remainingSec), HUD_SIZE_BODY, HUD_LO));
  tripLeft -= ARRIVAL_GAP;
  tripLeft -= Math.round(hudTextRight(image, tripLeft, BOTTOM_BASELINE, arrivalText(state.arrival), HUD_SIZE_BODY, HUD_LO));
  tripLeft -= FLAG_GAP + SMALL_ICON_SIZE;
  drawHudIcon(image, "flag", tripLeft, iconTop, SMALL_ICON_SIZE, HUD_LO);
  if (state.next) {
    const textX = HUD_X0 + SMALL_ICON_SIZE + ICON_TEXT_GAP;
    drawHudIcon(image, maneuverIcon(state.next.maneuverType, state.next.modifier), HUD_X0, iconTop, SMALL_ICON_SIZE, HUD_MID);
    const text = nextTurnText(state.next.distance, state.next.maneuverType, state.next.modifier);
    hudText(image, textX, BOTTOM_BASELINE, hudFit(text, HUD_SIZE_BODY, tripLeft - TRIP_GAP - textX), HUD_SIZE_BODY, HUD_MID);
  }
}
