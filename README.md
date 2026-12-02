# @tgify/app

TypeScript SDK for Telegram Mini Apps with hooks for React 18 and 19. Use any
UI library. Telegram's native controls are accessed through hooks and the core
client. The package provides ESM, CommonJS, and TypeScript declarations.

```sh
npm install @tgify/app
```

Add Telegram's [official script](https://core.telegram.org/bots/webapps#initializing-mini-apps)
to the document head before the application scripts. For Next.js App Router,
ensure the script loads before the provider mounts.

```html
<script src="https://telegram.org/js/telegram-web-app.js?65"></script>
```

```tsx
'use client'

import {
  TelegramProvider,
  useMainButton,
  useTelegram,
  useTelegramReady,
  useTheme,
} from '@tgify/app'

const App = () => {
  const { client, status } = useTelegram()
  const theme = useTheme()
  useTelegramReady()
  useMainButton({
    visible: true,
    onClick: () => client?.call('expand'),
  })

  return <main style={{ color: theme?.themeParams.text_color }}>{status}</main>
}

export const Root = () => <TelegramProvider><App /></TelegramProvider>
```

The provider starts with `loading` and detects the SDK after mount. Its other
states are `ready`, `unavailable`, and `error`. Set `getWebApp` to a stable synchronous
or asynchronous loader if you load the script yourself. An injected `client`
is useful for tests and a local preview. For example:

```tsx
import { TelegramProvider } from '@tgify/app'
import { createMockTelegram } from '@tgify/app/testing'

const mock = createMockTelegram({ state: { colorScheme: 'dark', viewportHeight: 640 } })
export const Preview = () => <TelegramProvider client={mock.client}><App /></TelegramProvider>
```

Use the official `--tg-*` CSS variables or pass the object returned by
`useTelegramCssVariables()` to a container's `style` prop. The style object also
works with the mock adapter. `useTheme()`, `useViewport()` and `useSafeArea()`
provide the same data as typed snapshots. Prefer `stableHeight` for elements
that should stay anchored while Telegram resizes the viewport.

Button hooks return the native object when the client supports it. You can set
the main button's label with `button?.setText('Confirm')` and control its progress
with `showProgress()` and `hideProgress()`. If several hooks set `visible` for the
same button, the last mounted or updated override wins. Unmounting restores
the remaining override or the original visibility. Click handlers stay
subscribed while mounted.

## Core API

```ts
import { createTelegramClient, getTelegramWebApp } from '@tgify/app/core'

const webApp = getTelegramWebApp()
if (webApp) {
  const client = createTelegramClient(webApp)
  const unsubscribe = client.on('viewportChanged', ({ isStateStable }) => {
    console.log(isStateStable, client.getSnapshot().viewport.height)
  })
  if (client.supports('requestFullscreen')) client.call('requestFullscreen')
  window.addEventListener('pagehide', () => unsubscribe(), { once: true })
}
```

| API | Usage |
| --- | --- |
| `client.call`, `client.supports` | Invoke a documented method with native argument types and check SDK support |
| `client.feature` | Access a version-checked native button, haptics, storage, device manager, sensor, or Serverless object |
| `client.on`, `client.supportsEvent` | Subscribe to a typed native event and get an unsubscribe function |
| `client.actions` | Await native dialogs, links to invoices, permissions, sharing, file download, or Serverless calls |
| `client.storage` | Await reads and writes in CloudStorage, DeviceStorage, and SecureStorage |
| `client.device` | Await lifecycle, permission, or read operations for sensors, location, and biometrics |
| `client.webApp` | Access the original typed SDK, including the multi-result QR scanner API |
| `client.getSnapshot`, `client.subscribe` | Read or subscribe to launch data, theme, viewport, and safe areas |

The React entry adds `useTelegramEvent` and `useTelegramFeature`, plus reactive
device hooks such as `useGyroscope` and `useLocationManager`. Direct native
mutations that do not emit an event can be published by calling `client.refresh()`.

The guards check method presence and documented client versions. A supported
method can still require a gesture, a permission, or a particular way of
opening the app. Pass `launchMode` when you know it. `sendData` is for the reply
keyboard and takes 1 to 4096 UTF-8 bytes. Call `readTextFromClipboard` from a
user gesture. Telegram decides whether the bot has clipboard access. Handle
`null` when the client withholds the text. See the [Telegram clipboard event](https://core.telegram.org/api/web-events#web-app-read-text-from-clipboard).

Promise wrappers preserve cancellation and denial results such as `false`,
`null`, or the invoice status `'cancelled'`. They reject with `TelegramAppError`
for unsupported calls and native errors. Pass `signal` or `timeoutMs` to stop
waiting for a response. Stopping the wait does not close a native dialog.

## Server validation

Use `useInitData()` to send the original string to your backend. `useUnsafeInitData()`
is only suitable for client-side display. Some launch modes provide no
`initData`, and `user` is optional even in a verified result.

```ts
import { InitDataError, validateInitData } from '@tgify/app/server'

const verify = (rawInitData: string, botToken: string) => {
  try {
    return validateInitData(rawInitData, { botToken, maxAgeSeconds: 300 }).data.user
  } catch (error) {
    if (error instanceof InitDataError) return undefined
    throw error
  }
}
```

Use `validateInitDataSignature(raw, { botId, environment: 'production' })` for
Ed25519 validation when the verifier only knows the bot ID. Both functions
check `auth_date`. By default the maximum age is 3600 seconds and the allowed
forward clock skew is 30 seconds. After a successful check, the backend can
issue its own session. The lifetime check alone does not enforce single use.
See [Telegram's validation procedures](https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app).

## Develop locally

```sh
npm ci
npm test
npm run build
npm exec --package=vite@6 -- vite examples/react --config examples/react/config/index.js
```

Open the example URL from Vite for a mock preview. For the session demo use a
Telegram launch URL with signed data and start the Node backend with
`BOT_TOKEN` set in the server environment:

```sh
node examples/server/index.js
```

The public entry points are `@tgify/app`, `@tgify/app/core`,
`@tgify/app/types`, `@tgify/app/server`, and `@tgify/app/testing`.
The last four can be used without installing React.

See the [API coverage and launch modes](docs/coverage/README.md) for version
requirements, native restrictions, and integration with a bot.
