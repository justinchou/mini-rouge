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
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text())
  })
  await page.route('http://web:5190/src/main.ts*', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  await page.goto('http://web:5190/')
  const ids = await page.evaluate(async () => {
    const N = await import('/src/models/npc.ts'),
      W = await import('/src/world/index.ts')
    const { Pawn } = await import('/src/actor.ts')
    const T = await import('/node_modules/.vite/deps/three.js')
    const w = W.createWorld('tower', 'battle'),
      stage = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(34, 16 / 9, 0.03, 190)
    const render = (world, eye, target, fov, w, h) => {
      stage.setSize(w, h)
      camera.aspect = w / h
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.position.set(...eye)
      camera.lookAt(...target)
      stage.render(world.scene, camera)
      return stage.domElement.toDataURL('image/jpeg', 0.95)
    }
    const add = (id, quality = 'near') => {
      const t = performance.now(),
        g = N.createNpc(id, { id, kind: id, quality })
      let tri = 0
      g.traverse((b) => {
        if (b.isMesh) tri += b.geometry.index.count / 3
      })
      console.log(id, quality, tri, Math.round(performance.now() - t) + 'ms')
      return g
    }
    const drop = (g) => {
      g.removeFromParent()
      g.traverse((b) => {
        if (b.isMesh) {
          b.skeleton.dispose()
          b.geometry.dispose()
          b.material.dispose()
        }
      })
    }
    window.npc = { N, W, w, stage, add, drop, render, camera, Pawn }
    return N.npcIds
  })
  const shoot = async (name, fn, data) => {
    const image = await page.evaluate(fn, data)
    assert.ok(image.length > 6000)
    await writeFile('local-docs/' + name + '.jpg', Buffer.from(image.split(',')[1], 'base64'))
    assert.deepEqual(errors, [])
    console.log(name)
  }
  const scenes = [
    ['sisters', 'grove', 'groveRescue', { progress: 0, high: 1, low: 1 }, 'GroveHighSeat'],
    ['coal', 'grove', 'groveRescue', { progress: 1, high: 2, low: 1 }, 'GroveLowSeat'],
    ['tao', 'grove', 'groveRescue', { progress: 2, high: 2, low: 1 }, 'GroveLowSeat'],
    ['coach', 'ridge', 'ridgeEscort', { progress: 2, misses: 0 }, 'MailCoach'],
    ['winch', 'capital', '', { step: 2 }, 'capitalShears'],
    ['pot', 'capital', '', { step: 0 }, 'capitalWen'],
    ['catch', 'capital', '', { step: 0 }, 'capitalCatch'],
    ['window', 'capital', '', { step: 0 }, 'capitalWindow'],
    ['picture', 'capital', '', { step: 3 }, 'capitalTrack'],
    ['sun', 'capital', '', { step: 0 }, 'capitalSun'],
    ['reach', 'salt', '', {}, 'saltJi'],
    ['turn', 'salt', '', {}, 'saltJi'],
    ['view', 'salt', '', {}, 'saltJi'],
    ['seal', 'village', '', {}, 'seal']
  ]
  for (const d of scenes)
    await shoot(
      d[0],
      ([name, map, battle, field, anchor]) => {
        const { N, W, render, Pawn } = window.npc
        const s = {
          map,
          party: ['hero', 'mage', 'healer', 'ranger'].map((id) => ({ id })),
          flags: {
            ridgeOpen: true,
            dawn: map !== 'village',
            capitalKeeper: true,
            capitalLock: true,
            capitalOrder: true,
            capitalWall: true,
            capitalLadder: true,
            capitalPot: name === 'window' || name === 'sun',
            saltCup: true,
            saltCups: true,
            saltSat: true,
            saltWind: true,
            saltChop: true,
            saltTurn: name === 'turn'
          },
          puzzle: { saltView: name === 'view' ? 1 : 0 },
          entry: map === 'salt' ? 'saltLan' : '',
          journey: { choices: { harbor: 'ship', grove: 'post' }, regions: ['harbor', 'grove'], relays: [] },
          panel: { point: anchor, step: field.step ?? 4 },
          battle: battle ? { id: battle, field, round: 2 } : null
        }
        const world = W.createWorld(map, battle ? 'battle' : 'explore', undefined, s)
        const cast = N.npcCast(s, world.points)
        const actors = cast.map((p) => {
          const g = new Pawn(p.variant, p.scale, { id: p.id, kind: p.variant, quality: 'near' })
          const parent = p.anchor ? world.scene.getObjectByName(p.anchor) : world.scene
          parent.add(g)
          g.position.set(p.x, p.y, p.z)
          g.rotation.y = p.yaw ?? 0
          g.npcMove = p.move
          g.tick(0.476, name === 'seal' ? 0.541 : 0.391)
          if (g.getObjectByName('Ground').visible === !!p.anchor) throw Error('坐姿投影错误 ' + p.id)
          if (!g.getObjectByName('EyeR')) throw Error('人物骨架未加载 ' + p.id)
          return g
        })
        world.update(0.016, 0.55)
        let image
        if (battle) {
          const seat = world.scene.getObjectByName(anchor)
          const { x, y, z } = seat.getWorldPosition(seat.position.clone())
          const coach = anchor === 'MailCoach'
          image = coach
            ? render(world, [x + 2.013, y + 1.756, z + 3.752], [x, y + 1.02, z], 35, 1250, 790)
            : render(world, [x + 0.525, y + 1.384, z + 3.474], [x, y + 0.309, z], 30, 1250, 790)
        } else {
          const shot = world.cameraShot(s)
          image = render(world, shot.position.toArray(), shot.target.toArray(), shot.fov, 1366, 768)
        }
        actors.forEach((g) => g.dispose())
        world.dispose()
        return image
      },
      d
    )
  for (let j = 0; j < ids.length; j += 5) {
    await shoot(
      'cast-' + j,
      ({ parts }) => {
        const { N, w, add, drop, render } = window.npc
        const group = parts.map((id, k) => {
          const g = add(id)
          g.position.set((k - (parts.length - 1) * 0.5) * 1.223, 0, 0)
          g.rotation.y = (2 - k) * 0.139
          N.poseNpc(g, id === 'saltLiang' ? 'Cup' : id === 'chime' ? 'Recall' : 'Idle', 0, 0.3)
          w.scene.add(g)
          return g
        })
        w.update(0.016, 0.31)
        const image = render(w, [0, 1.62, 6.5], [0, 1.04, 0], 20, 2130, 780)
        group.forEach(drop)
        return image
      },
      { parts: ids.slice(j, j + 5) }
    )
    await shoot(
      'faces-' + j,
      (parts) => {
        const { N, w, add, drop, render, camera, stage } = window.npc
        const canvas = document.createElement('canvas')
        canvas.width = 2050
        canvas.height = parts.length * 294
        const ctx = canvas.getContext('2d')
        parts.forEach((id, j) => {
          for (const [k, quality] of ['near', 'field'].entries()) {
            const g = add(id, quality)
            w.scene.add(g)
            N.poseNpc(g, 'Idle', 0, 1.016)
            const h = g.getObjectByName('Root').scale.y
            for (let r = 0; r < 3; r++) {
              g.rotation.y = [0, -1.37, 2.974][r]
              render(w, [0, 1.734 * h, 2.311 * h], [0, 1.437 * h, 0], 26, 340, 290)
              ctx.drawImage(stage.domElement, (k * 3 + r) * 342, j * 294)
            }
            drop(g)
          }
        })
        return canvas.toDataURL('image/jpeg', 0.94)
      },
      ids.slice(j, j + 5)
    )
  }
  for (const [id, move] of [
    ['elder', 'Talk'],
    ['ridgeCourier', 'Work'],
    ['harborLan', 'Talk'],
    ['capitalWen', 'Cut'],
    ['capitalWen', 'Splice'],
    ['chime', 'Recall'],
    ['groveQing', 'Work'],
    ['saltShuo', 'Work'],
    ['saltLiang', 'Bare'],
    ['capitalChild', 'Carry']
  ]) {
    await shoot(
      id + '-' + move,
      ({ id, move }) => {
        const { N, w, add, drop, render } = window.npc
        const g = add(id)
        w.scene.add(g)
        N.poseNpc(g, move, 0.61, 0.2)
        g.rotation.y = id === 'capitalWen' ? -0.143 : -0.43
        const h = g.getObjectByName('Root').scale.y
        const image = render(w, [0, 1.33 * h, 2.87 * h], [0, 1.15 * h, 0], 30, 1160, 816)
        drop(g)
        return image
      },
      { id, move }
    )
  }
} finally {
  await browser.close()
}
