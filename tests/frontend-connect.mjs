import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { chromium } from 'playwright-core'
import { initialState, advance } from '../server/engine.ts'
import { actor } from '../server/party.ts'
import { begin } from '../server/battle.ts'
import { show } from '../server/journey.ts'
import { turn } from './grove-play.ts'

const origin = 'http://web:5190'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: [
    '--no-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    '--use-angle=gl-egl'
  ],
  env: { ...process.env, LP_NUM_THREADS: '2', LIBGL_ALWAYS_SOFTWARE: '1', EGL_PLATFORM: 'surfaceless' }
})
const errors = []
const page = await browser.newPage({
  hasTouch: true,
  deviceScaleFactor: 1,
  locale: 'zh-CN',
  viewport: { width: 667, height: 375 }
})
page.setDefaultTimeout(95000)
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
// 只在测试容器读取当前主程序的镜头、角色和声点，保留实际资源加载、输入、网络和主循环。
await page.route('**/src/main.ts*', async (r) => {
  const response = await r.fetch()
  await r.fulfill({
    response,
    body:
      (await response.text()) +
      `
      ;window.view = stage;
      const draw = stage.renderer.render.bind(stage.renderer)
      stage.renderer.render = (...args) => {
        draw(...args)
        const { calls, triangles } = stage.renderer.info.render
        const peaks = window.peaks ??= { calls: 0, triangles: 0, frames: 0 }
        peaks.calls = Math.max(peaks.calls, calls)
        peaks.triangles = Math.max(peaks.triangles, triangles)
        peaks.frames++
      }
    `
  })
})
await page.route('**/src/motion/events.ts*', async (r) => {
  const response = await r.fetch()
  await r.fulfill({
    response,
    body: (await response.text()).replace(
      /function footfall\(event\) \{/,
      '$& (window.steps ??= []).push(event);'
    )
  })
})
const button = (id) => page.locator('[data-do="' + id + '"]').first()
const tap = (id) =>
  id.startsWith('poi:')
    ? page
        .locator('#layer [data-do="' + id + '"]')
        .last()
        .tap()
    : button(id).tap()
const wait = async (seconds) =>
  page.evaluate(async (t) => {
    const v = window.view,
      stop = v.time + t
    await Promise.all([...v.pawns.values()].map((p) => p.ready))
    await new Promise((resolve) => {
      const tick = () => (v.time >= stop ? resolve() : requestAnimationFrame(tick))
      requestAnimationFrame(tick)
    })
  }, seconds)
async function photo(name, seconds = 0.28) {
  await wait(seconds)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('#notice.show').waitFor({ state: 'detached' })
  await page.screenshot({ path: 'local-docs/' + name + '.jpg', quality: 90 })
  const data = await page.evaluate(() => {
    const v = window.view
    const { calls, triangles, frames } = window.peaks
    delete window.peaks
    return { map: v.map, point: v.state?.panel?.point, position: v.position, frames, calls, triangles }
  })
  console.log(name, JSON.stringify(data))
  assert.deepEqual(errors, [])
  if (name === 'groveRescue-667' || name === 'meal') {
    assert.ok(data.triangles <= 350000 && data.calls <= 160, name + ' 超出移动端单帧预算')
  }
}
const selected = process.argv.slice(2)
const run = (id) => !selected.length || selected.includes(id)
let state
const account = 'qa_' + randomBytes(5).toString('hex')
let version = 100
const seed = (map, flags = {}) => {
  const s = initialState()
  s.map = map
  s.flags = { named: true, seal: true, gate: true, dawn: true, ridgeOpen: true, ...flags }
  s.party = ['hero', 'mage', 'ranger', 'healer'].map((r) => actor(r, 10))
  s.journey = {
    visited: ['ridge', 'harbor', 'grove', 'salt', 'capital'],
    nodes: [],
    regions: ['grove', 'harbor'],
    choices: { grove: 'post', harbor: 'ship' },
    relays: []
  }
  const story = { outpost: 'watch', postroad: 'road', seabed: 'tide' }[map]
  if (story) {
    s.legacy = { endings: [story], keepsakes: [], nodes: {}, epilogues: {} }
    Object.assign(s.journey, { story, score: true })
  }
  if (map === 'summit') Object.assign(s.journey, { finale: 'road', core: 'ferry' })
  return s
}
async function start() {
  await page.goto(origin, { waitUntil: 'domcontentloaded' })
  await button('start').waitFor()
}
async function real() {
  await start()
  await tap('start')
  await page.locator('#auth [name=username]').fill(account)
  await page.locator('#auth [name=password]').fill(randomBytes(14).toString('hex'))
  await page.locator('#auth [type=submit]').tap()
  for (const id of ['mage', 'healer', 'ranger', 'hero']) {
    await tap('role:' + id)
    await wait(0.085)
    assert.equal(await page.evaluate(() => window.view.pawns.get('hero').look.id), id)
  }
  await page.locator('#creator [name=name]').fill('秋杏')
  const heart = page.waitForResponse((r) => r.url().endsWith('/api/activity'))
  await page.locator('#creator [type=submit]').tap()
  await button('lead').waitFor()
  assert.equal((await heart).status(), 200)
  await photo('village-667')
  const pad = await page.locator('#stick').boundingBox()
  const finger = await page.context().newCDPSession(page)
  const move = (type, by) =>
    finger.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: by ? [{ x: pad.x + pad.width * 0.5, y: pad.y + pad.height * by }] : []
    })
  await move('touchStart', 0.3)
  await wait(0.46)
  assert.equal(await page.evaluate(() => view.pawns.get('hero').running), false)
  await move('touchMove', 0.08)
  await wait(0.32)
  assert.equal(await page.evaluate(() => view.pawns.get('hero').running), true)
  await move('touchEnd')
  await finger.detach()
  await tap('jump')
  await photo('jump-667', 0.3)
  await wait(0.53)
  await page.keyboard.down('Shift')
  await page.keyboard.down('d')
  await wait(0.17)
  await page.keyboard.press('k')
  await photo('keyboard-667', 0.24)
  await page.keyboard.up('d')
  await page.keyboard.up('Shift')
  await wait(1.05)
  const footsteps = await page.evaluate(() => window.steps.map((e) => e.kind + '-' + e.surface))
  console.log('动作声点', footsteps)
  for (const id of ['walk', 'run', 'jump', 'land']) assert.ok(footsteps.some((x) => x.startsWith(id)))
  const end = page.waitForResponse((r) => r.url().endsWith('/api/activity') && r.request().postDataJSON().end)
  await tap('pause')
  assert.equal((await end).status(), 200)
  const req = page.context().request
  const auth = await req.post(origin + '/api/admin/login', {
    data: { password: process.env.MINI_ROUGE_ADMIN_PASSWORD }
  })
  assert.equal(auth.status(), 200)
  const duration = async () => (await (await req.get(origin + '/api/admin/summary')).json()).playMs
  const total = await duration()
  await page.waitForTimeout(600)
  assert.ok(total > 0)
  assert.equal(await duration(), total)
  console.log('真实账号游玩和菜单暂停', total)
  await tap('back')
  await page.context().setOffline(true)
  await page.locator('.offline').waitFor()
  await page.context().setOffline(false)
  await page.locator('.offline').waitFor({ state: 'detached' })
  await tap('lead')
  await page.locator('[data-scene=elder]').waitFor()
  await photo('elder-667', 0.6)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await button('account').waitFor()
  await tap('start')
  await page.locator('[data-scene=elder]').waitFor()
  console.log('离线恢复与页面刷新接续')
}

async function restore(s) {
  state = s
  state.version = ++version
  console.log('接续样本', s.map, s.panel?.point || s.battle?.id || '', s.version)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.waitForFunction((v) => window.view.state?.version === v, state.version)
  await page.evaluate(() => {
    delete window.peaks
  })
  await wait(0.1)
}
const actorLook = (id) => page.evaluate((id) => window.view.pawns.get(id)?.look, id)
async function inShot(id, joint) {
  const pos = await page.evaluate(
    ([id, joint]) => {
      const v = window.view
      const pawn = v.pawns.get(id)
      if (!pawn?.visible || !pawn.getObjectByName(joint)) return
      const p = pawn.anchor(joint).project(v.camera)
      const x = ((1 + p.x) * innerWidth) / 2
      const y = ((1 - p.y) * innerHeight) / 2
      return { x, y, z: p.z, margin: Math.min(x, innerWidth - x, y - v.top, innerHeight - v.bottom - y) }
    },
    [id, joint]
  )
  console.log('取景', id, joint, pos)
  assert.ok(pos && pos.margin > 8 && Math.abs(pos.z) < 1, id + ' 的 ' + joint + ' 落在面板或画幅外')
}
const point = (s, id) => advance(s, { type: 'interact', id })
const next = async (id) => {
  const old = state.version
  console.log('按键', id, old)
  await tap(id)
  await page.waitForFunction((old) => window.view.state.version > old, old)
}
async function samples() {
  state = seed('village', { dawn: false })
  const json = (events) => ({ username: account, state, events })
  await page.route('**/api/state*', (r) => r.fulfill({ json: json([]) }))
  await page.route('**/api/action', (r) => {
    const { action } = r.request().postDataJSON()
    const events = advance(state, action)
    state.version = ++version
    return r.fulfill({ json: json(events) })
  })
  await start()
  await button('account').waitFor()
  await tap('start')
  await button('lead').waitFor()
  if (run('special')) {
    await photo('edge-667')
    assert.ok(await page.locator('#labels .quest[data-point=elder]').isVisible())
    for (const [map, person, flags] of [
      ['outpost', 'outpostYu', { outpostBoard: true }],
      ['seabed', 'seabedMan', { seabedLobby: true }],
      ['postroad', 'postroadQing', { postroadBox: true }]
    ]) {
      const f = seed(map, flags)
      point(f, person)
      await restore(f)
      await photo(person)
      assert.equal(await page.evaluate((person) => view.pawns.get('cast:' + person).rotation.y, person), 0)
    }
    const s = seed('postroad')
    point(s, 'postroadBox')
    await restore(s)
    await next('choose:listen')
    await photo('inside-box')
    const revision = state.version
    await page.keyboard.press('Enter')
    assert.ok(await page.evaluate(() => document.activeElement?.matches('.dialog .choice')))
    assert.equal(state.version, revision)
    console.log('多选首按回车只聚焦，不代选')
    assert.equal(await page.evaluate(() => view.pawns.get('cast:postroadQing').position.y), -0.23)
    for (const x of ['bag', 'move', 'right']) await next('choose:' + x)
    await photo('open-box', 0.52)
    assert.equal(await page.evaluate(() => view.pawns.get('cast:postroadQing').position.y), 0)
  }
  if (run('seal')) {
    const s = seed('village', { dawn: false, gate: false, seal: false })
    show(s, 'seal', '晨钟碎片', '铜片上的太阳渐渐暖了起来。', { kind: 'dialog', step: 7 })
    await restore(s)
    await photo('locket')
    await inShot('hero', 'Token')
  }
  if (run('formation')) {
    await photo('group-667')
    for (const width of [667, 844, 1366]) {
      const height = width === 667 ? 375 : width === 844 ? 390 : 768
      await page.setViewportSize({ width, height })
      const s = seed('ridge', { ridgeArrow: true, ridgeAnchor: true })
      begin(s, 'ridgeEscort')
      await restore(s)
      await photo('coach-' + width)
      if (width === 844) {
        for (const id of ['skill:steady', 'skill:pull', 'skill:guard', 'turn']) await tap(id)
        await button('skip').waitFor()
        await photo('duet-' + width, 0.56)
        await button('skip').tap()
        await page.waitForFunction(() => view.state.battle.round === 2)
        await photo('draw-' + width)
      }
    }
    await page.setViewportSize({ width: 667, height: 375 })
  }
  if (run('travel')) {
    const village = seed('village', { dawn: false })
    village.position = { x: -7.28, z: -2.37 }
    await restore(village)
    await tap('atlas')
    await next('poi:shopDoor')
    assert.equal(state.room, 'shop')
    await photo('room')
    await tap('atlas')
    await next('poi:mirror')
    await next('choose:cape')
    assert.equal((await actorLook('hero')).armor, 'cape')
    assert.equal(state.party[0].armor, null)
    await photo('mirror')
    await next('choose:cancel')
    await tap('atlas')
    await next('poi:shopExit')
    assert.equal(state.room, undefined)
    await photo('threshold')
    const f = seed('forest', { dawn: false, net: true, boar: true })
    f.position = { x: 0, z: 0.9 }
    point(f, 'bridge')
    await restore(f)
    await next('next')
    await photo('drop-bridge', 1.14)
    const salt = seed('salt', {
      saltWind: true,
      saltBowl: true,
      saltDitch: true,
      saltPoles: true,
      saltFrame: true,
      saltPlot: true,
      saltChop: true,
      saltFlag: true,
      saltEastDoor: true,
      saltProof: true,
      saltShade: true,
      saltEdging: true,
      saltStools: true
    })
    salt.position = { x: 4.742, z: -5.714 }
    point(salt, 'saltDoor')
    await restore(salt)
    await next('choose:enter')
    assert.equal(state.entry, 'saltLan')
    assert.deepEqual(await page.evaluate(() => view.position), { x: -4.59, z: -13.07 })
    await photo('salt-inside')
    await tap('atlas')
    await photo('tent-map')
    await next('poi:saltCurtain')
    await next('choose:leave')
    assert.equal(state.entry, 'saltDoor')
    await photo('salt-outside')
    await tap('atlas')
    await next('travel:ridge')
    assert.equal(state.map, 'ridge')
    await photo('ridge-arrival')
  }
  if (run('dragon') || run('ear')) {
    const s = seed('tower', { dawn: false, watcher: true, sentinel: true, echo: true })
    point(s, 'dragon')
    for (let i = 0; i < 6; i++) advance(s, { type: 'next' })
    await restore(s)
    await photo('trust-667')
    await next('next')
    await photo('ear-667', 1.12)
    await inShot('hero', 'Token')
    await photo('reply-667', 0.84)
  }
  if (run('dragon')) {
    await next('next')
    await next('next')
    await next('next')
    await photo('dragon-667')
    await page.setViewportSize({ width: 1366, height: 768 })
    await photo('dragon-1366')
  }
  if (run('dragon') || run('gift')) {
    const t = seed('tower', { dawn: false, dragon: true })
    show(t, 'dragon', '胜利', '', { kind: 'victory' })
    for (let i = 0; i < 3; i++) advance(t, { type: 'next' })
    if (run('dragon')) {
      await restore(t)
      await next('choose:ring')
      await photo('ring-1366')
      for (let i = 0; i < 3; i++) await next('next')
      await photo('mother-1366', 1.16)
      await next('next')
    } else {
      advance(t, { type: 'choose', id: 'ring' })
      for (let i = 0; i < 4; i++) advance(t, { type: 'next' })
      await page.setViewportSize({ width: 1366, height: 768 })
      await restore(t)
    }
    await next('next')
    await photo('offer-1366', 1.28)
    await inShot('hero', 'Token')
    assert.equal(await page.evaluate(() => view.pawns.get('mother').visible), false)
    await next('next')
    assert.equal((await actorLook('baby')).keepsake, 'full')
    assert.equal((await actorLook('hero')).keepsake, 'empty')
    await next('next')
    await photo('lift-1366', 1.1)
    assert.equal(await page.evaluate(() => view.pawns.get('mother').visible), true)
    await page.setViewportSize({ width: 667, height: 375 })
  }
  if (run('battle') || run('cable')) {
    for (const [map, fight] of [
      ['ridge', 'ridgeEscort'],
      ['grove', 'groveRescue'],
      ['capital', 'capitalEcho'],
      ['summit', 'summitRoad']
    ]) {
      if (!run('battle') && fight !== 'groveRescue') continue
      const s = seed(map)
      begin(s, fight)
      await restore(s)
      await photo(fight + '-667')
      if (fight === 'ridgeEscort')
        assert.equal(await page.evaluate(() => view.pawns.get('cast:ridgeCourier').parent.name), 'MailCoach')
      if (fight === 'groveRescue') {
        assert.ok(
          await page.evaluate(() => [...view.pawns.values()].some((p) => p.parent.name === 'GroveHighSeat'))
        )
        for (const person of ['groveElder', 'groveYounger', 'groveCoal', 'groveQing', 'groveTao'])
          await inShot('cast:' + person, 'Head')
        turn(s, 'haul/low', 'brace/high')
        turn(s, 'haul/high', 'cog')
        await restore(s)
        await photo('crossing-667', 0.91)
        await inShot('cast:groveElder', 'Head')
        await inShot('cast:groveCoal', 'Head')
      }
    }
  }
  if (run('return') || run('stills')) {
    const s = seed('village', { ridgeBreakfast: false })
    point(s, 'ridgeBreakfast')
    await restore(s)
    await photo('breakfast')
    await next('next')
    await photo('letters')
    const t = seed('summit', { summitVillage: true, summitGate: true, ridgePaw: true })
    for (const id of [
      'Roll',
      'Lan',
      'Beam',
      'Joint',
      'Qing',
      'Bell',
      'Stone',
      'Post',
      'Mud',
      'Span',
      'Rise',
      'Cargo',
      'Model',
      'Signs',
      'Road',
      'Pass',
      'Pedlar',
      'Receipt',
      'Sign',
      'Loop',
      'Lamp',
      'Guide1',
      'Guide2'
    ])
      t.flags['summit' + id] = true
    t.position = { x: -1.45, z: 0.2 }
    point(t, 'summitPalm')
    await restore(t)
    await photo('home')
    await next('choose:palm')
    await photo('palm', 1.22)
    await inShot('baby', 'Token')
    const gap = await page.evaluate(() =>
      view.pawns
        .get('hero')
        .anchor('GripR', 0.058, 0.003, 0.094)
        .distanceTo(view.pawns.get('baby').anchor('Token'))
    )
    console.log('贴掌间距', gap)
    assert.ok(gap < 0.015)
    await next('choose:back')
    await photo('release', 0.65)
    await photo('mud', 1.1)
    await next('next')
    if (!run('return')) {
      point(t, 'summitDoor')
      await restore(t)
    } else {
      await tap('atlas')
      await next('poi:summitDoor')
    }
    await next('choose:take')
    await photo('paw', 0.64)
    await next('choose:turn')
    await next('choose:stamp')
    await photo('delivery', 0.97)
    await next('next')
    if (!run('return')) {
      point(t, 'summitMeal')
      await restore(t)
    } else {
      await tap('atlas')
      await next('poi:summitMeal')
    }
    await photo('spoon', 0.59)
    await photo('meal', 1.74)
    assert.equal(await page.evaluate(() => view.pawns.get('baby').getObjectByName('WideBody').visible), true)
  }
}
try {
  if (run('real')) await real()
  if (!selected.length || selected.some((id) => id !== 'real')) await samples()
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(error)
  if (!page.isClosed()) {
    console.log(
      '最后画面',
      await page
        .locator('#ui')
        .innerText()
        .catch(() => ''),
      await page
        .locator('#notice')
        .innerText()
        .catch(() => '')
    )
    await page.screenshot({ path: 'local-docs/failure.jpg' }).catch(() => {})
  }
  throw error
} finally {
  await browser.close()
}
