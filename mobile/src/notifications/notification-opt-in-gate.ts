import { hostOs } from '../platform/host-os'
import { readPushNotificationsPreference } from '../storage/preferences'

export async function shouldPresentNotificationOptIn(): Promise<boolean> {
  if (hostOs() === 'harmony') {
    return false
  }
  const preference = await readPushNotificationsPreference()
  return preference.loaded && preference.value === null
}
