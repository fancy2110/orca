import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { ReactElement } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const animated = vi.hoisted(() => {
  const springs: { toValue: unknown }[] = []
  const timings: { toValue: unknown; duration: number | undefined }[] = []
  const parallels: number[] = []
  class Value {
    constructor(public value: number) {}
    setValue(next: number): void {
      this.value = next
    }
    stopAnimation(): void {}
    interpolate(): { __interpolated: true } {
      return { __interpolated: true }
    }
  }
  const timing = (_value: unknown, config: { toValue: number; duration?: number }) => {
    timings.push({ toValue: config.toValue, duration: config.duration })
    return { start: (cb?: (result: { finished: boolean }) => void) => cb?.({ finished: true }) }
  }
  const spring = (_value: unknown, config: { toValue: number }) => {
    springs.push({ toValue: config.toValue })
    return { start: (cb?: (result: { finished: boolean }) => void) => cb?.({ finished: true }) }
  }
  const parallel = (animations: unknown[]) => {
    parallels.push(animations.length)
    return { start: (cb?: (result: { finished: boolean }) => void) => cb?.({ finished: true }) }
  }
  return {
    Value,
    timing,
    spring,
    parallel,
    springs,
    timings,
    parallels,
    add: () => ({ __add: true }),
    multiply: () => ({ __multiply: true })
  }
})

const pan = vi.hoisted(() => ({
  // Why: one PanResponder per mounted drawer; keep the config so tests can drive gestures.
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.
  configs: [] as Array<Record<string, (...args: unknown[]) => unknown>>

}))
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast matches the module's declared contract.
const backClaim = vi.hoisted(() => ({ current: null as null | (() => boolean) }))


vi.mock('react-native', () => ({
  Keyboard: { dismiss: () => {} },
  Platform: {
    OS: 'harmony',
    select: (options: Record<string, unknown>) => options.harmony ?? options.default
  },
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  StyleSheet: {
    create: <T,>(styles: T) => styles,
    absoluteFill: { position: 'absolute' },
    absoluteFillObject: { position: 'absolute' },
    hairlineWidth: 1
  },
  View: 'View',
  useWindowDimensions: () => ({ width: 390, height: 844 }),
  PanResponder: {
    create: (config: Record<string, (...args: unknown[]) => unknown>) => {
      pan.configs.push(config)
      return { panHandlers: {} }
    }
  },
  Animated: {
    Value: animated.Value,
    timing: animated.timing,
    spring: animated.spring,
    parallel: animated.parallel,
    add: animated.add,
    multiply: animated.multiply,
    View: 'AnimatedView',
    ScrollView: 'AnimatedScrollView'
  }
}))
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 62, bottom: 34, left: 0, right: 0 })
}))
vi.mock('../navigation/use-back-claim', () => ({
  useBackClaim: (claim: null | (() => boolean)) => {
    backClaim.current = claim
  }
}))
vi.mock('../layout/responsive-layout', () => ({
  useResponsiveLayout: () => ({ isWideLayout: false, modalMaxWidth: 500 })
}))

import { RightDrawer } from './RightDrawer.harmony'

function drawer(visible: boolean, onClose: () => void): ReactElement {
  return (
    <RightDrawer visible={visible} onClose={onClose}>
      {null}
    </RightDrawer>
  )
}

function render(visible: boolean, onClose = () => {}): ReactTestRenderer {
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(drawer(visible, onClose))
  })
  return renderer
}

describe('RightDrawer.harmony interim', () => {
  beforeEach(() => {
    animated.springs.length = 0
    animated.timings.length = 0
    animated.parallels.length = 0
    pan.configs.length = 0
    backClaim.current = null
  })

  it('stays unmounted while closed and mounts before the open animation', () => {
    const closed = render(false)
    expect(closed.toJSON()).toBeNull()
    const open = render(true)
    expect(open.toJSON()).not.toBeNull()
    expect(animated.timings).toContainEqual({ toValue: 1, duration: 180 })
  })

  it('runs the hide timing and unmounts once the close animation finishes', () => {
    const renderer = render(true)
    act(() => renderer.update(drawer(false, () => {})))
    expect(animated.timings).toContainEqual({ toValue: 0, duration: 150 })
    // The finished-callback path flips the mount gate; null means onHidden ran.
    expect(renderer.toJSON()).toBeNull()
  })

  it('dismisses through the backdrop pressable', () => {
    const onClose = vi.fn()
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.
    const renderer = render(true, onClose)
    const backdrop = renderer.root.find((candidate) => {
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast matches the module's declared contract.
      const style = candidate.props.style as { position?: string } | undefined

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast to type matches the module's declared contract.
      return style?.position === 'absolute' && typeof candidate.props.onPress === 'function'
    })
    act(() => {
// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: cast matches the module's declared contract.
      ;(backdrop.props.onPress as () => void)()

    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('claims the back key while visible and releases it while hidden', () => {
    const renderer = render(true)
    expect(typeof backClaim.current).toBe('function')
    act(() => renderer.update(drawer(false, () => {})))
    expect(backClaim.current).toBeNull()
  })

  it('only claims horizontal pans past the activation offset', () => {
    render(true)
    const responder = pan.configs[0]!
    const shouldClaim = (dx: number, dy: number) =>
      responder.onMoveShouldSetPanResponder?.({}, { dx, dy })
    expect(shouldClaim(10, 2)).toBe(true)
    expect(shouldClaim(-10, 2)).toBe(true)
    expect(shouldClaim(5, 0)).toBe(false)
    expect(shouldClaim(10, 30)).toBe(false)
  })

  it('dismisses on a rightward drag past the threshold', () => {
    const onClose = vi.fn()
    render(true, onClose)
    const responder = pan.configs[0]!
    act(() => {
      responder.onPanResponderGrant?.()
    })
    act(() => {
      responder.onPanResponderMove?.({}, { dx: 100 })
    })
    act(() => {
      responder.onPanResponderRelease?.({}, { dx: 100, vx: 0 })
    })
    expect(animated.parallels).toContain(2)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('dismisses on a fast fling even when the travel is short', () => {
    const onClose = vi.fn()
    render(true, onClose)
    const responder = pan.configs[0]!
    act(() => {
      responder.onPanResponderGrant?.()
    })
    act(() => {
      responder.onPanResponderRelease?.({}, { dx: 10, vx: 600 })
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('springs back when the drag stays inside the dismiss threshold', () => {
    const onClose = vi.fn()
    render(true, onClose)
    const responder = pan.configs[0]!
    act(() => {
      responder.onPanResponderGrant?.()
    })
    act(() => {
      responder.onPanResponderMove?.({}, { dx: 30 })
    })
    act(() => {
      responder.onPanResponderRelease?.({}, { dx: 30, vx: 0 })
    })
    expect(animated.springs).toContainEqual({ toValue: 0 })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('dampens inward drags with the rubber-band factor', () => {
    render(true)
    const responder = pan.configs[0]!
    const setValue = vi.spyOn(animated.Value.prototype, 'setValue').mockImplementation(() => {})
    act(() => {
      responder.onPanResponderGrant?.()
    })
    act(() => {
      responder.onPanResponderMove?.({}, { dx: -40 })
    })
    expect(setValue.mock.calls.flat()).toContain(-10)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('has no Reanimated or gesture-handler import in the variant source', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./RightDrawer.harmony.tsx', import.meta.url)),
      'utf8'
    )
    expect(source).not.toContain('react-native-reanimated')
    expect(source).not.toContain('react-native-gesture-handler')
  })
})
