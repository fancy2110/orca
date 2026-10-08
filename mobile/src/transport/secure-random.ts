import * as ExpoCrypto from 'expo-crypto'

export function getSecureRandomBytes(byteLength: number): Uint8Array {
  return ExpoCrypto.getRandomBytes(byteLength)
}

export function randomUuid(): string {
  return ExpoCrypto.randomUUID()
}
