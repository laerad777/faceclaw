/**
 * Settings: the glasses, the phone and about, each row reading and writing an
 * existing setting (ui/dashboard-settings.ts and friends). Choices open the
 * system action sheet. "Apps on the glasses" opens its own page of switches.
 */
import { Dialogs, Frame, ScrollView, StackLayout } from "@nativescript/core";
import { ALL_APPS } from "../../apps/all-apps";
import { CORE_APP_IDS, setAppShown, shownAppIds } from "../../apps/launcher/app-visibility";
import { setUiLanguage, tr, uiLanguage, UI_LANGUAGE_NAMES, type UiLanguage } from "../../i18n/ko";
import {
  BRIGHTNESS_VALUES,
  brightnessSetting,
  dataCollectionSetting,
  newNotificationDisplaySetting,
  screenTimeoutSetting,
} from "../../ui/dashboard-settings";
import { formatListenSensitivity, LISTEN_SENSITIVITY_MAX, LISTEN_SENSITIVITY_MIN, listenSensitivity, setListenSensitivity } from "../../ui/listen-sensitivity";
import { FACECLAW_VERSION } from "../../version";
import { openWatchAppInstall, watchAppPrompt } from "../watch-app-prompt";
import type { ShellContext, ShellScreen } from "./context";
import { ICON_PT } from "./tokens";
import { groupLabel, list, row, switchRow } from "./ui.ios";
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

function openDocument(fileName: string, title: string): void {
  Frame.topmost()?.navigate({ moduleName: "phone-ui/document-page", context: { fileName, title: tr(title) } });
}

export function createSettingsScreen(context: ShellContext): ShellScreen {
  const { controller, warning, openDevices, showFirmwareWarning } = context.parts;
  const view = new ScrollView();
  const content = new StackLayout();
  view.content = content;
  const size = ICON_PT.row;

  let shown = "";
  function render(): void {
    const attention = warning.visibility === "visible";
    const connection = attention ? tr("Attention needed") : sessionPhaseValue(controller.connectionState?.phase ?? "disconnected");
    const brightness = brightnessSetting.get();
    const timeout = screenTimeoutSetting.get();
    const notifications = newNotificationDisplaySetting.get();
    const listen = listenSensitivity();
    const watch = watchAppPrompt();
    const statistics = dataCollectionSetting.get();
    const key = JSON.stringify([uiLanguage(), connection, brightness, timeout, notifications, listen, watch, statistics]);
    if (key === shown) return;
    shown = key;
    content.removeChildren();

    content.addChild(groupLabel(tr("Glasses"), true));
    const glasses = list();
    glasses.addChild(row({ label: tr("Connection"), icon: "bluetooth", iconSize: size, value: connection, valueEmphasis: attention,
      onTap: () => { void (warning.visibility === "visible" ? showFirmwareWarning() : openDevices()); } }));
    glasses.addChild(row({ label: tr("Screen brightness"), icon: "sun", iconSize: size, value: brightnessValue(brightness),
      onTap: () => { void pick(tr("Screen brightness"), BRIGHTNESS_VALUES, brightnessValue, brightness, (value) => brightnessSetting.set(value)); } }));
    glasses.addChild(row({ label: tr("Screen timeout"), icon: "timer", iconSize: size, value: screenTimeoutValue(timeout),
      onTap: () => { void pick(tr("Screen timeout"), screenTimeoutSetting.values, screenTimeoutValue, timeout, (value) => screenTimeoutSetting.set(value)); } }));
    glasses.addChild(row({ label: tr("New notifications"), icon: "bell", iconSize: size, value: newNotificationValue(notifications),
      onTap: () => { void pick(tr("New notifications"), newNotificationDisplaySetting.values, newNotificationValue, notifications, (value) => newNotificationDisplaySetting.set(value)); } }));
    glasses.addChild(row({ label: tr("Apps on the glasses"), icon: "layout-grid", iconSize: size, onTap: () => context.show("apps") }));
    content.addChild(glasses);

    content.addChild(groupLabel(tr("Phone")));
    const phone = list();
    phone.addChild(row({ label: tr("Language"), icon: "languages", iconSize: size, value: UI_LANGUAGE_NAMES[uiLanguage()],
      onTap: () => { void pick(tr("Language"), LANGUAGES, (language) => UI_LANGUAGE_NAMES[language], uiLanguage(), setUiLanguage); } }));
    const levels: number[] = [];
    for (let level = LISTEN_SENSITIVITY_MIN; level <= LISTEN_SENSITIVITY_MAX; level++) levels.push(level);
    phone.addChild(row({ label: tr("Listening sensitivity"), icon: "mic", iconSize: size, value: listenValue(listen),
      onTap: () => { void pick(tr("Listening sensitivity"), levels, listenValue, listen, setListenSensitivity); } }));
    // Only with a paired Apple Watch: whether it has the watch app, or the way to get it.
    if (watch.visible) {
      phone.addChild(row({
        label: tr("Apple Watch app"), icon: "watch", iconSize: size,
        value: watch.installed ? tr("Installed") : watch.canInstall ? tr("Install") : "",
        onTap: watch.canInstall ? () => { void openWatchAppInstall(); }
          : watch.hint ? () => { void Dialogs.alert({ title: tr("Apple Watch app"), message: tr(watch.hint), okButtonText: tr("OK") }); }
          : undefined,
      }));
    }
    phone.addChild(row({ label: tr("Permissions"), icon: "lock", iconSize: size,
      onTap: () => Frame.topmost()?.navigate({ moduleName: "phone-ui/permissions-page" }) }));
    content.addChild(phone);

    content.addChild(groupLabel(tr("About")));
    const about = list();
    const policy = "Privacy policy";
    // No value on the row (the design's): the sheet shows the statistics level ticked, and the policy.
    about.addChild(row({ label: tr("Privacy"), icon: "shield", iconSize: size,
      onTap: () => {
        void pick<string>(tr(dataCollectionSetting.label), [...dataCollectionSetting.values, policy],
          (value) => tr(value === policy ? policy : dataCollectionSetting.displayValue(value as typeof statistics)), statistics,
          (value) => value === policy ? openDocument("PRIVACY", "Privacy Policy") : dataCollectionSetting.set(value as typeof statistics));
      } }));
    about.addChild(row({ label: tr("About this app"), icon: "info", iconSize: size,
      onTap: () => {
        void pick<string>(`Faceclaw ${FACECLAW_VERSION}`, ["License (GPLv3)"], tr, "", () => openDocument("LICENSE", "License (GPLv3)"));
      } }));
    content.addChild(about);
  }

  return { view, render };
}

/** Settings > Apps on the glasses: the core apps' launcher switches (app-visibility.ts). */
export function createAppsScreen(): ShellScreen {
  const view = new ScrollView();
  const content = list("a-list a-list-first");
  view.content = content;

  let shown = "";
  function render(): void {
    const visible = shownAppIds();
    const key = JSON.stringify([uiLanguage(), CORE_APP_IDS.map((appId) => visible.has(appId))]);
    if (key === shown) return;
    shown = key;
    content.removeChildren();
    for (const appId of CORE_APP_IDS) {
      const title = ALL_APPS.find((app) => app.appId === appId)?.title ?? appId;
      content.addChild(switchRow(tr(title), visible.has(appId), (on) => setAppShown(appId, on)));
    }
  }

  return { view, render };
}
