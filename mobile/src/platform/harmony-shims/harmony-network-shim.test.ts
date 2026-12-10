import { beforeEach, describe, expect, it, vi } from 'vitest'

type Listener = (payload: unknown) => void

const { native, listeners } = vi.hoisted(() => {
  const listenerMap = new Map<string, Listener>()
  return {
    listeners: listenerMap,
    native: {
      getNetworkStateAsync: vi.fn(() =>
        Promise.resolve({ type: 'WIFI', isConnected: true, isInternetReachable: true })
      )
    }
  }
})

vi.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: (name: string) => (name === 'ExpoHarmonyNetwork' ? native : undefined)
  },
  DeviceEventEmitter: {
    addListener: (event: string, listener: Listener) => {
      listeners.set(event, listener)
      return { remove: () => listeners.delete(event) }
    }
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

// Why: on harmony the shared connection-revival-triggers.ts imports expo-network,
// which Metro resolves to this shim. These tests pin the native-event payload
// normalization (emitDeviceEvent wraps { data: state }) so the JS trigger logic
// sees the same NetworkState shape iOS/Android listeners receive (checklist 4-1 / X-2).
import * as Network from '../../../.expo-harmony/shims/expo-network'

beforeEach(() => {
  vi.clearAllMocks()
  listeners.clear()
})

describe('expo-network harmony shim', () => {
  it('returns the native state snapshot through getNetworkStateAsync', async () => {
    const state = await Network.getNetworkStateAsync()
    expect(state).toEqual({ type: 'WIFI', isConnected: true, isInternetReachable: true })
    expect(native.getNetworkStateAsync).toHaveBeenCalledTimes(1)
  })

  it('normalizes an unwrapped native payload from the state-change event', () => {
    const received: unknown[] = []
    Network.addNetworkStateListener((state) => received.push(state))

    listeners.get('onNetworkStateChanged')?.({
      data: { type: 'CELLULAR', isConnected: true, isInternetReachable: true }
    })

    expect(received).toEqual([{ type: 'CELLULAR', isConnected: true, isInternetReachable: true }])
  })

  it('normalizes a bare payload (no { data } wrapper) and missing fields', () => {
    const received: unknown[] = []
    Network.addNetworkStateListener((state) => received.push(state))

    listeners.get('onNetworkStateChanged')?.({ type: 'NONE' })

    expect(received).toEqual([{ type: 'NONE', isConnected: false, isInternetReachable: false }])
  })

  it('removes the event listener on unsubscribe', () => {
    const subscription = Network.addNetworkStateListener(() => {})
    expect(listeners.has('onNetworkStateChanged')).toBe(true)
    subscription.remove()
    expect(listeners.has('onNetworkStateChanged')).toBe(false)
  })
})

describe('expo-network harmony shim when native module missing', () => {
  it('throws a descriptive CodedError when a method is invoked', async () => {
    vi.resetModules()
    vi.doMock('react-native', () => ({
      TurboModuleRegistry: { get: () => undefined },
      DeviceEventEmitter: { addListener: () => ({ remove: () => {} }) }
    }))
    const missing = await import('../../../.expo-harmony/shims/expo-network')
    await expect(missing.getNetworkStateAsync()).rejects.toThrow(/ExpoHarmonyNetwork/)
  })
})
