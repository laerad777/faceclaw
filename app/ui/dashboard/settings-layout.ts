/**
 * The order of the glasses Settings app's left column in this fork: the
 * everyday sections first, then an Advanced entry whose switch unfolds every
 * other section below it, then Quit. Folding only hides the sections; each
 * keeps its rows, live getters and detail pane, so no setting is lost.
 * Sections are matched by their (English) labels in ui/dashboard/settings-menus.ts.
 */
import { getDefaultSmallFont } from "../../graphics/ui-fonts";
import { drawToggleMenuItem, type MenuItem } from "../menu";
import type { SettingsSection } from "./settings-panel";

/** Everyday sections, in this order, always shown. */
export const PRIMARY_SETTINGS_SECTIONS: readonly string[] = [
  "Display",
  "Voice",
  "Apps",
  "Input & language",
  "Assistant",
  "Notifications",
];
/** Always shown, after the folded sections. */
const TRAILING_SETTINGS_SECTIONS: readonly string[] = ["Quit"];
export const ADVANCED_SETTINGS_SECTION = "Advanced";

/** Whether the advanced sections are unfolded; per app run, folded at start. */
let advancedShown = false;

function advancedToggle(): MenuItem {
  const label = "Show advanced settings";
  return {
    label,
    description: "Show the advanced sections: customization, API keys, phone display, watch, keyboard, developer, privacy and about.",
    onSelect: () => {
      advancedShown = !advancedShown;
    },
    render: ({ image, x, y, width, selected }) => {
      drawToggleMenuItem(image, getDefaultSmallFont(), x, y, width, label, advancedShown, selected, "settings:advanced");
    },
  };
}

/** A section that stays in the list only while the advanced sections are unfolded. */
function folded(section: SettingsSection): SettingsSection {
  return {
    label: section.label,
    // A getter, so sections whose rows follow other settings keep re-reading them.
    get items() {
      return section.items;
    },
    renderDetail: section.renderDetail,
    hidden: () => !advancedShown || (section.hidden?.() ?? false),
  };
}

/**
 * Primary sections in PRIMARY_SETTINGS_SECTIONS order, the Advanced switch,
 * every other section folded (in its given order), then the trailing ones.
 */
export function arrangeSettingsSections(sections: readonly SettingsSection[]): SettingsSection[] {
  const byLabel = new Map(sections.map((section) => [section.label, section]));
  const pinned = new Set([...PRIMARY_SETTINGS_SECTIONS, ...TRAILING_SETTINGS_SECTIONS]);
  const pick = (labels: readonly string[]) =>
    labels.flatMap((label) => {
      const section = byLabel.get(label);
      return section ? [section] : [];
    });
  return [
    ...pick(PRIMARY_SETTINGS_SECTIONS),
    { label: ADVANCED_SETTINGS_SECTION, items: [advancedToggle()] },
    ...sections.filter((section) => !pinned.has(section.label)).map(folded),
    ...pick(TRAILING_SETTINGS_SECTIONS),
  ];
}
