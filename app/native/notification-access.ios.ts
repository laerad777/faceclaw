import { iosNotificationState, iosNotificationMessage } from './notification-icons.ios'
export function isNotificationListenerEnabled(): boolean { return iosNotificationState() === 'ready' }
export function requestNotificationListenerAccess(): void { /* iOS exposes no deep link to this Bluetooth setting. */ }
export function notificationEmptyMessage(): string { return iosNotificationMessage() }
export type NotificationListenerState = "connected" | "no-access" | "connecting" | "stuck"
// ANCS has no access to grant: until the relay is ready it is connecting (or retrying on its own).
export function notificationListenerState(): NotificationListenerState { return isNotificationListenerEnabled() ? "connected" : "connecting" }
export function watchNotificationListenerBinding(): void { /* ANCS has no listener binding to watch. */ }
