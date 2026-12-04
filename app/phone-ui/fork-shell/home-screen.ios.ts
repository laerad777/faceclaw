/**
 * Home: the glasses launcher's apps (the one on the glasses now has the green
 * bar) and the phone's three ways in: speak, type, take a screenshot.
 */
import { AccessibilityRole, AccessibilityState, GridLayout, ScrollView, StackLayout } from "@nativescript/core";
import { launcherEntries } from "../../apps/launcher";
import { CORE_APP_IDS } from "../../apps/launcher/app-visibility";
import { ALL_APPS } from "../../apps/all-apps";
import { iosAppUnavailableReason } from "../../apps/ios-availability";
import type { IconName } from "../../graphics/icons";
import { tr, uiLanguage } from "../../i18n/ko";
import { shell } from "../../ui/shell/shell";
import type { ShellContext, ShellScreen } from "./context";
import type { PhoneIconName } from "./icons.ios";
import { ICON_PT } from "./tokens";
import { icon, list, row, text } from "./ui.ios";

/** The design's icons for the core apps; any other app keeps its glasses icon. */
const APP_ICONS: Record<string, PhoneIconName> = {
  "ai-chat": "sparkles",
  notifications: "bell",
  glanceboard: "layout-dashboard",
  navigate: "navigation",
  music: "music",
  terminal: "square-terminal",
};

export function createHomeScreen(context: ShellContext): ShellScreen {
  const { controller, mirror, page } = context.parts;
  const view = new GridLayout();
  view.rows = "*,auto";
  const scroll = new ScrollView();
  const apps = list("a-list a-list-first");
  scroll.content = apps;
  view.addChild(scroll);
  const actions = new GridLayout();
  actions.columns = "*,*,*";
  actions.className = "a-actions";
  GridLayout.setRow(actions, 1);
  view.addChild(actions);

  function action(column: number, iconName: PhoneIconName, label: string, onTap: (() => void) | null): StackLayout {
    const item = new StackLayout();
    item.className = onTap ? "a-action" : "a-action a-action-disabled";
    item.addChild(icon(iconName, ICON_PT.action, "a-action-icon"));
    item.addChild(text(label, "a-action-label"));
    item.accessible = true;
    item.accessibilityRole = AccessibilityRole.Button;
    item.accessibilityLabel = label;
    if (onTap) item.on("tap", onTap);
    else item.accessibilityState = AccessibilityState.Disabled;
    GridLayout.setColumn(item, column);
    actions.addChild(item);
    return item;
  }

  function shareScreenshot(anchor: StackLayout): void {
    const image = mirror.imageSource;
    if (!image) return;
    const share = UIActivityViewController.alloc().initWithActivityItemsApplicationActivities([image.ios], null);
    if (share.popoverPresentationController) {
      share.popoverPresentationController.sourceView = anchor.ios;
      share.popoverPresentationController.sourceRect = anchor.ios.bounds;
    }
    page.ios.presentViewControllerAnimatedCompletion(share, true, null);
  }

  let shown = "";
  function render(): void {
    // The daily apps first, in their own order (CORE_APP_IDS); then any other shown app as listed.
    const rank = (appId: string) => {
      const index = CORE_APP_IDS.indexOf(appId);
      return index < 0 ? CORE_APP_IDS.length : index;
    };
    const entries = launcherEntries(ALL_APPS).filter((entry) => !iosAppUnavailableReason(entry.appId))
      .sort((a, b) => rank(a.appId) - rank(b.appId));
    const now = shell.getForegroundApp()?.appId ?? "";
    const canCapture = Boolean(mirror.imageSource);
    const key = JSON.stringify([uiLanguage(), entries.map((entry) => [entry.appId, entry.label]), now, canCapture]);
    if (key === shown) return;
    shown = key;
    apps.removeChildren();
    for (const entry of entries) {
      const onGlasses = entry.appId === now;
      apps.addChild(row({
        label: tr(entry.label),
        icon: APP_ICONS[entry.appId] ?? (entry.icon as IconName),
        iconSize: ICON_PT.largeRow,
        large: true,
        mark: onGlasses ? "now" : "none",
        accessibilityExtra: onGlasses ? tr("On the glasses now") : undefined,
        // The app on the glasses opens their screen here; any other app opens on the glasses.
        onTap: onGlasses ? () => context.show("glasses") : () => { void controller.launchApp(entry.appId); },
      }));
    }
    actions.removeChildren();
    action(0, "mic", tr("Speak"), () => controller.startVoiceInput());
    action(1, "keyboard", tr("Type text"), () => {
      // The keyboard panel lives on the glasses screen, under the mirror.
      context.show("glasses");
      controller.typeIntoApp();
    });
    const capture: StackLayout = action(2, "camera", tr("Take screenshot"), canCapture ? () => shareScreenshot(capture) : null);
  }

  return { view, render };
}
