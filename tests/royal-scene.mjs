import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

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
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
    console.log(msg.text())
  })
  await page.route('http://web:5190/src/main.ts*', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket('ws://web:5190/**', () => {})
  await page.goto('http://web:5190/')
  await page.evaluate(async () => {
    const { createWorld } = await import('/src/world/index.ts')
    const { pathTo, distance } = await import('/src/path.ts')
    const { Pawn } = await import('/src/actor.ts')
    const { npcCast } = await import('/src/models/npc.ts')
    const { directStory } = await import('/src/motion/story.ts')
    const T = await import('/node_modules/.vite/deps/three.js')
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(42, 16 / 9, 0.06, 190)
    let w,
      s,
      t = 0
    const checked = new Set(),
      errors = []
    function check(ok, msg) {
      if (!ok) {
        errors.push(msg)
        console.warn(msg)
      }
    }
    const named = (id) => w.scene.getObjectByName(id)
    function init(end, core, battle, home = false) {
      w?.dispose()
      s = {
        map: end ? 'summit' : 'capital',
        flags: { dawn: true, ridgeOpen: true, ridgeBreakfast: true, ridgePaw: true, summitVillage: home },
        party: ['hero', 'ranger', 'mage', 'healer'].map((id) => ({ id })),
        puzzle: {},
        legacy: { endings: ['watch'] },
        battle: battle ? { id: battle, round: 1, field: { progress: 0 } } : null,
        journey: {
          regions: ['harbor', 'grove', 'salt'],
          choices: { harbor: 'shore', grove: 'cart', salt: 'station' },
          core,
          finale: end,
          story: 'watch',
          score: true,
          evidence: true,
          relays: ['grove', 'salt']
        }
      }
      w = createWorld(s.map, battle ? 'battle' : 'explore', undefined, s)
      check(w.canWalk(w.spawn.x, w.spawn.z) || battle, '入口 ' + s.map)
    }
    function change(opts = {}) {
      const old = s
      s = structuredClone(old)
      const { flags, puzzle, point, step = 0, field, reset, core, round } = opts
      if (core) s.journey.core = core
      if (s.battle) {
        Object.assign(s.battle.field, field)
        if (round) s.battle.round = round
      }
      Object.assign(s.flags, flags)
      Object.assign(s.puzzle, puzzle)
      s.panel = point ? { point: s.map + point, step, choices: [] } : null
      w.syncState(s, reset ? undefined : old)
      if (opts.hit) w.scene.userData.contact(opts.hit)
      for (let i = 0; i < (opts.frames ?? 68); i++) w.update(0.03, (t += 0.03))
    }
    function route(names, at = w.spawn) {
      const ids = typeof names === 'string' ? names.split(' ') : names
      check(w.canWalk(at.x, at.z), '无效起点 ' + JSON.stringify(at))
      for (const id of ids) {
        const p = w.points.find((p) => p.id === s.map + id)
        const path = pathTo(at, p, w.canWalk, 1.72)
        check(distance(path.at(-1) || at, p) <= 1.72, '不可达 ' + p.id + ' 从 ' + JSON.stringify(at))
        for (const step of path) {
          check(
            w.canWalk((step.x + at.x) / 2, (step.z + at.z) / 2),
            '穿过障碍 ' + id + ' ' + JSON.stringify(step)
          )
          at = step
        }
        const frame = w.cameraShot({ ...s, panel: { point: p.id, step: 0 } }, at)
        check(frame?.fov > 0 && frame.position.distanceTo(frame.target) > 0.01, '地标镜头 ' + p.id)
        checked.add(p.id)
      }
      return at
    }
    function inspect() {
      init()
      check(w.points.length === 46, '缺王城地标')
      const here = route('Cart Well Door Box Canal Mud Fish Gauge Boatman Holes Lock')
      check(!w.canWalk(-5.59, 6.3) && !w.canWalk(-8, 4.8), '水未落')
      change({ flags: { capitalLock: true } })
      const bank = route('Pier Ladder', here)
      check(w.canWalk(-5.59, 6.3) && !w.canWalk(-8, 4.8), '沉阶未露')
      change({ flags: { capitalLadder: true } })
      check(w.canWalk(-8, 4.8) && w.canWalk(7.95, 4.8), '折梯未落')
      route('Keeper Wen Wall', bank)
      route(
        w.points.map((p) => p.id.slice(7)),
        w.entries.capitalLadder
      )
      check(
        !named('Ferry机芯').visible && !named('Relay机芯').visible && named('检修桌唯一机芯').visible,
        '机芯预选'
      )
      for (const core of ['ferry', 'relay']) {
        change({ core, reset: true })
        check(
          named('Ferry机芯').visible === (core === 'ferry') &&
            named('Relay机芯').visible === (core === 'relay') &&
            !named('检修桌唯一机芯').visible,
          '机芯 ' + core
        )
      }
      console.log('王城地标', checked.size)
      for (const [end, core, points] of [
        ['watch', 'ferry', 'Book Drill Hull Rings Watch Release'],
        ['watch', 'relay', 'Book Drill High Low Turn Flag Watch Release'],
        ['road', 'ferry', 'Stone Post Mud Span Rise Cargo Model Signs Road'],
        ['tide', 'relay', 'Up Down Tides Ask Reply Chart Tide Dates Calendar'],
        ['chorus', 'ferry', 'Records Mirrors Safety West North East Drum Answer'],
        ['chorus', 'relay', 'Records Heads Safety West North East Drum Answer']
      ]) {
        init(end, core)
        check(w.points.length === 60, '缺终章地标')
        const from = route('Roll Fire Lan Beam Joint Qing Bell Shuo Tent')
        let at = route(points, from)
        check(!w.canWalk(5.64, -6.421), '山路早开')
        if (end === 'road') {
          check(!w.canWalk(0, -4), '桥提前通')
          change({ flags: { summitRoad: true } })
          check(w.canWalk(0, -4) && w.surface({ x: 0, z: -4 }) === 'wood', '新桥未通')
          at = route('Pass Pedlar Receipt', at)
        }
        change({
          flags: { summitRelease: true, summitReceipt: true, summitCalendar: true, chorusAnswered: true }
        })
        check(w.canWalk(5.64, -6.43), '山路未开')
        route('Sign Loop', at)
        route('Lamp Guide1 Guide2 Guide3 Descent', w.entries.summitSign)
        console.log('终章地标', end, core, checked.size - 46)
      }
      init('watch', 'relay', null, true)
      route('Gate Palm Door Meal', w.entries.summitGate)
      for (const ridgePaw of [false, true]) {
        change({ point: 'Door', flags: { ridgePaw }, puzzle: { summitDoor: 1 } })
        check(
          named('果酱爪印').visible === ridgePaw && named('JamPaw').visible === ridgePaw,
          '果酱印 ' + ridgePaw
        )
      }
      change({ point: 'Door', puzzle: { summitDoor: 2 } })
      check(!named('送达').visible, '尚未盖章')
      change({ flags: { summitDoor: true } })
      check(named('送达').visible, '未完成盖章')
      console.log('总地标', checked.size)
      check(checked.size === 106, '地标漏测')
    }
    async function snap(name, opts) {
      change(opts)
      const pawns = new Map()
      async function place(id, variant, x, z, yaw = 0, scale = 1, y = 0, move = 'Idle') {
        const a = new Pawn(variant, scale, {
          id,
          kind: variant,
          quality: opts.near ? 'near' : 'field',
          lead: id === 'hero',
          emptyHand: !!(opts.near || opts.group),
          keepsake: id === 'baby' ? 'full' : 'empty'
        })
        pawns.set(id, a)
        w.scene.add(a)
        await a.ready
        a.position.set(x, y, z)
        a.rotation.y = yaw
        a.npcMove = move
        if (variant === 'dragon') {
          a.freed = true
          a.bindings(0, 0)
        }
      }
      const [x, z] = opts.at || [w.spawn.x, w.spawn.z]
      if (opts.hero) await place('hero', 'hero', x, z, Math.PI - 0.2)
      if (opts.palm) {
        await place('hero', 'hero', -3.85, 0.39, 1.26)
        await place('baby', 'dragon', -2.11, 0.22, -1.135, 0.668)
        if (!s.puzzle.summitPalm) await place('mother', 'dragon', -3.32, -2.6, 0.2, 1.02)
      }
      if (opts.group) {
        await place('hero', 'hero', 3.602, 5.577, 1.211)
        await place('ranger', 'ranger', 5.192, 5.893, -1.262)
        await place('mage', 'mage', 2.559, 3.771, 0.91)
        await place('healer', 'healer', 6.214, 4.546, -0.734)
        await place('mother', 'dragon', 8.289, 3.493, -0.683, 0.92)
      }
      if (opts.baby) await place('baby', 'dragon', ...opts.baby)
      if (opts.npc)
        for (const a of npcCast(s, w.points))
          await place(a.id, a.variant, a.x, a.z, a.yaw ?? 0.13, a.scale, a.y, a.move)
      if (s.battle) {
        const kinds = {
          capitalLock: 'sluiceBeast',
          capitalEcho: 'echoShaft',
          summitWatch: 'sealKeeper',
          summitRoad: 'ferryWinch',
          summitTide: 'tideGate',
          chorusDrum: 'replyDrum'
        }
        await place('hero', 'hero', -2.94, 0.44, 1.17)
        await place(s.battle.id + '0', kinds[s.battle.id], 2.12, 0.25, -1.07)
        if (s.battle.id === 'capitalEcho') await place('capitalEcho1', 'driveBelt', 4.5, -1, -1.13)
      }
      directStory(s, pawns, opts.beforeTake ? { ...s, puzzle: {} } : undefined)
      for (let i = 0; i < (opts.beforeTake ? 38 : 3); i++) for (const a of pawns.values()) a.tick(0.016, t)
      if (opts.palm && !s.puzzle.summitPalm) {
        const toe = pawns.get('mother').anchor('Toe1R')
        check(toe.distanceTo(named('新爪印').position) < 0.31, '爪尖偏离印泥')
      }
      if (opts.beforeTake) {
        const toe = pawns.get('baby').anchor('Toe1L', 0, 0, 0.08)
        console.log('比爪印', toe.toArray().join(','))
        check(toe.x > 5.3 && toe.x < 6.65 && toe.y > 1, '左爪须抬到台面上方')
      }
      const plan = w.cameraShot?.(s, { x, z })
      camera.position.set(
        ...(opts.eye || plan?.position.toArray() || (s.battle ? [1.41, 5.61, 12.24] : [x, 10.8, z + 10.1]))
      )
      camera.lookAt(...(opts.look || plan?.target.toArray() || (s.battle ? [-0.36, 0.55, 0.2] : [x, 0, z])))
      camera.fov = opts.fov || plan?.fov || (s.battle ? 39 : 42)
      const [width, height] = opts.size || [1024, 576]
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      renderer.render(w.scene, camera)
      const { calls, triangles } = renderer.info.render
      console.log(name, calls, triangles)
      for (const a of pawns.values()) {
        a.removeFromParent()
        a.dispose()
      }
      return renderer.domElement.toDataURL('image/jpeg', 0.94)
    }
    window.royal = {
      init,
      inspect,
      snap,
      errors,
      hit(skill) {
        change({ hit: skill, frames: 4 })
        check(named('环境受力').visible, skill + ' 未出现环境受力')
        change()
        check(!named('环境受力').visible, skill + ' 接触后没有复位')
      }
    }
  })

  async function shot(name, opts = {}) {
    const url = await page.evaluate(([name, opts]) => window.royal.snap(name, opts), [name, opts])
    assert.ok(url.length > 6000)
    await writeFile('local-docs/' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
    return url
  }
  async function board(name, photos) {
    const url = await page.evaluate(async (photos) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1296
      canvas.height = Math.ceil(photos.length / 3) * 243
      const ctx = canvas.getContext('2d')
      for (const [i, url] of photos.entries()) {
        const pic = new Image()
        pic.src = url
        await pic.decode()
        ctx.drawImage(pic, (i % 3) * 432, Math.floor(i / 3) * 243, 432, 243)
      }
      return canvas.toDataURL('image/jpeg', 0.93)
    }, photos)
    await writeFile('local-docs/' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  }
  const init = (...args) => page.evaluate((args) => window.royal.init(...args), args)
  await page.evaluate(() => window.royal.inspect())
  const angle = { eye: [-1.93, 4.27, 12.56], look: [0, 4.56, -12.87], size: [1366, 768], fov: 54 }
  await init()
  const city = [
    await shot('capital-spawn', { hero: true, size: [844, 390], npc: true }),
    await shot('capital-dark', angle),
    await shot('well', {
      point: 'Well',
      flags: { capitalSight: true, capitalThird: true, capitalPeel: true, capitalCross: true }
    }),
    await shot('stairs-flooded', { point: 'Lock' }),
    await shot('stairs-empty', { point: 'Lock', flags: { capitalLock: true } }),
    await shot('capital-lit', angle),
    await shot('folding', { point: 'Ladder', flags: { capitalLadder: true } }),
    await shot('residents', {
      at: [-6, 1],
      hero: true,
      npc: true,
      flags: { capitalKeeper: true, capitalWen: true }
    }),
    await shot('mail', { point: 'Wall' }),
    await shot('seasons', { point: 'Season', flags: { capitalCloth: true, capitalSeason: true } }),
    await shot('teeth', { point: 'Shears', step: 2, npc: true }),
    await shot('seam', { point: 'Shears', step: 3, npc: true }),
    await shot('echo', { point: 'Echo' }),
    await shot('testing', { point: 'Trial', flags: { capitalLower: true } }),
    await shot('drum', { point: 'Drum', flags: { chorusTurn: true, chorusLift: true } })
  ]
  await board('capital', city)
  const cores = []
  for (const core of ['ferry', 'relay']) {
    await init()
    cores.push(
      await shot(core + '-desk', { point: 'Desk' }),
      await shot(core + '-ship', {
        point: 'Ferry',
        core,
        flags: { capitalRack: core === 'ferry', capitalMiddle: core === 'ferry' }
      }),
      await shot(core + '-slot', { point: 'Relay' })
    )
  }
  await board('core', cores)
  const details = []
  await init()
  for (const point of [
    'Cord',
    'Leaf',
    'Foot',
    'Basket',
    'Rope',
    'Letter',
    'Roll',
    'Old',
    'Pie',
    'Shaft',
    'Window',
    'Sun',
    'Track',
    'Catch',
    'Keeper'
  ])
    details.push(
      await shot('capital-' + point, {
        point,
        npc: true,
        flags: {
          capitalOrder: true,
          capitalPot: true,
          capitalCloth: true,
          capitalLock: true,
          capitalLadder: true
        }
      })
    )
  await board('details', details)
  const paths = []
  await init('watch', 'ferry')
  paths.push(
    await shot('camp', { at: [0, 13.41], hero: true, npc: true, size: [667, 375] }),
    await shot('lifeboats', { point: 'Hull' }),
    await shot('outside', {
      point: 'Release',
      flags: { summitWatch: true },
      puzzle: { summitRelease: 2 },
      npc: true
    })
  )
  await init('watch', 'relay')
  paths.push(
    await shot('inside', {
      point: 'Release',
      flags: { summitRelease: true },
      puzzle: { summitLeader: 1 },
      npc: true
    }),
    await shot('watch-signal', { point: 'Turn', flags: { summitTurn: true } }),
    await shot('training', { point: 'Drill', puzzle: { summitDrill: 123 } })
  )
  await init('road', 'ferry')
  paths.push(
    await shot('pier', { point: 'Road' }),
    await shot('model', { point: 'Model', puzzle: { summitModel: 3 }, flags: { summitModel: true } }),
    await shot('crossing', { point: 'Pedlar', flags: { summitRoad: true, summitPass: true }, npc: true })
  )
  await init('tide', 'relay')
  paths.push(
    await shot('tide-board', {
      point: 'Tides',
      flags: { summitTidet3: true, summitTidet4: true, summitTidet5: true }
    }),
    await shot('tide-open', { point: 'Tide', flags: { summitTides: true } }),
    await shot('tide-shut', { point: 'Tide', flags: { summitTide: true } })
  )
  await board('paths', paths)
  const visits = []
  for (const [end, core, list] of [
    ['watch', 'relay', ['High', 'Low', 'Flag']],
    ['road', 'ferry', ['Post', 'Cargo', 'Span']],
    ['tide', 'relay', ['Up', 'Down', 'Chart']],
    ['chorus', 'relay', ['West', 'North', 'East']]
  ]) {
    await init(end, core)
    for (const point of list) visits.push(await shot('summit-' + point, { point, npc: true }))
  }
  await board('visits', visits)
  await init('chorus', 'ferry')
  const old = [
    await shot('relay', { point: 'Records', flags: { chorusRecords: true }, puzzle: { chorusRecords: 3 } }),
    await shot('mirrors', { point: 'Mirrors', puzzle: { chorusMirrors: 3 } }),
    await shot('shell', { point: 'Drum' }),
    await shot('listen', { point: 'Answer', baby: [5, -4, -0.51, 0.89], near: true }),
    await shot('response', { point: 'Aside', flags: { chorusAnswered: true }, frames: 41 }),
    await shot('departure', { point: 'Aside', frames: 99 }),
    await shot('mark', { point: 'Sign', puzzle: { summitMark: 3 } }),
    await shot('lamp', { point: 'Lamp', flags: { summitLamp: true }, puzzle: { summitLamp: 2 } }),
    await shot('guide', { point: 'Guide1', flags: { summitGuide1: true }, npc: true })
  ]
  await board('answer', old)
  await init('chorus', 'ferry', null, true)
  const village = [
    await shot('gate', { hero: true, npc: true }),
    await shot('talk', { point: 'Gate', npc: true }),
    await shot('palms', { point: 'Palm', palm: true, near: true }),
    await shot('touch', { point: 'Palm', palm: true, puzzle: { summitPalm: 1 }, near: true }),
    await shot('claw', { point: 'Aside', flags: { summitPalm: true } }),
    await shot('mailman', { point: 'Door', npc: true }),
    await shot('compare', {
      point: 'Door',
      puzzle: { summitDoor: 1 },
      baby: [6.803, 2.18, -1.29, 0.71, 0.756],
      beforeTake: true,
      frames: 14
    }),
    await shot('delivery', { point: 'Door', puzzle: { summitDoor: 1 } }),
    await shot('return', { point: 'Door', puzzle: { summitDoor: 2 } }),
    await shot('print', {
      point: 'Aside',
      flags: { summitDoor: true },
      puzzle: { summitDoor: 3 },
      frames: 14
    }),
    await shot('stamp', { point: 'Aside', flags: { summitDoor: true }, puzzle: { summitDoor: 3 } }),
    await shot('village', { hero: true, at: [1, 5], npc: true }),
    await shot('spoon', { point: 'Meal', baby: [8.29, 5.32, -1.37, 0.68], frames: 14 }),
    await shot('morning', {
      point: 'Meal',
      npc: true,
      group: true,
      baby: [8.29, 5.32, -1.37, 0.68],
      size: [667, 375]
    }),
    await shot('meal', {
      group: true,
      point: 'Meal',
      npc: true,
      baby: [8.29, 5.32, -1.37, 0.68],
      size: [1366, 768]
    })
  ]
  await board('home', village)
  const battles = []
  for (const [end, core, id] of [
    [null, null, 'capitalLock'],
    [null, null, 'capitalEcho'],
    ['watch', 'ferry', 'summitWatch'],
    ['road', 'ferry', 'summitRoad'],
    ['tide', 'relay', 'summitTide'],
    ['chorus', 'ferry', 'chorusDrum']
  ]) {
    await init(end, core, id)
    const skill = {
      capitalLock: 'drain',
      capitalEcho: 'detach',
      summitWatch: 'seal',
      summitRoad: 'build',
      summitTide: 'open',
      chorusDrum: 'cut'
    }[id]
    await page.evaluate((skill) => {
      window.royal.hit(skill)
    }, skill)
    battles.push(
      await shot(id),
      await shot(id + '-2', { field: { progress: id === 'summitRoad' ? 3 : 2, batches: 1 }, round: 4 })
    )
  }
  await board('battles', battles)
  errors.push(...(await page.evaluate(() => window.royal.errors)))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
