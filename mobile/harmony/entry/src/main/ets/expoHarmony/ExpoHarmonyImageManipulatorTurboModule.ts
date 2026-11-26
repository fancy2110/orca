import image from '@ohos.multimedia.image';
import buffer from '@ohos.buffer';
import {
  AnyThreadTurboModuleContext,
  AnyThreadTurboModule,
} from '@rnoh/react-native-openharmony/ts';

type ResizedPng = {
  base64: string;
  width: number;
  height: number;
};

const PNG_FORMAT = 'image/png';

export class ExpoHarmonyImageManipulatorTurboModule extends AnyThreadTurboModule {
  public static readonly NAME = 'ExpoHarmonyImageManipulator';

  getConstants(): Record<string, never> {
    return {};
  }

  // Decodes straight into the target size so oversized clipboard rasters never occupy their
  // full-resolution memory; mirrors the expo-image-manipulator resize + PNG save contract.
  async resizeToPng(sourceUri: string, width: number, height: number): Promise<ResizedPng> {
    const imageSource = image.createImageSource(sourceUri);
    let pixelMap: image.PixelMap | null = null;
    const packer = image.createImagePacker();
    try {
      pixelMap = await imageSource.createPixelMap({
        desiredSize: { width, height },
      });
      const imageInfo = await pixelMap.getImageInfo();
      const packed = await packer.packing(pixelMap, {
        format: PNG_FORMAT,
        quality: 100,
      });
      return {
        base64: buffer.from(new Uint8Array(packed)).toString('base64'),
        width: Number(imageInfo.size.width),
        height: Number(imageInfo.size.height),
      };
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
      try {
        packer.release();
      } catch (_error) {
        // Best-effort cleanup.
      }
    }
  }
}
