/**
 * Settings (design spec §3.7): dark cards on the page's slate background, a
 * connection card, the launcher's seven app switches, the ring controls
 * legend and the defaults (language, listening sensitivity, brightness).
 * Choices open the system action sheet; "Apps on the glasses" opens the other
 * apps' switches. The rest of the app's settings follow under More.
 */
import { AccessibilityRole, AccessibilityState, ContentView, Dialogs, Frame, GridLayout, Image, Label, ScrollView, StackLayout, Switch, type View } from "@nativescript/core";
import { ALL_APPS } from "../../apps/all-apps";
import { CORE_APP_IDS, setAppShown, shownAppIds } from "../../apps/launcher/app-visibility";
import { getGlassesPresence } from "../../g2/glasses-presence";
import { setUiLanguage, tr, trFormat, uiLanguage, UI_LANGUAGE_NAMES, type UiLanguage } from "../../i18n/ko";
import {
  BRIGHTNESS_VALUES,
  brightnessSetting,
  dataCollectionSetting,
  newNotificationDisplaySetting,
  screenTimeoutSetting,
} from "../../ui/dashboard-settings";
import { formatListenSensitivity, LISTEN_SENSITIVITY_MAX, LISTEN_SENSITIVITY_MIN, listenSensitivity, setListenSensitivity } from "../../ui/listen-sensitivity";
import { shell } from "../../ui/shell/shell";
import { FACECLAW_VERSION } from "../../version";
import { openWatchAppInstall, watchAppPrompt } from "../watch-app-prompt";
import type { ShellContext, ShellScreen } from "./context";
import { iconSource, markSource, type MarkKind, type PhoneIconName } from "./icons.ios";
import { MARK_UNIT_PT } from "./tokens";
import type { IconName } from "../../graphics/icons";
import { brightnessValue, newNotificationValue, screenTimeoutValue, sessionPhaseValue } from "./values";

/** Offer `values` in an action sheet titled `title`, the current one ticked; apply the one picked. */
async function pick<T>(title: string, values: readonly T[], label: (value: T) => string, current: T, apply: (value: T) => void): Promise<void> {
  const options = values.map((value) => label(value) + (value === current ? "  ✓" : ""));
  const picked = await Dialogs.action({ title, cancelButtonText: tr("Cancel"), actions: options });
  const index = options.indexOf(picked);
  if (index >= 0 && values[index] !== current) apply(values[index]!);
}

function listenValue(level: number): string {
  return level === 0 ? tr("Normal") : formatListenSensitivity(level);
}

const LANGUAGES: readonly UiLanguage[] = ["ko", "en"];

/** The core apps' Lucide outlines, the launcher's own set (§3.1). */
const APP_ICONS: Readonly<Record<string, PhoneIconName | IconName>> = {
  "ai-chat": "sparkles",
  notifications: "bell",
  glanceboard: "layout-dashboard",
  navigate: "navigation",
  music: "music",
  terminal: "square-terminal",
  evenhub: "package",
};

/** The ring legend's four groups, in the spec's order (§3.7). */
const LEGEND: ReadonlyArray<readonly [MarkKind, string]> = [
  ["tap", "Short press"],
  ["double", "Double press"],
  ["hold", "Long press"],
  ["swipe", "Swipe"],
];

const ICON_SIZE = 22;
const CHEVRON_SIZE = 16;
const SWITCH_SCALE_X = 46 / 51;
const SWITCH_SCALE_Y = 28 / 31;

function openDocument(fileName: string, title: string): void {
  Frame.topmost()?.navigate({ moduleName: "phone-ui/document-page", context: { fileName, title: tr(title) } });
}

/** An icon in the card's accent colour; a no-op when the rasteriser cannot draw it. */
function cardIcon(name: PhoneIconName | IconName, size = ICON_SIZE, className = "a-settings-icon"): Image {
  const image = new Image();
  image.imageSource = iconSource(name, size, 2);
  image.width = size;
  image.height = size;
  image.stretch = "aspectFit";
  image.className = className;
  return image;
}

/** A card row: [icon] label ... trailing. */
function cardRow(options: {
  label: string;
  icon?: PhoneIconName | IconName;
  trailing?: View;
  onTap?: () => void;
  accessibilityExtra?: string;
}): GridLayout {
  const grid = new GridLayout();
  grid.columns = options.icon ? "auto,*,auto" : "*,auto";
  grid.className = "a-settings-row";
  let column = 0;
  if (options.icon) {
    grid.addChild(cardIcon(options.icon));
    column = 1;
  }
  const label = new Label();
  label.text = options.label;
  label.className = "a-settings-row-label";
  label.verticalAlignment = "middle";
  GridLayout.setColumn(label, column);
  grid.addChild(label);
  if (options.trailing) {
    options.trailing.verticalAlignment = "middle";
    GridLayout.setColumn(options.trailing, column + 1);
    grid.addChild(options.trailing);
  }
  if (options.onTap) {
    grid.accessible = true;
    grid.accessibilityRole = AccessibilityRole.Button;
    grid.accessibilityLabel = [options.label, options.accessibilityExtra].filter(Boolean).join(", ");
    grid.on("tap", options.onTap);
  }
  return grid;
}

/** A value and the disclosure chevron at the row's right edge. */
function valueTrailing(value: string): StackLayout {
  const stack = new StackLayout();
  stack.orientation = "horizontal";
  stack.className = "a-settings-trailing";
  const text = new Label();
  text.text = value;
  text.className = "a-settings-value";
  stack.addChild(text);
  stack.addChild(cardIcon("chevron-right", CHEVRON_SIZE, "a-settings-chevron"));
  return stack;
}

/** A card row ending in an on/off switch bound to `get` / `set`. */
function switchCardRow(label: string, icon: PhoneIconName | IconName, on: boolean, set: (on: boolean) => void): GridLayout {
  const toggle = new Switch();
  toggle.checked = on;
  toggle.className = on ? "a-settings-switch a-settings-switch-on" : "a-settings-switch";
  toggle.accessibilityLabel = label;
  toggle.scaleX = SWITCH_SCALE_X;
  toggle.scaleY = SWITCH_SCALE_Y;
  toggle.originX = 1;
  toggle.on("checkedChange", () => {
    toggle.className = toggle.checked ? "a-settings-switch a-settings-switch-on" : "a-settings-switch";
    if (toggle.checked !== on) set(toggle.checked);
  });
  const row = cardRow({ label, icon, trailing: toggle });
  row.on("tap", () => { toggle.checked = !toggle.checked; });
  return row;
}

/** A card with its side margins. */
function card(): StackLayout {
  const stack = new StackLayout();
  stack.className = "a-settings-card";
  return stack;
}

/** A section's dim label above its card. */
function section(value: string): Label {
  const label = new Label();
  label.text = value;
  label.className = "a-settings-section";
  label.accessibilityRole = AccessibilityRole.Header;
  return label;
}

export function createSettingsScreen(context: ShellContext): ShellScreen {
  const { controller, warning, openDevices, showFirmwareWarning } = context.parts;
  const view = new ScrollView();
  const content = new StackLayout();
  content.className = "a-settings-screen";
  view.content = content;
  let shown = "";

  function render(): void {
    const attention = warning.visibility === "visible";
    const connected = getGlassesPresence().connected;
    const connection = attention ? tr("Attention needed") : sessionPhaseValue(controller.connectionState?.phase ?? "disconnected");
    const levels = shell.getBatteryLevels();
    const visible = shownAppIds();
    const brightness = brightnessSetting.get();
    const timeout = screenTimeoutSetting.get();
    const notifications = newNotificationDisplaySetting.get();
    const listen = listenSensitivity();
    const watch = watchAppPrompt();
    const statistics = dataCollectionSetting.get();
    const key = JSON.stringify([uiLanguage(), connection, connected, levels.headset, levels.ring, CORE_APP_IDS.map((appId) => visible.has(appId)),
      brightness, timeout, notifications, listen, watch, statistics]);
    if (key === shown) return;
    shown = key;
    content.removeChildren();

    // ---- connection card ----
    const connectionCard = card();
    const connectionRow = new GridLayout();
    connectionRow.columns = "auto,*,auto";
    connectionRow.className = "a-settings-row a-settings-connection";
    const dot = new ContentView();
    dot.className = connected ? "a-settings-dot" : "a-settings-dot a-settings-dot-off";
    connectionRow.addChild(dot);
    const state = new Label();
    state.text = connected ? tr("Connected") : connection;
    state.className = connected ? "a-settings-connected" : "a-settings-value";
    state.verticalAlignment = "middle";
    GridLayout.setColumn(state, 1);
    connectionRow.addChild(state);
    const batteries = new StackLayout();
    batteries.orientation = "horizontal";
    batteries.className = "a-settings-batteries";
    GridLayout.setColumn(batteries, 2);
    connectionRow.addChild(batteries);
    for (const [name, level] of [["glasses", levels.headset], ["ring", levels.ring]] as const) {
      if (level === null) continue;
      batteries.addChild(cardIcon(name, 22));
      const figure = new Label();
      figure.text = String(level);
      figure.className = "a-settings-battery";
      figure.verticalAlignment = "middle";
      batteries.addChild(figure);
    }
    connectionRow.on("tap", () => { void (warning.visibility === "visible" ? showFirmwareWarning() : openDevices()); });
    connectionRow.accessible = true;
    connectionRow.accessibilityRole = AccessibilityRole.Button;
    connectionRow.accessibilityLabel = [state.text, levels.headset === null ? "" : `${tr("Glasses battery")} ${levels.headset}`,
      levels.ring === null ? "" : `${tr("Ring battery")} ${levels.ring}`].filter(Boolean).join(", ");
    connectionCard.addChild(connectionRow);
    content.addChild(connectionCard);

    // ---- launcher ----
    content.addChild(section(tr("Launcher")));
    const launcher = card();
    for (const appId of CORE_APP_IDS) {
      const title = ALL_APPS.find((app) => app.appId === appId)?.title ?? appId;
      const iconName = APP_ICONS[appId] ?? "package";
      launcher.addChild(switchCardRow(tr(title), iconName, visible.has(appId), (on) => setAppShown(appId, on)));
    }
    const otherCount = ALL_APPS.filter((app) => app.showInLauncher !== false && !CORE_APP_IDS.includes(app.appId)).length;
    launcher.addChild(cardRow({
      label: trFormat("Other apps ({0})", otherCount),
      icon: "blocks",
      trailing: valueTrailing(""),
      onTap: () => context.show("apps"),
    }));
    content.addChild(launcher);

    // ---- ring controls legend ----
    content.addChild(section(tr("Ring controls")));
    const legend = card();
    const marks = new GridLayout();
    marks.columns = LEGEND.map(() => "*").join(",");
    marks.className = "a-settings-legend";
    LEGEND.forEach(([kind, word], index) => {
      const group = new StackLayout();
      group.orientation = "horizontal";
      group.className = "a-settings-legend-group";
      const { source, widthPt, heightPt } = markSource(kind, MARK_UNIT_PT);
      const mark = new Image();
      mark.imageSource = source;
      mark.width = widthPt;
      mark.height = heightPt;
      mark.stretch = "fill";
      mark.className = "a-settings-mark";
      mark.verticalAlignment = "middle";
      group.addChild(mark);
      const label = new Label();
      label.text = tr(word);
      label.className = "a-settings-legend-word";
      label.verticalAlignment = "middle";
      group.addChild(label);
      // The four groups' outer edges meet the card's: first left, last right, the rest between.
      group.horizontalAlignment = index === 0 ? "left" : index === LEGEND.length - 1 ? "right" : "center";
      group.accessible = true;
      group.accessibilityLabel = tr(word);
      GridLayout.setColumn(group, index);
      marks.addChild(group);
    });
    legend.addChild(marks);
    content.addChild(legend);

    // ---- defaults ----
    content.addChild(section(tr("Defaults")));
    const defaults = card();
    const languageRow = new StackLayout();
    languageRow.orientation = "horizontal";
    languageRow.className = "a-settings-segment";
    for (const language of LANGUAGES) {
      const option = new Label();
      option.text = UI_LANGUAGE_NAMES[language];
      option.className = language === uiLanguage() ? "a-settings-segment-item a-settings-segment-on" : "a-settings-segment-item";
      option.accessible = true;
      option.accessibilityRole = AccessibilityRole.Button;
      option.accessibilityState = language === uiLanguage() ? AccessibilityState.Selected : undefined;
      option.on("tap", () => { if (uiLanguage() !== language) setUiLanguage(language); });
      languageRow.addChild(option);
    }
    defaults.addChild(cardRow({ label: tr("Language"), icon: "languages", trailing: languageRow }));
    defaults.addChild(cardRow({
      label: tr("Mic sensitivity"), icon: "mic", trailing: valueTrailing(listenValue(listen)),
      onTap: () => {
        const sensitivityLevels: number[] = [];
        for (let level = LISTEN_SENSITIVITY_MIN; level <= LISTEN_SENSITIVITY_MAX; level++) sensitivityLevels.push(level);
        void pick(tr("Mic sensitivity"), sensitivityLevels, listenValue, listen, setListenSensitivity);
      },
    }));
    defaults.addChild(cardRow({
      label: tr("Screen brightness"), icon: "sun", trailing: valueTrailing(brightnessValue(brightness)),
      onTap: () => { void pick(tr("Screen brightness"), BRIGHTNESS_VALUES, brightnessValue, brightness, (value) => brightnessSetting.set(value)); },
    }));
    content.addChild(defaults);

    // ---- the rest of the app's settings, below the design's screen ----
    content.addChild(section(tr("More")));
    const more = card();
    more.addChild(cardRow({
      label: tr("Screen off time"), icon: "timer", trailing: valueTrailing(screenTimeoutValue(timeout)),
      onTap: () => { void pick(tr("Screen off time"), screenTimeoutSetting.values, screenTimeoutValue, timeout, (value) => screenTimeoutSetting.set(value)); },
    }));
    more.addChild(cardRow({
      label: tr("New notifications"), icon: "bell", trailing: valueTrailing(newNotificationValue(notifications)),
      onTap: () => { void pick(tr("New notifications"), newNotificationDisplaySetting.values, newNotificationValue, notifications, (value) => newNotificationDisplaySetting.set(value)); },
    }));
    if (watch.visible) {
      more.addChild(cardRow({
        label: tr("Apple Watch app"), icon: "watch",
        trailing: valueTrailing(watch.installed ? tr("Installed") : watch.canInstall ? tr("Install") : ""),
        onTap: watch.canInstall ? () => { void openWatchAppInstall(); }
          : watch.hint ? () => { void Dialogs.alert({ title: tr("Apple Watch app"), message: tr(watch.hint), okButtonText: tr("OK") }); }
          : undefined,
      }));
    }
    more.addChild(cardRow({ label: tr("Permissions"), icon: "lock", trailing: valueTrailing(""),
      onTap: () => Frame.topmost()?.navigate({ moduleName: "phone-ui/permissions-page" }) }));
    const policy = "Privacy policy";
    more.addChild(cardRow({
      label: tr("Privacy"), icon: "shield", trailing: valueTrailing(""),
      onTap: () => {
        void pick<string>(tr(dataCollectionSetting.label), [...dataCollectionSetting.values, policy],
          (value) => tr(value === policy ? policy : dataCollectionSetting.displayValue(value as typeof statistics)), statistics,
          (value) => value === policy ? openDocument("PRIVACY", "Privacy Policy") : dataCollectionSetting.set(value as typeof statistics));
      },
    }));
    more.addChild(cardRow({
      label: tr("About this app"), icon: "info", trailing: valueTrailing(""),
      onTap: () => { void pick<string>(`Faceclaw ${FACECLAW_VERSION}`, ["License (GPLv3)"], tr, "", () => openDocument("LICENSE", "License (GPLv3)")); },
    }));
    content.addChild(more);

    const footer = new Label();
    footer.text = tr("More settings are in the Settings app on the glasses: hold the ring for the menu and pick Settings. Hidden apps are switched back on in Settings > Apps.");
    footer.textWrap = true;
    footer.className = "a-settings-footer";
    content.addChild(footer);
  }

  return { view, render };
}

/** Settings > Apps on the glasses: every app's launcher switch (app-visibility.ts). */
export function createAppsScreen(): ShellScreen {
  const view = new ScrollView();
  const content = new StackLayout();
  content.className = "a-settings-screen";
  view.content = content;

  function render(): void {
    const visible = shownAppIds();
    content.removeChildren();
    const cardView = card();
    for (const app of ALL_APPS) {
      if (app.showInLauncher === false || CORE_APP_IDS.includes(app.appId)) continue;
      cardView.addChild(switchCardRow(tr(app.title), app.icon, visible.has(app.appId), (on) => setAppShown(app.appId, on)));
    }
    content.addChild(cardView);
  }

  return { view, render };
}
