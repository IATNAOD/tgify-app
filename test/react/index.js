import assert from 'node:assert/strict'
import { test } from 'node:test'
import { JSDOM } from 'jsdom'
import { act, createElement as h, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { TelegramProvider, useMainButton, useTelegram, useTelegramReady, useTheme, useViewport } from '@tgify/app'
import { createMockTelegram } from '@tgify/app/testing'

const withDom = async (content, body) => {
  const dom = new JSDOM(`<!doctype html><div id="app">${content}</div>`)
  const { window } = dom
  globalThis.window = window
  globalThis.document = window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await body(window.document.getElementById('app'), window)
  } finally {
    window.close()
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  }
}

const Status = () => {
  const telegram = useTelegram()
  const theme = useTheme()
  const viewport = useViewport()
  return h('p', null, [telegram.status, theme?.colorScheme, viewport?.height].filter(Boolean).join(' '))
}

test('hydrates the server snapshot, then detects the real adapter on the client', async () => {
  const app = h(TelegramProvider, null, h(Status))
  const html = renderToString(app)
  assert.equal(html, '<p>loading</p>')

  await withDom(html, async (container, window) => {
    const mock = createMockTelegram()
    window.Telegram = { WebApp: mock.webApp }
    const recoverableErrors = []
    let root
    try {
      await act(async () => {
        root = hydrateRoot(container, app, { onRecoverableError: (error) => recoverableErrors.push(error) })
      })
      assert.equal(container.textContent, 'ready light 480')
      await act(async () => { mock.setTheme('dark', { bg_color: '#111111' }) })
      await act(async () => { mock.setViewport(600) })
      assert.equal(container.textContent, 'ready dark 600')
      assert.deepEqual(recoverableErrors, [])
    } finally {
      await act(async () => { root?.unmount() })
    }
    assert.equal(mock.listenerCount('themeChanged'), 0)
    assert.equal(mock.listenerCount('viewportChanged'), 0)
  })
})

test('StrictMode keeps one subscription and cleans up shared button visibility', async () => {
  await withDom('', async (container) => {
    const { client, emit, webApp, listenerCount, calls } = createMockTelegram()
    const clicks = []
    const Control = ({ visible, label }) => {
      useTelegramReady()
      useMainButton({ visible, onClick: label ? () => clicks.push(label) : undefined })
      return null
    }
    const app = (label, second) => h(StrictMode, null, h(TelegramProvider, { client },
      h(Status),
      h(Control, { visible: true, label }),
      second && h(Control, { visible: false }),
    ))
    const root = createRoot(container)
    try {
      await act(async () => { root.render(app('first', true)) })
      assert.equal(webApp.MainButton.isVisible, false)
      assert.equal(calls.filter(({ method }) => method === 'ready').length, 1)
      assert.equal(listenerCount('mainButtonClicked'), 1)
      assert.equal(listenerCount('themeChanged'), 1)
      await act(async () => { root.render(app('updated', false)) })
      assert.equal(webApp.MainButton.isVisible, true)
      emit('mainButtonClicked')
      assert.deepEqual(clicks, ['updated'])
      assert.equal(listenerCount('mainButtonClicked'), 1)
    } finally {
      await act(async () => { root.unmount() })
    }
    assert.equal(webApp.MainButton.isVisible, false)
    assert.equal(listenerCount('mainButtonClicked'), 0)
    assert.equal(listenerCount('themeChanged'), 0)
  })
})
