import { DeviceEventEmitter, TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const NATIVE_MODULE_NAME = 'ExpoHarmonyNotifications'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)

export const DEFAULT_ACTION_IDENTIFIER = 'expo.modules.notifications.actions.DEFAULT'

// Mirrors expo's Android importance values. Channels are an Android-only OS concept, so the
// enum stays for call-site compatibility while setNotificationChannelAsync is a no-op here.
export const AndroidImportance = {
  UNKNOWN: 0,
  NONE: 1,
  MIN: 2,
  LOW: 3,
  DEFAULT: 4,
  HIGH: 5,
  MAX: 6
}

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }
  throw new CodedError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    `expo-notifications expected the ${NATIVE_MODULE_NAME} Turbo Module while running ${operationName}.`
  )
}

// expo permission status vocabulary, mapped from the native boolean enabled flag.
function permissionResponse(granted, canAskAgain) {
  return {
    status: granted ? 'granted' : 'denied',
    expires: 'never',
    granted,
    canAskAgain,
    // Harmony has no Android-33-style provisional grant; an enabled status reflects user consent.
    allowsFullScreenIntent: granted
  }
}

export async function getPermissionsAsync() {
  const result = await requireNativeModule('getPermissionsAsync').getPermissionStatus()
  return permissionResponse(result.granted, result.canAskAgain)
}

export async function requestPermissionsAsync() {
  const result = await requireNativeModule('requestPermissionsAsync').requestPermission()
  return permissionResponse(result.granted, result.canAskAgain)
}

// Local presentation through @ohos.notificationManager. Resolves with the string identifier
// the dismissal reconciliation later hands back to dismissNotificationAsync.
export async function scheduleNotificationAsync(request) {
  const identifier =
    request?.identifier ?? `orca-${Date.now()}-${Math.random().toString(36).slice(2)}`
  const content = request?.content ?? {}
  const dataJson =
    content.data !== undefined && content.data !== null ? JSON.stringify(content.data) : null
  const sound = content.sound === 'default'
  await requireNativeModule('scheduleNotificationAsync').present(
    identifier,
    content.title ?? '',
    content.body ?? '',
    dataJson,
    sound
  )
  return identifier
}

function toExpoNotification(presented) {
  return {
    request: {
      identifier: presented.request.identifier,
      content: {
        title: presented.request.content.title,
        body: presented.request.content.body,
        data: presented.request.content.data
      },
      // Local notifications are not remote pushes; the routing code treats a null trigger as local.
      trigger: null
    }
  }
}

export async function getPresentedNotificationsAsync() {
  const presented = await requireNativeModule('getPresentedNotificationsAsync').getPresented()
  return presented.map(toExpoNotification)
}

export async function dismissNotificationAsync(identifier) {
  await requireNativeModule('dismissNotificationAsync').dismiss(identifier)
}

export async function dismissAllNotificationsAsync() {
  await requireNativeModule('dismissAllNotificationsAsync').dismissAll()
}

// Android-only channel management; Harmony notification slots are chosen per-publish instead.
export async function setNotificationChannelAsync() {
  return null
}

export async function getNotificationChannelAsync() {
  return null
}

export async function deleteNotificationChannelAsync() {}

// Push Kit token registration is gated on AGC configuration plus the cloud Huawei provider
// (roadmap phase 7c). Reject so getDevicePushToken's try/catch records null rather than faking a
// token the gateway cannot deliver to.
export async function getDevicePushTokenAsync() {
  throw new CodedError(
    'ERR_EXPO_HARMONY_PUSH_UNAVAILABLE',
    'Push Kit token registration is not available until the AGC/cloud provider lands.'
  )
}

export async function getExpoPushTokenAsync() {
  throw new CodedError(
    'ERR_EXPO_HARMONY_PUSH_UNAVAILABLE',
    'Expo push tokens are not supported on Harmony.'
  )
}

// No Push Kit means no token rotations to report; satisfy the listener contract with a no-op.
export function addPushTokenListener() {
  return { remove: () => {} }
}

// JS-side handler/listener surface. Native remote-push delivery does not exist yet, but foreground
// code paths can still register handlers and receive events posted through the local emitter.
const notificationHandlers = new Set()
const receivedListeners = new Set()
const responseListeners = new Set()

// Tap responses (checklist 7-3 7b): EntryAbility routes a WantAgent tap into the native
// NotificationTapStore; the turbo module both emits it as a device event (warm tap) and
// answers getLastNotificationResponse (cold-start tap, read once JS boots). The shim keeps
// the last response in JS so the sync expo getter never waits on a promise.
const NOTIFICATION_RESPONSE_EVENT = 'onNotificationResponse'
let lastResponseCache = null
let lastResponseLoaded = false
let responseEventSubscription = null

function buildNotificationResponse(payload) {
  if (!payload || typeof payload !== 'object') {
    return null
  }
  const request = payload.notification?.request
  if (!request || typeof request.identifier !== 'string') {
    return null
  }
  const content = request.content ?? {}
  return {
    actionIdentifier: payload.actionIdentifier || DEFAULT_ACTION_IDENTIFIER,
    notification: {
      request: {
        identifier: request.identifier,
        content: {
          title:
            typeof content.title === 'string' && content.title.length > 0 ? content.title : null,
          body: typeof content.body === 'string' && content.body.length > 0 ? content.body : null,
          data: content.data ?? null
        },
        trigger: null
      }
    }
  }
}

function handleNativeResponse(payload) {
  const response = buildNotificationResponse(payload)
  if (!response) {
    return
  }
  lastResponseCache = response
  lastResponseLoaded = true
  for (const listener of responseListeners) {
    listener(response)
  }
}

function ensureResponseEventSubscription() {
  if (responseEventSubscription) {
    return
  }
  responseEventSubscription = DeviceEventEmitter.addListener(
    NOTIFICATION_RESPONSE_EVENT,
    (payload) => {
      const response =
        payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload
      handleNativeResponse(response)
    }
  )
}

export function setNotificationHandler(handler) {
  notificationHandlers.clear()
  if (handler) {
    notificationHandlers.add(handler)
  }
}

export function addNotificationReceivedListener(listener) {
  receivedListeners.add(listener)
  return { remove: () => receivedListeners.delete(listener) }
}

export function addNotificationResponseReceivedListener(listener) {
  ensureResponseEventSubscription()
  responseListeners.add(listener)
  return { remove: () => responseListeners.delete(listener) }
}

// Preload the cold-start tap before React mounts: _layout.tsx reads this synchronously
// through the expo contract, and the native bridge is async-only.
void requireNativeModule('getLastNotificationResponse')
  .getLastNotificationResponse()
  .then((payload) => {
    handleNativeResponse(payload)
  })
  .catch(() => {})

// A sync getter backed by the preloaded cache; the native side is queried once at module init.
export function getLastNotificationResponse() {
  return lastResponseLoaded ? lastResponseCache : null
}

export function clearLastNotificationResponse() {
  lastResponseCache = null
  lastResponseLoaded = false
  try {
    void requireNativeModule('clearLastNotificationResponse').clearLastNotificationResponse()
  } catch {
    // Older native shells may not expose the clear API; the JS cache is already dropped.
  }
}

// Background tasks belong to the Push Kit phase; the harmony dismissal task is already a no-op.
export async function registerTaskAsync() {}
export async function unregisterTaskAsync() {}
export async function setNotificationCategoryAsync() {
  return null
}

export default {
  DEFAULT_ACTION_IDENTIFIER,
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  getPresentedNotificationsAsync,
  dismissNotificationAsync,
  dismissAllNotificationsAsync,
  setNotificationChannelAsync,
  getNotificationChannelAsync,
  deleteNotificationChannelAsync,
  getDevicePushTokenAsync,
  getExpoPushTokenAsync,
  addPushTokenListener,
  setNotificationHandler,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
  clearLastNotificationResponse,
  registerTaskAsync,
  unregisterTaskAsync,
  setNotificationCategoryAsync
}
