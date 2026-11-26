export type FileEncoding = 'utf8' | 'base64'

export class File {
  constructor(...parts: string[])
  readonly uri: string
  readonly name: string
  readonly exists: boolean
  readonly size: number
  create(options?: { overwrite?: boolean; intermediates?: boolean }): void
  write(
    content: string | Uint8Array | ArrayBuffer,
    options?: { encoding?: FileEncoding; append?: boolean }
  ): Promise<void>
  text(): Promise<string>
  bytesSync(): Uint8Array
  open(): {
    offset: number | null
    readonly size: number
    readBytes(length: number): Uint8Array
    close(): void
  }
  delete(): void
  move(destination: File): void
}

export class Directory {
  constructor(...parts: string[])
  readonly uri: string
  readonly name: string
  readonly exists: boolean
  create(options?: { intermediates?: boolean; idempotent?: boolean }): void
  delete(): void
  list(): Array<File | Directory>
  move(destination: Directory): void
}

export const Paths: {
  readonly cache: string
  readonly document: string
  readonly bundle: string
}

export const documentDirectory: string
export const cacheDirectory: string
export const bundleDirectory: string

export const EncodingType: {
  readonly UTF8: 'utf8'
  readonly Base64: 'base64'
}

export type FileInfo =
  | { exists: false; isDirectory: false; uri: string }
  | {
      exists: true
      uri: string
      size: number
      isDirectory: boolean
      modificationTime: number
      md5?: string
    }

export function getInfoAsync(fileUri: string, options?: { md5?: boolean }): Promise<FileInfo>
export function readAsStringAsync(
  fileUri: string,
  options?: { encoding?: FileEncoding; position?: number; length?: number }
): Promise<string>
export function writeAsStringAsync(
  fileUri: string,
  contents: string,
  options?: { encoding?: FileEncoding; append?: boolean }
): Promise<void>
export function deleteAsync(fileUri: string, options?: { idempotent?: boolean }): Promise<void>
export function makeDirectoryAsync(
  fileUri: string,
  options?: { intermediates?: boolean }
): Promise<void>
export function readDirectoryAsync(fileUri: string): Promise<string[]>
export function copyAsync(options: { from: string; to: string }): Promise<void>
export function moveAsync(options: { from: string; to: string }): Promise<void>
