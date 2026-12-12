import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subscribeToDesktopNotifications } from './mobile-notifications.harmony'
import { dismissHostPushNotification, resolveHostPushFingerprint } from './dismissal/push-socket-dismissal'
import { requestNotificationCatchup } from './dismissal/push-dismissal-reconciliation'
import { canPresentForegroundPush } from './foreground-delivery/push-receive'
import { loadNotificationDeliveryPreferences } from './delivery-policy/notification-delivery-preferences'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'

vi.mock('./dismissal/push-socket-dismissal', () => ({
  dismissHostPushNotification: vi.fn(async () => {}),
  resolveHostPushFingerprint: vi.fn(async () => null)
}))
vi.mock('./dismissal/push-dismissal-reconciliation', () => ({
  requestNotificationCatchup: vi.fn(async () => {})
}))
vi.mock('./foreground-delivery/push-receive', () => ({
  canPresentForegroundPush: vi.fn(async () => true)
}))
vi.mock('./delivery-policy/notification-delivery-preferences', () => ({
  loadNotificationDeliveryPreferences: vi.fn(async () => ({
    sound: true,
    suppressWhileViewing: false,
    onlyWhenDesktopAway: false
  }))
}))
vi.mock('./delivery-policy/notification-permissions', () => ({}))
vi.mock('expo-notifications', () => ({
  scheduleNotificationAsync: vi.fn(async () => 'scheduled-id')
}))

import * as Notifications from 'expo-notifications'

type Handler = (data: unknown) => void

function client() {
  let handler: Handler | undefined
  const emit = (data: unknown): void => {
    handler?.(data)
  }
  const rpc: RpcClient = {
    getState: () => 'connected',
    sendRequest: async () => ({
      id: 'reply-1',
      ok: true,
      result: {},
      _meta: { runtimeId: 'runtime-1' }
    }),
    subscribe: (_method: string, _params: unknown, callback: Handler) => {
      handler = callback
      return () => {}
    },
    updateTerminalSubscriptionViewport: () => {},
    getReconnectAttempt: () => 0,
    getLastConnectedAt: () => null,
    onStateChange: () => () => {},
    notifyForeground: () => {},
    close: () => {}
  }
  return { rpc, emit }
}

/** The presentation lane awaits several mocked promises; drain their microtasks. */
async function flushPresentation(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

function notificationFrame(overrides: Record<string, unknown> = {}) {
  return {
    type: 'notification',
    notificationId: 'agent-1',
    notificationSeq: 7,
    notificationEpoch: 'epoch-1',
    title: 'Needs input',
    body: 'Reply',
    worktreeId: 'manta-1',
    source: 'agent-task-complete',
    ...overrides
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(resolveHostPushFingerprint).mockResolvedValue('fingerprint-1')
  vi.mocked(canPresentForegroundPush).mockResolvedValue(true)
})

describe('subscribeToDesktopNotifications on harmony: socket→local presentation', () => {
  it('presents a socket notification frame as a gated local banner with the orca payload', async () => {
    const { rpc, emit } = client()
    subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    emit(notificationFrame())
    await flushPresentation()

    expect(resolveHostPushFingerprint).toHaveBeenCalledWith('host-1')
    expect(canPresentForegroundPush).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'alert',
        hostFingerprint: 'fingerprint-1',
        notificationId: 'agent-1',
        notificationEpoch: 'epoch-1',
        notificationSeq: 7,
        worktreeId: 'manta-1'
      })
    )
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: 'agent-1',
        content: {
          title: 'Needs input',
          body: 'Reply',
          data: {
            orca: expect.objectContaining({ hostFingerprint: 'fingerprint-1' })
          },
          sound: 'default'
        },
        trigger: null
      })
    )
  })

  it('honors the silent preference and drops the identifier when the frame has none', async () => {
    vi.mocked(loadNotificationDeliveryPreferences).mockResolvedValue({
      sound: false,
      suppressWhileViewing: false,
      onlyWhenDesktopAway: false
    })
    const { rpc, emit } = client()
    subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    emit(notificationFrame({ notificationId: undefined }))
    await flushPresentation()

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: undefined,
        content: expect.objectContaining({ sound: false })
      })
    )
  })

  it('skips a frame the foreground eligibility check suppresses', async () => {
    vi.mocked(canPresentForegroundPush).mockResolvedValue(false)
    const { rpc, emit } = client()
    subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    emit(notificationFrame())
    await flushPresentation()

    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
  })

  it('skips frames with no banner content', async () => {
    const { rpc, emit } = client()
    subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    emit(notificationFrame({ title: '', body: '' }))
    await flushPresentation()

    expect(resolveHostPushFingerprint).not.toHaveBeenCalled()
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
  })

  it('skips frames whose host fingerprint cannot resolve', async () => {
    vi.mocked(resolveHostPushFingerprint).mockResolvedValue(null)
    const { rpc, emit } = client()
    subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    emit(notificationFrame())
    await flushPresentation()

    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
  })

  it('stops presenting after the subscription is disposed', async () => {
    const { rpc, emit } = client()
    const stop = subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    stop()
    emit(notificationFrame())
    await flushPresentation()

    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
  })

  it('keeps socket dismissal and catchup processing active', async () => {
    const { rpc, emit } = client()
    subscribeToDesktopNotifications(rpc, 'host-1')
    emit({ type: 'ready', subscriptionId: 'sub-1' })
    const dismissal = { type: 'dismiss', notificationId: 'agent-1', notificationSeq: 4 }
    emit(dismissal)
    await Promise.resolve()
    expect(dismissHostPushNotification).toHaveBeenCalledWith(dismissal, 'host-1')
    expect(requestNotificationCatchup).toHaveBeenCalledWith(rpc, 'host-1', expect.any(Function))
  })
})
