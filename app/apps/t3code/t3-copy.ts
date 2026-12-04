/** Keep T3's data and transport helpers usable without a native settings store. */
export type T3Copy = {
  tr: (source: string) => string;
  trFormat: (source: string, ...values: (string | number)[]) => string;
  uiLanguage?: () => string;
};

export const ENGLISH_T3_COPY: T3Copy = {
  tr: (source) => source,
  trFormat: (source, ...values) => source.replace(/\{(\d+)\}/g, (slot, index: string) => String(values[Number(index)] ?? slot)),
};
