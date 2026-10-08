import { type ReactNode, useEffect, useRef, useState } from 'react'
import { View, Pressable, ScrollView, Keyboard, Animated, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { spacing } from '../theme/mobile-theme'
import { resolveBottomDrawerFillHeight } from './bottom-drawer-fill-height'
import { resolveBottomDrawerKeyboardInset } from './bottom-drawer-keyboard-inset'
import { BOTTOM_DRAWER_HIDE_DURATION_MS } from './bottom-drawer-constants'
import { bottomDrawerStyles as styles } from './bottom-drawer-styles'
import { useResponsiveLayout } from '../layout/responsive-layout'
import { useBackClaim } from '../navigation/use-back-claim'
import { currentSoftKeyboardHeight, subscribeSoftKeyboard } from '../platform/keyboard-occlusion'
import { hostOs } from '../platform/host-os'

// Reanimated/Modal have no Harmony native module yet; this is the JS-driven
// in-tree interim. Same props and lifecycle as mounted-bottom-drawer.tsx.

export type MountedBottomDrawerProps = {
  visible: boolean
  onClose: () => void
  onHidden: () => void
  children: ReactNode
  dragContentToDismiss?: boolean
  contentScrollable?: boolean
  fillAvailable?: boolean
  interactive?: boolean
  zIndex?: number
}

const SHOW_DURATION = 180

export function MountedBottomDrawer({
  visible,
  onClose,
  onHidden,
  children,
  contentScrollable = true,
  fillAvailable = false,
  interactive = true,
  zIndex = 1000
}: MountedBottomDrawerProps) {
  const { height: screenHeight } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { isWideLayout, modalMaxWidth } = useResponsiveLayout()
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current
  const [keyboardInset, setKeyboardInset] = useState(0)
  const closingRef = useRef(false)

  const animateTo = (toValue: number, duration: number, done?: () => void): void => {
    Animated.timing(progress, {
      toValue,
      duration,
      useNativeDriver: false
    }).start(({ finished }) => {
      if (finished) {
        done?.()
      }
    })
  }

  const hide = useRef((): void => {
    if (closingRef.current) {
      return
    }
    closingRef.current = true
    Keyboard.dismiss()
    animateTo(0, BOTTOM_DRAWER_HIDE_DURATION_MS, () => {
      onClose()
    })
  }).current

  useEffect(() => {
    if (visible) {
      closingRef.current = false
      animateTo(1, SHOW_DURATION)
      return
    }
    Keyboard.dismiss()
    animateTo(0, BOTTOM_DRAWER_HIDE_DURATION_MS, () => {
      onHidden()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (!visible || !interactive) {
      setKeyboardInset(0)
      return
    }

    const applyKeyboardHeight = (keyboardHeight: number): void => {
      setKeyboardInset(
        resolveBottomDrawerKeyboardInset({
          keyboardHeight,
          bottomInset: insets.bottom,
          fillAvailable,
          platform: hostOs()
        })
      )
    }

    if (fillAvailable) {
      const existing = currentSoftKeyboardHeight()
      if (existing > 0) {
        applyKeyboardHeight(existing)
      }
    }

    const unsubscribe = subscribeSoftKeyboard(
      (height) => applyKeyboardHeight(height),
      () => setKeyboardInset(0)
    )
    return () => {
      unsubscribe()
      setKeyboardInset(0)
    }
  }, [visible, interactive, insets.bottom, fillAvailable])

  useBackClaim(
    visible && interactive
      ? () => {
          hide()
          return true
        }
      : null
  )

  const fillHeight = fillAvailable
    ? resolveBottomDrawerFillHeight({
        screenHeight,
        topInset: insets.top,
        keyboardInset,
        topGap: spacing.lg
      })
    : undefined

  const body = contentScrollable ? (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={fillAvailable && styles.staticContentFill}>{children}</View>
  )

  return (
    <Animated.View
      pointerEvents={visible && interactive ? 'auto' : 'none'}
      style={[
        styles.overlay,
        { zIndex, elevation: zIndex },
        { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) }
      ]}
      accessibilityViewIsModal={interactive}
      aria-modal={interactive}
    >
      <View style={styles.root}>
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) }
          ]}
        >
          {interactive ? <Pressable style={styles.backdropPressable} onPress={hide} /> : null}
        </Animated.View>

        <View style={[styles.anchor, isWideLayout && styles.anchorWide]} pointerEvents="box-none">
          <Animated.View
            testID="bottom-drawer-sheet"
            style={[
              styles.drawer,
              fillAvailable ? styles.drawerFill : null,
              {
                width: '100%',
                maxWidth: isWideLayout ? modalMaxWidth : undefined,
                maxHeight: screenHeight - insets.top - spacing.lg,
                height: fillHeight,
                marginBottom: keyboardInset,
                paddingBottom:
                  fillAvailable && keyboardInset > 0 ? spacing.sm : insets.bottom + spacing.lg,
                transform: [
                  {
                    translateY: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [screenHeight, 0]
                    })
                  }
                ]
              }
            ]}
          >
            <View style={styles.handleHitArea}>
              <View style={styles.handle} />
            </View>
            {body}
            <View style={styles.bottomExtension} />
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  )
}
