// TEMPORARY INTERIM VARIANT — Reanimated 4 has no Harmony HAR, so the shared
// DragReorderList.tsx (Reanimated worklets + gesture-handler) red-screens on
// Harmony. This is a JS-driven RN Animated/PanResponder port with identical
// props, drag math, haptics and accessibility behavior.
// TODO(interim-removal): delete this file once RNOH 0.84 + toolkit v2 land and
// the reanimated/worklets HARs are available, restoring the unified implementation.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Animated, PanResponder, View, type NativeMethods, type ScrollView } from 'react-native'
import { GripVertical } from 'lucide-react-native'
import { paletteForScheme } from '../../theme/mobile-theme'
import { useMobileTranslation } from '../../i18n/use-mobile-translation'
const colors = paletteForScheme('dark')
import { triggerMediumImpact, triggerSelection } from '../../platform/haptics/haptics'
import {
  clampDragReorderIndex,
  dragReorderPositionsFromKeys,
  moveDragReorderKey,
  orderedKeysFromDragReorderPositions,
  type DragReorderPositions
} from './drag-reorder-positions'
import { dragReorderListStyles as styles } from '../drag-reorder-list-styles'

const ROW_SPRING = { damping: 28, stiffness: 350 }
const LONG_PRESS_ACTIVATION_MS = 200
// Why: joins row keys into a change-detection signature; NUL cannot occur in
// a key, so the joined string is unambiguous.
const KEY_SEPARATOR = '\u0000'
// Why: drags near the viewport edges scroll the outer ScrollView so rows can
// travel further than one screen; speed ramps up the closer the finger gets.
const AUTO_SCROLL_EDGE = 72
const AUTO_SCROLL_MAX_SPEED = 560
const AUTO_SCROLL_TICK_MS = 16

// Structurally compatible with the reanimated refs/shared values the shared
// TerminalShortcutSettings forwards; at runtime these are plain holders here.
export type HarmonyScrollRef = { current: (ScrollView & NativeMethods) | null }
type HarmonySharedNumber = { value: number }

type DragState = {
  dragStartTop: number
  dragStartScrollY: number
  translationY: number
  pointerAbsY: number
}

export type DragReorderListProps<ItemT> = {
  items: ItemT[]
  itemKey: (item: ItemT) => string
  rowHeight: number
  renderRow: (item: ItemT) => ReactNode
  /** Called with every item key in the new order after a drop changes it. */
  onReorder: (orderedKeys: string[]) => void
  /** Lets the owning screen disable its ScrollView while a row is held. */
  onDragActiveChange?: (active: boolean) => void
  scrollRef: HarmonyScrollRef
  scrollOffsetY: HarmonySharedNumber
  scrollContentHeight: HarmonySharedNumber
}

export function DragReorderList<ItemT>({
  items,
  itemKey,
  rowHeight,
  renderRow,
  onReorder,
  onDragActiveChange,
  scrollRef,
  scrollOffsetY,
  scrollContentHeight
}: DragReorderListProps<ItemT>): React.JSX.Element {
  const keys = items.map(itemKey)
  const count = keys.length
  const keySignature = keys.join(KEY_SEPARATOR)

  const [positions, setPositions] = useState<DragReorderPositions>(() =>
    dragReorderPositionsFromKeys(keys)
  )
  const positionsRef = useRef(positions)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const activeKeyRef = useRef<string | null>(null)
  const countRef = useRef(count)
  countRef.current = count
  const rowTopsRef = useRef(new Map<string, Animated.Value>())
  const dragStateRef = useRef<DragState>({
    dragStartTop: 0,
    dragStartScrollY: 0,
    translationY: 0,
    pointerAbsY: 0
  })
  const edgeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastTickAtRef = useRef(0)
  const onDragActiveChangeRef = useRef(onDragActiveChange)
  onDragActiveChangeRef.current = onDragActiveChange

  // Why: rows can be added, removed, or reordered by the owning screen;
  // rebuild the position map whenever the rendered key order changes.
  useEffect(() => {
    const rebuilt = dragReorderPositionsFromKeys(
      keySignature ? keySignature.split(KEY_SEPARATOR) : []
    )
    positionsRef.current = rebuilt
    setPositions(rebuilt)
  }, [keySignature])

  const stopAutoScroll = useCallback((): void => {
    if (edgeTimerRef.current !== null) {
      clearInterval(edgeTimerRef.current)
      edgeTimerRef.current = null
    }
  }, [])

  useEffect(() => stopAutoScroll, [stopAutoScroll])

  const updateDragPosition = useCallback(
    (key: string): void => {
      const drag = dragStateRef.current
      const rawTop =
        drag.dragStartTop + drag.translationY + (scrollOffsetY.value - drag.dragStartScrollY)
      const top = Math.min(Math.max(rawTop, 0), Math.max(0, (countRef.current - 1) * rowHeight))
      rowTopsRef.current.get(key)?.setValue(top)
      const target = clampDragReorderIndex(Math.round(top / rowHeight), countRef.current)
      if ((positionsRef.current[key] ?? 0) !== target) {
        const next = moveDragReorderKey(positionsRef.current, key, target)
        positionsRef.current = next
        setPositions(next)
        triggerSelection()
      }
    },
    [rowHeight, scrollOffsetY]
  )

  const tickAutoScroll = useCallback((): void => {
    const key = activeKeyRef.current
    if (key === null) {
      stopAutoScroll()
      return
    }
    const scrollView = scrollRef.current
    if (!scrollView) {
      updateDragPosition(key)
      return
    }
    scrollView.measure((_x, _y, _width, height, _pageX, pageY) => {
      if (activeKeyRef.current !== key) {
        stopAutoScroll()
        return
      }
      const pointerY = dragStateRef.current.pointerAbsY
      const topEdge = pageY + AUTO_SCROLL_EDGE
      const bottomEdge = pageY + height - AUTO_SCROLL_EDGE
      let velocity = 0
      if (pointerY < topEdge) {
        velocity = -AUTO_SCROLL_MAX_SPEED * Math.min(1, (topEdge - pointerY) / AUTO_SCROLL_EDGE)
      } else if (pointerY > bottomEdge) {
        velocity = AUTO_SCROLL_MAX_SPEED * Math.min(1, (pointerY - bottomEdge) / AUTO_SCROLL_EDGE)
      }
      if (velocity !== 0) {
        const now = Date.now()
        const dtMs = lastTickAtRef.current === 0 ? AUTO_SCROLL_TICK_MS : now - lastTickAtRef.current
        lastTickAtRef.current = now
        const maxOffset = Math.max(0, scrollContentHeight.value - height)
        const next = Math.min(
          Math.max(scrollOffsetY.value + (velocity * dtMs) / 1000, 0),
          maxOffset
        )
        if (next !== scrollOffsetY.value) {
          scrollOffsetY.value = next
          scrollView.scrollTo({ y: next, animated: false })
        }
      } else {
        lastTickAtRef.current = Date.now()
      }
      updateDragPosition(key)
    })
  }, [scrollRef, scrollOffsetY, scrollContentHeight, stopAutoScroll, updateDragPosition])

  // Why: the interval only runs while the held pointer sits in an edge zone;
  // entering starts it, leaving or dropping clears it, unmount always clears.
  const evaluateAutoScrollZone = useCallback((): void => {
    const key = activeKeyRef.current
    const scrollView = scrollRef.current
    if (key === null || !scrollView) {
      stopAutoScroll()
      return
    }
    scrollView.measure((_x, _y, _width, height, _pageX, pageY) => {
      if (activeKeyRef.current !== key) {
        stopAutoScroll()
        return
      }
      const pointerY = dragStateRef.current.pointerAbsY
      const inEdgeZone =
        pointerY < pageY + AUTO_SCROLL_EDGE || pointerY > pageY + height - AUTO_SCROLL_EDGE
      if (inEdgeZone && edgeTimerRef.current === null) {
        lastTickAtRef.current = 0
        edgeTimerRef.current = setInterval(tickAutoScroll, AUTO_SCROLL_TICK_MS)
      } else if (!inEdgeZone && edgeTimerRef.current !== null) {
        stopAutoScroll()
      }
    })
  }, [scrollRef, stopAutoScroll, tickAutoScroll])

  const handleDragActiveChange = useCallback((active: boolean): void => {
    onDragActiveChangeRef.current?.(active)
  }, [])

  const commitReorder = useCallback(
    (orderedKeys: string[]): void => {
      // Why: a cancelled or no-op drag should not trigger a persisted write.
      if (orderedKeys.join(KEY_SEPARATOR) !== keySignature) {
        onReorder(orderedKeys)
      }
    },
    [onReorder, keySignature]
  )

  const activate = useCallback(
    (rowKey: string, absoluteY: number): void => {
      const index = positionsRef.current[rowKey] ?? 0
      dragStateRef.current = {
        dragStartTop: index * rowHeight,
        dragStartScrollY: scrollOffsetY.value,
        translationY: 0,
        pointerAbsY: absoluteY
      }
      activeKeyRef.current = rowKey
      setActiveKey(rowKey)
      handleDragActiveChange(true)
      triggerMediumImpact()
    },
    [rowHeight, scrollOffsetY, handleDragActiveChange]
  )

  const dragMove = useCallback(
    (rowKey: string, translationY: number, absoluteY: number): void => {
      if (activeKeyRef.current !== rowKey) {
        return
      }
      dragStateRef.current.translationY = translationY
      dragStateRef.current.pointerAbsY = absoluteY
      updateDragPosition(rowKey)
      evaluateAutoScrollZone()
    },
    [updateDragPosition, evaluateAutoScrollZone]
  )

  const dragEnd = useCallback(
    (rowKey: string): void => {
      stopAutoScroll()
      if (activeKeyRef.current !== rowKey) {
        return
      }
      activeKeyRef.current = null
      const orderedKeys = orderedKeysFromDragReorderPositions(positionsRef.current)
      setActiveKey(null)
      commitReorder(orderedKeys)
      handleDragActiveChange(false)
    },
    [stopAutoScroll, commitReorder, handleDragActiveChange]
  )

  // Why: screen-reader users can't long-press-drag; the handle exposes
  // move up/down accessibility actions that commit the same reorder.
  const moveRowByAccessibilityAction = useCallback(
    (key: string, delta: number): void => {
      const fromIndex = keys.indexOf(key)
      if (fromIndex === -1) {
        return
      }
      const toIndex = Math.min(Math.max(fromIndex + delta, 0), keys.length - 1)
      if (toIndex === fromIndex) {
        return
      }
      const next = [...keys]
      next.splice(fromIndex, 1)
      next.splice(toIndex, 0, key)
      onReorder(next)
    },
    [keys, onReorder]
  )

  const registerRowTop = useCallback((key: string, top: Animated.Value): void => {
    rowTopsRef.current.set(key, top)
  }, [])
  const unregisterRowTop = useCallback((key: string): void => {
    rowTopsRef.current.delete(key)
  }, [])

  return (
    <View style={{ height: count * rowHeight }}>
      {items.map((item) => {
        const rowKey = itemKey(item)
        return (
          <DragReorderRow
            key={rowKey}
            rowKey={rowKey}
            rowHeight={rowHeight}
            index={positions[rowKey] ?? 0}
            isActive={activeKey === rowKey}
            onActivate={activate}
            onDragMove={dragMove}
            onDragEnd={dragEnd}
            registerTop={registerRowTop}
            unregisterTop={unregisterRowTop}
            onAccessibilityMove={moveRowByAccessibilityAction}
          >
            {renderRow(item)}
          </DragReorderRow>
        )
      })}
    </View>
  )
}

type DragReorderRowProps = {
  rowKey: string
  rowHeight: number
  index: number
  isActive: boolean
  onActivate: (rowKey: string, absoluteY: number) => void
  onDragMove: (rowKey: string, translationY: number, absoluteY: number) => void
  onDragEnd: (rowKey: string) => void
  registerTop: (rowKey: string, top: Animated.Value) => void
  unregisterTop: (rowKey: string) => void
  onAccessibilityMove: (rowKey: string, delta: number) => void
  children: ReactNode
}

function DragReorderRow({
  rowKey,
  rowHeight,
  index,
  isActive,
  onActivate,
  onDragMove,
  onDragEnd,
  registerTop,
  unregisterTop,
  onAccessibilityMove,
  children
}: DragReorderRowProps): React.JSX.Element {
  const t = useMobileTranslation()
  const top = useRef(new Animated.Value(index * rowHeight)).current
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activatedRef = useRef(false)

  useEffect(() => {
    registerTop(rowKey, top)
    return () => unregisterTop(rowKey)
  }, [rowKey, top, registerTop, unregisterTop])

  // Why: while held the parent drives `top` directly; on release the row
  // springs to its slot from wherever the finger dropped it.
  useEffect(() => {
    if (isActive) {
      return
    }
    Animated.spring(top, {
      toValue: index * rowHeight,
      ...ROW_SPRING,
      useNativeDriver: false
    }).start()
  }, [isActive, index, rowHeight, top])

  useEffect(
    () => (): void => {
      if (longPressTimerRef.current !== null) {
        clearTimeout(longPressTimerRef.current)
      }
    },
    []
  )

  const finish = useCallback((): void => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
    if (activatedRef.current) {
      activatedRef.current = false
      onDragEnd(rowKey)
    }
  }, [onDragEnd, rowKey])

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Why: the grip is the dedicated drag affordance, so claiming its
        // touch immediately mirrors the gesture-handler long-press pan.
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (_event, gesture) => {
          activatedRef.current = false
          longPressTimerRef.current = setTimeout(() => {
            activatedRef.current = true
            onActivate(rowKey, gesture.moveY)
          }, LONG_PRESS_ACTIVATION_MS)
        },
        onPanResponderMove: (_event, gesture) => {
          if (!activatedRef.current) {
            return
          }
          onDragMove(rowKey, gesture.dy, gesture.moveY)
        },
        onPanResponderRelease: finish,
        onPanResponderTerminate: finish
      }),
    [finish, onActivate, onDragMove, rowKey]
  )

  return (
    <Animated.View
      style={[
        styles.row,
        { height: rowHeight },
        {
          top,
          zIndex: isActive ? 2 : 0,
          elevation: isActive ? 4 : 0,
          shadowOpacity: isActive ? 0.3 : 0,
          backgroundColor: isActive ? colors.bgRaised : colors.bgPanel,
          transform: [{ scale: isActive ? 1.02 : 1 }]
        }
      ]}
    >
      <View style={styles.rowContent}>{children}</View>
      <View
        style={styles.handle}
        {...panResponder.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('components.dragReorderRow.dragToReorder', 'Drag to reorder')}
        accessibilityHint={t('components.dragReorderRow.dragReorderHint', 'Use the move up and move down actions to reorder without dragging')}
        accessibilityActions={[
          { name: 'moveUp', label: t('components.dragReorderRow.moveUp', 'Move up') },
          { name: 'moveDown', label: t('components.dragReorderRow.moveDown', 'Move down') }
        ]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'moveUp') {
            onAccessibilityMove(rowKey, -1)
          } else if (event.nativeEvent.actionName === 'moveDown') {
            onAccessibilityMove(rowKey, 1)
          }
        }}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <GripVertical size={18} color={colors.textMuted} />
      </View>
      <View style={styles.rowSeparator} />
    </Animated.View>
  )
}
