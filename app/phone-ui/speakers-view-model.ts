import { Frame, Observable, action, alert, confirm, prompt } from "@nativescript/core";

import { speakerRegistry, type SpeakerProfile } from "../apps/microphones/speakers";
import { formatDateTime } from "./conversation-format";
import { tr, trFormat } from "../i18n/ko";

/** One speaker row; tap handler rides on the item itself (see pairing-view-model). */
export type SpeakerRowItem = {
  name: string;
  tag: string;
  tagVisibility: "visible" | "collapse";
  wearerVisibility: "visible" | "collapse";
  wearerLabel: string;
  swatchColor: string;
  meta: string;
  onRowTap: () => void;
};

const PRESET_COLORS: Array<{ label: string; hex: string }> = [
  { label: "Sky", hex: "#4FC3F7" },
  { label: "Amber", hex: "#FFB74D" },
  { label: "Green", hex: "#81C784" },
  { label: "Red", hex: "#E57373" },
  { label: "Purple", hex: "#BA68C8" },
  { label: "Yellow", hex: "#FFD54F" },
  { label: "Teal", hex: "#4DB6AC" },
  { label: "Pink", hex: "#F06292" },
  { label: "Brown", hex: "#A1887F" },
  { label: "Gray", hex: "#90A4AE" },
];

export class SpeakersViewModel extends Observable {
  private _speakerRows: SpeakerRowItem[] = [];
  private _emptyMessage = "";

  get speakerRows(): SpeakerRowItem[] {
    return this._speakerRows;
  }

  get emptyMessage(): string {
    return this._emptyMessage;
  }

  get emptyVisibility(): "visible" | "collapse" {
    return this._emptyMessage ? "visible" : "collapse";
  }

  reload(): void {
    if (!global.isAndroid) {
      this.setRows([], tr("Speaker management is only available on Android."));
      return;
    }
    speakerRegistry.reload();
    const profiles = speakerRegistry.all();
    this.setRows(
      profiles.map((profile) => this.toRowItem(profile)),
      profiles.length > 0
        ? ""
        : tr("No speakers yet \u2014 voices are enrolled automatically while Captions + Save captions run in the Microphones app on the glasses."),
    );
  }

  private setRows(rows: SpeakerRowItem[], emptyMessage: string): void {
    this._speakerRows = rows;
    this._emptyMessage = emptyMessage;
    this.notifyPropertyChange("speakerRows", rows);
    this.notifyPropertyChange("emptyMessage", emptyMessage);
    this.notifyPropertyChange("emptyVisibility", this.emptyVisibility);
  }

  private toRowItem(profile: SpeakerProfile): SpeakerRowItem {
    const metaParts: string[] = [];
    if (profile.lastHeardAt > 0) metaParts.push(trFormat("Last heard {0}", formatDateTime(profile.lastHeardAt)));
    metaParts.push(trFormat("{0} lines", profile.segmentCount));
    return {
      name: profile.name,
      tag: profile.tag,
      tagVisibility: profile.tag ? "visible" : "collapse",
      wearerVisibility: profile.isWearer ? "visible" : "collapse",
      wearerLabel: tr("my voice"),
      swatchColor: profile.color || "#90A4AE",
      meta: metaParts.join(tr(" \u00b7 ")),
      onRowTap: () => {
        void this.onSpeakerTap(profile.id);
      },
    };
  }

  private async onSpeakerTap(speakerId: number): Promise<void> {
    const profile = speakerRegistry.byId(speakerId);
    if (!profile) return;
    const actions = [
      "View insights",
      "Rename",
      "Set tag",
      "Set color",
      "Set as my voice",
      "Merge into...",
      "View conversations",
      "Delete",
    ];
    const labels = actions.map((entry) => tr(entry));
    const choice = await action({
      title: profile.name,
      cancelButtonText: tr("Cancel"),
      actions: labels,
    });
    switch (actions[labels.indexOf(choice)]) {
      case undefined:
        break;
      case "View insights":
        await this.viewInsights(profile);
        break;
      case "Rename":
        await this.renameSpeaker(profile);
        break;
      case "Set tag":
        await this.setSpeakerTag(profile);
        break;
      case "Set color":
        await this.setSpeakerColor(profile);
        break;
      case "Set as my voice":
        speakerRegistry.setWearer(profile.id, true);
        this.reload();
        break;
      case "Merge into...":
        await this.mergeSpeaker(profile);
        break;
      case "View conversations":
        Frame.topmost()?.navigate({
          moduleName: "phone-ui/conversations-page",
          context: { speakerId: profile.id },
        });
        break;
      case "Delete":
        await this.deleteSpeaker(profile);
        break;
    }
  }

  /** The contact's conversation memory: last heard, recap, action items, facts. */
  private async viewInsights(profile: SpeakerProfile): Promise<void> {
    const parts: string[] = [];
    if (profile.lastHeardAt > 0) parts.push(trFormat("Last heard {0}.", formatDateTime(profile.lastHeardAt)));
    if (profile.lastRecap) parts.push(trFormat("Last conversation: {0}", profile.lastRecap));
    if (profile.actionItems.length) {
      parts.push(trFormat("Action items:\n{0}", profile.actionItems.map((item) => trFormat("• {0}", item)).join("\n")));
    }
    if (profile.facts.length) {
      parts.push(trFormat("Facts:\n{0}", profile.facts.map((fact) => trFormat("• {0}", fact)).join("\n")));
    }
    if (!profile.lastRecap && !profile.actionItems.length && !profile.facts.length) {
      parts.push(
        tr("No conversation insights yet \u2014 they are generated on-device when a captioned conversation with this person ends (requires the downloaded assistant model)."),
      );
    }
    await alert({
      title: profile.name,
      message: parts.join("\n\n"),
      okButtonText: tr("Close"),
    });
  }

  private async renameSpeaker(profile: SpeakerProfile): Promise<void> {
    const result = await prompt({
      title: tr("Rename speaker"),
      defaultText: profile.name,
      okButtonText: tr("Rename"),
      cancelButtonText: tr("Cancel"),
    });
    const name = result.result ? result.text.trim() : "";
    if (!name || name === profile.name) return;
    speakerRegistry.rename(profile.id, name);
    this.reload();
  }

  private async setSpeakerTag(profile: SpeakerProfile): Promise<void> {
    const result = await prompt({
      title: tr("Set tag"),
      message: tr("A short label like \"work\", \"family\", or \"neighbor\"."),
      defaultText: profile.tag,
      okButtonText: tr("Save"),
      cancelButtonText: tr("Cancel"),
    });
    if (!result.result) return;
    speakerRegistry.setTag(profile.id, result.text.trim());
    this.reload();
  }

  private async setSpeakerColor(profile: SpeakerProfile): Promise<void> {
    const colors = PRESET_COLORS.map((color) => `${tr(color.label)} (${color.hex})`);
    const picked = await action({
      title: tr("Set color"),
      cancelButtonText: tr("Cancel"),
      actions: colors,
    });
    const chosen = PRESET_COLORS[colors.indexOf(picked)];
    if (!chosen) return;
    speakerRegistry.setColor(profile.id, chosen.hex);
    this.reload();
  }

  private async mergeSpeaker(profile: SpeakerProfile): Promise<void> {
    const others = speakerRegistry.all().filter((candidate) => candidate.id !== profile.id);
    if (others.length === 0) return;
    const picked = await action({
      title: tr("Merge into..."),
      message: trFormat("{0}'s lines and voice-print will move to the speaker you pick.", profile.name),
      cancelButtonText: tr("Cancel"),
      actions: others.map((candidate) => candidate.name),
    });
    const target = others.find((candidate) => candidate.name === picked);
    if (!target) return;
    const confirmed = await confirm({
      title: tr("Merge speakers"),
      message: trFormat("Merge {0} into {1}? This cannot be undone.", profile.name, target.name),
      okButtonText: tr("Merge"),
      cancelButtonText: tr("Cancel"),
    });
    if (!confirmed) return;
    speakerRegistry.merge(profile.id, target.id);
    this.reload();
  }

  private async deleteSpeaker(profile: SpeakerProfile): Promise<void> {
    const confirmed = await confirm({
      title: tr("Delete speaker"),
      message: trFormat("Delete {0}? Their transcript lines stay but lose the speaker label.", profile.name),
      okButtonText: tr("Delete"),
      cancelButtonText: tr("Cancel"),
    });
    if (!confirmed) return;
    speakerRegistry.remove(profile.id);
    this.reload();
  }
}
