# Wear OS watch: strings extracted for translation

The watch remote (`wear/`, a separate Gradle project) had its screen copy
hardcoded in Kotlin. Every user-visible string now lives in
`wear/app/src/main/res/values/strings.xml` (English base) and the Kotlin
references it through `stringResource(...)` / `getString(...)`.

This file is the hand-off to the translation step (4-channel): **no
`values-ko` entries were added here**. Add each key below to
`wear/app/src/main/res/values-ko/strings.xml`; until then the watch falls back
to the English base.

- 89 keys covering 95 hardcoded literal sites.
- Keys shared by more than one screen: `status_locked`, `status_charging`,
  `status_connecting`, `status_disconnecting`, `status_disconnected` (pad line
  and status screen), `title_launcher` (pad line and app list), `status_phone`
  (list header and name fallback on the status screen).
- Locations are the `file:line` of the original literal **before** the
  extraction commit (`wear/app/src/main/kotlin/com/faceclaw/wear/...`).
- Placeholders are positional (`%1$s`, `%1$d`) and must stay in translated
  values; `%%` is a literal percent sign.

## Pad status line (`Common.kt`, shown on `RemoteScreen` and `AmbientScreen`)

| Key | English | Original location | Screen |
|---|---|---|---|
| `pad_no_phone` | No phone | `ui/Common.kt:77` | Pad status |
| `pad_install_on_phone` | Install Faceclaw on phone | `ui/Common.kt:78` | Pad status |
| `pad_open_on_phone` | Open Faceclaw on phone | `ui/Common.kt:79` | Pad status |
| `pad_waiting_for_phone` | Waiting for phone | `ui/Common.kt:80` | Pad status |
| `pad_watch_control_off` | Watch control off | `ui/Common.kt:81` | Pad status |
| `pad_silent_mode` | Silent mode | `ui/Common.kt:85` | Pad status |
| `status_locked` | Locked | `ui/Common.kt:86`; `ui/StatusScreen.kt:88` | Pad status, status screen |
| `pad_screen_off` | ●● Wake | `ui/Common.kt:87` | Pad status |
| `pad_listening` | Listening… | `ui/Common.kt:88` | Pad status |
| `title_launcher` | Launcher | `ui/Common.kt:89`; `ui/AppsScreen.kt:105` | Pad status, app list |
| `status_connecting` | Connecting… | `ui/Common.kt:91`; `ui/StatusScreen.kt:51` | Pad status, status screen |
| `status_disconnecting` | Disconnecting… | `ui/Common.kt:92`; `ui/StatusScreen.kt:52` | Pad status, status screen |
| `status_disconnected` | Disconnected | `ui/Common.kt:93`; `ui/StatusScreen.kt:53` | Pad status, status screen |
| `pad_charging_with_model` | Charging: %1$s %2$d%% | `ui/Common.kt:97` | Pad status (detail line) |
| `status_charging` | Charging | `ui/Common.kt:97`; `ui/StatusScreen.kt:49` | Pad status, status screen |
| `pad_case_level` | Case %1$d%% | `ui/Common.kt:106` | Pad status (detail line) |

The `●●` in `pad_screen_off` stands for the dark display; ` ⚡` appended to
`pad_case_level` is a language-neutral symbol and stays in Kotlin.

## Status screen (`StatusScreen.kt`)

| Key | English | Original location | Screen |
|---|---|---|---|
| `status_glasses` | Glasses | `ui/StatusScreen.kt:42` | Status, list header |
| `status_no_status` | No status yet | `ui/StatusScreen.kt:47` | Status, glasses chip |
| `status_connected` | Connected | `ui/StatusScreen.kt:50` | Status, glasses chip |
| `status_disconnect_action` | tap to disconnect | `ui/StatusScreen.kt:61` | Status, glasses chip |
| `status_connect_action` | tap to connect | `ui/StatusScreen.kt:61` | Status, glasses chip |
| `status_display_on` | Display on | `ui/StatusScreen.kt:74` | Status, display chip |
| `status_display_off` | Display off | `ui/StatusScreen.kt:74` | Status, display chip |
| `status_turn_off_action` | tap to turn off | `ui/StatusScreen.kt:75` | Status, display chip |
| `status_wake_action` | tap to wake | `ui/StatusScreen.kt:75` | Status, display chip |
| `status_unlocked` | Unlocked | `ui/StatusScreen.kt:88` | Status, lock chip |
| `status_unlock_from_phone` | unlock from the phone | `ui/StatusScreen.kt:92` | Status, lock chip |
| `status_unlock_action` | tap to unlock | `ui/StatusScreen.kt:93` | Status, lock chip |
| `status_lock_action` | tap to lock | `ui/StatusScreen.kt:94` | Status, lock chip |
| `status_on_screen` | On screen: %1$s | `ui/StatusScreen.kt:107` | Status, foreground chip |
| `status_open_sidebar` | tap to open the sidebar | `ui/StatusScreen.kt:108` | Status, foreground chip |
| `status_phone` | Phone | `ui/StatusScreen.kt:116,122` | Status, list header and name fallback |
| `status_no_phone_connected` | No phone connected | `ui/StatusScreen.kt:119` | Status, phone chip |
| `status_app_not_installed` | Faceclaw not installed | `ui/StatusScreen.kt:120` | Status, phone chip |
| `status_app_not_running` | Faceclaw not running | `ui/StatusScreen.kt:121` | Status, phone chip |
| `status_check_bluetooth` | check Bluetooth | `ui/StatusScreen.kt:125` | Status, phone chip |
| `status_install_action` | install it on the phone | `ui/StatusScreen.kt:126` | Status, phone chip |
| `status_open_action` | open it on the phone | `ui/StatusScreen.kt:127` | Status, phone chip |
| `status_phone_version` | Faceclaw v%1$s | `ui/StatusScreen.kt:128` | Status, phone chip |
| `status_refresh_action` | tap to refresh | `ui/StatusScreen.kt:129` | Status, phone chip |
| `status_watch_control_off` | Watch control is turned off in Faceclaw's Settings > Watch. | `ui/StatusScreen.kt:143` | Status, footnote |
| `status_watch_settings` | Watch settings | `ui/StatusScreen.kt:151` | Status, settings chip |

## Settings screen (`SettingsScreen.kt`)

| Key | English | Original location | Screen |
|---|---|---|---|
| `settings_touchpad` | Touchpad | `ui/SettingsScreen.kt:33` | Settings, header |
| `settings_vibrate` | Vibrate on input | `ui/SettingsScreen.kt:38` | Settings, toggle |
| `settings_keep_screen_on` | Keep screen on | `ui/SettingsScreen.kt:47` | Settings, toggle |
| `settings_keep_screen_on_detail` | while Faceclaw is in front | `ui/SettingsScreen.kt:48` | Settings, toggle detail |
| `settings_tip_taps` | Tip taps | `ui/SettingsScreen.kt:53` | Settings, header |
| `settings_finger_taps` | Fingertip taps (experimental) | `ui/SettingsScreen.kt:58` | Settings, toggle |
| `settings_finger_taps_detail` | finger to thumb: select / double = back | `ui/SettingsScreen.kt:59` | Settings, toggle detail |
| `settings_tap_sensitivity` | Tap sensitivity | `ui/SettingsScreen.kt:67` | Settings, chip |
| `settings_finger_taps_note` | Experimental: taps are read from the motion sensors while the pad is open, and ignored while the arm is moving. | `ui/SettingsScreen.kt:76` | Settings, footnote |
| `settings_crown` | Crown | `ui/SettingsScreen.kt:82` | Settings, header |
| `settings_sensitivity` | Sensitivity | `ui/SettingsScreen.kt:86` | Settings, crown chip |
| `settings_buttons` | Buttons | `ui/SettingsScreen.kt:92` | Settings, header |
| `settings_buttons_note` | Side button 1: tap = select, hold = long press.\nButton 2: back.\nButton 3: “Hey Even”. | `ui/SettingsScreen.kt:95` | Settings, footnote (three lines) |
| `settings_version` | Faceclaw watch v%1$s | `ui/SettingsScreen.kt:103` | Settings, footer |
| `sensitivity_low` | Low | `WatchPrefs.kt:9`; `FingerTapDetector.kt:18` | Settings, sensitivity values |
| `sensitivity_normal` | Normal | `WatchPrefs.kt:10`; `FingerTapDetector.kt:19` | Settings, sensitivity values |
| `sensitivity_high` | High | `WatchPrefs.kt:11`; `FingerTapDetector.kt:20` | Settings, sensitivity values |

`sensitivity_*` are shown through `CrownSensitivity.labelRes` /
`TapSensitivity.labelRes` (the enums now hold string resource ids).

## App list (`AppsScreen.kt`)

| Key | English | Original location | Screen |
|---|---|---|---|
| `apps_on_screen` | On screen | `ui/AppsScreen.kt:59` | Apps, header |
| `apps_also_open` | Also open | `ui/AppsScreen.kt:63` | Apps, header |
| `apps_no_list` | No app list yet | `ui/AppsScreen.kt:66` | Apps, header |
| `apps_launch` | Launch | `ui/AppsScreen.kt:66` | Apps, header |
| `apps_empty_hint` | Open Faceclaw on the phone and connect the glasses. | `ui/AppsScreen.kt:82` | Apps, footnote |
| `apps_takes_text` | takes typed text | `ui/AppsScreen.kt:106` | Apps, window row |
| `apps_close_window` | Close %1$s | `ui/AppsScreen.kt:122` | Apps, close button (accessibility) |

## Assistant screen (`AssistantScreen.kt`)

| Key | English | Original location | Screen |
|---|---|---|---|
| `assistant_ask_voice` | Ask by voice | `ui/AssistantScreen.kt:77` | Assistant, mic button (accessibility) |
| `assistant_ask_keyboard` | Ask by keyboard | `ui/AssistantScreen.kt:86` | Assistant, keyboard button (accessibility) |
| `assistant_thinking` | Thinking… | `ui/AssistantScreen.kt:92` | Assistant, phase label |
| `assistant_replying` | Replying… | `ui/AssistantScreen.kt:93` | Assistant, phase label |
| `assistant_error` | Error | `ui/AssistantScreen.kt:94` | Assistant, phase label |
| `assistant_reply` | Reply | `ui/AssistantScreen.kt:95` | Assistant, phase label |
| `assistant_ask_something` | Ask something | `ui/AssistantScreen.kt:96` | Assistant, idle label |
| `assistant_setup` | Set up the assistant in Faceclaw's Settings | `ui/AssistantScreen.kt:96` | Assistant, unavailable label |
| `assistant_wakeword` | “Hey Even” on glasses | `ui/AssistantScreen.kt:121` | Assistant, wakeword chip |
| `assistant_wakeword_detail` | uses the glasses mic | `ui/AssistantScreen.kt:122` | Assistant, wakeword chip detail |
| `assistant_cancel` | Cancel | `ui/AssistantScreen.kt:135` | Assistant, cancel chip |
| `assistant_dismiss` | Dismiss | `ui/AssistantScreen.kt:135` | Assistant, dismiss chip |

## Pad action buttons (`RemoteScreen.kt`, content descriptions)

| Key | English | Original location | Screen |
|---|---|---|---|
| `remote_action_assistant` | Assistant | `ui/RemoteScreen.kt:341` | Pad buttons (accessibility) |
| `remote_action_type` | Type into app | `ui/RemoteScreen.kt:342` | Pad buttons (accessibility) |
| `remote_action_apps` | Apps | `ui/RemoteScreen.kt:343` | Pad buttons (accessibility) |
| `remote_action_status` | Status and settings | `ui/RemoteScreen.kt:344` | Pad buttons (accessibility) |

## Notice pill (`PhoneLink.kt`)

| Key | English | Original location | Screen |
|---|---|---|---|
| `notice_no_phone` | No phone connected. | `PhoneLink.kt:233` | Notice pill |
| `notice_not_installed` | Faceclaw isn't installed on the phone. | `PhoneLink.kt:237` | Notice pill |
| `notice_no_reply` | No reply from the phone. | `PhoneLink.kt:249` | Notice pill |
| `notice_out_of_range` | The phone is out of range. | `PhoneLink.kt:256` | Notice pill |
| `notice_unreachable_code` | Couldn't reach the phone (%1$d). | `PhoneLink.kt:257` | Notice pill |
| `notice_unreachable` | Couldn't reach the phone. | `PhoneLink.kt:264` | Notice pill |
| `notice_refused` | The phone refused that. | `PhoneLink.kt:284` | Notice pill |

## Deliberately not extracted

None of these reach a screen as copy; they stay inline with a reason:

| Class | Example | Why |
|---|---|---|
| Log tags and messages | `Log.d(TAG, "send $path $body")` | Developer log, never shown |
| Protocol paths, keys, capability | `Protocol.PATH_INPUT`, `"json"`, `"faceclaw_phone"` | Wire format shared with the phone; see `wear/PROTOCOL.md` |
| Gesture / command wire values | `Gesture.CLICK.wire = "click"`, `Command.SIDEBAR = "sidebar"` | Sent to the phone, not displayed |
| Phase identifiers | `"thinking"`, `"streaming"`, `"idle"` | Compared against the phone's state, not rendered |
| Preference keys / app IDs | `"keepScreenOn"`, `"launcher"` | Storage and lookup keys |
| Route names | `Routes.REMOTE = "remote"` | Navigation identifiers |
| Clock patterns | `"HH:mm"`, `"h:mm"` | `SimpleDateFormat` patterns, locale-aware already |
| Symbols | `" ⚡"` suffix on the case line | Language-neutral decoration |
| Remote-input key | `"faceclaw_text"` | `RemoteInput` result key |
