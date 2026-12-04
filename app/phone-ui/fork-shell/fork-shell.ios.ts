/**
 * This fork's iPhone main screen, design A "안경과 한 벌" (item 703): black,
 * no cards, rules and space, the HUD's three brightness levels. A top line
 * (screen name, glasses and ring battery), one of four screens and text tabs
 * (Home, Ring, Assistant, Settings). The original page content (mirror,
 * touchpad, keyboard panel) stays as the glasses view, opened from Home.
 *
 * main-page.ios.ts builds its page as upstream does and hands the parts here;
 * this file only rearranges and drives them. Styles: fork-shell.css.
 */
import { AccessibilityRole, AccessibilityState, ContentView, GridLayout, StackLayout, type Page, type PropertyChangeData, type View } from "@nativescript/core";
import { assistantBridge } from "../../assistant/bridge-client";
import { getGlassesPresence, onGlassesPresenceChanged } from "../../g2/glasses-presence";
import { tr } from "../../i18n/ko";
import { watchAppInstall } from "../../native/watch-app-install";
import { onAnySettingChanged } from "../../ui/dashboard-settings";
import { shell } from "../../ui/shell/shell";
import { createAssistantScreen } from "./assistant-screen.ios";
import type { MainPageParts, ShellContext, ShellMode, ShellScreen } from "./context";
import { createHomeScreen } from "./home-screen.ios";
import { createRingScreen } from "./ring-screen.ios";
import { createAppsScreen, createSettingsScreen } from "./settings-screen.ios";
import { ICON_PT, TAB_LABEL_MIN_SCALE, TOP_ICON_STROKE_PT } from "./tokens";
import { icon, text } from "./ui.ios";

type Tab = { mode: ShellMode; label: string };

const TABS: readonly Tab[] = [
  { mode: "home", label: "Home" },
  { mode: "ring", label: "Ring" },
  { mode: "assistant", label: "Assistant" },
  { mode: "settings", label: "Settings" },
];

/** The two pages under a tab, and the tab they close back to. */
const PARENT: Partial<Record<ShellMode, ShellMode>> = { glasses: "home", apps: "settings" };

const TITLES: Record<Exclude<ShellMode, "glasses">, string> = {
  home: "Home",
  // Not "Ring controls": the tab under it and the Ring/Watch choice already say 링 (owner, item 712).
  ring: "Controls",
  // The tab's word, the app's one word for the assistant (어시스턴트, ko.ts glossary).
  assistant: "Assistant",
  settings: "Settings",
  apps: "Apps on the glasses",
};

/** Lay design A over the main page built from `parts`; returns the same page. */
export function installForkShell(parts: MainPageParts): Page {
  const { page, root, header, mirror, status, keyboardModel } = parts;
  page.className = "main-page a-page";
  // Black in light mode too: light status bar text, dark system controls and sheets.
  page.statusBarStyle = "light";
  page.ios.overrideUserInterfaceStyle = UIUserInterfaceStyle.Dark;
  header.visibility = "collapse";

  const frame = new GridLayout();
  frame.rows = "auto,*,auto";
  frame.className = "a-frame";

  // ---- top line: [Close] title ... glasses 88  ring 74 ----
  const top = new GridLayout();
  top.columns = "auto,*,auto";
  top.className = "a-top a-scaled";
  const close = text(tr("Close"), "a-close");
  close.accessible = true;
  close.accessibilityRole = AccessibilityRole.Button;
  close.on("tap", () => show(PARENT[mode] ?? "home"));
  top.addChild(close);
  const title = text("", "a-title");
  title.accessibilityRole = AccessibilityRole.Header;
  GridLayout.setColumn(title, 1);
  top.addChild(title);
  const batteries = new StackLayout();
  batteries.orientation = "horizontal";
  batteries.className = "a-batteries";
  batteries.accessible = true;
  GridLayout.setColumn(batteries, 2);
  top.addChild(batteries);
  frame.addChild(top);

  // ---- screens ----
  const content = new GridLayout();
  GridLayout.setRow(content, 1);
  frame.addChild(content);
  let mode: ShellMode = "home";
  const context: ShellContext = { parts, show: (next) => show(next) };
  const screens: Record<Exclude<ShellMode, "glasses">, ShellScreen> = {
    home: createHomeScreen(context),
    ring: createRingScreen(),
    assistant: createAssistantScreen(),
    settings: createSettingsScreen(context),
    apps: createAppsScreen(),
  };
  for (const screen of Object.values(screens)) screen.view.className = "a-screen a-scaled";
  const views: Record<ShellMode, View> = {
    home: screens.home.view, glasses: root, ring: screens.ring.view,
    assistant: screens.assistant.view, settings: screens.settings.view, apps: screens.apps.view,
  };
  // page.content is the original root until here; take it over.
  page.content = frame;
  for (const view of Object.values(views)) content.addChild(view);

  // ---- tabs: text and an underline, no icons ----
  const tabs = new GridLayout();
  tabs.columns = TABS.map(() => "*").join(",");
  tabs.className = "a-tabs a-scaled";
  GridLayout.setRow(tabs, 2);
  frame.addChild(tabs);
  const tabViews = TABS.map((tab, index) => {
    const cell = new StackLayout();
    cell.className = "a-tab";
    const label = text("", "a-tab-label");
    // One line, like the system tab bar: past its capped Dynamic Type scale (fork-shell.css)
    // a long word (어시스턴트) shrinks to its column instead of breaking a syllable per line.
    label.textWrap = false;
    label.on("loaded", () => {
      label.ios.adjustsFontSizeToFitWidth = true;
      label.ios.minimumScaleFactor = TAB_LABEL_MIN_SCALE;
    });
    cell.addChild(label);
    const line = new ContentView();
    line.className = "a-tab-line";
    cell.addChild(line);
    cell.accessible = true;
    cell.accessibilityRole = AccessibilityRole.Button;
    cell.on("tap", () => show(tab.mode));
    GridLayout.setColumn(cell, index);
    tabs.addChild(cell);
    return { tab, cell, label };
  });

  function renderTop(): void {
    const foreground = shell.getForegroundApp();
    title.text = mode === "glasses" ? tr(foreground?.title ?? "Launcher") : tr(TITLES[mode]);
    close.text = tr("Close");
    close.visibility = PARENT[mode] ? "visible" : "collapse";
    // The HUD rule: a battery whose level is unknown (or glasses not connected) is left out, icon and all.
    const connected = getGlassesPresence().connected;
    const levels = shell.getBatteryLevels();
    const shown = ([["glasses", levels.headset, ICON_PT.glasses, "Glasses battery"], ["ring", levels.ring, ICON_PT.ring, "Ring battery"]] as const)
      .filter(([, level]) => connected && level !== null);
    batteries.removeChildren();
    shown.forEach(([iconName, level, size], index) => {
      batteries.addChild(icon(iconName, size, "a-battery-icon", TOP_ICON_STROKE_PT));
      batteries.addChild(text(`${level}%`, index === shown.length - 1 ? "a-battery-level a-battery-last" : "a-battery-level"));
    });
    batteries.accessibilityLabel = shown.map(([, level, , label]) => `${tr(label)} ${level}%`).join(", ");
  }

  function renderTabs(): void {
    const active = PARENT[mode] ?? mode;
    for (const { tab, cell, label } of tabViews) {
      const on = tab.mode === active;
      cell.className = on ? "a-tab a-tab-on" : "a-tab";
      label.text = tr(tab.label);
      cell.accessibilityLabel = label.text;
      cell.accessibilityState = on ? AccessibilityState.Selected : undefined;
    }
  }

  function show(next: ShellMode): void {
    mode = next;
    for (const [viewMode, view] of Object.entries(views)) view.visibility = viewMode === mode ? "visible" : "collapse";
    if (mode !== "glasses") screens[mode].render();
    renderTop();
    renderTabs();
  }

  function renderAll(): void {
    for (const screen of Object.values(screens)) screen.render();
    renderTop();
    renderTabs();
  }

  // Every frame: the app on the glasses may have changed (Home's green bar, the glasses view's title),
  // or the first frame made a screenshot possible. Re-render only then, not at the frame rate.
  let frameState = "";
  mirror.on("imageSourceChange", () => {
    const state = `${shell.getForegroundApp()?.appId ?? ""}:${Boolean(mirror.imageSource)}`;
    if (state === frameState) return;
    frameState = state;
    screens.home.render();
    renderTop();
  });
  // The page rewrites its connection status on every change of phase or firmware warning.
  status.on("textChange", () => screens.settings.render());
  // A keyboard session shows its panel on the glasses view; the keyboard covers the tabs meanwhile.
  keyboardModel.on("propertyChange", (args: PropertyChangeData) => {
    if (args.propertyName !== "keyboardInputVisibility") return;
    const typing = args.value === "visible";
    tabs.visibility = typing ? "collapse" : "visible";
    if (typing && mode !== "glasses") show("glasses");
  });

  const unsubscribers: Array<() => void> = [];
  page.on("loaded", () => {
    if (unsubscribers.length > 0) return;
    unsubscribers.push(
      // Every value can also change from the glasses' Settings app, and the language changes every label.
      onAnySettingChanged(renderAll),
      shell.onBatteryLevelsChanged(renderTop),
      onGlassesPresenceChanged(renderTop),
      assistantBridge.onStateChange(() => screens.assistant.render()),
      watchAppInstall.onStateChanged(() => screens.settings.render()),
    );
    renderAll();
  });
  page.on("unloaded", () => {
    for (const unsubscribe of unsubscribers.splice(0)) unsubscribe();
  });

  show("home");
  return page;
}
