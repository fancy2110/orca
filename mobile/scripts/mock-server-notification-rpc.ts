import type { RpcRequest, RpcResponse, RpcRespond } from './mock-server-rpc-handlers'

type Respond = RpcRespond
type SuccessFn = (id: string, result: unknown, streaming?: boolean) => RpcResponse

// S0④ push-local: the mock gains the notifications.subscribe stream plus control
// hooks so the emulator can drive socket notification/dismiss frames. Mirrors the
// real runtime's ready/notification/dismiss frame shapes (see
// src/main/runtime/runtime-mobile-notification-controller.ts).
const notificationSubscribers = new Map<string, { requestId: string; respond: Respond }>()

let mockNotificationSeq = 0

export type MockNotificationFrame = {
  type: 'notification'
  title: string
  body: string
  worktreeId?: string
  notificationId?: string
  notificationSeq?: number
  notificationEpoch?: string
}

export type MockDismissFrame = {
  type: 'dismiss'
  notificationId: string
  notificationSeq?: number
  notificationEpoch?: string
  dismissedDelivery?: {
    notificationId: string
    notificationEpoch: string
    notificationSeq: number
  }
}

function success(id: string, result: unknown, streaming?: boolean): RpcResponse {
  const resp: RpcResponse = { id, ok: true, result, _meta: { runtimeId: 'mock-runtime' } }
  if (streaming) {
    resp.streaming = true
  }
  return resp
}

/** Emits a `notification` socket frame to every current subscriber. */
export function pushMockNotificationFrame(frame: MockNotificationFrame): void {
  const seq = ++mockNotificationSeq
  const full: MockNotificationFrame = {
    // The control endpoint posts bare title/body/id fields; `type` is the lane marker the
    // app's stream handler branches on, forced here after the spread.
    ...frame,
    type: 'notification',
    notificationSeq: frame.notificationSeq ?? seq,
    notificationEpoch: frame.notificationEpoch ?? 'mock-epoch'
  }
  for (const { requestId, respond } of notificationSubscribers.values()) {
    respond(success(requestId, full, true))
  }
  console.log(
    `[mock] notification frame -> ${notificationSubscribers.size} subscriber(s): ${JSON.stringify(full)}`
  )
}

/** Emits a `dismiss` socket frame to every current subscriber. */
export function pushMockDismissFrame(frame: MockDismissFrame): void {
  for (const { requestId, respond } of notificationSubscribers.values()) {
    respond(success(requestId, frame, true))
  }
  console.log(
    `[mock] dismiss frame -> ${notificationSubscribers.size} subscriber(s): ${JSON.stringify(frame)}`
  )
}

export function handleMockNotificationRequest(
  request: RpcRequest,
  respond: Respond,
  successFn: SuccessFn
): boolean {
  switch (request.method) {
    case 'notifications.subscribe': {
      const subscriptionId = `notifications-${request.id}`
      notificationSubscribers.set(subscriptionId, { requestId: request.id, respond })
      respond(
        successFn(
          request.id,
          {
            type: 'ready',
            subscriptionId,
            epoch: 'mock-epoch'
          },
          true
        )
      )
      return true
    }
    case 'notifications.getMissedSince': {
      respond(
        successFn(request.id, {
          notifications: [],
          epoch: 'mock-epoch',
          ...(request.params?.deliveredPushes ? { dismissedPushes: [] } : {})
        })
      )
      return true
    }
    case 'notifications.unsubscribe': {
      if (typeof request.params?.subscriptionId === 'string') {
        notificationSubscribers.delete(request.params.subscriptionId)
      }
      respond(successFn(request.id, { unsubscribed: true }))
      return true
    }
    default:
      return false
  }
}
