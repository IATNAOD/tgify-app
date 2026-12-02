import { useEffect, useRef } from 'react'
import type { WebAppEvent, WebAppEventHandler, WebAppEventMap } from '../../types/index.js'
import { useTelegram } from '../provider/index.js'

/** Subscribe while mounted. Callback changes do not reattach the native listener. */
export const useTelegramEvent = <K extends WebAppEvent>(event: K, handler?: WebAppEventHandler<K>): void => {
  const { client } = useTelegram()
  const latest = useRef(handler)
  const enabled = handler !== undefined
  useEffect(() => { latest.current = handler }, [handler])
  useEffect(() => {
    if (!enabled || !client?.supportsEvent(event)) return
    return client.on(event, (...args: WebAppEventMap[K]) => latest.current?.(...args))
  }, [client, event, enabled])
}
