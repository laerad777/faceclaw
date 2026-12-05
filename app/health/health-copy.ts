export type HealthCopy = {
  tr: (source: string) => string;
  trFormat: (source: string, ...values: (string | number)[]) => string;
  shortDate?: (ms: number) => string;
};

/** The pure chart renderers also run under Node without the app's settings store. */
export const ENGLISH_HEALTH_COPY: HealthCopy = {
  tr: (source) => source,
  trFormat: (source, ...values) => source.replace(/\{(\d+)\}/g, (slot, index: string) => String(values[Number(index)] ?? slot)),
};
