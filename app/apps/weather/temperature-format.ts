import { temperatureUnitSetting } from "../../ui/dashboard-settings";
import { trFormat } from "../../i18n/ko";

/**
 * A temperature (weather data is kept in Fahrenheit) in the unit chosen in
 * Settings > Customization > Temperature unit, rounded: "72°F" / "22°C", or
 * "72°" without the unit letter.
 */
export function formatTemperature(fahrenheit: number, withUnit = true): string {
  const celsius = temperatureUnitSetting.get() === "celsius";
  const value = Math.round(celsius ? (fahrenheit - 32) * 5 / 9 : fahrenheit);
  return withUnit ? trFormat(celsius ? "{0}°C" : "{0}°F", value) : trFormat("{0}°", value);
}

/** The widest temperature the forecast's column is sized for. */
export function widestTemperatureSample(): string {
  return temperatureUnitSetting.get() === "celsius" ? trFormat("{0}°C", -20) : trFormat("{0}°F", 100);
}
