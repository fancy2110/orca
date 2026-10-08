import type {
  AnyThreadTurboModule,
  AnyThreadTurboModuleContext,
} from '@rnoh/react-native-openharmony';
import { RNOHPackage } from '@rnoh/react-native-openharmony';
import { SecureRandomTurboModule } from './SecureRandomTurboModule';

export class SecureRandomPackage extends RNOHPackage {
  override getAnyThreadTurboModuleFactoryByNameMap(): Map<
    string,
    (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null
  > {
    return new Map<string, (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null>().set(
      SecureRandomTurboModule.NAME,
      (ctx) => new SecureRandomTurboModule(ctx),
    );
  }

  override getDebugName() {
    return 'orca-secure-random';
  }
}
