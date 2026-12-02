import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getTelegramCssVariables, getTelegramWebApp, isVersionAtLeast, TelegramAppError } from '@tgify/app/core'
import { createMockTelegram } from '@tgify/app/testing'

test('keeps snapshot identity and updates only the changed data', () => {
  const mock = createMockTelegram()
  const { client } = mock
  let notifications = 0
  let heightDuringEvent
  const offViewport = client.on('viewportChanged', () => {
    heightDuringEvent = client.getSnapshot().viewport.height
  })
  const stop = client.subscribe(() => { notifications++ })
  const first = client.getSnapshot()
  assert.equal(client.getSnapshot(), first)
  mock.setViewport(600, false)

  const second = client.getSnapshot()
  assert.equal(second.theme, first.theme)
  assert.equal(second.viewport.height, 600)
  assert.equal(second.viewport.stableHeight, 480)
  assert.equal(second.viewport.isStateStable, false)
  assert.equal(notifications, 1)
  assert.equal(heightDuringEvent, 600)

  mock.setViewport(600, true)
  mock.setTheme('dark', { text_color: '#ffffff' })
  mock.setState({ initDataUnsafe: { user: { id: 12, first_name: 'Demo' } } })
  assert.equal(client.getSnapshot().initDataUnsafe.user.id, 12)
  assert.equal(getTelegramCssVariables(client.getSnapshot())['--tg-viewport-stable-height'], '600px')
  assert.equal(getTelegramCssVariables(client.getSnapshot())['--tg-theme-text-color'], '#ffffff')
  stop()
  stop()
  offViewport()
  assert.equal(mock.listenerCount('themeChanged'), 0)
  assert.equal(mock.listenerCount('viewportChanged'), 0)
})

test('checks capability versions, launch restrictions and UTF-8 payload length', async () => {
  assert.equal(getTelegramWebApp(), undefined)
  assert.equal(isVersionAtLeast('7.10', '7.9'), true)
  const old = createMockTelegram({ state: { version: '6.9' }, launchMode: 'direct-link' }).client
  assert.equal(old.feature('CloudStorage') !== undefined, true)
  assert.equal(old.feature('SettingsButton'), undefined)
  assert.equal(old.feature('SecureStorage'), undefined)
  assert.equal(old.getSnapshot().safeArea.safeAreaInset, undefined)
  assert.throws(() => old.call('sendData', 'hello'), { code: 'UNSUPPORTED' })
  assert.throws(() => old.on('fullscreenChanged', () => {}), { code: 'UNSUPPORTED' })
  await assert.rejects(old.actions.requestChat('id'), { code: 'UNSUPPORTED' })

  const keyboard = createMockTelegram({ launchMode: 'keyboard' })
  assert.throws(() => keyboard.client.call('sendData', '🙂'.repeat(1025)), { code: 'INVALID_ARGUMENT' })
  keyboard.client.call('sendData', '🙂'.repeat(1024))
  assert.equal(keyboard.calls.length, 1)
})

test('supports independent event subscriptions and native action results', async () => {
  const mock = createMockTelegram({ responses: { invoiceStatus: 'pending' } })
  const seen = []
  const handleInvoice = (event) => seen.push(event.status)
  const offFirst = mock.client.on('invoiceClosed', handleInvoice)
  const offSecond = mock.client.on('invoiceClosed', handleInvoice)
  offFirst()
  assert.equal(await mock.client.actions.openInvoice('https://t.me/invoice'), 'pending')
  assert.deepEqual(seen, ['pending'])
  offSecond()
  assert.equal(mock.listenerCount('invoiceClosed'), 0)
  assert.equal(await mock.client.actions.showConfirm('Continue?'), false)
})

test('lets the Telegram client decide clipboard access independently of the launch mode', async () => {
  const allowed = createMockTelegram({ launchMode: 'menu', responses: { clipboardText: 'probe' } }).client
  assert.equal(allowed.supports('readTextFromClipboard'), true)
  assert.equal(await allowed.actions.readTextFromClipboard(), 'probe')

  const denied = createMockTelegram({ launchMode: 'attachment-menu' }).client
  assert.equal(await denied.actions.readTextFromClipboard(), null)

  const empty = createMockTelegram({ responses: { clipboardText: '' } }).client
  assert.equal(await empty.actions.readTextFromClipboard(), '')
})

test('preserves secure storage restore status, and stops waiting when aborted', async () => {
  const mock = createMockTelegram({
    storage: { restorable: { session: 'stored' } },
    methods: { showConfirm: () => {} },
  })
  const { client } = mock
  assert.deepEqual(await client.storage.secure.getItem('session'), { value: null, canRestore: true })
  assert.equal(await client.storage.secure.restoreItem('session'), 'stored')
  assert.deepEqual(await client.storage.secure.getItem('session'), { value: 'stored', canRestore: false })

  const controller = new AbortController()
  const wait = client.actions.showConfirm('Wait?', { signal: controller.signal })
  controller.abort('test')
  await assert.rejects(wait, (error) =>
    error instanceof TelegramAppError && error.code === 'ABORTED' && error.cause === 'test')
  await assert.rejects(client.actions.showConfirm('Wait?', { timeoutMs: 0 }), { code: 'TIMED_OUT' })
  const calls = mock.calls.length
  await assert.rejects(client.actions.showConfirm('Never invoked', { signal: controller.signal }), { code: 'ABORTED' })
  assert.equal(mock.calls.length, calls)
})
