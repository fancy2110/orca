import { requestNotificationCatchup } from './dismissal/push-dismissal-reconciliation'
import { dismissHostPushNotification, resolveHostPushFingerprint } from './dismissal/push-socket-dismissal'
import { canPresentForegroundPush } from './foreground-delivery/push-receive'
import { loadNotificationDeliveryPreferences } from './delivery-policy/notification-delivery-preferences'
import type { DismissNotificationEvent } from './dismissal/desktop-notification-events'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import * as Notifications from 'expo-notifications'
import type { OrcaPushPayload } from './payload-identity/push-payload'

export {
  ensureNotificationPermissions,
  getNotificationPermissionState,
  type NotificationPermissionState
} from './delivery-policy/notification-permissions'

// Checklist 7-3 (7b): the socket stream is the only notification lane on Harmony
// until Push Kit lands, so a `notification` frame is presented as a local
// notification. The orchestration mirrors android-foreground-push.ts: skip
// frames with no content, derive the gateway-style payload, gate on the same
// consent/host/viewing/dismissal checks, then schedule. The dismissal lane below
// is unchanged from the shared module.
type SocketNotificationEvent = {
  type: 'notification'
  title: string
  body: string
  worktreeId?: string
  notificationId?: string
  notificationSeq?: number
  notificationEpoch?: string
}

async function presentSocketNotification(
  event: SocketNotificationEvent,
  hostId: string
): Promise<void> {
  if (!event.title && !event.body) {
    return
  }
  const hostFingerprint = await resolveHostPushFingerprint(hostId)
  if (!hostFingerprint) {
    // The host catalog owns dismissal and tap routing; without the fingerprint a
    // banner can neither be dismissed by id nor routed by host.
    return
  }
  const payload: OrcaPushPayload = {
    kind: 'alert',
    hostFingerprint,
    ...(event.notificationId ? { notificationId: event.notificationId } : {}),
    ...(event.notificationEpoch ? { notificationEpoch: event.notificationEpoch } : {}),
    ...(Number.isSafeInteger(event.notificationSeq) && event.notificationSeq! >= 0
      ? { notificationSeq: event.notificationSeq }
      : {}),
    ...(event.worktreeId ? { worktreeId: event.worktreeId } : {})
  }
  if (!(await canPresentForegroundPush(payload))) {
    return
  }
  const preferences = await loadNotificationDeliveryPreferences()
  await Notifications.scheduleNotificationAsync({
    // The desktop notificationId is the stable expo identifier (the shim hashes it
    // into the OS numeric id and keeps it whole in the label for dismiss round-trip).
    identifier: event.notificationId ?? undefined,
    content: {
      title: event.title,
      body: event.body,
      data: { orca: payload },
      sound: preferences.sound ? 'default' : false
    },
    trigger: null
  })
}

export function subscribeToDesktopNotifications(client: RpcClient, hostId: string): () => void {
  let disposed = false

  const params = { includeDesktopSuppressed: true }
  // The transport releases the host registration with the id from the current `ready`.
  const unsubscribeStream = client.subscribe('notifications.subscribe', params, (data: unknown) => {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: every frame a shipped host or the transport sends is an object with a string `type`: the host's `ready`, `end`, notification and dismiss events, or the transport's `error`.
    const event = data as DismissNotificationEvent | SocketNotificationEvent | { type: string }
    // No dispose-before-ready arm: every transport detaches this listener inside
    // `unsubscribeStream()`, so a callback that runs at all runs before disposal.
    if (event.type === 'ready') {
      // A max watermark asks only which delivered pushes are stale; socket history
      // never becomes a second OS-notification delivery route.
      void requestNotificationCatchup(client, hostId, () => disposed).catch(() => {})
      return
    }
    if (!disposed && event.type === 'dismiss') {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: `event` was checked for a string `type` above, and only the dismiss member of the union carries `'dismiss'`.
      void dismissHostPushNotification(event as DismissNotificationEvent, hostId).catch(() => {})
    }
    if (!disposed && event.type === 'notification') {
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: `event` was checked for a string `type` above, and only the notification member of the union carries `'notification'`.
      void presentSocketNotification(event as SocketNotificationEvent, hostId).catch(
        (error: unknown) => {
          console.warn('[push] Harmony socket notification presentation failed', error)
        }
      )
    }
  })

  return () => {
    disposed = true
    unsubscribeStream()
  }
}
