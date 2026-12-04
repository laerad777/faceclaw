import { resumeAutoReconnect } from "../g2/reconnect-policy";
import { finishOnboardingNavigation } from "./onboarding-navigation";
import { Frame, Observable } from "@nativescript/core";

import { ensureBlePermissions } from "../native/ble-permissions";
import { isValidMacAddress, loadDeviceAddresses, loadPairedGlassesIdentity } from "../g2/device-addresses";
import {
  downloadAndExtractEvenHubFonts,
  hasExtractedEvenHubFonts,
  type FirmwareProgress,
} from "../g2/firmware-builder";
import {
  BASE_STOCK_VERSION_TEXT,
  REQUIRED_FACECLAW_FIRMWARE_VERSION,
  classifyOnboardingFirmware,
  type FirmwareExtension,
  type OnboardingFirmwareKind,
} from "../g2/firmware-compat";
import { DeviceInfoProbe, DeviceInfoState } from "../native/device-info-probe";
import { G1Flasher } from "../native/g1-flasher";
import { saveG1Pair } from "../g1/addresses";
import { G1ArmScanner } from "../g1/arm-scanner";
import { G1V0_IMAGE } from "../g1/firmware/g1v0-image";
import {
  G1_CASE_DELAY_HINT,
  G1_CASE_INSTRUCTIONS,
  g1FirmwareState,
  g1StateFromAdvertising,
  type G1FlashResult,
  type G1Side,
} from "../g1/flash-plan";
import { RayNeoFlasher } from "../native/rayneo-flasher";
import { RAYNEO_FIRMWARE } from "../rayneo/firmware/cfw-patches";
import {
  RAYNEO_FLASH_INSTRUCTIONS,
  rayneoCfwRevision,
  rayneoFirmwareState,
  rayneoStockVersion,
  type RayNeoFirmwareReport,
  type RayNeoFirmwareState,
} from "../rayneo/flash-plan";
import { glassesTypeSetting } from "../ui/dashboard-settings";
import { setOnboardingCompleted, setPreviewOnlyMode } from "./onboarding-state";
import { formatErrorMessage } from "../util/format-error";
import { tr, trFormat } from "../i18n/ko";
import { g1InstallNotice } from "./g1-flash-copy";

type CheckPhase = "checking" | "fonts" | "custom" | "flashable" | "newer-validated" | "newer" | "error";

const G1_LOCATE_MS = 30_000;
const G1_CHECK_CONNECT_MS = 45_000;
/** Includes the wait for pairing mode, which the wearer may need to find. */
const IO_CHECK_CONNECT_MS = 90_000;

export class OnboardingFirmwareCheckViewModel extends Observable {
  private _phase: CheckPhase = "checking";
  private _headline = tr("Checking Firmware");
  private _status = "";
  private _busy = true;

  private generation = 0;

  private probeInstance: { close(): void } | null = null;

  constructor() {
    super();
    void this.check();
  }

  // --- observable properties -------------------------------------------------

  get headline(): string {
    return this._headline;
  }

  set headline(value: string) {
    if (this._headline !== value) {
      this._headline = value;
      this.notifyPropertyChange("headline", value);
    }
  }

  get status(): string {
    return this._status;
  }

  set status(value: string) {
    if (this._status !== value) {
      this._status = value;
      this.notifyPropertyChange("status", value);
    }
  }

  get busy(): boolean {
    return this._busy;
  }

  set busy(value: boolean) {
    if (this._busy !== value) {
      this._busy = value;
      this.notifyPropertyChange("busy", value);
      this.notifyPropertyChange("busyVisibility", this.busyVisibility);
    }
  }

  get busyVisibility(): "visible" | "collapse" {
    return this._busy ? "visible" : "collapse";
  }

  get primaryLabel(): string {
    switch (this._phase) {
      case "custom":
        return tr("Finish");
      case "flashable":
      case "newer-validated":
        return tr("Install Firmware");
      case "newer":
        return tr("Proceed Anyway");
      case "error":
        return tr("Retry");
      default:
        return "";
    }
  }

  get secondaryLabel(): string {
    return tr("Back");
  }

  get primaryVisibility(): "visible" | "collapse" {
    return this.primaryLabel ? "visible" : "collapse";
  }

  get secondaryVisibility(): "visible" | "collapse" {
    // Once the custom firmware is confirmed present, Finish is the only action.
    return this._phase === "custom" || this._phase === "fonts" ? "collapse" : "visible";
  }

  get errorActionsVisibility(): "visible" | "collapse" {
    return this._phase === "error" ? "visible" : "collapse";
  }

  // --- button handlers -------------------------------------------------------

  onPrimaryTap(): void {
    switch (this._phase) {
      case "custom":
        this.finish();
        return;
      case "flashable":
      case "newer-validated":
      case "newer":
        this.goToFlashing();
        return;
      case "error":
        void this.check();
        return;
      default:
        return;
    }
  }

  onSecondaryTap(): void {
    this.disposeProbe();
    const frame = Frame.topmost();
    if (frame?.canGoBack()) {
      frame.goBack();
      return;
    }
    frame?.navigate({
      moduleName: "phone-ui/pairing-page",
      context: { onboarding: true },
      clearHistory: true,
    });
  }

  /** Escape hatch when the check itself fails: flash as if stock firmware had been detected. */
  onInstallTap(): void {
    if (this._phase !== "error") return;
    this.goToFlashing();
  }

  /** Escape hatch when the check itself fails: continue as if compatible custom firmware had been detected. */
  onSkipTap(): void {
    if (this._phase !== "error") return;
    // Same path as a real "custom" classification, so the phone-side G2 fonts
    // still get extracted when they're missing.
    this.applyClassification("custom", "", { kind: "none" });
  }

  // --- probe flow ------------------------------------------------------------

  private async check(): Promise<void> {
    const generation = ++this.generation;
    if (!global.isAndroid && !global.isIOS) {
      this.toError(tr("Firmware checking is only available on Android."));
      return;
    }
    this.setPhase("checking");
    this.headline = tr("Checking Firmware");
    this.busy = true;
    this.status = tr("Connecting to your glasses to read their firmware version...");

    try {
      await ensureBlePermissions();
      if (generation !== this.generation) return;
      if (glassesTypeSetting.get() === "g1") {
        await this.checkG1(generation);
        return;
      }
      if (glassesTypeSetting.get() === "rayneo-io") {
        await this.checkIo(generation);
        return;
      }
      const stored = loadDeviceAddresses();
      if (!isValidMacAddress(stored.right)) {
        this.toError(tr("No glasses address is configured. Go back and set the device addresses."));
        return;
      }

      this.disposeProbe();
      const probe = new DeviceInfoProbe(stored.right, stored.left);
      this.probeInstance = probe;
      probe.onStateChange((state, detail) => this.reportProbeState(state, detail));

      const info = await probe.run();
      if (generation !== this.generation) return;
      this.probeInstance = null;

      const { kind, version, extension } = classifyOnboardingFirmware(info);
      this.applyClassification(kind, version, extension);
    } catch (error) {
      if (generation !== this.generation) return;
      this.toError(this.formatError(error));
    }
  }

  /**
   * What the arms advertise first, as that needs no connection or pairing. Only firmware from before it advertised its
   * version (0.5.66) has to be asked.
   */
  private async checkG1(generation: number): Promise<void> {
    this.status = tr("Listening for your glasses...");
    const scanner = new G1ArmScanner();
    this.probeInstance = { close: () => scanner.stop() };
    const stored = loadDeviceAddresses();
    const pair = await scanner.waitForPair({ serial: loadPairedGlassesIdentity()?.serial, left: stored.left, right: stored.right }, G1_LOCATE_MS);
    if (generation !== this.generation) return;
    this.probeInstance = null;
    if (!pair) {
      this.toError(trFormat("Couldn't hear both arms of your glasses. {0} Make sure no other app or phone is connected to them, then retry.", tr(G1_CASE_INSTRUCTIONS)));
      return;
    }
    saveG1Pair(pair);
    const advertised = g1StateFromAdvertising(pair, G1V0_IMAGE.version);
    if (advertised) {
      if (advertised.state === "current") this.applyClassification("custom", advertised.version, { kind: "none" });
      else if (advertised.state === "stock") this.showG1Install({ firmware: "stock" });
      else if (advertised.state === "safe-mode") this.showG1Install({ safeMode: true });
      else this.showG1Install({ version: advertised.version });
      return;
    }
    const arms: G1FlashResult[] = [];
    for (const side of ["left", "right"] as G1Side[]) {
      const flasher = new G1Flasher({ address: pair[side]!.address, side, firmwarePath: "", mode: "probe", connectWindowMs: G1_CHECK_CONNECT_MS });
      this.probeInstance = flasher;
      flasher.onState((state) => {
        if (generation !== this.generation) return;
        if (state === "pairing") {
          this.status = trFormat("Pairing with the {0} arm. If your phone asks, accept it. A G1 pairs only in its case, with the lid open. {1}", tr(side), tr(G1_CASE_DELAY_HINT));
        } else {
          this.status = trFormat("Checking the {0} arm...", tr(side));
        }
      });
      arms.push(await flasher.run());
      if (generation !== this.generation) return;
      this.disposeProbe();
    }
    const state = g1FirmwareState(arms, G1V0_IMAGE.version);
    if (state === "current") this.applyClassification("custom", arms[0]!.version ?? "", { kind: "none" });
    else this.showG1Install(state === "stock" ? { firmware: "stock" } : state === "safe-mode" ? { safeMode: true } : arms.find((arm) => arm.version) ?? {});
  }

  private showG1Install(found: G1FlashResult): void {
    this.busy = false;
    this.setPhase("flashable");
    if (found.firmware === "stock") {
      this.headline = tr("Ready to Install");
      this.status = trFormat("Your glasses run Even's firmware.\n\n{0}\n\n{1}", tr(G1_CASE_INSTRUCTIONS), g1InstallNotice());
    } else if (found.safeMode) {
      this.headline = tr("Firmware Needs Reinstalling");
      this.status = trFormat("An arm of your glasses is in safe mode: its firmware restarted repeatedly. Installing it again usually fixes this.\n\n{0}", tr(G1_CASE_INSTRUCTIONS));
    } else {
      this.headline = tr("Firmware Update Available");
      this.status = trFormat("Your glasses run Faceclaw's firmware {0}, and this version of Faceclaw comes with {1}.\n\n{2}", found.version ?? "", G1V0_IMAGE.version, tr(G1_CASE_INSTRUCTIONS));
    }
  }

  /** One link, one SoC: connect as the session does, read the OS version, and QUERY the custom firmware's link. */
  private async checkIo(generation: number): Promise<void> {
    const address = loadDeviceAddresses().right;
    if (!isValidMacAddress(address)) {
      this.toError(tr("No glasses address is configured. Go back and pair your RayNeo iO."));
      return;
    }
    const flasher = new RayNeoFlasher({ address, mode: "probe", connectWindowMs: IO_CHECK_CONNECT_MS });
    this.probeInstance = flasher;
    flasher.onState((state, detail) => {
      if (generation !== this.generation) return;
      if (state === "pairing") this.status = tr(detail);
      else if (state === "checking") this.status = tr("Reading the firmware version...");
    });
    const report = await flasher.run();
    if (generation !== this.generation) return;
    this.disposeProbe();
    const version = rayneoStockVersion(report.osVersion);
    const state = rayneoFirmwareState(report, REQUIRED_FACECLAW_FIRMWARE_VERSION, RAYNEO_FIRMWARE.cfwRevision);
    if (state === "current") {
      this.applyClassification("custom", version, { kind: "faceclaw", version: report.ident!.faceclawRevision });
      return;
    }
    this.showIoInstall(state, report, version);
  }

  private showIoInstall(state: RayNeoFirmwareState, report: RayNeoFirmwareReport, version: string): void {
    this.busy = false;
    this.setPhase("flashable");
    const battery = report.battery === null ? "" : report.battery < 50
      ? trFormat(" Their battery is at {0}%: charge them to at least 50% first.", report.battery)
      : trFormat(" Their battery is at {0}%.", report.battery);
    if (state === "stock") {
      this.headline = tr("Ready to Install");
      // 1.0.5.12 → 1.0.4.12 was accepted on hardware: the glasses ask for the version but don't refuse an older one.
      const older = version && version !== RAYNEO_FIRMWARE.stockVersion
        ? trFormat(" Faceclaw's firmware is built on RayNeo's {0}, so installing it also takes your glasses back to that version; RayNeo's app can update them again if you return to its firmware.", RAYNEO_FIRMWARE.stockVersion)
        : "";
      this.status = trFormat("Your glasses run RayNeo's firmware{0}.{1}{2}\n\n{3}", version ? ` ${version}` : "", older, battery, tr(RAYNEO_FLASH_INSTRUCTIONS));
    } else if (state === "update-available") {
      this.headline = tr("Firmware Update Available");
      const installed = rayneoCfwRevision(report.ident!);
      this.status = trFormat("Your glasses run {0} of Faceclaw's firmware; this version of Faceclaw has build {1}.{2}\n\n{3}", installed ? trFormat("build {0}", installed) : tr("an earlier build"), RAYNEO_FIRMWARE.cfwRevision, battery, tr(RAYNEO_FLASH_INSTRUCTIONS));
    } else if (state === "older-faceclaw") {
      this.headline = tr("Firmware Update Available");
      this.status = trFormat("Your glasses run Faceclaw's firmware revision {0}, and this version of Faceclaw needs revision {1}.{2}\n\n{3}", report.ident!.faceclawRevision, REQUIRED_FACECLAW_FIRMWARE_VERSION, battery, tr(RAYNEO_FLASH_INSTRUCTIONS));
    } else {
      this.headline = tr("Other Custom Firmware");
      this.status = trFormat("Your glasses run {0}. Faceclaw needs its own firmware; installing it replaces that one.{1}\n\n{2}", report.ident!.name || tr("other custom firmware"), battery, tr(RAYNEO_FLASH_INSTRUCTIONS));
    }
  }

  private reportProbeState(state: DeviceInfoState, detail: string): void {
    // The probe brings up the right lens, then the left, and pairs with each
    // in turn (they are separate Bluetooth devices with separate bonds).
    const lens = detail === "left" || detail === "right" ? trFormat("the {0} lens", tr(detail)) : tr("your glasses");
    if (state === "connecting") {
      this.status = trFormat("Connecting to {0}...", lens);
    } else if (state === "authenticating") {
      // First-time connections pair here; the OS may show a Bluetooth dialog.
      this.status = trFormat("Pairing with {0}... Each lens pairs separately; if your phone asks to pair, tap Pair.", lens);
    } else if (state === "querying") {
      this.status = tr("Reading the firmware version...");
    }
  }

  private applyClassification(kind: OnboardingFirmwareKind, version: string, extension: FirmwareExtension): void {
    this.busy = false;
    // `kind` is classifyOnboardingFirmware's OnboardingFirmwareKind ("custom" |
    // "older-faceclaw" | "other-custom" | "flashable-stock" | "newer-stock-unvalidated" |
    // "newer-stock-validated" | "unknown") -- NOT CheckPhase's shorter
    // "flashable"/"newer-validated"/"newer" (used below via setPhase for _phase/primaryLabel/etc).
    // The two types share two of four names, so a typo'd case label here type-checks
    // fine as long as `kind` stays plain `string`, but silently falls through to
    // `default` (the hard "couldn't read a firmware version" error) for every real
    // stock-firmware version, flashable or newer alike -- onboarding was unusable for
    // any device that ever reached this switch with an actual reported version.
    const firmware = () => describeFirmwareExtension(extension) + (version ? trFormat(", based on stock {0}", version) : "");
    switch (kind) {
      case "custom":
        if (!hasExtractedEvenHubFonts()) {
          void this.extractFontsForCustomFirmware(version, extension);
          break;
        }
        this.showCustomReady(version, extension, false);
        break;
      case "older-faceclaw":
        this.setPhase("flashable");
        this.headline = tr("Firmware Update Available");
        this.status =
          trFormat("Your glasses run {0}. This version of Faceclaw needs revision {1}. Tap Install Firmware to update it.", firmware(), REQUIRED_FACECLAW_FIRMWARE_VERSION) +
          "Tap Install Firmware to update it.";
        break;
      case "other-custom":
        this.setPhase("flashable");
        this.headline = tr("Other Custom Firmware");
        this.status =
          trFormat("Your glasses run {0}. Faceclaw needs its own custom firmware (revision {1}). Tap Install Firmware to replace the current firmware with it.", firmware(), REQUIRED_FACECLAW_FIRMWARE_VERSION) +
          "Tap Install Firmware to replace the current firmware with it.";
        break;
      case "flashable-stock":
        this.setPhase("flashable");
        this.headline = tr("Ready to Install");
        this.status =
          trFormat("Your glasses run stock firmware {0}. This is compatible \u2014 tap Install Firmware to flash Faceclaw's custom firmware.", version) +
          "Faceclaw's custom firmware.";
        break;
      case "newer-stock-validated":
        this.setPhase("newer-validated");
        this.headline = tr("Ready to Install");
        this.status =
          trFormat("Your glasses run stock firmware {0}, which is compatible. This version is newer than the {1} release Faceclaw's custom image is built from. You may not be able to use the official Even app without upgrading back to {2} first (the official Even app will perform that upgrade for you if you re-pair it).", version, BASE_STOCK_VERSION_TEXT, version);
        break;

      case "newer-stock-unvalidated":
        this.setPhase("newer");
        this.headline = tr("Unrecognized Firmware");
        this.status =
          trFormat("Your glasses run stock firmware {0}, which is newer than the {1} release Faceclaw's custom image is built from. Flashing may not work correctly and carries extra risk. You can proceed anyway, or go back.", version, BASE_STOCK_VERSION_TEXT);
        break;
      default:
        // "unknown" — connected but no version. Treat as a probe failure (hard block).
        this.toError(
          tr("Connected, but couldn't read a firmware version. Make sure the glasses are on and the Even app is disconnected, then retry."),
        );
        break;
    }
  }

  private async extractFontsForCustomFirmware(version: string, extension: FirmwareExtension): Promise<void> {
    const generation = this.generation;
    this.setPhase("fonts");
    this.headline = tr("Preparing G2 Fonts");
    this.busy = true;
    this.status =
      tr("Custom firmware is already installed, but its phone-side fonts are missing. Downloading the official firmware to extract them; your glasses will not be reflashed.");
    try {
      await downloadAndExtractEvenHubFonts((progress) => {
        if (generation === this.generation) this.reportFontProgress(progress);
      });
      if (generation !== this.generation) return;
      this.showCustomReady(version, extension, true);
    } catch (error) {
      if (generation !== this.generation) return;
      this.toError(
        trFormat("Custom firmware is installed, but the G2 fonts could not be prepared: {0}", this.formatError(error)),
        tr("Couldn't Prepare Fonts"),
      );
    }
  }

  private reportFontProgress(progress: FirmwareProgress): void {
    switch (progress.phase) {
      case "downloading":
        this.status = tr("Downloading the official firmware from Even's CDN...");
        break;
      case "verifying-base":
        this.status = tr("Verifying the downloaded firmware...");
        break;
      case "extracting-fonts":
        this.status = tr("Extracting the G2 fonts for EvenHub apps...");
        break;
      default:
        break;
    }
  }

  private showCustomReady(version: string, extension: FirmwareExtension, extractedFonts: boolean): void {
    this.busy = false;
    this.setPhase("custom");
    this.headline = extractedFonts ? tr("Fonts Ready") : tr("Custom Firmware Detected");
    const details = glassesTypeSetting.get() === "g1" ? [version].filter(Boolean) : [
      extension.kind === "faceclaw" ? trFormat("revision {0}", extension.version) : "",
      version ? trFormat("based on stock {0}", version) : "",
    ].filter(Boolean);
    this.status =
      trFormat("Your glasses already run Faceclaw's custom firmware{0}. {1}", details.length ? ` (${details.join(", ")})` : "", extractedFonts
        ? tr("The phone-side G2 fonts were extracted successfully. No flashing was needed \u2014 you're all set.")
        : tr("The phone-side G2 fonts are present. No flashing needed \u2014 you're all set."));
  }

  // --- terminal actions ------------------------------------------------------

  private goToFlashing(): void {
    this.disposeProbe();
    Frame.topmost()?.navigate({
      moduleName: "phone-ui/onboarding-flash-page",
      // This page already described the install; skip the flash page's
      // intro/"Connect & Confirm" step and connect immediately.
      context: { mode: "install", fromOnboarding: true, autoStart: true },
    });
  }

  private finish(): void {
    resumeAutoReconnect();
    setPreviewOnlyMode(false);
    setOnboardingCompleted(true);
    this.disposeProbe();
    finishOnboardingNavigation();
  }

  private toError(message: string, headline = tr("Couldn't Check Firmware")): void {
    this.disposeProbe();
    this.busy = false;
    this.status = message;
    this.setPhase("error");
    this.headline = headline;
  }

  private setPhase(phase: CheckPhase): void {
    if (this._phase !== phase) {
      this._phase = phase;
      this.notifyPropertyChange("phase", phase);
    }
    this.notifyPropertyChange("primaryLabel", this.primaryLabel);
    this.notifyPropertyChange("secondaryLabel", this.secondaryLabel);
    this.notifyPropertyChange("primaryVisibility", this.primaryVisibility);
    this.notifyPropertyChange("secondaryVisibility", this.secondaryVisibility);
    this.notifyPropertyChange("errorActionsVisibility", this.errorActionsVisibility);
  }

  dispose(): void { ++this.generation; this.disposeProbe(); }

  private disposeProbe(): void {
    if (this.probeInstance) {
      try {
        this.probeInstance.close();
      } catch {
        // ignore
      }
      this.probeInstance = null;
    }
  }

  private formatError(error: unknown): string {
    return tr(formatErrorMessage(error));
  }
}

function describeFirmwareExtension(extension: FirmwareExtension): string {
  switch (extension.kind) {
    case "faceclaw":
      return trFormat("Faceclaw firmware revision {0}", extension.version);
    case "legacy-faceclaw":
      return trFormat("an older Faceclaw firmware (reported \"{0}\")", extension.text);
    case "other":
      return trFormat("custom firmware from a different source (reported \"{0}\")", extension.text);
    default:
      return tr("stock firmware");
  }
}
