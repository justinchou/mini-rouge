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
  })
  await page.route('http://web:5190/src/main.ts', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  await page.goto('http://web:5190/')
  await page.evaluate(async () => {
    const { createWorld } = await import('/src/world/index.ts')
    const { createEnemy, poseCreature } = await import('/src/world/creatures.ts')
    const { model } = await import('/src/actor.ts')
    const { dressActor } = await import('/src/models/index.ts')
    const T = await import('/node_modules/.vite/deps/three.js')
    const render = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(39, 16 / 9, 0.065, 190)
    const actors = {}
    for (const id of ['hero', 'ranger', 'mage', 'healer', 'dragon', 'friend', 'baby']) {
      const kind = id === 'friend' ? 'hero' : id === 'baby' ? 'dragon' : id
      const glb = await model(kind)
      const mesh = dressActor(glb.scene, {
        kind,
        id,
        quality: kind === id ? 'field' : 'near',
        keepsake: id === 'dragon' ? 'full' : undefined,
        lead: kind === 'hero',
        emptyHand: id === 'friend'
      })
      const actor = new T.Group()
      actor.add(mesh)
      const clip = glb.animations.find((c) => c.name === 'Idle')
      const mixer = new T.AnimationMixer(mesh)
      mixer.clipAction(clip).play()
      mixer.setTime(id === 'friend' ? 0 : clip.duration * 0.175)
      if (id === 'dragon')
        for (const name of ['Bell', 'Clasp', 'Knot']) mesh.getObjectByName(name).visible = false
      if (id === 'baby') mesh.getObjectByName('Head').rotation.set(0.011, -0.115, -0.015)
      if (id === 'friend') {
        const bone = (name) => mesh.getObjectByName(name)
        for (const name of ['WeaponL', 'WeaponR']) bone(name).visible = false
        bone('Root').position.y -= 0.394
        bone('Head').rotation.set(0.027, -0.11, 0.01)
        bone('Torso').rotation.set(0.226, 0.158, 0)
        bone('ArmR').rotation.set(-0.688, 0.663, 0.093)
        bone('ArmL').rotation.set(0.514, 0, 0.11)
        bone('ElbowL').rotation.x = -0.354
        bone('GripL').rotation.set(0.04, 0.08, 0.077)
        bone('ElbowR').rotation.x = -0.592
        actor.rotation.y = 1.26
        const grip = bone('GripR')
        const inv = grip.parent.getWorldQuaternion(grip.quaternion.clone()).invert()
        grip.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ')
        grip.quaternion.premultiply(inv)
        bone('LegR').rotation.x = -1.625
        bone('BootR').rotation.x = 1.817
        bone('LegL').rotation.x = -0.88
        bone('BootL').rotation.x = 1.944
      }
      const shadow = new T.Mesh(
        new T.PlaneGeometry(1.5, 1.2),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          vertexShader:
            'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec2 tex;void main(){gl_FragColor=vec4(.02,.01,.05,.59*(1.-smoothstep(.01,.5,length(tex-.5))));}'
        })
      )
      shadow.rotation.x = -Math.PI / 2
      shadow.position.y = 0.047
      actor.add(shadow)
      actors[id] = actor
    }
    window.frameset = { createWorld, render, camera, actors, createEnemy, poseCreature }
  })
  async function shoot(name, map, opts = {}) {
    const { image, calls, tri } = await page.evaluate(
      async ({ map, name, opts }) => {
        const { camera, render, createWorld, actors, createEnemy, poseCreature } = window.frameset
        const {
          flags = {},
          puzzle = {},
          battle,
          mode = 'explore',
          room,
          at = [0, 0],
          point,
          cam,
          target,
          fov = 39,
          party = [],
          open,
          action,
          size = [1024, 576]
        } = opts
        const state = {
          map,
          room,
          party: [{ id: 'hero' }],
          flags: { dawn: map === 'ridge', ...flags },
          puzzle,
          battle: battle && {
            id: battle,
            field: { progress: opts.progress ?? 0, misses: opts.damage ?? 0, seen: true, ally: opts.ally }
          },
          panel: point ? { point } : null
        }
        const w = createWorld(map, battle ? 'battle' : mode, room, state)
        if (room) await new Promise((resolve) => setTimeout(resolve, 180))
        if (action) w.syncState(state, state, action)
        if (open) w.openDoor(open)
        for (const [kind, x, z, yaw, scale = 1] of party) {
          const mesh = actors[kind]
          w.scene.add(mesh)
          mesh.position.set(x, 0, z)
          mesh.rotation.y = yaw
          mesh.scale.setScalar(scale)
        }
        if (battle) {
          const kind = { ridgeEscort: 'bridgeGuard', ridgeRivets: 'riveter', ridgeBirds: 'snowbird' }[battle]
          const n = battle === 'ridgeEscort' ? 1 : 2
          for (let j = 0; j < n; j++) {
            const enemy = createEnemy(kind, { kind, id: battle + j, quality: 'field' })
            enemy.position.set(n === 1 ? 2.54 : j ? 3.54 : 2.35, 0, n === 1 ? 0 : j ? 1.13 : -1.13)
            enemy.rotation.y = opts.ally ? 0.926 : -1.04
            poseCreature(enemy, kind, opts.ally ? 'Ally' : 'Idle', 0, 0.64, { ally: opts.ally })
            w.scene.add(enemy)
          }
        }
        for (let i = 0; i < 45; i++) w.update(0.02, i * 0.02)
        const [x, z] = at
        const plan = mode === 'title' ? w.titleCamera : w.cameraShot?.(state, { x, z })
        camera.position.set(
          ...(cam || plan?.position.toArray() || (room ? [0, 8.65, 9.7] : [x, 10.8, z + 10.1]))
        )
        camera.lookAt(...(target || plan?.target.toArray() || (room ? [0, 0.85, 0] : [x, 0, z])))
        camera.aspect = size[0] / size[1]
        camera.fov = cam ? fov : plan?.fov || (room ? 46 : 42)
        camera.updateProjectionMatrix()
        render.setSize(...size)
        render.render(w.scene, camera)
        const image = render.domElement.toDataURL('image/jpeg', 0.94)
        const { calls, triangles: tri } = render.info.render
        for (const mesh of Object.values(actors)) mesh.removeFromParent()
        w.dispose()
        return { image, calls, tri }
      },
      { map, name, opts }
    )
    assert.ok(image.length > 4000)
    await writeFile('local-docs/' + name + '.jpg', Buffer.from(image.split(',')[1], 'base64'))
    console.log(name, '绘制', calls, '三角形', tri)
    assert.deepEqual(errors, [])
    return image
  }
  async function sheet(name, photos) {
    const board = await page.evaluate(async (photos) => {
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = Math.ceil(photos.length / 3) * 225
      const ctx = canvas.getContext('2d')
      for (const [i, url] of photos.entries()) {
        const image = new Image()
        image.src = url
        await image.decode()
        ctx.drawImage(image, (i % 3) * 400, Math.floor(i / 3) * 225, 400, 225)
      }
      return canvas.toDataURL('image/jpeg', 0.93)
    }, photos)
    await writeFile('local-docs/' + name + '.jpg', Buffer.from(board.split(',')[1], 'base64'))
  }
  const party = [
    ['hero', -2.18, 0.68, 1.73],
    ['mage', -2.18, -1.43, 1.234],
    ['healer', -3.95, -0.81, 1.44],
    ['ranger', -3.95, 1.3, 1.789]
  ]
  const ridge = (name, opts) => shoot(name, 'ridge', opts)
  const repair = {
    ridgeLadder: true,
    ridgeBell: true,
    ridgeRivets: true,
    ridgeArrow: true,
    ridgeAnchor: true,
    ridgeSignal: true
  }
  const fixed = { ...repair, ridgeBridge: true, ridgeEscort: true, ridgeLetter: true, ridgeOpen: true }
  if (process.argv[2] !== 'first')
    await sheet('station', [
      await shoot('breakfast', 'village', {
        point: 'ridgeBreakfast',
        flags: { dawn: true },
        party: [['dragon', 3.644, 4.116, 0.781, 0.698]]
      }),
      await ridge('loop', { at: [1.1, 12.1], puzzle: { ridgeMark: 1 } }),
      await ridge('coach', { point: 'ridgeCourier' }),
      await ridge('bell', { point: 'ridgeBell', flags: { ridgeTest2: true, ridgeTest3: true } }),
      await ridge('south', { at: [-3.41, 4.01] }),
      await ridge('north', { at: [0.6, -9.1], flags: fixed, puzzle: { ridgeRoute: 1 } }),
      await ridge('bridge-up', { point: 'ridgeEscort' }),
      await ridge('bridge-down', {
        flags: fixed,
        cam: [4.368, 4.436, 5.814],
        target: [0, 0.843, -1.474],
        fov: 46
      }),
      await ridge('load', { point: 'ridgeCable', flags: repair }),
      await ridge('wheel', { point: 'ridgeEscort', flags: { ...repair, ridgeBridge: true } }),
      await ridge('escort', { battle: 'ridgeEscort', party }),
      await ridge('arrival', { battle: 'ridgeEscort', party, progress: 3, damage: 1, ally: true }),
      await ridge('guard', {
        battle: 'ridgeRivets',
        party,
        progress: 2,
        cam: [0.21, 4.56, 12.4],
        target: [0, 0.55, -0.512]
      }),
      await ridge('birds', {
        battle: 'ridgeBirds',
        party,
        cam: [0.21, 4.56, 12.4],
        target: [0, 0.55, -0.512]
      }),
      await ridge('seat', { flags: fixed, point: 'ridgeSeat' })
    ])
  if (process.argv[2] !== 'ridge') {
    const bridge = { target: [0, 1.03, -2.097], cam: [3.82, 4.112, 5.486], fov: 47 }
    const mill = { target: [-4.66, 1.763, -7.44], cam: [-3.81, 3.416, -0.777], fov: 45 }
    const door = { target: [9.56, 1.1, 3.49], cam: [6.91, 1.95, 5.776] }
    await sheet('old', [
      await shoot('title', 'village', { mode: 'title', party: [['hero', 1.79, 0.72, 3.371]] }),
      await shoot('village', 'village', { at: [0, 1.73] }),
      await shoot('lamp', 'village', { point: 'seal', flags: { seal: true }, at: [2.84, 5.69] }),
      await shoot('closed', 'village', door),
      await shoot('opened', 'village', { ...door, open: 'bakerDoor' }),
      await shoot('fork', 'forest', {
        at: [0, -5.91],
        flags: { bridge: true },
        party: [['hero', 0, -5.91, 3.141]]
      }),
      await shoot('raised', 'forest', bridge),
      await shoot('lowered', 'forest', { ...bridge, flags: { bridge: true } }),
      await shoot('running', 'mill', mill),
      await shoot('stopped', 'mill', {
        ...mill,
        flags: { sluice: true, wheel: true },
        puzzle: { sluice: 4, wheel: 0 }
      }),
      await shoot('sluice', 'mill', { point: 'sluice', at: [5.09, -5.78], puzzle: { sluice: 3 } }),
      await shoot('organ', 'church', { at: [0, -8.34], point: 'organ', puzzle: { organ: 2 } }),
      await shoot('altar', 'tower', { point: 'star', at: [-9, 2], flags: { star: true } }),
      await shoot('rescue', 'tower', {
        mode: 'battle',
        cam: [1.25, 4.82, 10.52],
        target: [-0.36, 0.12, 0.2],
        party: [...party, ['baby', 2.54, 0, -0.81, 1.15]]
      }),
      await shoot('reunion', 'tower', {
        mode: 'battle',
        cam: [0.067, 1.066, 3.454],
        target: [0.056, 0.842, 0.024],
        fov: 26,
        party: [
          ['friend', -0.704, 0.074, 1.26, 1],
          ['baby', 1.029, -0.097, -1.135, 0.668]
        ]
      })
    ])
    const photos = []
    for (const room of ['shop', 'baker', 'elder', 'chime', 'inn', 'post', 'machine', 'grain']) {
      photos.push(
        await shoot(room, ['machine', 'grain'].includes(room) ? 'mill' : 'village', {
          room,
          flags: { baker: true, mailDelivered: true },
          puzzle: { sluice: 3 }
        })
      )
    }
    await sheet('houses', photos)
  }
} finally {
  await browser.close()
}
