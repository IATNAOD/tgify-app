import { createTelegramClient, isVersionAtLeast, methodVersions } from '../core/index.js'
import type { TelegramClientOptions, TelegramMethod } from '../core/index.js'
import type {
  ColorScheme, HomeScreenStatus, InvoiceStatus, TelegramWebApp, ThemeParams,
  WebAppEvent, WebAppEventMap, WebAppFeatures, WebAppMethods, WebAppNativeEventHandler,
} from '../types/index.js'
import { createMockBottomButton, createMockButton } from './buttons/index.js'
import { createMockStorage, type MockStorageOptions } from './storage/index.js'

export type { MockStorageOptions } from './storage/index.js'

type Mutable<T> = { -readonly [K in keyof T]: T[K] }
export type MockTelegramState = Mutable<
  Omit<TelegramWebApp, TelegramMethod | keyof WebAppFeatures | 'onEvent' | 'offEvent'>
>

export interface MockTelegramResponses {
  confirm?: boolean
  popupButtonId?: string | null
  invoiceStatus?: InvoiceStatus
  writeAccess?: boolean
  contact?: boolean
  chat?: boolean
  clipboardText?: string | null
  homeScreenStatus?: HomeScreenStatus
  sharedMessage?: boolean
  emojiStatus?: boolean
  emojiStatusAccess?: boolean
  download?: boolean
}

export interface MockTelegramOptions extends TelegramClientOptions {
  state?: Partial<MockTelegramState>
  responses?: MockTelegramResponses
  storage?: MockStorageOptions
  methods?: Partial<WebAppMethods>
  features?: Partial<WebAppFeatures>
}

export interface MockTelegramCall {
  readonly method: TelegramMethod
  readonly args: readonly unknown[]
}

type Listener = { [K in WebAppEvent]: WebAppNativeEventHandler<K> }[WebAppEvent]

/** Create an isolated adapter with no network, DOM, or global state. */
export const createMockTelegram = (options: MockTelegramOptions = {}) => {
  const responses = options.responses ?? {}
  const calls: MockTelegramCall[] = []
  const listeners = new Map<WebAppEvent, Set<Listener>>()
  const noop = () => undefined
  const add = <K extends WebAppEvent>(event: K, handler: WebAppNativeEventHandler<K>) => {
    const group = listeners.get(event) ?? new Set<Listener>()
    group.add(handler as Listener)
    listeners.set(event, group)
  }
  const remove = <K extends WebAppEvent>(event: K, handler: WebAppNativeEventHandler<K>) => {
    const group = listeners.get(event)
    group?.delete(handler as Listener)
    if (!group?.size) listeners.delete(event)
  }
  const emit = <K extends WebAppEvent>(event: K, ...args: WebAppEventMap[K]) => {
    for (const listener of [...(listeners.get(event) ?? [])]) {
      // Each group is populated only through the type-checked add function.
      Reflect.apply(listener as WebAppNativeEventHandler<K>, webApp, args)
    }
  }

  let scanHandler: Parameters<WebAppMethods['showScanQrPopup']>[1]
  let scanOpen = false
  const closeScan = () => {
    if (!scanOpen) return
    scanOpen = false
    scanHandler = undefined
    emit('scanQrPopupClosed')
  }

  const app = {
    initData: '',
    initDataUnsafe: {},
    version: '10.3',
    platform: 'mock',
    colorScheme: 'light',
    themeParams: { bg_color: '#ffffff', text_color: '#000000' },
    isExpanded: false,
    isActive: true,
    viewportHeight: 480,
    viewportStableHeight: 480,
    isFullscreen: false,
    isOrientationLocked: false,
    isClosingConfirmationEnabled: false,
    isVerticalSwipesEnabled: true,
    safeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
    contentSafeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
    ...options.state,
    ...createMockStorage(options.storage),
    BackButton: createMockButton('backButtonClicked', add, remove),
    MainButton: createMockBottomButton('main', add, remove),
    SecondaryButton: createMockBottomButton('secondary', add, remove),
    SettingsButton: createMockButton('settingsButtonClicked', add, remove),
    ...options.features,
    onEvent: add,
    offEvent: remove,
  } satisfies TelegramWebApp

  // Default results are deliberately deterministic. Override any method to simulate
  // delays, failures, or a more detailed interaction.
  const methods: WebAppMethods = {
    isVersionAtLeast: (minimum) => isVersionAtLeast(app.version, minimum),
    setHeaderColor: (color) => { Object.assign(app, { headerColor: color }) },
    setBackgroundColor: (color) => { Object.assign(app, { backgroundColor: color }) },
    setBottomBarColor: (color) => { Object.assign(app, { bottomBarColor: color }) },
    enableClosingConfirmation: () => { app.isClosingConfirmationEnabled = true },
    disableClosingConfirmation: () => { app.isClosingConfirmationEnabled = false },
    enableVerticalSwipes: () => { app.isVerticalSwipesEnabled = true },
    disableVerticalSwipes: () => { app.isVerticalSwipesEnabled = false },
    requestFullscreen: () => { app.isFullscreen = true; emit('fullscreenChanged') },
    exitFullscreen: () => { app.isFullscreen = false; emit('fullscreenChanged') },
    lockOrientation: () => { app.isOrientationLocked = true },
    unlockOrientation: () => { app.isOrientationLocked = false },
    addToHomeScreen: () => emit('homeScreenAdded'),
    checkHomeScreenStatus: (callback) => {
      const status = responses.homeScreenStatus ?? 'unknown'
      callback?.(status)
      emit('homeScreenChecked', { status })
    },
    sendData: noop,
    switchInlineQuery: noop,
    openLink: noop,
    openTelegramLink: noop,
    openInvoice: (url, callback) => {
      const status = responses.invoiceStatus ?? 'cancelled'
      callback?.(status)
      emit('invoiceClosed', { url, status })
    },
    shareToStory: noop,
    shareMessage: (_id, callback) => {
      const sent = responses.sharedMessage ?? false
      callback?.(sent)
      if (sent) emit('shareMessageSent')
      else emit('shareMessageFailed', { error: 'USER_DECLINED' })
    },
    setEmojiStatus: (_id, _params, callback) => {
      const set = responses.emojiStatus ?? false
      callback?.(set)
      if (set) emit('emojiStatusSet')
      else emit('emojiStatusFailed', { error: 'USER_DECLINED' })
    },
    requestEmojiStatusAccess: (callback) => {
      const granted = responses.emojiStatusAccess ?? false
      callback?.(granted)
      emit('emojiStatusAccessRequested', { status: granted ? 'allowed' : 'cancelled' })
    },
    downloadFile: (_params, callback) => {
      const accepted = responses.download ?? false
      callback?.(accepted)
      emit('fileDownloadRequested', { status: accepted ? 'downloading' : 'cancelled' })
    },
    hideKeyboard: noop,
    showPopup: (_params, callback) => {
      const button_id = responses.popupButtonId ?? null
      callback?.(button_id)
      emit('popupClosed', { button_id })
    },
    showAlert: (_message, callback) => { callback?.(); emit('popupClosed', { button_id: null }) },
    showConfirm: (_message, callback) => {
      const confirmed = responses.confirm ?? false
      callback?.(confirmed)
      emit('popupClosed', { button_id: confirmed ? 'ok' : 'cancel' })
    },
    showScanQrPopup: (_params, callback) => { scanOpen = true; scanHandler = callback },
    closeScanQrPopup: closeScan,
    readTextFromClipboard: (callback) => {
      const data = responses.clipboardText ?? null
      callback?.(data)
      emit('clipboardTextReceived', { data })
    },
    requestWriteAccess: (callback) => {
      const allowed = responses.writeAccess ?? false
      callback?.(allowed)
      emit('writeAccessRequested', { status: allowed ? 'allowed' : 'cancelled' })
    },
    requestContact: (callback) => {
      const sent = responses.contact ?? false
      callback?.(sent)
      emit('contactRequested', { status: sent ? 'sent' : 'cancelled' })
    },
    requestChat: (_id, callback) => callback?.(responses.chat ?? false),
    ready: noop,
    expand: () => { app.isExpanded = true; emit('viewportChanged', { isStateStable: true }) },
    close: noop,
    ...options.methods,
  }
  const tracked = Object.fromEntries((Object.keys(methodVersions) as TelegramMethod[]).map((method) => [
    method,
    (...args: unknown[]) => {
      calls.push({ method, args })
      return Reflect.apply(methods[method], webApp, args)
    },
  ])) as unknown as WebAppMethods
  const webApp: TelegramWebApp = Object.assign(app, tracked)
  const client = createTelegramClient(webApp, options.launchMode ? { launchMode: options.launchMode } : {})

  const setState = (patch: Partial<MockTelegramState>) => {
    Object.assign(app, patch)
    client.refresh()
  }
  return {
    client,
    webApp,
    calls: calls as readonly MockTelegramCall[],
    emit,
    setState,
    listenerCount: (event: WebAppEvent) => listeners.get(event)?.size ?? 0,
    setTheme: (colorScheme: ColorScheme, themeParams: ThemeParams) => {
      Object.assign(app, { colorScheme, themeParams })
      emit('themeChanged')
      client.refresh()
    },
    setViewport: (height: number, isStateStable = true) => {
      app.viewportHeight = height
      if (isStateStable) app.viewportStableHeight = height
      emit('viewportChanged', { isStateStable })
      client.refresh()
    },
    scanQrCode: (text: string) => {
      if (!scanOpen) return
      const close = scanHandler?.(text) === true
      emit('qrTextReceived', { data: text })
      if (close) closeScan()
    },
  }
}
