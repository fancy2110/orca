import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readPushNotificationsPreference } from '../storage/preferences'
import { shouldPresentNotificationOptIn } from './delivery-policy/notification-opt-in-gate'

const platformMock = vi.hoisted(() => ({ OS: 'ios' }))

vi.mock('../storage/preferences', () => ({
  readPushNotificationsPreference: vi.fn()
}))
vi.mock('react-native', () => ({ Platform: platformMock }))

beforeEach(() => {
  platformMock.OS = 'ios'
})

describe('notification opt-in gate', () => {
  it('asks for push-service consent when no choice is saved, regardless of OS permission', async () => {
    vi.mocked(readPushNotificationsPreference).mockResolvedValue({ value: null, loaded: true })
    await expect(shouldPresentNotificationOptIn()).resolves.toBe(true)
  })

  it.each([true, false])('does not ask again after choosing %s', async (value) => {
    vi.mocked(readPushNotificationsPreference).mockResolvedValue({ value, loaded: true })
    await expect(shouldPresentNotificationOptIn()).resolves.toBe(false)
  })

  it('does not prompt when the saved choice cannot be read', async () => {
    vi.mocked(readPushNotificationsPreference).mockResolvedValue({ value: null, loaded: false })
    await expect(shouldPresentNotificationOptIn()).resolves.toBe(false)
  })

  it('asks for push-service consent on Harmony like every other platform', async () => {
    platformMock.OS = 'harmony'
    vi.mocked(readPushNotificationsPreference).mockResolvedValue({ value: null, loaded: true })
    await expect(shouldPresentNotificationOptIn()).resolves.toBe(true)
  })

  it('does not ask again on Harmony after choosing %s', async () => {
    platformMock.OS = 'harmony'
    vi.mocked(readPushNotificationsPreference).mockResolvedValue({ value: false, loaded: true })
    await expect(shouldPresentNotificationOptIn()).resolves.toBe(false)
  })
})
