import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { test } from 'node:test'
import { validateInitData, validateInitDataSignature } from '@tgify/app/server'

const token = '123456:test-bot-token'
const nowSeconds = 1_733_584_787
const sign = (fields) => {
  const query = new URLSearchParams(fields)
  query.sort()
  const canonical = [...query].map(([key, value]) => [key, value].join('=')).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(token).digest()
  query.set('hash', createHmac('sha256', secret).update(canonical).digest('hex'))
  return query.toString()
}

test('validates HMAC over the original encoding and any new signed fields', () => {
  const raw = sign({
    auth_date: nowSeconds,
    signature: 'extra-signed-value',
    user: JSON.stringify({ id: 2 ** 48, first_name: 'Hello + world' }),
    start_param: 'hello+world',
    custom_field: 'value=1',
  })
  const options = { botToken: token, nowSeconds }
  const result = validateInitData(raw, options)
  assert.equal(result.method, 'hmac')
  assert.equal(result.data.user.id, 2 ** 48)
  assert.equal(result.data.user.first_name, 'Hello + world')
  assert.equal(result.data.start_param, 'hello+world')
  assert.equal(result.fields.custom_field, 'value=1')
  assert.equal(result.fields.hash, undefined)
  assert.throws(() => validateInitData(raw.replace('extra-signed-value', 'altered'), options), {
    code: 'INVALID_SIGNATURE',
  })
  assert.throws(() => validateInitData(raw, { ...options, botToken: 'wrong-token' }), { code: 'INVALID_SIGNATURE' })
})

test('rejects signed but expired, future, ambiguous, or malformed init data', () => {
  const options = { botToken: token, nowSeconds, maxAgeSeconds: 60, clockSkewSeconds: 5 }
  for (const [age, code] of [[61, 'EXPIRED'], [-6, 'FUTURE_AUTH_DATE']]) {
    assert.throws(() => validateInitData(sign({ auth_date: nowSeconds - age }), options), { code })
  }
  assert.throws(() => validateInitData(sign({ auth_date: nowSeconds, user: '[]' }), options), { code: 'INVALID_FORMAT' })
  const raw = sign({ auth_date: nowSeconds, custom_field: 'a' })
  for (const malformed of [
    raw + '&auth%5Fdate=123',
    raw.replace('custom_field=a', 'custom_field=a%0Aquery_id=unexpected'),
    raw.replace('custom_field=a', 'custom_field=%FF'),
  ]) {
    assert.throws(() => validateInitData(malformed, options), { code: 'INVALID_FORMAT' })
  }
})

// Public production signature from https://docs.telegram-mini-apps.com/platform/init-data
const signedByTelegram = [
  'user=%7B%22id%22%3A279058397%2C%22first_name%22%3A%22Vladislav%20%2B%20-%20%3F%20%5C%2F%22',
  '%2C%22last_name%22%3A%22Kibenko%22%2C%22username%22%3A%22vdkfrost%22%2C%22language_code%22%3A%22ru%22',
  '%2C%22is_premium%22%3Atrue%2C%22allows_write_to_pm%22%3Atrue',
  '%2C%22photo_url%22%3A%22https%3A%5C%2F%5C%2Ft.me%5C%2Fi%5C%2Fuserpic%5C%2F320%5C%2F4FPEE4tmP3ATHa57u6MqTDih13LTOiMoKoLDRG4PnSA.svg%22%7D',
  '&chat_instance=8134722200314281151&chat_type=private&auth_date=1733584787',
  '&hash=2174df5b000556d044f3f020384e879c8efcab55ddea2ced4eb752e93e7080d6',
  '&signature=zL-ucjNyREiHDE8aihFwpfR9aggP2xiAo3NSpfe-p7IbCisNlDKlo7Kb6G4D0Ao2mBrSgEk4maLSdv6MLIlADQ',
].join('')

test('verifies a real Ed25519 signature and binds it to the bot and Telegram environment', () => {
  const options = { botId: 7342037359, nowSeconds }
  const verified = validateInitDataSignature(signedByTelegram, options)
  assert.equal(verified.method, 'ed25519')
  assert.equal(verified.data.chat_type, 'private')
  assert.equal(verified.data.user.id, 279058397)
  assert.equal(verified.fields.hash, undefined)
  assert.equal(validateInitDataSignature(signedByTelegram + '%3D%3D', options).data.auth_date, nowSeconds)
  assert.throws(() => validateInitDataSignature(signedByTelegram, { ...options, botId: 1 }), {
    code: 'INVALID_SIGNATURE',
  })
  assert.throws(() => validateInitDataSignature(signedByTelegram, { ...options, environment: 'test' }), {
    code: 'INVALID_SIGNATURE',
  })
  assert.throws(() => validateInitDataSignature(signedByTelegram.replace('private', 'group'), options), {
    code: 'INVALID_SIGNATURE',
  })
})
