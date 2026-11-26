import { TurboModuleRegistry } from 'react-native'
import { CodedError } from 'expo-modules-core'

const FILE_SCHEME = 'file://'
const NATIVE_MODULE_NAME = 'ExpoHarmonyFileSystem'
const NATIVE_MODULE = TurboModuleRegistry.get(NATIVE_MODULE_NAME)
const NATIVE_CONSTANTS = NATIVE_MODULE?.getConstants ? NATIVE_MODULE.getConstants() : {}

function createError(code, message) {
  return new CodedError(code, message)
}

function requireNativeModule(operationName) {
  if (NATIVE_MODULE) {
    return NATIVE_MODULE
  }

  throw createError(
    'ERR_EXPO_HARMONY_NATIVE_MODULE_MISSING',
    'expo-file-system expected the ' +
      NATIVE_MODULE_NAME +
      ' TurboModule to be registered, but it was missing while running ' +
      operationName +
      '.'
  )
}

function createUnsupportedError(operationName) {
  return createError(
    'ERR_EXPO_HARMONY_UNSUPPORTED',
    'expo-file-system currently supports UTF-8 sandbox file operations only. Unsupported operation: ' +
      operationName +
      '.'
  )
}

function toFileUri(pathValue, ensureTrailingSlash) {
  if (typeof pathValue !== 'string' || pathValue.length === 0) {
    return null
  }

  const normalizedPath = pathValue.startsWith(FILE_SCHEME)
    ? pathValue.slice(FILE_SCHEME.length)
    : pathValue
  const withScheme = FILE_SCHEME + normalizedPath

  if (!ensureTrailingSlash) {
    return withScheme
  }

  let normalizedSchemePath = withScheme

  while (normalizedSchemePath.endsWith('/')) {
    normalizedSchemePath = normalizedSchemePath.slice(0, -1)
  }

  return normalizedSchemePath + '/'
}

function normalizeInputPath(inputPath) {
  if (typeof inputPath !== 'string' || inputPath.length === 0) {
    throw createError(
      'ERR_EXPO_HARMONY_INVALID_URI',
      'expo-file-system expected a non-empty file URI.'
    )
  }

  const normalizedPath = inputPath.startsWith(FILE_SCHEME)
    ? inputPath.slice(FILE_SCHEME.length)
    : inputPath

  if (!normalizedPath.startsWith('/')) {
    throw createError(
      'ERR_EXPO_HARMONY_INVALID_URI',
      'expo-file-system supports only absolute file:// URIs inside the app sandbox.'
    )
  }

  if (
    normalizedPath.includes('/../') ||
    normalizedPath.endsWith('/..') ||
    normalizedPath.includes('/./')
  ) {
    throw createError(
      'ERR_EXPO_HARMONY_INVALID_URI',
      'expo-file-system does not accept relative path segments.'
    )
  }

  return normalizedPath
}

function normalizeStringEncoding(rawEncoding) {
  if (rawEncoding == null || rawEncoding === 'utf8') {
    return 'utf8'
  }

  if (rawEncoding === 'base64') {
    return 'base64'
  }

  throw createUnsupportedError('encoding=' + String(rawEncoding))
}

function normalizeFileDownloadResult(result, requestedUri) {
  return {
    uri: result?.uri ?? String(requestedUri),
    status:
      typeof result?.status === 'number' && Number.isFinite(result.status) ? result.status : 200,
    headers: result?.headers && typeof result.headers === 'object' ? result.headers : {},
    md5: typeof result?.md5 === 'string' ? result.md5 : undefined
  }
}

function normalizeFileInfoResult(requestedUri, nativeResult) {
  if (!nativeResult || nativeResult.exists !== true) {
    return {
      exists: false,
      isDirectory: false,
      uri: String(requestedUri)
    }
  }

  const normalizedResult = {
    exists: true,
    uri: toFileUri(nativeResult.path, false) ?? String(requestedUri),
    size: Number(nativeResult.size ?? 0),
    isDirectory: nativeResult.isDirectory === true,
    modificationTime: Number(nativeResult.modificationTime ?? 0)
  }

  if (typeof nativeResult.md5 === 'string' && nativeResult.md5.length > 0) {
    normalizedResult.md5 = nativeResult.md5
  }

  return normalizedResult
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

// --- Next API (File / Directory / Paths) -------------------------------------

const SANDBOX_ROOTS = [
  NATIVE_CONSTANTS.cacheDirectoryPath,
  NATIVE_CONSTANTS.documentDirectoryPath
].filter((value) => typeof value === 'string' && value.length > 0)

export const Paths = Object.freeze({
  cache: toFileUri(NATIVE_CONSTANTS.cacheDirectoryPath, true),
  document: toFileUri(NATIVE_CONSTANTS.documentDirectoryPath, true),
  bundle: toFileUri(NATIVE_CONSTANTS.bundleDirectoryPath, true)
})

function joinPathParts(parts) {
  const first = String(parts[0] ?? '')
  const rest = parts
    .slice(1)
    .flatMap((part) => String(part).split('/'))
    .filter((segment) => segment.length > 0)

  if (first.startsWith(FILE_SCHEME)) {
    const headPath = first.slice(FILE_SCHEME.length).replace(/\/+$/, '')
    return FILE_SCHEME + [headPath, ...rest].join('/')
  }

  const segments = [first, ...parts.slice(1)]
    .flatMap((part) => String(part).split('/'))
    .filter((segment) => segment.length > 0)
  return '/' + segments.join('/')
}

function isSandboxUri(uri) {
  if (typeof uri !== 'string' || uri.length === 0) {
    return false
  }
  const path = uri.startsWith(FILE_SCHEME) ? uri.slice(FILE_SCHEME.length) : uri
  if (!path.startsWith('/') || path.includes('/../') || path.endsWith('/..')) {
    return false
  }
  return SANDBOX_ROOTS.some((root) => path === root || path.startsWith(root + '/'))
}

function base64ToBytes(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function bytesToBase64(bytes) {
  const CHUNK_SIZE = 0x8000
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    const chunk = bytes.subarray(offset, Math.min(offset + CHUNK_SIZE, bytes.length))
    // Chunked: fromCharCode.apply on a full-size array would overflow the call stack.
    binary += String.fromCharCode.apply(null, Array.from(chunk))
  }
  return btoa(binary)
}

function statEntry(uri) {
  const native = requireNativeModule('stat')
  if (isSandboxUri(uri)) {
    return native.statPathSync(normalizeInputPath(uri))
  }
  try {
    const result = native.statUriSync(uri)
    return { exists: true, isDirectory: result.isDirectory === true, size: result.size }
  } catch (error) {
    if (typeof error === 'object' && error !== null && Number(error.code) === 13900002) {
      return { exists: false, isDirectory: false, size: 0 }
    }
    throw error
  }
}

function parentPath(path) {
  const index = path.lastIndexOf('/')
  return index > 0 ? path.slice(0, index) : '/'
}

export class File {
  constructor(...parts) {
    this.uri = joinPathParts(parts)
  }

  get name() {
    const path = this.uri.split('?')[0].split('#')[0]
    const index = path.lastIndexOf('/')
    return index >= 0 ? path.slice(index + 1) : path
  }

  get exists() {
    return statEntry(this.uri).exists === true
  }

  get size() {
    const stat = statEntry(this.uri)
    if (!stat.exists) {
      throw createError('ERR_FILE_NOT_FOUND', 'No file exists at ' + this.uri)
    }
    return Number(stat.size ?? 0)
  }

  create(options) {
    const overwrite = options?.overwrite !== false
    const path = normalizeInputPath(this.uri)
    const native = requireNativeModule('create')
    if (!overwrite && native.statPathSync(path).exists) {
      throw createError('ERR_FILE_EXISTS', 'A file already exists at ' + this.uri)
    }
    if (options?.intermediates === true) {
      native.mkdirPathSync(parentPath(path), true)
    }
    native.writeSandboxBase64Sync(path, '')
  }

  write(content, options) {
    const path = normalizeInputPath(this.uri)
    const native = requireNativeModule('write')
    if (typeof content === 'string') {
      if (options?.encoding === 'base64') {
        native.writeSandboxBase64Sync(path, content)
        return Promise.resolve()
      }
      return native
        .writeAsString(path, content, { encoding: 'utf8', append: options?.append === true })
        .catch((error) => {
          throw normalizeNativeError(error)
        })
    }
    const bytes = content instanceof Uint8Array ? content : new Uint8Array(content)
    native.writeSandboxBase64Sync(path, bytesToBase64(bytes))
    return Promise.resolve()
  }

  async text() {
    const native = requireNativeModule('text')
    return native.readAsString(normalizeInputPath(this.uri), { encoding: 'utf8' })
  }

  bytesSync() {
    const native = requireNativeModule('bytesSync')
    const base64 = isSandboxUri(this.uri)
      ? native.readSandboxBase64Sync(normalizeInputPath(this.uri))
      : native.readUriBase64Sync(this.uri)
    return base64ToBytes(base64)
  }

  open() {
    const bytes = this.bytesSync()
    let offset = 0
    return {
      offset: null,
      get size() {
        return bytes.byteLength
      },
      readBytes(length) {
        const next = bytes.subarray(offset, Math.min(offset + length, bytes.byteLength))
        offset += next.byteLength
        return next
      },
      close() {
        offset = bytes.byteLength
      }
    }
  }

  delete() {
    requireNativeModule('delete').deletePathSync(normalizeInputPath(this.uri))
  }

  move(destination) {
    requireNativeModule('move').movePathSync(
      normalizeInputPath(this.uri),
      normalizeInputPath(destination.uri)
    )
  }
}

export class Directory {
  constructor(...parts) {
    this.uri = joinPathParts(parts)
  }

  get name() {
    const trimmed = this.uri.endsWith('/') ? this.uri.slice(0, -1) : this.uri
    const index = trimmed.lastIndexOf('/')
    return index >= 0 ? trimmed.slice(index + 1) : trimmed
  }

  get exists() {
    const stat = statEntry(this.uri)
    return stat.exists === true && stat.isDirectory === true
  }

  create(options) {
    const path = normalizeInputPath(this.uri)
    const native = requireNativeModule('create')
    if (options?.idempotent === true && native.statPathSync(path).isDirectory === true) {
      return
    }
    native.mkdirPathSync(path, options?.intermediates === true)
  }

  delete() {
    requireNativeModule('delete').deletePathSync(normalizeInputPath(this.uri))
  }

  list() {
    const path = normalizeInputPath(this.uri)
    const native = requireNativeModule('list')
    return native.listPathSync(path).map((entryName) => {
      const childUri = this.uri.endsWith('/') ? this.uri + entryName : this.uri + '/' + entryName
      const stat = native.statPathSync(normalizeInputPath(childUri))
      return stat.isDirectory ? new Directory(childUri) : new File(childUri)
    })
  }

  move(destination) {
    requireNativeModule('move').movePathSync(
      normalizeInputPath(this.uri),
      normalizeInputPath(destination.uri)
    )
  }
}

// --- Legacy API --------------------------------------------------------------

export const documentDirectory = toFileUri(NATIVE_CONSTANTS.documentDirectoryPath, true)
export const cacheDirectory = toFileUri(NATIVE_CONSTANTS.cacheDirectoryPath, true)
export const bundleDirectory = toFileUri(NATIVE_CONSTANTS.bundleDirectoryPath, true)

export const EncodingType = {
  UTF8: 'utf8',
  Base64: 'base64'
}

export const FileSystemSessionType = {
  BACKGROUND: 0,
  FOREGROUND: 1
}

export async function getInfoAsync(fileUri, options) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    const result = await requireNativeModule('getInfoAsync').getInfo(normalizedPath, {
      md5: options?.md5 === true
    })
    return normalizeFileInfoResult(fileUri, result)
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function readAsStringAsync(fileUri, options) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    return await requireNativeModule('readAsStringAsync').readAsString(normalizedPath, {
      encoding: normalizeStringEncoding(options?.encoding),
      position: options?.position,
      length: options?.length
    })
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function writeAsStringAsync(fileUri, contents, options) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    await requireNativeModule('writeAsStringAsync').writeAsString(
      normalizedPath,
      String(contents),
      {
        encoding: normalizeStringEncoding(options?.encoding),
        append: options?.append === true
      }
    )
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function deleteAsync(fileUri, options) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    await requireNativeModule('deleteAsync').deletePath(normalizedPath, {
      idempotent: options?.idempotent === true
    })
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function makeDirectoryAsync(fileUri, options) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    await requireNativeModule('makeDirectoryAsync').makeDirectory(normalizedPath, {
      intermediates: options?.intermediates === true
    })
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function readDirectoryAsync(fileUri) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    return await requireNativeModule('readDirectoryAsync').readDirectory(normalizedPath)
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function copyAsync(options) {
  const fromPath = normalizeInputPath(options?.from)
  const toPath = normalizeInputPath(options?.to)
  try {
    await requireNativeModule('copyAsync').copy(fromPath, toPath)
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function moveAsync(options) {
  const fromPath = normalizeInputPath(options?.from)
  const toPath = normalizeInputPath(options?.to)
  try {
    await requireNativeModule('moveAsync').move(fromPath, toPath)
  } catch (error) {
    throw normalizeNativeError(error)
  }
}

export async function downloadAsync(url, fileUri, options) {
  const normalizedPath = normalizeInputPath(fileUri)
  try {
    return normalizeFileDownloadResult(
      await requireNativeModule('downloadAsync').download(String(url), normalizedPath, {
        headers: options?.headers ?? {},
        md5: options?.md5 === true
      }),
      fileUri
    )
  } catch (error) {
    throw normalizeNativeError(error)
  }
}
