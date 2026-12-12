// TEMPORARY INTERIM VARIANT — Reanimated 4 has no Harmony HAR, so the shared
// RightDrawer.tsx (Reanimated + gesture-handler) red-screens on Harmony. This is
// a JS-driven RN Animated/PanResponder port with identical props and lifecycle.
// TODO(interim-removal): delete this file once RNOH 0.84 + toolkit v2 land and
// the reanimated/worklets HARs are available, restoring the unified implementation.
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  View,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Keyboard,
  Animated,
  PanResponder,
  type PanResponderGestureState
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useBackClaim } from '../../navigation/use-back-claim'
import { spacing } from '../../theme/mobile-theme'
// Why: mount-before-commit logic is anchor-agnostic, so the X-axis drawer reuses
// the exact same gate as BottomDrawer rather than duplicating it.
import { resolveBottomDrawerMounted } from '../bottom-drawer/bottom-drawer-mount-state'
import { resolveRightDrawerPanelWidth } from './right-drawer-panel-width'
import { rightDrawerStyles as styles } from '../right-drawer-styles'
import { useResponsiveLayout } from '../../layout/responsive-layout'

const DISMISS_THRESHOLD = 80
const SPRING_CONFIG = { damping: 28, stiffness: 400 }
// Why: leftward drags (negative translateX) pull the panel past its docked edge;
// damp them with a rubber-band factor so the drawer resists over-pulling inward.
const RUBBER_BAND_FACTOR = 0.25
const SHOW_DURATION = 180
const HIDE_DURATION = 150
const HORIZONTAL_ACTIVATION_OFFSET = 8
const DISMISS_VELOCITY = 500

type Props = {
  visible: boolean
  onClose: () => void
  children: ReactNode
  zIndex?: number
  widthPx?: number
}

export function RightDrawer({ visible, onClose, children, zIndex, widthPx }: Props) {
  const [mounted, setMounted] = useState(visible)
  const resolvedMounted = resolveBottomDrawerMounted(visible, mounted)

  // Why: opening drawers should mount before commit; waiting for a passive
  // Effect adds a null render before the drawer can animate in.
  if (resolvedMounted !== mounted) {
    setMounted(resolvedMounted)
  }

  if (!resolvedMounted) {
    return null
  }

  return (
    <MountedRightDrawer
      visible={visible}
      onClose={onClose}
      onHidden={() => setMounted(false)}
      zIndex={zIndex}
      widthPx={widthPx}
    >
      {children}
    </MountedRightDrawer>
  )
}

type MountedRightDrawerProps = Props & {
  onHidden: () => void
}

function MountedRightDrawer({
  visible,
  onClose,
  onHidden,
  children,
  zIndex = 1000,
  widthPx
}: MountedRightDrawerProps) {
  const progress = useRef(new Animated.Value(0)).current
  const dragTranslateX = useRef(new Animated.Value(0)).current
  const { width: screenWidth } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { isWideLayout } = useResponsiveLayout()
  const panelWidth = resolveRightDrawerPanelWidth(screenWidth, isWideLayout, widthPx)

  useEffect(() => {
    if (visible) {
      dragTranslateX.setValue(0)
      Animated.timing(progress, {
        toValue: 1,
        duration: SHOW_DURATION,
        useNativeDriver: false
      }).start()
      return
    }
    Keyboard.dismiss()
    Animated.timing(progress, {
      toValue: 0,
      duration: HIDE_DURATION,
      useNativeDriver: false
    }).start(({ finished }) => {
      if (finished) {
        onHidden()
      }
    })
  }, [onHidden, visible, progress, dragTranslateX])

  // The same seam every session sheet takes: the hardware key natively, and a claim on the shell's
  // key inside the page. The review screen is this drawer's one caller and C4 serves that route
  // from the page, so both halves are reachable.
  useBackClaim(
    visible
      ? () => {
          onClose()
          return true
        }
      : null
  )

  const dismiss = useCallback(() => {
    onClose()
  }, [onClose])

  const panelWidthRef = useRef(panelWidth)
  panelWidthRef.current = panelWidth

  const settleDrag = useCallback(
    (gesture: PanResponderGestureState): void => {
      if (gesture.dx > DISMISS_THRESHOLD || gesture.vx > DISMISS_VELOCITY) {
        const velocity = Math.max(gesture.vx, 800)
        const remaining = panelWidthRef.current - gesture.dx
        const duration = Math.min(Math.max((remaining / velocity) * 1000, 120), 300)
        Animated.parallel([
          Animated.timing(dragTranslateX, {
            toValue: panelWidthRef.current,
            duration,
            useNativeDriver: false
          }),
          Animated.timing(progress, { toValue: 0, duration, useNativeDriver: false })
        ]).start(({ finished }) => {
          if (finished) {
            dismiss()
          }
        })
        return
      }
      Animated.spring(dragTranslateX, {
        toValue: 0,
        ...SPRING_CONFIG,
        useNativeDriver: false
      }).start()
    },
    [dismiss, dragTranslateX, progress]
  )

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Why: claim only horizontal intent past the activation offset so the
        // inner vertical ScrollView keeps its gestures.
        onMoveShouldSetPanResponder: (_event, gesture: PanResponderGestureState) =>
          Math.abs(gesture.dx) >= HORIZONTAL_ACTIVATION_OFFSET &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: () => {
          progress.stopAnimation()
          dragTranslateX.stopAnimation()
        },
        onPanResponderMove: (_event, gesture: PanResponderGestureState) => {
          dragTranslateX.setValue(gesture.dx > 0 ? gesture.dx : gesture.dx * RUBBER_BAND_FACTOR)
        },
        onPanResponderRelease: (_event, gesture: PanResponderGestureState) => {
          settleDrag(gesture)
        },
        onPanResponderTerminate: (_event, gesture: PanResponderGestureState) => {
          settleDrag(gesture)
        }
      }),
    [settleDrag, progress, dragTranslateX]
  )

  const drawerTranslateX = Animated.add(
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [panelWidth, 0],
      extrapolate: 'clamp'
    }),
    dragTranslateX
  )
  const backdropOpacity = Animated.multiply(
    progress,
    dragTranslateX.interpolate({
      inputRange: [0, panelWidth],
      outputRange: [1, 0],
      extrapolate: 'clamp'
    })
  )

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[styles.overlay, { zIndex, elevation: zIndex }]}
      accessibilityViewIsModal
      aria-modal
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
        </Animated.View>

        <View style={styles.anchor} pointerEvents="box-none">
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.drawer,
              {
                width: panelWidth,
                paddingTop: insets.top + spacing.md,
                paddingBottom: insets.bottom + spacing.lg,
                paddingRight: insets.right
              },
              { transform: [{ translateX: drawerTranslateX }] }
            ]}
          >
            <Animated.ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </Animated.ScrollView>
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  )
}
