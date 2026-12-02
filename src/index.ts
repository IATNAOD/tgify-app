'use client'

export { TelegramProvider, useTelegram } from './react/provider/index.js'
export type { TelegramProviderProps, TelegramState } from './react/provider/index.js'
export {
  useTelegramSnapshot, useInitData, useUnsafeInitData, useTheme, useViewport,
  useSafeArea, useTelegramFeature, useTelegramCssVariables,
} from './react/state/index.js'
export { useTelegramEvent } from './react/events/index.js'
export { useTelegramReady } from './react/ready/index.js'
export { useMainButton, useSecondaryButton, useBackButton, useSettingsButton } from './react/buttons/index.js'
export type { TelegramButtonOptions } from './react/buttons/index.js'
export { useAccelerometer, useDeviceOrientation, useGyroscope, useLocationManager, useBiometricManager } from './react/device/index.js'
export type * from './types/index.js'
export type * from './core/index.js'
