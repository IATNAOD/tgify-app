import { createElement as h, StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  TelegramProvider, useInitData, useMainButton, useTelegram, useTelegramCssVariables, useTelegramReady,
  useUnsafeInitData, useViewport,
} from '@tgify/app'
import { getTelegramWebApp } from '@tgify/app/core'
import { createMockTelegram } from '@tgify/app/testing'

// The browser preview uses a mock only during local development.
const preview = import.meta.env.DEV
  ? createMockTelegram({
    state: { initDataUnsafe: { user: { id: 1, first_name: 'Demo' } } },
    responses: { confirm: true },
  })
  : undefined
const loadWebApp = () => getTelegramWebApp() ?? preview?.webApp

const App = () => {
  const { client, status } = useTelegram()
  const initData = useInitData()
  const user = useUnsafeInitData()?.user
  const viewport = useViewport()
  const cssVariables = useTelegramCssVariables()
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  useTelegramReady()

  const confirm = async () => {
    if (!client) return
    if (client.supports('showConfirm') && !await client.actions.showConfirm('Verify the Telegram session?')) return
    if (!initData) {
      setMessage('Open from a Telegram launch link that provides init data to verify a session.')
      return
    }
    setPending(true)
    try {
      const response = await fetch('/api/session', { method: 'POST', body: initData })
      setMessage(response.ok ? 'Telegram session verified.' : 'Telegram session could not be verified.')
    } catch {
      setMessage('The session server is unavailable.')
    } finally {
      setPending(false)
    }
  }

  const start = () => {
    void confirm().catch(() => setMessage('Telegram could not open the confirmation dialog.'))
  }
  const button = useMainButton({ visible: !pending, onClick: start })
  useEffect(() => { button?.setText('Verify session') }, [button])

  return h('main',
    { style: { ...cssVariables, background: 'var(--tg-theme-bg-color)', color: 'var(--tg-theme-text-color)' } },
    h('h1', null, user ? `Hello, ${user.first_name}` : 'Telegram Mini App'),
    h('p', null, `SDK: ${status}${viewport ? ` · ${viewport.height}px` : ''}`),
    h('button', { type: 'button', disabled: pending || !client, onClick: start }, 'Verify session'),
    h('p', { role: 'status' }, message)
  )
}

createRoot(document.querySelector('#app')).render(
  h(StrictMode, null, h(TelegramProvider, { getWebApp: loadWebApp }, h(App)))
)
