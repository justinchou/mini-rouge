import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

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
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text() + ' ' + msg.location().url)
    if (msg.type() === 'log') console.log(msg.text())
  })
  await page.route(
    (url) => url.pathname === '/src/main.ts',
    (r) => r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  await page.goto('http://web:5190/')
  const ids = await page.evaluate(async () => {
    const T = await import('/node_modules/.vite/deps/three.js')
    const { FIGHTS } = await import('/shared/balance.ts')
    const { createEnemy, poseCreature } = await import('/src/world/creatures.ts')
    const { createWorld } = await import('/src/world/index.ts')
    const world = createWorld('tower', 'battle')
    const stage = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(28, 1, 0.03, 190)
    const list = Object.entries(FIGHTS)
      .flatMap(([id, fight]) => fight.pack.map(([kind, name], i) => ({ id: id + i, kind, name })))
      .filter((m) => m.kind !== 'dragon')
    list.push(
      { id: 'chick', kind: 'snowbird', name: '雪翎幼鸟' },
      { id: 'pup0', kind: 'wolf', name: '幼狼' },
      { id: 'fry', kind: 'sailCrab', name: '帆下小蟹' },
      { id: 'ancient', kind: 'ancient', name: '远古生物' }
    )
    const cache = new Map()
    const shadow = new T.Mesh(
      new T.CircleGeometry(1, 32),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v;void main(){gl_FragColor=vec4(.02,.01,.05,.7*(1.-smoothstep(.13,1.,length(v))));}'
      })
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.037
    world.scene.add(shadow)
    const load = (item, quality) => {
      const key = item.id + quality
      if (cache.has(key)) return cache.get(key)
      const start = performance.now(),
        mesh = createEnemy(item.kind, { ...item, quality })
      console.log(
        item.id,
        quality,
        mesh.children.filter((c) => c.isMesh).reduce((n, c) => n + c.geometry.index.count / 3, 0),
        Math.round(performance.now() - start) + 'ms'
      )
      world.scene.add(mesh)
      cache.set(key, mesh)
      return mesh
    }
    const shoot = ({ items, cols, width, height, quality = 'near', elevation = 0.189 }) => {
      const sheet = document.createElement('canvas')
      sheet.width = cols * width
      sheet.height = Math.ceil(items.length / cols) * height
      const ctx = sheet.getContext('2d')
      stage.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      let prev
      items.forEach(([id, move = 'Idle', phase = 0, yaw = -0.57, zoom = 1, focus], i) => {
        const item = list.find((q) => q.id === id)
        const mesh = load(item, quality)
        if (!prev) for (const m of cache.values()) m.visible = false
        else prev.visible = false
        prev = mesh
        mesh.visible = true
        mesh.rotation.y = yaw
        poseCreature(mesh, item.kind, move, phase, 1.11)
        mesh.updateMatrixWorld(true)
        const box = new T.Box3().setFromObject(mesh, true)
        const center = box.getCenter(new T.Vector3())
        const size = box.getSize(new T.Vector3())
        if (focus) center.copy(mesh.getObjectByName(focus).getWorldPosition(new T.Vector3()))
        const scale = Math.max(size.y + 0.12 * size.z, size.x / camera.aspect)
        const dist = (2.23 * scale + 0.29 * size.z) / zoom
        camera.position.set(center.x, center.y + dist * elevation, center.z + dist)
        camera.lookAt(center)
        shadow.scale.set(size.x * 0.62, size.z * 0.671, 1)
        stage.render(world.scene, camera)
        const x = (i % cols) * width,
          y = Math.floor(i / cols) * height
        ctx.drawImage(stage.domElement, x, y)
        ctx.fillStyle = '#181c34c9'
        ctx.fillRect(x, y, width, height >= 470 ? 36 : 26)
        ctx.font = (height >= 470 ? '19px' : '15px') + ' sans-serif'
        ctx.fillStyle = '#fff1cb'
        ctx.fillText(
          item.name + '   ' + id + (move === 'Idle' ? '' : '    ' + move),
          x + 12,
          y + (height >= 470 ? 26 : 19)
        )
      })
      return sheet.toDataURL()
    }
    window.shoot = shoot
    return list.map((m) => m.id)
  })
  const run = async (name, options) => {
    const image = await page.evaluate((opts) => window.shoot(opts), options)
    await writeFile('local-docs/' + name + '.png', Buffer.from(image.split(',')[1], 'base64'))
    console.log(name, '已拍')
  }
  const shots = process.argv.slice(2)
  if (!shots.length || shots.includes('atlas'))
    for (let i = 0; i < ids.length; i += 9) {
      await run('cast-' + Math.floor(i / 9), {
        items: ids.slice(i, i + 9).map((id) => [id]),
        cols: 3,
        width: 486,
        height: 408
      })
    }
  if (!shots.length || shots.includes('motion')) {
    const choices = [
      ['boar0', 'Charge'],
      ['armor0', 'Charge'],
      ['watcher0', 'Charge'],
      ['watcher1', 'Charge'],
      ['sentinel0', 'Charge'],
      ['ridgeBirds0', 'dive'],
      ['ridgeBirds1', 'peck'],
      ['ridgeRivets0', 'pry'],
      ['ridgeRivets1', 'ram'],
      ['ridgeEscort0', 'swing'],
      ['harborCrab0', 'furl'],
      ['harborTow0', 'hook'],
      ['grovePounce0', 'pounce'],
      ['groveRescue0', 'highSweep'],
      ['groveRescue1', 'jam'],
      ['saltHerd0', 'rush'],
      ['saltWind0', 'claw'],
      ['capitalLock0', 'paw'],
      ['capitalEcho0', 'stamp'],
      ['capitalEcho1', 'sweep'],
      ['summitWatch0', 'bash'],
      ['summitRoad0', 'crash'],
      ['summitTide0', 'chain'],
      ['chorusDrum0', 'steal'],
      ['outpostLamp0', 'snow'],
      ['relayGroveBattle0', 'slice'],
      ['ancient', 'Charge']
    ]
    for (const [id, move] of choices) {
      await run('motion-' + id, {
        items: [
          ['Idle', 0],
          ['Ready', 0],
          [move, 0.56],
          ['Blocked', 0.39],
          ['Shift', 0.5],
          [id === 'ridgeEscort0' ? 'Ally' : 'Calm', 1]
        ].map(([key, p]) => [id, key, p, -0.754]),
        cols: 3,
        width: 418,
        height: 359
      })
      await run('close-' + id, {
        items: [[id, 'Idle', 0, -0.359, 1.012]],
        cols: 1,
        width: 891,
        height: 768,
        elevation: 0.115
      })
    }
  }
  if (!shots.length || shots.includes('study')) {
    for (const id of [
      'wolf0',
      'ridgeEscort0',
      'sentinel0',
      'capitalLock0',
      'ancient',
      'saltHerd0',
      'ridgeBirds0'
    ]) {
      await run('study-' + id, {
        items: [
          [id, 'Idle', 0, 0],
          [id, 'Idle', 0, -1.57],
          [id, 'Idle', 0, 3.14],
          [id, 'Idle', 0, -0.412, 1.81, 'Hit']
        ],
        cols: 2,
        width: 660,
        height: 538
      })
    }
    for (let i = 0; i < ids.length; i += 20)
      await run('field-' + i, {
        items: ids.slice(i, i + 20).map((id) => [id, 'Idle', 0, -1.03]),
        quality: 'field',
        cols: 5,
        width: 304,
        height: 272,
        elevation: 0.47
      })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
