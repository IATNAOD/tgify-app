import type { TelegramWebApp, WebAppEvent, WebAppFeatures, WebAppMethods } from '../../types/index.js'

// A null version means that Telegram does not document a minimum for this capability.
export const methodVersions = {
  isVersionAtLeast: null,
  setHeaderColor: '6.1',
  setBackgroundColor: '6.1',
  setBottomBarColor: '7.10',
  enableClosingConfirmation: '6.2',
  disableClosingConfirmation: '6.2',
  enableVerticalSwipes: '7.7',
  disableVerticalSwipes: '7.7',
  requestFullscreen: '8.0',
  exitFullscreen: '8.0',
  lockOrientation: '8.0',
  unlockOrientation: '8.0',
  addToHomeScreen: '8.0',
  checkHomeScreenStatus: '8.0',
  sendData: null,
  switchInlineQuery: '6.7',
  openLink: null,
  openTelegramLink: null,
  openInvoice: '6.1',
  shareToStory: '7.8',
  shareMessage: '8.0',
  setEmojiStatus: '8.0',
  requestEmojiStatusAccess: '8.0',
  downloadFile: '8.0',
  hideKeyboard: '9.1',
  showPopup: '6.2',
  showAlert: '6.2',
  showConfirm: '6.2',
  showScanQrPopup: '6.4',
  closeScanQrPopup: '6.4',
  readTextFromClipboard: '6.4',
  requestWriteAccess: '6.9',
  requestContact: '6.9',
  requestChat: '9.6',
  ready: null,
  expand: null,
  close: null,
} as const satisfies Record<keyof WebAppMethods, string | null>

export const featureVersions = {
  BackButton: '6.1',
  MainButton: null,
  SecondaryButton: '7.10',
  SettingsButton: '7.0',
  HapticFeedback: '6.1',
  CloudStorage: '6.9',
  DeviceStorage: '9.0',
  SecureStorage: '9.0',
  BiometricManager: '7.2',
  Accelerometer: '8.0',
  DeviceOrientation: '8.0',
  Gyroscope: '8.0',
  LocationManager: '8.0',
  Serverless: null,
} as const satisfies Record<keyof WebAppFeatures, string | null>

export const eventVersions = {
  activated: '8.0',
  deactivated: '8.0',
  themeChanged: null,
  viewportChanged: null,
  safeAreaChanged: '8.0',
  contentSafeAreaChanged: '8.0',
  mainButtonClicked: null,
  secondaryButtonClicked: '7.10',
  backButtonClicked: '6.1',
  settingsButtonClicked: '7.0',
  invoiceClosed: '6.1',
  popupClosed: '6.2',
  qrTextReceived: '6.4',
  scanQrPopupClosed: '7.7',
  clipboardTextReceived: '6.4',
  writeAccessRequested: '6.9',
  contactRequested: '6.9',
  biometricManagerUpdated: '7.2',
  biometricAuthRequested: '7.2',
  biometricTokenUpdated: '7.2',
  fullscreenChanged: '8.0',
  fullscreenFailed: '8.0',
  homeScreenAdded: '8.0',
  homeScreenChecked: '8.0',
  accelerometerStarted: '8.0',
  accelerometerStopped: '8.0',
  accelerometerChanged: '8.0',
  accelerometerFailed: '8.0',
  deviceOrientationStarted: '8.0',
  deviceOrientationStopped: '8.0',
  deviceOrientationChanged: '8.0',
  deviceOrientationFailed: '8.0',
  gyroscopeStarted: '8.0',
  gyroscopeStopped: '8.0',
  gyroscopeChanged: '8.0',
  gyroscopeFailed: '8.0',
  locationManagerUpdated: '8.0',
  locationRequested: '8.0',
  shareMessageSent: '8.0',
  shareMessageFailed: '8.0',
  emojiStatusSet: '8.0',
  emojiStatusFailed: '8.0',
  emojiStatusAccessRequested: '8.0',
  fileDownloadRequested: '8.0',
} as const satisfies Record<WebAppEvent, string | null>

type WebAppField = Exclude<keyof TelegramWebApp, keyof WebAppFeatures | keyof WebAppMethods | 'onEvent' | 'offEvent'>

export const fieldVersions = {
  initData: null,
  initDataUnsafe: null,
  version: null,
  platform: null,
  colorScheme: null,
  themeParams: null,
  isExpanded: null,
  viewportHeight: null,
  viewportStableHeight: null,
  isActive: '8.0',
  headerColor: '6.1',
  backgroundColor: '6.1',
  bottomBarColor: '7.10',
  isClosingConfirmationEnabled: '6.2',
  isVerticalSwipesEnabled: '7.7',
  isFullscreen: '8.0',
  isOrientationLocked: '8.0',
  safeAreaInset: '8.0',
  contentSafeAreaInset: '8.0',
} as const satisfies Record<WebAppField, string | null>

export const isVersionAtLeast = (actual: string, minimum: string): boolean => {
  if (!/^\d+(?:\.\d+)*$/.test(actual) || !/^\d+(?:\.\d+)*$/.test(minimum)) return false
  const current = actual.split('.').map(Number)
  const required = minimum.split('.').map(Number)
  for (let index = 0; index < Math.max(current.length, required.length); index++) {
    const difference = (current[index] ?? 0) - (required[index] ?? 0)
    if (difference !== 0) return difference > 0
  }
  return true
}

export const supportsVersion = (app: TelegramWebApp, minimum: string | null): boolean =>
  minimum === null || isVersionAtLeast(app.version, minimum)
