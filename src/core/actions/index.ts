import type {
  DownloadFileParams,
  EmojiStatusParams,
  HomeScreenStatus,
  InvoiceStatus,
  JsonObject,
  JsonValue,
  PopupParams,
  ServerlessError,
} from '../../types/index.js'
import { waitForCallback, waitForResult, type TelegramOperationOptions } from '../async/index.js'
import type { CallTelegram, RequireTelegramFeature } from '../client/index.js'

export const createActions = (call: CallTelegram, requireFeature: RequireTelegramFeature) => ({
  showPopup: (params: PopupParams, options?: TelegramOperationOptions) =>
    waitForCallback<string | null>('showPopup',
      (resolve) => call('showPopup', params, (id) => resolve(id ?? null)), options),
  showAlert: (message: string, options?: TelegramOperationOptions) =>
    waitForCallback<void>('showAlert', (resolve) => call('showAlert', message, resolve), options),
  showConfirm: (message: string, options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('showConfirm', (resolve) => call('showConfirm', message, resolve), options),
  openInvoice: (url: string, options?: TelegramOperationOptions) =>
    waitForCallback<InvoiceStatus>('openInvoice', (resolve) => call('openInvoice', url, resolve), options),
  requestWriteAccess: (options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('requestWriteAccess', (resolve) => call('requestWriteAccess', resolve), options),
  requestContact: (options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('requestContact', (resolve) => call('requestContact', resolve), options),
  requestChat: (requestId: string, options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('requestChat', (resolve) => call('requestChat', requestId, resolve), options),
  readTextFromClipboard: (options?: TelegramOperationOptions) =>
    waitForCallback<string | null>('readTextFromClipboard',
      (resolve) => call('readTextFromClipboard', resolve), options),
  checkHomeScreenStatus: (options?: TelegramOperationOptions) =>
    waitForCallback<HomeScreenStatus>('checkHomeScreenStatus',
      (resolve) => call('checkHomeScreenStatus', resolve), options),
  shareMessage: (id: string, options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('shareMessage', (resolve) => call('shareMessage', id, resolve), options),
  setEmojiStatus: (id: string, params: EmojiStatusParams = {}, options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('setEmojiStatus', (resolve) => call('setEmojiStatus', id, params, resolve), options),
  requestEmojiStatusAccess: (options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('requestEmojiStatusAccess',
      (resolve) => call('requestEmojiStatusAccess', resolve), options),
  downloadFile: (params: DownloadFileParams, options?: TelegramOperationOptions) =>
    waitForCallback<boolean>('downloadFile', (resolve) => call('downloadFile', params, resolve), options),
  callEndpoint: (name: string, input?: JsonObject, options?: TelegramOperationOptions) =>
    waitForResult<JsonValue, ServerlessError>('Serverless.call', (callback) => {
      const serverless = requireFeature('Serverless')
      if (input === undefined) serverless.call(name, callback)
      else serverless.call(name, input, callback)
    }, options),
})
