import type { GridLayout, Image, Label, Page, View } from "@nativescript/core";
import type { IosPreviewController } from "../../g2/ios-preview-controller";
import type { KeyboardInputViewModel } from "../keyboard-input-view-model";

/**
 * What main-page.ios.ts hands the shell: its page and the parts of it the
 * design A screens drive. The page keeps owning their lifecycle.
 */
export type MainPageParts = {
  page: Page;
  /** The original page content: header, mirror, touchpad and keyboard panel. */
  root: GridLayout;
  /** The original header (title, connection status, menu); the shell's top line replaces it. */
  header: View;
  mirror: Image;
  controller: IosPreviewController;
  keyboardModel: KeyboardInputViewModel;
  /** The header's connection status: its text changes with every connection phase. */
  status: Label;
  /** The header's firmware warning, visible while the glasses need attention. */
  warning: Label;
  /** The connection status's action sheet (pair, connect, firmware...). */
  openDevices: () => Promise<void>;
  showFirmwareWarning: () => Promise<void>;
};

/** Which screen fills the shell: the four tabs and the two pages under them. */
export type ShellMode = "home" | "glasses" | "ring" | "assistant" | "settings" | "apps";

export type ShellContext = {
  readonly parts: MainPageParts;
  show(mode: ShellMode): void;
};

export type ShellScreen = {
  readonly view: View;
  /** Bring the screen up to date; cheap when nothing it shows changed. */
  render(): void;
};
