#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/**
 * A sentence the native code shows (or hands to the app to show), in the
 * app's UI language: `english` itself when the "ui.language" setting is
 * "en", else its Korean from ko.lproj/FaceclawNative.strings (`english`
 * where that has none). The language is the app's own setting, the one
 * app/i18n/ko.ts reads, not the iPhone's, so the native sentences switch
 * with everything else. A format string stays a format string: the Korean
 * keeps its specifiers, in order.
 */
FOUNDATION_EXPORT NSString *FaceclawLocalized(NSString *english) NS_FORMAT_ARGUMENT(1);

NS_ASSUME_NONNULL_END
