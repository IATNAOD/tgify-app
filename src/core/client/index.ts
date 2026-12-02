import type {
  TelegramWebApp, WebAppEvent, WebAppEventHandler, WebAppEventMap, WebAppFeatures, WebAppMethods,
} from '../../types/index.js'
import { createActions } from '../actions/index.js'
import { eventVersions, featureVersions, methodVersions, supportsVersion } from '../capabilities/index.js'
import { nativeError, TelegramAppError, unsupported } from '../errors/index.js'
import { readSnapshot, snapshotEvents } from '../snapshot/index.js'
import { createStorage } from '../storage/index.js'
import { createDevice } from '../device/index.js'

export type TelegramMethod = keyof WebAppMethods
export type TelegramFeature = keyof WebAppFeatures

export type CallTelegram = <K extends TelegramMethod>(
  method: K, ...args: Parameters<WebAppMethods[K]>
) => ReturnType<WebAppMethods[K]>

export type GetTelegramFeature = <K extends TelegramFeature>(feature: K) => WebAppFeatures[K] | undefined
export type RequireTelegramFeature = <K extends TelegramFeature>(feature: K) => WebAppFeatures[K]

export type LaunchMode =
  | 'unknown'
  | 'keyboard'
  | 'inline-button'
  | 'menu'
  | 'main'
  | 'inline-mode'
  | 'direct-link'
  | 'attachment-menu'
  | 'chat-join-request'

export interface TelegramClientOptions {
  /** Supply only if known. Telegram does not reliably identify every launch mode. */
  launchMode?: LaunchMode
}

const snapshotEventNames: ReadonlySet<WebAppEvent> = new Set(snapshotEvents)
const ignoreEvent = () => undefined

/** Construct a client around an official WebApp object or an injected adapter. */
export const createTelegramClient = (webApp: TelegramWebApp, options: TelegramClientOptions = {}) => {
  const launchMode = options.launchMode ?? 'unknown'
  const features: Partial<WebAppFeatures> = webApp
  const listeners = new Set<() => void>()
  let unsubscribeFromSdk: (() => void)[] = []
  let viewportIsStable: boolean | undefined
  let snapshot = readSnapshot(webApp, undefined, viewportIsStable)

  const refresh = () => {
    const next = readSnapshot(webApp, snapshot, viewportIsStable)
    if (next === snapshot) return
    snapshot = next
    for (const notify of [...listeners]) notify()
  }

  const supports = (method: TelegramMethod): boolean => {
    if (typeof webApp[method] !== 'function' || !supportsVersion(webApp, methodVersions[method])) return false

    // These restrictions can only be enforced locally when the entry point is known.
    if (method === 'sendData') return launchMode === 'unknown' || launchMode === 'keyboard'
    if (method === 'readTextFromClipboard') return launchMode === 'unknown' || launchMode === 'attachment-menu'
    return true
  }

  const feature: GetTelegramFeature = (name) =>
    supportsVersion(webApp, featureVersions[name]) ? features[name] : undefined

  const requireFeature: RequireTelegramFeature = (name) => {
    const value = feature(name)
    if (!value) throw unsupported(name)
    return value
  }

  const supportsEvent = (event: WebAppEvent): boolean =>
    typeof webApp.onEvent === 'function' && typeof webApp.offEvent === 'function' &&
    supportsVersion(webApp, eventVersions[event])

  const on = <K extends WebAppEvent>(event: K, handler: WebAppEventHandler<K>): (() => void) => {
    if (!supportsEvent(event)) throw unsupported(event)
    // Each subscription owns its own native handler, even if the consumer reuses a callback.
    const listener = (...args: WebAppEventMap[K]) => {
      if (event === 'viewportChanged') {
        const [change] = args as WebAppEventMap['viewportChanged']
        viewportIsStable = change.isStateStable
      }
      // Publish new state before callbacks, regardless of native listener registration order.
      if (snapshotEventNames.has(event)) refresh()
      handler(...args)
    }
    webApp.onEvent(event, listener)
    let attached = true
    return () => {
      if (!attached) return
      attached = false
      webApp.offEvent(event, listener)
    }
  }

  const subscribe = (notify: () => void): (() => void) => {
    const listener = () => notify()
    if (listeners.size === 0) {
      // React StrictMode may detach the last subscriber and then subscribe again.
      try {
        for (const event of snapshotEvents) {
          if (supportsEvent(event)) unsubscribeFromSdk.push(on(event, ignoreEvent))
        }
      } catch (error) {
        unsubscribeFromSdk.splice(0).forEach((unsubscribe) => unsubscribe())
        throw error
      }
    }
    listeners.add(listener)
    refresh()
    return () => {
      if (listeners.delete(listener) && listeners.size === 0) {
        unsubscribeFromSdk.splice(0).forEach((unsubscribe) => unsubscribe())
        viewportIsStable = undefined
      }
    }
  }

  const getSnapshot = () => {
    if (listeners.size === 0) snapshot = readSnapshot(webApp, snapshot, viewportIsStable)
    return snapshot
  }

  const call: CallTelegram = <K extends TelegramMethod>(method: K, ...args: Parameters<WebAppMethods[K]>) => {
    if (!supports(method)) throw unsupported(method)
    if (method === 'sendData' && (
      typeof args[0] !== 'string' || args[0].length === 0 || new TextEncoder().encode(args[0]).length > 4096
    )) {
      throw new TelegramAppError('INVALID_ARGUMENT', method, 'sendData requires 1 to 4096 UTF-8 bytes')
    }
    const invoke = webApp[method] as (...args: Parameters<WebAppMethods[K]>) => ReturnType<WebAppMethods[K]>
    let value: ReturnType<WebAppMethods[K]>
    try {
      value = invoke.apply(webApp, args)
    } catch (error) {
      throw nativeError(method, error)
    }
    refresh()
    return value
  }

  return {
    webApp,
    launchMode,
    supports,
    supportsEvent,
    feature,
    on,
    call,
    refresh,
    subscribe,
    getSnapshot,
    actions: createActions(call, requireFeature),
    storage: createStorage(requireFeature),
    device: createDevice(requireFeature),
  }
}

export type TelegramClient = ReturnType<typeof createTelegramClient>

/** Detect the SDK on the client. The official script also creates WebApp in a plain browser. */
export const getTelegramWebApp = (): TelegramWebApp | undefined => {
  if (typeof window === 'undefined') return undefined
  const app = (window as Window & { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp
  if (!app || typeof app.onEvent !== 'function' || typeof app.offEvent !== 'function') return undefined
  return app.initData || (app.platform && app.platform !== 'unknown') ? app : undefined
}
