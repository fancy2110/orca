import { AppState } from 'react-native'
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network'

// Why: Metro resolves `./connection-revival-triggers` to this file again
// (harmony.ts sits first in sourceExts), so a re-export of the shared
// implementation would self-reference and overflow the stack. Mirror the
// iOS/Android nudge contract here instead; expo-network resolves to the
// app-side shim backed by ExpoHarmonyNetworkTurboModule (@ohos.net.connection),
// so the event normalization is identical to the other platforms (checklist 4-1 / X-2).
export function subscribeConnectionRevivalTriggers(
  nudge: (reason: 'app-resume' | 'network-change') => void
): () => void {
  const appStateSub = AppState.addEventListener('change', (next) => {
    if (next === 'active') {
      nudge('app-resume')
    }
  })
  let lastNetwork: Pick<NetworkState, 'isConnected' | 'type'> | null = null
  let disposed = false
  // Why: the listener only fires on *changes*; without a seeded baseline the
  // first change after subscribing (app launched offline, network returns)
  // would be swallowed by the previous == null guard below.
  void getNetworkStateAsync()
    .then((state) => {
      if (!disposed && lastNetwork == null) {
        lastNetwork = { isConnected: state.isConnected, type: state.type }
      }
    })
    .catch(() => {})
  const networkSub = addNetworkStateListener((state) => {
    const previous = lastNetwork
    lastNetwork = { isConnected: state.isConnected, type: state.type }
    if (state.isConnected !== true) {
      return
    }
    const cameOnline = previous != null && previous.isConnected !== true
    // Why: a type change while staying "connected" is the Wi-Fi → cellular
    // handoff case — the old socket is dead even though we never went offline.
    const switchedNetworks = previous?.type != null && state.type !== previous.type
    if (cameOnline || switchedNetworks) {
      console.log('[net] network changed — nudging clients', {
        type: state.type,
        cameOnline
      })
      nudge('network-change')
    }
  })
  return () => {
    disposed = true
    appStateSub.remove()
    networkSub.remove()
  }
}
