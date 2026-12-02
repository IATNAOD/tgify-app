import type {
  AccelerometerStartParams,
  BiometricAuthenticateParams,
  BiometricRequestAccessParams,
  DeviceOrientationStartParams,
  LocationData,
} from '../../types/index.js'
import { waitForCallback, type TelegramOperationOptions } from '../async/index.js'
import type { RequireTelegramFeature } from '../client/index.js'

export type BiometricResult =
  | { readonly authenticated: false }
  | { readonly authenticated: true; readonly token: string | undefined }

const createMotionControls = <P extends AccelerometerStartParams>(
  requireFeature: RequireTelegramFeature,
  name: 'Accelerometer' | 'DeviceOrientation' | 'Gyroscope'
) => ({
  start: (params: P, options?: TelegramOperationOptions) =>
    waitForCallback<boolean>(`${name}.start`,
      (resolve) => requireFeature(name).start(params, resolve), options),
  stop: (options?: TelegramOperationOptions) =>
    waitForCallback<boolean>(`${name}.stop`,
      (resolve) => requireFeature(name).stop(resolve), options),
})

export const createDevice = (requireFeature: RequireTelegramFeature) => ({
  accelerometer: createMotionControls<AccelerometerStartParams>(requireFeature, 'Accelerometer'),
  orientation: createMotionControls<DeviceOrientationStartParams>(requireFeature, 'DeviceOrientation'),
  gyroscope: createMotionControls<AccelerometerStartParams>(requireFeature, 'Gyroscope'),
  location: {
    init: (options?: TelegramOperationOptions) =>
      waitForCallback<void>('LocationManager.init',
        (resolve) => requireFeature('LocationManager').init(resolve), options),
    getLocation: (options?: TelegramOperationOptions) =>
      waitForCallback<LocationData | null>('LocationManager.getLocation',
        (resolve) => requireFeature('LocationManager').getLocation(resolve), options),
  },
  biometrics: {
    init: (options?: TelegramOperationOptions) =>
      waitForCallback<void>('BiometricManager.init',
        (resolve) => requireFeature('BiometricManager').init(resolve), options),
    requestAccess: (params: BiometricRequestAccessParams, options?: TelegramOperationOptions) =>
      waitForCallback<boolean>('BiometricManager.requestAccess',
        (resolve) => requireFeature('BiometricManager').requestAccess(params, resolve), options),
    authenticate: (params: BiometricAuthenticateParams, options?: TelegramOperationOptions) =>
      waitForCallback<BiometricResult>('BiometricManager.authenticate', (resolve) => {
        requireFeature('BiometricManager').authenticate(params, (authenticated, token) => {
          resolve(authenticated ? { authenticated, token } : { authenticated })
        })
      }, options),
    updateToken: (token: string, options?: TelegramOperationOptions) =>
      waitForCallback<boolean>('BiometricManager.updateBiometricToken',
        (resolve) => requireFeature('BiometricManager').updateBiometricToken(token, resolve), options),
  },
})
