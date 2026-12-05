/**
 * The maths engine's copy in the app's language. The engine stays free of the
 * settings store (the tests run it under plain Node), so the calculator hands
 * it app/i18n/ko.ts's tr() through setTranslator() when it loads; until then
 * every source reads as written. The Korean is in app/i18n/ko-parts/calculator.ts.
 */
export type Translator = (source: string) => string;

let translate: Translator = (source) => source;

export function setTranslator(translator: Translator): void {
  translate = translator;
}

/** English source to the active language. */
export function tr(source: string): string {
  return translate(source);
}

/** tr() for a source with numbered slots ("{0}"), each replaced by its value. */
export function trFormat(source: string, ...values: (string | number)[]): string {
  return translate(source).replace(/\{(\d+)\}/g, (slot, index: string) => {
    const value = values[Number(index)];
    return value === undefined ? slot : String(value);
  });
}
