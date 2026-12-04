/**
 * The phone app's pages in the UI language (app/i18n/ko.ts) without
 * rewriting their XML: localizePage walks a page's views (its action bar
 * included) and passes each text, hint, title and accessibility label (what
 * VoiceOver and TalkBack read) through tr(). The English
 * source of every view is remembered, so calling it again after the language
 * changes (the settings page's language buttons do) switches back and forth.
 * Values a binding writes later are the view model's own business: the view
 * models translate what they bind.
 */
import type { ViewBase } from "@nativescript/core";
import { tr } from "./ko";

/** The string properties of Label, Button, TextField/TextView, ActionBar, ActionItem and NavigationButton that carry copy, and any view's screen-reader label. */
const COPY_PROPERTIES = ["text", "hint", "title", "accessibilityLabel"] as const;
type CopyProperty = (typeof COPY_PROPERTIES)[number];

/** Per view and property: the English source, and what was last shown for it. */
const shown = new WeakMap<ViewBase, Map<CopyProperty, { source: string; shown: string }>>();

function localizeOne(view: ViewBase): void {
  const record = view as unknown as Record<CopyProperty, unknown>;
  let entries = shown.get(view);
  for (const property of COPY_PROPERTIES) {
    const current = record[property];
    if (typeof current !== "string" || current.length === 0) continue;
    const entry = entries?.get(property);
    // A value other than the one shown last came from a binding or code: it is the new source.
    const source = entry && entry.shown === current ? entry.source : current;
    const text = tr(source);
    if (!entries) shown.set(view, entries = new Map());
    entries.set(property, { source, shown: text });
    if (text !== current) record[property] = text;
  }
}

/** Translate every view under `root`: a Page's action bar with its action items and navigation button included. */
export function localizePage(root: ViewBase): void {
  localizeOne(root);
  root.eachChild((child) => {
    localizePage(child);
    return true;
  });
}
