/**
 * The compact HUD's own faces (ui/fork-hud/hud.ts): Roboto Regular and Bold
 * from the bundled TTFs, at the sizes the HUD design calls for, whatever UI
 * font the Settings app picks. Hangul in them comes from the Korean TTFs
 * (graphics/hangul-ttf.ts): regular in Regular, bold in Bold.
 */
import { knownFolders } from "@nativescript/core";
import type { UiFont } from "../../graphics/image";
import { TtfFont } from "../../graphics/ttf-font";
import { getDefaultSmallFont } from "../../graphics/ui-fonts";

/** Em sizes in px: top bar and small figures, hint words, body rows, lead text and menu rows. */
export const HUD_SIZE_CHROME = 14;
export const HUD_SIZE_HINT = 16;
export const HUD_SIZE_BODY = 18;
export const HUD_SIZE_LEAD = 20;
/** Navigate's distance unit, the Glanceboard clock and Navigate's distance. */
export const HUD_SIZE_UNIT = 28;
export const HUD_SIZE_CLOCK = 72;
export const HUD_SIZE_DISTANCE = 76;

const FACE_FILES = {
  regular: "fonts/ttf/Roboto-Regular.ttf",
  bold: "fonts/ttf/Roboto-Bold.ttf",
} as const;

const paths = new Map<keyof typeof FACE_FILES, string>();

function facePath(weight: keyof typeof FACE_FILES): string {
  let path = paths.get(weight);
  if (!path) paths.set(weight, path = knownFolders.currentApp().getFile(FACE_FILES[weight]).path);
  return path;
}

/** Roboto at `size` px, bold or regular; the UI font if the TTF cannot load. */
export function hudFont(size: number, bold = false): UiFont {
  return TtfFont.load(facePath(bold ? "bold" : "regular"), size) ?? getDefaultSmallFont();
}
