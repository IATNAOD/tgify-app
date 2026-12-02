import type { ColorScheme, SafeAreaInset, TelegramWebApp, ThemeParams, UnsafeInitData, WebAppEvent } from '../../types/index.js'
import { fieldVersions, supportsVersion } from '../capabilities/index.js'

export interface TelegramSnapshot {
  readonly initData: string
  readonly initDataUnsafe: UnsafeInitData
  readonly platform: string
  readonly version: string
  readonly theme: ThemeSnapshot
  readonly viewport: ViewportSnapshot
  readonly safeArea: SafeAreaSnapshot
}

export interface ThemeSnapshot {
  readonly colorScheme: ColorScheme
  readonly themeParams: ThemeParams
  readonly headerColor: string | undefined
  readonly backgroundColor: string | undefined
  readonly bottomBarColor: string | undefined
}

export interface ViewportSnapshot {
  readonly height: number
  readonly stableHeight: number
  readonly isStateStable: boolean | undefined
  readonly isExpanded: boolean
  readonly isActive: boolean | undefined
  readonly isFullscreen: boolean | undefined
  readonly isOrientationLocked: boolean | undefined
  readonly isVerticalSwipesEnabled: boolean | undefined
  readonly isClosingConfirmationEnabled: boolean | undefined
}

export interface SafeAreaSnapshot {
  readonly safeAreaInset: SafeAreaInset | undefined
  readonly contentSafeAreaInset: SafeAreaInset | undefined
}

export const snapshotEvents = [
  'themeChanged',
  'viewportChanged',
  'safeAreaChanged',
  'contentSafeAreaChanged',
  'activated',
  'deactivated',
  'fullscreenChanged',
] as const satisfies readonly WebAppEvent[]

export const reuseSnapshot = <T extends object>(previous: T | undefined, next: T): T => {
  const keys = Object.keys(next) as (keyof T)[]
  if (previous && Object.keys(previous).length === keys.length &&
      keys.every((key) => Object.prototype.hasOwnProperty.call(previous, key) && Object.is(previous[key], next[key]))) {
    return previous
  }
  return Object.freeze(next)
}

const readInsets = (previous: SafeAreaInset | undefined, current: SafeAreaInset | undefined) =>
  current && reuseSnapshot(previous, { top: current.top, bottom: current.bottom, left: current.left, right: current.right })

const copyInitData = (previous: UnsafeInitData | undefined, data: UnsafeInitData): UnsafeInitData => reuseSnapshot(previous, {
  ...data,
  ...(data.user && { user: reuseSnapshot(previous?.user, { ...data.user }) }),
  ...(data.receiver && { receiver: reuseSnapshot(previous?.receiver, { ...data.receiver }) }),
  ...(data.chat && { chat: reuseSnapshot(previous?.chat, { ...data.chat }) }),
})

export const readSnapshot = (
  app: TelegramWebApp,
  previous: TelegramSnapshot | undefined,
  isStateStable: boolean | undefined
): TelegramSnapshot => {
  const field = <K extends keyof typeof fieldVersions>(name: K): TelegramWebApp[K] | undefined =>
    supportsVersion(app, fieldVersions[name]) ? app[name] : undefined

  // The official SDK can mutate theme and inset objects in place.
  const theme = reuseSnapshot(previous?.theme, {
    colorScheme: app.colorScheme,
    themeParams: reuseSnapshot(previous?.theme.themeParams, { ...app.themeParams }),
    headerColor: field('headerColor'),
    backgroundColor: field('backgroundColor'),
    bottomBarColor: field('bottomBarColor'),
  })
  const viewport = reuseSnapshot(previous?.viewport, {
    height: app.viewportHeight,
    stableHeight: app.viewportStableHeight,
    isStateStable,
    isExpanded: app.isExpanded,
    isActive: field('isActive'),
    isFullscreen: field('isFullscreen'),
    isOrientationLocked: field('isOrientationLocked'),
    isVerticalSwipesEnabled: field('isVerticalSwipesEnabled'),
    isClosingConfirmationEnabled: field('isClosingConfirmationEnabled'),
  })
  const safeArea = reuseSnapshot(previous?.safeArea, {
    safeAreaInset: readInsets(previous?.safeArea.safeAreaInset, field('safeAreaInset')),
    contentSafeAreaInset: readInsets(previous?.safeArea.contentSafeAreaInset, field('contentSafeAreaInset')),
  })
  return reuseSnapshot(previous, {
    initData: app.initData,
    initDataUnsafe: copyInitData(previous?.initDataUnsafe, app.initDataUnsafe),
    platform: app.platform,
    version: app.version,
    theme,
    viewport,
    safeArea,
  })
}
