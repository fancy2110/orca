import notificationManager from '@ohos.notificationManager'
import notification from '@ohos.notification'
import wantAgent from '@ohos.app.ability.wantAgent'
import { UITurboModuleContext, UITurboModule } from '@rnoh/react-native-openharmony/ts'
import { NotificationTapStore } from './NotificationTapStore'
import type { NotificationTapPayload } from './NotificationTapStore'

type PermissionResult = {
  granted: boolean
  canAskAgain: boolean
}

// The shape the dismissal reconciliation reads: request.identifier plus content.data carrying
// the Orca push payload. notificationManager keys notifications by numeric id + label, so the
// expo string identifier is hashed for the id and preserved whole in the label for round-trip.
type PresentedNotification = {
  request: {
    identifier: string
    content: {
      title: string | null
      body: string | null
      data: Record<string, Object> | null
    }
  }
}

const ORCA_DATA_KEY = 'orcaData'
const ORCA_ID_KEY = 'orcaIdentifier'
const MAX_NOTIFICATION_ID = 0x7fffffff

// Mirrors expo-notifications' DEFAULT_ACTION_IDENTIFIER so the shim's tap response
// needs no remapping; a WantAgent tap is always the default (no action) tap.
const DEFAULT_ACTION_IDENTIFIER = 'expo.modules.notifications.actions.DEFAULT'
const NOTIFICATION_RESPONSE_EVENT = 'onNotificationResponse'

type NotificationResponsePayload = {
  actionIdentifier: string
  notification: {
    request: {
      identifier: string
      content: {
        title: string | null
        body: string | null
        data: Record<string, Object> | null
      }
    }
  }
}

export class ExpoHarmonyNotificationsTurboModule extends UITurboModule {
  public static readonly NAME = 'ExpoHarmonyNotifications' as const

  constructor(protected ctx: UITurboModuleContext) {
    super(ctx)
    // The ability writes a tapped notification into the store; this module owns the
    // JS event lane, so it registers the live emitter for warm-start taps.
    NotificationTapStore.setEmitter((payload) => {
      const response = toResponsePayload(payload)
      if (response) {
        this.ctx.rnInstance.emitDeviceEvent(NOTIFICATION_RESPONSE_EVENT, { data: response })
      }
    })
  }

  getConstants(): Record<string, never> {
    return {}
  }

  // --- permission ------------------------------------------------------------

  async getPermissionStatus(): Promise<PermissionResult> {
    try {
      const granted = await notificationManager.isNotificationEnabled()
      return { granted, canAskAgain: !granted }
    } catch (_error) {
      return { granted: false, canAskAgain: true }
    }
  }

  async requestPermission(): Promise<PermissionResult> {
    try {
      // Raises the system authorization dialog; resolves once the user accepts or declines.
      await notificationManager.requestEnableNotification(this.ctx.uiAbilityContext)
    } catch (_error) {
      // A user decline rejects the promise rather than returning a status.
    }
    return this.getPermissionStatus()
  }

  // --- local presentation ----------------------------------------------------

  async present(
    identifier: string,
    title: string,
    body: string,
    dataJson: string | null,
    sound: boolean
  ): Promise<void> {
    if (!identifier) {
      return
    }
    // The OS rejects an empty title or body; an Orca notification always has both, but guard the seam.
    const safeTitle = title.length > 0 ? title : 'Orca'
    const safeBody = body && body.length > 0 ? body : safeTitle

    const extraInfo: Record<string, Object> = { [ORCA_ID_KEY]: identifier }
    if (dataJson && dataJson.length > 0) {
      try {
        extraInfo[ORCA_DATA_KEY] = JSON.parse(dataJson) as Object
      } catch (_error) {
        // A malformed payload must not block showing the banner; the data lane simply stays empty.
      }
    }

    const request: notificationManager.NotificationRequest = {
      id: stableNotificationId(identifier),
      label: identifier,
      content: {
        notificationContentType: notificationManager.ContentType.NOTIFICATION_CONTENT_BASIC_TEXT,
        normal: {
          title: safeTitle,
          text: safeBody
        }
      },
      extraInfo
    }
    // Social communication is the high-importance banner slot; the silent path uses service info.
    // The request field types SlotType from @ohos.notification (a different enum from the
    // notificationManager one), so branch-assign the matching module's members.
    if (sound) {
      request.slotType = notification.SlotType.SOCIAL_COMMUNICATION
    } else {
      request.slotType = notification.SlotType.SERVICE_INFORMATION
    }

    // Tapping the banner starts EntryAbility with the request embedded in the Want
    // parameters, which the ability routes back into the JS response lane (checklist 7-3 7b).
    // The request code mirrors the stable OS id so concurrent notifications never share an agent.
    try {
      const agent = await wantAgent.getWantAgent({
        wants: [
          {
            bundleName: this.ctx.uiAbilityContext.abilityInfo.bundleName,
            abilityName: this.ctx.uiAbilityContext.abilityInfo.name,
            parameters: {
              orcaIdentifier: identifier,
              orcaTitle: safeTitle,
              orcaBody: safeBody,
              orcaData: dataJson ?? ''
            }
          }
        ],
        operationType: wantAgent.OperationType.START_ABILITY,
        requestCode: stableNotificationId(identifier)
      })
      request.wantAgent = agent
    } catch (_error) {
      // A failed agent must not block the banner; only the tap routing lane degrades.
    }

    await notificationManager.publish(request)
  }

  // --- ledger ----------------------------------------------------------------

  async getPresented(): Promise<PresentedNotification[]> {
    const active = await notificationManager.getActiveNotifications()
    const result: PresentedNotification[] = []
    for (const request of active) {
      const identifier =
        request.label && request.label.length > 0 ? request.label : String(request.id ?? '')
      if (!identifier) {
        continue
      }
      const normal = request.content?.normal
      const data = request.extraInfo
        ? (request.extraInfo[ORCA_DATA_KEY] as Record<string, Object> | undefined)
        : undefined
      result.push({
        request: {
          identifier,
          content: {
            title: normal?.title ?? null,
            body: normal?.text ?? null,
            data: data ?? null
          }
        }
      })
    }
    return result
  }

  async dismiss(identifier: string): Promise<void> {
    if (!identifier) {
      return
    }
    // The label scopes cancellation to the exact published notification, not just the id hash.
    await notificationManager.cancel(stableNotificationId(identifier), identifier)
  }

  async dismissAll(): Promise<void> {
    await notificationManager.cancelAll()
  }

  // --- tap response ------------------------------------------------------------

  async getLastNotificationResponse(): Promise<NotificationResponsePayload | null> {
    return toResponsePayload(NotificationTapStore.readLastResponse())
  }

  async clearLastNotificationResponse(): Promise<void> {
    NotificationTapStore.clearLastResponse()
  }

  // --- push token -------------------------------------------------------------

  // Push Kit token registration needs an AGC project and the cloud Huawei provider (roadmap
  // phase 7c). Until then Harmony answers null exactly like the web shell, so registration code
  // degrades gracefully instead of throwing.
  async getPushToken(): Promise<string | null> {
    return null
  }
}

function toResponsePayload(
  payload: NotificationTapPayload | null
): NotificationResponsePayload | null {
  if (!payload) {
    return null
  }
  let data: Record<string, Object> | null = null
  if (payload.dataJson) {
    try {
      data = JSON.parse(payload.dataJson) as Record<string, Object>
    } catch (_error) {
      // A malformed payload loses its routing lane, not the tap itself.
    }
  }
  return {
    actionIdentifier: DEFAULT_ACTION_IDENTIFIER,
    notification: {
      request: {
        identifier: payload.identifier,
        content: {
          title: payload.title.length > 0 ? payload.title : null,
          body: payload.body.length > 0 ? payload.body : null,
          data
        }
      }
    }
  }
}

// FNV-1a over the string identifier, folded into a positive 31-bit integer for the OS numeric id.
// Deterministic so dismiss(id, label) targets the same notification that present() created.
function stableNotificationId(identifier: string): number {
  let hash = 0x811c9dc5
  for (let index = 0; index < identifier.length; index += 1) {
    hash ^= identifier.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0) % MAX_NOTIFICATION_ID
}
