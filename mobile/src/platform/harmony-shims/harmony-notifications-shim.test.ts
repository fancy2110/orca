import { beforeEach, describe, expect, it, vi } from 'vitest'

const { native } = vi.hoisted(() => ({
  native: {
    getConstants: vi.fn((): Record<string, never> => ({})),
    getPermissionStatus: vi.fn(
      (): Promise<{ granted: boolean; canAskAgain: boolean }> =>
        Promise.resolve({ granted: false, canAskAgain: true }),
    ),
    requestPermission: vi.fn(
      (): Promise<{ granted: boolean; canAskAgain: boolean }> =>
        Promise.resolve({ granted: true, canAskAgain: false }),
    ),
    present: vi.fn(
      (..._args: unknown[]): Promise<void> => Promise.resolve(),
    ),
    getPresented: vi.fn(
      (): Promise<
        Array<{
          request: {
            identifier: string
            content: {
              title: string | null
              body: string | null
              data: Record<string, unknown> | null
            }
          }
        }>
      > => Promise.resolve([]),
    ),
    dismiss: vi.fn((..._args: unknown[]): Promise<void> => Promise.resolve()),
    dismissAll: vi.fn((): Promise<void> => Promise.resolve()),
    getPushToken: vi.fn((): Promise<null> => Promise.resolve(null))
  }
}))

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: () => native
  }
}))

vi.mock('expo-modules-core', () => ({
  CodedError: class CodedError extends Error {
    code: string
    constructor(code: string, message: string) {
      super(message)
      this.code = code
    }
  }
}))

import * as Notifications from '../../../.expo-harmony/shims/expo-notifications'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('expo-notifications harmony shim: permissions', () => {
  it('maps native permission booleans to expo permission responses', async () => {
    native.getPermissionStatus.mockResolvedValueOnce({ granted: true, canAskAgain: false })
    const status = await Notifications.getPermissionsAsync()
    expect(status).toMatchObject({ status: 'granted', granted: true, canAskAgain: false })
    expect(native.getPermissionStatus).toHaveBeenCalledOnce()

    const requested = await Notifications.requestPermissionsAsync()
    expect(requested).toMatchObject({ status: 'granted', granted: true })
    expect(native.requestPermission).toHaveBeenCalledOnce()
  })

  it('reports denied when the native flag is false', async () => {
    native.getPermissionStatus.mockResolvedValueOnce({ granted: false, canAskAgain: true })
    const status = await Notifications.getPermissionsAsync()
    expect(status.granted).toBe(false)
    expect(status.status).toBe('denied')
  })
})

describe('expo-notifications harmony shim: scheduling and ledger', () => {
  it('passes title/body/stringified data/sound to native present and returns the id', async () => {
    const id = await Notifications.scheduleNotificationAsync({
      identifier: 'notif-1',
      content: {
        title: 'Agent finished',
        body: 'manta-1 needs input',
        data: { notificationId: 'n1', kind: 'agent-task-complete' },
        sound: 'default'
      },
      trigger: null
    })

    expect(id).toBe('notif-1')
    expect(native.present).toHaveBeenCalledWith(
      'notif-1',
      'Agent finished',
      'manta-1 needs input',
      JSON.stringify({ notificationId: 'n1', kind: 'agent-task-complete' }),
      true
    )
  })

  it('defaults a missing identifier and treats a non-default sound as silent', async () => {
    const id = await Notifications.scheduleNotificationAsync({
      content: { title: 'T', body: 'B', sound: false }
    })
    expect(id).toMatch(/^orca-/)
    const args = native.present.mock.calls[0]
    expect(args[4]).toBe(false)
    expect(args[3]).toBeNull()
  })

  it('maps presented notifications back to the expo request shape with null trigger', async () => {
    native.getPresented.mockResolvedValueOnce([
      {
        request: {
          identifier: 'notif-1',
          content: {
            title: 'Agent finished',
            body: 'needs input',
            data: { notificationId: 'n1' }
          }
        }
      }
    ])

    const presented = await Notifications.getPresentedNotificationsAsync()
    expect(presented).toHaveLength(1)
    expect(presented[0].request.identifier).toBe('notif-1')
    expect(presented[0].request.trigger).toBeNull()
    expect(presented[0].request.content.data).toEqual({ notificationId: 'n1' })
  })

  it('delegates single and all dismissals by identifier', async () => {
    await Notifications.dismissNotificationAsync('notif-7')
    expect(native.dismiss).toHaveBeenCalledWith('notif-7')
    await Notifications.dismissAllNotificationsAsync()
    expect(native.dismissAll).toHaveBeenCalledOnce()
  })
})

describe('expo-notifications harmony shim: platform-only and push surfaces', () => {
  it('treats Android channel management as a no-op', async () => {
    await expect(Notifications.setNotificationChannelAsync('id', {})).resolves.toBeNull()
    await expect(Notifications.getNotificationChannelAsync('id')).resolves.toBeNull()
    await Notifications.deleteNotificationChannelAsync('id')
    expect(native.present).not.toHaveBeenCalled()
  })

  it('rejects push token calls until the AGC/cloud provider lands', async () => {
    await expect(Notifications.getDevicePushTokenAsync()).rejects.toMatchObject({
      code: 'ERR_EXPO_HARMONY_PUSH_UNAVAILABLE'
    })
    // The registration layer relies on addPushTokenListener not throwing even without Push Kit.
    const sub = Notifications.addPushTokenListener(() => {})
    expect(() => sub.remove()).not.toThrow()
  })

  it('supports registering and removing received/response listeners and a handler', () => {
    const received = vi.fn()
    const response = vi.fn()
    const sub1 = Notifications.addNotificationReceivedListener(received)
    const sub2 = Notifications.addNotificationResponseReceivedListener(response)
    expect(() =>
      Notifications.setNotificationHandler({ handleNotification: vi.fn() })
    ).not.toThrow()
    expect(() => {
      sub1.remove()
      sub2.remove()
    }).not.toThrow()
    expect(Notifications.getLastNotificationResponse()).toBeNull()
    expect(() => Notifications.clearLastNotificationResponse()).not.toThrow()
  })

  it('exposes the expo default action id and Android importance enum', () => {
    expect(Notifications.DEFAULT_ACTION_IDENTIFIER).toBe(
      'expo.modules.notifications.actions.DEFAULT'
    )
    expect(Notifications.AndroidImportance.HIGH).toBe(5)
  })
})
