import type {
  AnyThreadTurboModule,
  AnyThreadTurboModuleContext,
  UITurboModule,
  UITurboModuleContext,
} from '@rnoh/react-native-openharmony';
import {
  RNOHPackage,
} from '@rnoh/react-native-openharmony';
import { ExpoHarmonyFileSystemTurboModule } from './ExpoHarmonyFileSystemTurboModule';
import { ExpoHarmonyImagePickerTurboModule } from './ExpoHarmonyImagePickerTurboModule';
import { ExpoHarmonyLocationTurboModule } from './ExpoHarmonyLocationTurboModule';
import { ExpoHarmonyCameraTurboModule } from './ExpoHarmonyCameraTurboModule';
import { ExpoHarmonyDocumentPickerTurboModule } from './ExpoHarmonyDocumentPickerTurboModule';
import { ExpoHarmonyImageManipulatorTurboModule } from './ExpoHarmonyImageManipulatorTurboModule';
import { ExpoHarmonyClipboardTurboModule } from './ExpoHarmonyClipboardTurboModule';
import { ExpoHarmonyTwoWayAudioTurboModule } from './ExpoHarmonyTwoWayAudioTurboModule';
import { ExpoHarmonyKeepAwakeTurboModule } from './ExpoHarmonyKeepAwakeTurboModule';
import { ExpoHarmonyNotificationsTurboModule } from './ExpoHarmonyNotificationsTurboModule';
import { ExpoHarmonyNetworkTurboModule } from './ExpoHarmonyNetworkTurboModule';

export class ExpoHarmonyPackage extends RNOHPackage {
  override getAnyThreadTurboModuleFactoryByNameMap(): Map<
    string,
    (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null
  > {
    return new Map<string, (ctx: AnyThreadTurboModuleContext) => AnyThreadTurboModule | null>()
      .set(
        ExpoHarmonyFileSystemTurboModule.NAME,
        (ctx) => new ExpoHarmonyFileSystemTurboModule(ctx),
      )
      .set(
        ExpoHarmonyLocationTurboModule.NAME,
        (ctx) => new ExpoHarmonyLocationTurboModule(ctx),
      )
      .set(
        ExpoHarmonyImageManipulatorTurboModule.NAME,
        (ctx) => new ExpoHarmonyImageManipulatorTurboModule(ctx),
      )
      .set(
        ExpoHarmonyClipboardTurboModule.NAME,
        (ctx) => new ExpoHarmonyClipboardTurboModule(ctx),
      )
      .set(
        ExpoHarmonyTwoWayAudioTurboModule.NAME,
        (ctx) => new ExpoHarmonyTwoWayAudioTurboModule(ctx),
      )
      .set(
        ExpoHarmonyKeepAwakeTurboModule.NAME,
        (ctx) => new ExpoHarmonyKeepAwakeTurboModule(ctx),
      )
      .set(
        ExpoHarmonyNetworkTurboModule.NAME,
        (ctx) => new ExpoHarmonyNetworkTurboModule(ctx),
      );
  }

  override getUITurboModuleFactoryByNameMap(): Map<
    string,
    (ctx: UITurboModuleContext) => UITurboModule | null
  > {
    return new Map<string, (ctx: UITurboModuleContext) => UITurboModule | null>()
      .set(
        ExpoHarmonyImagePickerTurboModule.NAME,
        (ctx) => new ExpoHarmonyImagePickerTurboModule(ctx),
      )
      .set(
        ExpoHarmonyCameraTurboModule.NAME,
        (ctx) => new ExpoHarmonyCameraTurboModule(ctx),
      )
      .set(
        ExpoHarmonyDocumentPickerTurboModule.NAME,
        (ctx) => new ExpoHarmonyDocumentPickerTurboModule(ctx),
      )
      .set(
        ExpoHarmonyNotificationsTurboModule.NAME,
        (ctx) => new ExpoHarmonyNotificationsTurboModule(ctx),
      );
  }

  override getDebugName() {
    return 'expo-harmony';
  }
}
