import { strict as assert } from 'node:assert'
import { advance, initialState } from '../server/engine.ts'
import { actor } from '../server/party.ts'
import { begin } from '../server/battle.ts'
import { chromium } from 'playwright-core'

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
try {
  const page = await browser.newPage({ hasTouch: true, locale: 'zh-CN', deviceScaleFactor: 1 })
  const photo = async (name) => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations === 1)
          .map((a) => a.finished.catch(() => {}))
      )
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    await page.screenshot({ path: 'local-docs/' + name + '.png' })
  }
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.routeWebSocket(/^ws:\/\/web:5190\/\?token=/, () => {})
  await page.goto('http://web:5190/', { waitUntil: 'domcontentloaded' })
  const action = (id) => page.locator(`[data-do="${id}"]`).first()
  await action('start').waitFor()
  async function layer(id, name) {
    await action(id).tap()
    await page.locator('#layer [role="dialog"]').waitFor()
    assert.equal(await page.locator('#ui').evaluate((ui) => ui.inert), true)
    const highest = await page.evaluate(() => {
      const probe = document.querySelector('#ui .tools')
      // 取消 inert 后测试实际绘制顺序，不让点击穿透保护掩盖层级回归。
      const root = document.querySelector('#ui')
      root.inert = false
      const { x, y, width, height } = probe.getBoundingClientRect()
      const layer = document.elementFromPoint(x + width / 4, y + height / 2).closest('#layer')
      root.inert = true
      return !!layer
    })
    assert.ok(highest)
    await photo(name)
    await page.locator('#layer [data-do="back"]').first().tap()
    assert.equal(await page.locator('#ui').evaluate((ui) => ui.inert), false)
    console.log('弹窗遮挡、关闭与恢复', name)
  }
  for (const [width, height] of [
    [1366, 768],
    [667, 375]
  ]) {
    await page.setViewportSize({ width, height })
    await layer('help', 'layers-' + width)
  }
  await layer('login', 'login')

  // 用真实引擎在浏览器旁驱动局部场景，HTTP 替身和固定队伍只用于界面验证。
  let state = initialState()
  state.flags = { named: true, ridgeAnchor: true, ridgeArrow: true }
  state.party = ['hero', 'ranger', 'mage', 'healer'].map((id) => actor(id, 9, 0))
  let sent
  const present = (route, events = []) => route.fulfill({ json: { username: '界面测试', state, events } })
  await page.route('**/api/state*', (r) => present(r))
  await page.route('**/api/action', (r) => {
    sent = r.request().postDataJSON().action
    const events = advance(state, sent)
    state.version++
    return present(r, events)
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await action('account').waitFor()
  await action('start').tap()
  for (const visible of [false, true]) {
    await action('pause').tap()
    await action('markers').tap()
    await page.keyboard.press('Escape')
    await page.waitForFunction((show) => document.querySelector('#labels').hidden !== show, visible)
    assert.equal(await action('lead').count(), Number(visible))
    assert.equal(await page.evaluate(() => localStorage.getItem('markers')), String(Number(visible)))
    if (!visible) await photo('landmarks-off')
  }
  console.log('路标关闭、恢复、设置持久化')
  await layer('bag', 'bag')
  await layer('atlas', 'atlas')
  state.map = 'ridge'
  begin(state, 'ridgeEscort')
  state.version++
  await action('arrange').waitFor()
  await layer('arrange', 'arrange')
  await photo('orders')
  await action('skill:steady').tap()
  assert.equal(await page.locator('.lineup em').count(), 2)
  assert.match(await page.locator('.plan').innerText(), /已卡盘.*预计前进/)
  await action('amend:ranger').tap()
  assert.equal(await page.locator('.lineup em').count(), 0)
  await action('skill:pull').tap()
  await action('skill:steady').tap()
  assert.equal(await page.locator('.lineup em').count(), 2)
  await action('skill:pull').tap()
  assert.match(await page.locator('.plan').innerText(), /溢出/)
  await action('skill:guard').tap()
  await layer('forecast', 'preview')
  await action('turn').tap()
  await action('skip').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.roundn').filter({ hasText: '第 2 回合' }).waitFor()
  assert.equal(sent.moves.length, 3)
  assert.equal(state.battle.field.progress, 1)
  await photo('retract')
  console.log('护车、双人占位和释放、溢出、阵型与跳过演出')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
