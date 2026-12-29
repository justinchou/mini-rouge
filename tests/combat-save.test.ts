import { randomUUID } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { initialState } from '../server/engine'
import { actor } from '../server/party'
import { begin } from '../server/battle'
import { db } from '../server/store'
import type { ApiResponse, Move, Role } from '../shared/game'

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'

test('护车 HTTP 双端换机 · 丢弃响应后重发、过期回合与并发到岸只结算一次', { skip: !isolated }, async (t) => {
  const origin = 'http://127.0.0.1:3190'
  const account = { username: 'cart_' + randomUUID().slice(0, 10), password: randomUUID() }
  const call = (path: string, cookie: string, data?: unknown) =>
    fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined
    })
  async function login(path: string) {
    const r = await call(path, '', account)
    assert.equal(r.status, 200)
    await r.json()
    return r.headers.get('set-cookie')!.split(';')[0]
  }
  const first = await login('register')
  t.after(async () => {
    try {
      await db.execute('DELETE FROM adventure_players WHERE username=?', [account.username])
    } finally {
      await db.end()
    }
  })
  const second = await login('login')
  assert.notEqual(first, second)
  const s = initialState()
  s.map = 'ridge'
  s.flags = { ridgeBridge: true, ridgeArrow: true, ridgeAnchor: true }
  const roles: Role[] = ['hero', 'ranger', 'mage', 'healer']
  s.party = roles.map((id) => actor(id, 9))
  begin(s, 'ridgeEscort')
  await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
    JSON.stringify(s),
    s.version,
    account.username
  ])

  function command(round: number, ...skills: string[]) {
    const moves: Move[] = []
    for (const [i, actor] of roles.entries()) {
      if (skills[i] === '') continue
      const skill = skills[i] || 'guard'
      moves.push({ actor, skill, target: skill === 'guard' ? actor : skill })
    }
    return {
      username: account.username,
      version: s.version + round - 1,
      requestId: randomUUID(),
      action: { type: 'turn', moves }
    }
  }
  async function play(cookie: string, cmd?: ReturnType<typeof command>) {
    const response = await call(cmd ? 'action' : 'state', cookie, cmd)
    assert.equal(response.status, 200)
    return (await response.json()) as ApiResponse
  }
  const observe = command(1, 'observe', 'pull', 'pull')
  const lost = await call('action', first, observe)
  assert.equal(lost.status, 200)
  await lost.body!.cancel()
  const resumed = await play(second)
  assert.equal(resumed.state.battle!.field!.progress, 1)
  assert.ok(resumed.state.battle!.field!.seen)
  assert.deepEqual(await play(second, observe), resumed)
  assert.equal((await call('action', first, command(1, 'steady', ''))).status, 409)

  const answer = await play(second, command(2, 'bell', 'clamp', 'pull', 'pull'))
  assert.equal(answer.events.filter((e) => e.skill === 'answer').length, 1)
  const flags = await play(first)
  assert.ok(flags.state.battle!.field!.ally)
  assert.equal(flags.state.battle!.field!.threat, '横风')
  assert.equal((await call('action', first, command(3, 'steady', 'clamp'))).status, 422)
  assert.deepEqual(await play(second), flags)
  const wind = await play(first, command(3, 'steady', ''))
  assert.equal(wind.state.battle!.field!.progress, 3)
  assert.equal(wind.events.find((e) => e.skill === 'steady')?.partner, 'ranger')
  assert.ok(wind.events.some((e) => e.skill === 'gust' && e.guarded))

  const finish = command(4, 'pull')
  const [a, b] = await Promise.all([play(first, finish), play(second, finish)])
  assert.deepEqual(a.state, b.state)
  assert.equal([a, b].filter((r) => r.events.length).length, 1)
  assert.equal(a.state.gold, s.gold + 30)
  assert.equal(a.state.items.herb, s.items.herb + 1)
  assert.ok(a.state.flags.ridgeEscort)
  assert.equal(a.state.panel?.kind, 'victory')
  assert.deepEqual(await play(second, observe), { ...a, events: [] })
})
