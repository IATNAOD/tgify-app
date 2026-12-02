import type { BackButton, BottomButton, SettingsButton } from '../buttons/index.js'
import type {
  BackgroundColor,
  BottomBarColor,
  ColorScheme,
  ContentSafeAreaInset,
  HeaderColor,
  SafeAreaInset,
  ThemeParams,
  UnsafeInitData,
} from '../data/index.js'
import type {
  Accelerometer,
  BiometricManager,
  DeviceOrientation,
  Gyroscope,
  HapticFeedback,
  LocationManager,
} from '../device/index.js'
import type { WebAppEvent, WebAppEventMap } from '../events/index.js'
import type {
  CloudStorage,
  DeviceStorage,
  DownloadFileParams,
  EmojiStatusParams,
  HomeScreenStatus,
  InlineChatType,
  InvoiceStatus,
  OpenLinkOptions,
  PopupParams,
  ScanQrPopupParams,
  SecureStorage,
  Serverless,
  StoryShareParams,
} from '../interactions/index.js'

export interface WebAppFeatures {
  BackButton: BackButton
  MainButton: BottomButton<'main'>
  SecondaryButton: BottomButton<'secondary'>
  SettingsButton: SettingsButton
  HapticFeedback: HapticFeedback
  CloudStorage: CloudStorage
  DeviceStorage: DeviceStorage
  SecureStorage: SecureStorage
  BiometricManager: BiometricManager
  Accelerometer: Accelerometer
  DeviceOrientation: DeviceOrientation
  Gyroscope: Gyroscope
  LocationManager: LocationManager
  Serverless: Serverless
}

export interface WebAppMethods {
  isVersionAtLeast: (version: string) => boolean
  setHeaderColor: (color: HeaderColor) => void
  setBackgroundColor: (color: BackgroundColor) => void
  setBottomBarColor: (color: BottomBarColor) => void
  enableClosingConfirmation: () => void
  disableClosingConfirmation: () => void
  enableVerticalSwipes: () => void
  disableVerticalSwipes: () => void
  requestFullscreen: () => void
  exitFullscreen: () => void
  lockOrientation: () => void
  unlockOrientation: () => void
  addToHomeScreen: () => void
  checkHomeScreenStatus: (callback?: (status: HomeScreenStatus) => void) => void
  sendData: (data: string) => void
  switchInlineQuery: (query: string, chooseChatTypes?: readonly InlineChatType[]) => void
  openLink: (url: string, options?: OpenLinkOptions) => void
  openTelegramLink: (url: string) => void
  openInvoice: (url: string, callback?: (status: InvoiceStatus) => void) => void
  shareToStory: (mediaUrl: string, params?: StoryShareParams) => void
  shareMessage: (messageId: string, callback?: (sent: boolean) => void) => void
  setEmojiStatus: (
    customEmojiId: string,
    params?: EmojiStatusParams,
    callback?: (set: boolean) => void
  ) => void
  requestEmojiStatusAccess: (callback?: (granted: boolean) => void) => void
  downloadFile: (params: DownloadFileParams, callback?: (accepted: boolean) => void) => void
  hideKeyboard: () => void
  showPopup: (params: PopupParams, callback?: (buttonId: string | null) => void) => void
  showAlert: (message: string, callback?: () => void) => void
  showConfirm: (message: string, callback?: (confirmed: boolean) => void) => void
  showScanQrPopup: (params: ScanQrPopupParams, callback?: (text: string) => boolean | void) => void
  closeScanQrPopup: () => void
  readTextFromClipboard: (callback?: (text: string | null) => void) => void
  requestWriteAccess: (callback?: (granted: boolean) => void) => void
  requestContact: (callback?: (sent: boolean) => void) => void
  requestChat: (requestId: string, callback?: (sent: boolean) => void) => void
  ready: () => void
  expand: () => void
  close: () => void
}

/** Official SDK objects can expose methods that the connected native client cannot handle. */
export interface TelegramWebApp extends Partial<WebAppMethods>, Partial<WebAppFeatures> {
  readonly initData: string
  readonly initDataUnsafe: UnsafeInitData
  readonly version: string
  readonly platform: string
  readonly colorScheme: ColorScheme
  readonly themeParams: ThemeParams
  readonly isExpanded: boolean
  readonly viewportHeight: number
  readonly viewportStableHeight: number
  readonly isActive?: boolean
  readonly headerColor?: string
  readonly backgroundColor?: string
  readonly bottomBarColor?: string
  readonly isClosingConfirmationEnabled?: boolean
  readonly isVerticalSwipesEnabled?: boolean
  readonly isFullscreen?: boolean
  readonly isOrientationLocked?: boolean
  readonly safeAreaInset?: SafeAreaInset
  readonly contentSafeAreaInset?: ContentSafeAreaInset
  onEvent: <K extends WebAppEvent>(type: K, handler: WebAppNativeEventHandler<K>) => void
  offEvent: <K extends WebAppEvent>(type: K, handler: WebAppNativeEventHandler<K>) => void
}

export type WebAppNativeEventHandler<K extends WebAppEvent> = (
  this: TelegramWebApp,
  ...args: WebAppEventMap[K]
) => void
