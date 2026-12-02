import { useTelegramEvent, useMainButton, useUnsafeInitData } from '@tgify/app'
import { createTelegramClient } from '@tgify/app/core'
import { validateInitData } from '@tgify/app/server'
import { createMockTelegram } from '@tgify/app/testing'
import type { TelegramWebApp, WebAppEventMap } from '@tgify/app/types'

const webApp: TelegramWebApp = createMockTelegram().webApp
const client = createTelegramClient(webApp)
client.call('openInvoice', 'https://t.me/invoice', (status) => {
  const expected: WebAppEventMap['invoiceClosed'][0]['status'] = status
  void expected
})
// @ts-expect-error The user cannot pass a numeric URL or a non-SDK method name.
client.call('openInvoice', 1)
// @ts-expect-error Capability checks are also typed.
client.supports('customMethod')

const useComponent = () => {
  useTelegramEvent('viewportChanged', ({ isStateStable }) => { void isStateStable })
  // @ts-expect-error Click events have no payload.
  useTelegramEvent('mainButtonClicked', (data: { status: string }) => { void data })
  useMainButton()?.setParams({ text: 'Confirm' })
  // @ts-expect-error Only SecondaryButton accepts a position.
  useMainButton()?.setParams({ position: 'top' })
  return useUnsafeInitData()
}
void useComponent

const verified = validateInitData('', { botToken: 'test' })
// @ts-expect-error The unverified hash is excluded from the application data.
void verified.data.hash
