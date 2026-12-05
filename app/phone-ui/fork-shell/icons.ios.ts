/**
 * The design A shell's line icons and ring marks as phone images: SVG
 * rasterised once per size at the screen's scale (the same SVGKit path the
 * glasses icons use), white on transparent, so CSS `tint-color` colours them.
 */
import { ImageSource, Screen } from "@nativescript/core";
import { rasterizeSvg } from "../../native/svg-rasterizer";
import { grayImageToWhiteIconSource } from "../../native/gray-image-preview";
import { ICON_SVGS, type IconName } from "../../graphics/icons";
import { GrayImage } from "../../graphics/image";

// Lucide icons (lucide-static 1.87.0, ISC licensed), bodies kept verbatim.
// glasses and ring are the HUD top bar's own drawings (item 687 design spec).
const PHONE_ICON_BODIES = {
  sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /><path d="M20 2v4" /><path d="M22 4h-4" /><circle cx="4" cy="20" r="2" />',
  bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />',
  "layout-dashboard": '<rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" />',
  navigation: '<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z" />',
  music: '<path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19" /><circle cx="18" cy="16" r="3" /><circle cx="6" cy="19" r="3" />',
  "square-terminal": '<path d="m7 11 2-2-2-2" /><path d="M11 13h4" /><rect width="18" height="18" x="3" y="3" rx="2" ry="2" />',
  mic: '<path d="M12 19v3" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><rect x="9" y="2" width="6" height="13" rx="3" />',
  keyboard: '<path d="M10 8h.01" /><path d="M12 12h.01" /><path d="M14 8h.01" /><path d="M16 12h.01" /><path d="M18 8h.01" /><path d="M6 8h.01" /><path d="M7 16h10" /><path d="M8 12h.01" /><rect width="20" height="16" x="2" y="4" rx="2" />',
  camera: '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" /><circle cx="12" cy="13" r="3" />',
  smartphone: '<rect x="6" y="2" width="12" height="20" rx="2" ry="2" /><path d="M12 18h.01" />',
  server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2" /><rect width="20" height="8" x="2" y="14" rx="2" ry="2" /><line x1="6" x2="6.01" y1="6" y2="6" /><line x1="6" x2="6.01" y1="18" y2="18" />',
  sun: '<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />',
  timer: '<line x1="10" x2="14" y1="2" y2="2" /><line x1="12" x2="15" y1="14" y2="11" /><circle cx="12" cy="14" r="8" />',
  "layout-grid": '<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />',
  languages: '<path d="m5 8 6 6" /><path d="m4 14 6-6 2-3" /><path d="M2 5h12" /><path d="M7 2h1" /><path d="m22 22-5-10-5 10" /><path d="M14 18h6" />',
  watch: '<path d="M12 10v2.2l1.6 1" /><path d="m16.13 7.66-.81-4.05a2 2 0 0 0-2-1.61h-2.68a2 2 0 0 0-2 1.61l-.78 4.05" /><path d="m7.88 16.36.8 4a2 2 0 0 0 2 1.61h2.72a2 2 0 0 0 2-1.61l.81-4.05" /><circle cx="12" cy="12" r="6" />',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />',
  info: '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />',
  bluetooth: '<path d="m7 7 10 10-5 5V2l5 5L7 17" />',
  blocks: '<rect width="7" height="7" x="14" y="3" rx="1" /><path d="M10 21V8a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H3" />',
  "chevron-right": '<path d="m9 18 6-6-6-6" />',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />',
  glasses: '<circle cx="5.5" cy="12" r="4" /><circle cx="18.5" cy="12" r="4" /><path d="M9.5 12q2.5-2 5 0" />',
  ring: '<ellipse cx="12" cy="12" rx="9.5" ry="5.5" /><path d="M5.5 10.5a6.5 2.5 0 0 1 13 0" />',
} as const;

export type PhoneIconName = keyof typeof PHONE_ICON_BODIES;

/** Lucide's (and the glasses icons') viewBox edge. */
const ICON_VIEWBOX = 24;

// The native images, not ImageSources: an Image view nulls its ImageSource's
// native image when it is disposed, and the screens rebuild their rows.
const cache = new Map<string, UIImage | null>();

/**
 * A fresh ImageSource over the cached native image, one per Image view. `crop`
 * cuts the rasteriser's square down to the part to show.
 */
function rasterize(key: string, svg: string, sizePt: number, strokeUnits: number, crop?: (square: GrayImage) => GrayImage): ImageSource | null {
  let image = cache.get(key);
  if (image === undefined) {
    const gray = rasterizeSvg(svg, Math.round(sizePt * Screen.mainScreen.scale), strokeUnits);
    image = gray ? (grayImageToWhiteIconSource(crop ? crop(gray) : gray)?.ios as UIImage | undefined) ?? null : null;
    cache.set(key, image);
  }
  return image ? new ImageSource(image) : null;
}

/**
 * A phone icon, or one of the glasses' own app icons (graphics/icons.ts), at
 * `sizePt` points with a stroke of `strokePt` points on screen.
 */
export function iconSource(name: PhoneIconName | IconName, sizePt: number, strokePt: number): ImageSource | null {
  const svg = name in PHONE_ICON_BODIES
    ? `<svg viewBox="0 0 ${ICON_VIEWBOX} ${ICON_VIEWBOX}" fill="none">${PHONE_ICON_BODIES[name as PhoneIconName]}</svg>`
    : ICON_SVGS[name as IconName];
  return rasterize(`icon:${name}:${sizePt}:${strokePt}`, svg, sizePt, strokePt * ICON_VIEWBOX / sizePt);
}

/**
 * HUD notation A (item 687 design spec, section 2): a ring input told apart
 * only by capsule length and count. Swipe keeps the tap capsule with straight
 * tails and no arrowheads (item 703 directions). 1 unit = 1 HUD pixel; the
 * glyph box is MARK_HEIGHT tall with its centre line at MARK_HEIGHT / 2.
 */
export type MarkKind = "tap" | "double" | "hold" | "swipe";

const MARK_HEIGHT = 16;
const CAPSULE_THICKNESS = 5;
const TAP_LENGTH = 8;
const DOUBLE_GAP = 3;
const HOLD_LENGTH = 3 * TAP_LENGTH;
const SWIPE_WIDTH = 28;
const SWIPE_CAPSULE_X = 10;
const TAIL_STROKE = 2;

const CAPSULES: Record<MarkKind, ReadonlyArray<readonly [x: number, length: number]>> = {
  tap: [[0, TAP_LENGTH]],
  double: [[0, TAP_LENGTH], [TAP_LENGTH + DOUBLE_GAP, TAP_LENGTH]],
  hold: [[0, HOLD_LENGTH]],
  swipe: [[SWIPE_CAPSULE_X, TAP_LENGTH]],
};

/** A mark's width in HUD units. */
export function markWidth(kind: MarkKind): number {
  if (kind === "swipe") return SWIPE_WIDTH;
  const last = CAPSULES[kind][CAPSULES[kind].length - 1]!;
  return last[0] + last[1];
}

/**
 * The mark as an image of exactly its own box (width x MARK_HEIGHT units, the
 * centre line in its middle), returned with that box in points. The rasteriser
 * draws squares, so the square is cropped here rather than by the view, whose
 * aspectFill cropping kept the top of the square and lifted wide marks above
 * the centre line.
 */
export function markSource(kind: MarkKind, unitPt: number): { source: ImageSource | null; widthPt: number; heightPt: number } {
  const width = markWidth(kind);
  const side = Math.max(width, MARK_HEIGHT);
  // Drawn straight into a square from 0,0, the mark at its right edge and its centre line
  // across the middle: SVGKit misplaces a viewBox whose origin is negative.
  const dx = side - width;
  const middle = side / 2;
  const radius = CAPSULE_THICKNESS / 2;
  const body = kind === "swipe"
    // Design spec §2, the horizontal swipe exactly: chevrons, lines and the capsule.
    ? `<path d="M4 ${middle - 3.5} 1 ${middle}l3 3.5" fill="none" stroke="#ffffff" stroke-width="${TAIL_STROKE}" stroke-linecap="round" stroke-linejoin="round" />`
      + `<path d="M1.5 ${middle}h7" fill="none" stroke="#ffffff" stroke-width="${TAIL_STROKE}" stroke-linecap="round" />`
      + `<rect x="10" y="${middle - radius}" width="${TAP_LENGTH}" height="${CAPSULE_THICKNESS}" rx="${radius}" />`
      + `<path d="M19.5 ${middle}h7" fill="none" stroke="#ffffff" stroke-width="${TAIL_STROKE}" stroke-linecap="round" />`
      + `<path d="M24 ${middle - 3.5} 27 ${middle}l-3 3.5" fill="none" stroke="#ffffff" stroke-width="${TAIL_STROKE}" stroke-linecap="round" stroke-linejoin="round" />`
    : CAPSULES[kind].map(([x, length]) =>
      `<rect x="${dx + x}" y="${middle - radius}" width="${length}" height="${CAPSULE_THICKNESS}" rx="${radius}" />`).join("");
  const svg = `<svg viewBox="0 0 ${side} ${side}" fill="#ffffff" stroke="none">${body}</svg>`;
  const crop = (square: GrayImage): GrayImage => {
    const cropWidth = Math.round(square.width * width / side);
    const cropHeight = Math.round(square.height * MARK_HEIGHT / side);
    const left = square.width - cropWidth;
    const top = Math.round((square.height - cropHeight) / 2);
    const out = new GrayImage(cropWidth, cropHeight, 0);
    for (let y = 0; y < cropHeight; y++) {
      const from = (top + y) * square.width + left;
      out.pixels.set(square.pixels.subarray(from, from + cropWidth), y * cropWidth);
    }
    return out;
  };
  return {
    source: rasterize(`mark:${kind}:${unitPt}`, svg, side * unitPt, TAIL_STROKE, crop),
    widthPt: width * unitPt,
    heightPt: MARK_HEIGHT * unitPt,
  };
}
