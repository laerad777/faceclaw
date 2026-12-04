import { EventData, NavigatedData, Observable, Page, type PropertyChangeData } from "@nativescript/core";

import { localizePage } from "../i18n/phone-localize";
import { SettingsViewModel } from "./settings-view-model";

/**
 * The phone's settings page, opened by the gear button under the main page's
 * mirror. Shared by Android and iOS (registered in onboarding-register.ios.ts).
 */
export function navigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  if (!page.bindingContext) {
    const model = new SettingsViewModel();
    // The Language row: re-translate the page's fixed copy in place.
    model.on(Observable.propertyChangeEvent, (change: PropertyChangeData) => {
      if (change.propertyName === "uiLanguage") localizePage(page);
    });
    page.bindingContext = model;
  }
  localizePage(page);
}

// loaded/unloaded also bracket an app suspend, so the model's subscriptions
// only live while the page is actually on screen.
export function loaded(args: EventData): void {
  ((args.object as Page).bindingContext as SettingsViewModel | undefined)?.attach();
}

export function unloaded(args: EventData): void {
  ((args.object as Page).bindingContext as SettingsViewModel | undefined)?.detach();
}
