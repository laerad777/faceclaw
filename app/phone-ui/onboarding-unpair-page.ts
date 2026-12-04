import { EventData, Page } from "@nativescript/core";

import { OnboardingUnpairViewModel } from "./onboarding-unpair-view-model";
import { localizePage } from "../i18n/phone-localize";

export function navigatingTo(args: EventData): void {
  const page = args.object as Page;
  if (!page.bindingContext) {
    page.bindingContext = new OnboardingUnpairViewModel();
  }
  localizePage(page);
}
