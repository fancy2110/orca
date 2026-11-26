import runningLock from '@ohos.runningLock';
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule,
} from '@rnoh/react-native-openharmony/ts';

const LOCK_NAME = 'orca:expo-keep-awake';
const LOCK_TIMEOUT_MS = 300000;

// expo-keep-awake is tag-based and tolerant of repeated activate/deactivate calls. A single
// background running lock with a reference count gives exactly that: the screen stays on while at
// least one holder is active, and releases once every holder has deactivated, even out of order.
export class ExpoHarmonyKeepAwakeTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'ExpoHarmonyKeepAwake' as const;

  private lock: runningLock.RunningLock | null = null;
  private holders = new Set<string>();

  constructor(protected ctx: AnyThreadTurboModuleContext) {
    super(ctx);
  }

  getConstants(): Record<string, never> {
    return {};
  }

  async activate(tag: string): Promise<boolean> {
    this.holders.add(tag);
    try {
      if (!this.lock) {
        this.lock = await runningLock.create(
          LOCK_NAME,
          runningLock.RunningLockType.BACKGROUND,
        );
      }
      if (!this.lock.isHolding()) {
        this.lock.lock(LOCK_TIMEOUT_MS);
      }
      return true;
    } catch (_error) {
      return false;
    }
  }

  async deactivate(tag: string): Promise<void> {
    this.holders.delete(tag);
    if (this.holders.size > 0 || !this.lock) {
      return;
    }
    try {
      if (this.lock.isHolding()) {
        this.lock.unlock();
      }
    } catch (_error) {
      // Best effort; an expired lock still lets the next activate recreate it.
    } finally {
      this.lock = null;
    }
  }

  isActive(): boolean {
    return this.lock?.isHolding() ?? false;
  }
}
