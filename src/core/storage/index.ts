import { waitForCallback, waitForResult, type TelegramOperationOptions } from '../async/index.js'
import type { RequireTelegramFeature } from '../client/index.js'
import { nativeError, TelegramAppError } from '../errors/index.js'

export interface SecureStorageItem {
  readonly value: string | null
  readonly canRestore: boolean
}

const createStorageWrites = (
  requireFeature: RequireTelegramFeature,
  name: 'CloudStorage' | 'DeviceStorage' | 'SecureStorage'
) => ({
  setItem: (key: string, value: string, options?: TelegramOperationOptions) =>
    waitForResult<boolean, string>(`${name}.setItem`,
      (callback) => requireFeature(name).setItem(key, value, callback), options),
  removeItem: (key: string, options?: TelegramOperationOptions) =>
    waitForResult<boolean, string>(`${name}.removeItem`,
      (callback) => requireFeature(name).removeItem(key, callback), options),
})

export const createStorage = (requireFeature: RequireTelegramFeature) => ({
  cloud: {
    ...createStorageWrites(requireFeature, 'CloudStorage'),
    getItem: (key: string, options?: TelegramOperationOptions) =>
      waitForResult<string, string>('CloudStorage.getItem',
        (callback) => requireFeature('CloudStorage').getItem(key, callback), options),
    getItems: (keys: readonly string[], options?: TelegramOperationOptions) =>
      waitForResult<Record<string, string>, string>('CloudStorage.getItems',
        (callback) => requireFeature('CloudStorage').getItems(keys, callback), options),
    removeItems: (keys: readonly string[], options?: TelegramOperationOptions) =>
      waitForResult<boolean, string>('CloudStorage.removeItems',
        (callback) => requireFeature('CloudStorage').removeItems(keys, callback), options),
    getKeys: (options?: TelegramOperationOptions) =>
      waitForResult<string[], string>('CloudStorage.getKeys',
        (callback) => requireFeature('CloudStorage').getKeys(callback), options),
  },
  device: {
    ...createStorageWrites(requireFeature, 'DeviceStorage'),
    getItem: (key: string, options?: TelegramOperationOptions) =>
      waitForResult<string | null, string>('DeviceStorage.getItem',
        (callback) => requireFeature('DeviceStorage').getItem(key, callback), options),
    clear: (options?: TelegramOperationOptions) =>
      waitForResult<boolean, string>('DeviceStorage.clear',
        (callback) => requireFeature('DeviceStorage').clear(callback), options),
  },
  secure: {
    ...createStorageWrites(requireFeature, 'SecureStorage'),
    getItem: (key: string, options?: TelegramOperationOptions) =>
      waitForCallback<SecureStorageItem>('SecureStorage.getItem', (resolve, reject) => {
        requireFeature('SecureStorage').getItem(key, (error, value, canRestore) => {
          if (error) return reject(nativeError('SecureStorage.getItem', error))
          if (value === undefined) {
            return reject(new TelegramAppError('INVALID_RESPONSE', 'SecureStorage.getItem', 'Telegram returned no result'))
          }
          resolve({ value, canRestore: value === null && canRestore === true })
        })
      }, options),
    restoreItem: (key: string, options?: TelegramOperationOptions) =>
      waitForResult<string | null, string>('SecureStorage.restoreItem',
        (callback) => requireFeature('SecureStorage').restoreItem(key, callback), options),
    clear: (options?: TelegramOperationOptions) =>
      waitForResult<boolean, string>('SecureStorage.clear',
        (callback) => requireFeature('SecureStorage').clear(callback), options),
  },
})
