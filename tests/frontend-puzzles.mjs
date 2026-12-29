import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { advance, initialState } from '../server/engine.ts'
import { actor } from '../server/party.ts'
import { landPoints } from '../shared/lands/index.ts'
import { samples } from './frontend-samples.mjs'

// 组件检查在空白舞台测量真实界面，游戏引擎负责验证每一步、重放和确认。
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] })
try {
  const page = await browser.newPage({ hasTouch: true, locale: 'zh-CN' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /<.*>|SVG/.test(m.text())) errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() > 399) console.error(r.status(), r.url())
  })
  page.on('requestfailed', (r) => console.error(r.failure(), r.url()))
  await page.routeWebSocket('ws://web:5190/**', () => {})
  await page.route('**/src/main.ts*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
    import "/src/style.css"
    import "/src/ui/interface.css"
    import "/src/ui/journey.css"
    import "/src/ui/instruments.css"
    import {dialogue} from "/src/ui.ts"
    import {adventureButtons,routeLog} from "/src/ui/journey.ts"
    import {atlas} from "/src/atlas.ts"
    window.renderPanel=dialogue
    window.buttons=adventureButtons
    window.log=routeLog
    window.renderMap=atlas`
    })
  )
  await page.goto('http://web:5190/')
  await page.waitForFunction(() => !!window.renderPanel, null, { timeout: 5000 })
  const shot = async (file) => {
    await page.evaluate(async () => {
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations === 1)
          .map((a) => a.finished.catch(() => {}))
      )
    })
    await page.screenshot({ path: 'local-docs/' + file + '.png' })
  }
  const action = (id) => page.locator(`[data-do="${id}"]`)
  const { panels, states, locks } = samples()
  for (const [name, s] of locks) {
    const controls = await page.evaluate((s) => window.buttons(s), s)
    if (name.startsWith('首章') || name === '次日走动') assert.match(controls, /restart/, name)
    else if (name === '后日谈') assert.match(controls, /replay/, name)
    else assert.equal(controls, '', name)
  }
  console.log('重开与切换入口', [...locks.keys()].join('、'))
  const trial = (key, ...actions) => {
    const s = structuredClone(states.get(key))
    for (const id of actions) {
      const action =
        id === 'close' || id === 'next'
          ? { type: id }
          : s.panel
            ? { type: 'choose', id }
            : { type: 'interact', id }
      advance(s, action)
      if (s.panel) panels.push([structuredClone(s), id])
    }
  }
  trial('saltWind:start', 'close', 'saltPractice', 'turn', 'north', 'hammer', 'brace1')
  trial(
    'saltHook:confirmStation',
    'close',
    'saltDoor',
    'enter',
    'saltLiang',
    'tickets',
    'next',
    'saltCurtain',
    'leave',
    'saltTickets',
    'right',
    'cup',
    'swap',
    'switch',
    'stamp'
  )
  trial('saltPoles:long', 'short')
  trial('summitModel:plank', 'fixed', 'lift')
  trial('capitalWell:col3', 'col1', 'row2', 'col2', 'again')
  trial(
    'seabedModel:side',
    'drain',
    'gate',
    'drain',
    'gate',
    'drain',
    'reset',
    'drain',
    'gate',
    'drain',
    'gate',
    'flush'
  )
  trial('seabedTracks:a', 'stack', 'play', 'stack', 'play', 'b', 'keep')
  for (const [key, flags] of [
    ['capitalFerry:leave', ['finale']],
    ['capitalDesk:confirmFerry', ['core']],
    ['saltHook:confirmStation', ['choices', 'salt']]
  ]) {
    const s = structuredClone(states.get(key))
    const value = () => flags.reduce((obj, key) => obj[key], s.journey)
    assert.equal(value(), undefined)
    advance(s, { type: 'choose', id: 'back' })
    assert.ok(s.panel.canClose)
    advance(s, { type: 'close' })
    assert.equal(value(), undefined)
  }
  for (const [width, height] of [
    [667, 375],
    [844, 390],
    [1366, 768]
  ]) {
    await page.setViewportSize({ width, height })
    const report = await page.evaluate((panels) => {
      const host = document.getElementById('ui')
      const failures = [],
        clips = []
      let count = 0
      const points = new Set()
      for (const [s, last] of panels) {
        const p = s.panel
        host.innerHTML = window.renderPanel(s, last)
        const panel = host.querySelector('.dialog.illustrated')
        if (!panel) continue
        count++
        points.add(p.point)
        const name = [p.point, p.step, last].join(':')
        const labels = [...panel.querySelectorAll('.choice')].map((el) => el.dataset.do)
        if (labels.join('/') !== p.choices.map((c) => 'choose:' + c.id).join('/'))
          failures.push([name, labels])
        if (panel.scrollWidth > panel.clientWidth + 1) failures.push([name, '横向溢出', panel.scrollWidth])
        if (panel.scrollHeight > panel.clientHeight + 1)
          clips.push([name, panel.scrollHeight, panel.clientHeight])
        for (const svg of panel.querySelectorAll('.etching')) {
          const b = svg.getBBox()
          if (b.x < -1 || b.x + b.width > 361 || b.y < -5 || b.y + b.height > svg.viewBox.baseVal.height + 4)
            failures.push([name, '画面越界', b.x, b.y, b.width, b.height])
        }
      }
      host.innerHTML = ''
      return { count, total: panels.length, points: points.size, failures, clips }
    }, panels)
    console.log(width, JSON.stringify(report))
    assert.deepEqual(report.failures, [])
    assert.deepEqual(report.clips, [])
    for (const [key, s] of states) {
      if (!s.panel) continue
      await page.evaluate((s) => (document.getElementById('ui').innerHTML = window.renderPanel(s, '')), s)
      await shot(key.split(':')[0] + '-' + width)
    }
    const s = initialState()
    s.party = ['hero', 'ranger', 'mage', 'healer'].map((id) => actor(id, 9))
    s.map = 'ridge'
    s.flags = {
      dawn: true,
      named: true,
      ridgeDesk: true,
      ridgeDrum: true,
      ridgeLadder: true,
      ridgeCourier: true,
      ridgeBirds: true
    }
    s.journey = { visited: ['ridge', 'church', 'village'], nodes: [], choices: {}, regions: [], relays: [] }
    const panel = async (next) => {
      if (next.type === 'choose') await action('choose:' + next.id).tap()
      advance(s, next)
      if (!s.panel) return
      await page.evaluate(
        async ([s, last]) => {
          const dialogue = window.renderPanel
          document.getElementById('ui').innerHTML = dialogue(s, last)
        },
        [s, next.type === 'choose' ? next.id : '']
      )
      const labels = await page.locator('.choice').evaluateAll((options) => options.map((o) => o.dataset.do))
      assert.deepEqual(
        labels,
        s.panel.choices.map((c) => 'choose:' + c.id)
      )
      const sizes = await page
        .locator('.dialog')
        .evaluate((el) => [el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight])
      assert.ok(sizes[1] <= sizes[0] + 1, `${width} ${next.id} 横向溢出 ${sizes}`)
      if (sizes[3] > sizes[2] + 1) console.log('可上下滚动', width, next.id, sizes)
    }
    const visit = (id) => panel({ type: 'interact', id })
    const choose = (id) => panel({ type: 'choose', id })
    await visit('ridgeBell')
    await choose('test3')
    assert.equal(await page.locator('.trial:first-child .raised').count(), 3)
    assert.equal(await action('choose:wheat').count(), 0)
    await choose('test2')
    await choose('pine')
    assert.equal(await page.locator('.miss').count(), 1)
    await choose('feather')
    await choose('overlay')
    assert.equal(await page.locator('.miss').count(), 2)
    await shot('bell-' + width)
    await choose('wheat')
    await choose('beat2')
    await choose('replay')
    await shot('reply-' + width)
    await choose('beat4')
    await panel({ type: 'next' })
    await choose('signal')
    assert.equal(s.flags.ridgeSignal, true)
    await panel({ type: 'next' })
    s.map = 'harbor'
    Object.assign(s.flags, {
      ridgeOpen: true,
      harborMemory: true,
      harborBearing: true,
      harborShore: true,
      harborShip: true,
      harborWest: true,
      harborEast: true,
      harborModel: true,
      harborTurn: true,
      harborAgain: true
    })
    s.puzzle.harborWindow = 1
    await visit('harborFlag')
    await shot('boats-' + width)
    const orphans = await page.locator('.speech').evaluate((speech) => {
      const count = speech.innerText.split('\n').length
      const expected = count * parseFloat(getComputedStyle(speech).lineHeight)
      return speech.clientHeight > expected + 1
    })
    assert.equal(orphans, false, '帆向和首尾灯号应同一行')
    assert.equal(await page.locator('.boats [aria-label="直帆朝东，尾灯亮"]').count(), 1)
    await panel({ type: 'close' })
    s.puzzle.harborWindow = 2
    await visit('harborFlag')
    await choose('replay')
    assert.equal(await page.locator('.boats [aria-label="直帆朝西，尾灯亮"]').count(), 1)
    await choose('second')
    assert.equal(await page.locator('.boats [aria-label="斜帆朝西，首灯亮"]').count(), 1)
    assert.equal(await page.locator('.boats [aria-label="直帆朝东，首灯亮"]').count(), 1)
    await choose('compare')
    await panel({ type: 'close' })
    await visit('harborLens')
    await choose('ship')
    await shot('lens-' + width)
    await panel({ type: 'close' })
    assert.equal(s.journey.choices.harbor, undefined)
    await visit('harborLens')
    await choose('shore')
    await choose('confirmShore')
    assert.equal(s.journey.choices.harbor, 'shore')
    await panel({ type: 'next' })
    s.map = 'grove'
    s.flags.groveSafe = true
    for (const point of ['groveHigh', 'groveLow']) {
      await visit(point)
      await choose('hang')
      await choose('brick')
      await choose('brick')
      assert.equal(await page.locator('.rope-test rect').count(), 2)
      if (point === 'groveHigh') await shot('weight-' + width)
      await choose('brick')
      await panel({ type: 'next' })
    }
    await visit('groveLoad')
    await choose('sisters')
    await choose('bed')
    await panel({ type: 'next' })
    await visit('groveRoll')
    await choose('high')
    assert.equal(await page.locator('.drum.locked').count(), 1)
    await shot('gear-' + width)
    await choose('cog')
    await choose('low')
    await panel({ type: 'close' })
    assert.equal(s.flags.grovePractice, true)
    await visit('groveRescue')
    await choose('low')
    await choose('high')
    assert.equal(await page.locator('.cable:first-child .lift svg').count(), 1)
    assert.equal(s.puzzle.groveBell, 1)
    await shot('lift-' + width)
    await panel({ type: 'close' })
    s.map = 'ridge'
    Object.assign(s.flags, {
      ridgeEscort: true,
      ridgeTrace: true,
      ridgeLetter: true,
      ridgeRivets: true,
      ridgeAnchor: true,
      ridgeBridge: true,
      ridgePhoto: true,
      ridgeDrum: true,
      ridgeSign: true,
      ridgeProof: true,
      ridgeLoop: true,
      ridgePine: true,
      ridgeDesk: true
    })
    s.puzzle.ridgeMark = 1
    await page.evaluate(
      async ([s, points]) => {
        const atlas = window.renderMap
        document.getElementById('ui').innerHTML = ''
        document.getElementById('layer').innerHTML = atlas(s, points, { x: 0, z: -9 })
      },
      [s, landPoints('ridge')]
    )
    await shot('ridge-chart-' + width)
    const pins = await page.locator('.atlas-map .pin').evaluateAll((pins) =>
      pins
        .filter((p) => {
          const b = p.getBoundingClientRect()
          return !p.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
        })
        .map((p) => p.title)
    )
    assert.deepEqual(pins, [])
    await page.locator('#layer').evaluate((el) => el.replaceChildren())
    console.log(width, height, '回铃、反问、掉头、撤回、永久抉择、林海承重与排演、肩铃和回访地图验证通过')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
