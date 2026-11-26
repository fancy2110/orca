export type DocumentPickerOptions = {
  type?: string | string[]
  multiple?: boolean
  copyToCacheDirectory?: boolean
}

export type DocumentPickerAsset = {
  uri: string
  name: string | null
  size: number | null
  mimeType: string | null
}

export type DocumentPickerResult = {
  canceled: boolean
  assets: DocumentPickerAsset[] | null
}

export function getDocumentAsync(options?: DocumentPickerOptions): Promise<DocumentPickerResult>
