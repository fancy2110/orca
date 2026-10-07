import type {
  AnyThreadTurboModule,
  AnyThreadTurboModuleContext,
} from '@rnoh/react-native-openharmony';
import { RNOHPackage } from '@rnoh/react-native-openharmony';
import { AsyncStorageTurboModule } from './AsyncStorageTurboModule';

export class AsyncStoragePackage extends RNOHPackage {
  override getAnyThreadTurboModuleFactoryByNameMap(): Map<
    string,
    (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null
  > {
    return new Map<string, (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null>().set(
      AsyncStorageTurboModule.NAME,
      (ctx) => new AsyncStorageTurboModule(ctx),
    );
  }

  override getDebugName() {
    return 'orca-async-storage';
  }
}
