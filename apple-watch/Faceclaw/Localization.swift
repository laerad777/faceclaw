import Foundation

/**
 The watch UI's copy lives in en.lproj and ko.lproj Localizable.strings. The
 English string is the key, so a missing Korean entry falls back to English:
 `L("Open Faceclaw on phone")`. Strings with values use positional specifiers
 in both languages (`%1$@`, `%2$d`) so Korean can put them in its own order;
 `Lf("Charging: %1$@ %2$d%%", model, battery)`.
 */
func L(_ key: String) -> String {
    NSLocalizedString(key, tableName: nil, bundle: .main, value: key, comment: "")
}

/** L() for a format string with positional specifiers, filled with `arguments`. */
func Lf(_ format: String, _ arguments: CVarArg...) -> String {
    String(format: L(format), arguments: arguments)
}
