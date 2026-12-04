/**
 * The R1 quick menu: a double-tap at the launcher's root opens it (compact
 * HUD only; ui/fork-hud/hud.ts). Four rows, each a name with its current
 * value on the right: display language, listening sensitivity, brightness, and
 * the full glasses Settings app (where the hidden apps are). Scroll picks a
 * row, a tap changes its value (or opens Settings), and a double-tap goes on
 * out to the app switcher, as a double-tap at the launcher's root did before.
 */
import { GrayImage } from "../../graphics/image";
import { getDefaultSmallFont } from "../../graphics/ui-fonts";
import { setUiLanguage, tr, UI_LANGUAGE_NAMES, uiLanguage } from "../../i18n/ko";
import { brightnessSetting } from "../dashboard-settings";
import type { InputEvent } from "../gestures";
import type { Layer, LayerContext } from "../layers";
import { formatListenSensitivity, nextListenSensitivity, setListenSensitivity } from "../listen-sensitivity";
import { shell } from "../shell/shell";
import { drawHudChrome, drawHudLine, drawHudRight, HUD_L1, HUD_L2, HUD_L3 } from "./hud";
import { hudStatusLine } from "./hud-status";

/** Vertical gap between rows, and the selected row's left bar. */
const ROW_GAP = 10;
const FOCUS_BAR_WIDTH = 3;
/** Text inset from the bar. */
const ROW_TEXT_X = 10;

type QuickMenuRow = {
  label: string;
  value: () => string;
  activate: (ctx: LayerContext) => void;
};

function quickMenuRows(): QuickMenuRow[] {
  return [
    {
      label: "Switch language",
      value: () => UI_LANGUAGE_NAMES[uiLanguage()],
      activate: () => setUiLanguage(uiLanguage() === "ko" ? "en" : "ko"),
    },
    {
      label: "Listening sensitivity",
      value: () => formatListenSensitivity(),
      activate: () => setListenSensitivity(nextListenSensitivity()),
    },
    {
      label: "Screen brightness",
      value: () => tr(brightnessSetting.displayValue()),
      activate: () => { brightnessSetting.set(brightnessSetting.next()); },
    },
    {
      label: "Open all settings",
      value: () => "",
      activate: (ctx) => {
        ctx.stack.pop();
        shell.openSettings();
      },
    },
  ];
}

export class QuickMenuLayer implements Layer {
  readonly acceptsDirectional = true;
  private readonly rows = quickMenuRows();
  private selected = 0;

  paint(ctx: LayerContext): GrayImage {
    const { width, height } = ctx.stack.getBaseSize();
    const image = new GrayImage(width, height, 0);
    const font = getDefaultSmallFont();
    const frame = drawHudChrome(image, font, {
      title: "R1 quick menu",
      status: hudStatusLine(),
      hints: ["swipe to choose", "tap to change", "hold to talk"],
    });
    const rowHeight = font.lineHeight + ROW_GAP;
    this.rows.forEach((row, index) => {
      const y = frame.top + ROW_GAP + index * rowHeight;
      const focused = index === this.selected;
      if (focused) image.fillRect(frame.left, y - 2, FOCUS_BAR_WIDTH, font.lineHeight + 4, HUD_L3);
      const value = row.value();
      if (value) drawHudRight(image, font, frame.right, y, value, focused ? HUD_L3 : HUD_L1);
      drawHudLine(image, font, frame.left + ROW_TEXT_X, y, tr(row.label), focused ? HUD_L3 : HUD_L2, focused ? "focus" : "item");
    });
    return image;
  }

  handleInput(event: InputEvent, ctx: LayerContext): void {
    switch (event.type) {
      case "scroll-up": case "swipe-up":
        this.selected = (this.selected + this.rows.length - 1) % this.rows.length;
        return;
      case "scroll-down": case "swipe-down":
        this.selected = (this.selected + 1) % this.rows.length;
        return;
      case "click":
        this.rows[this.selected]!.activate(ctx);
        return;
      case "double-click":
        ctx.stack.pop();
        shell.yieldFocusToSidebar();
        return;
      default:
        return;
    }
  }
}

