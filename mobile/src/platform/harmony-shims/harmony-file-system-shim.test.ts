import { beforeEach, describe, expect, it, vi } from 'vitest'

const { native, CACHE_PATH, DOCUMENT_PATH, BUNDLE_PATH } = vi.hoisted(() => {
  const cachePath = '/data/app/cache/expo-harmony/cache'
  const documentPath = '/data/app/files/expo-harmony/document'
  const bundlePath = '/data/app/bundle'
  return {
    CACHE_PATH: cachePath,
    DOCUMENT_PATH: documentPath,
    BUNDLE_PATH: bundlePath,
    native: {
      getConstants: vi.fn(() => ({
        documentDirectoryPath: documentPath,
        cacheDirectoryPath: cachePath,
        bundleDirectoryPath: bundlePath
      })),
      statPathSync: vi.fn(),
      mkdirPathSync: vi.fn(),
      deletePathSync: vi.fn(),
      movePathSync: vi.fn(),
      listPathSync: vi.fn(),
      readSandboxBase64Sync: vi.fn(),
      writeSandboxBase64Sync: vi.fn(),
      statUriSync: vi.fn(),
      readUriBase64Sync: vi.fn(),
      copyUriToSandboxSync: vi.fn(),
      readAsString: vi.fn(),
      writeAsString: vi.fn(),
      getInfo: vi.fn()
    }
  }
})

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: () => native
  }
}))

vi.mock('expo-modules-core', () => ({
  CodedError: class CodedError extends Error {
    code: string
    constructor(code: string, message: string) {
      super(message)
      this.code = code
    }
  }
}))

import {
  Directory,
  File,
  Paths,
  cacheDirectory,
  getInfoAsync
} from '../../../.expo-harmony/shims/expo-file-system'

const cacheUri = (name: string) => `file://${CACHE_PATH}/${name}`

beforeEach(() => {
  vi.clearAllMocks()
  native.getConstants.mockReturnValue({
    documentDirectoryPath: DOCUMENT_PATH,
    cacheDirectoryPath: CACHE_PATH,
    bundleDirectoryPath: BUNDLE_PATH
  })
})

describe('expo-file-system harmony shim: Paths and path joining', () => {
  it('exposes sandbox roots as trailing-slash file URIs from native constants', () => {
    expect(Paths.cache).toBe(`file://${CACHE_PATH}/`)
    expect(Paths.document).toBe(`file://${DOCUMENT_PATH}/`)
    expect(cacheDirectory).toBe(`file://${CACHE_PATH}/`)
  })

  it('joins directory and name segments and preserves the scheme', () => {
    const file = new File(Paths.cache, 'orca-media-1.png')
    expect(file.uri).toBe(cacheUri('orca-media-1.png'))
    expect(file.name).toBe('orca-media-1.png')
  })

  it('accepts a full uri as the only part', () => {
    const file = new File(cacheUri('nested/dir/text.txt'))
    expect(file.name).toBe('text.txt')
    expect(file.uri).toBe(`file://${CACHE_PATH}/nested/dir/text.txt`)
  })
})

describe('expo-file-system harmony shim: stat routing', () => {
  it('routes sandbox uris to statPathSync without the scheme', () => {
    native.statPathSync.mockReturnValue({ exists: true, isDirectory: false, size: 42 })
    const file = new File(cacheUri('a.png'))
    expect(file.exists).toBe(true)
    expect(file.size).toBe(42)
    expect(native.statPathSync).toHaveBeenCalledWith(`${CACHE_PATH}/a.png`)
  })

  it('routes picker URIs outside the sandbox through statUriSync', () => {
    native.statUriSync.mockReturnValue({ isDirectory: false, size: 99 })
    const uri = 'file://media/Photo/1/IMG_picked.jpg'
    const file = new File(uri)
    expect(file.exists).toBe(true)
    expect(file.size).toBe(99)
    expect(native.statPathSync).not.toHaveBeenCalled()
    expect(native.statUriSync).toHaveBeenCalledWith(uri)
  })

  it('treats the no-such-file picker error as absent rather than throwing', () => {
    native.statUriSync.mockImplementation(() => {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the shim reads code off the thrown error; the fixture needs the intersection to set it.
      const error = new Error('No such file') as Error & { code: number }
      error.code = 13900002
      throw error
    })
    expect(new File('file://docs/missing.pdf').exists).toBe(false)
  })
})

describe('expo-file-system harmony shim: writes', () => {
  it('create truncates through an empty base64 write and creates parents when asked', () => {
    const file = new File(cacheUri('nested/new.bin'))
    file.create({ overwrite: true, intermediates: true })
    expect(native.mkdirPathSync).toHaveBeenCalledWith(`${CACHE_PATH}/nested`, true)
    expect(native.writeSandboxBase64Sync).toHaveBeenCalledWith(`${CACHE_PATH}/nested/new.bin`, '')
  })

  it('refuses create without overwrite when the file already exists', () => {
    native.statPathSync.mockReturnValue({ exists: true, isDirectory: false, size: 1 })
    expect(() => new File(cacheUri('existing.png')).create({ overwrite: false })).toThrow(
      /already exists/
    )
  })

  it('write(string) goes through the UTF-8 async path', async () => {
    native.writeAsString.mockResolvedValue(undefined)
    await new File(cacheUri('note.txt')).write('hello')
    expect(native.writeAsString).toHaveBeenCalledWith(`${CACHE_PATH}/note.txt`, 'hello', {
      encoding: 'utf8',
      append: false
    })
  })

  it('write(base64 string) and write(Uint8Array) use the sync base64 primitive', async () => {
    const file = new File(cacheUri('bytes.bin'))
    await file.write('aGVsbG8=', { encoding: 'base64' })
    expect(native.writeSandboxBase64Sync).toHaveBeenLastCalledWith(
      `${CACHE_PATH}/bytes.bin`,
      'aGVsbG8='
    )

    const bytes = new Uint8Array([104, 101, 108, 108, 111])
    await file.write(bytes)
    expect(native.writeSandboxBase64Sync).toHaveBeenLastCalledWith(
      `${CACHE_PATH}/bytes.bin`,
      Buffer.from(bytes).toString('base64')
    )
  })
})

describe('expo-file-system harmony shim: reads', () => {
  it('bytesSync reads sandbox files from the sandbox primitive and decodes base64', () => {
    const expected = new Uint8Array([0, 1, 2, 250, 255])
    native.readSandboxBase64Sync.mockReturnValue(Buffer.from(expected).toString('base64'))
    const bytes = new File(cacheUri('raw.bin')).bytesSync()
    expect(Array.from(bytes)).toEqual(Array.from(expected))
  })

  it('bytesSync reads picker URIs through the URI primitive', () => {
    native.readUriBase64Sync.mockReturnValue(Buffer.from('pick').toString('base64'))
    const bytes = new File('file://media/Photo/1/x.jpg').bytesSync()
    expect(new TextDecoder().decode(bytes)).toBe('pick')
    expect(native.readSandboxBase64Sync).not.toHaveBeenCalled()
  })

  it('open() returns a handle whose readBytes walks an offset and close stops it', () => {
    native.readSandboxBase64Sync.mockReturnValue(
      Buffer.from(new Uint8Array([1, 2, 3, 4, 5])).toString('base64')
    )
    const handle = new File(cacheUri('stream.bin')).open()
    expect(handle.size).toBe(5)
    expect(Array.from(handle.readBytes(2))).toEqual([1, 2])
    expect(Array.from(handle.readBytes(10))).toEqual([3, 4, 5])
    expect(handle.readBytes(10).byteLength).toBe(0)
    handle.close()
  })

  it('text() reads through the async UTF-8 primitive', async () => {
    native.readAsString.mockResolvedValue('body')
    await expect(new File(cacheUri('note.txt')).text()).resolves.toBe('body')
    expect(native.readAsString).toHaveBeenCalledWith(`${CACHE_PATH}/note.txt`, {
      encoding: 'utf8'
    })
  })
})

describe('expo-file-system harmony shim: delete and move', () => {
  it('delete strips the scheme before calling deletePathSync', () => {
    new File(cacheUri('old.tmp')).delete()
    expect(native.deletePathSync).toHaveBeenCalledWith(`${CACHE_PATH}/old.tmp`)
  })

  it('move passes plain sandbox paths for both sides', () => {
    new File(cacheUri('a.txt')).move(new File(cacheUri('b.txt')))
    expect(native.movePathSync).toHaveBeenCalledWith(`${CACHE_PATH}/a.txt`, `${CACHE_PATH}/b.txt`)
  })
})

describe('expo-file-system harmony shim: Directory', () => {
  it('is idempotent when the directory already exists', () => {
    native.statPathSync.mockReturnValue({ exists: true, isDirectory: true, size: 0 })
    const directory = new Directory(Paths.cache, 'mobile-web')
    expect(directory.exists).toBe(true)
    directory.create({ intermediates: true, idempotent: true })
    expect(native.mkdirPathSync).not.toHaveBeenCalled()
  })

  it('creates intermediate directories and lists typed children', () => {
    const directory = new Directory(Paths.cache, 'mobile-web')
    directory.create({ intermediates: true })
    expect(native.mkdirPathSync).toHaveBeenCalledWith(`${CACHE_PATH}/mobile-web`, true)

    native.listPathSync.mockReturnValue(['manifest.json', 'generations'])
    native.statPathSync
      .mockReturnValueOnce({ exists: true, isDirectory: false, size: 7 })
      .mockReturnValueOnce({ exists: true, isDirectory: true, size: 0 })
    const entries = directory.list()
    expect(entries).toHaveLength(2)
    expect(entries[0]).toBeInstanceOf(File)
    expect(entries[1]).toBeInstanceOf(Directory)
  })

  it('delete and move delegate to the sync primitives', () => {
    const directory = new Directory(Paths.cache, 'mobile-web')
    directory.delete()
    expect(native.deletePathSync).toHaveBeenCalledWith(`${CACHE_PATH}/mobile-web`)
    directory.move(new Directory(Paths.cache, 'mobile-web-2'))
    expect(native.movePathSync).toHaveBeenCalledWith(
      `${CACHE_PATH}/mobile-web`,
      `${CACHE_PATH}/mobile-web-2`
    )
  })
})

describe('expo-file-system harmony shim: legacy API', () => {
  it('getInfoAsync normalizes a native missing entry', async () => {
    native.getInfo.mockResolvedValue({ exists: false, isDirectory: false })
    const uri = cacheUri('gone.bin')
    await expect(getInfoAsync(uri)).resolves.toEqual({
      exists: false,
      isDirectory: false,
      uri
    })
  })
})
