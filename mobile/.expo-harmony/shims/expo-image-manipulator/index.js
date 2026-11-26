import { TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const NATIVE_MODULE_NAME = 'ExpoHarmonyImageManipulator'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }

  throw new CodedError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    'expo-image-manipulator expected the ' +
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

// The native side decodes straight into the requested size and re-encodes PNG in one call, so the
// context only records the final resize target (the app's sole action: clipboard downscale).
class ManipulatorContext {
  constructor(uri) {
    this.uri = uri
    this.targetSize = null
    this.released = false
  }

  resize(size) {
    if (this.released) {
      throw new CodedError(
        'ERR_IMAGE_MANIPULATOR_RELEASED',
        'The manipulator context was released.'
      )
    }
    const width = Math.floor(Number(size?.width))
    const height = Math.floor(Number(size?.height))
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new CodedError(
        'ERR_IMAGE_MANIPULATOR_INVALID_SIZE',
        'resize requires positive width and height.'
      )
    }
    this.targetSize = { width, height }
    return this
  }

  renderAsync() {
    if (this.released) {
      return Promise.reject(
        new CodedError('ERR_IMAGE_MANIPULATOR_RELEASED', 'The manipulator context was released.')
      )
    }
    return Promise.resolve(new RenderedImage(this))
  }

  release() {
    this.released = true
  }
}

class RenderedImage {
  constructor(context) {
    this.context = context
    this.released = false
  }

  async saveAsync(options) {
    if (this.released) {
      throw new CodedError('ERR_IMAGE_MANIPULATOR_RELEASED', 'The rendered image was released.')
    }
    if (!this.context.targetSize) {
      throw new CodedError(
        'ERR_IMAGE_MANIPULATOR_UNSUPPORTED',
        'The Harmony shim requires a resize action before saveAsync.'
      )
    }
    if (options?.format !== undefined && options.format !== SaveFormat.PNG) {
      throw new CodedError(
        'ERR_IMAGE_MANIPULATOR_UNSUPPORTED',
        'The Harmony shim encodes PNG only.'
      )
    }
    try {
      const result = await requireNativeModule('saveAsync').resizeToPng(
        this.context.uri,
        this.context.targetSize.width,
        this.context.targetSize.height
      )
      return {
        // No temp file is written; the caller skips cleanup when uri is empty.
        uri: '',
        base64: String(result.base64),
        width: Number(result.width),
        height: Number(result.height)
      }
    } catch (error) {
      throw normalizeNativeError(error)
    }
  }

  release() {
    this.released = true
  }
}

export const ImageManipulator = {
  manipulate(uri) {
    return new ManipulatorContext(String(uri))
  }
}

export const SaveFormat = {
  PNG: 'png',
  JPEG: 'jpeg',
  WEBP: 'webp'
}
