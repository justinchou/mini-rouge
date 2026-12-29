import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { chromium } from 'playwright-core'
import { Route, chapterOne, ridge, district, capital, conclude, investigate, relay } from './route-play.ts'

// 单独一轮 scripts/verify.sh，客户端与 HTTP 共用同一个新账号。脚本只借引擎列出指令。
const origin = 'http://web:5190'
const adminPassword = process.env.MINI_ROUGE_ADMIN_PASSWORD
assert.ok(adminPassword, '请在本机隔离验证容器运行')
const route = new Route()
chapterOne(route)
ridge(route, true)
district(route, 'harbor')
district(route, 'grove')
capital(route, 'ferry')
conclude(route, 'road')
route.act({ type: 'replay', node: 'finale', story: 'road' })
investigate(route)
relay(route, 'grove')
relay(route, 'harbor')
conclude(route, 'chorus')

const username = 'run_' + randomUUID().slice(0, 10)
const password = randomUUID()
const launched = Date.now()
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
  env: { ...process.env, LP_NUM_THREADS: '4', LIBGL_ALWAYS_SOFTWARE: '1', EGL_PLATFORM: 'surfaceless' }
})
const desktop = await browser.newContext({ viewport: { width: 1100, height: 650 }, locale: 'zh-CN' })
const phone = await browser.newContext({
  viewport: { width: 667, height: 375 },
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN'
})
const errors = []
let page, state
let i = 0
let clicks = 0
const log = (...args) => console.log(Math.round((Date.now() - launched) / 1000) + 's', i, ...args)
const button = (id) => page.locator('[data-do="' + id + '"]:visible').first()
const press = (el) => (page.context() === phone ? el.tap() : el.click())
const click = (id) => press(button(id))
const key = (a) => a.id ?? a.type
const current = () => route.actions[i]
async function photo(name) {
  await page.locator('#notice.show').waitFor({ state: 'detached' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations === 1)
        .map((a) => a.finished.catch(() => {}))
    )
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  await page.screenshot({ path: 'local-docs/' + name + '.jpg', quality: 90 })
  assert.deepEqual(errors, [])
}

async function request(path, trigger) {
  const [response] = await Promise.all([page.waitForResponse(origin + '/api/' + path), trigger()])
  const result = await response.json()
  assert.equal(response.status(), 200, result.error)
  assert.equal(result.username, username)
  if (path === 'action') {
    const { position, ...sent } = response.request().postDataJSON().action
    const expected = current()
    if (expected.type === 'turn') {
      const moves = state.battle.formation.map((id) => expected.moves.find((m) => m.actor === id))
      assert.deepEqual(sent, { ...expected, moves })
    } else assert.deepEqual(sent, expected)
    assert.equal(result.state.version, ++i)
    clicks++
    state = result.state
  } else if (path === 'register') {
    state = result.state
    assert.equal(state.version, 0)
  } else assert.deepEqual(result.state, state)
}

async function open(context, auth) {
  page = await context.newPage()
  page.setDefaultTimeout(95000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('crash', () => errors.push('页面崩溃'))
  await page.goto(origin, { waitUntil: 'domcontentloaded' })
  if (auth) {
    await click(auth === 'register' ? 'start' : 'login')
    await page.locator('#auth [name=username]').fill(username)
    await page.locator('#auth [name=password]').fill(password)
    await request(auth, () => press(page.locator('#auth [type=submit]')))
  } else {
    await button('account').waitFor()
    await request('state', () => click('start'))
  }
}

// 客户端不在后台跑第二份游戏。关闭页面，逐次提交正式游戏指令，切端后逐字段核对最新存档。
async function reach(context, point, command, auth) {
  await page.close()
  const target = route.actions.findIndex(
    (a, n) => n >= i && route.steps[n].point === point && key(a) === command
  )
  assert.ok(target >= i, point + ' ' + command)
  while (i < target) {
    assert.equal(state.map, route.steps[i].map)
    const response = await desktop.request.post(origin + '/api/action', {
      data: { username, action: current(), version: state.version, requestId: randomUUID() }
    })
    const result = await response.json()
    await response.dispose()
    assert.equal(response.status(), 200, result.error)
    assert.equal(result.username, username)
    assert.equal(result.state.version, ++i)
    state = result.state
  }
  log(context === phone ? '触控' : '桌面', point, command, state.map)
  await open(context, auth)
}

async function play(sequence) {
  for (const item of sequence.split(' ')) {
    const action = current()
    assert.equal(key(action), item)
    log('界面', action.type, action.id || '', route.steps[i].label)
    let id = action.type
    if (id === 'interact') id = 'lead'
    if (id === 'choose') id = 'choose:' + item
    if (id === 'replay') id = 'depart'
    if (id === 'turn') {
      for (const role of state.battle.formation) {
        const move = action.moves.find((m) => m.actor === role)
        await click('skill:' + move.skill)
      }
    }
    await request('action', () => click(id))
  }
}

async function afterword(ending) {
  assert.equal(state.journey.ending, ending)
  const text = state.legacy.epilogues[ending]
  assert.equal(text.length, 7)
  for (let p = 0; p < text.length; p++) {
    if (p) await click('page:' + p)
    assert.equal(await page.locator('.letter p').textContent(), text[p])
  }
  assert.equal(await page.locator('.letter b').innerText(), '送达')
  await photo(ending + '-letter')
}

async function operations() {
  assert.equal((await desktop.request.get(origin + '/api/admin/summary')).status(), 401)
  const end = page.waitForResponse(
    (r) => r.url() === origin + '/api/activity' && r.request().postDataJSON().end
  )
  await click('pause')
  assert.equal((await end).status(), 200)
  const ops = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  try {
    await ops.goto(origin + '/admin/')
    await ops.locator('form button:enabled').waitFor()
    await ops.locator('form input').evaluate((el, value) => {
      el.value = value
    }, adminPassword)
    await ops.locator('form button').click()
    await ops.locator('#dashboard').waitFor()
    for (const id of ['accounts', 'todayActive', 'weeklyActive'])
      assert.equal(await ops.textContent('#' + id), '1')
    const duration = async () => (await (await ops.request.get(origin + '/api/admin/summary')).json()).playMs
    const paused = await duration()
    assert.ok(paused > 0)
    assert.equal(await ops.textContent('#playMs'), new Date(paused).toISOString().slice(11, 19))
    await ops.screenshot({ path: 'local-docs/integration-ops.png', fullPage: true })
    await page.bringToFront()
    await page.waitForTimeout(8500)
    assert.equal(await duration(), paused)
    log('运营总用户、日活、周活各 1，暂停前后时长一致，毫秒', paused)
    await ops.locator('#logout').click()
    await ops.locator('form button:enabled').waitFor()
    assert.equal((await ops.request.get(origin + '/api/admin/summary')).status(), 401)
  } finally {
    await ops.close()
  }
}

try {
  await open(desktop, 'register')
  await page.locator('#creator [name=name]').fill(current().name)
  await request('action', () => press(page.locator('#creator [type=submit]')))
  await play('elder next')
  await photo('integration-elder')
  await reach(phone, 'towerBack', 'continue', 'login')
  await photo('integration-sunrise')
  await play('continue ridgeBreakfast next sack')
  await photo('integration-breakfast')
  await play('wheat next')
  await operations()

  await reach(phone, 'ridgeBell', 'test2')
  await play('test2 test3')
  await photo('integration-bell')
  await play('wheat beat4 next signal')
  assert.ok(state.flags.ridgeBell)
  await reach(phone, 'ridgeEscort', 'lower')
  await play('lower next ridgeEscort start')
  await page.locator('.roundn').waitFor()
  await photo('integration-escort')
  await click('fast')
  await play('turn')
  await page.locator('.roundn').filter({ hasText: '第 2 回合' }).waitFor()
  await reach(desktop, 'ridgePost', 'write2')
  assert.ok(state.flags.ridgeBridge && state.flags.ridgeEscort && state.flags.ridgePaw)
  await button('choose:write2').waitFor()
  await photo('integration-options')
  await play('write2')
  await page.locator('.speech').filter({ hasText: '山那边也有人' }).waitFor()
  await photo('integration-reply')
  await play('send next ridgeFork harbor next ridgeHarbor')
  assert.equal(state.map, 'harbor')
  await photo('integration-harbor')

  await reach(phone, 'harborLens', 'ship')
  await play('ship')
  await photo('integration-ship')
  await play('confirmShip')
  await reach(desktop, 'groveBell', 'post')
  await play('post')
  await photo('integration-grove')
  await play('leave')
  await reach(phone, 'capitalWell', 'map')
  assert.deepEqual(state.journey.regions, ['harbor', 'grove'])
  await play('map harbor grove col3')
  await photo('integration-well')
  await play('row3 peel')
  await reach(phone, 'capitalDesk', 'ferry')
  await play('ferry')
  await photo('integration-core')
  await play('confirmFerry')
  await reach(desktop, 'capitalFerry', 'preview')
  await play('preview')
  await photo('integration-road')
  await play('leave')
  assert.equal(state.journey.finale, 'road')

  await reach(phone, 'summitGate', 'walk')
  await play('walk next summitPalm palm')
  await page.waitForTimeout(1600)
  await photo('integration-palm')
  await play('back next summitDoor take')
  await page.getByText(/果酱爪印/).waitFor()
  await photo('integration-paw')
  await play('turn stamp')
  await page.locator('.speech').filter({ hasText: '山那边也有人' }).waitFor()
  await photo('integration-stamp')
  await play('next summitMeal')
  await photo('integration-meal')
  await play('breakfast')
  await afterword('road')
  await click('replay')
  await click('node:finale')
  await click('story:road')
  await press(page.locator('#replay [type=submit]'))
  await button('depart').waitFor()
  await photo('integration-replay')
  await play('replay')
  assert.deepEqual(state.journey.relays, [])
  assert.ok(!state.journey.evidence && !state.journey.record)
  assert.equal(state.journey.story, 'road')

  await reach(desktop, 'score', 'listen')
  await play('listen go')
  assert.equal(state.map, 'postroad')
  await play('postroadBox listen')
  await photo('integration-postroad')
  await play('bag move right')
  await reach(phone, 'capitalDrum', 'press')
  assert.ok(state.journey.evidence && !state.journey.record)
  await play('press answer')
  assert.ok(state.journey.record)
  await reach(phone, 'groveRelay', 'gap3')
  await play('gap3 low send')
  assert.deepEqual(state.journey.relays, ['grove'])
  await photo('integration-first')
  await reach(desktop, 'harborDock', 'gap3')
  await play('gap3 scarf send')
  assert.deepEqual(state.journey.relays, ['grove', 'harbor'])
  await photo('integration-second')
  await reach(desktop, 'capitalRoof', 'preview')
  await play('preview')
  await photo('integration-chorus')
  await play('leave')
  assert.equal(state.journey.finale, 'chorus')
  await reach(phone, 'summitAnswer', 'send')
  await play('send')
  assert.ok(!state.flags.chorusAnswered && !state.journey.ending)
  await page.waitForTimeout(1500)
  await photo('integration-answer')
  await play('wait')
  assert.ok(state.flags.chorusAnswered && !state.journey.ending)
  await reach(desktop, 'summitDoor', 'stamp')
  await play('stamp next summitMeal breakfast')
  await afterword('chorus')
  assert.equal(i, route.actions.length)
  assert.deepEqual(state.legacy.endings, ['road', 'chorus'])
  assert.deepEqual((await (await phone.request.get(origin + '/api/state')).json()).state, state)
  assert.deepEqual(errors, [])
  log('同一账号两次结局，页面提交', clicks, '次，HTTP 直接提交', i - clicks, '次，触控端回读一致')
} catch (error) {
  log('中断', route.steps[i])
  if (page && !page.isClosed()) {
    await page.screenshot({ path: 'local-docs/integration-failure.jpg', timeout: 6000 }).catch(() => {})
  }
  throw error
} finally {
  await browser.close()
}
