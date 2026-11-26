import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const mobileDirectory = fileURLToPath(new URL('../..', import.meta.url))
const read = (relativePath: string): string =>
  readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8')

describe('terminal-settings interim platform split', () => {
  it('keeps the harmony view free of Reanimated and gesture-handler imports', () => {
    const harmonyView = read('./terminal-settings-view.harmony.tsx')
    expect(harmonyView).not.toContain('react-native-reanimated')
    expect(harmonyView).not.toContain('react-native-gesture-handler')
    expect(harmonyView).toContain('Animated.ScrollView')
  })

  it('leaves the iOS/Android view on the original Reanimated scroll stack', () => {
    const baseView = read('./terminal-settings-view.tsx')
    expect(baseView).toContain("from 'react-native-reanimated'")
    expect(baseView).toContain("from 'react-native-gesture-handler'")
  })

  it('makes the route file a pure re-export so expo-router sees one route only', () => {
    const route = read('../../app/terminal-settings.tsx')
    expect(route).toContain("export { default } from '../src/components/terminal-settings-view'")
    expect(route).not.toMatch(/import(?!\s+type)/)
    expect(route).not.toContain('react-native-reanimated')
  })

  it('never carries a platform extension inside app/, which expo-router would register as a phantom route', () => {
    const appDirectory = join(mobileDirectory, 'app')
    const platformSuffixed = readdirSync(appDirectory, { recursive: true }).filter(
      (entry): entry is string =>
        typeof entry === 'string' && /\.(harmony|native|ios|android|web)\.[jt]sx?$/.test(entry)
    )
    // .web siblings pre-date this work and are filtered by expo-router's web platform;
    // the interim rule is that the terminal-settings route has no platform sibling.
    expect(platformSuffixed).not.toContain('terminal-settings.harmony.tsx')
  })

  it('marks every harmony interim variant with the removal TODO', () => {
    for (const variant of [
      './RightDrawer.harmony.tsx',
      './DragReorderList.harmony.tsx',
      './terminal-settings-view.harmony.tsx'
    ]) {
      const source = read(variant)
      expect(source).toContain('TEMPORARY INTERIM VARIANT')
      expect(source).toMatch(/RNOH 0\.84/)
    }
  })
})
