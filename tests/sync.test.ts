import { strict as assert } from 'node:assert'
import test from 'node:test'
import { Sync } from '../src/client'
import { initialState } from '../server/engine'
import type { ApiResponse, Command } from '../shared/game'

const response = (data: unknown, status = 200) => Response.json(data, { status })
function connect() {
  const account: ApiResponse = { username: '雷恩', state: initialState(), events: [] }
  const restored: ApiResponse[] = []
  const online: boolean[] = []
  const warnings: string[] = []
  const sync = new Sync(
    () => account,
    (data) => restored.push(data),
    (lost) => online.push(!lost),
    (msg) => warnings.push(msg)
  )
  return { account, sync, restored, online, warnings }
}
test('轮询同版本时恢复联网，版本变化时读档，账号变化时退出', async (t) => {
  const { sync, account, restored, online, warnings } = connect()
  const { username, state } = account
  const summary = { username, version: state.version }
  const newer = { ...account, state: { ...state, version: state.version + 1 } }
  const replies = [summary, newer, { ...summary, username: '另一位' }]
  const urls: string[] = []
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    urls.push(url)
    return response(replies.shift())
  })
  sync.start()
  t.after(() => sync.stop())
  sync.offline()
  await sync.poll()
  assert.deepEqual(online, [false, true])
  assert.deepEqual(restored, [])
  await sync.poll()
  assert.deepEqual(restored, [newer])
  await sync.poll()
  assert.deepEqual(warnings, ['账号已更换，请重新登录'])
  assert.deepEqual(urls, Array(3).fill('/api/state?version=' + state.version))
})

test('断线时未送达，确认版本相同后只重试同一条指令', async (t) => {
  const { sync, account, restored, online } = connect()
  const submissions: Command[] = []
  const next = { ...account, state: { ...account.state, version: 1 } }
  t.mock.method(globalThis, 'fetch', async (path: string, req: RequestInit) => {
    if (path === '/api/state') return response(account)
    submissions.push(JSON.parse(req.body as string))
    if (submissions.length === 1) throw new Error('断线')
    return response(next)
  })
  assert.deepEqual(await sync.act(account.state, { type: 'rename', name: '小满' }), next)
  assert.equal(submissions.length, 2)
  assert.equal(submissions[0].username, account.username)
  assert.deepEqual(submissions[0], submissions[1])
  assert.deepEqual(online, [false, true])
  assert.deepEqual(restored, [])
})
test('改名已经保存但响应丢失时读取新存档，不重复提交', async (t) => {
  const { sync, account, restored } = connect()
  const saved = structuredClone(account)
  saved.state.party[0].name = '小满'
  saved.state.flags.named = true
  saved.state.version++
  let writes = 0
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    if (path === '/api/state') return response(saved)
    writes++
    throw new Error('响应丢失')
  })
  assert.equal(await sync.act(account.state, { type: 'rename', name: '小满' }), null)
  assert.equal(writes, 1)
  assert.deepEqual(restored, [saved])
})
test('别处有更新时放弃旧指令，载入最新进度', async (t) => {
  const { sync, account, restored, online } = connect()
  const next = { ...account, state: { ...account.state, version: 7 } }
  let writes = 0
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    if (path === '/api/state') return response(next)
    writes++
    return response({ error: '版本过旧' }, 409)
  })
  assert.equal(await sync.act(account.state, { type: 'restart', role: 'mage', name: '小满' }), null)
  assert.equal(writes, 1)
  assert.deepEqual(online, [false, true])
  assert.deepEqual(restored, [next])
})
test('退出后延迟到达的旧存档不会再进入游戏', async (t) => {
  const { sync, account, restored } = connect()
  let finish: (r: Response) => void
  const delayed = new Promise<Response>((r) => (finish = r))
  t.mock.method(globalThis, 'fetch', () => delayed)
  const pending = sync.act(account.state, { type: 'save' })
  sync.stop()
  finish!(response(account))
  assert.equal(await pending, null)
  assert.deepEqual(restored, [])
})
test('即使从标题页重开，也必须携带玩家身份', async (t) => {
  const { sync, account, warnings } = connect()
  const cmds: Command[] = []
  t.mock.method(globalThis, 'fetch', async (path: string, req: RequestInit) => {
    cmds.push(JSON.parse(req.body as string))
    return response({ error: '当前账号已切换' }, 401)
  })
  assert.equal(await sync.act(account.state, { type: 'restart', role: 'mage', name: '小满' }), null)
  assert.equal(cmds[0].username, account.username)
  assert.deepEqual(warnings, ['当前账号已切换'])
})
