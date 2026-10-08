import type { RNPackageContext, RNPackage } from '@rnoh/react-native-openharmony';
import { createRNOHPackages as createRNOHPackagesAutolinking } from './RNOHPackagesFactory';
import { ExpoHarmonyPackage } from './expoHarmony/ExpoHarmonyPackage';
import { AsyncStoragePackage } from './asyncStorage/AsyncStoragePackage';
import { SecureRandomPackage } from './secureRandom/SecureRandomPackage';
import { KeychainPackage } from './keychain/KeychainPackage';

export function getRNOHPackages(ctx: RNPackageContext): RNPackage[] {
  return [
    ...createRNOHPackagesAutolinking(ctx),
    new ExpoHarmonyPackage(ctx),
    new AsyncStoragePackage(ctx),
    new SecureRandomPackage(ctx),
    new KeychainPackage(ctx),
  ];
}
