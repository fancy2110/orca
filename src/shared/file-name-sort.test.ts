import { describe, expect, it, vi } from 'vitest'
import { compareFileNames, sortDirEntries } from './file-name-sort'

describe('compareFileNames', () => {
  it('sorts numeric name segments naturally instead of lexicographically', () => {
    const names = [
      '1 - item.txt',
      '100 - item.txt',
      '2 - item.txt',
      '200 - item.txt',
      '409 - item.txt',
      '41 - item.txt',
      '410 - item.txt',
      '9 - item.txt',
      '99 - item.txt'
    ]
    expect([...names].sort(compareFileNames)).toEqual([
      '1 - item.txt',
      '2 - item.txt',
      '9 - item.txt',
      '41 - item.txt',
      '99 - item.txt',
      '100 - item.txt',
      '200 - item.txt',
      '409 - item.txt',
      '410 - item.txt'
    ])
  })

  it('sorts embedded numbers naturally within alphabetical order', () => {
    expect(['b1.md', 'a10.md', 'a2.md', 'a1.md'].sort(compareFileNames)).toEqual([
      'a1.md',
      'a2.md',
      'a10.md',
      'b1.md'
    ])
  })

  it('breaks numeric-collation ties deterministically instead of readdir order', () => {
    // numeric collation ties "2" with "02"; the code-unit fallback keeps a total order.
    expect(['2.txt', '02.txt'].sort(compareFileNames)).toEqual(['02.txt', '2.txt'])
    expect(['02.txt', '2.txt'].sort(compareFileNames)).toEqual(['02.txt', '2.txt'])
    expect(compareFileNames('a.txt', 'a.txt')).toBe(0)
  })

  it('falls back to code-unit order when Intl is unavailable (RNOH Hermes)', async () => {
    // Harmony's RNOH Hermes ships no Intl; the module must load and stay total.
    vi.stubGlobal('Intl', undefined)
    vi.resetModules()
    try {
      const mod = await import('./file-name-sort')
      expect(mod.fileNameCollator).toBeNull()
      expect(mod.compareFileNames('b.txt', 'a.txt')).toBeGreaterThan(0)
      expect(['10.txt', '2.txt'].sort(mod.compareFileNames)).toEqual(['10.txt', '2.txt'])
      expect(
        mod
          .sortDirEntries([
            { name: 'b', isDirectory: false },
            { name: 'a', isDirectory: true }
          ])
          .map((e) => e.name)
      ).toEqual(['a', 'b'])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('sortDirEntries', () => {
  it('keeps directories first, each group in natural order', () => {
    const entries = [
      { name: '10 - notes', isDirectory: false },
      { name: '2 - src', isDirectory: true },
      { name: '9 - docs.txt', isDirectory: false },
      { name: '10 - assets', isDirectory: true }
    ]
    expect(sortDirEntries(entries).map((e) => e.name)).toEqual([
      '2 - src',
      '10 - assets',
      '9 - docs.txt',
      '10 - notes'
    ])
  })
})
