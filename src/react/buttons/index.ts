import { useEffect } from 'react'
import type { WebAppFeatures } from '../../types/index.js'
import { useTelegramEvent } from '../events/index.js'
import { useTelegramFeature } from '../state/index.js'

export interface TelegramButtonOptions {
  /** The most recently mounted or updated visibility override wins. */
  visible?: boolean
  onClick?: () => void
}

const buttonEvents = {
  MainButton: 'mainButtonClicked',
  SecondaryButton: 'secondaryButtonClicked',
  BackButton: 'backButtonClicked',
  SettingsButton: 'settingsButtonClicked',
} as const

type ButtonName = keyof typeof buttonEvents
type Button = WebAppFeatures[ButtonName]
type Visibility = { initial: boolean; requests: Map<symbol, boolean> }
const visibilityByButton = new WeakMap<Button, Visibility>()

const setVisibility = (button: Button, visible: boolean) => {
  if (button.isVisible === visible) return
  if (visible) button.show()
  else button.hide()
}

const setVisibilityOverride = (button: Button, visible: boolean) => {
  const current = visibilityByButton.get(button) ?? { initial: button.isVisible, requests: new Map() }
  const key = Symbol()
  setVisibility(button, visible)
  current.requests.set(key, visible)
  visibilityByButton.set(button, current)

  // Restore the latest remaining override, or the state before the first owner mounted.
  return () => {
    current.requests.delete(key)
    let restored = current.initial
    for (const requested of current.requests.values()) restored = requested
    if (!current.requests.size) visibilityByButton.delete(button)
    setVisibility(button, restored)
  }
}

const useButton = <K extends ButtonName>(name: K, options?: TelegramButtonOptions): WebAppFeatures[K] | undefined => {
  const button = useTelegramFeature(name)
  const visible = options?.visible
  useTelegramEvent(buttonEvents[name], options?.onClick)
  useEffect(() => {
    if (button && visible !== undefined) return setVisibilityOverride(button, visible)
  }, [button, visible])
  return button
}

export const useMainButton = (options?: TelegramButtonOptions) => useButton('MainButton', options)
export const useSecondaryButton = (options?: TelegramButtonOptions) => useButton('SecondaryButton', options)
export const useBackButton = (options?: TelegramButtonOptions) => useButton('BackButton', options)
export const useSettingsButton = (options?: TelegramButtonOptions) => useButton('SettingsButton', options)
