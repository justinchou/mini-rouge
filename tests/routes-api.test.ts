import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { advance, initialAccount } from '../server/engine'
import { db } from '../server/store'
import type { Action, ApiResponse, Command, GameState } from '../shared/game'
import {
  Route,
  capital,
  chapterOne,
  churchSave,
  conclude,
  district,
  investigate,
  relay,
  ridge
} from './route-play'

const isolated = process.env.DB_HOST === 'db' && process.env.DB_NAME === 'mini_rouge_test'
const origin = 'http://127.0.0.1:3190'

async function call(path: string, cookie = '', data?: unknown, status = 200) {
  const response = await fetch(origin + '/api/' + path, {
    method: data ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', cookie, origin },
    body: data ? JSON.stringify(data) : undefined
  })
  const body = (await response.json()) as ApiResponse & { error?: string }
  assert.equal(
    response.status,
    status,
    JSON.stringify({ path, action: (data as Command)?.action, error: body.error })
  )
  return { cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '', ...body }
}

// 全程不写关卡存档。两次冒险只靠当前接口推进，另一个旧版账号只导入一次历史引擎原始存档。
test(
  '隔离 HTTP 与 MySQL · 真实两地首通、木哨重玩、补第三地、接力、断线和旧版接续',
  { skip: !isolated },
  async (t) => {
    const ids: string[] = []
    t.after(async () => {
      try {
        for (const id of ids) await db.execute('DELETE FROM adventure_players WHERE username=?', [id])
      } finally {
        await db.end()
      }
    })
    async function account() {
      const login = { username: 'route_' + randomUUID().slice(0, 12), password: randomUUID() }
      const user = await call('register', '', login)
      ids.push(login.username)
      assert.deepEqual(user.state, initialAccount())
      return { login, session: user.cookie }
    }
    const { login, session: a } = await account()
    const { cookie: b } = await call('login', '', login)
    assert.notEqual(a, b)
    const legacy = await account()
    const username = login.username
    const script = new Route()
    script.act({ type: 'create', role: 'ranger', name: '早春' })
    script.act({ type: 'interact', id: 'elder' })
    script.act({ type: 'restart', role: 'hero', name: '夏雨' })
    chapterOne(script)
    ridge(script, true, 3)
    district(script, 'harbor')
    district(script, 'grove')
    capital(script, 'relay')
    conclude(script, 'tide')
    script.act({
      type: 'replay',
      node: 'start',
      role: 'mage',
      name: '冬雪',
      story: 'tide',
      keepsake: 'whistle'
    })
    chapterOne(script, 'mage')
    assert.ok(script.state.flags.forestWhistle)
    ridge(script)
    district(script, 'grove', true)
    district(script, 'salt', true)
    capital(script, 'ferry')
    script.act({ type: 'explore' })
    district(script, 'salt')
    for (let i = 0; i < 2; i++) {
      assert.deepEqual(script.state.journey!.regions, ['harbor', 'grove', 'salt'])
      script.act({ type: 'resume' })
      assert.deepEqual(script.state.journey!.regions, ['grove', 'salt'])
      assert.equal(script.state.party[0].name, '冬雪')
      if (!i) script.act({ type: 'explore' })
    }
    investigate(script)
    relay(script, 'salt')
    relay(script, 'grove')
    conclude(script, 'chorus')
    assert.deepEqual(script.state.legacy!.endings, ['tide', 'chorus'])
    assert.deepEqual(script.state.journey!.regions, ['grove', 'salt'])

    const s = initialAccount()
    const cmd = (action: Action): Command => ({
      username,
      action,
      version: s.version,
      requestId: randomUUID()
    })
    async function blocked(...actions: Action[]) {
      const before = (await call('state', a)).state
      for (const action of actions) await call('action', b, cmd(action), 422)
      assert.deepEqual((await call('state', b)).state, before)
    }
    async function locked() {
      const fresh = { name: '不换档', role: 'hero' } as const
      await blocked(
        { type: 'create', ...fresh },
        { type: 'restart', ...fresh },
        { type: 'replay', node: 'start', story: 'tide', ...fresh },
        { type: 'replay', node: 'capital', story: 'tide' },
        { type: 'continue' },
        { type: 'explore' },
        { type: 'resume' },
        { type: 'travel', map: 'capital', position: { x: 1, z: 2 } },
        { type: 'interact', id: 'capitalBook' },
        { type: 'choose', id: 'breakfast' }
      )
      if (!s.flags.summitDoor) await blocked({ type: 'interact', id: 'summitMeal' })
    }
    const saved = new Set<string>()
    let lost = 0
    let retried = false
    for (const [i, action] of script.actions.entries()) {
      const p = script.steps[i]
      const other = i % 2 ? a : b
      const current = i % 2 ? b : a
      const confirm = p.point === 'capitalRoof' && action.type === 'choose' && action.id === 'leave'
      if (action.type === 'turn' && s.battle!.id === 'chorusDrum' && !retried) {
        const fail = new Route(s)
        for (let j = 0; j < 2; j++) {
          fail.round()
          const defeated = await call('action', current, cmd(fail.actions.at(-1)!))
          s.version++
          assert.equal(defeated.state.battle?.defeated, j === 1)
        }
        assert.ok(s.battle?.defeated)
        await locked()
        const retry = cmd({ type: 'retry' })
        advance(s, retry.action)
        const recovered = await call('action', other, retry)
        s.version++
        assert.equal(recovered.state.battle!.round, 1)
        assert.deepEqual(recovered.state.items, s.items)
        retried = true
      }
      if (action.type === 'choose' && action.id === 'stamp' && p.point === 'summitDoor') await locked()
      if (action.type === 'interact' && action.id === 'summitMeal') await locked()
      if (action.type === 'resume')
        await blocked(
          { type: 'restart', role: 'mage', name: '覆盖' },
          { type: 'replay', node: 'ridge', story: 'tide' }
        )
      const request = cmd(action)
      if (!i) await call('action', legacy.session, request, 401)
      let state: GameState
      if (confirm || action.type === 'replay') {
        const [one, two] = await Promise.all([
          call('action', current, request),
          call('action', other, request)
        ])
        assert.deepEqual(one.state, two.state)
        state = one.state
      } else if (
        action.type === 'choose' &&
        ['breakfast', 'confirmFerry', 'confirmRelay', 'send', 'wait', 'record'].includes(action.id)
      ) {
        // 确认发出后客户端不读响应，另一端重新 GET 后原号重发。
        const response = await fetch(origin + '/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', origin, cookie: current },
          body: JSON.stringify(request)
        })
        assert.equal(response.status, 200)
        await response.body!.cancel()
        const loaded = await call('state', other)
        const again = await call('action', other, request)
        assert.deepEqual(again.state, loaded.state)
        assert.deepEqual(again.events, [])
        await call('action', other, { ...request, requestId: randomUUID() }, 409)
        await call('action', other, { ...request, action: { type: 'save' } }, 409)
        state = loaded.state
        lost++
      } else {
        state = (await call('action', current, request)).state
      }
      advance(s, action)
      s.version++
      assert.deepEqual(state, JSON.parse(JSON.stringify(s)), i + 1 + ' ' + JSON.stringify(p))
      const node = state.journey?.nodes.at(-1)
      const key = state.plays + ' ' + node
      if (node && !saved.has(key)) {
        assert.deepEqual((await call('state', other)).state, state)
        saved.add(key)
      }
      if (action.type === 'choose' && action.id === 'leave' && s.journey?.finale) await locked()
    }
    assert.equal(saved.size, 10)
    assert.ok(lost >= 6 && retried)
    assert.deepEqual((await call('login', '', login)).state, JSON.parse(JSON.stringify(s)))
    console.log('双端存档', s.version, '次成功写入，节点', saved.size, '次换端，丢弃响应后核对', lost, '次')

    const old = churchSave()
    assert.deepEqual((await call('state', legacy.session)).state, initialAccount())
    await db.execute('UPDATE adventure_players SET state=?,version=? WHERE username=?', [
      JSON.stringify(old),
      old.version,
      legacy.login.username
    ])
    const reload = await call('login', '', legacy.login)
    assert.deepEqual(reload.state, old)
    const back = new Route(churchSave())
    chapterOne(back)
    ridge(back)
    for (const action of back.actions) {
      const request = {
        username: legacy.login.username,
        version: old.version,
        requestId: randomUUID(),
        action
      }
      const reply = await call('action', reload.cookie, request)
      advance(old, action)
      old.version++
      assert.deepEqual(reply.state, JSON.parse(JSON.stringify(old)))
    }
    assert.deepEqual(
      old.party.map((a) => a.id),
      ['hero', 'ranger', 'healer', 'mage']
    )
    assert.ok(old.flags.ridgeOpen)
    assert.deepEqual((await call('state', legacy.session)).state, JSON.parse(JSON.stringify(old)))
    console.log('旧版先教堂', old.version, '次正式写入至通车')
  }
)
