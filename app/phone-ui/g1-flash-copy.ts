/** The G1 install/uninstall notices, with Even's restore version filled in and the wording in the UI language. */
import { EVEN_G1_RESTORE } from "../g1/even-firmware";
import { trFormat } from "../i18n/ko";

export function g1InstallNotice(): string {
  return trFormat(
    "This replaces the firmware on both arms, about two minutes each. Faceclaw can put Even's firmware back later, but as version {0}, which may not be the version you have now. Installing custom firmware is not covered by warranty.",
    EVEN_G1_RESTORE.version,
  );
}

export function g1UninstallNotice(): string {
  return trFormat(
    "This puts Even's official firmware {0} back on both arms, Bluetooth controller included, a few minutes each. It may not be the version they came with. Afterwards they work with Even's app again, and not with Faceclaw until you install its firmware again.",
    EVEN_G1_RESTORE.version,
  );
}
