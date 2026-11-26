export type ClipboardImage = {
  data: string
  size: { width: number; height: number }
}

export type ClipboardImageInput = {
  uri?: string
  data?: string
  size?: { width: number; height: number }
}

export function setStringAsync(value: string): Promise<boolean>
export function getStringAsync(): Promise<string>
export function hasStringAsync(): Promise<boolean>
export function setUrlAsync(url: string): Promise<boolean>
export function getUrlAsync(): Promise<string>
export function setImageAsync(value: ClipboardImageInput | string): Promise<void>
export function getImageAsync(options?: { format?: 'png' | 'jpeg' }): Promise<ClipboardImage | null>
export function hasImageAsync(): Promise<boolean>
