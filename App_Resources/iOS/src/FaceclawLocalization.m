#import "FaceclawLocalization.h"

// The UI language setting and its English value; keep in sync with UI_LANGUAGE_KEY
// and UiLanguage in app/i18n/ko.ts (NativeScript's ApplicationSettings stores it in
// the standard user defaults under the same key) and with faceclawLocalized() in
// FaceclawLocalization.swift, the same lookup for the Swift sources. Unset means
// Korean, as there.
static NSString *const FaceclawUiLanguageKey = @"ui.language";
static NSString *const FaceclawEnglish = @"en";
/** ko.lproj/FaceclawNative.strings: English sentence = Korean. */
static NSString *const FaceclawNativeTable = @"FaceclawNative";
static NSString *const FaceclawKoreanLocalization = @"ko";

NSString *FaceclawLocalized(NSString *english) {
    if ([[NSUserDefaults.standardUserDefaults stringForKey:FaceclawUiLanguageKey] isEqualToString:FaceclawEnglish]) return english;
    static NSDictionary<NSString *, NSString *> *korean;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        // Read the Korean table whatever the iPhone's own language is.
        NSString *path = [NSBundle.mainBundle pathForResource:FaceclawNativeTable ofType:@"strings"
                                                  inDirectory:nil forLocalization:FaceclawKoreanLocalization];
        korean = (path ? [NSDictionary dictionaryWithContentsOfFile:path] : nil) ?: @{};
    });
    return korean[english] ?: english;
}
