// Checklist 7-3 (7b): bridge between EntryAbility, which receives the tapped
// notification's Want, and ExpoHarmonyNotificationsTurboModule, which owns the
// JS event lane. The ability only writes; the turbo module registers the live
// emitter (warm tap) and reads the stored response (cold-start tap, before any
// JS listener exists). The WantAgent parameters embed the full Orca request so
// the response is rebuilt without querying the active-notification ledger.
import Want from '@ohos.app.ability.Want'

export interface NotificationTapPayload {
  identifier: string
  title: string
  body: string
  dataJson: string | null
}

const ORCA_IDENTIFIER = 'orcaIdentifier'
const ORCA_TITLE = 'orcaTitle'
const ORCA_BODY = 'orcaBody'
const ORCA_DATA = 'orcaData'

export class NotificationTapStore {
  private static last: NotificationTapPayload | null = null
  private static emitter: ((payload: NotificationTapPayload) => void) | null = null

  static setEmitter(emitter: ((payload: NotificationTapPayload) => void) | null): void {
    NotificationTapStore.emitter = emitter
  }

  static setLastResponse(payload: NotificationTapPayload): void {
    NotificationTapStore.last = payload
    const emitter = NotificationTapStore.emitter
    if (emitter) {
      emitter(payload)
    }
  }

  static readLastResponse(): NotificationTapPayload | null {
    return NotificationTapStore.last
  }

  static clearLastResponse(): void {
    NotificationTapStore.last = null
  }

  /** Extracts the Orca tap payload from a notification Want, or null for any other launch want. */
  static payloadFromWant(want: Want): NotificationTapPayload | null {
    const params = want.parameters
    if (!params) {
      return null
    }
    const identifier = params[ORCA_IDENTIFIER]
    if (identifier === undefined || typeof identifier !== 'string' || identifier.length === 0) {
      return null
    }
    const title = params[ORCA_TITLE]
    const body = params[ORCA_BODY]
    const data = params[ORCA_DATA]
    return {
      identifier,
      title: typeof title === 'string' ? title : '',
      body: typeof body === 'string' ? body : '',
      dataJson: typeof data === 'string' && data.length > 0 ? data : null
    }
  }
}
