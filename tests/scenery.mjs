import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { tsImport } from 'tsx/esm/api'

const { play } = await tsImport('./scenery-play.ts', import.meta.url)
globalThis.document = {
  createElement: () => ({
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} })
  })
}
const frames = {
  watch: [
    'spawn Board Board-sweep Yu Seat Seat-small Stove Box-take Low-short Mid-double Chip Stove-rest High-long Tongue-clip Axle-brick Lamp',
    'Lamp-start round1 round2 round3 Window-open West-turn North-turn East-turn Window-sign Yu-two Seat Board Bowl-glue Back High-try'
  ],
  road: [
    'spawn Box-listen Box-right Qing Qing-down Sign-flip Seat-up Seat-pour Bridge Bridge-board4 Bridge-lay Rope-tie Wood Back Arch-dig',
    'Gate-old Duck-paper Yard-paper Rail-low Arch-patch Arch-stamp Map-turn Bench-push Register-paper Send-paper Proxy-paper Inside-partner Hatch-wait Hold-put Hold-shut Hold-draw'
  ],
  tide: [
    'spawn Lobby Lobby-walk Man Cards-3 Fifth-lift Gauge-rub Pump-pull East Well Model-side Model-drain Model-flush Model-gate Man-ring',
    'Gate-look Sea-look Valve-look Valve-flush Dish-shade Shells Shells-large5 Shells-small3 Lever-play0 Lever-play2 Tracks-keep Reed-press Fifth-wait Drum-record Back'
  ]
}
const requested = process.argv.slice(2)
const routes = Object.keys(frames)
  .filter(
    (name) => !requested.length || requested.includes(name) || (requested.includes('mud') && name === 'watch')
  )
  .map((name) => [name, play(name)])
assert.ok(routes.length)
delete globalThis.document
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
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text())
  })
  await page.route('http://web:5190/src/main.ts*', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  await page.routeWebSocket('ws://web:5190/**', () => {})
  await page.goto('http://web:5190/')
  await page.evaluate(async () => {
    const { createWorld } = await import('/src/world/index.ts')
    const { Cast } = await import('/src/cast.ts')
    const { PartyTrail } = await import('/src/path.ts')
    const T = await import('/node_modules/.vite/deps/three.js')
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    const camera = new T.PerspectiveCamera(42, 16 / 9, 0.06, 190)
    let mode,
      map,
      cast,
      w,
      t = 0
    const trail = new PartyTrail()
    window.frame = async ({ state: s, action, key, old }) => {
      const next = s.battle ? 'battle' : 'explore'
      if (map !== s.map || mode !== next) {
        cast?.dispose()
        w?.dispose()
        map = s.map
        mode = next
        w = createWorld(map, mode, undefined, s)
        cast = new Cast(w, (message) => {
          throw new Error(message)
        })
      } else if (old) {
        w.syncState(old)
        w.syncState(s, old, action)
      }
      const hero = s.position ?? w.spawn
      trail.start(hero, w.canWalk)
      cast.arrange(s, mode, trail, old, action)
      await Promise.all([...cast.pawns.values()].map((a) => a.ready))
      for (let i = 0; i < 78; i++) w.update(0.03, (t += 0.03))
      if (s.battle) {
        const skill = ['wind', 'shovel', 'ice', 'badge'][s.battle.field.progress]
        w.scene.userData.contact(skill)
        for (let i = 0; i < 7; i++) w.update(0.03, (t += 0.03))
      }
      for (const pawn of cast.pawns.values()) pawn.tick(0.016, t)
      const plan = w.cameraShot?.(s, hero)
      camera.position.set(
        ...(plan?.position.toArray() ?? (s.battle ? [0.23, 4.12, 10.52] : [hero.x, 10.8, hero.z + 10.1]))
      )
      camera.lookAt(...(plan?.target.toArray() ?? (s.battle ? [-0.67, 1.04, 0.2] : [hero.x, 0, hero.z])))
      camera.fov = plan?.fov ?? (s.battle ? 39 : 42)
      const [width, height] =
        key === 'spawn'
          ? [844, 390]
          : s.battle
            ? [1366, 768]
            : /Seat|Gate|Tracks|mud/.test(key)
              ? [667, 375]
              : [960, 540]
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
      renderer.render(w.scene, camera)
      // 每张物证的中心都应落在镜头内。用实际模型测量，同名物件不另搭样板。
      const witness = {
        'Window-sign': '接班手印',
        'West-turn': 'outpostWest波1',
        'Arch-stamp': '比戳',
        'Duck-paper': 'postroadDuck回执',
        'Yard-paper': 'postroadYard回执',
        'Hold-draw': '新邮戳',
        'Shells-small3': '小蟹',
        'Shells-large5': '大蟹',
        'Tracks-keep': '独立呼吸纹',
        'Drum-record': '记录螺纹',
        mud: '新爪印'
      }[key]
      if (witness) {
        const model = w.scene.getObjectByName(witness)
        if (!model?.visible) throw new Error(key + ' 缺少 ' + witness)
        const centre = new T.Box3().setFromObject(model).getCenter(new T.Vector3()).project(camera)
        if (!(Math.abs(centre.x) <= 1 && Math.abs(centre.y) <= 1 && Math.abs(centre.z) <= 1))
          throw new Error(key + ' 物证未入镜 ' + witness)
        console.log(
          witness,
          Math.round(((centre.x + 1) * width) / 2),
          Math.round(((1 - centre.y) * height) / 2)
        )
      }
      console.log(map, key, width, height, renderer.info.render.calls, renderer.info.render.triangles)
      return renderer.domElement.toDataURL('image/jpeg', 0.945)
    }
    window.sheet = async (photos) => {
      const canvas = document.createElement('canvas'),
        ctx = canvas.getContext('2d')
      canvas.width = 4 * 410
      canvas.height = Math.ceil(photos.length / 4) * 232
      ctx.fillStyle = '#172032'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      for (const [i, url] of photos.entries()) {
        const img = new Image()
        img.src = url
        await img.decode()
        const h = Math.min(230, (408 * img.height) / img.width)
        ctx.drawImage(img, (i % 4) * 410, Math.floor(i / 4) * 232 + (230 - h) / 2, 408, h)
      }
      return canvas.toDataURL('image/jpeg', 0.92)
    }
  })
  const save = (name, url) =>
    writeFile('local-docs/' + name + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  for (const [story, steps] of routes) {
    if (requested.length && !requested.includes(story)) continue
    const covered = new Set(
      frames[story]
        .join(' ')
        .split(' ')
        .map((k) => k.split('-')[0])
    )
    for (const { key, action } of steps)
      if (action?.type === 'interact') assert.ok(covered.has(key), key + ' 未拍摄')
    const used = new Map()
    for (const [pageNo, keys] of frames[story].entries()) {
      const photos = []
      for (const key of keys.split(' ')) {
        const matches = steps.map((e, i) => (e.key === key ? i : -1)).filter((i) => i >= 0)
        const occ = used.get(key) ?? 0
        used.set(key, occ + 1)
        const n =
          occ === 0 && ['Seat', 'Board', 'Model-drain', 'Stove'].includes(key) ? matches[0] : matches.at(-1)
        assert.ok(n >= 0, key)
        const url = await page.evaluate((f) => window.frame(f), { ...steps[n], old: steps[n - 1]?.state })
        assert.ok(url.length > 6000, key)
        await save(story + '-' + key + (occ ? '-' + occ : ''), url)
        photos.push(url)
      }
      await save(story + '-' + pageNo, await page.evaluate((urls) => window.sheet(urls), photos))
    }
  }
  if (!requested.length || requested.includes('mud')) {
    const s = structuredClone(routes[0][1][0].state)
    s.map = 'summit'
    s.flags.summitVillage = s.flags.summitPalm = true
    s.puzzle.summitPalm = 2
    s.panel = { point: 'summitAside', kind: 'dialog', choices: [], step: 0 }
    s.journey.finale = 'watch'
    s.journey.core = 'ferry'
    await save('mud', await page.evaluate((state) => window.frame({ state, key: 'mud' }), s))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
