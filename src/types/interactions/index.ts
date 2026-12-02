export type InvoiceStatus = 'paid' | 'cancelled' | 'failed' | 'pending'
export type HomeScreenStatus = 'unsupported' | 'unknown' | 'added' | 'missed'
export type InlineChatType = 'users' | 'bots' | 'groups' | 'channels'
export type HapticImpact = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'
export type HapticNotification = 'error' | 'success' | 'warning'

export interface OpenLinkOptions {
  /** Open in Telegram's Instant View where available (6.4+). */
  try_instant_view?: boolean
}

export type PopupButton =
  | { id?: string; type?: 'default' | 'destructive'; text: string }
  | { id?: string; type: 'ok' | 'close' | 'cancel'; text?: string }

export interface PopupParams {
  title?: string
  message: string
  buttons?: readonly PopupButton[]
}

export interface ScanQrPopupParams {
  text?: string
}

export interface StoryWidgetLink {
  url: string
  name?: string
}

export interface StoryShareParams {
  text?: string
  widget_link?: StoryWidgetLink
}

export interface EmojiStatusParams {
  duration?: number
}

export interface DownloadFileParams {
  url: string
  file_name: string
}

/** An error string from a native storage callback. */
export type StorageCallback<T> = (error: string | null, value?: T) => void
export type SecureStorageGetCallback = (
  error: string | null,
  value?: string | null,
  canRestore?: boolean
) => void

export interface CloudStorage {
  setItem: (key: string, value: string, callback?: StorageCallback<boolean>) => CloudStorage
  getItem: (key: string, callback: StorageCallback<string>) => CloudStorage
  getItems: (keys: readonly string[], callback: StorageCallback<Record<string, string>>) => CloudStorage
  removeItem: (key: string, callback?: StorageCallback<boolean>) => CloudStorage
  removeItems: (keys: readonly string[], callback?: StorageCallback<boolean>) => CloudStorage
  getKeys: (callback: StorageCallback<string[]>) => CloudStorage
}

export interface DeviceStorage {
  setItem: (key: string, value: string, callback?: StorageCallback<boolean>) => DeviceStorage
  getItem: (key: string, callback: StorageCallback<string | null>) => DeviceStorage
  removeItem: (key: string, callback?: StorageCallback<boolean>) => DeviceStorage
  clear: (callback?: StorageCallback<boolean>) => DeviceStorage
}

export interface SecureStorage {
  setItem: (key: string, value: string, callback?: StorageCallback<boolean>) => SecureStorage
  getItem: (key: string, callback: SecureStorageGetCallback) => SecureStorage
  restoreItem: (key: string, callback?: StorageCallback<string | null>) => SecureStorage
  removeItem: (key: string, callback?: StorageCallback<boolean>) => SecureStorage
  clear: (callback?: StorageCallback<boolean>) => SecureStorage
}

export type JsonValue = null | boolean | number | string | JsonObject | readonly JsonValue[]
export interface JsonObject {
  readonly [key: string]: JsonValue
}

export interface ServerlessError extends Error {
  readonly type?: string
  readonly status: number
  readonly parameters?: JsonObject
}

export type ServerlessCallback = (error: ServerlessError | null, value?: JsonValue) => void

export interface Serverless {
  call: {
    (name: string, callback?: ServerlessCallback): void
    (name: string, input: JsonObject, callback?: ServerlessCallback): void
  }
}
