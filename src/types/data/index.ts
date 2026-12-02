/** The user shape sent to a Mini App, as distinct from a Bot API user. */
export interface WebAppUser {
  readonly id: number
  readonly first_name: string
  readonly last_name?: string
  readonly username?: string
  readonly language_code?: string
  readonly is_bot?: boolean
  readonly is_premium?: true
  readonly added_to_attachment_menu?: true
  readonly allows_write_to_pm?: true
  readonly photo_url?: string
}

export interface WebAppChat {
  readonly id: number
  readonly type: 'group' | 'supergroup' | 'channel'
  readonly title: string
  readonly username?: string
  readonly photo_url?: string
}

/** Fields available depend on the entry point used to launch the Mini App. */
export interface WebAppInitData {
  readonly auth_date: number
  readonly hash: string
  readonly signature?: string
  readonly query_id?: string
  readonly chat_join_request_query_id?: string
  readonly user?: WebAppUser
  readonly receiver?: WebAppUser
  readonly chat?: WebAppChat
  readonly chat_type?: 'sender' | 'private' | 'group' | 'supergroup' | 'channel'
  readonly chat_instance?: string
  readonly start_param?: string
  readonly can_send_after?: number
}

/** Suitable for display. A backend must verify the original initData string. */
export type UnsafeInitData = Partial<WebAppInitData>

export type ColorScheme = 'light' | 'dark'
export type ThemeParams = Readonly<Partial<Record<
  | 'bg_color'
  | 'text_color'
  | 'hint_color'
  | 'link_color'
  | 'button_color'
  | 'button_text_color'
  | 'secondary_bg_color'
  | 'header_bg_color'
  | 'bottom_bar_bg_color'
  | 'accent_text_color'
  | 'section_bg_color'
  | 'section_header_text_color'
  | 'section_separator_color'
  | 'subtitle_text_color'
  | 'destructive_text_color',
  string
>>>

export type HeaderColor = string
export type BackgroundColor = string
export type BottomBarColor = string

export interface SafeAreaInset {
  readonly top: number
  readonly bottom: number
  readonly left: number
  readonly right: number
}

export type ContentSafeAreaInset = SafeAreaInset
