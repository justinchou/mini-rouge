import { strict as assert } from 'node:assert'
import { randomBytes, randomUUID } from 'node:crypto'
import { chromium } from 'playwright-core'

const origin = 'http://web:5190'
const password = process.env.MINI_ROUGE_ADMIN_PASSWORD
assert.ok(password, '仅在 scripts/verify.sh 隔离环境运行')
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-background-networking', '--disable-gpu']
})
try {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    timezoneId: 'America/New_York',
    locale: 'zh-CN'
  })
  const page = await context.newPage()
  // 共享工作树中的其他岗位可能触发开发服务器整页重载。
  await page.routeWebSocket('ws://web:5190/**', () => {})
  const errors = []
  page.on('pageerror', (error) => errors.push(error.name))
  const capture = async (name) => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
    await page.screenshot({ path: '/app/local-docs/' + name + '.png', fullPage: true })
  }
  await page.goto(origin + '/admin/')
  await page.locator('form').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await capture('login')
  await page.locator('input').fill(randomBytes(24).toString('hex'))
  await page.locator('form button').click()
  await page.getByText('运营口令错误').waitFor()
  await page.evaluate((value) => {
    document.querySelector('input').value = value
  }, password)
  await page.locator('form button').click()
  await page.locator('#dashboard').waitFor()
  assert.equal(await page.textContent('#accounts'), '0')
  assert.equal(await page.textContent('#playMs'), '00:00:00')
  assert.equal(await page.textContent('#plot > div:last-child span'), '0')
  assert.equal(await page.textContent('#plot > div:first-child span'), '—')
  assert.ok(
    await page
      .locator('.missing > div')
      .first()
      .evaluate((el) => el.offsetHeight <= 6)
  )
  await capture('empty')

  const { request } = context
  const player = async (path, data) => {
    const response = await request.post(origin + '/api/' + path, { data })
    assert.equal(response.status(), 200)
    return response.json()
  }
  const register = () =>
    player('register', {
      username: 'qa_' + randomBytes(6).toString('hex'),
      password: randomBytes(16).toString('hex')
    })
  await register()
  const { username } = await register()
  const command = { type: 'create', name: '晨曦', role: 'hero' }
  const { state } = await player('action', { username, version: 0, requestId: randomUUID(), action: command })
  const read = async () => {
    const report = await request.get(origin + '/api/admin/summary')
    assert.equal(report.status(), 200)
    return report.json()
  }
  assert.equal((await read()).playMs, 0)
  // 用单独页面驱动真实前端模块及 API，不依赖仍在制作的游戏镜头与音效。
  const client = await context.newPage()
  client.on('pageerror', (error) => errors.push(error.name))
  await client.goto(origin + '/crest.svg')
  await client.evaluate(async () => {
    window.setActivity = (await import('/src/activity.ts')).setActivity
  })
  const signal = (user) => client.evaluate((name) => window.setActivity(name), user)
  const events = []
  client.on('response', (r) => {
    if (!r.url().endsWith('/api/activity')) return
    const data = r.request().postDataJSON()
    events.push([data.end ? 'end' : data.stream ? 'tick' : 'begin', r.status()])
  })
  const observe = () => client.waitForResponse(origin + '/api/activity', { timeout: 16_000 })
  await signal(null)
  await client.keyboard.press('ArrowRight')
  assert.equal(events.length, 0)
  await Promise.all([observe(), signal(username)])
  await signal(username)
  await signal(username)
  await observe()
  await Promise.all([observe(), signal(null)])
  assert.deepEqual(events, [
    ['begin', 200],
    ['tick', 200],
    ['end', 200]
  ])
  const settled = await read()
  assert.ok(settled.playMs >= 7_500 && settled.playMs <= 16_000)
  assert.equal(settled.todayActive, 1)
  assert.equal(settled.weeklyActive, 1)
  await Promise.all([observe(), signal(username)])
  await Promise.all([observe(), client.evaluate(() => window.dispatchEvent(new Event('blur')))])
  assert.deepEqual(events.slice(-2), [
    ['begin', 200],
    ['end', 200]
  ])
  await signal(null)
  const report = await read()
  await client.keyboard.press('ArrowLeft')
  await client.close()
  await page.bringToFront()
  await Promise.all([page.waitForResponse(origin + '/api/admin/summary'), page.locator('#refresh').click()])
  await page.locator('#refresh:enabled').waitFor()
  assert.equal(await page.textContent('#accounts'), '2')
  assert.equal(await page.textContent('#todayActive'), '1')
  assert.equal(await page.textContent('#weeklyActive'), '1')
  const duration = new Date(report.playMs).toISOString().slice(11, 19)
  assert.equal(await page.textContent('#playMs'), duration)
  assert.equal(await page.textContent('tbody tr:first-child td:last-child'), duration)
  const start = new Date(report.startedAtMs + 8 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ')
  assert.equal(await page.textContent('#coverage'), start)
  assert.ok((await page.locator('#weeklyActive').evaluate((el) => el.parentElement.title)).includes(start))
  assert.equal(await page.locator('tbody tr').count(), 7)
  assert.equal(await page.locator('tbody .unavailable').count(), 6)
  assert.equal((await read()).playMs, report.playMs)
  await capture('overview')
  await page.locator('#duration').click()
  assert.equal(await page.locator('#duration').getAttribute('aria-pressed'), 'true')
  assert.match(await page.textContent('#plot > div:last-child span'), /秒/)
  await page.setViewportSize({ width: 390, height: 844 })
  await capture('phone')
  await page.setViewportSize({ width: 844, height: 390 })
  await capture('landscape')
  await page.setViewportSize({ width: 320, height: 620 })
  await capture('compact')
  await page.locator('#logout').click()
  await page.locator('form button:enabled').waitFor()
  assert.equal(await page.textContent('#accounts'), '')
  assert.equal((await request.get(origin + '/api/admin/summary')).status(), 401)
  const playerState = await (await request.get(origin + '/api/state')).json()
  assert.equal(state.version, playerState.state.version)
  assert.equal(playerState.username, username)
  assert.deepEqual(errors, [])
  console.log('运营登录、真实账号、独立计时与刷新、北京时间、退出隔离通过', {
    accounts: report.accounts,
    playMs: report.playMs,
    todayActive: report.todayActive,
    weeklyActive: report.weeklyActive
  })

  // 桌面实拍结束后仅加速浏览器时钟。服务端仍按实际经过的时间封顶。
  const idle = await context.newPage()
  await idle.clock.install()
  await idle.goto(origin + '/crest.svg')
  await idle.clock.pauseAt(new Date(Date.now() + 60_000))
  await idle.evaluate(async (name) => {
    const { setActivity } = await import('/src/activity.ts')
    setActivity(name)
  }, username)
  const pulses = []
  let sent = 0
  idle.on('request', (r) => {
    if (r.url() === origin + '/api/activity') sent++
  })
  const step = async (run) => {
    const [response] = await Promise.all([idle.waitForResponse(origin + '/api/activity'), run()])
    assert.equal(response.status(), 200)
    const { end, elapsedMs } = response.request().postDataJSON()
    pulses.push(end ? 'end' : (elapsedMs ?? 'start'))
    return elapsedMs
  }
  await step(() => idle.keyboard.press('ArrowUp'))
  for (let i = 1; i <= 7; i++) assert.equal(await step(() => idle.clock.runFor(8_000)), i * 8_000)
  assert.equal(await step(() => idle.clock.runFor(8_000)), 60_000)
  assert.equal(pulses.at(-1), 'end')
  await idle.clock.runFor(80_000)
  assert.equal(sent, pulses.length)
  await step(() => idle.keyboard.press('ArrowDown'))
  assert.equal(pulses.at(-1), 'start')
  await step(() =>
    idle.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
  )
  assert.equal(pulses.at(-1), 'end')
  const hidden = sent
  await idle.keyboard.press('ArrowLeft')
  await idle.clock.runFor(48_000)
  assert.equal(sent, hidden)
  console.log('加速浏览器时钟验证 60 秒空闲封顶、再次输入重开和模拟页面隐藏终止通过')
} finally {
  await browser.close()
}
