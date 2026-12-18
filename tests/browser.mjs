import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

// API 容器中用 node --import tsx tests/browser.mjs --cleanup <本次账号> 清理关联存档。
if (process.argv[2] === '--cleanup') {
  const account = process.argv[3] || ''
  assert.match(account, /^qa_(pc|mobile)_[0-9a-f]{14}$/)
  assert.equal(process.env.DB_NAME, 'mini_rouge_dev')
  assert.equal(process.env.DB_HOST, 'mysql_server')
  const { db } = await import('../server/store.ts')
  try {
    const [r] = await db.execute('DELETE FROM adventure_players WHERE username = ?', [account])
    assert.equal(r.affectedRows, 1, '无法确认试玩账号已清理')
    console.log('已清理试玩账号', account)
  } finally {
    await db.end()
  }
  process.exit(0)
}

const mobile = process.env.QA_MOBILE === '1'
let touch = mobile
const profile = mobile ? 'mobile' : 'pc'
const username = 'qa_' + profile + '_' + randomBytes(7).toString('hex')
const password = randomBytes(16).toString('hex')
const failures = []
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: [
    '--no-sandbox',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--enable-gpu',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    '--use-angle=gl-egl'
  ],
  env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', EGL_PLATFORM: 'surfaceless' }
})
const startTime = Date.now()
const log = (...args) => console.log(Math.round((Date.now() - startTime) / 1000) + 's', ...args)
let page, state
const control = (id) => page.locator('[data-do="' + id + '"]:visible').first()
const press = (element) => (touch ? element.tap() : element.click())
const click = (id) => press(control(id))
async function photo(label) {
  if (label === 'title' || label === 'finished') await page.waitForTimeout(800)
  if (label === 'fork') await page.waitForTimeout(350)
  await page.screenshot({ path: 'local-docs/qa-' + profile + '-' + label + '.png', timeout: 20000 })
}
async function response(path, trigger, action = '') {
  const [r] = await Promise.all([
    page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === '/api/' + path &&
        (!action || r.request().postDataJSON()?.action?.type === action)
    ),
    trigger()
  ])
  const result = await r.json()
  assert.equal(r.status(), 200, action + ' ' + (result.error || ''))
  assert.equal(result.username, username)
  state = result.state
  return r.request()
}
async function act(type, id) {
  const request = await response('action', () => click(id), type)
  return request.postDataJSON().action
}
async function open(register) {
  const context = await browser.newContext({
    viewport: touch ? { width: 844, height: 390 } : { width: 960, height: 600 },
    isMobile: touch,
    hasTouch: touch,
    locale: 'zh-CN'
  })
  page = await context.newPage()
  page.setDefaultTimeout(60000)
  // 试玩只取本次加载的版本，避免开发服务器在修改其他文件时刷新进行中的战斗。
  await page.routeWebSocket(/^ws:\/\/web:5190\/\?token=/, () => {})
  page.on('pageerror', (err) => {
    failures.push(err.message)
    log('浏览器异常', err.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/api/state')) log('请求异常', r.status(), r.url())
  })
  await page.goto('http://web:5190/', { waitUntil: 'domcontentloaded' })
  await control('start').waitFor()
  if (register) await photo('title')
  await click(register ? 'start' : 'login')
  await page.locator('#auth input[name="username"]').fill(username)
  await page.locator('#auth input[name="password"]').fill(password)
  await response(register ? 'register' : 'login', () => press(page.locator('#auth [type=submit]')))
  log(register ? '创建独立试玩账号' : '新浏览器登录', username, '存档', state.version)
}

async function transfer(label, visible) {
  const saved = state
  await page.context().close()
  touch = !touch
  await open(false)
  assert.deepEqual(state, saved)
  await page.locator(visible).waitFor()
  await page.waitForTimeout(500)
  await photo(label)
  log('换端续玩', label, touch ? '手机横屏模拟' : '桌面')
}

// 模拟第一回合已经保存，回包途中网络断开。只丢弃响应，不改写游戏数据。
async function loseReply() {
  const expectedVersion = state.version + 1
  let saved
  await page.route(
    '**/api/action',
    async (route) => {
      const r = await route.fetch()
      saved = (await r.json()).state
      await page.context().setOffline(true)
      await route.abort('internetdisconnected')
    },
    { times: 1 }
  )
  await click('turn')
  await page
    .locator('#connection')
    .filter({ hasText: /断开|连接|网络|离线/ })
    .waitFor()
  assert.equal(saved.version, expectedVersion)
  await photo('offline')
  await response('state', () => page.context().setOffline(false))
  assert.deepEqual(state, saved)
  await page.locator('.roundn').filter({ hasText: '第 2 回合' }).waitFor()
  await page.context().close()
  await open(false)
  assert.deepEqual(state, saved)
  await page.locator('.roundn').filter({ hasText: '第 2 回合' }).waitFor()
  await photo('resume')
}

const puzzles = {
  seal: [2, 0, 1],
  net: [2, 0, 1],
  sluice: [0, 0, 1],
  wheel: [0, 0],
  organ: [0, 1, 1, 0],
  star: [1, 2, 0],
  echo: [0, 0, 1, 1, 1]
}
async function dialogue() {
  let seq = 0
  for (let n = 0; state.panel; n++) {
    assert(n < 25, '剧情未推进 ' + state.panel.point)
    const p = state.panel
    if (n === 0 && (p.kind === 'puzzle' || p.point === 'elder')) {
      await page.locator('.dialog .speech').waitFor()
      await page.waitForTimeout(400)
      await photo(p.kind === 'puzzle' ? 'puzzle-' + p.point : 'elder')
    }
    if (p.kind === 'ending') {
      await page.getByText(p.text, { exact: false }).first().waitFor()
      await page.waitForTimeout(1100)
      if (p.speaker === '远山') {
        assert.equal(p.text.match(/呜/g)?.length, 3)
        await photo('echo')
        await transfer('ending-resume', '.dialog.ending')
      }
      if (p.speaker === '晨曦村') await photo('sunrise')
    }
    if (p.choices.length) {
      const choice = p.kind === 'puzzle' ? puzzles[p.point][seq++] : p.choices[0].id
      assert.notEqual(choice, undefined, p.point + ' 谜题中断')
      await act('choose', 'choose:' + choice)
    } else {
      await act('next', 'next')
    }
  }
}

async function order(skill) {
  await click('skill:' + skill)
  const options = page.locator('button[data-do^="target:"]:visible')
  if (await options.count()) await press(options.first())
}

async function fight() {
  const { id, before } = state.battle
  let failing = !mobile && id === 'gate'
  let transferred = false
  let count = 0
  while (state.battle) {
    assert(++count < 48, '回合数异常 ' + id)
    const b = state.battle
    if (b.defeated) {
      assert(failing, '意外战败 ' + id)
      await control('retry').waitFor()
      await photo('defeat')
      await act('retry', 'retry')
      assert.equal(state.battle.round, 1)
      assert.deepEqual(state.party, before.party)
      assert.deepEqual(state.items, before.items)
      failing = false
      log('战败后重试验证成功')
      continue
    }
    await page
      .locator('.roundn')
      .filter({ hasText: '第 ' + b.round + ' 回合' })
      .waitFor()
    if (id === 'dragon' && b.rope === 0 && !transferred) {
      assert.ok(b.lock > 0)
      await transfer('dragon-resume', '.combat')
      transferred = true
    }
    if ((await control('fast').innerText()).includes('1')) await click('fast')
    if (count === 1) {
      await photo('battle-' + id)
      if (failing) {
        await order('attack')
        await click('undo')
      }
    }
    const team = state.party.filter((a) => a.hp > 0)
    for (const a of team) {
      const active = page.locator('.lineup .active')
      await active.filter({ hasText: a.name }).waitFor()
      const skill = { hero: 'slash', ranger: 'arrow', mage: 'lightning', healer: 'glow' }[a.id]
      const available = async (name) =>
        (await page.locator('[data-do="skill:' + name + '"]:visible:enabled').count()) > 0
      if (failing) await order('guard')
      else if (id === 'dragon') {
        if (await available('shoot')) await order('shoot')
        else if (!b.rope && (await available('spark'))) await order('spark')
        else await order('untie')
      } else await order((await available(skill)) ? skill : 'attack')
    }
    if (failing && b.round === 1) await loseReply()
    else await act('turn', 'turn')
    if (state.battle && !state.battle.defeated) assert.equal(state.battle.round, b.round + 1)
  }
  if (id === 'dragon') assert.ok(transferred)
  assert.equal(state.panel?.kind, 'victory')
  log('胜利', id, count, '轮，等级', state.party[0].level)
  await dialogue()
}

async function travel() {
  await control('lead').waitFor()
  const ids = await page.locator('#labels .quest').evaluateAll((nodes) => nodes.map((n) => n.dataset.point))
  const id = ids.length > 1 ? (mobile ? 'toChurch' : 'toMill') : ids[0]
  assert(id, '缺少主线目标')
  log('前往', state.map, id, '存档', state.version)
  if (ids.length > 1) {
    assert(ids.includes(id))
    await click('lead')
    await control('poi:' + id).waitFor()
    await photo('fork')
  }
  const req = await act('interact', ids.length > 1 ? 'poi:' + id : 'lead')
  assert.equal(req.id, id)
  await dialogue()
  if (state.battle) await fight()
  assert.deepEqual(failures, [])
  return id
}

async function shop() {
  await click('atlas')
  await act('interact', 'poi:shop')
  const before = state.gold
  await act('buy', 'buy:sword')
  assert.equal(state.gold, before - 25)
  assert.equal(state.items.sword, 1)
  await photo('shop')
  await act('close', 'close')
  await control('bag').waitFor()
  if (mobile) await click('bag')
  else await page.keyboard.press('b')
  const attack = state.party[0].atk
  await act('equip', 'equip:sword')
  assert.equal(state.party[0].atk, attack + 6)
  assert.equal(state.party[0].weapon, 'sword')
  await photo('bag')
  if (mobile) await click('back')
  else await page.keyboard.press('Escape')
}

// 和 Stage 一样将单帧推进限制在 60 毫秒，软件渲染较慢时也能停在桥面上。
function animationTime(ms) {
  return page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        let elapsed = 0
        let last = performance.now()
        function step(now) {
          elapsed += Math.min(60, Math.max(0, now - last))
          last = now
          if (elapsed >= duration) resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }),
    ms
  )
}

async function resumeOnBridge() {
  await control('lead').waitFor()
  await animationTime(650)
  const pad = await page.locator('#stick').boundingBox()
  assert(pad, '未显示触控摇杆')
  const finger = await page.context().newCDPSession(page)
  try {
    const point = { x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.15 }
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await animationTime(860)
    await response(
      'action',
      () =>
        finger.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: []
        }),
      'save'
    )
  } finally {
    await finger.detach()
  }
  const pos = state.position
  assert(pos && pos.z < 0.34 && pos.z > -5.34 && Math.abs(pos.x) < 1.19, '未停在桥面上')
  await photo('bridge')
  // 续玩后再存一次，核对场景里的实际坐标，避免读到正确存档却回到森林入口。
  for (let i = 0; i < 2; i++) {
    await click('pause')
    await act('save', 'home')
    assert.deepEqual(state.position, pos)
    await control('start').waitFor()
    await response('state', () => click('start'))
    await control('lead').waitFor()
    if (i === 0) {
      await animationTime(600)
      await photo('bridge-resume')
    }
  }
  log('手机摇杆过桥，标题续玩坐标一致', pos)
}

try {
  await mkdir('local-docs', { recursive: true })
  await open(true)
  await control('lead').waitFor()
  await photo('village')
  for (let n = 0; !state.completed; n++) {
    assert(n < 55, '未能推进主线')
    const id = await travel()
    if (mobile && id === 'bridge') await resumeOnBridge()
    if (id === 'gate') {
      assert(state.party[0].level > 1)
      await shop()
    }
    if (id === 'net')
      assert.deepEqual(
        state.party.map((a) => a.id),
        ['hero', 'ranger']
      )
    if (id === 'millBack') assert.equal(state.party[mobile ? 3 : 2].id, 'mage')
    if (id === 'churchBack') assert.equal(state.party[mobile ? 2 : 3].id, 'healer')
    if (id === (mobile ? 'churchBack' : 'millBack')) await transfer('third-member', '.hud')
    if (id === (mobile ? 'toMill' : 'toChurch')) await transfer('second-route', '.hud')
  }
  await page.locator('.finale').waitFor()
  assert.equal(state.completed, true)
  await photo('finished')
  assert.deepEqual(failures, [])
  log('完成第一章，存档版本', state.version)
} catch (e) {
  if (page && !page.isClosed()) {
    log(
      '当前页面',
      await page
        .locator('body')
        .innerText()
        .catch(() => ''),
      '存档版本',
      state?.version
    )
    await photo('failure').catch(() => {})
  }
  throw e
} finally {
  await browser.close()
}
