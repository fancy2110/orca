import { beforeEach, describe, expect, it, vi } from 'vitest'

const { native } = vi.hoisted(() => ({
  native: {
    pick: vi.fn()
  }
}))

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: (name: string) => (name === 'ExpoHarmonyDocumentPicker' ? native : undefined)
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

import { getDocumentAsync } from '../../../.expo-harmony/shims/expo-document-picker'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('expo-document-picker harmony shim', () => {
  it('passes multiple and type through and maps assets', async () => {
    native.pick.mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: 'file://docs/1/report.pdf',
          name: 'report.pdf',
          size: 1234,
          mimeType: 'application/pdf'
        }
      ]
    })

    const result = await getDocumentAsync({ type: '*/*', multiple: true })

    expect(native.pick).toHaveBeenCalledWith({ multiple: true, type: '*/*' })
    expect(result).toEqual({
      canceled: false,
      assets: [
        {
          uri: 'file://docs/1/report.pdf',
          name: 'report.pdf',
          size: 1234,
          mimeType: 'application/pdf'
        }
      ]
    })
  })

  it('normalizes native cancellation into the expo canceled shape', async () => {
    native.pick.mockResolvedValue({ canceled: true, assets: null })
    await expect(
      getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true })
    ).resolves.toEqual({ canceled: true, assets: null })
  })

  it('treats an empty asset list as canceled', async () => {
    native.pick.mockResolvedValue({ canceled: false, assets: [] })
    await expect(getDocumentAsync()).resolves.toEqual({ canceled: true, assets: null })
  })

  it('wraps native rejections with their code instead of swallowing them', async () => {
    native.pick.mockRejectedValue({ code: 13900001, message: 'Operation not permitted' })
    await expect(getDocumentAsync()).rejects.toThrow('[native:13900001] Operation not permitted')
  })
})
