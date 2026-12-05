/**
 * The compact HUD's icons (ui/fork-hud/hud.ts): Lucide outlines
 * (lucide-static 1.87.0, ISC; elements kept verbatim, comments dropped, a
 * polyline written as the same path so every rasterizer here draws it) and
 * two glyphs drawn for the HUD in the same grammar (glasses and the R1 ring),
 * rendered once per size and brightness. Lines stay HUD_ICON_STROKE_PX wide
 * on the screen whatever the icon's size (the stroke is given in viewBox
 * units, so it is scaled against the 24-unit grid), as the design asks.
 *
 * Kept here rather than in graphics/icons.ts (ICON_SVGS), which upstream
 * edits often; app icons the HUD has no own outline for fall back to
 * ICON_SVGS.
 */
import { GrayImage } from "../../graphics/image";
import { ICON_SVGS, type IconName } from "../../graphics/icons";
import { rasterizeSvg } from "../../native/svg-rasterizer";

/** Line width on the screen, in px; the Navigate turn arrow is drawn heavier (HUD_ARROW_STROKE_PX). */
export const HUD_ICON_STROKE_PX = 2;
export const HUD_ARROW_STROKE_PX = 6;
/** Lucide's grid. */
const VIEWBOX_UNITS = 24;

export const HUD_ICON_SVGS = {
  "arrow-up":
    '<svg viewBox="0 0 24 24" fill="none"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>',
  "arrow-up-left":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M7 17V7h10"/><path d="M17 17 7 7"/></svg>',
  "arrow-up-right":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>',
  bell:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/></svg>',
  "cloud-sun":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6"/></svg>',
  "corner-up-left":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M20 20v-7a4 4 0 0 0-4-4H4"/><path d="M9 14 4 9l5-5"/></svg>',
  "corner-up-right":
    '<svg viewBox="0 0 24 24" fill="none"><path d="m15 14 5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>',
  flag:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg>',
  folder:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>',
  hash:
    '<svg viewBox="0 0 24 24" fill="none"><line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/></svg>',
  "layout-dashboard":
    '<svg viewBox="0 0 24 24" fill="none"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>',
  "layout-grid":
    '<svg viewBox="0 0 24 24" fill="none"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
  mail:
    '<svg viewBox="0 0 24 24" fill="none"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg>',
  "map-pin":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
  "message-square":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></svg>',
  mic:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg>',
  music:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19"/><circle cx="18" cy="16" r="3"/><circle cx="6" cy="19" r="3"/></svg>',
  navigation:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/></svg>',
  package:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 9 5.15"/></svg>',
  "rotate-cw":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>',
  settings:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>',
  sparkles:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>',
  "square-terminal":
    '<svg viewBox="0 0 24 24" fill="none"><path d="m7 11 2-2-2-2"/><path d="M11 13h4"/><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/></svg>',
  sun:
    '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  truck:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
  "undo-2":
    '<svg viewBox="0 0 24 24" fill="none"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/></svg>',
  x:
    '<svg viewBox="0 0 24 24" fill="none"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  // Drawn for the HUD (no Lucide equivalent): glasses, two lenses on the square's middle line.
  glasses:
    '<svg viewBox="0 0 24 24" fill="none"><circle cx="5.5" cy="12" r="4"/><circle cx="18.5" cy="12" r="4"/><path d="M9.5 12q2.5-2 5 0"/></svg>',
  // The R1 ring seen at an angle (design spec §4).
  ring:
    '<svg viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="12" rx="9.5" ry="5.5"/><path d="M5.5 10.5a6.5 2.5 0 0 1 13 0"/></svg>',
} as const;

export type HudIconName = keyof typeof HUD_ICON_SVGS;

/**
 * A row icon's ink, lines included, across its longer side: the ring menu's
 * rows and AI Chat's mic. The antialiased edge adds about a pixel, so they
 * keep inside an 18px square.
 */
export const HUD_ROW_ICON_INK_PX = 17;
/** How far an outline's longer side spans its 24-unit grid: most Lucide outlines here span 20, these less. */
const DEFAULT_SPAN_UNITS = 20;
const SPAN_UNITS: Partial<Record<HudIconName, number>> = { calendar: 19, hash: 18, "layout-grid": 18, x: 12 };

/** The size to render `name` at so its ink is `inkPx` across, whatever its outline spans. */
export function hudIconSizeForInk(name: HudIconName, inkPx: number, strokePx = HUD_ICON_STROKE_PX): number {
  return Math.round(((inkPx - strokePx) * VIEWBOX_UNITS) / (SPAN_UNITS[name] ?? DEFAULT_SPAN_UNITS));
}

const rendered = new Map<string, GrayImage | null>();

function tinted(coverage: GrayImage, value: number): GrayImage {
  const image = new GrayImage(coverage.width, coverage.height, 0);
  const source = coverage.pixels;
  for (let i = 0; i < source.length; i++) image.pixels[i] = Math.round((source[i]! * value) / 255);
  return image;
}

/**
 * `svg` at `size` px square in brightness `value` (0..255), its lines
 * `strokePx` wide on the screen; null when the platform cannot render it.
 * Cached under `key`.
 */
function renderTinted(key: string, svg: string, size: number, value: number, strokePx: number): GrayImage | null {
  const cacheKey = `${key}:${size}:${value}:${strokePx}`;
  const cached = rendered.get(cacheKey);
  if (cached !== undefined) return cached;
  let image: GrayImage | null = null;
  try {
    const coverage = rasterizeSvg(svg, size, (strokePx * VIEWBOX_UNITS) / size);
    image = coverage && tinted(coverage, value);
  } catch (error) {
    console.warn(`hud icon ${key} failed: ${error}`);
  }
  rendered.set(cacheKey, image);
  return image;
}

/** A HUD icon, or an ICON_SVGS one, at `size` px in brightness `value`. */
export function hudIcon(name: HudIconName | IconName, size: number, value: number, strokePx = HUD_ICON_STROKE_PX): GrayImage | null {
  const svg = name in HUD_ICON_SVGS ? HUD_ICON_SVGS[name as HudIconName] : ICON_SVGS[name as IconName];
  return renderTinted(name, svg, size, value, strokePx);
}

/** Draw a HUD icon with its top-left at (x, y); returns whether it drew. */
export function drawHudIcon(image: GrayImage, name: HudIconName | IconName, x: number, y: number, size: number, value: number,
  strokePx = HUD_ICON_STROKE_PX): boolean {
  const icon = hudIcon(name, size, value, strokePx);
  if (icon) image.drawImage(icon, Math.round(x), Math.round(y));
  return icon !== null;
}

/** Another bitmap (an installed app's artwork) in brightness `value`, cached by the source image. */
const tintedArtwork = new WeakMap<GrayImage, Map<number, GrayImage>>();
export function tintedImage(source: GrayImage, value: number): GrayImage {
  let byValue = tintedArtwork.get(source);
  if (!byValue) tintedArtwork.set(source, byValue = new Map());
  let image = byValue.get(value);
  if (!image) byValue.set(value, image = tinted(source.withDrawsBaked(), value));
  return image;
}
