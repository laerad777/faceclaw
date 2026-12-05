/**
 * How a module that node tests build on their own (firmware-compat.ts,
 * glasses-display-state.ts) puts its text into words: the app passes the
 * Korean table's tr()/trFormat() (app/i18n/ko.ts), which those modules can't
 * import without the settings store; by default the English source is used
 * as written, its "{n}" slots filled in.
 */
export type Wording = {
  tr: (source: string) => string;
  trFormat: (source: string, ...values: (string | number)[]) => string;
};

export const AS_WRITTEN: Wording = {
  tr: (source) => source,
  trFormat: (source, ...values) => source.replace(/\{(\d+)\}/g, (slot, index: string) => {
    const value = values[Number(index)];
    return value === undefined ? slot : String(value);
  }),
};
