import { TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const NATIVE_MODULE_NAME = 'ExpoHarmonyDocumentPicker'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }

  throw new CodedError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    'expo-document-picker expected the ' +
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

function normalizeResult(result) {
  if (
    !result ||
    result.canceled === true ||
    !Array.isArray(result.assets) ||
    result.assets.length === 0
  ) {
    return { canceled: true, assets: null }
  }

  return {
    canceled: false,
    assets: result.assets.map((asset) => ({
      uri: String(asset.uri),
      name: asset.name ?? null,
      size: typeof asset.size === 'number' && Number.isFinite(asset.size) ? asset.size : null,
      mimeType: asset.mimeType ?? null
    }))
  }
}

export async function getDocumentAsync(options) {
  try {
    const result = await requireNativeModule('getDocumentAsync').pick({
      multiple: options?.multiple === true,
      type: options?.type
    })
    return normalizeResult(result)
  } catch (error) {
    throw normalizeNativeError(error)
  }
}
