import { DeviceEventEmitter, TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const NATIVE_MODULE_NAME = 'ExpoHarmonyNetwork'
const NETWORK_STATE_EVENT = 'onNetworkStateChanged'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }

  throw new CodedError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    'expo-network expected the ' +
      NATIVE_MODULE_NAME +
      ' TurboModule to be registered, but it was missing while running ' +
      operationName +
      '.'
  )
}

function normalizeNetworkState(payload) {
  // The ArkTS engine emits through RCTDeviceEventEmitter as { data: state };
  // expo-network's listener contract is the bare state object, matching the
  // Android/iOS event payload shape exactly.
  const state = payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload

  return {
    type: state && typeof state.type === 'string' ? state.type : 'UNKNOWN',
    isConnected: state && typeof state.isConnected === 'boolean' ? state.isConnected : false,
    isInternetReachable:
      state && typeof state.isInternetReachable === 'boolean' ? state.isInternetReachable : false
  }
}

export async function getNetworkStateAsync() {
  const state = await requireNativeModule('getNetworkStateAsync').getNetworkStateAsync()
  return normalizeNetworkState(state)
}

export function addNetworkStateListener(listener) {
  const subscription = DeviceEventEmitter.addListener(NETWORK_STATE_EVENT, (payload) => {
    listener(normalizeNetworkState(payload))
  })
  return {
    remove: () => subscription.remove()
  }
}
