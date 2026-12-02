import type { LocationData } from '../device/index.js'
import type { HomeScreenStatus, InvoiceStatus } from '../interactions/index.js'

type Unsupported = { error: 'UNSUPPORTED' }
type PermissionStatus = { status: 'allowed' | 'cancelled' }

/** Maps SDK event names to callback arguments, including events with no payload. */
export interface WebAppEventMap {
  activated: []
  deactivated: []
  themeChanged: []
  viewportChanged: [data: { isStateStable: boolean }]
  safeAreaChanged: []
  contentSafeAreaChanged: []
  mainButtonClicked: []
  secondaryButtonClicked: []
  backButtonClicked: []
  settingsButtonClicked: []
  invoiceClosed: [data: { url: string; status: InvoiceStatus }]
  popupClosed: [data: { button_id: string | null }]
  qrTextReceived: [data: { data: string }]
  scanQrPopupClosed: []
  clipboardTextReceived: [data: { data: string | null }]
  writeAccessRequested: [data: PermissionStatus]
  contactRequested: [data: { status: 'sent' | 'cancelled' }]
  biometricManagerUpdated: []
  biometricAuthRequested: [data: { isAuthenticated: boolean; biometricToken?: string }]
  biometricTokenUpdated: [data: { isUpdated: boolean }]
  fullscreenChanged: []
  fullscreenFailed: [data: { error: 'UNSUPPORTED' | 'ALREADY_FULLSCREEN' }]
  homeScreenAdded: []
  homeScreenChecked: [data: { status: HomeScreenStatus }]
  accelerometerStarted: []
  accelerometerStopped: []
  accelerometerChanged: []
  accelerometerFailed: [data: Unsupported]
  deviceOrientationStarted: []
  deviceOrientationStopped: []
  deviceOrientationChanged: []
  deviceOrientationFailed: [data: Unsupported]
  gyroscopeStarted: []
  gyroscopeStopped: []
  gyroscopeChanged: []
  gyroscopeFailed: [data: Unsupported]
  locationManagerUpdated: []
  locationRequested: [data: { locationData: LocationData | null }]
  shareMessageSent: []
  shareMessageFailed: [data: {
    error: 'UNSUPPORTED' | 'MESSAGE_EXPIRED' | 'MESSAGE_SEND_FAILED' | 'USER_DECLINED' | 'UNKNOWN_ERROR'
  }]
  emojiStatusSet: []
  emojiStatusFailed: [data: {
    error:
      | 'UNSUPPORTED'
      | 'SUGGESTED_EMOJI_INVALID'
      | 'DURATION_INVALID'
      | 'USER_DECLINED'
      | 'SERVER_ERROR'
      | 'UNKNOWN_ERROR'
  }]
  emojiStatusAccessRequested: [data: PermissionStatus]
  fileDownloadRequested: [data: { status: 'downloading' | 'cancelled' }]
}

export type WebAppEvent = keyof WebAppEventMap
export type WebAppEventHandler<K extends WebAppEvent> = (...args: WebAppEventMap[K]) => void
