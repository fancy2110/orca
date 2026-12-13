import { beforeEach, describe, expect, it, vi } from 'vitest'

const { native } = vi.hoisted(() => ({
  native: {
    getConstants: vi.fn(() => ({})),
    activate: vi.fn(() => Promise.resolve(true)),
    deactivate: vi.fn(() => Promise.resolve()),
    isActive: vi.fn(() => false)
  }
}))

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
  ExpoKeepAwakeTag,
  activateKeepAwake,
  activateKeepAwakeAsync,
  deactivateKeepAwake,
  isAvailableAsync
} from '../../../.expo-harmony/shims/expo-keep-awake'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('expo-keep-awake harmony shim', () => {
  it('activates with the default tag when none is given', async () => {
    await activateKeepAwakeAsync()
    expect(native.activate).toHaveBeenCalledWith(ExpoKeepAwakeTag)
  })

  it('forwards a custom tag and supports the sync alias', async () => {
    await activateKeepAwake('custom-tag')
    expect(native.activate).toHaveBeenCalledWith('custom-tag')
  })

  it('deactivates by tag', async () => {
    await deactivateKeepAwake('custom-tag')
    expect(native.deactivate).toHaveBeenCalledWith('custom-tag')
  })

  it('reports availability from module registration', async () => {
    await expect(isAvailableAsync()).resolves.toBe(true)
  })

  it('rejects addListener because Harmony has no expo event surface', async () => {
    await expect(async () => {
      const mod = await import('../../../.expo-harmony/shims/expo-keep-awake')
      mod.addListener()
    }).rejects.toThrow(/available/i)
  })
})
