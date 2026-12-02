export type TelegramErrorCode =
  | 'UNSUPPORTED'
  | 'INVALID_ARGUMENT'
  | 'NATIVE_ERROR'
  | 'INVALID_RESPONSE'
  | 'TIMED_OUT'
  | 'ABORTED'

export class TelegramAppError extends Error {
  readonly code: TelegramErrorCode
  readonly operation: string
  readonly cause?: unknown

  constructor(code: TelegramErrorCode, operation: string, message: string, cause?: unknown) {
    super(message)
    this.name = 'TelegramAppError'
    this.code = code
    this.operation = operation
    this.cause = cause
  }
}

export const unsupported = (name: string): TelegramAppError =>
  new TelegramAppError('UNSUPPORTED', name, `${name} is unavailable in this Telegram client`)

export const nativeError = (name: string, cause: unknown): TelegramAppError =>
  new TelegramAppError('NATIVE_ERROR', name, `Telegram could not perform ${name}`, cause)
