# Telegram Mini Apps API coverage

The SDK is based on the public [Telegram Mini Apps reference](https://core.telegram.org/bots/webapps).
Documented top-level actions on `Telegram.WebApp` are callable through
`client.call()`. Nested APIs are typed through `client.feature()`. Subscribe
with `client.on()` and use the returned function to unsubscribe. Native event
names and payloads are defined in `WebAppEventMap`.

`methodVersions`, `featureVersions`, `fieldVersions`, and `eventVersions`
from `@tgify/app/core` form the machine-readable coverage table. The compiler
checks that every typed top-level method, field, feature, and event appears in
the corresponding table. A `null` version applies when Telegram documents no
minimum.

| Area | Native API and starting versions | SDK access |
| --- | --- | --- |
| Lifecycle and launch | `ready`, `expand`, `close`, raw and parsed launch data, platform and version | `useTelegramReady`, `useInitData`, `useUnsafeInitData`, `client.call` |
| Theme and view | Theme and viewport events, header and background colors (6.1), bottom bar color (7.10) | `useTheme`, `useViewport`, `useTelegramCssVariables` |
| Screen behavior | Closing confirmation (6.2), vertical swipes (7.7), activity, fullscreen, orientation, and safe areas (8.0) | `useViewport`, `useSafeArea`, `client.call` |
| Buttons | Main, Back (6.1), Settings controls (7.0), Secondary (7.10), custom emoji icon (9.5) | Button hooks and `client.feature` |
| Native dialogs | Invoice (6.1), alerts, confirms and popups (6.2), QR and clipboard (6.4), hide keyboard (9.1) | `client.actions`, `client.call`, `useTelegramEvent` |
| Navigation and permissions | External and Telegram links, `sendData`, inline query (6.7), contact and write access (6.9), chat picker (9.6) | `client.call`, `client.actions` |
| Sharing and shortcuts | Stories (7.8), prepared messages, emoji status, file downloads, Home Screen (8.0) | `client.call`, `client.actions` |
| Storage | Cloud (6.9), device and secure storage (9.0) | `client.storage`, native `client.feature` |
| Device | Haptics (6.1), biometrics (7.2), motion sensors and location (8.0) | `client.device`, `client.feature`, reactive device hooks |
| Telegram Serverless | `Serverless.call` in an eligible Telegram-hosted project | `client.actions.callEndpoint`, `client.feature('Serverless')` |

Setup, gesture, and permission constraints are contextual. A version check
cannot determine whether a given device supports a sensor or whether a user
will grant access. For operations that open native UI, call them from an
appropriate user action and handle the result. QR scanning may report several
results, so use `showScanQrPopup` with its callback or the typed
`qrTextReceived` event. A `true` return from the native callback closes it.

## Launch and bot integration

| Launch method | Typical flow |
| --- | --- |
| Reply keyboard | Use `client.call('sendData', payload)` from the Mini App. Telegram closes the app and sends a service message to the bot. |
| Inline button or bot menu | Send the original `initData` to the backend. If the verified data includes `query_id`, the bot can call `answerWebAppQuery`. |
| Main app or direct link | Use verified launch data for a backend session, and `start_param` to choose content when present. |
| Inline mode | Use `switchInlineQuery` to return to inline mode. This launch mode can have empty launch data. |
| Attachment menu | Use supported features such as clipboard with a user gesture. Availability of this entry point is controlled by Telegram. |
| Chat join request | Use verified `chat_join_request_query_id` with the bot's `answerChatJoinRequestQuery`. |

For a reply keyboard flow, the bot can launch a Mini App and handle the
result with `@tgify/bot`:

```ts
import { Markup, Tgify } from '@tgify/bot'
import { message } from '@tgify/bot/filters'

const bot = new Tgify(botToken)
bot.command('app', (ctx) =>
  ctx.reply('Open the Mini App', Markup.keyboard([Markup.button.webApp('Open', appUrl)])))
bot.on(message('web_app_data'), (ctx) => {
  const data = ctx.webAppData?.data.text()
  // Interpret this value as input from the user.
  return ctx.reply(data === 'confirmed' ? 'Confirmed' : 'Unexpected response')
})
```

For invoices, `await client.actions.openInvoice(url)` returns the UI status.
Finalize a payment on the backend when Telegram reports a successful payment to
the bot. A `pending` status means the payment may complete after the dialog
closes. See [Telegram's events](https://core.telegram.org/bots/webapps#events-available-for-mini-apps).
