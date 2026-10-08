import { TurboModuleRegistry, type TurboModule } from 'react-native'

type SecureRandomNativeModule = TurboModule & {
  getRandomBytes(byteLength: number): string
}

const secureRandom = TurboModuleRegistry.getEnforcing<SecureRandomNativeModule>('OrcaSecureRandom')

export function getSecureRandomBytes(byteLength: number): Uint8Array {
  const hex = secureRandom.getRandomBytes(byteLength)
  const bytes = new Uint8Array(byteLength)
  for (let i = 0; i < byteLength; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

export function randomUuid(): string {
  const bytes = getSecureRandomBytes(16)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
  return (
    `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-` +
    `${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`
  )
}
