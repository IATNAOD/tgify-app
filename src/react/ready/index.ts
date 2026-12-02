import { useEffect } from 'react'
import type { TelegramWebApp } from '../../types/index.js'
import { useTelegram } from '../provider/index.js'

const displayed = new WeakSet<TelegramWebApp>()

/** Dismiss Telegram's loading screen once the app has essential content. */
export const useTelegramReady = (ready = true): void => {
  const { client } = useTelegram()
  useEffect(() => {
    // Effect replays and multiple consumers share the native loading screen.
    if (!ready || !client?.supports('ready') || displayed.has(client.webApp)) return
    client.call('ready')
    displayed.add(client.webApp)
  }, [client, ready])
}
