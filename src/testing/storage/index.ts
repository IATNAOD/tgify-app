import type { CloudStorage, DeviceStorage, SecureStorage } from '../../types/index.js'

export interface MockStorageOptions {
  cloud?: Readonly<Record<string, string>>
  device?: Readonly<Record<string, string>>
  secure?: Readonly<Record<string, string>>
  restorable?: Readonly<Record<string, string>>
}

const seed = (values?: Readonly<Record<string, string>>) => new Map(Object.entries(values ?? {}))

export const createMockStorage = (options: MockStorageOptions = {}) => {
  const cloudValues = seed(options.cloud)
  const deviceValues = seed(options.device)
  const secureValues = seed(options.secure)
  const restorable = seed(options.restorable)

  const CloudStorage: CloudStorage = {
    setItem: (key, value, callback) => {
      cloudValues.set(key, value)
      callback?.(null, true)
      return CloudStorage
    },
    getItem: (key, callback) => {
      callback(null, cloudValues.get(key) ?? '')
      return CloudStorage
    },
    getItems: (keys, callback) => {
      callback(null, Object.fromEntries(keys.map((key) => [key, cloudValues.get(key) ?? ''])))
      return CloudStorage
    },
    removeItem: (key, callback) => CloudStorage.removeItems([key], callback),
    removeItems: (keys, callback) => {
      keys.forEach((key) => cloudValues.delete(key))
      callback?.(null, true)
      return CloudStorage
    },
    getKeys: (callback) => {
      callback(null, [...cloudValues.keys()])
      return CloudStorage
    },
  }

  const DeviceStorage: DeviceStorage = {
    setItem: (key, value, callback) => {
      deviceValues.set(key, value)
      callback?.(null, true)
      return DeviceStorage
    },
    getItem: (key, callback) => {
      callback(null, deviceValues.get(key) ?? null)
      return DeviceStorage
    },
    removeItem: (key, callback) => {
      deviceValues.delete(key)
      callback?.(null, true)
      return DeviceStorage
    },
    clear: (callback) => {
      deviceValues.clear()
      callback?.(null, true)
      return DeviceStorage
    },
  }

  const SecureStorage: SecureStorage = {
    setItem: (key, value, callback) => {
      secureValues.set(key, value)
      callback?.(null, true)
      return SecureStorage
    },
    getItem: (key, callback) => {
      const value = secureValues.get(key) ?? null
      callback(null, value, value === null && restorable.has(key))
      return SecureStorage
    },
    restoreItem: (key, callback) => {
      const value = restorable.get(key)
      if (value !== undefined) secureValues.set(key, value)
      callback?.(null, value ?? null)
      return SecureStorage
    },
    removeItem: (key, callback) => {
      secureValues.delete(key)
      restorable.delete(key)
      callback?.(null, true)
      return SecureStorage
    },
    clear: (callback) => {
      secureValues.clear()
      restorable.clear()
      callback?.(null, true)
      return SecureStorage
    },
  }
  return { CloudStorage, DeviceStorage, SecureStorage }
}
