import { TurboModuleRegistry, type TurboModule } from 'react-native'

// HUKS holds the AES-256-GCM key; ciphertext lives in a private Preferences file.
type KeychainNativeModule = TurboModule & {
  setItem(key: string, value: string): Promise<void>
  getItem(key: string): Promise<string | null>
  deleteItem(key: string): Promise<void>
}

const keychain = TurboModuleRegistry.getEnforcing<KeychainNativeModule>('OrcaKeychain')

export function readPairingKeychainItem(key: string): Promise<string | null> {
  return keychain.getItem(key)
}

export function writePairingKeychainItem(key: string, value: string): Promise<void> {
  return keychain.setItem(key, value)
}

export function deletePairingKeychainItem(key: string): Promise<void> {
  return keychain.deleteItem(key)
}

export function resetPairingKeychainForTests(): void {
  // Native module owns no JS-side cache.
}
