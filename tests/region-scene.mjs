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
    const { model } = await import('/src/actor.ts')
    const { dressActor } = await import('/src/models/index.ts')
    const T = await import('/node_modules/.vite/deps/three.js')
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(39, 16 / 9, 0.065, 190)
    const glb = await model('hero')
    const hero = dressActor(glb.scene, { kind: 'hero', id: 'hero', quality: 'field', lead: true })
    const anim = new T.AnimationMixer(hero)
    anim.clipAction(glb.animations.find((c) => c.name === 'Idle')).play()
    anim.setTime(0.3)
    hero.rotation.y = Math.PI - 0.216
    const shade = new T.Mesh(
      new T.CircleGeometry(0.409, 14),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.33, color: 0x160818 })
    )
    shade.rotation.x = -Math.PI / 2
    shade.position.y = 0.05
    hero.add(shade)
    const errors = []
    const check = (condition, message) => {
      if (!condition) errors.push(message)
    }
    function state(map, battle) {
      return {
        map,
        party: [{ id: 'hero' }],
        flags: { dawn: true, ridgeOpen: true },
        entry: '',
        puzzle: {},
        battle: battle ? { id: battle, round: 1, field: {} } : null,
        journey: {
          choices: {},
          regions: ['salt', 'grove', 'harbor'],
          relays: [],
          story: 'watch',
          record: true,
          evidence: true,
          score: true
        },
        legacy: { endings: ['watch'] }
      }
    }
    let world,
      s,
      shotTime = 0
    function start(map, battle) {
      if (world) {
        hero.removeFromParent()
        world.dispose()
      }
      s = state(map, battle)
      world = createWorld(map, battle ? 'battle' : 'explore', undefined, s)
      console.log(map, battle || '探索', world.points.length)
      check(world.canWalk(world.spawn.x, world.spawn.z) || battle, '起点 ' + map)
      return world
    }
    function change(opts) {
      const old = s
      s = structuredClone(s)
      for (const key of opts.flags || []) s.flags[key] = true
      Object.assign(s.puzzle, opts.puzzle)
      if (s.battle) Object.assign(s.battle.field, opts.field)
      if (opts.choice) s.journey.choices[s.map] = opts.choice
      if (opts.sent) s.journey.relays.push(s.map)
      if (opts.entry) s.entry = opts.entry
      s.panel = opts.point ? { point: opts.point, choices: [] } : null
      world.syncState(s, opts.reset ? undefined : old)
      for (let i = 0; i < 66; i++) world.update(0.031, (shotTime += 0.031))
    }
    function route(ids, from = world.spawn) {
      check(world.canWalk(from.x, from.z), '入口 ' + s.map + ' ' + s.entry)
      for (const id of ids) {
        const p = world.points.find((q) => q.id === id)
        const steps = pathTo(from, p, world.canWalk, 1.72)
        if (distance(steps.at(-1) || from, p) > 1.72) {
          errors.push('不可达 ' + id + ' 从 ' + JSON.stringify(from))
          continue
        }
        for (const step of steps) {
          check(world.canWalk((step.x + from.x) * 0.5, (step.z + from.z) * 0.5), '路线穿过障碍 ' + id)
          from = step
        }
      }
      console.log(s.map + ' 可达复查 ' + ids.length + ' 个地标')
    }
    function inspect() {
      const ids = world.points.map((p) => p.id)
      const named = (n) => world.scene.getObjectByName(n)
      if (s.map === 'harbor') {
        check(!world.canWalk(2, -1.5), '内梯早开')
        route(['harborStation', 'harborDike', 'harborCage', 'harborWalk', 'harborPontoon'])
        for (const flag of ['harborCage', 'harborWalk', 'harborHatch']) {
          s.flags = {}
          change({ flags: [flag, 'harborPontoon'], reset: true })
          check(world.canWalk(2, -1.5), '内梯未开')
          route(ids, world.entries.harborDesk)
        }
        for (const n of [1, 2])
          for (const turn of [false, true]) {
            s.flags = {}
            change({
              flags: turn ? ['harborTurn', 'harborAgain'] : [],
              puzzle: { harborWindow: n },
              reset: true
            })
            for (const key of ['斜帆', '直帆']) {
              const boat = named(key)
              const lights = boat.children.filter((c) => c.name === '小满答灯' && c.visible)
              const side = n === 1 ? -1 : 1
              check(
                lights.length === 1 &&
                  Math.sign(lights[0].position.x * Math.cos(boat.rotation.y)) ===
                    (turn && key === '斜帆' ? -side : side),
                '船灯错误 ' + key + ' ' + n + ' ' + turn
              )
            }
          }
        change({ choice: 'ship', flags: ['harborTow'] })
        check(named('远光镜').position.x > 12, '镜座未移')
      }
      if (s.map === 'grove') {
        check(!world.canWalk(-10, 0.6) && !world.canWalk(0, -7.4), '北坡早开')
        route(world.points.filter((p) => p.z >= -6).map((p) => p.id))
        change({ flags: ['groveRope'] })
        check(world.canWalk(-10, 0.6), '捷径未开')
        change({ flags: ['groveRescue'], choice: 'post' })
        route(ids)
        check(named('引路钟').position.x === -10, '哨钟未移')
        change({ choice: 'cart' })
        check(named('引路钟').position.x > 2, '车钟未移')
      }
      if (s.map === 'salt') {
        const room = ['saltLan', 'saltCases', 'saltJi', 'saltLiang', 'saltCurtain']
        route(ids.filter((id) => !room.includes(id)))
        change({ flags: ['saltFrame', 'saltLevel', 'saltPoles', 'saltShade', 'saltWind'], entry: 'saltLan' })
        check(!world.canWalk(0, -11), '越过内帘')
        route(room, world.entries.saltLan)
        const handle = named('左手木杯')
        check(Math.cos(handle.rotation.y) < 0, '杯柄提前在左手')
        change({ flags: ['saltTurn'] })
        check(Math.cos(handle.rotation.y) > 0, '杯柄未转到左手')
        change({ entry: 'saltDoor' })
        check(!world.canWalk(-4, -13), '越过东门')
        route(
          ids.filter((id) => !room.includes(id)),
          world.entries.saltDoor
        )
        change({ choice: 'roam' })
        check(
          !named('saltPot').visible && !named('第七顶帐篷').visible && named('换水车').visible,
          '迁徙后状态错误'
        )
        route(['saltFamily', 'saltCart', 'saltRope', 'saltTickets', 'saltSeam', 'saltRelay', 'saltStation'])
      }
      return errors
    }
    function snap(name, opts) {
      change(opts)
      const [x, z] = opts.at || [world.spawn.x, world.spawn.z]
      const [w, h] = opts.size || [1024, 576]
      const plan = world.cameraShot?.(s, { x, z })
      if (opts.hero) {
        world.scene.add(hero)
        hero.position.set(x, 0, z)
      } else hero.removeFromParent()
      camera.position.set(
        ...(opts.eye || plan?.position.toArray() || (s.battle ? [1.41, 5.61, 12.24] : [x, 10.8, z + 10.1]))
      )
      camera.lookAt(...(opts.look || plan?.target.toArray() || (s.battle ? [-0.36, 0.55, 0.2] : [x, 0, z])))
      camera.fov = opts.fov || plan?.fov || (s.battle ? 39 : 42)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
      renderer.render(world.scene, camera)
      const { calls, triangles } = renderer.info.render
      console.log(name, calls, triangles)
      return renderer.domElement.toDataURL('image/jpeg', 0.94)
    }
    window.regions = { start, inspect, snap, errors }
  })
  async function shot(name, opts = {}) {
    const url = await page.evaluate(([name, opts]) => window.regions.snap(name, opts), [name, opts])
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
  const start = (map, battle) =>
    page.evaluate(
      ([map, battle]) => {
        window.regions.start(map, battle)
      },
      [map, battle]
    )
  async function load(map) {
    await start(map)
    await page.evaluate(() => window.regions.inspect())
    await start(map)
  }
  const atlas = { eye: [0, 27.3, 28.7], look: [0, 0, -1.21], fov: 54, size: [1366, 768] }
  const desktop = { size: [1366, 768], hero: true }
  const harbor = []
  await load('harbor')
  harbor.push(
    await shot('port', desktop),
    await shot('windows', {
      at: [0, 10],
      flags: ['harborFish', 'harborNet', 'harborSoup'],
      hero: true,
      size: [667, 375]
    }),
    await shot('harbor-map', atlas)
  )
  harbor.push(
    await shot('cage', {
      point: 'harborCage',
      puzzle: { harborWeights: 3 },
      flags: ['harborBalance', 'harborLamp']
    }),
    await shot('floats-up', { point: 'harborPontoon' }),
    await shot('floats-down', { point: 'harborPontoon', flags: ['harborPontoon'] })
  )
  harbor.push(
    await shot('lighthouse', { eye: [-8.42, 6.3, 4.89], look: [0, 4.45, -12.39], fov: 53 }),
    await shot('ships-east', { point: 'harborFlag', puzzle: { harborWindow: 1 } }),
    await shot('ships-turn', { point: 'harborFlag', flags: ['harborTurn', 'harborAgain'] })
  )
  harbor.push(
    await shot('lens-shore', {
      eye: [-4, 4.18, -3.58],
      look: [0, 1, -8.5],
      choice: 'shore',
      flags: ['harborTow', 'harborTail']
    }),
    await shot('lens-ship', { point: 'harborLens', choice: 'ship' }),
    await shot('harbor-dark', { at: [0, 10], puzzle: { relayHarborDark: 3 } })
  )
  await board('harbor', harbor)
  const grove = []
  await load('grove')
  grove.push(
    await shot('wood', desktop),
    await shot('root', { point: 'groveRoot' }),
    await shot('grove-map', atlas)
  )
  grove.push(
    await shot('trial', { point: 'groveHigh', puzzle: { groveHigh: 3, groveLow: 2 } }),
    await shot('lift', {
      point: 'groveLoad',
      flags: ['groveSisters', 'groveBed', 'groveRope'],
      puzzle: { groveBell: 1 }
    }),
    await shot('way', { at: [0, 3.1], hero: true, size: [844, 390] })
  )
  grove.push(
    await shot('door', { point: 'groveWater', flags: ['groveRescue'] }),
    await shot('pears', { point: 'grovePear', flags: ['groveKey', 'groveBranch'] }),
    await shot('chime', { point: 'groveRelay', choice: 'post' })
  )
  await board('grove', grove)
  const salt = []
  const details = []
  await load('salt')
  salt.push(
    await shot('camp', desktop),
    await shot('rope', { point: 'saltRope' }),
    await shot('salt-map', atlas)
  )
  salt.push(
    await shot('sites', {
      point: 'saltMap',
      flags: [
        'saltFoot',
        ...['West', 'Middle', 'East'].flatMap((k) => ['Dust', 'Print'].map((j) => 'salt' + k + j))
      ]
    }),
    await shot('poles', {
      point: 'saltPoles',
      flags: ['saltFrame', 'saltLevel', 'saltWall', 'saltStone', 'saltEastDoor', 'saltPoles']
    }),
    await shot('tent', {
      point: 'saltDoor',
      flags: ['saltShade', 'saltLightSet', 'saltDitch', 'saltStools', 'saltBowl', 'saltSocket', 'saltWind']
    })
  )
  salt.push(
    await shot('lan', { entry: 'saltLan', flags: ['saltCups', 'saltChop'] }),
    await shot('cup', { point: 'saltJi', flags: ['saltSat', 'saltCup'] }),
    await shot('left', { point: 'saltJi', flags: ['saltTurn', 'saltHat'] })
  )
  salt.push(
    await shot('station', { entry: 'saltDoor', choice: 'station' }),
    await shot('migrating', { choice: 'roam' }),
    await shot('relay', {
      at: [7.541, -10.29],
      puzzle: { relaySaltCloth: 3 },
      flags: ['relaySaltStart', 'relaySaltPoles', 'relaySaltThread']
    })
  )
  await board('salt', salt)
  await start('salt')
  const seated = {
    entry: 'saltLan',
    point: 'saltJi',
    flags: ['saltWind', 'saltShade', 'saltCups', 'saltChop', 'saltSat', 'saltCup']
  }
  details.push(
    await shot('cup-front', seated),
    await shot('cup-child', { point: 'saltJi', puzzle: { saltView: 1 } }),
    await shot('cup-delivered', { point: 'saltJi', flags: ['saltTurn'] })
  )
  await board('perspective', details)
  const fights = []
  for (const [map, battle, field] of [
    ['harbor', 'harborCrab', { exposed: true }],
    ['harbor', 'harborTow', { loose: true, seen: true, bow: true }],
    ['grove', 'grovePounce', {}],
    ['grove', 'groveRescue', { high: 1, low: 2 }],
    ['grove', 'relayGroveBattle', { stage: 2 }],
    ['salt', 'saltHerd', {}],
    ['salt', 'saltWind', { stakes: [0, 1, 2], misses: 1 }]
  ]) {
    await start(map, battle)
    fights.push(await shot(battle, { field, hero: true, at: [-2, 0.4], puzzle: { groveBell: 1 } }))
    if (battle === 'groveRescue' || battle === 'saltWind')
      fights.push(
        await shot(battle + '-2', {
          field: { high: 2, low: 1, progress: 2, stakes: [2, 2, 2], forked: true },
          hero: true,
          at: [-2, 0.4]
        })
      )
  }
  await board('battles', fights)
  errors.push(...(await page.evaluate(() => window.regions.errors)))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
