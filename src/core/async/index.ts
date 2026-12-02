import { nativeError, TelegramAppError } from '../errors/index.js'

export interface TelegramOperationOptions {
  /** Stops waiting for the response. It does not dismiss the native UI. */
  signal?: AbortSignal
  /** Maximum time to wait in milliseconds. Leave unset for user-driven dialogs. */
  timeoutMs?: number
}

export const waitForCallback = <T>(
  operation: string,
  invoke: (resolve: (value: T) => void, reject: (reason: unknown) => void) => void,
  options: TelegramOperationOptions = {}
): Promise<T> => new Promise((resolve, reject) => {
  const { signal, timeoutMs } = options
  let timer: ReturnType<typeof setTimeout> | undefined
  let finished = false
  const finish = () => {
    if (finished) return false
    finished = true
    if (timer !== undefined) clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
    return true
  }
  const succeed = (value: T) => {
    if (finish()) resolve(value)
  }
  const fail = (reason: unknown) => {
    if (finish()) reject(reason)
  }
  const abort = () => fail(new TelegramAppError('ABORTED', operation, `${operation} was aborted`, signal?.reason))

  // Register cancellation before invoking Telegram, which may answer synchronously.
  if (signal?.aborted) return abort()
  if (timeoutMs !== undefined) {
    if (!Number.isFinite(timeoutMs) || timeoutMs < 0 || timeoutMs > 2_147_483_647) {
      return fail(new TelegramAppError('INVALID_ARGUMENT', operation, 'Invalid callback timeout'))
    }
    timer = setTimeout(() =>
      fail(new TelegramAppError('TIMED_OUT', operation, `${operation} did not respond in time`)), timeoutMs)
  }
  signal?.addEventListener('abort', abort, { once: true })
  try {
    invoke(succeed, fail)
  } catch (error) {
    fail(error instanceof TelegramAppError ? error : nativeError(operation, error))
  }
})

export const waitForResult = <T, E>(
  operation: string,
  invoke: (callback: (error: E | null, result?: T) => void) => void,
  options?: TelegramOperationOptions
): Promise<T> => waitForCallback(operation, (resolve, reject) => {
  invoke((error, result) => {
    if (error !== null && error !== undefined) return reject(nativeError(operation, error))
    if (result === undefined) {
      return reject(new TelegramAppError('INVALID_RESPONSE', operation, 'Telegram returned no result'))
    }
    resolve(result)
  })
}, options)
