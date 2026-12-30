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

const baseURL = new URL(process.env.QA_BASE_URL || 'http://web:5190/')
assert.ok(['http://web:5190/', 'https://web/'].includes(baseURL.href), '仅支持本机 Compose 测试环境')
const certSPKI = process.env.QA_CERT_SPKI
if (certSPKI) assert.match(certSPKI, /^[a-zA-Z0-9+/]{43}=$/)
const mobile = process.env.QA_MOBILE === '1'
let touch = mobile
const profile = mobile ? 'mobile' : 'pc'
const hero = mobile ? 'mage' : 'hero'
const companion = mobile ? 'hero' : 'mage'
const player = mobile ? '晨钟' : '小满'
const peace = { wolf: [1, 2, 0], rat: [1, 0, 2], ghost: [2, 0, 1] }
const encounters = new Set()
const username = 'qa_' + profile + '_' + randomBytes(7).toString('hex')
const password = randomBytes(16).toString('hex')
const failures = []
const lite = process.env.QA_LITE === '1'
const startBrowser = () =>
  chromium.launch({
    timeout: 120000,
    executablePath: '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--disable-background-networking',
      '--disable-extensions',
      ...(certSPKI ? ['--ignore-certificate-errors-spki-list=' + certSPKI] : []),
      ...(lite
        ? [
            '--no-zygote',
            '--single-process',
            '--in-process-gpu',
            '--renderer-process-limit=1',
            '--disable-default-apps',
            '--disable-component-update'
          ]
        : []),
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--enable-gpu',
      '--disable-gpu-sandbox',
      '--use-gl=angle',
      '--use-angle=gl-egl'
    ],
    env: {
      ...process.env,
      LP_NUM_THREADS: process.env.QA_THREADS || (lite ? '1' : '2'),
      LIBGL_ALWAYS_SOFTWARE: '1',
      EGL_PLATFORM: 'surfaceless'
    }
  })
let browser = await startBrowser()
// 单进程 Chromium 无法在关闭最后一个上下文后继续复用。
async function closeContext() {
  if (lite) {
    await browser.close()
    browser = await startBrowser()
  } else await page.context().close()
}
const startTime = Date.now()
const log = (...args) => console.log(Math.round((Date.now() - startTime) / 1000) + 's', ...args)
let page, state
const control = (id) => page.locator('[data-do="' + id + '"]:visible').first()
const press = (element) => (touch ? element.tap() : element.click())
const click = (id) => press(control(id))
async function openPopup(id) {
  await click(id)
  const covered = await page.locator('#ui').evaluate((ui) => {
    // inert 会跳过背景的命中检测，即使图标画在弹窗上方。同步解除后按绘制顺序检查。
    const tools = ui.querySelectorAll('.tools button')
    if (!ui.inert || !tools.length) return false
    ui.inert = false
    try {
      return [...tools].every((button) => {
        const { x, y, width, height } = button.getBoundingClientRect()
        return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('#layer')
      })
    } finally {
      ui.inert = true
    }
  })
  assert.ok(covered, id + ' 弹窗及遮罩应覆盖背景工具栏')
}
async function photo(label) {
  if (label === 'title' || label === 'finished') await page.waitForTimeout(800)
  if (label.startsWith('room-')) await page.waitForTimeout(400)
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations === 1)
        .map((a) => a.finished.catch(() => {}))
    )
  )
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
async function rotateAcross(id) {
  // 从角色身上拖到另一个按钮上松手，不能触发换职业或结束试穿。
  const center = async (node) => {
    const { x, y, width, height } = await node.boundingBox()
    return { x: x + width / 2, y: y + height / 2 }
  }
  const start = await center(page.locator('.turntable-grip'))
  const end = await center(control(id))
  if (touch) {
    const finger = await page.context().newCDPSession(page)
    try {
      await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
      await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] })
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally {
      await finger.detach()
    }
  } else {
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y, { steps: 3 })
    await page.mouse.up()
  }
  await click('rotate:front')
  await page.keyboard.press('ArrowLeft')
}
async function open(register) {
  const context = await browser.newContext({
    viewport: touch ? { width: 844, height: 390 } : { width: 960, height: 600 },
    deviceScaleFactor: lite ? 0.6 : 1,
    isMobile: touch,
    hasTouch: touch,
    locale: 'zh-CN'
  })
  page = await context.newPage()
  page.setDefaultTimeout(lite ? 150000 : 60000)
  // 试玩只取本次加载的版本，避免开发服务器在修改其他文件时刷新进行中的战斗。
  await page.routeWebSocket(/^ws:\/\/web:5190\/\?token=/, () => {})
  page.on('pageerror', (err) => {
    failures.push(err.message)
    log('浏览器异常', err.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname !== '/api/state') log('请求异常', r.status(), r.url())
  })
  await page.goto(baseURL.href, { waitUntil: 'domcontentloaded' })
  await control('start').waitFor()
  if (register) await photo('title')
  await openPopup(register ? 'start' : 'login')
  await page.locator('#auth input[name="username"]').fill(username)
  await page.locator('#auth input[name="password"]').fill(password)
  await response(register ? 'register' : 'login', () => press(page.locator('#auth [type=submit]')))
  log(register ? '创建独立试玩账号' : '新浏览器登录', username, '存档', state.version)
  if (register) {
    assert.equal(state.flags.creating, true)
    const input = page.locator('#creator [name=name]')
    await input.fill(player)
    await page.keyboard.press('Home')
    assert.equal(await input.evaluate((el) => el.selectionStart), 0)
    await click('role:ranger')
    await click('role:' + hero)
    await rotateAcross('role:healer')
    assert.equal(await control('role:' + hero).getAttribute('aria-pressed'), 'true')
    assert.equal(await input.inputValue(), player)
    await page.waitForTimeout(500)
    await photo('create')
    await response('action', () => press(page.locator('#creator [type=submit]')), 'create')
    assert.equal(state.party[0].name, player)
    assert.equal(state.party[0].id, hero)
  }
}

async function transfer(label, visible) {
  const saved = state
  await closeContext()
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
  await closeContext()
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
      const choice =
        mobile && peace[p.point] && p.step >= 1
          ? p.step === 1
            ? 'peace'
            : peace[p.point][p.step - 2]
          : p.kind === 'puzzle'
            ? puzzles[p.point][seq++]
            : p.choices[0].id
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
  encounters.add(id)
  if (id === 'watcher') {
    const [a, b, ...others] = state.battle.formation
    assert.equal(others.length, 2)
    await openPopup('arrange')
    await click('swap:' + a)
    await act('formation', 'swap:' + b)
    assert.deepEqual(state.battle.formation, [b, a, ...others])
    await photo('four-ranks')
    await click('back')
  }
  if (id === 'sentinel' || id === 'dragon') assert.deepEqual(state.battle.formation, state.lastFormation)
  if (id === 'boar') {
    const start = state.battle.formation
    await openPopup('arrange')
    await click('swap:' + start[0])
    await act('formation', 'swap:' + start[1])
    assert.equal(state.battle.enemies[0].target, start[1])
    assert.deepEqual(state.battle.formation, [start[1], start[0]])
    await photo('formation')
    await click('swap:' + start[1])
    await act('formation', 'swap:' + start[0])
    assert.deepEqual(state.battle.formation, start)
    await click('back')
  }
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
    if (b.round > 1) assert.equal(await control('arrange').count(), 0)
    const normal = id === 'boar' && b.round <= 2 && !mobile
    if ((await control('fast').innerText()).includes('1') !== normal) await click('fast')
    if (count === 1) {
      await photo('battle-' + id)
      if (failing) {
        await order('attack')
        await click('undo')
      }
    }
    const team = b.formation.map((id) => state.party.find((a) => a.id === id)).filter((a) => a.hp > 0)
    for (const a of team) {
      const active = page.locator('.lineup .active')
      await active.filter({ hasText: a.name }).waitFor()
      const skill = { hero: 'slash', ranger: 'arrow', mage: 'lightning', healer: 'glow' }[a.id]
      const available = async (name) =>
        (await page.locator('[data-do="skill:' + name + '"]:visible:enabled').count()) > 0
      if (failing) await order('guard')
      else if (id === 'boar' && a.id === 'hero' && b.round <= 2)
        await order(b.round === 1 ? 'guard' : 'cover')
      else if (id === 'dragon') {
        if (await available('shoot')) await order('shoot')
        else if (!b.rope && (await available('spark'))) await order('spark')
        else await order('untie')
      } else await order((await available(skill)) ? skill : 'attack')
    }
    if (failing && b.round === 1) await loseReply()
    else await act('turn', 'turn')
    if (!normal && !(failing && b.round === 1) && (failing || process.env.QA_SKIP === '1')) {
      const skip = control('skip')
      await skip.waitFor({ timeout: 1200 }).catch(() => {})
      if (await skip.isVisible()) await skip.click({ timeout: 800 }).catch(() => {})
    }
    if (state.battle && state.battle.round > 1) assert.deepEqual(state.lastFormation, b.formation)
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
  assert.equal(ids.length, 1, '主线只有一处下一站')
  const id = ids[0]
  log('前往', state.map, id, '存档', state.version)
  const req = await act('interact', 'lead')
  assert.equal(req.id, id)
  await dialogue()
  if (state.battle) await fight()
  assert.deepEqual(failures, [])
  return id
}

async function gotoPoint(id) {
  log('探访', id)
  const room = state.room
  await click('atlas')
  // 站在门口时，地图和下层的就近交互按钮会同时指向这扇门。
  const pin = page.locator('.atlas-map [data-do="poi:' + id + '"]')
  const outside = id.endsWith('Door') ? await page.locator('#ui .hud').elementHandle() : null
  const request = await response('action', () => press(pin), 'interact')
  assert.equal(request.postDataJSON().action.id, id)
  if (outside) {
    await page.waitForFunction((hud) => hud.hidden || !hud.isConnected, outside)
    assert.ok(
      await outside.evaluate(
        (hud) => hud.hidden && !hud.querySelector('[data-do="atlas"]').getClientRects().length
      ),
      id + ' 进门时室外地图不应再响应点击'
    )
    await outside.dispose()
  }
  if (state.room !== room) {
    const marker = state.room ? state.room + 'Exit' : room + 'Door'
    await page.locator('#labels [data-point="' + marker + '"]').waitFor({ state: 'attached' })
  }
}
async function visit(room, id) {
  await gotoPoint(room + 'Door')
  assert.equal(state.room, room)
  await control('atlas').waitFor()
  await page.waitForTimeout(500)
  await photo('room-' + room)
  await gotoPoint(id)
  assert.equal(state.panel.point, room === 'baker' ? 'note' : id)
  if (room === 'machine' || room === 'chime') {
    await act('choose', 'choose:' + (room === 'machine' ? 'plus' : 'call'))
    await act('close', 'close')
  } else await dialogue()
  if (room === 'post') {
    await transfer('room-resume', '.hud')
    await control('lead').filter({ hasText: '钟匠小屋' }).waitFor()
  }
  if (room === 'chime') {
    await gotoPoint('letterTray')
    await act('choose', 'choose:deliver')
    assert.equal(state.flags.mailDelivered, true)
    await photo('mail-delivered')
    await dialogue()
  }
  await gotoPoint(room + 'Exit')
  assert.equal(state.room, undefined)
  assert.equal(state.entry, room + 'Door')
  log('已探访', room)
}
async function shop() {
  const item = mobile ? 'staff' : 'sword'
  await gotoPoint('shopDoor')
  assert.equal(state.room, 'shop')
  await photo('room-shop')
  await gotoPoint('mirror')
  await act('choose', 'choose:' + item)
  assert.equal(state.panel.preview, item)
  const tried = state
  await rotateAcross('choose:cancel')
  await photo('mirror-preview')
  await act('choose', 'choose:cancel')
  assert.equal(state.version, tried.version + 1)
  assert.deepEqual(state.party, tried.party)
  assert.equal(state.gold, tried.gold)
  assert.deepEqual(state.position, tried.position)
  await page.locator('.turntable').waitFor({ state: 'detached' })
  assert.equal(state.party[0].weapon, null)
  await gotoPoint('shop')
  const before = state.gold
  await act('buy', 'buy:' + item)
  assert.equal(state.gold, before - 25)
  assert.equal(state.items[item], 1)
  await photo('shop')
  await act('close', 'close')
  await control('bag').waitFor()
  if (mobile) await click('bag')
  else await page.keyboard.press('b')
  const attack = state.party[0].atk
  await act('equip', 'equip:' + item)
  assert.equal(state.party[0].atk, attack + 6)
  assert.equal(state.party[0].weapon, item)
  await photo('bag')
  if (mobile) await click('back')
  else await page.keyboard.press('Escape')
  await gotoPoint('shopExit')
}

async function deliverFlour() {
  await gotoPoint('toVillage')
  await gotoPoint('bakerDoor')
  const gold = state.gold,
    herbs = state.items.herb
  await gotoPoint('baker')
  assert.equal(state.gold, gold + 40)
  assert.equal(state.items.herb, herbs + 3)
  assert.ok(!state.items.flour)
  await photo('baked')
  await transfer('saved-bread', '.dialog')
  await dialogue()
  await gotoPoint('bakerExit')
  await gotoPoint('bakerDoor')
  await gotoPoint('baker')
  assert.match(state.panel.text, /领到早餐/)
  assert.equal(state.gold, gold + 40)
  assert.equal(state.items.herb, herbs + 3)
  await dialogue()
  await gotoPoint('bakerExit')
  await gotoPoint('innDoor')
  await gotoPoint('hearth')
  await act('choose', 'choose:ranger')
  assert.match(state.panel.text, /诺尔/)
  await photo('party-chat')
  await act('close', 'close')
  await gotoPoint('innExit')
  await gotoPoint('forestExit')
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
  for (const id of ['bag', 'atlas', 'journal']) {
    await openPopup(id)
    const close = page.locator('#layer header [aria-label="关闭"]')
    await press(close)
    await close.waitFor({ state: 'hidden' })
  }
  await openPopup('pause')
  const beforeRestart = structuredClone(state)
  await click('restart')
  await click('role:healer')
  await page.locator('#creator [name=name]').fill('另一位')
  await press(page.locator('#creator [type=submit]'))
  await click('back')
  await click('back')
  await control('lead').waitFor()
  assert.deepEqual(state, beforeRestart)
  if (!mobile) {
    await visit('elder', 'villageMap')
    await visit('baker', 'baker')
    await visit('inn', 'guestbook')
    await visit('post', 'mailbag')
    await visit('chime', 'sampleBell')
  }
  for (let n = 0; !state.completed; n++) {
    assert(n < 55, '未能推进主线')
    const id = await travel()
    if (mobile && id === 'bridge') await resumeOnBridge()
    if (id === 'gate') {
      log('村口教学完成')
      assert(state.party[0].level > 1)
      await shop()
    }
    if (id === 'net')
      assert.deepEqual(
        state.party.map((a) => a.id),
        [hero, 'ranger']
      )
    if (id === 'toMill' && !mobile) {
      await visit('machine', 'gears')
      await visit('grain', 'pawMarks')
      await gotoPoint('flour')
      await dialogue()
      assert.equal(state.items.flour, 1)
    }
    if (id === 'millBack') {
      assert.equal(state.party[2].id, companion)
      await transfer('third-member', '.hud')
      if (!mobile) await deliverFlour()
    }
    if (id === 'churchBack') assert.equal(state.party[3].id, 'healer')
    if (id === 'toChurch') await transfer('second-route', '.hud')
  }
  await page.locator('.finale').waitFor()
  await control('continue').waitFor()
  assert.equal(state.completed, true)
  assert.equal(encounters.size, mobile ? 7 : 10)
  assert.equal(state.party[0].name, player)
  await photo('finished')
  await click('home')
  await click('account')
  await click('rename')
  const after = '云上'
  await page.locator('#rename [name=name]').fill(after)
  await response('action', () => press(page.locator('#rename [type=submit]')), 'rename')
  assert.ok(state.completed)
  assert.equal(state.party[0].name, after)
  await click('account')
  await page.locator('.profile').filter({ hasText: after }).waitFor()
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
