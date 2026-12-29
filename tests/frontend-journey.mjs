import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { advance } from '../server/engine.ts'
import { samples } from './frontend-samples.mjs'

// 载入固定节点，使用服务端引擎处理真实界面发出的命令。跨设备、存档和地图另有端到端测试。
const { sunrise, states } = samples()
let s = sunrise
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
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    locale: 'zh-CN'
  })
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(String(e))
  })
  await page.routeWebSocket(/^ws:\/\/web:5190\/\?token=/, () => {})
  const answer = (route) => route.fulfill({ json: { state: s, username: '星辰', events: [] } })
  await page.route('**/api/state*', answer)
  await page.route('**/api/action', (route) => {
    const cmd = route.request().postDataJSON()
    assert.equal(cmd.version, s.version)
    advance(s, cmd.action)
    ++s.version
    console.log(s.version, cmd.action.type, cmd.action.id || '', s.map)
    return answer(route)
  })
  const action = (id) => page.locator(`[data-do="${id}"]`).first()
  const click = async (...ids) => {
    for (const id of ids) await action(id).tap()
  }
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
  await page.goto('http://web:5190/', { waitUntil: 'domcontentloaded' })
  await action('account').waitFor()
  await click('start')
  await action('continue').waitFor()
  await photo('sunrise')
  await click('continue')
  await action('atlas').waitFor()
  assert.ok(s.flags.dawn)
  assert.equal(s.party[0].name, '雨禾')
  const version = s.version
  s = states.get('road')
  s.version = version + 1
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await action('page:1').waitFor()
  for (let i = 1; i <= 6; i++) {
    await click('page:' + i)
    assert.equal(await page.locator('.letter p').textContent(), s.legacy.epilogues.road[i])
  }
  await action('replay').waitFor()
  await photo('afterword')
  await click('replay', 'node:capital')
  assert.match(await page.locator('#layer').innerText(), /唯一机芯待定/)
  await click('node:finale')
  assert.match(await page.locator('#layer').innerText(), /机芯已交给渡船/)
  await click('node:church', 'job:mage', 'story:road')
  assert.equal(await action('gift:whistle').count(), 0)
  await page.locator('#replay [name=name]').fill('春风')
  await page.locator('#replay [type=submit]').tap()
  await action('depart').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('#replay [type=submit]').tap()
  assert.match(await page.locator('#layer').innerText(), /春风 · 魔法师/)
  assert.match(await page.locator('#layer').innerText(), /雷恩 · 剑盾战士/)
  for (const [width, height] of [
    [1366, 768],
    [844, 390],
    [667, 375]
  ]) {
    await page.setViewportSize({ width, height })
    for (const expanded of [false, true]) {
      const summary = page.locator('.world-preview summary')
      if (expanded) {
        await summary.tap()
        await page.waitForFunction(() => {
          const p = document.querySelector('.world-preview details[open] p')
          if (!p) return false
          const { x, y } = p.getBoundingClientRect()
          return p.contains(document.elementFromPoint(x + 5, y + 6))
        })
      }
      const visible = await page.locator('#layer .pick button').evaluateAll((buttons) =>
        buttons.every((button) => {
          const { x, y, width, height, bottom } = button.getBoundingClientRect()
          return (
            bottom <= innerHeight &&
            [2, height - 2].every((dy) => button.contains(document.elementFromPoint(x + width / 2, y + dy)))
          )
        })
      )
      assert.equal(visible, true, '底部确认及返回按钮均完整露出')
      await photo('node-' + width + (expanded ? '-gear' : ''))
      if (expanded) await summary.tap()
    }
  }
  await click('depart')
  await action('atlas').waitFor()
  assert.equal(s.journey.story, 'road')
  assert.deepEqual(
    s.party.map((a) => a.id),
    ['mage', 'ranger', 'hero']
  )
  await click('pause', 'explore', 'switch')
  await page.locator('#layer .window').waitFor({ state: 'detached' })
  await click('pause')
  assert.equal(await action('replay').count(), 0)
  await click('resume', 'switch')
  await page.locator('#layer .window').waitFor({ state: 'detached' })
  assert.equal(s.party[0].name, '春风')
  assert.equal(s.journey.story, 'road')
  await click('pause', 'replay', 'job:healer', 'gift:mirror', 'gift:none', 'gift:knot', 'gift:whistle')
  await page.locator('#replay [name=name]').fill('晨光')
  await page.locator('#replay [type=submit]').tap()
  await click('depart')
  await action('atlas').waitFor()
  await page.locator('#layer .window').waitFor({ state: 'detached' })
  assert.equal(s.journey.keepsake, 'whistle')
  assert.equal(s.party.length, 1)
  assert.equal(s.party[0].name, '晨光')
  assert.deepEqual(s.legacy.endings, ['road'])
  assert.deepEqual(errors, [])
  console.log('日出、末页、节点换职、双档恢复、纪念物互斥通过')
} finally {
  await browser.close()
}
