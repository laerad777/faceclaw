/**
 * Settings > Developer > Debug: every assistant tool registered on the phone,
 * each app's and the shell's, live or gated off, with its details. The
 * system menu's Debug showed the open app's tools; with the compact HUD's
 * ring menu (ui/fork-hud/ring-menu.ts) in its place the list lives here, for
 * all apps at once.
 */
import { getDefaultSmallFont } from "../../graphics/ui-fonts";
import { toolRegistry, type ToolDebugEntry } from "../../assistant/tool-registry";
import { drawRightValueMenuItem, MenuLayer, submenuItem, TextPageLayer, type MenuItem } from "../menu";
import type { ViewportSize } from "../viewport";
import { trFormat } from "../../i18n/ko";

/** The list's box: inset from the window's sides and bottom, and its widest. */
const LIST_INSET = 20;
const LIST_TOP = 8;
const LIST_MAX_WIDTH = 480;

function toolRow(entry: ToolDebugEntry): MenuItem {
  const { name, availability, description } = entry.spec;
  const status = entry.live ? availability : trFormat("{0} (off)", availability);
  return {
    label: name,
    onSelect: (ctx) => ctx.stack.push(new TextPageLayer(name, `${status}\n\n${description}`)),
    render: ({ image, x, y, width }) => drawRightValueMenuItem(image, getDefaultSmallFont(), x, y, width, name, status),
  };
}

function toolList(viewport: ViewportSize): MenuLayer {
  const entries = toolRegistry.listToolsForDebug().sort((a, b) => a.spec.name.localeCompare(b.spec.name));
  const rows = entries.length ? entries.map(toolRow) : [{ label: "(no tools registered)", onSelect: () => {} }];
  return new MenuLayer("Assistant tools", rows, {
    x: "center",
    y: LIST_TOP,
    width: Math.min(LIST_MAX_WIDTH, viewport.width - 2 * LIST_INSET),
    maxHeight: viewport.height - LIST_TOP - LIST_INSET,
    minHeight: 0,
  });
}

export function debugMenuItem(): MenuItem {
  return submenuItem("Debug", (ctx) => ctx.stack.push(toolList(ctx.stack.getBaseSize())), {
    description: "The assistant tools each app has registered, including ones switched off right now.",
  });
}
