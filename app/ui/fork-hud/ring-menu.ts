/**
 * The ring menu (compact HUD; ui/fork-hud/hud.ts): what a long press opens
 * over any window in place of the shell's system menu (shell.ts
 * openEscapeMenu), with the same entries in the HUD's design: voice input,
 * screen brightness (its value on the right, a tap steps it), the app
 * switcher, close window and Settings (the system menu's Debug is in
 * Settings > Developer, dashboard/fork-debug-menu.ts). Close window is
 * drawn dim and skipped while the window cannot be closed (the launcher).
 * Scroll picks a row, a tap runs it, a double tap closes the menu back to
 * the window (Switch apps is the way to the app switcher).
 *
 * It covers the window as a full HUD screen on opaque black in two shell
 * surfaces, since one may hold at most 64 KiB (graphics/shell-scene.ts) and
 * a whole window is more: a backdrop with the window's upper band (the top
 * bar and the first rows), which also darkens the shell's own bars beside the
 * window, and the lower band with the other rows and the hints. openRingMenu
 * stacks both; leaving the menu takes both off.
 *
 * The shell supplies the actions, so this module never imports it.
 */
import { GrayImage } from "../../graphics/image";
import { tr } from "../../i18n/ko";
import { brightnessSetting } from "../dashboard-settings";
import type { InputEvent } from "../gestures";
import type { Layer, LayerContext, LayerStack, PaintBelow } from "../layers";
import { HUD_SIZE_BODY, HUD_SIZE_LEAD } from "./hud-fonts";
import { drawHudIcon, HUD_ROW_ICON_INK_PX, hudIconSizeForInk, type HudIconName } from "./hud-icons";
import { drawHudHints, drawHudSelectionBar, drawHudTopBar, HUD_HI, HUD_LO, HUD_MID, hudClock, hudHintsTop, hudRight, hudText, hudTextRight } from "./hud";

/**
 * First row's baseline and the row pitch; rows shown at once (the rest scroll
 * in). In a window shorter than the design's 288 rows (the 260 a bottom status
 * bar leaves) the pitch closes up so the five rows still clear the hints by
 * HINT_CLEARANCE.
 */
const FIRST_BASELINE = 74;
const ROW_PITCH = 40;
const VISIBLE_ROWS = 5;
const HINT_CLEARANCE = 12;
/** Menu rows in the lower surface's band (the rest, and the hints, are in the upper's). */
const SPLIT_AFTER_ROWS = 3;
/** Icons are centred on ICON_CENTER_X, ICON_CENTER_RISE above the baseline, each sized to the same ink; the name's x. */
const ICON_CENTER_X = 39;
const ICON_CENTER_RISE = 7;
const NAME_X = 62;
/** The selection bar, from the baseline. */
const BAR_RISE = 19;
const BAR_DROP = 6;

/** How far the backdrop darkens what shows beside the window (the shell's bars), as a context menu does. */
const UNDERLAY_DIM = 1 / 256;

/** A box on the shell's surface, in its pixels. */
export type RingMenuRect = { x: number; y: number; width: number; height: number };

/** What the shell lets the menu do. A null action leaves its row out (Close window: dimmed). */
export type RingMenuActions = {
  voiceInput: (() => void) | null;
  closeWindow: (() => void) | null;
  openSettings: (() => void) | null;
  /** The shell's battery levels, for the top bar. */
  batteries: () => { headset: number | null; ring: number | null };
  /** The window the menu covers, on the shell's surface. */
  windowRect: () => RingMenuRect;
  /** The menu left the stack without an entry keeping the window's focus: the app switcher takes it. */
  onClosed: () => void;
};

/** The opaque black of a shell surface (0 is its transparent key). */
const OPAQUE_BLACK = 1;

/**
 * One band of the window's picture, rows [top, bottom), on a surface-sized
 * image at the window's place: opaque black where the picture is dark, so
 * nothing of the window shows through. The picture is baked to pixels: shell
 * surfaces travel as pixels anyway (graphics/shell-scene.ts).
 */
function windowBand(ctx: LayerContext, rect: RingMenuRect, picture: GrayImage, top: number, bottom: number): GrayImage {
  const { width, height } = ctx.stack.getBaseSize();
  const image = new GrayImage(width, height, 0);
  const band = new GrayImage(rect.width, bottom - top, OPAQUE_BLACK);
  const pixels = picture.withDrawsBaked().pixels;
  for (let i = 0; i < band.pixels.length; i++) band.pixels[i] = Math.max(OPAQUE_BLACK, pixels[top * rect.width + i]!);
  image.bitBlt(band, rect.x, rect.y + top);
  return image;
}

/** The lower of the menu's two surfaces: the window's top band (the top bar and first rows); it also darkens the shell's bars. */
export class RingMenuBackdropLayer implements Layer {
  readonly dimUnderneath = UNDERLAY_DIM;
  /** The menu's picture and where its two bands meet, set by the menu above as it paints (before this layer). */
  picture: { image: GrayImage; rect: RingMenuRect; split: number } | null = null;

  paint(ctx: LayerContext, paintBelow: PaintBelow): GrayImage {
    paintBelow();
    const { width, height } = ctx.stack.getBaseSize();
    if (!this.picture) return new GrayImage(width, height, 0);
    const { image, rect, split } = this.picture;
    return windowBand(ctx, rect, image, 0, split);
  }

  /** Only ever on top if the menu above it went alone: it goes too. */
  handleInput(_event: InputEvent, ctx: LayerContext): void {
    ctx.stack.pop();
  }
}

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

/** Stack the ring menu (its backdrop, then its rows) on the shell's stack; returns the rows' layer. */
export function openRingMenu(stack: LayerStack, actions: RingMenuActions): RingMenuLayer {
  const backdrop = new RingMenuBackdropLayer();
  const menu = new RingMenuLayer(actions, backdrop);
  stack.push(backdrop);
  stack.push(menu);
  return menu;
}

export class RingMenuLayer implements Layer {
  readonly acceptsDirectional = true;
  private readonly rows: RingMenuRow[];
  private selected: number;
  private keepWindowFocus = false;

  constructor(private readonly actions: RingMenuActions, private readonly backdrop: RingMenuBackdropLayer) {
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
    ];
    this.rows = rows.filter((row): row is RingMenuRow => row !== null);
    // Opens on the app switcher, so a reflexive tap never closes the window.
    this.selected = this.rows.findIndex((row) => row.label === "Switch apps");
  }

  /** The whole menu in the window's coordinates, and the row between its third and fourth menu rows. */
  private paintWindow(rect: RingMenuRect): { image: GrayImage; split: number } {
    const image = new GrayImage(rect.width, rect.height, 0);
    const levels = this.actions.batteries();
    drawHudTopBar(image, "Menu", { glasses: levels.headset, ring: levels.ring, clock: hudClock(new Date()) });
    drawHudHints(image, [["scroll-v", "Move"], ["tap", "Select"], ["double", "Close"]]);
    const lastBaseline = hudHintsTop(image.height) - HINT_CLEARANCE - BAR_DROP;
    const pitch = Math.min(ROW_PITCH, Math.floor((lastBaseline - FIRST_BASELINE) / (VISIBLE_ROWS - 1)));
    const first = Math.max(0, Math.min(this.selected - VISIBLE_ROWS + 1, this.rows.length - VISIBLE_ROWS));
    this.rows.slice(first, first + VISIBLE_ROWS).forEach((row, offset) => {
      const baseline = FIRST_BASELINE + offset * pitch;
      const focused = first + offset === this.selected;
      const value = row.disabled ? HUD_LO : focused ? HUD_HI : HUD_MID;
      if (focused) drawHudSelectionBar(image, baseline - BAR_RISE, baseline + BAR_DROP);
      const iconSize = hudIconSizeForInk(row.icon, HUD_ROW_ICON_INK_PX);
      drawHudIcon(image, row.icon, ICON_CENTER_X - iconSize / 2, baseline - ICON_CENTER_RISE - iconSize / 2, iconSize, value);
      hudText(image, NAME_X, baseline, tr(row.label), HUD_SIZE_LEAD, value, focused);
      const shown = row.value?.();
      if (shown) hudTextRight(image, hudRight(image), baseline, shown, focused ? HUD_SIZE_LEAD : HUD_SIZE_BODY, value);
    });
    // Each surface holds at most 64 KiB, about half the window: split in the gap under the third row.
    const thirdBaseline = FIRST_BASELINE + (SPLIT_AFTER_ROWS - 1) * pitch;
    return { image, split: Math.round((thirdBaseline + BAR_DROP + thirdBaseline + pitch - BAR_RISE) / 2) };
  }

  paint(ctx: LayerContext, paintBelow: PaintBelow): GrayImage {
    paintBelow();
    const rect = this.actions.windowRect();
    const { image, split } = this.paintWindow(rect);
    this.backdrop.picture = { image, rect, split };
    return windowBand(ctx, rect, image, split, rect.height);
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
          ctx.stack.popThrough(this.backdrop);
        }
        row.run();
        return;
      }
      case "double-click": case "swipe-left":
        this.keepWindowFocus = true;
        ctx.stack.popThrough(this.backdrop);
        return;
      default:
        return;
    }
  }

  onRemoved(): void {
    if (!this.keepWindowFocus) this.actions.onClosed();
  }
}
