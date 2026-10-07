import dataPreferences from '@ohos.data.preferences';
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule,
} from '@rnoh/react-native-openharmony/ts';

type Errors = Array<{ message: string }>;
type KeyValuePair = Array<string>;
type KeyValuePairs = Array<KeyValuePair>;

const STORE_NAME = 'asyncStorage';

export class AsyncStorageTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'RNCAsyncStorage' as const;

  private prefsPromise: Promise<dataPreferences.Preferences>;

  constructor(ctx: AnyThreadTurboModuleContext) {
    super(ctx);
    this.prefsPromise = dataPreferences.getPreferences(ctx.uiAbilityContext, STORE_NAME);
  }

  getConstants(): Record<string, never> {
    return {};
  }

  multiGet(keys: string[], callback: (errors: Errors | null, result: KeyValuePairs) => void): void {
    this.withStore(async (prefs) => {
      const all = await prefs.getAll();
      const result: KeyValuePairs = keys.map((key) => {
        const value = all[key];
        return [key, typeof value === 'string' ? value : ''];
      });
      callback(null, result);
    }, callback);
  }

  multiSet(pairs: KeyValuePairs, callback: (errors: Errors | null) => void): void {
    this.withStore(async (prefs) => {
      for (const pair of pairs) {
        await prefs.put(pair[0], pair[1]);
      }
      prefs.flush();
      callback(null);
    }, callback);
  }

  multiRemove(keys: string[], callback: (errors: Errors | null) => void): void {
    this.withStore(async (prefs) => {
      for (const key of keys) {
        await prefs.delete(key);
      }
      prefs.flush();
      callback(null);
    }, callback);
  }

  multiMerge(pairs: KeyValuePairs, callback: (errors: Errors | null) => void): void {
    this.withStore(async (prefs) => {
      for (const pair of pairs) {
        const key = pair[0];
        const current = (await prefs.get(key, '')) as string;
        await prefs.put(key, mergeJsonValues(current, pair[1]));
      }
      prefs.flush();
      callback(null);
    }, callback);
  }

  getAllKeys(callback: (errors: Errors | null, keys: string[]) => void): void {
    this.withStore(async (prefs) => {
      const all = await prefs.getAll();
      callback(null, Object.keys(all));
    }, callback);
  }

  clear(callback: (errors: Errors | null) => void): void {
    this.withStore(async (prefs) => {
      await prefs.clear();
      prefs.flush();
      callback(null);
    }, callback);
  }

  private withStore(
    run: (prefs: dataPreferences.Preferences) => Promise<void>,
    callback: (errors: Errors, ...rest: Object[]) => void,
  ): void {
    this.prefsPromise.then(run).catch((error: Error) => {
      callback([{ message: error.message }]);
    });
  }
}

function isPlainRecord(value: Object): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeRecord(
  target: Record<string, Object>,
  source: Record<string, Object>,
): Record<string, Object> {
  for (const key of Object.keys(source)) {
    const incoming = source[key];
    const current = target[key];
    if (isPlainRecord(incoming) && isPlainRecord(current)) {
      // SAFETY: both values verified as plain object records by isPlainRecord.
      target[key] = mergeRecord(current as Record<string, Object>, incoming as Record<string, Object>);
    } else {
      target[key] = incoming;
    }
  }
  return target;
}

// Mirrors the Android merge contract: object values merge recursively, all other values replace.
function mergeJsonValues(current: string, incoming: string): string {
  try {
    const currentParsed: Object = JSON.parse(current) as Object;
    const incomingParsed: Object = JSON.parse(incoming) as Object;
    if (isPlainRecord(currentParsed) && isPlainRecord(incomingParsed)) {
      const merged = mergeRecord(
        currentParsed as Record<string, Object>,
        incomingParsed as Record<string, Object>,
      );
      return JSON.stringify(merged);
    }
  } catch {
    // Non-JSON values fall through to replacement.
  }
  return incoming;
}
