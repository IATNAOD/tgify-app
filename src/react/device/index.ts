import { useMemo, useSyncExternalStore } from 'react'
import { reuseSnapshot } from '../../core/snapshot/index.js'
import type { TelegramFeature } from '../../core/index.js'
import type { WebAppEvent, WebAppFeatures } from '../../types/index.js'
import { useTelegram } from '../provider/index.js'
import { emptySnapshot } from '../state/index.js'

const createFeatureHook = <K extends TelegramFeature, T extends object>(
  name: K,
  events: readonly WebAppEvent[],
  read: (feature: WebAppFeatures[K]) => T
) => () => {
  const { client } = useTelegram()
  const store = useMemo(() => {
    let previous: T | undefined
    const get = () => {
      const feature = client?.feature(name)
      previous = feature && reuseSnapshot(previous, read(feature))
      return previous
    }
    const subscribe = (notify: () => void) => {
      const stop: (() => void)[] = []
      try {
        for (const event of events) {
          if (client?.supportsEvent(event)) stop.push(client.on(event, notify))
        }
      } catch (error) {
        stop.forEach((unsubscribe) => unsubscribe())
        throw error
      }
      return () => stop.forEach((unsubscribe) => unsubscribe())
    }
    return { get, subscribe }
  }, [client])
  return useSyncExternalStore(store.subscribe, store.get, emptySnapshot)
}

export const useAccelerometer = createFeatureHook('Accelerometer',
  ['accelerometerStarted', 'accelerometerStopped', 'accelerometerChanged'],
  ({ isStarted, x, y, z }) => ({ isStarted, x, y, z }))

export const useDeviceOrientation = createFeatureHook('DeviceOrientation',
  ['deviceOrientationStarted', 'deviceOrientationStopped', 'deviceOrientationChanged'],
  ({ isStarted, alpha, beta, gamma, absolute }) => ({ isStarted, alpha, beta, gamma, absolute }))

export const useGyroscope = createFeatureHook('Gyroscope',
  ['gyroscopeStarted', 'gyroscopeStopped', 'gyroscopeChanged'],
  ({ isStarted, x, y, z }) => ({ isStarted, x, y, z }))

export const useLocationManager = createFeatureHook('LocationManager', ['locationManagerUpdated'],
  ({ isInited, isLocationAvailable, isAccessRequested, isAccessGranted }) =>
    ({ isInited, isLocationAvailable, isAccessRequested, isAccessGranted }))

export const useBiometricManager = createFeatureHook('BiometricManager',
  ['biometricManagerUpdated', 'biometricTokenUpdated'],
  ({ isInited, isBiometricAvailable, biometricType, isAccessRequested, isAccessGranted, isBiometricTokenSaved, deviceId }) =>
    ({ isInited, isBiometricAvailable, biometricType, isAccessRequested, isAccessGranted, isBiometricTokenSaved, deviceId }))
