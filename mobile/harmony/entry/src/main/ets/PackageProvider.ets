import type { RNPackageContext, RNPackage } from '@rnoh/react-native-openharmony';
import { createRNOHPackages as createRNOHPackagesAutolinking } from './RNOHPackagesFactory';
import { WebViewPackage } from '@react-native-oh-tpl/react-native-webview/ts';
import { ArkWebViewPackage } from './arkweb-view-package';
import { ExpoHarmonyPackage } from './expoHarmony/ExpoHarmonyPackage';
import { AsyncStoragePackage } from './asyncStorage/AsyncStoragePackage';
import { SecureRandomPackage } from './secureRandom/SecureRandomPackage';
import { KeychainPackage } from './keychain/KeychainPackage';

export function getRNOHPackages(ctx: RNPackageContext): RNPackage[] {
  return [
    ...createRNOHPackagesAutolinking(ctx).map((pkg) =>
      pkg instanceof WebViewPackage ? new ArkWebViewPackage(ctx) : pkg
    ),
    new ExpoHarmonyPackage(ctx),
    new AsyncStoragePackage(ctx),
    new SecureRandomPackage(ctx),
    new KeychainPackage(ctx),
  ];
}
