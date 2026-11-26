import { beforeEach, describe, expect, it, vi } from 'vitest'

const { native } = vi.hoisted(() => ({
  native: {
    setString: vi.fn(),
    getString: vi.fn(),
    hasString: vi.fn(),
    setImage: vi.fn(),
    getImage: vi.fn(),
    hasImage: vi.fn()
  }
}))

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: (name: string) => (name === 'ExpoHarmonyClipboard' ? native : undefined)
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

import * as Clipboard from '../../../.expo-harmony/shims/expo-clipboard'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('expo-clipboard harmony shim', () => {
  it('delegates text verbs to the system pasteboard module', async () => {
    native.setString.mockResolvedValue(true)
    native.getString.mockResolvedValue('copied text')
    native.hasString.mockResolvedValue(true)

    await expect(Clipboard.setStringAsync('copied text')).resolves.toBe(true)
    await expect(Clipboard.getStringAsync()).resolves.toBe('copied text')
    await expect(Clipboard.hasStringAsync()).resolves.toBe(true)

    expect(native.setString).toHaveBeenCalledWith('copied text')
  })

  it('passes the clipboard image shape through unchanged, including null', async () => {
    native.getImage.mockResolvedValueOnce(null)
    await expect(Clipboard.getImageAsync({ format: 'png' })).resolves.toBeNull()

    const image = { data: 'aGVsbG8=', size: { width: 12, height: 34 } }
    native.getImage.mockResolvedValueOnce(image)
    await expect(Clipboard.getImageAsync()).resolves.toEqual(image)
  })

  it('hasImageAsync answers the native probe', async () => {
    native.hasImage.mockResolvedValue(false)
    await expect(Clipboard.hasImageAsync()).resolves.toBe(false)
  })

  it('setImageAsync forwards the base64 data field of an image ref', async () => {
    native.setImage.mockResolvedValue(undefined)
    await Clipboard.setImageAsync({ data: 'aGVsbG8=', size: { width: 1, height: 1 } })
    expect(native.setImage).toHaveBeenCalledWith('aGVsbG8=')
  })

  it('routes setUrlAsync through the text record and reads it back', async () => {
    native.setString.mockResolvedValue(true)
    native.getString.mockResolvedValue('https://example.com')
    await Clipboard.setUrlAsync('https://example.com')
    await expect(Clipboard.getUrlAsync()).resolves.toBe('https://example.com')
  })
})
