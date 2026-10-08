import { AppState } from 'react-native'

// expo-network has no Harmony native module yet, so only the app-resume trigger is wired;
// network-change nudges return with the network adapter in the transport phase.
export function subscribeConnectionRevivalTriggers(
  nudge: (reason: 'app-resume' | 'network-change') => void
): () => void {
  const appStateSub = AppState.addEventListener('change', (next) => {
    if (next === 'active') {
      nudge('app-resume')
    }
  })
  return () => {
    appStateSub.remove()
  }
}
