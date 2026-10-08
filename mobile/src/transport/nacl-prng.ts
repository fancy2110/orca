import { getSecureRandomBytes } from './secure-random'

type NaclPrngSink = {
  setPRNG(fn: (x: Uint8Array, n: number) => void): void
}

export function installNaclPrng(naclInstance: NaclPrngSink): void {
  // Hermes lacks crypto.getRandomValues, which tweetnacl requires.
  naclInstance.setPRNG((x: Uint8Array, n: number) => {
    x.set(getSecureRandomBytes(n))
  })
}
