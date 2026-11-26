import documentPicker from '@ohos.file.picker';
import fs from '@ohos.file.fs';
import { UITurboModuleContext, UITurboModule } from '@rnoh/react-native-openharmony/ts';

type DocumentPickerOptions = {
  multiple?: boolean;
  type?: string | string[];
};

type DocumentPickerAsset = {
  uri: string;
  name: string | null;
  size: number | null;
  mimeType: string | null;
};

type DocumentPickerResult = {
  canceled: boolean;
  assets: DocumentPickerAsset[] | null;
};

// Picker cancellation rejects with the generic "unknown error" code; the picker docs define no
// dedicated cancel code, so it is observed here rather than inferred from a named constant.
const PICKER_CANCELED_ERROR_CODE = 13900042;

const IMAGE_SUFFIX_FILTER = [
  '图片|.png,.jpg,.jpeg,.gif,.webp,.bmp,.heic,.heif',
];

const MIME_BY_SUFFIX: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain',
};

export class ExpoHarmonyDocumentPickerTurboModule extends UITurboModule {
  public static readonly NAME = 'ExpoHarmonyDocumentPicker';

  getConstants(): Record<string, never> {
    return {};
  }

  async pick(options?: DocumentPickerOptions): Promise<DocumentPickerResult> {
    const viewPicker = new documentPicker.DocumentViewPicker(this.ctx.uiAbilityContext);
    const selectOptions = new documentPicker.DocumentSelectOptions();
    selectOptions.maxSelectNumber = options?.multiple === true ? 50 : 1;
    const suffixFilter = this.resolveSuffixFilter(options?.type);
    if (suffixFilter !== null) {
      selectOptions.fileSuffixFilters = suffixFilter;
    }

    let selectedUris: string[];
    try {
      selectedUris = await viewPicker.select(selectOptions);
    } catch (error) {
      if (this.isCanceledError(error)) {
        return this.createCanceledResult();
      }
      throw error;
    }

    if (!Array.isArray(selectedUris) || selectedUris.length === 0) {
      return this.createCanceledResult();
    }

    return {
      canceled: false,
      assets: selectedUris.map((uri) => this.createAsset(uri)),
    };
  }

  private resolveSuffixFilter(type: string | string[] | undefined): string[] | null {
    const types = Array.isArray(type) ? type : typeof type === 'string' ? [type] : [];
    const normalized = types.map((value) => value.trim().toLowerCase());
    if (normalized.length === 0 || normalized.includes('*/*')) {
      return null;
    }
    if (normalized.every((value) => value.startsWith('image/'))) {
      return IMAGE_SUFFIX_FILTER;
    }
    return null;
  }

  private createAsset(uri: string): DocumentPickerAsset {
    const name = this.extractFileName(uri);
    return {
      uri,
      name,
      size: this.readFileSize(uri),
      mimeType: this.inferMimeType(name, uri),
    };
  }

  private readFileSize(uri: string): number | null {
    try {
      return Number(fs.statSync(uri).size ?? 0);
    } catch (_error) {
      return null;
    }
  }

  private inferMimeType(name: string | null, uri: string): string | null {
    const candidate = (name ?? this.extractFileName(uri) ?? uri).toLowerCase();
    const dotIndex = candidate.lastIndexOf('.');
    if (dotIndex < 0) {
      return null;
    }
    const suffix = candidate.slice(dotIndex);
    return MIME_BY_SUFFIX[suffix] ?? null;
  }

  private extractFileName(uri: string): string | null {
    if (typeof uri !== 'string' || uri.length === 0) {
      return null;
    }
    const sanitized = uri.split('?')[0]?.split('#')[0] ?? uri;
    const lastSlashIndex = sanitized.lastIndexOf('/');
    const rawName = lastSlashIndex >= 0 ? sanitized.slice(lastSlashIndex + 1) : sanitized;
    if (rawName.length === 0) {
      return null;
    }
    try {
      return decodeURIComponent(rawName);
    } catch (_error) {
      return rawName;
    }
  }

  private isCanceledError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      Number((error as { code?: number | string }).code) === PICKER_CANCELED_ERROR_CODE
    );
  }

  private createCanceledResult(): DocumentPickerResult {
    return { canceled: true, assets: null };
  }
}
