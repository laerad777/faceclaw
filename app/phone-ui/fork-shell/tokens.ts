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

/** Row icons sit in a column this wide whatever their size, so every label starts at 66 pt. */
export const ICON_COLUMN_PT = 24;

/**
 * Ring marks (HUD notation A): points per HUD pixel. The widest mark (swipe,
 * 28 px) fits MARK_COLUMN_PT, so the words start at 66 pt like row labels.
 */
export const MARK_UNIT_PT = 1.25;

/** The ring legend's mark column; marks are right-aligned in it. */
export const MARK_COLUMN_PT = 36;

/** How far a tab label may shrink to stay on one line in its quarter of the bar. */
export const TAB_LABEL_MIN_SCALE = 0.6;

/** On/off switches drawn smaller than UIKit's, about 38 x 17 pt (item 712). */
export const SWITCH_SCALE = 0.6;
