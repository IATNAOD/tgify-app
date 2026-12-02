import type { HapticImpact, HapticNotification } from '../interactions/index.js'

export interface HapticFeedback {
  impactOccurred: (style: HapticImpact) => HapticFeedback
  notificationOccurred: (type: HapticNotification) => HapticFeedback
  selectionChanged: () => HapticFeedback
}

export interface BiometricRequestAccessParams {
  reason?: string
}

export interface BiometricAuthenticateParams {
  reason?: string
}

type BooleanCallback = (success: boolean) => void

export interface BiometricManager {
  readonly isInited: boolean
  readonly isBiometricAvailable: boolean
  readonly biometricType: 'finger' | 'face' | 'unknown'
  readonly isAccessRequested: boolean
  readonly isAccessGranted: boolean
  readonly isBiometricTokenSaved: boolean
  readonly deviceId: string
  init: (callback?: () => void) => BiometricManager
  requestAccess: (params: BiometricRequestAccessParams, callback?: BooleanCallback) => BiometricManager
  authenticate: (
    params: BiometricAuthenticateParams,
    callback?: (success: boolean, token?: string) => void
  ) => BiometricManager
  updateBiometricToken: (token: string, callback?: BooleanCallback) => BiometricManager
  openSettings: () => BiometricManager
}

export interface AccelerometerStartParams {
  refresh_rate?: number
}

export interface DeviceOrientationStartParams extends AccelerometerStartParams {
  need_absolute?: boolean
}

export type GyroscopeStartParams = AccelerometerStartParams

export interface Accelerometer {
  readonly isStarted: boolean
  readonly x: number | null
  readonly y: number | null
  readonly z: number | null
  start: (params: AccelerometerStartParams, callback?: BooleanCallback) => Accelerometer
  stop: (callback?: BooleanCallback) => Accelerometer
}

export interface DeviceOrientation {
  readonly isStarted: boolean
  readonly absolute: boolean | null
  readonly alpha: number | null
  readonly beta: number | null
  readonly gamma: number | null
  start: (params: DeviceOrientationStartParams, callback?: BooleanCallback) => DeviceOrientation
  stop: (callback?: BooleanCallback) => DeviceOrientation
}

export interface Gyroscope {
  readonly isStarted: boolean
  readonly x: number | null
  readonly y: number | null
  readonly z: number | null
  start: (params: GyroscopeStartParams, callback?: BooleanCallback) => Gyroscope
  stop: (callback?: BooleanCallback) => Gyroscope
}

export interface LocationData {
  readonly latitude: number
  readonly longitude: number
  readonly altitude: number | null
  readonly course: number | null
  readonly speed: number | null
  readonly horizontal_accuracy: number | null
  readonly vertical_accuracy: number | null
  readonly course_accuracy: number | null
  readonly speed_accuracy: number | null
}

export interface LocationManager {
  readonly isInited: boolean
  readonly isLocationAvailable: boolean
  readonly isAccessRequested: boolean
  readonly isAccessGranted: boolean
  init: (callback?: () => void) => LocationManager
  getLocation: (callback: (location: LocationData | null) => void) => LocationManager
  openSettings: () => LocationManager
}
