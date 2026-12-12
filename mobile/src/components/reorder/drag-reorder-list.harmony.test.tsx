import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const animated = vi.hoisted(() => {
  const springs: { toValue: unknown }[] = []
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
  const timing = () => ({
    start: (cb?: (r: { finished: boolean }) => void) => cb?.({ finished: true })
  })
  const spring = (_v: unknown, config: { toValue: number }) => {
    springs.push({ toValue: config.toValue })
    return { start: (cb?: (r: { finished: boolean }) => void) => cb?.({ finished: true }) }
  }
  return { Value, timing, spring, springs }
})

const pan = vi.hoisted(() => ({
  // Why: one PanResponder per row; creation order follows the rendered key order.
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: hoisted empty-array literal needs the generic element type for typed push() in the PanResponder mock.
  configs: [] as Array<Record<string, (...args: unknown[]) => unknown>>
}))

const haptics = vi.hoisted(() => ({
  medium: vi.fn(),
  selection: vi.fn()
}))

vi.mock('react-native', () => ({
  View: 'View',
  StyleSheet: {
    create: <T,>(styles: T) => styles,
    hairlineWidth: 1
  },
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
    View: 'AnimatedView'
  }
}))
vi.mock('lucide-react-native', () => ({ GripVertical: 'GripVertical' }))
vi.mock('../../platform/haptics/haptics', () => ({
  triggerMediumImpact: haptics.medium,
  triggerSelection: haptics.selection
}))

import { DragReorderList, type HarmonyScrollRef } from './DragReorderList.harmony'

type Item = { id: string }
const ITEMS: Item[] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
const ROW_HEIGHT = 56

function makeScrollRef(offset: { value: number }) {
  const scrollTo = vi.fn()
  // x, y, width, height, pageX, pageY — a 400px viewport docked 100px from screen top.
  const measure = vi.fn((cb: (...v: number[]) => void) => cb(0, 0, 300, 400, 0, 100))
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: test double for the host ScrollView; the list reaches only measure/scrollTo, which this fake implements.
  const scrollRef = { current: { measure, scrollTo } } as unknown as HarmonyScrollRef
  return { scrollRef, scrollTo, measure, offset }
}

function renderList(
  onReorder: (keys: string[]) => void,
  onDragActiveChange: (active: boolean) => void = () => {},
  offset: { value: number } = { value: 200 },
  contentHeight: { value: number } = { value: 1200 }
): { renderer: ReactTestRenderer; scrollTo: ReturnType<typeof vi.fn> } {
  const { scrollRef, scrollTo } = makeScrollRef(offset)
  let renderer!: ReactTestRenderer
  act(() => {
    renderer = create(
      <DragReorderList<Item>
        items={ITEMS}
        itemKey={(item) => item.id}
        rowHeight={ROW_HEIGHT}
        renderRow={(item) => item.id}
        onReorder={onReorder}
        onDragActiveChange={onDragActiveChange}
        scrollRef={scrollRef}
        scrollOffsetY={offset}
        scrollContentHeight={contentHeight}
      />
    )
  })
  return { renderer, scrollTo }
}

function handle(renderer: ReactTestRenderer, rowKey: string) {
  const handles = renderer.root.findAll(
    (candidate) => candidate.props.accessibilityLabel === 'Drag to reorder'
  )
  const index = ITEMS.findIndex((item) => item.id === rowKey)
  return handles[index]!
}

function activateRow(configIndex: number, moveY = 10): void {
  act(() => {
    pan.configs[configIndex]!.onPanResponderGrant?.({}, { moveY })
  })
  act(() => {
    vi.advanceTimersByTime(200)
  })
}

describe('DragReorderList.harmony interim', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    pan.configs.length = 0
    animated.springs.length = 0
    haptics.medium.mockClear()
    haptics.selection.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('commits a reorder through the accessibility move action', () => {
    const onReorder = vi.fn()
    const { renderer } = renderList(onReorder)
    act(() => {
      handle(renderer, 'a').props.onAccessibilityAction({ nativeEvent: { actionName: 'moveDown' } })
    })
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c'])
    act(() => {
      handle(renderer, 'a').props.onAccessibilityAction({ nativeEvent: { actionName: 'moveUp' } })
    })
    // Top row cannot move up, so the second action is a no-op.
    expect(onReorder).toHaveBeenCalledTimes(1)
  })

  it('does nothing when the long press is released before the activation delay', () => {
    const onReorder = vi.fn()
    const onDragActiveChange = vi.fn()
    renderList(onReorder, onDragActiveChange)
    act(() => {
      pan.configs[0]!.onPanResponderGrant?.({}, { moveY: 10 })
    })
    act(() => {
      vi.advanceTimersByTime(120)
    })
    act(() => {
      pan.configs[0]!.onPanResponderRelease?.()
    })
    expect(onDragActiveChange).not.toHaveBeenCalled()
    expect(haptics.medium).not.toHaveBeenCalled()
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('activates after the long press, re-slots on a drag and commits on drop', () => {
    const onReorder = vi.fn()
    const onDragActiveChange = vi.fn()
    renderList(onReorder, onDragActiveChange)

    activateRow(0)
    expect(onDragActiveChange).toHaveBeenCalledWith(true)
    expect(haptics.medium).toHaveBeenCalledTimes(1)

    // 60px down at 56px rows crosses one slot; the scroll offset stays put.
    act(() => {
      pan.configs[0]!.onPanResponderMove?.({}, { dy: 60, moveY: 70 })
    })
    expect(haptics.selection).toHaveBeenCalledTimes(1)

    act(() => {
      pan.configs[0]!.onPanResponderRelease?.()
    })
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c'])
    expect(onDragActiveChange).toHaveBeenLastCalledWith(false)
  })

  it('skips the persisted write when the drop leaves the order unchanged', () => {
    const onReorder = vi.fn()
    renderList(onReorder)
    activateRow(0)
    act(() => {
      pan.configs[0]!.onPanResponderMove?.({}, { dy: 10, moveY: 20 })
    })
    expect(haptics.selection).not.toHaveBeenCalled()
    act(() => {
      pan.configs[0]!.onPanResponderRelease?.()
    })
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('auto-scrolls while the pointer rests in the top edge zone and stops on drop', () => {
    const offset = { value: 200 }
    const { renderer, scrollTo } = renderList(
      () => {},
      () => {},
      offset
    )
    activateRow(0, 120)
    // pointer y=120 is inside the 72px top edge (pageY 100 -> edge starts at 172).
    act(() => {
      pan.configs[0]!.onPanResponderMove?.({}, { dy: 10, moveY: 120 })
    })
    expect(vi.getTimerCount()).toBeGreaterThan(0)

    act(() => {
      vi.advanceTimersByTime(32)
    })
    expect(scrollTo).toHaveBeenCalled()
    expect(offset.value).toBeLessThan(200)

    act(() => {
      pan.configs[0]!.onPanResponderRelease?.()
    })
    const timersAfterDrop = vi.getTimerCount()
    scrollTo.mockClear()
    act(() => {
      vi.advanceTimersByTime(64)
    })
    expect(scrollTo).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(timersAfterDrop)
    renderer.unmount()
  })

  it('clears the edge timer when the list unmounts mid-drag', () => {
    const offset = { value: 200 }
    const { renderer } = renderList(
      () => {},
      () => {},
      offset
    )
    activateRow(0, 120)
    act(() => {
      pan.configs[0]!.onPanResponderMove?.({}, { dy: 10, moveY: 120 })
    })
    const timersWhileDragging = vi.getTimerCount()
    expect(timersWhileDragging).toBeGreaterThan(0)
    act(() => {
      renderer.unmount()
    })
    act(() => {
      vi.advanceTimersByTime(64)
    })
    // No interval survived the unmount (only Vitest internals may remain, never ours twice over).
    expect(vi.getTimerCount()).toBeLessThan(timersWhileDragging)
  })

  it('springs inactive rows to their slot positions', () => {
    renderList(() => {})
    activateRow(0)
    act(() => {
      pan.configs[0]!.onPanResponderMove?.({}, { dy: 60, moveY: 70 })
    })
    act(() => {
      pan.configs[0]!.onPanResponderRelease?.()
    })
    expect(animated.springs).toContainEqual({ toValue: 0 })
    expect(animated.springs).toContainEqual({ toValue: ROW_HEIGHT })
  })

  it('has no Reanimated or gesture-handler import in the variant source', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./DragReorderList.harmony.tsx', import.meta.url)),
      'utf8'
    )
    expect(source).not.toContain('react-native-reanimated')
    expect(source).not.toContain('react-native-gesture-handler')
  })
})
