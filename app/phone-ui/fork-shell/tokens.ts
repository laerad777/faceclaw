/**
 * Sizes of the iPhone design A shell (this fork's "안경과 한 벌" phone screens)
 * that code sets: icon and ring-mark images. Colours, type sizes and spacing
 * are in fork-shell.css; both follow the same design A spec, so change them
 * together.
 */

/** Icon edge in points, by where it sits. */
export const ICON_PT = {
  /** Home app rows and the assistant's two backend rows (large rows). */
  largeRow: 24,
  /** Settings rows. */
  row: 22,
  /** Home's Speak / Type text / Take screenshot actions. */
  action: 26,
  /** Top line: glasses battery. */
  glasses: 20,
  /** Top line: ring battery. */
  ring: 18,
} as const;

/** On-screen stroke of every Lucide icon, in points. */
export const ICON_STROKE_PT = 1.75;
/** The top line's thinner glasses and ring drawings. */
export const TOP_ICON_STROKE_PT = 1.6;

/** Ring marks (HUD notation A): points per HUD pixel. */
export const MARK_UNIT_PT = 1.6;
