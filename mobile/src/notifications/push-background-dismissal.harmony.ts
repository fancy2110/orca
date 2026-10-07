// No background tasks until Push Kit support lands; the expo-task-manager shim throws at import.
export async function registerPushDismissalTask(): Promise<void> {}
