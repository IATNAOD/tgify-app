import { Buffer } from 'node:buffer'
import { createHmac, createPublicKey, timingSafeEqual, verify } from 'node:crypto'
import { dataCheckString, InitDataError, parseFields, verifiedFields } from './fields/index.js'
import type { InitDataValidationOptions, VerifiedInitData } from './fields/index.js'

export { InitDataError } from './fields/index.js'
export type {
  InitDataErrorCode, InitDataValidationOptions, InitDataVerification, ValidatedInitData, VerifiedInitData,
} from './fields/index.js'

export interface TokenValidationOptions extends InitDataValidationOptions {
  botToken: string
}

export interface SignatureValidationOptions extends InitDataValidationOptions {
  botId: number | string
  environment?: 'production' | 'test'
}

const publicKeyHex = {
  production: 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d',
  test: '40055058a4ee38156a06562e52eece92a771bcd8346a8c4615cb7376eddf72ec',
} as const

const invalidSignature = () => new InitDataError('INVALID_SIGNATURE', 'Telegram initData signature is invalid')

/** Verify initData for the bot that owns the token. Call this on your backend. */
export const validateInitData = (raw: string, options: TokenValidationOptions): VerifiedInitData<'hmac'> => {
  if (typeof options.botToken !== 'string' || !options.botToken.length) {
    throw new InitDataError('INVALID_CONFIGURATION', 'A bot token is required')
  }
  const fields = parseFields(raw)
  const hash = fields.get('hash')
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) throw invalidSignature()

  // HMAC signs every field except hash, including signature when Telegram sends it.
  const secret = createHmac('sha256', 'WebAppData').update(options.botToken).digest()
  const expected = createHmac('sha256', secret).update(dataCheckString(fields, ['hash'])).digest()
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) throw invalidSignature()
  return verifiedFields('hmac', fields, options)
}

/** Verify initData on a third-party backend that only knows the bot ID. */
export const validateInitDataSignature = (
  raw: string, options: SignatureValidationOptions
): VerifiedInitData<'ed25519'> => {
  const id = String(options.botId)
  const environment = options.environment ?? 'production'
  if (!/^[1-9][0-9]*$/.test(id) ||
      (typeof options.botId === 'number' && !Number.isSafeInteger(options.botId)) ||
      (environment !== 'production' && environment !== 'test')) {
    throw new InitDataError('INVALID_CONFIGURATION', 'A valid bot ID and Telegram environment are required')
  }
  const fields = parseFields(raw)
  const signature = fields.get('signature')
  if (!signature || !/^[\w-]{86}(?:==)?$/.test(signature)) throw invalidSignature()
  const decoded = Buffer.from(signature, 'base64url')
  if (decoded.toString('base64url') !== signature.slice(0, 86)) throw invalidSignature()

  // Telegram publishes raw Ed25519 keys. Node expects their SPKI representation.
  const key = createPublicKey({
    key: Buffer.from('302a300506032b6570032100' + publicKeyHex[environment], 'hex'),
    format: 'der',
    type: 'spki',
  })
  const message = `${id}:WebAppData\n${dataCheckString(fields, ['hash', 'signature'])}`
  if (!verify(null, Buffer.from(message, 'utf8'), key, decoded)) throw invalidSignature()
  return verifiedFields('ed25519', fields, options)
}
