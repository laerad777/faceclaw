import { finishOnboardingNavigation } from "./onboarding-navigation";
import { Application, EventData, Frame, Observable, View } from "@nativescript/core";

import { ensureBlePermissions } from "../native/ble-permissions";
import { loadDeviceAddresses, loadPairedGlassesIdentity, saveDeviceAddresses, savePairedGlassesIdentity } from "../g2/device-addresses";
import { formatErrorMessage } from "../util/format-error";
import {
  colorwayLabel,
  DEFAULT_STALE_AFTER_MS,
  DiscoveryAggregator,
  glassesRow,
  nearestCandidateId,
  rayneoRow,
  ringRow,
  type GlassesPairCandidate,
  type PairingRowPresentation,
  type RayNeoCandidate,
  type RingCandidate,
} from "../g2/pairing-candidates";
import { glassesTypeSetting, type GlassesType } from "../ui/dashboard-settings";
import { DeviceDiscoveryBridge } from "../native/device-discovery";
import { hasCompletedOnboarding, ownsRing, setPreviewOnlyMode } from "./onboarding-state";
import { tr, trFormat } from "../i18n/ko";

/** One Repeater row: the presentation plus the display-only fields the XML binds. */
export type PairingRowItem = PairingRowPresentation & {
  rowClass: string;
  swatchVisibility: "visible" | "collapse";
  colorwayLabel: string;
  badgeVisibility: "visible" | "collapse";
  variantVisibility: "visible" | "collapse";
  proximityLine: string;
  proximityClass: string;
  armsVisibility: "visible" | "collapse";
  warningVisibility: "visible" | "collapse";
  chevron: string;
  /**
   * Tap handler carried on the row itself. The Repeater assigns a row's
   * bindingContext before attaching it to the tree, so a `$parents['Page']`
   * binding cannot resolve on first bind and logs an error every refresh;
   * binding `tap="{{ onRowTap }}"` against the item avoids the walk entirely.
   */
  onRowTap: (args: EventData) => void;
};

const REFRESH_INTERVAL_MS = 500;
const NO_RESULTS_HINT_AFTER_MS = 10_000;

const PAIRING_COPY = { tr, trFormat };

const SETUP_GLASSES_NAME: Record<GlassesType, string> = {
  g1: "G1 glasses",
  g2: "G2 glasses",
  "rayneo-io": "RayNeo iO",
};

/**
 * Live pairing scan. Streams advertisements into a `DiscoveryAggregator`,
 * re-renders the pair/ring lists at a calm cadence, and saves the chosen
 * addresses plus the decoded identity when the user continues.
 *
 * Selection is always a deliberate tap (no auto-select on a single result):
 * a strong signal is a hint, not consent.
 */
export class PairingViewModel extends Observable {
  private readonly onboarding: boolean;
  private readonly aggregator = new DiscoveryAggregator();
  private discovery: DeviceDiscoveryBridge | null = null;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private startedAtMs = 0;
  private advertisementCount = 0;
  private scanFailure = "";

  private _scanning = false;
  private _status = "";
  private _glassesRows: PairingRowItem[] = [];
  private _ringRows: PairingRowItem[] = [];
  private selectedPair: GlassesPairCandidate | null = null;
  private selectedRing: RingCandidate | null = null;
  /** A RayNeo iO instead of a G2 pair (the two are exclusive; either takes a ring). */
  private selectedIo: RayNeoCandidate | null = null;
  private readonly previouslyPairedSerial: string | null;
  private readonly previouslyPairedRing: string;
  /**
   * The glasses chosen on the Your Devices page, during first-run setup. Null
   * otherwise: the main menu's "Pair glasses" also comes here with onboarding
   * set, to pair whatever you've got now, so it offers everything. Only the
   * wording follows this; any glasses heard are still listed, so a wrong choice
   * can't strand anyone.
   */
  private readonly setupGlasses: GlassesType | null;
  private readonly showRings: boolean;

  constructor(options?: { onboarding?: boolean }) {
    super();
    this.onboarding = options?.onboarding ?? false;
    this.setupGlasses = this.onboarding && !hasCompletedOnboarding() ? glassesTypeSetting.get() : null;
    this.showRings = !this.setupGlasses || ownsRing();
    this.previouslyPairedSerial = loadPairedGlassesIdentity()?.serial ?? null;
    this.previouslyPairedRing = loadDeviceAddresses().ring;
    // A backgrounded phone (Home, screen lock, a call) must not keep the
    // low-latency scan and the refresh timer burning; pick both back up when
    // the app returns.
    Application.on(Application.suspendEvent, this.onAppSuspend);
    Application.on(Application.resumeEvent, this.onAppResume);
  }

  // --- lifecycle -------------------------------------------------------------

  private resumeScanAfterSuspend = false;
  private scanGeneration = 0;

  private readonly onAppSuspend = (): void => {
    if (this._scanning) {
      this.resumeScanAfterSuspend = true;
      this.stop();
    }
  };

  private readonly onAppResume = (): void => {
    if (this.resumeScanAfterSuspend) {
      this.resumeScanAfterSuspend = false;
      void this.start();
    }
  };

  /** Final teardown when the page is left for good (not a detour to manual entry). */
  dispose(): void {
    this.stop();
    Application.off(Application.suspendEvent, this.onAppSuspend);
    Application.off(Application.resumeEvent, this.onAppResume);
  }

  async start(): Promise<void> {
    if (this._scanning) return;
    // A saved selection can be revisited from the firmware check page.
    Application.off(Application.suspendEvent, this.onAppSuspend);
    Application.off(Application.resumeEvent, this.onAppResume);
    Application.on(Application.suspendEvent, this.onAppSuspend);
    Application.on(Application.resumeEvent, this.onAppResume);
    const generation = ++this.scanGeneration;
    if (!global.isAndroid && !global.isIOS) {
      this.status = tr("Pairing is only available on Android.");
      return;
    }
    try {
      await ensureBlePermissions();
      if (generation !== this.scanGeneration) return;
    } catch (error) {
      this.status = this.formatError(error);
      return;
    }
    try {
      this.discovery ??= new DeviceDiscoveryBridge();
    } catch (error) {
      this.status = this.formatError(error);
      return;
    }
    if (!this.discovery.bluetoothEnabled) {
      this.status = tr("Bluetooth is off. Turn it on, then tap Scan.");
      return;
    }
    this.scanFailure = "";
    this.startedAtMs = Date.now();
    const started = this.discovery.startScan({
      onAdvertisement: (raw) => {
        if (this.aggregator.ingest(raw)) this.advertisementCount += 1;
      },
      onScanFailed: (_code, message) => {
        this.scanFailure = message;
        this.scanning = false;
        this.refresh();
      },
    });
    if (!started) {
      this.status = tr("Could not start the Bluetooth scan. Check that Bluetooth is on.");
      return;
    }
    // Bonded arms show up immediately (no signal) and gain a serial once heard.
    this.discovery.emitBondedDevices();
    this.scanning = true;
    this.refreshTimer ??= setInterval(() => this.refresh(), REFRESH_INTERVAL_MS);
    this.refresh();
  }

  stop(): void {
    ++this.scanGeneration;
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.discovery?.stopScan();
    this.scanning = false;
    this.refresh();
  }

  // --- observable properties -------------------------------------------------

  get actionBarHidden(): boolean {
    return this.onboarding;
  }

  get headline(): string {
    return this.onboarding ? tr("Pair Your Glasses") : tr("Pair Glasses");
  }

  get instructions(): string {
    if (this.setupGlasses) {
      const name = tr(SETUP_GLASSES_NAME[this.setupGlasses]);
      const ready = this.setupGlasses === "g1"
        ? tr("Put the glasses in their case with the lid open")
        : tr("Wear the glasses or take them out of the case");
      return trFormat("Select your {0}{1} below. {2}, and keep them near your phone. If they are not detected, make sure no other apps are connected.", name, this.showRings ? tr(" and your R1 ring") : "", ready);
    }
    return (
      tr("Select your G2 or G1 glasses or RayNeo iO, and your R1 ring if you have one, below. Wear the glasses or take them out of the case (a G1 pairs only in its case, with the lid open), and keep the glasses and phone nearby. If your glasses are not detected, make sure no other apps are connected.")
    );
  }

  get scanning(): boolean {
    return this._scanning;
  }

  set scanning(value: boolean) {
    if (this._scanning === value) return;
    this._scanning = value;
    this.notifyPropertyChange("scanning", value);
    this.notifyPropertyChange("scanningVisibility", this.scanningVisibility);
    this.notifyPropertyChange("scanToggleLabel", this.scanToggleLabel);
  }

  get scanningVisibility(): "visible" | "collapse" {
    return this._scanning ? "visible" : "collapse";
  }

  get scanToggleLabel(): string {
    return this._scanning ? tr("Pause scan") : tr("Scan again");
  }

  get status(): string {
    return this._status;
  }

  set status(value: string) {
    if (this._status === value) return;
    this._status = value;
    this.notifyPropertyChange("status", value);
  }

  get glassesRows(): PairingRowItem[] {
    return this._glassesRows;
  }

  get ringRows(): PairingRowItem[] {
    return this._ringRows;
  }

  get emptyGlassesVisibility(): "visible" | "collapse" {
    return this._glassesRows.length ? "collapse" : "visible";
  }

  get emptyGlassesMessage(): string {
    if (this.scanFailure) return trFormat("Scan failed: {0}", tr(this.scanFailure));
    if (!this._scanning) return tr("Scan paused. Tap Scan again to look for glasses.");
    const elapsed = Date.now() - this.startedAtMs;
    if (elapsed < NO_RESULTS_HINT_AFTER_MS) return tr("Listening for glasses\u2026");
    return (
      trFormat("No glasses heard yet. Make sure they are {0} and not connected to another app. On Android 11 and older, Location must also be switched on for Bluetooth scanning to return results.", this.setupGlasses === "g1" ? tr("in their case with the lid open") : tr("out of the case"))
    );
  }

  get ringSectionVisibility(): "visible" | "collapse" {
    return this.showRings ? "visible" : "collapse";
  }

  get emptyRingVisibility(): "visible" | "collapse" {
    return this._ringRows.length ? "collapse" : "visible";
  }

  get emptyRingMessage(): string {
    return this._scanning ? tr("No ring heard yet. Tap the ring to wake it if you have one.") : "";
  }

  get selectionVisibility(): "visible" | "collapse" {
    return this.selectedPair || this.selectedRing || this.selectedIo ? "visible" : "collapse";
  }

  get selectionSummary(): string {
    const parts: string[] = [];
    if (this.selectedIo) {
      parts.push(trFormat("RayNeo iO \u00b7 {0} \u00b7 {1}", this.selectedIo.advertisement.name, this.selectedIo.advertisement.address));
    }
    if (this.selectedPair) {
      const identity = this.selectedPair.identity;
      const label = identity ? identity.productName + (identity.colorway
        ? trFormat(" \u00b7 {0}", tr(colorwayLabel(identity.colorway))) : "")
        : this.selectedPair.g1Firmware ? "Even Realities G1" : "Even Realities G2";
      parts.push(
        trFormat("{0} \u00b7 serial {1}\nLeft {2} \u00b7 Right {3}", label, this.selectedPair.serial ?? tr("unknown"), this.selectedPair.left?.address ?? "?", this.selectedPair.right?.address ?? "?"),
      );
    }
    if (this.selectedRing) {
      parts.push(trFormat("Ring {0} \u00b7 {1}", this.selectedRing.advertisement.name, this.selectedRing.advertisement.address));
    }
    return parts.join("\n");
  }

  get primaryLabel(): string {
    return this.onboarding ? tr("Continue") : tr("Save");
  }

  get primaryEnabled(): boolean {
    return !!this.selectedPair || !!this.selectedIo || (!this.onboarding && !!this.selectedRing);
  }

  get secondaryLabel(): string {
    return this.onboarding ? tr("Back") : tr("Cancel");
  }

  // --- actions ---------------------------------------------------------------

  // Arrow property: NativeScript fires XML event handlers with `this` bound to the
  // tapped view's bindingContext (the row item), not the view model.
  readonly onRowTap = (args: EventData): void => {
    const row = (args.object as View).bindingContext as PairingRowItem | undefined;
    if (!row) return;
    if (row.kind === "rayneo-io") {
      const io = this.aggregator.rayneos().find((candidate) => candidate.id === row.id) ?? null;
      this.selectedIo = this.selectedIo?.id === io?.id ? null : io;
      if (this.selectedIo) this.selectedPair = null;
    } else if (row.kind === "glasses") {
      const pair = this.aggregator.pairs().find((candidate) => candidate.id === row.id) ?? null;
      if (!pair) return;
      if (!row.canSelect) {
        this.status = row.warning || trFormat("{0}: {1}. Both arms must be heard before pairing.", row.modelTitle, row.armsSummary);
        return;
      }
      this.selectedPair = this.selectedPair?.id === pair.id ? null : pair;
      if (this.selectedPair) this.selectedIo = null;
    } else {
      const ring = this.aggregator.rings().find((candidate) => candidate.id === row.id) ?? null;
      this.selectedRing = this.selectedRing?.id === ring?.id ? null : ring;
    }
    this.refresh();
  };

  onPrimaryTap(): void {
    const io = this.selectedIo;
    const pair = this.selectedPair;
    const ring = this.selectedRing;
    const existing = loadDeviceAddresses();
    // Glasses saved without a ring selected keep the ring paired before.
    const ringAddress = ring?.advertisement.address ?? existing.ring;
    const ringName = ring?.advertisement.name ??
      (ringAddress === existing.ring ? (loadPairedGlassesIdentity()?.ringName ?? "") : "");
    if (io) {
      // One link: the same address stands for both arms. The iO can't relay a
      // ring, so the session connects to it directly (Direct ring mode).
      const address = io.advertisement.address;
      saveDeviceAddresses({ right: address, left: address, ring: ringAddress });
      glassesTypeSetting.set("rayneo-io");
      savePairedGlassesIdentity({
        serial: io.advertisement.embeddedMac ?? address,
        leftName: io.advertisement.name,
        rightName: io.advertisement.name,
        leftAddress: address,
        rightAddress: address,
        ringName,
        ringAddress,
        pairedAtMs: Date.now(),
      });
      this.dispose();
      if (this.onboarding) {
        // Onboarding checks the iO's firmware next, and installs Faceclaw's if it isn't there.
        setPreviewOnlyMode(false);
        Frame.topmost()?.navigate({ moduleName: "phone-ui/onboarding-firmware-check-page" });
        return;
      }
      // The session reports incompatible firmware if the iO lacks Faceclaw's build.
      finishOnboardingNavigation();
      return;
    }
    if (!pair && !ring) return;
    // refresh() drops a selection whose pair regressed below complete, but the
    // tap can race a prune: never fall back to previously stored addresses for
    // a missing arm — that silently welds together arms of two different pairs.
    if (pair && (!pair.left || !pair.right)) return;
    const addresses = {
      right: pair ? pair.right!.address : existing.right,
      left: pair ? pair.left!.address : existing.left,
      ring: ringAddress,
    };
    saveDeviceAddresses(addresses);
    if (pair) glassesTypeSetting.set(pair.g1Firmware ? "g1" : "g2");
    if (pair) {
      savePairedGlassesIdentity({
        serial: pair.serial ?? "",
        leftName: pair.left!.name,
        rightName: pair.right!.name,
        leftAddress: pair.left!.address,
        rightAddress: pair.right!.address,
        ringName,
        ringAddress,
        pairedAtMs: Date.now(),
      });
    } else if (ring) {
      // Replacing just the ring: keep the stored glasses identity current so
      // the config page doesn't keep naming the old ring.
      const identity = loadPairedGlassesIdentity();
      if (identity) {
        savePairedGlassesIdentity({
          ...identity,
          ringName: ring.advertisement.name,
          ringAddress: ring.advertisement.address,
        });
      }
    }
    this.dispose();
    if (this.onboarding) setPreviewOnlyMode(false);
    // Onboarding checks the glasses' firmware next. So does choosing a G1 from anywhere: it may run Even's firmware,
    // and whether it does is known without connecting.
    if (this.onboarding || pair?.g1Firmware) {
      Frame.topmost()?.navigate({ moduleName: "phone-ui/onboarding-firmware-check-page" });
      return;
    }
    finishOnboardingNavigation();
  }

  onSecondaryTap(): void {
    this.dispose();
    const frame = Frame.topmost();
    if (frame?.canGoBack()) {
      frame.goBack();
      return;
    }
    frame?.navigate({
      moduleName: this.onboarding ? "phone-ui/onboarding-unpair-page" : "phone-ui/main-page",
      clearHistory: true,
    });
  }

  onManualTap(): void {
    this.stop();
    Frame.topmost()?.navigate({
      moduleName: "phone-ui/config-page",
      context: { onboarding: this.onboarding },
    });
  }

  onScanToggleTap(): void {
    if (this._scanning) {
      this.stop();
      return;
    }
    this.aggregator.clear();
    this.advertisementCount = 0;
    void this.start();
  }

  // --- rendering -------------------------------------------------------------

  private refresh(): void {
    this.aggregator.prune(Date.now(), DEFAULT_STALE_AFTER_MS);
    const pairs = this.aggregator.pairs(PAIRING_COPY);
    const rings = this.showRings ? this.aggregator.rings() : [];
    const rayneos = this.aggregator.rayneos();
    if (this.selectedIo) {
      this.selectedIo = rayneos.find((candidate) => candidate.id === this.selectedIo!.id) ?? null;
    }

    // Keep the selection pointing at live data (addresses can only change if a
    // side was replaced); drop it if the pair disappeared — or if it degraded
    // below complete (an arm went back in the case), so Save can never write a
    // one-armed selection padded with stale addresses.
    if (this.selectedPair) {
      const live = pairs.find((pair) => pair.id === this.selectedPair!.id) ?? null;
      this.selectedPair = live?.completeness === "complete" ? live : null;
    }
    if (this.selectedRing) {
      this.selectedRing = rings.find((ring) => ring.id === this.selectedRing!.id) ?? null;
    }

    const nearestPair = nearestCandidateId(pairs);
    const nearestRing = nearestCandidateId(rings);
    const pairedAddress = glassesTypeSetting.get() === "rayneo-io" ? loadDeviceAddresses().right : "";
    const nearestIo = nearestCandidateId(rayneos);
    this._glassesRows = [
      ...rayneos.map((candidate) =>
        toRowItem(
          rayneoRow(candidate, { pairedAddress, nearestId: nearestIo }, PAIRING_COPY),
          this.selectedIo?.id === candidate.id,
          this.onRowTap,
        ),
      ),
      ...pairs.map((pair) =>
        toRowItem(
          glassesRow(pair, { pairedSerial: this.previouslyPairedSerial, nearestId: nearestPair }, PAIRING_COPY),
          this.selectedPair?.id === pair.id,
          this.onRowTap,
        ),
      ),
    ];
    this._ringRows = rings.map((ring) =>
      toRowItem(
        ringRow(ring, { pairedRingAddress: this.previouslyPairedRing, nearestId: nearestRing }, PAIRING_COPY),
        this.selectedRing?.id === ring.id,
        this.onRowTap,
      ),
    );

    if (this.scanFailure) {
      this.status = trFormat("Scan failed: {0}", tr(this.scanFailure));
    } else if (!this._scanning) {
      this.status = tr("Scan paused.");
    } else {
      this.status = tr("Scanning\u2026");
    }

    for (const property of [
      "glassesRows",
      "ringRows",
      "emptyGlassesVisibility",
      "emptyGlassesMessage",
      "emptyRingVisibility",
      "emptyRingMessage",
      "selectionVisibility",
      "selectionSummary",
      "primaryEnabled",
    ] as const) {
      this.notifyPropertyChange(property, this[property]);
    }
  }

  private formatError(error: unknown): string {
    return tr(formatErrorMessage(error));
  }
}

function toRowItem(row: PairingRowPresentation, selected: boolean, onRowTap: (args: EventData) => void): PairingRowItem {
  const classes = ["pairing-row"];
  if (selected) classes.push("pairing-row-selected");
  if (!row.canSelect) classes.push("pairing-row-incomplete");
  return {
    ...row,
    rowClass: classes.join(" "),
    // The swatch is redundant when the variant photo already shows the finish.
    swatchVisibility: row.swatchHex && !row.hasVariantImage ? "visible" : "collapse",
    colorwayLabel: tr(colorwayLabel(row.colorway)),
    badgeVisibility: row.badge ? "visible" : "collapse",
    variantVisibility: row.variantSummary ? "visible" : "collapse",
    proximityLine: row.proximityGlyph,
    proximityClass: row.zone === "immediate" ? "pairing-proximity pairing-proximity-immediate" : "pairing-proximity",
    armsVisibility: row.armsSummary ? "visible" : "collapse",
    warningVisibility: row.warning ? "visible" : "collapse",
    chevron: selected ? "✓" : row.canSelect ? "›" : "…",
    onRowTap,
  };
}
