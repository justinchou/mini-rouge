import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'

// 仅在独立 Compose 实例运行，测试账号与动作记录随专用数据库一起销毁。
const base = new URL(process.env.BASE_URL || 'https://web/')
assert.ok(base.href === 'https://web/', '仅支持本机 Compose HTTPS 测试环境')
const players = Number(process.env.PLAYERS || 6)
const seconds = Number(process.env.DURATION_SECONDS || 60)
// 每个玩家两次认证请求，另测一次错误密码。全部来自同一个地址。
assert.ok(Number.isInteger(players) && players >= 1 && players <= 11, 'PLAYERS 允许 1～11')
assert.ok(Number.isInteger(seconds) && seconds > 0, 'DURATION_SECONDS 必须为正整数')

const started = performance.now()
const samples = new Map()
const failures = []
async function request(kind, path, cookie = '', data, expected = 200) {
  const start = performance.now()
  const timeout = kind === 'poll' || kind === 'read' ? 4000 : 8500
  const sample = { ok: false }
  if (!samples.has(kind)) samples.set(kind, [])
  samples.get(kind).push(sample)
  try {
    const r = await fetch(base.origin + path, {
      method: data ? 'POST' : 'GET',
      headers: { origin: base.origin, cookie, 'content-type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(timeout),
      redirect: 'error'
    })
    sample.status = r.status
    const body = await r.arrayBuffer()
    assert.equal(r.status, expected, kind + ' HTTP ' + r.status)
    assert.ok(body.byteLength > 0, kind + ' 空响应')
    const result = kind === 'asset' ? Buffer.from(body) : JSON.parse(Buffer.from(body).toString())
    if (expected >= 400) assert.ok(result.error, kind + ' 缺少错误信息')
    if (kind === 'register' || kind === 'login') {
      const header = r.headers.get('set-cookie') || ''
      assert.ok(/;\s*Secure\b/i.test(header) && /;\s*HttpOnly\b/i.test(header), '会话安全标记缺失')
      result.cookie = header.split(';')[0]
    }
    assert.ok(performance.now() - start <= timeout, kind + ' 超时')
    sample.ok = true
    return result
  } finally {
    sample.ms = performance.now() - start
  }
}

async function loadPage() {
  const html = (await request('asset', '/')).toString()
  const js = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  const css = html.match(/href="(\/assets\/[^"]+\.css)"/)?.[1]
  assert.ok(js && css, '首页缺少构建后的脚本或样式')
  for (const path of [js, css, '/models/hero.glb']) {
    const asset = await request('asset', path)
    assert.ok(asset.length > 1024 && asset[0] !== 60, '静态资源无效 ' + path)
    if (path.endsWith('.glb')) assert.equal(asset.toString('ascii', 0, 4), 'glTF')
  }
}

async function prepare(index) {
  await loadPage()
  const username = 'load_' + randomBytes(7).toString('hex')
  const credentials = { username, password: randomBytes(16).toString('hex') }
  const first = await request('register', '/api/register', '', credentials)
  const second = await request('login', '/api/login', '', credentials)
  assert.ok(first.cookie && second.cookie && first.cookie !== second.cookie, '两端会话没有分离')
  assert.equal(first.username, username)
  assert.equal(second.username, username)
  assert.deepEqual(second.state, first.state)
  if (index === 0) await request('invalidLogin', '/api/login', '', { username, password: randomUUID() }, 401)
  let state = first.state

  async function act(action) {
    const command = { username, requestId: randomUUID(), version: state.version, action }
    const saved = await request('write', '/api/action', first.cookie, command)
    assert.equal(saved.username, username)
    assert.equal(saved.state.version, state.version + 1)
    state = saved.state
    if (action.type === 'save') assert.deepEqual(state.position, action.position)
    if (action.type === 'turn') assert.ok(saved.events.length > 0, '缺少战斗事件')
    return command
  }
  async function read(version) {
    const path = version === undefined ? '/api/state' : '/api/state?version=' + version
    const result = await request('read', path, second.cookie)
    assert.equal(result.username, username)
    assert.deepEqual(result.state, state)
  }
  async function poll() {
    const result = await request('poll', '/api/state?version=' + state.version, second.cookie)
    assert.deepEqual(result, { username, version: state.version })
  }

  await act({ type: 'create', role: 'hero', name: '星光' + index })
  for (const id of ['elder', 'lamp', 'gate']) {
    await act({ type: 'interact', id, position: { x: 0.5, z: -1 } })
    const answers = ['2', '0', '1']
    for (let step = 0; state.panel; step++) {
      assert.ok(step < 25, '剧情没有推进')
      const p = state.panel
      const choice = p.kind === 'puzzle' ? answers.shift() : p.choices[0]?.id
      await act(choice ? { type: 'choose', id: choice } : { type: 'next' })
    }
  }
  const turn = { type: 'turn', moves: [{ actor: 'hero', target: 'gate0', skill: 'slash' }] }
  for (let round = 1; round <= 3; round++) {
    assert.equal(state.battle?.round, round)
    const command = await act(turn)
    if (round === 3) {
      assert.equal(state.panel?.kind, 'victory')
      assert.equal(state.party[0].level, 2)
      await read(command.version)
      const replay = await request('replay', '/api/action', second.cookie, command)
      assert.deepEqual(replay.state, state)
      assert.deepEqual(replay.events, [])
      await request('stale', '/api/action', second.cookie, { ...command, requestId: randomUUID() }, 409)
    }
  }
  await read()
  await act({ type: 'next' })
  await poll()

  return async (end) => {
    let nextPoll = performance.now() + 3500
    for (let i = 0; performance.now() < end; i++) {
      await act({ type: 'save', position: { x: (i % 9) / 4 - 1, z: (index % 5) / 4 } })
      if (performance.now() >= nextPoll) {
        await poll()
        await read()
        nextPoll += 3500
      }
      await wait(50)
    }
    await read()
  }
}

async function run(jobs) {
  const passed = []
  for (const job of await Promise.allSettled(jobs)) {
    if (job.status === 'fulfilled') passed.push(job.value)
    else {
      const err = job.reason
      // 仅记录错误类型和调用位置，避免把服务端响应、凭据或 Cookie 写入日志。
      failures.push({
        error: err.cause?.code || err.name || err.code,
        line: err.stack?.match(/pressure\.mjs:\d+/)?.[0]
      })
    }
  }
  return passed
}

const clients = []
for (let i = 0; i < players; i += 6) {
  const batch = Array.from({ length: Math.min(6, players - i) }, (_, k) => prepare(i + k))
  clients.push(...(await run(batch)))
}
const loadStart = performance.now()
const before = samples.get('write')?.length || 0
const completed = await run(clients.map((play) => play(loadStart + seconds * 1000)))
const finish = performance.now()
const metrics = {}
for (const [kind, data] of samples) {
  const values = data.map((s) => s.ms).sort((a, b) => a - b)
  const percentile = (p) => Number(values[Math.ceil(values.length * p) - 1].toFixed(1))
  const statuses = {}
  for (const { status = 'noResponse' } of data) statuses[status] = (statuses[status] || 0) + 1
  metrics[kind] = {
    count: values.length,
    statuses,
    failed: data.filter((s) => !s.ok).length,
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    maxMs: percentile(1)
  }
}
const ok = completed.length === players && !failures.length
const saves =
  samples
    .get('write')
    ?.slice(before)
    .filter((s) => s.ok).length || 0
const report = {
  ok,
  players,
  completed: completed.length,
  seconds,
  elapsedSeconds: Number(((finish - started) / 1000).toFixed(2)),
  saves,
  savesPerSecond: Number(((saves * 1000) / (finish - loadStart)).toFixed(1)),
  metrics,
  failures
}
console.log(JSON.stringify(report, null, 2))
if (!ok) process.exitCode = 1
