import connection from '@ohos.net.connection'
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule
} from '@rnoh/react-native-openharmony/ts'

// expo-network harmony backend (checklist 4-1 / X-2). Mirrors the iOS/Android
// expo-network contract: getNetworkStateAsync() returns { type, isConnected,
// isInternetReachable } and onNetworkStateChanged emits a full state snapshot
// on every netAvailable / netLost / netCapabilitiesChange event. The shared
// connection-revival-triggers.ts JS then decides whether a nudge is warranted
// (came online, or switched networks while staying connected).
const NET_STATE_EVENT = 'onNetworkStateChanged'
const TYPE_NONE = 'NONE'
const TYPE_UNKNOWN = 'UNKNOWN'

type NetworkState = {
  type: string
  isConnected: boolean
  isInternetReachable: boolean
}

export class ExpoHarmonyNetworkTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'ExpoHarmonyNetwork'

  constructor(protected ctx: AnyThreadTurboModuleContext) {
    super(ctx)
    this.watchNetworkChanges()
  }

  getConstants(): Record<string, never> {
    return {}
  }

  async getNetworkStateAsync(): Promise<NetworkState> {
    return this.readNetworkState()
  }

  private async readNetworkState(): Promise<NetworkState> {
    try {
      const netHandle = await connection.getDefaultNet()
      if (netHandle.netId === 0) {
        return this.offlineState()
      }
      const capabilities = await connection.getNetCapabilities(netHandle)
      return this.normalizeState(capabilities)
    } catch (_error) {
      return this.offlineState()
    }
  }

  private normalizeState(capabilities: connection.NetCapabilities): NetworkState {
    const type = this.mapBearerType(capabilities.bearerTypes[0])
    const isConnected = type !== TYPE_NONE && type !== TYPE_UNKNOWN
    const hasInternet =
      Array.isArray(capabilities.networkCap) &&
      capabilities.networkCap.includes(connection.NetCap.NET_CAPABILITY_INTERNET)
    return { type, isConnected, isInternetReachable: isConnected && hasInternet }
  }

  private mapBearerType(bearer: connection.NetBearType | undefined): string {
    switch (bearer) {
      case connection.NetBearType.BEARER_WIFI:
        return 'WIFI'
      case connection.NetBearType.BEARER_CELLULAR:
        return 'CELLULAR'
      case connection.NetBearType.BEARER_ETHERNET:
        return 'ETHERNET'
      case connection.NetBearType.BEARER_BLUETOOTH:
        return 'BLUETOOTH'
      default:
        return TYPE_UNKNOWN
    }
  }

  private offlineState(): NetworkState {
    return { type: TYPE_NONE, isConnected: false, isInternetReachable: false }
  }

  // App-lifetime subscription, matching how expo-network owns its connectivity
  // listener on iOS/Android. netCapabilitiesChange already carries the full
  // snapshot (Wi-Fi → cellular handoff never emits netLost first).
  private watchNetworkChanges(): void {
    try {
      const netConnection = connection.createNetConnection()
      netConnection.on('netAvailable', (_handle: connection.NetHandle) => {
        this.emitCurrentState()
      })
      netConnection.on('netCapabilitiesChange', (info: connection.NetCapabilityInfo) => {
        this.emit(NET_STATE_EVENT, this.normalizeState(info.netCap))
      })
      netConnection.on('netLost', (_handle: connection.NetHandle) => {
        this.emit(NET_STATE_EVENT, this.offlineState())
      })
      netConnection.register((err) => {
        if (err) {
          console.warn('[net] connection state listener register failed: ' + err.message)
        }
      })
    } catch (_error) {
      // getNetworkStateAsync still answers; only live change events degrade.
    }
  }

  private emitCurrentState(): void {
    void this.readNetworkState().then((state) => {
      this.emit(NET_STATE_EVENT, state)
    })
  }

  private emit(eventName: string, payload: Record<string, unknown>): void {
    this.ctx.rnInstance.emitDeviceEvent(eventName, { data: payload })
  }
}
