import { cryptoFramework } from '@kit.CryptoArchitectureKit'
import { huks } from '@kit.UniversalKeystoreKit'
import dataPreferences from '@ohos.data.preferences'
import buffer from '@ohos.buffer'
import { util } from '@kit.ArkTS'
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule
} from '@rnoh/react-native-openharmony/ts'

const KEY_ALIAS = 'orca_pairing_key'
const STORE_NAME = 'orcaPairingKeychain'
const NONCE_BYTES = 12
const GCM_TAG_BYTES = 16

const INACCESSIBLE_KEY_CODES = [
  huks.HuksExceptionErrCode.HUKS_ERR_CODE_ITEM_NOT_EXIST,
  huks.HuksExceptionErrCode.HUKS_ERR_CODE_EXTERNAL_ERROR
]

export class KeychainTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'OrcaKeychain' as const

  private prefsPromise: Promise<dataPreferences.Preferences>
  private keyPromise: Promise<void>

  constructor(ctx: AnyThreadTurboModuleContext) {
    super(ctx)
    this.prefsPromise = dataPreferences.getPreferences(ctx.uiAbilityContext, STORE_NAME)
    this.keyPromise = this.ensureKey()
  }

  async setItem(key: string, value: string): Promise<void> {
    await this.keyPromise
    const prefs = await this.prefsPromise
    try {
      await prefs.put(key, await this.encrypt(value))
      prefs.flush()
    } catch (error) {
      throw this.describeBusinessError(error, 'setItem')
    }
  }

  // RNOH rejects promises with the thrown value; a raw BusinessError fails its
  // "reject must be string / have string message" check and redboxes.
  private describeBusinessError(error: unknown, context: string): Error {
    // SAFETY: HUKS/Preferences document their rejections as the global BusinessError.
    const err = error as BusinessError
    return new Error(`${context}: ${err.code} ${err.message ?? ''}`)
  }

  async getItem(key: string): Promise<string | null> {
    const prefs = await this.prefsPromise
    const stored = (await prefs.get(key, '')) as string
    if (stored === '') {
      return null
    }
    await this.keyPromise
    try {
      return await this.decrypt(stored)
    } catch {
      // Match iOS/Android: an undecryptable entry reads as absent, not a fatal error.
      return null
    }
  }

  async deleteItem(key: string): Promise<void> {
    const prefs = await this.prefsPromise
    try {
      await prefs.delete(key)
      prefs.flush()
    } catch (error) {
      throw this.describeBusinessError(error, 'deleteItem')
    }
  }

  private async ensureKey(): Promise<void> {
    // generateKeyItem silently overwrites on this HUKS build instead of failing
    // HUKS_ERR_CODE_KEY_ALREADY_EXIST, which orphans every stored ciphertext.
    try {
      await huks.getKeyItemProperties(KEY_ALIAS, { properties: [] })
      return
    } catch (error) {
      // SAFETY: HUKS documents its rejections as the global BusinessError.
      const err = error as BusinessError
      // Debug reinstalls change the app access token: the key file survives but
      // HksProcessIdentityVerify denies it as EXTERNAL_ERROR. The old ciphertext is
      // unrecoverable, so regenerate. Production updates keep signing identity.
      if (!INACCESSIBLE_KEY_CODES.includes(err.code)) {
        throw this.describeBusinessError(error, 'key probe')
      }
    }
    const properties: huks.HuksParam[] = [
      { tag: huks.HuksTag.HUKS_TAG_ALGORITHM, value: huks.HuksKeyAlg.HUKS_ALG_AES },
      { tag: huks.HuksTag.HUKS_TAG_KEY_SIZE, value: huks.HuksKeySize.HUKS_AES_KEY_SIZE_256 },
      {
        tag: huks.HuksTag.HUKS_TAG_PURPOSE,
        value:
          huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_ENCRYPT |
          huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_DECRYPT
      },
      { tag: huks.HuksTag.HUKS_TAG_BLOCK_MODE, value: huks.HuksCipherMode.HUKS_MODE_GCM },
      { tag: huks.HuksTag.HUKS_TAG_PADDING, value: huks.HuksKeyPadding.HUKS_PADDING_NONE }
    ]
    try {
      await huks.generateKeyItem(KEY_ALIAS, { properties })
    } catch (error) {
      throw this.describeBusinessError(error, 'key generation')
    }
  }

  private async encrypt(plaintext: string): Promise<string> {
    const nonce = cryptoFramework.createRandom().generateRandomSync(NONCE_BYTES).data
    const session = await huks.initSession(KEY_ALIAS, {
      properties: this.cryptoProperties(huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_ENCRYPT, nonce)
    })
    const result = await huks.finishSession(session.handle, {
      inData: new util.TextEncoder().encode(plaintext)
    })
    return buffer.concat([buffer.from(nonce), buffer.from(result.outData!)]).toString('base64')
  }

  private async decrypt(stored: string): Promise<string> {
    const packed = new util.Base64Helper().decodeSync(stored)
    const nonce = packed.slice(0, NONCE_BYTES)
    const cipherAndTag = packed.slice(NONCE_BYTES)
    // HUKS GCM decrypt validates the tag at init; encrypt output appends it.
    const aeTag = cipherAndTag.slice(cipherAndTag.length - GCM_TAG_BYTES)
    const ciphertext = cipherAndTag.slice(0, cipherAndTag.length - GCM_TAG_BYTES)
    const session = await huks.initSession(KEY_ALIAS, {
      properties: this.cryptoProperties(huks.HuksKeyPurpose.HUKS_KEY_PURPOSE_DECRYPT, nonce, aeTag)
    })
    const result = await huks.finishSession(session.handle, { inData: ciphertext })
    return new util.TextDecoder('utf-8').decodeWithStream(result.outData!)
  }

  private cryptoProperties(
    purpose: number,
    nonce: Uint8Array,
    aeTag?: Uint8Array
  ): huks.HuksParam[] {
    const properties: huks.HuksParam[] = [
      { tag: huks.HuksTag.HUKS_TAG_ALGORITHM, value: huks.HuksKeyAlg.HUKS_ALG_AES },
      { tag: huks.HuksTag.HUKS_TAG_PURPOSE, value: purpose },
      { tag: huks.HuksTag.HUKS_TAG_BLOCK_MODE, value: huks.HuksCipherMode.HUKS_MODE_GCM },
      { tag: huks.HuksTag.HUKS_TAG_PADDING, value: huks.HuksKeyPadding.HUKS_PADDING_NONE },
      { tag: huks.HuksTag.HUKS_TAG_NONCE, value: nonce }
    ]
    if (aeTag !== undefined) {
      properties.push({ tag: huks.HuksTag.HUKS_TAG_AE_TAG, value: aeTag })
    }
    return properties
  }
}
