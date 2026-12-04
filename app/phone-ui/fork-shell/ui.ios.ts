/**
 * Building blocks of the design A screens: rows with the 2 pt selection bar,
 * group labels, switches and icons. Looks come from fork-shell.css classes.
 */
import { AccessibilityRole, AccessibilityState, ContentView, GridLayout, Image, Label, StackLayout, Switch, type View } from "@nativescript/core";
import { iconSource, type PhoneIconName } from "./icons.ios";
import { ICON_COLUMN_PT, ICON_STROKE_PT, SWITCH_SCALE } from "./tokens";
import type { IconName } from "../../graphics/icons";

export function text(value: string, className: string): Label {
  const label = new Label();
  label.text = value;
  label.className = className;
  label.textWrap = true;
  return label;
}

export function icon(name: PhoneIconName | IconName, sizePt: number, className: string, strokePt = ICON_STROKE_PT): Image {
  const image = new Image();
  image.imageSource = iconSource(name, sizePt, strokePt);
  image.width = sizePt;
  image.height = sizePt;
  image.stretch = "aspectFit";
  image.className = className;
  return image;
}

/** A row's selection: none, chosen (white bar) or on the glasses now (green bar). */
export type RowMark = "none" | "selected" | "now";

export type RowOptions = {
  label: string;
  icon?: PhoneIconName | IconName;
  iconSize?: number;
  /** Text at the right edge. */
  value?: string;
  /** The value needs attention (e.g. the glasses' firmware): HI instead of MID. */
  valueEmphasis?: boolean;
  /** A control at the right edge instead of a value. */
  trailing?: View;
  mark?: RowMark;
  /** Large row: taller and in the larger type (home apps, assistant backends). */
  large?: boolean;
  onTap?: () => void;
  /** VoiceOver: what to add after the label and value (e.g. "on the glasses now"). */
  accessibilityExtra?: string;
};

/**
 * One list row: [inset with the selection bar] [icon] label ... value. Its
 * minimum height is the touch target; it grows with Dynamic Type.
 */
export function row(options: RowOptions): GridLayout {
  const mark = options.mark ?? "none";
  const grid = new GridLayout();
  // A value (an address can be long) takes the rest of the row and wraps; a control keeps its size.
  grid.columns = options.value ? "auto,auto,auto,*" : "auto,auto,*,auto";
  grid.className = ["a-row", options.large ? "a-row-large" : "", options.trailing ? "a-row-control" : "",
    mark === "none" ? "" : "a-sel", mark === "now" ? "a-now" : ""].filter(Boolean).join(" ");
  const bar = new ContentView();
  bar.className = "a-bar";
  grid.addChild(bar);
  if (options.icon && options.iconSize) {
    const image = icon(options.icon, options.iconSize, "a-row-icon");
    // A fixed column (aspectFit centres a smaller icon in it), so labels line up across screens.
    image.width = ICON_COLUMN_PT;
    GridLayout.setColumn(image, 1);
    grid.addChild(image);
  }
  const label = text(options.label, "a-row-label");
  GridLayout.setColumn(label, 2);
  grid.addChild(label);
  if (options.trailing) {
    GridLayout.setColumn(options.trailing, 3);
    grid.addChild(options.trailing);
  } else if (options.value) {
    const value = text(options.value, options.valueEmphasis ? "a-row-value a-row-value-em" : "a-row-value");
    GridLayout.setColumn(value, 3);
    grid.addChild(value);
  }
  if (options.onTap) {
    grid.on("tap", options.onTap);
    grid.accessible = true;
    grid.accessibilityRole = AccessibilityRole.Button;
    grid.accessibilityLabel = [options.label, options.value, options.accessibilityExtra].filter(Boolean).join(", ");
    if (mark !== "none") grid.accessibilityState = AccessibilityState.Selected;
  }
  return grid;
}

/** A row ending in an on/off switch bound to `get` / `set`. */
export function switchRow(label: string, on: boolean, set: (on: boolean) => void): GridLayout {
  const toggle = new Switch();
  toggle.checked = on;
  toggle.className = on ? "a-switch a-switch-on" : "a-switch";
  toggle.accessibilityLabel = label;
  // Drawn smaller, shrunk toward its right edge so it still ends at the list's.
  toggle.scaleX = SWITCH_SCALE;
  toggle.scaleY = SWITCH_SCALE;
  toggle.originX = 1;
  toggle.on("checkedChange", () => {
    toggle.className = toggle.checked ? "a-switch a-switch-on" : "a-switch";
    // Setting `checked` above fires this too; only a real flip writes.
    if (toggle.checked !== on) set(toggle.checked);
  });
  const grid = row({ label, trailing: toggle });
  // The small switch is no 44 pt target, the row is. A tap on the switch itself is
  // the switch's own (UIKit keeps it from the row); VoiceOver reads the switch.
  grid.on("tap", () => { toggle.checked = !toggle.checked; });
  return grid;
}

/** The small dim label over a group of rows. */
export function groupLabel(value: string, first = false): Label {
  const label = text(value, first ? "a-group a-group-first" : "a-group");
  label.accessibilityRole = AccessibilityRole.Header;
  return label;
}

/** A vertical list with the screen's side margins. */
export function list(className = "a-list"): StackLayout {
  const stack = new StackLayout();
  stack.className = className;
  return stack;
}
