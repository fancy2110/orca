// Type surface for the Harmony expo-notifications shim. The app's bare `expo-notifications`
// imports still resolve to the upstream package types under tsc (the metro alias is bundler-only);
// this declaration covers the direct shim imports in src/platform/harmony-shims tests.

export type HarmonyNotificationPermissionResponse = {
  status: string
  expires: string
  granted: boolean
  canAskAgain: boolean
  allowsFullScreenIntent?: boolean
}

export type HarmonyPresentedNotification = {
  request: {
    identifier: string
    content: {
      title: string | null
      body: string | null
      data: Record<string, unknown> | null
    }
    trigger: null
  }
}

export type HarmonyScheduleRequest = {
  identifier?: string
  content?: {
    title?: string
    body?: string
    data?: unknown
    sound?: string | boolean
  }
  trigger?: unknown
}

export const DEFAULT_ACTION_IDENTIFIER: string

export const AndroidImportance: {
  UNKNOWN: number
  NONE: number
  MIN: number
  LOW: number
  DEFAULT: number
  HIGH: number
  MAX: number
}

export function getPermissionsAsync(): Promise<HarmonyNotificationPermissionResponse>
export function requestPermissionsAsync(): Promise<HarmonyNotificationPermissionResponse>

export function scheduleNotificationAsync(request: HarmonyScheduleRequest): Promise<string>

export function getPresentedNotificationsAsync(): Promise<HarmonyPresentedNotification[]>
export function dismissNotificationAsync(identifier: string): Promise<void>
export function dismissAllNotificationsAsync(): Promise<void>

export function setNotificationChannelAsync(channelId: string, channel: unknown): Promise<null>
export function getNotificationChannelAsync(channelId: string): Promise<null>
export function deleteNotificationChannelAsync(channelId: string): Promise<void>

export function getDevicePushTokenAsync(): Promise<never>
export function getExpoPushTokenAsync(): Promise<never>
export function addPushTokenListener(listener: (token: unknown) => void): { remove: () => void }

export type HarmonyNotificationHandler = {
  handleNotification: (...args: unknown[]) => unknown
}

export type HarmonyNotificationResponse = {
  actionIdentifier: string
  notification: {
    request: {
      identifier: string
      content: {
        title: string | null
        body: string | null
        data: Record<string, unknown> | null
      }
      trigger: null
    }
  }
}

export function setNotificationHandler(handler: HarmonyNotificationHandler | null): void
export function addNotificationReceivedListener(listener: (notification: unknown) => void): {
  remove: () => void
}
export function addNotificationResponseReceivedListener(
  listener: (response: HarmonyNotificationResponse) => void
): { remove: () => void }

export function getLastNotificationResponse(): HarmonyNotificationResponse | null
export function clearLastNotificationResponse(): void

export function registerTaskAsync(taskName?: string): Promise<void>
export function unregisterTaskAsync(taskName?: string): Promise<void>
export function setNotificationCategoryAsync(...args: unknown[]): Promise<null>

declare const _default: {
  DEFAULT_ACTION_IDENTIFIER: string
  AndroidImportance: typeof AndroidImportance
  getPermissionsAsync: typeof getPermissionsAsync
  requestPermissionsAsync: typeof requestPermissionsAsync
  scheduleNotificationAsync: typeof scheduleNotificationAsync
  getPresentedNotificationsAsync: typeof getPresentedNotificationsAsync
  dismissNotificationAsync: typeof dismissNotificationAsync
  dismissAllNotificationsAsync: typeof dismissAllNotificationsAsync
  setNotificationChannelAsync: typeof setNotificationChannelAsync
  getNotificationChannelAsync: typeof getNotificationChannelAsync
  deleteNotificationChannelAsync: typeof deleteNotificationChannelAsync
  getDevicePushTokenAsync: typeof getDevicePushTokenAsync
  addPushTokenListener: typeof addPushTokenListener
  setNotificationHandler: typeof setNotificationHandler
  addNotificationReceivedListener: typeof addNotificationReceivedListener
  addNotificationResponseReceivedListener: typeof addNotificationResponseReceivedListener
  getLastNotificationResponse: typeof getLastNotificationResponse
  clearLastNotificationResponse: typeof clearLastNotificationResponse
  registerTaskAsync: typeof registerTaskAsync
  unregisterTaskAsync: typeof unregisterTaskAsync
}

export default _default
