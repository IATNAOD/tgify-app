import type {
  BackButton, BottomButton, BottomButtonPosition, SecondaryButtonParams, WebAppEvent,
} from '../../types/index.js'

type Mutable<T> = { -readonly [K in keyof T]: T[K] }

type Register = (event: WebAppEvent, handler: () => void) => void

export const createMockButton = (
  event: 'backButtonClicked' | 'settingsButtonClicked',
  on: Register,
  off: Register
): Mutable<BackButton> => {
  const button = {
    isVisible: false,
    onClick: (handler: () => void) => { on(event, handler); return button },
    offClick: (handler: () => void) => { off(event, handler); return button },
    show: () => { button.isVisible = true; return button },
    hide: () => { button.isVisible = false; return button },
  }
  return button
}

export const createMockBottomButton = <K extends 'main' | 'secondary'>(
  type: K,
  on: Register,
  off: Register
): Mutable<BottomButton<K>> => {
  const event = type === 'main' ? 'mainButtonClicked' : 'secondaryButtonClicked'
  let activeBeforeProgress = true
  const button: Mutable<BottomButton<K>> = {
    type,
    text: type === 'main' ? 'Continue' : 'Cancel',
    color: '#2481cc',
    textColor: '#ffffff',
    isActive: true,
    isVisible: false,
    isProgressVisible: false,
    hasShineEffect: false,
    iconCustomEmojiId: '',
    onClick: (handler) => { on(event, handler); return button },
    offClick: (handler) => { off(event, handler); return button },
    show: () => { button.isVisible = true; return button },
    hide: () => { button.isVisible = false; return button },
    enable: () => { button.isActive = true; return button },
    disable: () => { button.isActive = false; return button },
    setText: (text) => { button.text = text; return button },
    setParams: (params: SecondaryButtonParams) => {
      if (params.text !== undefined) button.text = params.text
      if (params.color !== undefined) button.color = params.color
      if (params.text_color !== undefined) button.textColor = params.text_color
      if (params.icon_custom_emoji_id !== undefined) button.iconCustomEmojiId = params.icon_custom_emoji_id
      if (params.is_active !== undefined) button.isActive = params.is_active
      if (params.is_visible !== undefined) button.isVisible = params.is_visible
      if (params.has_shine_effect !== undefined) button.hasShineEffect = params.has_shine_effect
      if (type === 'secondary' && params.position !== undefined) {
        (button as { position?: BottomButtonPosition }).position = params.position
      }
      return button
    },
    showProgress: (leaveActive) => {
      if (!button.isProgressVisible) activeBeforeProgress = button.isActive
      button.isProgressVisible = true
      if (!leaveActive) button.isActive = false
      return button
    },
    hideProgress: () => {
      if (button.isProgressVisible) button.isActive = activeBeforeProgress
      button.isProgressVisible = false
      return button
    },
  }
  if (type === 'secondary') (button as { position?: BottomButtonPosition }).position = 'left'
  return button
}
