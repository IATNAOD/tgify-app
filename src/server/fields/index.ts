import type { WebAppChat, WebAppInitData, WebAppUser } from '../../types/index.js'

export type InitDataErrorCode =
  | 'INVALID_FORMAT'
  | 'INVALID_CONFIGURATION'
  | 'INVALID_SIGNATURE'
  | 'EXPIRED'
  | 'FUTURE_AUTH_DATE'

export class InitDataError extends Error {
  readonly code: InitDataErrorCode

  constructor(code: InitDataErrorCode, message: string) {
    super(message)
    this.name = 'InitDataError'
    this.code = code
  }
}

export interface InitDataValidationOptions {
  /** Maximum age in seconds, measured from auth_date. Defaults to 3600. */
  maxAgeSeconds?: number
  /** Maximum permitted forward clock difference in seconds. Defaults to 30. */
  clockSkewSeconds?: number
  /** Current Unix time in seconds. Defaults to the server clock. */
  nowSeconds?: number
}

export type InitDataVerification = 'hmac' | 'ed25519'
export type ValidatedInitData = Omit<WebAppInitData, 'hash' | 'signature'>

export interface VerifiedInitData<Method extends InitDataVerification = InitDataVerification> {
  readonly method: Method
  readonly data: ValidatedInitData
  /** Original decoded values, including signed fields unknown to this SDK. */
  readonly fields: Readonly<Record<string, string>>
}

const invalidFormat = (field: string) => new InitDataError('INVALID_FORMAT', `Invalid initData ${field}`)

const decode = (value: string) => {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '))
  } catch {
    throw invalidFormat('encoding')
  }
}

export const parseFields = (raw: string): Map<string, string> => {
  if (typeof raw !== 'string' || !raw || raw.length > 65_536) throw invalidFormat('length')
  const fields = new Map<string, string>()
  for (const part of raw.split('&')) {
    const equals = part.indexOf('=')
    if (equals < 1) throw invalidFormat('field')
    const key = decode(part.slice(0, equals))
    const value = decode(part.slice(equals + 1))

    // Newlines would make the canonical key=value representation ambiguous.
    if (!/^[a-zA-Z0-9_]+$/.test(key) || /[\r\n]/.test(value) || fields.has(key)) {
      throw invalidFormat('field')
    }
    fields.set(key, value)
  }
  return fields
}

export const dataCheckString = (fields: ReadonlyMap<string, string>, exclude: readonly string[]): string =>
  [...fields.keys()].filter((key) => !exclude.includes(key)).sort()
    .map((key) => `${key}=${fields.get(key)}`).join('\n')

const parseInteger = (value: string | undefined, field: string): number => {
  if (value === undefined || !/^\d+$/.test(value)) throw invalidFormat(field)
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed)) throw invalidFormat(field)
  return parsed
}

const validateDate = (fields: ReadonlyMap<string, string>, options: InitDataValidationOptions): number => {
  const { maxAgeSeconds = 3600, clockSkewSeconds = 30, nowSeconds = Math.floor(Date.now() / 1000) } = options
  if ([maxAgeSeconds, clockSkewSeconds, nowSeconds].some((value) => !Number.isFinite(value) || value < 0)) {
    throw new InitDataError('INVALID_CONFIGURATION', 'Expected nonnegative validation times in seconds')
  }
  const authDate = parseInteger(fields.get('auth_date'), 'auth_date')
  if (authDate === 0) throw invalidFormat('auth_date')
  if (authDate - nowSeconds > clockSkewSeconds) {
    throw new InitDataError('FUTURE_AUTH_DATE', 'initData auth_date is in the future')
  }
  if (nowSeconds - authDate > maxAgeSeconds) throw new InitDataError('EXPIRED', 'initData has expired')
  return authDate
}

const parseObject = (value: string, field: string): Record<string, unknown> => {
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    throw invalidFormat(field)
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw invalidFormat(field)
  return parsed as Record<string, unknown>
}

const optionalStrings = (object: Record<string, unknown>, keys: readonly string[]): boolean =>
  keys.every((key) => object[key] === undefined || typeof object[key] === 'string')

const parseUser = (value: string | undefined, field: 'user' | 'receiver'): WebAppUser | undefined => {
  if (value === undefined) return undefined
  const user = parseObject(value, field)
  if (!Number.isSafeInteger(user.id) || typeof user.first_name !== 'string' ||
      !optionalStrings(user, ['last_name', 'username', 'language_code', 'photo_url']) ||
      (user.is_bot !== undefined && typeof user.is_bot !== 'boolean') ||
      ['is_premium', 'added_to_attachment_menu', 'allows_write_to_pm'].some((key) =>
        user[key] !== undefined && user[key] !== true)) {
    throw invalidFormat(field)
  }
  return Object.freeze(user) as unknown as WebAppUser
}

const parseChat = (value: string | undefined): WebAppChat | undefined => {
  if (value === undefined) return undefined
  const chat = parseObject(value, 'chat')
  if (!Number.isSafeInteger(chat.id) || typeof chat.title !== 'string' ||
      !optionalStrings(chat, ['username', 'photo_url']) ||
      (chat.type !== 'group' && chat.type !== 'supergroup' && chat.type !== 'channel')) {
    throw invalidFormat('chat')
  }
  return Object.freeze(chat) as unknown as WebAppChat
}

export const verifiedFields = <Method extends InitDataVerification>(
  method: Method,
  fields: ReadonlyMap<string, string>,
  options: InitDataValidationOptions
): VerifiedInitData<Method> => {
  const auth_date = validateDate(fields, options)
  const user = parseUser(fields.get('user'), 'user')
  const receiver = parseUser(fields.get('receiver'), 'receiver')
  const chat = parseChat(fields.get('chat'))
  const chat_type = fields.get('chat_type')
  if (chat_type !== undefined && chat_type !== 'sender' && chat_type !== 'private' &&
      chat_type !== 'group' && chat_type !== 'supergroup' && chat_type !== 'channel') {
    throw invalidFormat('chat_type')
  }

  const query_id = fields.get('query_id')
  const chat_join_request_query_id = fields.get('chat_join_request_query_id')
  const chat_instance = fields.get('chat_instance')
  const start_param = fields.get('start_param')
  const canSendAfter = fields.get('can_send_after')
  const data = Object.freeze({
    auth_date,
    ...(user !== undefined && { user }),
    ...(receiver !== undefined && { receiver }),
    ...(chat !== undefined && { chat }),
    ...(chat_type !== undefined && { chat_type }),
    ...(query_id !== undefined && { query_id }),
    ...(chat_join_request_query_id !== undefined && { chat_join_request_query_id }),
    ...(chat_instance !== undefined && { chat_instance }),
    ...(start_param !== undefined && { start_param }),
    ...(canSendAfter !== undefined && { can_send_after: parseInteger(canSendAfter, 'can_send_after') }),
  })

  // Keep only application fields. Ed25519 does not cover the hash field.
  const entries = [...fields].filter(([key]) => key !== 'hash' && key !== 'signature')
  const verified = Object.assign(Object.create(null) as Record<string, string>, Object.fromEntries(entries))
  return Object.freeze({ method, data, fields: Object.freeze(verified) })
}
