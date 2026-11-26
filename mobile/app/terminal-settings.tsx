// Route files cannot carry platform splits (expo-router registers a
// `.harmony.tsx` sibling as a phantom route); the screen lives in src where
// metro harmony platform resolution picks the `.harmony` view variant.
export { default } from '../src/components/terminal-settings-view'
