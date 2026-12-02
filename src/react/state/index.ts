import { useCallback, useMemo, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import { getTelegramCssVariables } from '../../core/index.js'
import type { TelegramCssVariables, TelegramFeature, TelegramSnapshot } from '../../core/index.js'
import { useTelegram } from '../provider/index.js'

export const emptySubscription = () => () => undefined
export const emptySnapshot = () => undefined

const readSnapshot = (snapshot: TelegramSnapshot) => snapshot
const readInitData = (snapshot: TelegramSnapshot) => snapshot.initData
const readUnsafeInitData = (snapshot: TelegramSnapshot) => snapshot.initDataUnsafe
const readTheme = (snapshot: TelegramSnapshot) => snapshot.theme
const readViewport = (snapshot: TelegramSnapshot) => snapshot.viewport
const readSafeArea = (snapshot: TelegramSnapshot) => snapshot.safeArea

const useSnapshot = <T>(select: (snapshot: TelegramSnapshot) => T): T | undefined => {
  const { client } = useTelegram()
  const get = useCallback(() => client && select(client.getSnapshot()), [client, select])
  return useSyncExternalStore(client?.subscribe ?? emptySubscription, get, emptySnapshot)
}

export const useTelegramSnapshot = () => useSnapshot(readSnapshot)
export const useInitData = () => useSnapshot(readInitData)
export const useUnsafeInitData = () => useSnapshot(readUnsafeInitData)
export const useTheme = () => useSnapshot(readTheme)
export const useViewport = () => useSnapshot(readViewport)
export const useSafeArea = () => useSnapshot(readSafeArea)
export const useTelegramFeature = <K extends TelegramFeature>(name: K) => useTelegram().client?.feature(name)

/** A style object for a consumer-owned element; this hook never changes the document. */
export const useTelegramCssVariables = (): (CSSProperties & TelegramCssVariables) | undefined => {
  const snapshot = useTelegramSnapshot()
  return useMemo(() => snapshot && getTelegramCssVariables(snapshot), [snapshot])
}
