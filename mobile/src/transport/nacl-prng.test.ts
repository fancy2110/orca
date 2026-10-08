import { describe, expect, it, vi } from 'vitest'
import { installNaclPrng } from './nacl-prng'

vi.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) => new Uint8Array(length).fill(7)
}))

type PrngFn = (x: Uint8Array, n: number) => void

describe('installNaclPrng', () => {
  it('installs a PRNG that fills exactly n bytes', () => {
    const installed: PrngFn[] = []
    const fakeNacl = {
      setPRNG(fn: PrngFn): void {
        installed.push(fn)
      }
    }

    installNaclPrng(fakeNacl)
    expect(installed).toHaveLength(1)

    const target = new Uint8Array(8)
    installed[0](target, 5)

    expect(Array.from(target)).toEqual([7, 7, 7, 7, 7, 0, 0, 0])
  })
})
