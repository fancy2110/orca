import pasteboard from '@ohos.pasteboard';
import image from '@ohos.multimedia.image';
import buffer from '@ohos.buffer';
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule,
} from '@rnoh/react-native-openharmony/ts';

type ClipboardImage = {
  data: string;
  size: { width: number; height: number };
};

const PNG_FORMAT = 'image/png';

export class ExpoHarmonyClipboardTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'ExpoHarmonyClipboard';

  getConstants(): Record<string, never> {
    return {};
  }

  async setString(value: string): Promise<boolean> {
    const data = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, String(value));
    await pasteboard.getSystemPasteboard().setData(data);
    return true;
  }

  async getString(): Promise<string> {
    const data = await pasteboard.getSystemPasteboard().getData();
    if (!this.dataHasType(data, pasteboard.MIMETYPE_TEXT_PLAIN)) {
      return '';
    }
    return data.getPrimaryText();
  }

  async hasString(): Promise<boolean> {
    const data = await pasteboard.getSystemPasteboard().getData();
    return this.dataHasType(data, pasteboard.MIMETYPE_TEXT_PLAIN);
  }

  async setImage(base64: string): Promise<void> {
    const decoded = buffer.from(String(base64), 'base64');
    // Defend against a pooled backing ArrayBuffer with tail bytes the decoder would see.
    const bytes = new ArrayBuffer(decoded.length);
    new Uint8Array(bytes).set(
      new Uint8Array(decoded.buffer, decoded.byteOffset, decoded.length),
    );
    const imageSource = image.createImageSource(bytes);
    let pixelMap: image.PixelMap | null = null;
    try {
      pixelMap = await imageSource.createPixelMap();
      const data = pasteboard.createData(pasteboard.MIMETYPE_PIXELMAP, pixelMap);
      await pasteboard.getSystemPasteboard().setData(data);
    } finally {
      if (pixelMap !== null) {
        try {
          await pixelMap.release();
        } catch (_error) {
          // Best-effort cleanup.
        }
      }
      try {
        imageSource.release();
      } catch (_error) {
        // Best-effort cleanup.
      }
    }
  }

  async getImage(): Promise<ClipboardImage | null> {
    const data = await pasteboard.getSystemPasteboard().getData();
    if (!this.dataHasType(data, pasteboard.MIMETYPE_PIXELMAP)) {
      return null;
    }
    const pixelMap = data.getPrimaryPixelMap();
    const packer = image.createImagePacker();
    try {
      const imageInfo = await pixelMap.getImageInfo();
      const packed = await packer.packing(pixelMap, { format: PNG_FORMAT, quality: 100 });
      return {
        data: buffer.from(new Uint8Array(packed)).toString('base64'),
        size: {
          width: Number(imageInfo.size.width),
          height: Number(imageInfo.size.height),
        },
      };
    } finally {
      try {
        await pixelMap.release();
      } catch (_error) {
        // Best-effort cleanup.
      }
      try {
        packer.release();
      } catch (_error) {
        // Best-effort cleanup.
      }
    }
  }

  async hasImage(): Promise<boolean> {
    const data = await pasteboard.getSystemPasteboard().getData();
    return this.dataHasType(data, pasteboard.MIMETYPE_PIXELMAP);
  }

  // PasteData has no hasDataType on the API-20 line; getMimeTypes is the supported probe.
  private dataHasType(data: pasteboard.PasteData, mimeType: string): boolean {
    return data.getMimeTypes().includes(mimeType);
  }
}
