import { TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const NATIVE_MODULE_NAME = 'ExpoHarmonyClipboard'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }

  throw new CodedError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    'expo-clipboard expected the ' +
      NATIVE_MODULE_NAME +
      ' TurboModule to be registered, but it was missing while running ' +
      operationName +
      '.'
  )
}

function normalizeNativeError(error) {
  if (error instanceof Error) {
    return error
  }

  if (error && typeof error === 'object') {
    const code =
      typeof error.code === 'number' || typeof error.code === 'string' ? String(error.code) : null
    const message =
      typeof error.message === 'string' && error.message.length > 0
        ? error.message
        : typeof error.name === 'string' && error.name.length > 0
          ? error.name
          : JSON.stringify(error)

    return new Error(code ? '[native:' + code + '] ' + message : message)
  }

  return new Error(String(error))
}

async function invokeNative(methodName, operationName, ...args) {
  try {
    return await requireNativeModule(operationName)[methodName](...args)
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function setStringAsync(value) {
  return invokeNative('setString', 'setStringAsync', String(value))
}

export async function getStringAsync() {
  return invokeNative('getString', 'getStringAsync')
}

export async function hasStringAsync() {
  return invokeNative('hasString', 'hasStringAsync')
}

export async function setUrlAsync(url) {
  return invokeNative('setString', 'setUrlAsync', String(url))
}

export async function getUrlAsync() {
  return invokeNative('getString', 'getUrlAsync')
}

export async function setImageAsync(value) {
  const base64 = value && typeof value === 'object' ? String(value.data ?? '') : String(value ?? '')
  return invokeNative('setImage', 'setImageAsync', base64)
}

export async function getImageAsync() {
  return invokeNative('getImage', 'getImageAsync')
}

export async function hasImageAsync() {
  return invokeNative('hasImage', 'hasImageAsync')
}
