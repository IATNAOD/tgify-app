import { createContext, createElement, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createTelegramClient, getTelegramWebApp } from '../../core/index.js'
import type { LaunchMode, TelegramClient } from '../../core/index.js'
import type { TelegramWebApp } from '../../types/index.js'

export type TelegramState =
  | { readonly status: 'loading'; readonly client: undefined }
  | { readonly status: 'unavailable'; readonly client: undefined }
  | { readonly status: 'ready'; readonly client: TelegramClient }
  | { readonly status: 'error'; readonly client: undefined; readonly error: unknown }

type WebAppLoader = () => TelegramWebApp | undefined | PromiseLike<TelegramWebApp | undefined>

export type TelegramProviderProps = { children?: ReactNode } & (
  | { client: TelegramClient; getWebApp?: never; launchMode?: never }
  | { client?: undefined; getWebApp?: WebAppLoader; launchMode?: LaunchMode }
)

const initialState: TelegramState = { status: 'loading', client: undefined }
const unavailableState: TelegramState = { status: 'unavailable', client: undefined }
const TelegramContext = createContext<TelegramState | undefined>(undefined)

interface Detection {
  readonly loader: WebAppLoader
  readonly launchMode: LaunchMode | undefined
  readonly state: TelegramState
}

export const TelegramProvider = ({
  children, client, getWebApp = getTelegramWebApp, launchMode,
}: TelegramProviderProps) => {
  const [detection, setDetection] = useState<Detection>()
  const injected = useMemo<TelegramState | undefined>(
    () => client && { status: 'ready', client },
    [client]
  )

  useEffect(() => {
    if (client) return
    let current = true

    // Read the SDK only after mount, so SSR and hydration share the initial state.
    const initialize = async () => {
      try {
        const webApp = await getWebApp()
        if (!current) return
        const state: TelegramState = webApp
          ? { status: 'ready', client: createTelegramClient(webApp, launchMode ? { launchMode } : {}) }
          : unavailableState
        setDetection({ loader: getWebApp, launchMode, state })
      } catch (error) {
        if (current) setDetection({ loader: getWebApp, launchMode, state: { status: 'error', client: undefined, error } })
      }
    }
    void initialize()
    return () => { current = false }
  }, [client, getWebApp, launchMode])

  const state = injected ?? (
    detection?.loader === getWebApp && detection.launchMode === launchMode
      ? detection.state
      : initialState
  )
  return createElement(TelegramContext.Provider, { value: state }, children)
}

export const useTelegram = (): TelegramState => {
  const state = useContext(TelegramContext)
  if (!state) throw new Error('Telegram hooks must be used inside a TelegramProvider')
  return state
}
