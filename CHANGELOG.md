# Changelog

## 1.0.0

First public release of the Telegram Mini Apps SDK.

- A typed client for Telegram WebApp methods, events, native features, and version checks.
- A React provider and hooks for React 18 and 19, including native buttons, theme, viewport, safe area, and device state.
- Server-side `initData` verification with a bot token or Telegram's Ed25519 public key. Both methods check the age of the data.
- A mock adapter for local previews and automated tests.
- ESM and CommonJS entry points with TypeScript declarations. The core, server, and testing entry points work without React.

Clipboard access is decided by Telegram. `readTextFromClipboard()` returns `null` if the client withholds the text. Applications can still expose a paste field for user-entered text.
