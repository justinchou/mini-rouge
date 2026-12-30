// MR_CAPTURE=portrait scripts/verify.sh portrait browser node art/portraits.mjs
// 检查 local-docs/portrait/out/ 后把 WebP 复制到 public/portraits/。
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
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
  env: { ...process.env, LP_NUM_THREADS: '4', LIBGL_ALWAYS_SOFTWARE: '1', EGL_PLATFORM: 'surfaceless' }
})

try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('http://web:5190/src/main.ts*', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  await page.goto('http://web:5190/')
  await mkdir('local-docs/out', { recursive: true })
  await page.exposeFunction('save', async (file, data) => {
    assert.match(file, /^[a-zA-Z-]+\.webp$/)
    assert.match(data, /^data:image\/webp;base64,/)
    await writeFile('local-docs/out/' + file, Buffer.from(data.split(',')[1], 'base64'))
    console.log(file)
  })
  await page.evaluate(async () => {
    const { model } = await import('/src/actor.ts')
    const { dressActor } = await import('/src/models/index.ts')
    const { createNpc, poseNpc, npcIds } = await import('/src/models/npc.ts')
    const { cast } = await import('/src/models/npc/cast.ts')
    const { ROLES } = await import('/shared/game.ts')
    const { portrait } = await import('/src/ui/portraits.ts')
    const T = await import('/node_modules/.vite/deps/three.js')

    const stage = new T.WebGLRenderer({ alpha: true, antialias: true })
    const scene = new T.Scene()
    scene.add(new T.HemisphereLight(0xfffaf4, 0xffd1c8, 1.42))
    function light(tint, power, x, y, z) {
      const lamp = new T.DirectionalLight(tint, power)
      lamp.position.set(x, y, z)
      scene.add(lamp)
    }
    light(0xffebd8, 2.12, -4, 6, 6)
    light(0xcfebff, 0.93, 5, 1, 4)
    light(0xffdc90, 2.5, 1, 4, -4)
    light(0x96ceff, 2.7, 4, 1, -4)

    // 以头骨为基准，保留肩膀上缘。圆框需完整包住蒙皮后的帽檐、发髻和饰物。
    function frame(actor, kind) {
      actor.updateMatrixWorld(true)
      const head = actor.getObjectByName('Head')
      const chin = head.getWorldPosition(new T.Vector3())
      const center = new T.Vector3(kind === 'hero' ? -0.03 : 0, cast[kind]?.age === '幼' ? 0.235 : 0.263, 0)
      center.multiplyScalar(head.scale.x).add(chin)
      const distance = 2.8 * head.scale.x
      const p = new T.Vector3()
      let radius = 0.43 * head.scale.x
      for (const mesh of actor.children) {
        if (!mesh.visible || !mesh.isSkinnedMesh) continue
        const pos = mesh.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          if (pos.getY(i) < 1.09) continue
          mesh.getVertexPosition(i, p)
          if (p.y < chin.y + 0.015) continue
          p.sub(center)
          const span = (Math.hypot(p.x, p.y) * distance) / (distance - p.z)
          radius = Math.max(radius, span + 0.013)
        }
      }
      const fov = 2 * T.MathUtils.radToDeg(Math.atan(radius / distance))
      const camera = new T.PerspectiveCamera(fov, 1, 0.1, 10)
      camera.position.copy(center)
      camera.position.z += distance
      return camera
    }

    const size = 256
    stage.setSize(3 * size, 3 * size)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    const roles = Object.keys(ROLES)
    const saved = new Set()
    const template = document.createElement('template')
    for (const kind of [...roles, ...npcIds]) {
      for (const lead of roles) {
        template.innerHTML = portrait(kind, lead)
        const file = template.content.firstChild.src.split('/').pop()
        if (saved.has(file)) continue
        saved.add(file)
        const main = roles.includes(kind)
        const id = kind === 'childhood' ? 'childhood:' + lead : kind
        const look = { kind, id, quality: 'near', lead: lead === kind, emptyHand: true }
        const actor = main ? dressActor((await model(kind)).scene, look) : createNpc(kind, look)
        if (!main) poseNpc(actor, 'Empty', 0, 0)
        scene.add(actor)
        // 肩膀略向外，视线转向说话对象。沿用每个人的眉眼和嘴角。
        const joint = (name) => actor.getObjectByName(name)
        const tilt = { 慈: 0.044, 笑: -0.048, 静: 0.023, 毅: -0.017, 愁: -0.035, 奇: 0.071 }
        joint('Root').scale.setScalar(1)
        joint('Torso').rotation.set(0.01, 0.46, 0)
        const yaw = kind === 'ranger' ? -0.255 : -0.157
        joint('Head').rotation.set(-0.03, yaw, tilt[cast[kind]?.face] ?? 0.033)
        if (!main) {
          for (const side of ['L', 'R']) {
            joint('Lid' + side).position.z = 0.22
            joint('Shut' + side).position.z = 0.108
          }
        }
        for (const side of ['L', 'R']) joint('Eye' + side).position.x = 0.002
        joint('Jaw').position.z += main ? 0.006 : 0.012
        joint('Jaw').scale.y *= 1.3
        stage.render(scene, frame(actor, kind))
        ctx.clearRect(0, 0, size, size)
        ctx.drawImage(stage.domElement, 0, 0, size, size)
        await window.save(file, canvas.toDataURL('image/webp', 0.9))
        actor.removeFromParent()
        for (const mesh of actor.children) {
          if (!mesh.isMesh) continue
          mesh.geometry.dispose()
          mesh.material.dispose()
          mesh.skeleton.dispose()
        }
      }
    }
    stage.dispose()
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
