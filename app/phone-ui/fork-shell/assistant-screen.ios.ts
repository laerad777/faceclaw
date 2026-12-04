/**
 * AI assistant: who answers (the phone's own model or your agent through the
 * bridge), the bridge's connection and how voice turns are sent. Rows read and
 * write the Assistant settings (ui/dashboard-settings.ts); the token is only
 * ever shown as set or not.
 */
import { Dialogs, ScrollView, StackLayout } from "@nativescript/core";
import { assistantBridge } from "../../assistant/bridge-client";
import { tr, uiLanguage } from "../../i18n/ko";
import {
  assistantAllowProactiveSetting,
  assistantBackendSetting,
  assistantBridgeHostSetting,
  assistantBridgePortSetting,
  assistantBridgeTokenSetting,
  assistantSkipConfirmationSetting,
  type AssistantBackendKind,
  type ConfigSettingString,
} from "../../ui/dashboard-settings";
import type { ShellScreen } from "./context";
import type { PhoneIconName } from "./icons.ios";
import { ICON_PT } from "./tokens";
import { groupLabel, list, row, switchRow } from "./ui.ios";
import { bridgePhaseValue, plainValue, secretValue } from "./values";

const BACKENDS: ReadonlyArray<readonly [AssistantBackendKind, PhoneIconName, string]> = [
  ["direct", "smartphone", "On-phone"],
  ["external", "server", "My agent"],
];

/** Edit a bridge text setting in the system prompt; a password field keeps the token hidden. */
async function edit(setting: ConfigSettingString, title: string, inputType: "text" | "number" | "password"): Promise<void> {
  const result = await Dialogs.prompt({
    title: tr(title),
    defaultText: setting.get(),
    inputType,
    okButtonText: tr("Save"),
    cancelButtonText: tr("Cancel"),
  });
  if (result.result) setting.set(result.text.trim());
}

export function createAssistantScreen(): ShellScreen {
  const view = new ScrollView();
  const content = new StackLayout();
  view.content = content;

  let shown = "";
  function render(): void {
    const backend = assistantBackendSetting.get();
    const host = assistantBridgeHostSetting.get();
    const port = assistantBridgePortSetting.get();
    const token = assistantBridgeTokenSetting.get();
    const phase = assistantBridge.state().phase;
    const skip = assistantSkipConfirmationSetting.get();
    const proactive = assistantAllowProactiveSetting.get();
    // The token's presence only: its text never reaches the screen.
    const key = JSON.stringify([uiLanguage(), backend, host, port, token !== "", phase, skip, proactive]);
    if (key === shown) return;
    shown = key;
    content.removeChildren();

    const backends = list("a-list a-list-first");
    for (const [value, iconName, label] of BACKENDS) {
      backends.addChild(row({
        label: tr(label),
        icon: iconName,
        iconSize: ICON_PT.largeRow,
        large: true,
        mark: value === backend ? "selected" : "none",
        onTap: () => { if (assistantBackendSetting.get() !== value) assistantBackendSetting.set(value); render(); },
      }));
    }
    content.addChild(backends);

    if (backend === "external") {
      content.addChild(groupLabel(tr("Connection")));
      const connection = list();
      connection.addChild(row({ label: tr("Status"), value: bridgePhaseValue(phase), valueEmphasis: phase === "connected" }));
      connection.addChild(row({ label: tr("Address"), value: plainValue(host),
        onTap: () => { void edit(assistantBridgeHostSetting, "Address", "text"); } }));
      connection.addChild(row({ label: tr("Port"), value: plainValue(port),
        onTap: () => { void edit(assistantBridgePortSetting, "Port", "number"); } }));
      connection.addChild(row({ label: tr("Token"), value: secretValue(token),
        onTap: () => { void edit(assistantBridgeTokenSetting, "Token", "password"); } }));
      content.addChild(connection);
    }

    content.addChild(groupLabel(tr("Sending")));
    const sending = list();
    sending.addChild(switchRow(tr("Send without confirming"), skip, (on) => assistantSkipConfirmationSetting.set(on)));
    // Proactive actions are the bridge agent's; the on-phone model has none.
    if (backend === "external") {
      sending.addChild(switchRow(tr("Proactive agent actions"), proactive, (on) => assistantAllowProactiveSetting.set(on)));
    }
    content.addChild(sending);
  }

  return { view, render };
}
