import { beforeEach, describe, expect, it, vi } from 'vitest'

const { native } = vi.hoisted(() => ({
  native: {
    resizeToPng: vi.fn()
  }
}))

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: (name: string) => (name === 'ExpoHarmonyImageManipulator' ? native : undefined)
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

import { ImageManipulator, SaveFormat } from '../../../.expo-harmony/shims/expo-image-manipulator'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('expo-image-manipulator harmony shim', () => {
  it('runs the resize/PNG pipeline against the native module', async () => {
    native.resizeToPng.mockResolvedValue({
      base64: 'cmVzaXplZA==',
      width: 320,
      height: 240
    })

    const context = ImageManipulator.manipulate('file://cache/source.png')
    context.resize({ width: 320, height: 240 })
    const rendered = await context.renderAsync()
    const result = await rendered.saveAsync({ format: SaveFormat.PNG, base64: true })

    expect(native.resizeToPng).toHaveBeenCalledWith('file://cache/source.png', 320, 240)
    expect(result).toEqual({
      uri: '',
      base64: 'cmVzaXplZA==',
      width: 320,
      height: 240
    })
    rendered.release()
    context.release()
  })

  it('rejects a save without a resize action rather than guessing dimensions', async () => {
    const rendered = await ImageManipulator.manipulate('file://cache/source.png').renderAsync()
    await expect(rendered.saveAsync({ format: SaveFormat.PNG })).rejects.toThrow(/resize action/)
  })

  it('rejects non-PNG formats because the native encoder is PNG-only', async () => {
    const context = ImageManipulator.manipulate('file://cache/source.png')
    context.resize({ width: 10, height: 10 })
    const rendered = await context.renderAsync()
    await expect(rendered.saveAsync({ format: SaveFormat.JPEG })).rejects.toThrow(/PNG only/)
  })

  it('rejects zero and non-finite resize targets', () => {
    const context = ImageManipulator.manipulate('file://cache/source.png')
    expect(() => context.resize({ width: 0, height: 10 })).toThrow(/positive/)
    expect(() => context.resize({ width: 10, height: Number.NaN })).toThrow(/positive/)
  })

  it('refuses use after release', async () => {
    const context = ImageManipulator.manipulate('file://cache/source.png')
    context.release()
    expect(() => context.resize({ width: 1, height: 1 })).toThrow(/released/)
    await expect(context.renderAsync()).rejects.toThrow(/released/)
  })

  it('surfaces native errors with their code', async () => {
    native.resizeToPng.mockRejectedValue({ code: 5400101, message: 'decode failed' })
    const context = ImageManipulator.manipulate('file://cache/broken.png')
    context.resize({ width: 8, height: 8 })
    const rendered = await context.renderAsync()
    await expect(rendered.saveAsync({ format: SaveFormat.PNG })).rejects.toThrow(
      '[native:5400101] decode failed'
    )
  })
})
