import { TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const NATIVE_MODULE_NAME = 'ExpoHarmonyKeepAwake'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)

export const ExpoKeepAwakeTag = 'ExpoKeepAwakeDefaultTag'

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }
  throw new CodedError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    `expo-keep-awake expected the ${NATIVE_MODULE_NAME} Turbo Module while running ${operationName}.`
  )
}

// Backed by an @ohos.runningLock background lock held by reference count in the native module,
// so activate/deactivate are safe to repeat and interleave by tag.
export async function activateKeepAwakeAsync(tag = ExpoKeepAwakeTag) {
  await requireNativeModule('activateKeepAwakeAsync').activate(tag)
}

export function activateKeepAwake(tag = ExpoKeepAwakeTag) {
  return activateKeepAwakeAsync(tag)
}

export async function deactivateKeepAwake(tag = ExpoKeepAwakeTag) {
  await requireNativeModule('deactivateKeepAwake').deactivate(tag)
}

export async function isAvailableAsync() {
  return NATIVE_MODULE != null
}

// React hook parity: the app only calls the imperative API on Harmony, so the hook is a no-op
// placeholder matching the expo surface without pulling React into the shim.
export function useKeepAwake(_tag = ExpoKeepAwakeTag) {}

export function addListener() {
  throw new Error("ExpoKeepAwake.addListener isn't available on Harmony")
}
