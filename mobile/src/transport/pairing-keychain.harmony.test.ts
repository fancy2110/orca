import { describe, expect, it, vi } from 'vitest'

const { native } = vi.hoisted(() => ({
  native: {
    setItem: vi.fn(),
    getItem: vi.fn(),
    deleteItem: vi.fn()
  }
}))

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    getEnforcing: () => native
  }
}))

import {
  deletePairingKeychainItem,
  readPairingKeychainItem,
  writePairingKeychainItem
} from './pairing-keychain.harmony'

describe('pairing-keychain.harmony', () => {
  it('delegates reads and writes to the OrcaKeychain module', async () => {
    native.getItem.mockResolvedValue('secret-value')
    await expect(readPairingKeychainItem('k')).resolves.toBe('secret-value')
    await writePairingKeychainItem('k', 'v')
    await deletePairingKeychainItem('k')

    expect(native.getItem).toHaveBeenCalledWith('k')
    expect(native.setItem).toHaveBeenCalledWith('k', 'v')
    expect(native.deleteItem).toHaveBeenCalledWith('k')
  })
})
