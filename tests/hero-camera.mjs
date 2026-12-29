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
    console.log(msg.text())
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.route('http://web:5190/src/main.ts', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  await page.goto('http://web:5190/')
  await page.evaluate(async () => {
    const { model } = await import('/src/actor.ts')
    const { dressActor } = await import('/src/models/index.ts')
    const { createWorld } = await import('/src/world/index.ts')
    const T = await import('/node_modules/.vite/deps/three.js')
    const w = createWorld('tower', 'battle')
    const stage = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(32, 16 / 9, 0.03, 190)
    const cast = new Map()
    const add = async (kind, id, options = {}) => {
      const glb = await model(kind)
      const look = { id, kind, quality: 'near', lead: true, ...options }
      const start = performance.now()
      const mesh = dressActor(glb.scene, look)
      const actor = new T.Group()
      actor.add(mesh)
      const geo = new T.PlaneGeometry(1, 1)
      const shade = new T.Mesh(
        geo,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          vertexShader:
            'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec2 v;void main(){gl_FragColor=vec4(.02,.01,.05,.51*(1.-smoothstep(.01,.5,length(v))));}'
        })
      )
      shade.scale.set(kind === 'dragon' ? 3.8 : 1.48, kind === 'dragon' ? 3.5 : 1.1, 1)
      shade.rotation.x = -Math.PI / 2
      shade.position.y = 0.043
      actor.add(shade)
      let tri = 0
      mesh.children.forEach((n) => {
        if (n.isMesh) tri += n.geometry.index.count / 3
      })
      console.log(kind, id, look.quality, '三角形', tri, '装配毫秒', Math.round(performance.now() - start))
      w.scene.add(actor)
      cast.set(id, { mesh, actor, glb, mixer: new T.AnimationMixer(mesh) })
    }
    await add('hero', 'hero')
    await add('dragon', 'baby')
    await add('hero', 'friend', { emptyHand: true })
    await add('dragon', 'mother')
    await add('dragon', 'BellStudy', { quality: 'field' })
    for (const kind of ['hero', 'ranger', 'mage', 'healer']) {
      await add(kind, kind + 'Far', { lead: kind === 'hero', quality: 'field' })
    }
    for (const [kind, weapon] of [
      ['ranger', 'bow'],
      ['mage', 'staff'],
      ['healer', 'wand']
    ]) {
      await add(kind, kind, { lead: false, weapon })
    }
    window.scene = { w, stage, camera, cast, add }
  })
  const shoot = async (name, actors, cam, target = [0, 1, 0], fov = 32, size = [1366, 768]) => {
    const data = await page.evaluate(
      ({ actors, cam, target, fov, size }) => {
        const { w, stage, camera, cast } = window.scene
        stage.setSize(...size)
        camera.aspect = size[0] / size[1]
        camera.fov = fov
        camera.updateProjectionMatrix()
        camera.position.set(...cam)
        camera.lookAt(...target)
        for (const { actor } of cast.values()) actor.visible = false
        for (const [
          id,
          yaw = 0,
          x = 0,
          z = 0,
          scale = 1,
          pose = 'Idle',
          phase = 0.175,
          hide = []
        ] of actors) {
          const { actor, mesh, glb, mixer } = cast.get(id)
          actor.visible = true
          actor.position.set(x, 0, z)
          actor.rotation.y = yaw
          actor.scale.setScalar(scale)
          mixer.stopAllAction()
          const clip = glb.animations.find((c) => c.name === pose)
          mixer.clipAction(clip).play()
          mixer.setTime(clip.duration * phase)
          for (const n of mesh.children) if (n.isMesh) n.visible = !hide.includes(n.name)
          if (id === 'friend') {
            const joint = (name) => mesh.getObjectByName(name)
            joint('Root').position.y -= 0.394
            joint('Head').rotation.set(0.027, -0.11, 0.01)
            joint('Torso').rotation.set(0.226, 0.158, 0)
            joint('ArmR').rotation.set(-0.688, 0.663, 0.093)
            joint('ArmL').rotation.set(0.514, 0, 0.11)
            joint('ElbowL').rotation.x = -0.354
            joint('GripL').rotation.set(0.04, 0.08, 0.077)
            joint('ElbowR').rotation.x = -0.592
            const grip = joint('GripR')
            const hand = grip.parent.getWorldQuaternion(grip.quaternion.clone()).invert()
            grip.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ')
            grip.quaternion.premultiply(hand)
            joint('LegR').rotation.x = -1.625
            joint('BootR').rotation.x = 1.817
            joint('LegL').rotation.x = -0.88
            joint('BootL').rotation.x = 1.944
          }
          if (id === 'baby' && actors.length === 2) {
            mesh.getObjectByName('Head').rotation.set(0.011, -0.115, -0.015)
          }
          actor.updateMatrixWorld(true)
        }
        w.update(0.016, 0.5)
        stage.render(w.scene, camera)
        console.log(JSON.stringify(stage.info.render))
        return stage.domElement.toDataURL()
      },
      { actors, cam, target, fov, size }
    )
    assert.ok(data.length > 4000)
    await writeFile('local-docs/' + name + '.png', Buffer.from(data.split(',')[1], 'base64'))
    console.log('已拍摄', name)
    assert.deepEqual(errors, [])
  }
  await shoot('hero', [['hero', 0.43]], [0, 1.423, 2.061], [0, 1.343, 0], 28)
  await shoot('baby', [['baby', -0.57]], [0, 1.486, 4.951], [-0.262, 1.238, 0.56], 34)
  await shoot(
    'together',
    [
      ['friend', 1.26, -0.704, 0.074, 1, 'Idle', 0, ['WeaponL', 'WeaponR']],
      ['baby', -1.135, 1.029, -0.097, 0.668]
    ],
    [0.067, 1.066, 3.454],
    [0.056, 0.842, 0.024],
    26
  )
  await shoot('full', [['hero', -0.46]], [0, 1.36, 3.68], [0, 0.97, 0], 32)
  await shoot('rear', [['hero', 2.67]], [0, 1.31, 3.62], [0, 0.954, 0], 32)
  await shoot('side', [['baby', -1.323]], [0, 1.51, 4.97], [0, 1.218, 0], 32)
  for (const kind of ['ranger', 'mage', 'healer']) {
    await shoot(kind, [[kind, -0.38]], [0, 1.423, 3.861], [0, 0.992, 0], 33)
    await shoot(kind + '-rear', [[kind, 2.649]], [0, 1.423, 3.861], [0, 0.992, 0], 33)
  }
  await shoot('mother', [['mother', -0.645]], [0, 1.515, 5.071], [-0.15, 1.173, 0], 32)
  await shoot(
    'family',
    [
      ['baby', 0.733, -1.493, 0.452, 0.786, 'Idle', 0.166, ['Bell', 'Knot', 'Clasp']],
      ['mother', -0.897, 1.083, -0.732, 1.18]
    ],
    [0, 1.751, 5.893],
    [0, 1.32, 0],
    32
  )
  const battle = [
    ['heroFar', 1.73, -2.18, 0.68],
    ['mageFar', 1.234, -2.18, -1.43],
    ['healerFar', 1.44, -3.95, -0.81],
    ['rangerFar', 1.789, -3.95, 1.3],
    ['BellStudy', -0.81, 2.54, 0, 1.15]
  ]
  for (const size of [
    [1366, 768],
    [844, 390],
    [667, 375]
  ]) {
    await shoot('battle-' + size[0], battle, [1.25, 4.82, 10.52], [-0.36, 0.12, 0.2], 39, size)
  }
  await shoot('grip', [['hero', -0.461]], [0, 0.886, 1.744], [-0.34, 0.714, 0.06], 23)
  await shoot('slash', [['hero', 0.56, 0, 0, 1, 'Slash', 0.551]], [0, 1.552, 3.726], [0, 0.96, 0.12], 33)
} finally {
  await browser.close()
}
