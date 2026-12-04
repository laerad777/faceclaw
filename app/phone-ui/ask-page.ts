import { NavigatedData, Page } from "@nativescript/core";

import { AskViewModel } from "./ask-view-model";
import { localizePage } from "../i18n/phone-localize";

export function navigatingTo(args: NavigatedData): void {
  const page = args.object as Page;
  if (!page.bindingContext) {
    page.bindingContext = new AskViewModel();
  }
  localizePage(page);
}

export function unloaded(args: NavigatedData): void {
  const page = args.object as Page;
  (page.bindingContext as AskViewModel | undefined)?.cancel();
}
