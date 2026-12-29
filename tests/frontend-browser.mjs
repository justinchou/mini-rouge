import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=gl-egl'],
  env: { ...process.env, LP_NUM_THREADS: '2', LIBGL_ALWAYS_SOFTWARE: '1', EGL_PLATFORM: 'surfaceless' }
})
const errors = []
try {
  const page = await browser.newPage({ hasTouch: true, locale: 'zh-CN' })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.routeWebSocket(/^ws:\/\/web:5190\/\?token=/, () => {})
  await page.goto('http://web:5190/', { waitUntil: 'domcontentloaded' })
  const action = (id) => page.locator(`[data-do="${id}"]`).first()
  await action('start').waitFor()
  for (const [width, height] of [[1366, 768], [667, 375]]) {
    await page.setViewportSize({ width, height })
    await action('help').tap()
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
    await page.screenshot({ path: `local-docs/layers-${width}.png` })
    await action('back').tap()
    assert.equal(await page.locator('#ui').evaluate((ui) => ui.inert), false)
    console.log('弹窗遮挡、关闭与恢复', width, height)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
