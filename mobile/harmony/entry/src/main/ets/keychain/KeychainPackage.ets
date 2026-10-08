import type {
  AnyThreadTurboModule,
  AnyThreadTurboModuleContext,
} from '@rnoh/react-native-openharmony/ts';
import { RNOHPackage } from '@rnoh/react-native-openharmony';
import { KeychainTurboModule } from './KeychainTurboModule';

export class KeychainPackage extends RNOHPackage {
  override getAnyThreadTurboModuleFactoryByNameMap(): Map<
    string,
    (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null
  > {
    return new Map<string, (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null>().set(
      KeychainTurboModule.NAME,
      (ctx) => new KeychainTurboModule(ctx),
    );
  }

  override getDebugName() {
    return 'orca-keychain';
  }
}
