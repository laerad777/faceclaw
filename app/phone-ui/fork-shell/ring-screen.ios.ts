/**
 * Ring controls: which touchpad the phone offers (Ring or Watch, the Phone
 * input style setting) and what each input does, in the HUD's capsule
 * notation. Both pads send the same inputs, so one legend serves both.
 */
import { AccessibilityRole, AccessibilityState, ContentView, GridLayout, Image, ScrollView, StackLayout } from "@nativescript/core";
import { tr, uiLanguage } from "../../i18n/ko";
import { phoneInputStyleSetting, type PhoneInputStyle } from "../../ui/dashboard-settings";
import type { ShellScreen } from "./context";
import { markSource, type MarkKind } from "./icons.ios";
import { MARK_COLUMN_PT, MARK_UNIT_PT } from "./tokens";
import { groupLabel, text } from "./ui.ios";

/** What a mark means, for VoiceOver (the HUD spec's names for the inputs). */
const MARK_WORDS: Record<MarkKind, string> = {
  swipe: "Swipe",
  tap: "Short press",
  double: "Double press",
  hold: "Long press",
};

type Gesture = { mark: MarkKind; action: string; where?: string };

/** Every app: ring scroll, click, double-click and long-press (the system menu). */
const COMMON: readonly Gesture[] = [
  { mark: "swipe", action: "Move" },
  { mark: "tap", action: "Open" },
  { mark: "double", action: "Back" },
  { mark: "hold", action: "Menu" },
];

/** Apps that give an input their own meaning (launcher-app.ts, ai-chat-app.ts). */
const PER_APP: readonly Gesture[] = [
  { mark: "double", action: "Quick menu", where: "Launcher" },
  { mark: "hold", action: "Speak", where: "AI Chat" },
];

const STYLES: ReadonlyArray<readonly [PhoneInputStyle, string]> = [["ring", "Ring"], ["watch", "Watch"]];

function gestureRow(gesture: Gesture): GridLayout {
  const grid = new GridLayout();
  // The mark straight in its fixed column, centred on the row: wrapped in a cell of its own it
  // kept its own height at the top of the taller text row and sat above the word.
  grid.columns = `${MARK_COLUMN_PT},*,auto`;
  grid.className = "a-gesture";
  const { source, widthPt, heightPt } = markSource(gesture.mark, MARK_UNIT_PT);
  const mark = new Image();
  mark.imageSource = source;
  mark.width = widthPt;
  mark.height = heightPt;
  mark.stretch = "fill";
  mark.className = "a-gesture-mark";
  grid.addChild(mark);
  const action = text(tr(gesture.action), "a-gesture-action");
  GridLayout.setColumn(action, 1);
  grid.addChild(action);
  if (gesture.where) {
    const where = text(tr(gesture.where), "a-gesture-where");
    GridLayout.setColumn(where, 2);
    grid.addChild(where);
  }
  grid.accessible = true;
  grid.accessibilityLabel = [tr(MARK_WORDS[gesture.mark]), tr(gesture.action), gesture.where ? tr(gesture.where) : ""]
    .filter(Boolean).join(", ");
  return grid;
}

export function createRingScreen(): ShellScreen {
  const view = new ScrollView();
  const content = new StackLayout();
  view.content = content;

  let shown = "";
  function render(): void {
    const style = phoneInputStyleSetting.get();
    const key = JSON.stringify([uiLanguage(), style]);
    if (key === shown) return;
    shown = key;
    content.removeChildren();
    const segment = new StackLayout();
    segment.orientation = "horizontal";
    segment.className = "a-segment";
    for (const [value, label] of STYLES) {
      const item = new StackLayout();
      item.className = value === style ? "a-segment-item a-segment-on" : "a-segment-item";
      item.addChild(text(tr(label), "a-segment-label"));
      const line = new ContentView();
      line.className = "a-segment-line";
      item.addChild(line);
      item.accessible = true;
      item.accessibilityRole = AccessibilityRole.Button;
      item.accessibilityLabel = tr(label);
      if (value === style) item.accessibilityState = AccessibilityState.Selected;
      item.on("tap", () => {
        if (phoneInputStyleSetting.get() !== value) phoneInputStyleSetting.set(value);
        render();
      });
      segment.addChild(item);
    }
    content.addChild(segment);
    const common = new StackLayout();
    common.className = "a-legend";
    for (const gesture of COMMON) common.addChild(gestureRow(gesture));
    content.addChild(common);
    const perApp = groupLabel(tr("Differs by app"));
    perApp.className += " a-group-apart";
    content.addChild(perApp);
    for (const gesture of PER_APP) content.addChild(gestureRow(gesture));
  }

  return { view, render };
}
