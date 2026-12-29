import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { advance } from '../server/engine.ts'
import { samples } from './frontend-samples.mjs'

// 正式客户端。测试端按需接续全程实走的游戏版本，保留输入、实景镜头和响应后的重绘。
const { states } = samples()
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
try {
  const page = await browser.newPage({
    hasTouch: true,
    locale: 'zh-CN',
    viewport: { width: 667, height: 375 }
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  let s = structuredClone(states.get('saltJi:view'))
  const byAction = (id) => page.locator('[data-do="' + id + '"]')
  const json = (route) => route.fulfill({ json: { state: s, username: '试灯人', events: [] } })
  await page.route('**/api/state*', json)
  await page.route('**/api/action', (route) => {
    const cmd = route.request().postDataJSON()
    assert.equal(cmd.version, s.version)
    const events = advance(s, cmd.action)
    assert.deepEqual(events, [])
    s.version++
    console.log('界面', s.version, cmd.action.id || cmd.action.type, s.panel?.point)
    return json(route)
  })
  await page.goto('http://web:5190/', { waitUntil: 'domcontentloaded' })
  await byAction('account').waitFor()
  await byAction('start').tap()
  const settled = async () => {
    await page.locator('[data-scene="' + s.panel.point + '"]').waitFor()
    await page.waitForFunction(
      (text) => document.querySelector('.speech')?.textContent.includes(text),
      s.panel.text.split('\n')[0]
    )
    await page.waitForFunction(() => !document.querySelector('#notice.show'))
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations === 1)
          .map((a) => a.finished.catch(() => {}))
      )
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    })
  }
  const restore = async (key) => {
    const next = s.version + 1
    s = structuredClone(states.get(key))
    assert.ok(s, key)
    s.version = next
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await settled()
  }
  const photo = async (name) => {
    await settled()
    const layout = await page.locator('.dialog').evaluate((d) => {
      const { x, y, width, height } = d.getBoundingClientRect()
      const obscured = [...d.querySelectorAll('button')].filter((b) => {
        const r = b.getBoundingClientRect()
        return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      })
      return { x, y, width, height, obscured: obscured.map((b) => b.dataset.do) }
    })
    console.log(name, layout)
    assert.deepEqual(layout.obscured, [])
    assert.ok(layout.y > innerLimit(page.viewportSize().height))
    await page.screenshot({ path: 'local-docs/live-' + name + '.png' })
  }
  const innerLimit = (height) => height * 0.17
  const tap = async (id, keyboard = false) => {
    const before = s.version
    const element = byAction('choose:' + id)
    const arrived = page.waitForResponse((r) => r.url().endsWith('/api/action'))
    if (keyboard) {
      await page.keyboard.press('ArrowRight')
      for (let i = 0; i < s.panel.choices.length; i++) {
        if (await element.evaluate((b) => document.activeElement === b)) break
        await page.keyboard.press('ArrowRight')
      }
      assert.equal(await element.evaluate((b) => document.activeElement === b), true)
      await page.keyboard.press('Enter')
    } else await element.tap()
    await arrived
    assert.equal(s.version, before + 1)
    if (s.panel) await settled()
  }
  await photo('front-667')
  await tap('view')
  assert.equal(s.puzzle.saltView, 1)
  await photo('reverse-667')
  await tap('right', true)
  assert.equal(!!s.flags.saltTurn, false)
  await tap('left')
  assert.equal(s.flags.saltTurn, true)
  await photo('handed-667')
  await restore('capitalWell:col3')
  await tap('col3', true)
  await photo('well-667')
  await tap('row3')
  assert.equal(s.flags.capitalCross, true)
  await page.setViewportSize({ width: 844, height: 390 })
  await restore('seabedModel:side')
  await tap('drain')
  await photo('pump-844')
  await tap('gate', true)
  assert.equal(s.puzzle.seabedPractice, 2)
  assert.equal(s.puzzle.seabedStep || 0, 0)
  await restore('seabedTracks:a')
  await tap('stack')
  await tap('a')
  assert.match(await page.locator('.etching').textContent(), /上甲压住中丙平安底乙/)
  await photo('tracks-844')
  await tap('c', true)
  await tap('keep')
  assert.ok(s.flags.seabedAlone)
  await restore('summitTides:t3')
  // 同一组实景木柱，探索先全平，战场只升起当前一格，避免沿用试船进度。
  const probe = structuredClone(s)
  const trail = [structuredClone(probe)]
  for (const id of ['t2', 't4', 't3', 't5']) {
    advance(probe, { type: 'choose', id })
    trail.push(structuredClone(probe))
  }
  const boards = await page.evaluate(
    async ([trail, battle]) => {
      const { createWorld } = await import('/src/world/index.ts')
      const world = createWorld('summit', 'explore', undefined, trail[0])
      const columns = (w) => Array.from({ length: 6 }, (_, i) => w.scene.getObjectByName('潮板' + (i + 1)))
      const tints = columns(world).map((m) => m.geometry.attributes.color.array.slice(0, 3).join())
      const floor = columns(world)[0].position.y
      const raised = (w) => columns(w).flatMap((m, i) => (m.position.y > floor ? [i + 1] : []))
      const explored = trail.map((state, i) => {
        world.syncState(state, trail[i - 1])
        for (let k = 0; k < 35; k++) world.update(0.03, i + 0.03 * k)
        return raised(world)
      })
      world.dispose()
      const fight = createWorld('summit', 'battle', undefined, battle)
      const turns = Array.from({ length: 7 }, (_, i) => {
        battle.battle.round = i + 1
        fight.syncState(battle)
        return raised(fight)
      })
      fight.dispose()
      return { colors: new Set(tints).size, explored, turns }
    },
    [trail, states.get('battle')]
  )
  console.log('潮板初色、试船、作战', JSON.stringify(boards))
  assert.equal(boards.colors, 1)
  assert.deepEqual(boards.explored, [[], [], [4], [3, 4], [3, 4, 5]])
  assert.deepEqual(boards.turns, [[1], [2], [3], [4], [5], [6], [1]])
  const views = [
    { width: 667, height: 375 },
    { width: 844, height: 390 },
    { width: 1366, height: 768 }
  ]
  for (const size of views) {
    await page.setViewportSize(size)
    await photo('tide-start-' + size.width)
  }
  await tap('t2', true)
  await tap('t4')
  for (const size of views) {
    await page.setViewportSize(size)
    await photo('tide-' + size.width)
  }
  await tap('t3', true)
  await tap('t5')
  await tap('open3', true)
  assert.ok(s.flags.summitTides)
  await restore('summitRecords:gap2')
  await tap('gap1')
  await photo('records-1366')
  await tap('gap2', true)
  assert.equal(s.puzzle.chorusRecords, 2)
  await restore('summitAnswer:wait')
  await tap('fake')
  assert.equal(!!s.flags.chorusAnswered, false)
  await tap('wait', true)
  assert.ok(s.flags.chorusAnswered)
  assert.equal(s.journey.ending, undefined)
  assert.deepEqual(errors, [])
  console.log('三档实景触屏与键盘，视角、交点、退潮、纸带、双端闸门、空位与最后一棒通过')
} finally {
  await browser.close()
}
