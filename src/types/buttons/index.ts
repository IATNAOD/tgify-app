export type ButtonClickHandler = () => void
export type BottomButtonPosition = 'left' | 'right' | 'top' | 'bottom'

export interface BottomButtonParams {
  text?: string
  color?: string
  text_color?: string
  /** Custom emoji to display before the label (9.5+). */
  icon_custom_emoji_id?: string
  is_active?: boolean
  is_visible?: boolean
  /** Enable the Telegram button shine effect (7.10+). */
  has_shine_effect?: boolean
}

export interface SecondaryButtonParams extends BottomButtonParams {
  position?: BottomButtonPosition
}

export interface BackButton {
  readonly isVisible: boolean
  onClick: (callback: ButtonClickHandler) => BackButton
  offClick: (callback: ButtonClickHandler) => BackButton
  show: () => BackButton
  hide: () => BackButton
}

export type SettingsButton = BackButton

export interface BottomButton<K extends 'main' | 'secondary' = 'main' | 'secondary'> {
  readonly type: K
  readonly text: string
  readonly color: string
  readonly textColor: string
  readonly iconCustomEmojiId?: string
  readonly isVisible: boolean
  readonly isActive: boolean
  readonly isProgressVisible: boolean
  readonly hasShineEffect?: boolean
  readonly position?: K extends 'secondary' ? BottomButtonPosition : never
  setText: (text: string) => BottomButton<K>
  setParams: (params: K extends 'secondary' ? SecondaryButtonParams : BottomButtonParams) => BottomButton<K>
  onClick: (callback: ButtonClickHandler) => BottomButton<K>
  offClick: (callback: ButtonClickHandler) => BottomButton<K>
  show: () => BottomButton<K>
  hide: () => BottomButton<K>
  enable: () => BottomButton<K>
  disable: () => BottomButton<K>
  showProgress: (leaveActive?: boolean) => BottomButton<K>
  hideProgress: () => BottomButton<K>
}
