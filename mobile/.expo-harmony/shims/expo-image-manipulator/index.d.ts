export declare const SaveFormat: {
  readonly PNG: 'png'
  readonly JPEG: 'jpeg'
  readonly WEBP: 'webp'
}

export type SaveOptions = {
  format?: (typeof SaveFormat)[keyof typeof SaveFormat]
  base64?: boolean
}

export type SavedImage = {
  uri: string
  base64: string
  width: number
  height: number
}

export type RenderedImage = {
  saveAsync(options?: SaveOptions): Promise<SavedImage>
  release(): void
}

export type ManipulatorContext = {
  resize(size: { width: number; height: number }): ManipulatorContext
  renderAsync(): Promise<RenderedImage>
  release(): void
}

export declare const ImageManipulator: {
  manipulate(uri: string): ManipulatorContext
}
