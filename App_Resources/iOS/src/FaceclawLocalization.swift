import Foundation

// The UI language setting and its English value; keep in sync with FaceclawLocalization.m
// and with UI_LANGUAGE_KEY and UiLanguage in app/i18n/ko.ts. Unset means Korean, as there.
private let faceclawUiLanguageKey = "ui.language"
private let faceclawEnglish = "en"
/// ko.lproj/FaceclawNative.strings, shared with FaceclawLocalized() in FaceclawLocalization.m.
private let faceclawNativeTable = "FaceclawNative"
private let faceclawKoreanLocalization = "ko"

/// Korean of FaceclawNative.strings, read whatever the iPhone's own language is.
private let faceclawKorean: [String: String] = {
    guard let path = Bundle.main.path(forResource: faceclawNativeTable, ofType: "strings",
                                      inDirectory: nil, forLocalization: faceclawKoreanLocalization),
          let table = NSDictionary(contentsOfFile: path) as? [String: String] else { return [:] }
    return table
}()

/// FaceclawLocalized() (FaceclawLocalization.h) for the Swift sources, which the
/// app target's bridging header does not reach: `english` itself when the app's
/// "ui.language" setting is "en", else its Korean from the same table (`english`
/// where that has none). A format string stays a format string, its specifiers
/// in order, for String(format:).
func faceclawLocalized(_ english: String) -> String {
    if UserDefaults.standard.string(forKey: faceclawUiLanguageKey) == faceclawEnglish { return english }
    return faceclawKorean[english] ?? english
}
