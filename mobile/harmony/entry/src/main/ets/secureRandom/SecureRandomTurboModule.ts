import { cryptoFramework } from '@kit.CryptoArchitectureKit'
import buffer from '@ohos.buffer'
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule
} from '@rnoh/react-native-openharmony/ts'

export class SecureRandomTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'OrcaSecureRandom' as const

  private random = cryptoFramework.createRandom()

  constructor(ctx: AnyThreadTurboModuleContext) {
    super(ctx)
  }

  // Hex-encoded bytes; nacl seeds its PRNG synchronously so the call cannot be async.
  getRandomBytes(byteLength: number): string {
    const blob = this.random.generateRandomSync(byteLength)
    return buffer.from(blob.data).toString('hex')
  }
}
