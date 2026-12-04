/**
 * The ring menu (compact HUD; ui/fork-hud/hud.ts): what a long press opens
 * over any window in place of the shell's system menu (shell.ts
 * openEscapeMenu), with the same entries in the HUD's design: voice input,
 * screen brightness (its value on the right, a tap steps it), the app
 * switcher, close window, Settings, and Debug past the fold. Close window is
 * drawn dim and skipped while the window cannot be closed (the launcher).
 * Scroll picks a row, a tap runs it, a double tap closes the menu.
 *
 * The shell supplies the actions, so this module never imports it.
 */
import { GrayImage } from "../../graphics/image";
import { tr } from "../../i18n/ko";
import { brightnessSetting } from "../dashboard-settings";
import type { InputEvent } from "../gestures";
import type { Layer, LayerContext } from "../layers";
import { HUD_SIZE_BODY, HUD_SIZE_LEAD } from "./hud-fonts";
import { drawHudIcon, type HudIconName } from "./hud-icons";
import { drawHudChrome, drawHudSelectionBar, HUD_HI, HUD_LO, HUD_MID, hudClock, hudRight, hudText, hudTextRight } from "./hud";

/** First row's baseline and the row pitch; rows shown at once (the rest scroll in). */
const FIRST_BASELINE = 70;
const ROW_PITCH = 40;
const VISIBLE_ROWS = 5;
/** Icon size, its x and its top above the baseline; the name's x. */
const ICON_SIZE = 22;
const ICON_X = 28;
const ICON_RISE = 18;
const NAME_X = 62;
/** The selection bar, from the baseline. */
const BAR_RISE = 19;
const BAR_DROP = 6;

/** What the shell lets the menu do. A null action leaves its row out (Close window: dimmed). */
export type RingMenuActions = {
  voiceInput: (() => void) | null;
  closeWindow: (() => void) | null;
  openSettings: (() => void) | null;
  openDebug: () => void;
  /** The shell's battery levels, for the top bar. */
  batteries: () => { headset: number | null; ring: number | null };
  /** The menu left the stack without an entry keeping the window's focus: the app switcher takes it. */
  onClosed: () => void;
};

type RingMenuRow = {
  label: string;
  icon: HudIconName;
  value?: () => string;
  /** Dimmed and skipped. */
  disabled?: boolean;
  /** Runs the entry; the menu has already been popped unless `stays`. */
  run: () => void;
  stays?: boolean;
  /** Focus stays on the window through the pop (Voice input aims its transcript there). */
  keepsWindowFocus?: boolean;
};

/** "자동" for Auto, "60%" for a fixed level. */
function brightnessValue(): string {
  const value = brightnessSetting.get();
  return value === "auto" ? tr(brightnessSetting.displayValue()) : `${value}%`;
}

export class RingMenuLayer implements Layer {
  readonly acceptsDirectional = true;
  private readonly rows: RingMenuRow[];
  private selected: number;
  private keepWindowFocus = false;

  constructor(private readonly actions: RingMenuActions) {
    const { voiceInput, closeWindow, openSettings } = actions;
    const rows: (RingMenuRow | null)[] = [
      voiceInput && { label: "Voice input", icon: "mic", run: voiceInput, keepsWindowFocus: true },
      {
        label: "Screen brightness", icon: "sun", value: brightnessValue, stays: true,
        run: () => { brightnessSetting.set(brightnessSetting.next()); },
      },
      // Closing the menu is what hands focus to the app switcher.
      { label: "Switch apps", icon: "layout-grid", run: () => {} },
      { label: "Close window", icon: "x", disabled: !closeWindow, run: () => closeWindow?.() },
      openSettings && { label: "Settings", icon: "settings", run: openSettings },
      { label: "Debug", icon: "bug", run: actions.openDebug },
    ];
    this.rows = rows.filter((row): row is RingMenuRow => row !== null);
    // Opens on the app switcher, so a reflexive tap never closes the window.
    this.selected = this.rows.findIndex((row) => row.label === "Switch apps");
  }

  paint(ctx: LayerContext): GrayImage {
    const { width, height } = ctx.stack.getBaseSize();
    const image = new GrayImage(width, height, 0);
    const levels = this.actions.batteries();
    drawHudChrome(image, {
      title: "Menu",
      status: { glasses: levels.headset, ring: levels.ring, clock: hudClock(new Date()) },
      hints: [["scroll-v", "Move"], ["tap", "Select"], ["double", "Close"]],
    });
    const first = Math.max(0, Math.min(this.selected - VISIBLE_ROWS + 1, this.rows.length - VISIBLE_ROWS));
    this.rows.slice(first, first + VISIBLE_ROWS).forEach((row, offset) => {
      const baseline = FIRST_BASELINE + offset * ROW_PITCH;
      const focused = first + offset === this.selected;
      const value = row.disabled ? HUD_LO : focused ? HUD_HI : HUD_MID;
      if (focused) drawHudSelectionBar(image, baseline - BAR_RISE, baseline + BAR_DROP);
      drawHudIcon(image, row.icon, ICON_X, baseline - ICON_RISE, ICON_SIZE, value);
      hudText(image, NAME_X, baseline, tr(row.label), HUD_SIZE_LEAD, value, focused);
      const shown = row.value?.();
      if (shown) hudTextRight(image, hudRight(image), baseline, shown, focused ? HUD_SIZE_LEAD : HUD_SIZE_BODY, value);
    });
    return image;
  }

  /** The next enabled row up or down, wrapping. */
  private step(delta: 1 | -1): void {
    const count = this.rows.length;
    let next = this.selected;
    do next = (next + delta + count) % count; while (this.rows[next]!.disabled && next !== this.selected);
    this.selected = next;
  }

  handleInput(event: InputEvent, ctx: LayerContext): void {
    switch (event.type) {
      case "scroll-up": case "swipe-up":
        this.step(-1);
        return;
      case "scroll-down": case "swipe-down":
        this.step(1);
        return;
      case "click": case "swipe-right": {
        const row = this.rows[this.selected]!;
        if (row.disabled) return;
        if (!row.stays) {
          this.keepWindowFocus = !!row.keepsWindowFocus;
          ctx.stack.pop();
        }
        row.run();
        return;
      }
      case "double-click": case "swipe-left":
        ctx.stack.pop();
        return;
      default:
        return;
    }
  }

  onRemoved(): void {
    if (!this.keepWindowFocus) this.actions.onClosed();
  }
}
