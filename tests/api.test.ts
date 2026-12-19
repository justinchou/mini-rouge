import assert from 'node:assert/strict'
import test from 'node:test'
import { randomBytes, randomUUID } from 'node:crypto'
import type { RowDataPacket } from 'mysql2/promise'
import { db } from '../server/store'
import type { Action, ApiResponse, Command } from '../shared/game'

// 在 api 容器内运行，测试结束清理本次注册的账号，关联会话和动作按外键级联删除。
const local = process.env.DB_HOST && /^mini_rouge_(dev|test\w*)$/.test(process.env.DB_NAME || '')
test('真实 MySQL 多端存档、去重与账号隔离', { skip: !local }, async (t) => {
  const suffix = randomBytes(7).toString('hex')
  const account = { username: 'test_' + suffix, password: randomBytes(12).toString('hex') }
  const other = { ...account, username: 'other_' + suffix }
  const created: string[] = []
  t.after(async () => {
    try {
      for (const username of created)
        await db.execute('DELETE FROM adventure_players WHERE username=?', [username])
    } finally {
      await db.end()
    }
  })
  await Promise.all(
    [0, 1].map(async () => {
      const [[clock]] = await db.query<RowDataPacket[]>(
        'SELECT @@session.time_zone AS zone, TIMESTAMPDIFF(MINUTE,UTC_TIMESTAMP(),NOW()) AS offset_minutes'
      )
      assert.equal(clock.zone, '+08:00')
      assert.equal(clock.offset_minutes, 480)
    })
  )
  const origin = 'http://127.0.0.1:3190'
  async function call(path: string, data?: unknown, cookie = '', status = 200) {
    const r = await fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      body: data ? JSON.stringify(data) : undefined,
      headers: { 'Content-type': 'application/json', cookie, origin }
    })
    const result = (await r.json()) as ApiResponse & { error?: string }
    assert.equal(r.status, status, path + ' ' + (result.error || ''))
    const setCookie = r.headers.get('set-cookie') ?? ''
    if (setCookie) assert.equal(setCookie.includes('; Secure'), process.env.NODE_ENV === 'production')
    return { cookie: setCookie.split(';')[0], ...result }
  }
  await call('state', undefined, '', 401)
  const a = await call('register', account)
  created.push(account.username)
  const b = await call('login', account)
  assert.notEqual(a.cookie, b.cookie)
  await call('login', { ...account, password: 'WrongPass' }, '', 401)
  await call('register', account, '', 409)
  const c = await call('register', other)
  created.push(other.username)
  assert.ok(a.state.flags.creating)
  assert.deepEqual(a.state, b.state)
  const poll = 'state?version=' + a.state.version
  await call(poll, undefined, '', 401)
  for (const player of [a, c]) {
    assert.deepEqual(await call(poll, undefined, player.cookie), {
      cookie: '',
      username: player.username,
      version: player.state.version
    })
  }
  const cmd = (action: Action, version: number): Command => ({
    action,
    requestId: randomUUID(),
    version,
    username: account.username
  })
  await call('action', cmd({ type: 'interact', id: 'vChest' }, a.state.version), a.cookie, 422)
  await call('action', cmd({ type: 'create', role: 'hero', name: ' ' }, a.state.version), a.cookie, 422)
  const create = cmd({ type: 'create', role: 'hero', name: '朝霞' }, a.state.version)
  const initial = (await call('action', create, a.cookie)).state
  assert.deepEqual((await call(poll, undefined, b.cookie)).state, initial)
  assert.equal(initial.map, 'village')
  assert.equal(initial.party[0].name, '朝霞')
  assert.deepEqual((await call('action', create, b.cookie)).state, initial)
  const open = cmd({ type: 'interact', id: 'vChest' }, initial.version)
  const [r1, r2] = await Promise.all([call('action', open, a.cookie), call('action', open, a.cookie)])
  assert.deepEqual(r1.state, r2.state)
  assert.equal(r1.state.gold, initial.gold + 8)
  assert.equal(r1.state.version, initial.version + 1)
  await call('action', open, c.cookie, 401)
  const restart = cmd({ type: 'restart', role: 'mage', name: '小满' }, initial.version)
  await call('action', { ...restart, username: undefined }, c.cookie, 401)
  await call('action', restart, c.cookie, 401)
  assert.deepEqual((await call('state', undefined, c.cookie)).state, c.state)
  const close = cmd({ type: 'next' }, r1.state.version)
  const closed = await call('action', close, b.cookie)
  await call('action', { ...close, requestId: randomUUID() }, a.cookie, 409)
  await call('action', { ...open, action: { type: 'restart' } }, b.cookie, 409)
  assert.deepEqual((await call('action', open, a.cookie)).state, closed.state)
  const rename = cmd({ type: 'rename', name: '小满' }, closed.state.version)
  const renamed = (await call('action', rename, a.cookie)).state
  assert.equal(renamed.party[0].name, '小满')
  assert.equal(renamed.version, closed.state.version + 1)
  assert.deepEqual((await call('action', rename, b.cookie)).state, renamed)
  await call('action', cmd({ type: 'rename', name: '春风' }, closed.state.version), b.cookie, 409)
  assert.deepEqual((await call('state', undefined, b.cookie)).state, renamed)
  let state = renamed
  async function act(action: Action) {
    state = (await call('action', cmd(action, state.version), a.cookie)).state
  }
  // 模拟第一端没收到回包。第二端读档并用相同请求号重试，不能再次结算或回放。
  async function replay(action: Action) {
    const request = cmd(action, state.version)
    const saved = await call('action', request, a.cookie)
    state = (await call('state', undefined, b.cookie)).state
    assert.equal(state.version, request.version + 1)
    assert.deepEqual(state, saved.state)
    const retried = await call('action', request, b.cookie)
    assert.deepEqual(retried.state, state)
    assert.deepEqual(retried.events, [])
  }
  async function visit(...ids: string[]) {
    for (const id of ids) {
      await act({ type: 'interact', id, position: { x: 0.5, z: -1 } })
      const answers = ['2', '0', '1'] // 提灯和猎网
      while (state.panel) {
        const p = state.panel
        if (p.kind === 'puzzle') await act({ type: 'choose', id: answers.shift()! })
        else await act(p.choices.length ? { type: 'choose', id: p.choices[0].id } : { type: 'next' })
      }
    }
  }
  async function visitRoom(room: string, inside?: () => Promise<void>) {
    await replay({ type: 'interact', id: room + 'Door' })
    assert.equal(state.room, room)
    await inside?.()
    await replay({ type: 'interact', id: room + 'Exit' })
    assert.equal(state.entry, room + 'Door')
    assert.equal(state.room, undefined)
  }
  await visit('elder', 'lamp', 'gate')
  assert.equal(state.battle?.round, 1)
  assert.equal(state.battle?.before.party[0].name, '小满')
  await call('action', cmd({ type: 'rename', name: '不应生效' }, state.version), a.cookie, 422)
  const turn: Action = { type: 'turn', moves: [{ actor: 'hero', target: 'gate0', skill: 'slash' }] }
  await act(turn)
  assert.equal(state.battle?.round, 2)
  assert.deepEqual((await call('state', undefined, b.cookie)).state, state)
  await act(turn)
  const finish = cmd(turn, state.version)
  const done = await call('action', finish, b.cookie)
  assert.equal(done.state.panel?.kind, 'victory')
  assert.ok(done.events.length > 0)
  assert.equal(done.state.party[0].level, 2)
  const old = cmd({ type: 'restart', role: 'mage', name: '新主角' }, state.version)
  await call('action', old, a.cookie, 409)
  const duplicate = await call('action', finish, a.cookie)
  assert.equal(duplicate.events.length, 0)
  assert.deepEqual(duplicate.state, done.state)

  state = done.state
  await act({ type: 'next' })
  for (const room of ['elder', 'chime', 'inn', 'post']) await visitRoom(room)
  await visitRoom('shop', async () => {
    await act({ type: 'interact', id: 'shop' })
    const money = state.gold
    await replay({ type: 'buy', id: 'sword' })
    assert.equal(state.gold, money - 25)
    assert.equal(state.items.sword, 1)
    await act({ type: 'close' })
  })
  await visit('forestExit', 'net', 'tracks')
  await act({ type: 'equip', id: 'sword' })

  for (const id of ['wolf', 'boar']) {
    await visit(id)
    if (id === 'wolf') await replay({ type: 'formation', order: ['ranger', 'hero'] })
    assert.deepEqual(state.battle?.formation, ['ranger', 'hero'])
    assert.equal(state.battle?.enemies[0].target, 'ranger')
    while (state.battle) {
      const target = state.battle.enemies.find((e) => e.hp > 0)!.id
      const attack: Action = {
        type: 'turn',
        moves: [
          { actor: 'ranger', skill: 'arrow', target },
          { actor: 'hero', skill: 'slash', target }
        ]
      }
      if (state.battle.round === 1) {
        await replay(attack)
        assert.equal(state.battle.round, 2)
        assert.deepEqual(state.lastFormation, ['ranger', 'hero'])
        const swap = cmd({ type: 'formation', order: ['hero', 'ranger'] }, state.version)
        await call('action', swap, b.cookie, 422)
        assert.deepEqual((await call('state', undefined, a.cookie)).state, state)
      } else await act(attack)
    }
    await act({ type: 'next' })
  }
  await visit('bridge', 'toMill')
  for (const room of ['machine', 'grain']) await visitRoom(room)
  await visit('flour', 'millBack', 'toVillage')
  await visitRoom('baker', async () => {
    assert.equal(state.items.flour, 1)
    const before = state
    await replay({ type: 'interact', id: 'baker' })
    assert.equal(state.room, 'baker')
    assert.equal(state.items.flour, undefined)
    assert.equal(state.gold, before.gold + 40)
    assert.equal(state.items.herb, before.items.herb + 3)
    await act({ type: 'next' })
  })

  await call('logout', {}, a.cookie, 401)
  const logout = { username: account.username }
  const stale = await call('logout', logout, c.cookie, 401)
  assert.equal(stale.cookie, '')
  assert.deepEqual((await call('state', undefined, c.cookie)).state, c.state)
  const closedSession = await call('logout', logout, a.cookie)
  assert.equal(closedSession.cookie, '')
  await call('state', undefined, a.cookie, 401)
  await call('state?version=' + state.version, undefined, a.cookie, 401)
  assert.deepEqual((await call('state', undefined, b.cookie)).state, state)
})
