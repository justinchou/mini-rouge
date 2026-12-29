import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import test from 'node:test'
import type { RowDataPacket } from 'mysql2/promise'
import { activity, adminLifetime, loginAdmin, logoutAdmin, requireAdmin, summary } from '../server/metrics'
import { db } from '../server/store'

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
const origin = 'http://127.0.0.1:3190'
const secret = () => randomBytes(24).toString('hex')

test('运营默认锁定、短口令锁定、令牌退出及过期失效', (t) => {
  const initial = process.env.MINI_ROUGE_ADMIN_PASSWORD
  t.after(() => {
    if (initial === undefined) delete process.env.MINI_ROUGE_ADMIN_PASSWORD
    else process.env.MINI_ROUGE_ADMIN_PASSWORD = initial
  })
  for (const password of ['', secret().slice(0, 18)]) {
    process.env.MINI_ROUGE_ADMIN_PASSWORD = password
    assert.throws(() => loginAdmin(password), { status: 403 })
    assert.throws(() => requireAdmin(secret()), { status: 403 })
  }
  const password = secret()
  process.env.MINI_ROUGE_ADMIN_PASSWORD = password
  assert.throws(() => loginAdmin({ password }), { status: 401 })
  const token = loginAdmin(password)
  requireAdmin(token)
  logoutAdmin(token)
  assert.throws(() => requireAdmin(token), { status: 401 })
  const next = loginAdmin(password)
  const future = Date.now() + adminLifetime * 1000
  t.mock.method(Date, 'now', () => future)
  assert.throws(() => requireAdmin(next), { status: 401 })
})

async function call(path: string, status: number, cookie = '', data?: object, from = origin) {
  const r = await fetch(origin + '/api/' + path, {
    headers: { cookie, 'Content-Type': 'application/json', origin: from },
    method: data ? 'POST' : 'GET',
    body: data ? JSON.stringify(data) : undefined
  })
  assert.equal(r.status, status, path + ' ' + r.status)
  assert.equal(r.headers.get('cache-control'), 'no-store')
  const header = r.headers.get('set-cookie') || ''
  return { body: await r.json(), cookie: header.split(';')[0], header }
}

test('玩家存档和统计权限分离，多端心跳去重、跨日、跨周统计', { skip: !isolated }, async (t) => {
  const username = 'ops_' + secret().slice(0, 12)
  const other = 'ops_' + secret().slice(0, 12)
  const account = { username, password: secret() }
  const a = await call('register', 200, '', account)
  t.after(async () => {
    try {
      await db.execute('DELETE FROM adventure_players WHERE username IN (?,?)', [username, other])
    } finally {
      await db.end()
    }
  })
  const b = await call('login', 200, '', account)
  const operator = { password: process.env.MINI_ROUGE_ADMIN_PASSWORD }
  assert.ok(operator.password)
  await call('admin/summary', 401)
  await call('admin/summary', 401, a.cookie)
  await call('admin/login', 401, a.cookie, account)
  await call('admin/login', 403, '', operator, 'https://other.invalid')
  const admin = await call('admin/login', 200, '', operator)
  assert.ok(admin.header.includes('Path=/api/admin/; HttpOnly; SameSite=Strict'))
  await call('state', 401, admin.cookie)
  await call('activity', 401, admin.cookie, { username })
  await call('activity', 422, a.cookie, { username })
  const before = (await call('admin/summary', 200, admin.cookie)).body
  assert.ok(before.accounts >= 1)
  assert.equal(before.playMs, 0)
  assert.equal(before.todayActive, 0)
  assert.equal(before.weeklyActive, 0)
  assert.equal(before.days.length, 7)
  assert.ok(before.startedAtMs <= before.asOfMs)
  assert.ok(!JSON.stringify(before).includes(username))
  const create = {
    username,
    requestId: randomUUID(),
    version: 0,
    action: { type: 'create', role: 'hero', name: '晨风' }
  }
  const initial = (await call('action', 200, a.cookie, create)).body
  await call('activity', 401, a.cookie, { username: 'changed' })
  await call('activity', 422, a.cookie, { username, elapsedMs: 9000 })
  await call('activity', 422, a.cookie, { username, stream: 'bad', elapsedMs: -1 })
  const { stream } = (await call('activity', 200, a.cookie, { username })).body
  const pulse = { username, stream, elapsedMs: 10 }
  await call('activity', 409, b.cookie, pulse)
  await new Promise((resolve) => setTimeout(resolve, 20))
  await Promise.all([call('activity', 200, a.cookie, pulse), call('activity', 200, a.cookie, pulse)])
  await call('activity', 200, a.cookie, { ...pulse, end: true })
  await call('activity', 409, a.cookie, pulse)
  const after = (await call('admin/summary', 200, admin.cookie)).body
  assert.equal(after.startedAtMs, before.startedAtMs)
  assert.equal(after.playMs, 10)
  assert.equal(after.todayActive, 1)
  assert.equal(after.weeklyActive, 1)
  await call('admin/logout', 200, admin.cookie, {})
  await call('admin/summary', 401, admin.cookie)
  for (let i = 0; i < 4; i++) await call('admin/login', 401, '', { password: secret() })
  await call('admin/login', 429, '', operator)
  await call('login', 200, '', account)
  assert.deepEqual((await call('state', 200, a.cookie)).body, initial)

  // 通过控制本测试进程的时钟复验同一事务。独立 API 进程与数据库的实际时钟不变。
  const day = 86_400_000
  const next = Math.floor((Date.now() + 28_800_000) / day) * day - 28_800_000 + 2 * day
  let now = next - 8_000
  t.mock.method(Date, 'now', () => now)
  const first = a.cookie.split('=')[1]
  const second = b.cookie.split('=')[1]
  const open = async (token: string) => (await activity(token, { username })).stream!
  const one = await open(first)
  now += 2_000
  const two = await open(second)
  now += 3_000
  const three = await open(first)
  await activity(second, { username, stream: two, elapsedMs: 3_000 })
  now += 2_000
  await activity(first, { username, stream: three, elapsedMs: 2_000 })
  now += 5_000
  // 较早打开的流最后抵达，补齐其他设备之前未计入的两秒，并在 00:00 切分。
  await activity(first, { username, stream: one, elapsedMs: 12_000 })
  await activity(first, { username, stream: one, elapsedMs: 11_000 })
  await activity(second, { username, stream: two, elapsedMs: 5_000 })
  const dayTwo = await summary()
  assert.deepEqual(dayTwo.days.slice(-2), [
    { dayAtMs: next - day, active: 1, playMs: 8_000 },
    { dayAtMs: next, active: 1, playMs: 4_000 }
  ])
  assert.equal(dayTwo.todayActive, 1)
  assert.equal(dayTwo.weeklyActive, 1)
  assert.equal(dayTwo.playMs, 12_010)
  assert.equal(dayTwo.days[0].active, null)
  await assert.rejects(activity(first, { username, stream: one, elapsedMs: 100_000 }), { status: 409 })
  now += 21_000
  await assert.rejects(activity(first, { username, stream: one, elapsedMs: 15_000 }), { status: 409 })
  const capped = await open(first)
  now += 500
  await activity(first, { username, stream: capped, elapsedMs: 8_000 })
  now += 800
  await activity(first, { username, stream: capped, elapsedMs: 8_000 })
  const limited = await summary()
  assert.equal(limited.todayActive, 1)
  assert.equal(limited.playMs, 12_510)
  now = next + 6 * day
  assert.equal((await summary()).weeklyActive, 1)
  assert.equal((await summary()).todayActive, 0)
  const secondUser = await call('register', 200, '', { username: other, password: secret() })
  await call('action', 200, secondUser.cookie, { ...create, username: other })
  const secondToken = secondUser.cookie.split('=')[1]
  const secondStream = (await activity(secondToken, { username: other })).stream
  now += 1_000
  await activity(secondToken, { username: other, stream: secondStream, elapsedMs: 1_000, end: true })
  const overlap = await summary()
  assert.equal(overlap.weeklyActive, 2)
  assert.equal(overlap.todayActive, 1)
  assert.equal(overlap.playMs, 13_510)
  now += day
  assert.equal((await summary()).weeklyActive, 1)
  now += 6 * day
  assert.equal((await summary()).weeklyActive, 0)
  const [[clock]] = await db.query<RowDataPacket[]>(
    'SELECT @@global.time_zone AS globalTZ,@@session.time_zone AS sessionTZ,NOW() AS dbNow'
  )
  console.log('运营统计时区', clock, Intl.DateTimeFormat().resolvedOptions().timeZone)
  assert.equal(clock.sessionTZ, '+08:00')
  assert.equal(clock.globalTZ, '+08:00')
  assert.equal(Intl.DateTimeFormat().resolvedOptions().timeZone, 'Asia/Shanghai')
})
