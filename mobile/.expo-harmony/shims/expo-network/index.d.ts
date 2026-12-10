export type NetworkState = {
  type?:
    | 'NONE'
    | 'UNKNOWN'
    | 'CELLULAR'
    | 'WIFI'
    | 'BLUETOOTH'
    | 'ETHERNET'
    | 'WIMAX'
    | 'VPN'
    | 'OTHER'
  isConnected?: boolean
  isInternetReachable?: boolean
}

export function getNetworkStateAsync(): Promise<NetworkState>
export function addNetworkStateListener(listener: (event: NetworkState) => void): {
  remove: () => void
}
