import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

import 'tsx/esm'
async function fixture() {
  const { begin, turn } = await import('../server/battle.ts')
  const { actor } = await import('../server/party.ts')
  const { skillsFor } = await import('../shared/game.ts')
  const { assignMove, orderFor } = await import('../shared/combat.ts')

  const { FIGHTS } = await import('../shared/balance.ts')
  const roles = ['hero', 'ranger', 'mage', 'healer']
  function eventsFor(s, commands = []) {
    let moves = []
    for (let i = 0; i < roles.length; i++) {
      const role = roles[i]
      if (orderFor(s, moves, role)) continue
      const [skill, target] = (commands[i] ?? 'guard').split('/')
      const spec = skillsFor(s, role).find((a) => a.id === skill)
      if (!spec && s.party[i].hp === 0) continue
      assert.ok(spec && !spec.disabled, s.battle.id + ' 技能不可用 ' + skill)
      moves = assignMove(s, moves, role, { actor: role, skill, target: target ?? spec.targets[0].id })
    }
    return turn(s, moves)
  }
  const init = (id) => {
    const s = {
      party: roles.map((r) => actor(r, 13)),
      items: { herb: 3, tea: 4 },
      flags: { ridgeAnchor: true, ridgeArrow: true, harborMist: true },
      puzzle: {},
      gold: 0
    }
    begin(s, id)
    return s
  }

  const snaps = ['wolf', 'dragon', 'ridgeEscort', 'harborTow', 'ridgeRivets'].map((id, i) => {
    const s = init(id)
    const commands = [
      ['slash'],
      ['untie', 'shoot', 'spark'],
      ['steady'],
      ['guard', 'guard', 'guard', 'mist'],
      ['press', 'lever']
    ][i]
    return [s, eventsFor(structuredClone(s), commands), ['slash', 'untie', 'steady', 'mist', 'lever'][i]]
  })
  const rounds = Object.keys(FIGHTS).map((id) => {
    const s = init(id)
    return [s, eventsFor(structuredClone(s))]
  })
  const wolf = init('wolf')
  eventsFor(wolf)
  wolf.party[0].hp = 1
  const sweep = eventsFor(structuredClone(wolf), ['cover'])
  const down = structuredClone(wolf)
  down.party[0].hp = 0
  const revive = eventsFor(structuredClone(down), ['', 'herb/hero'])
  const death = init('gate')
  death.battle.enemies[0].hp = 1
  const events = eventsFor(structuredClone(death), ['attack'])
  return { snaps, rounds, wolf, sweep, down, revive, death, events }
}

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
    if (m.type() === 'log' || m.type() === 'warning') console.log(m.text())
  })
  await page.route('**/src/main.ts*', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
  )
  // 记录声音调用帧。音色、音量与真实扬声器由声音验证单独检查。
  await page.route('**/src/music.ts*', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: `
    export function battleSound(e,phase){window.cues.push(phase+':'+e.skill)}
    export function clearBattleSounds(){window.cues.push('clear')}
  `
    })
  )
  await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
  await page.goto('http://web:5190/')
  await page.evaluate(
    async ({ snaps, rounds, wolf, sweep, down, revive, death, events }) => {
      const { Pawn } = await import('/src/actor.ts')
      const { onFootfall } = await import('/src/motion/events.ts')
      const { directStory } = await import('/src/motion/story.ts')
      const { createWorld } = await import('/src/world/index.ts')
      const { tasks } = await import('/src/motion/tasks.ts')
      const T = await import('/node_modules/.vite/deps/three.js')
      let world = createWorld('tower', 'battle')
      const render = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      const camera = new T.PerspectiveCamera(32, 1, 0.04, 180)
      let cast = new Map()
      const add = async (kind, id, options = {}, scale = 1) => {
        const a = new Pawn(kind, scale, { kind, id, quality: 'near', ...options })
        world.scene.add(a)
        cast.set(id, a)
        await a.ready
        return a
      }
      const clear = () => {
        for (const a of cast.values()) a.dispose()
        cast.clear()
      }
      const check = (ok, msg) => {
        if (!ok) throw new Error(msg)
      }
      const { PI } = Math
      const gallery = (cols, rows, w = 325, h = 315) => {
        const out = document.createElement('canvas')
        out.width = w * cols
        out.height = h * rows
        const pen = out.getContext('2d')
        let frame = 0
        return {
          shoot(title, from = [1.42, 1.124, 3.6], aim = [0, 1, 0], fov = 32) {
            if (render.domElement.width !== w || render.domElement.height !== h) render.setSize(w, h)
            camera.position.set(...from)
            camera.lookAt(...aim)
            camera.aspect = w / h
            camera.fov = fov
            camera.updateProjectionMatrix()
            world.update(0.016, 0.51)
            render.render(world.scene, camera)
            const x = (frame % cols) * w,
              y = Math.floor(frame / cols) * h
            pen.drawImage(render.domElement, x, y)
            pen.fillStyle = 'rgba(14,12,28,.76)'
            pen.fillRect(x + 7, y + 6, title.length * 9 + 19, 24)
            pen.font = '14px monospace'
            pen.fillStyle = '#ffdf9e'
            pen.fillText(title, x + 15, y + 23)
            frame++
          },
          save: () => out.toDataURL('image/jpeg', 0.94).split(',')[1]
        }
      }
      async function travel() {
        const a = await add('hero', 'hero', { lead: true, armor: 'mail' })
        a.audible = true
        a.surfaceAt = ({ x }) => (x > 0 ? 'salt' : 'wood')
        const cues = []
        const off = onFootfall((e) => cues.push(e))
        const pics = gallery(5, 4, 285, 316)
        const y = () => Math.min(a.anchor('AnkleR').y, a.anchor('AnkleL').y)
        let clock = 0
        const tick = (dt = 1 / 60) => {
          if (a.walking) a.position.z += (a.running ? 4.6 : 1.96) * dt
          clock += dt
          a.tick(dt, clock)
        }
        const shoot = (title) => {
          const z = a.position.z
          pics.shoot(title, [2.82, 1.16, z + 2.36], [0, 1.165, z], 39)
        }
        tick(5)
        shoot('Idle')
        a.suspended = true
        tick()
        check(!a.getObjectByName('Ground').visible, '吊网角色脚底阴影未隐藏')
        a.suspended = false
        tick()
        check(a.getObjectByName('Ground').visible, '吊网落地后脚底阴影未恢复')
        for (const run of [false, true]) {
          a.walking = true
          a.running = run
          let frame = -1
          for (let j = 0; j < 61; j++) {
            tick()
            if (j === 13 || j === 20 || j === 25 || j === 30 || (run && j === 34))
              shoot((run ? 'Run ' : 'Walk ') + ++frame)
            for (const s of ['L', 'R']) {
              const p = a.anchor('Ankle' + s, 0, -0.144, -0.105),
                q = a.anchor('Ankle' + s, 0, -0.144, 0.197)
              check(Math.min(p.y, q.y) > -0.013, '鞋底入地 ' + Math.min(p.y, q.y) + ' ' + j)
            }
          }
        }
        check(
          cues.some((e) => e.kind === 'idle') &&
            cues.filter((e) => e.kind === 'walk').length >= 3 &&
            cues.filter((e) => e.kind === 'run').length >= 4,
          '行走事件缺失'
        )
        check(
          cues.every((e) => e.foot === 'both' || (e.surface === 'salt') === (e.foot === 'L')),
          '脚底材质不实'
        )
        a.position.set(0, 0, 0)
        a.resetMotion()
        tick()
        const frames = [3, 6, 9, 13, 20, 26, 35, 43, 47, 56]
        let peak = 0
        a.jump()
        for (let i = 1; i <= 56; i++) {
          if (i < 54) a.jump()
          tick()
          if (frames.includes(i)) shoot('Jump ' + i)
          check(a.position.y === 0, '根高度改变')
          peak = Math.max(peak, y())
        }
        check(peak > 0.54 && Math.abs(y() - 0.145) < 0.01, '腾空及着陆')
        check(
          cues
            .filter((e) => ['jump', 'air', 'land'].includes(e.kind))
            .map((e) => e.kind)
            .join('/') === 'jump/air/land',
          '跳跃重复或遗漏'
        )
        console.log('探索触地', JSON.stringify(cues.map((e) => [e.kind, e.foot, e.surface])), peak)
        off()
        clear()
        return pics.save()
      }
      async function story() {
        const a = await add('hero', 'hero', { lead: true, keepsake: 'full', emptyHand: true })
        const d = await add('dragon', 'baby', {}, 0.668)
        const pics = gallery(2, 4, 625, 352)
        a.position.set(-0.704, 0, 0.074)
        a.rotation.y = 1.26
        d.position.set(1.029, 0, -0.097)
        d.rotation.y = -1.135
        d.freed = true
        d.gear()
        const st = { panel: { step: 1, kind: 'ending' }, party: [{ id: 'hero' }] }
        let t = 0
        const sample = (title, dt) => {
          t += dt
          d.tick(dt, t)
          a.tick(dt, t)
          pics.shoot(title, [0.067, 1.066, 3.905], [0.056, 0.823, 0.024], 26)
        }
        directStory(st, cast, {})
        for (const dt of [0.39, 0.35, 0.43, 0.58]) sample('Meet ' + (t + dt).toFixed(2), dt)
        st.panel.step = 8
        directStory(st, cast, {})
        t = 0
        for (const dt of [0.28, 0.46, 0.34, 0.37]) sample('Gift ' + (t + dt).toFixed(2), dt)
        console.log('掌心', a.anchor('GripR').toArray(), '铜片', a.anchor('Token').toArray())
        clear()
        return pics.save()
      }
      async function fight() {
        const pics = gallery(6, 6, 245, 255)
        for (const [kind, id] of [
          ['hero', 'Slash'],
          ['ranger', 'Arrow'],
          ['mage', 'Lightning'],
          ['healer', 'Prayer'],
          ['dragon', 'Charge'],
          ['hero', 'Fall']
        ]) {
          const a = await add(kind, kind, { lead: true }, kind === 'dragon' ? 0.68 : 1)
          for (const p of [0, 0.24, 0.36, 0.56, 0.72, 0.98]) {
            a.pose(id, p)
            pics.shoot(id + ' ' + p, [2, 1.27, 3.51], [0, 1, 0], 36)
          }
          clear()
        }
        return pics.save()
      }
      async function staffs() {
        const pics = gallery(4, 2, 322, 364)
        for (const role of ['mage', 'healer']) {
          const a = await add(role, role, { lead: true })
          for (const phase of [0, 0.18, 0.23, 0.5]) {
            a.pose('Blocked', phase)
            const at = a.anchor('WeaponTip')
            const middle = at.clone().lerp(a.anchor('GripL'), 0.51)
            pics.shoot(
              role + ' ' + phase,
              middle
                .clone()
                .add(new T.Vector3(phase === 0.23 ? -1.06 : 0.79, 0.26, 1.69))
                .toArray(),
              middle.toArray(),
              37
            )
          }
          clear()
        }
        return pics.save()
      }
      async function faces() {
        const pics = gallery(5, 4, 301, 277)
        for (const role of ['hero', 'ranger', 'mage', 'healer']) {
          const a = await add(role, role, { lead: true })
          for (const [key, p] of [
            ['Idle', 0],
            ['Hurt', 0.18],
            ['Heavy', 0.37],
            ['Blocked', 0.21],
            ['Rise', 0.93]
          ]) {
            a.pose(key, p)
            const at = a.anchor('Jaw', 0, 0.133, 0)
            const head = a.getObjectByName('Head').getWorldQuaternion(new T.Quaternion())
            const eye = new T.Vector3(0.27, 0.017, 1.46).applyQuaternion(head).add(at)
            pics.shoot(key, eye.toArray(), at.toArray(), 30)
          }
          clear()
        }
        return pics.save()
      }
      async function recovery() {
        const pics = gallery(5, 6, 248, 268)
        const a = await add('hero', 'hero', { lead: true })
        for (const id of ['Hurt', 'Heavy', 'Blocked', 'Fall', 'Rise', 'Cover']) {
          for (const p of [0, 0.18, 0.37, 0.63, 1]) {
            a.pose(id, p)
            pics.shoot(id + ' ' + p, [1.5, 1.22, 3.37], [0, 0.94, 0], 34)
          }
        }
        const samples = new Set()
        for (const id of Object.keys(tasks)) {
          const poses = []
          for (const p of [0.24, 0.56]) {
            a.pose(id, p)
            poses.push(...a.anchor('GripR').toArray(), ...a.anchor('GripL').toArray())
          }
          check(poses.every(Number.isFinite), '动作非数 ' + id)
          const key = poses.map((n) => n.toFixed(3)).join('/')
          check(!samples.has(key), '动作重复 ' + id)
          samples.add(key)
        }
        console.log('独立装置操作与搭档姿态', samples.size)
        clear()
        return pics.save()
      }
      async function palm() {
        const pics = gallery(2, 3, 647, 354)
        const a = await add('hero', 'hero', { lead: true, keepsake: 'empty', emptyHand: true })
        const d = await add('dragon', 'baby', { keepsake: 'full' }, 0.668)
        const mom = await add('dragon', 'mother', {}, 1.28)
        a.position.set(-0.704, 0, 0.074)
        a.rotation.y = 1.26
        d.position.set(1.029, 0, -0.097)
        d.rotation.y = -1.135
        mom.position.set(-0.18, 0, -1.81)
        mom.rotation.y = 0.23
        mom.freed = true
        mom.gear()
        d.freed = true
        d.gear()
        const s = { panel: { point: 'summitPalm' }, puzzle: { summitPalm: 1 }, party: [{ id: 'hero' }] }
        directStory(s, cast, {})
        let t = 0
        for (const dt of [0.12, 0.41, 0.25, 0.37, 0.28, 0.67]) {
          t += dt
          d.tick(dt, t)
          a.tick(dt, t)
          mom.tick(dt, t)
          pics.shoot('Palm ' + t.toFixed(2), [0.067, 1.16, 3.873], [0.056, 0.842, 0.024], 31)
        }
        const hand = a.anchor('GripR', 0.058, 0.003, 0.094),
          token = d.anchor('Token')
        console.log('贴掌', hand.toArray(), token.toArray(), '间距', hand.distanceTo(token))
        check(hand.distanceTo(token) < 0.01, '铜片与掌心未贴合')
        const after = {
          ...s,
          flags: { summitPalm: true },
          panel: { point: 'summitAside' },
          puzzle: { summitPalm: 2 }
        }
        directStory(after, cast, s)
        d.tick(1.52, t)
        a.tick(1.52, t)
        check(!a.getObjectByName('Token') && !!d.getObjectByName('Token'), '松手后铜片归属不符')
        check(d.getObjectByName('Token').scale.x === 1, '松手后铜片未复位')
        const door = { ...s, panel: { point: 'summitDoor' }, puzzle: { summitDoor: 1 }, flags: {} }
        d.position.set(6.803, 0.756, 2.18)
        d.scale.setScalar(0.71)
        d.rotation.y = -1.29
        directStory(door, cast, after)
        d.tick(0.65, t)
        const low = d.anchor('Toe1L').y
        directStory({ ...door, flags: { ridgePaw: true } }, cast)
        d.tick(0.65, t)
        const high = d.anchor('Toe1L').y
        console.log('比爪高度', low, high, JSON.stringify(d.anchor('Toe1L', 0, 0, 0.08).toArray()))
        check(high - low > 0.12, '幼龙未在信旁抬爪')
        clear()
        return pics.save()
      }
      async function letter() {
        const pics = gallery(2, 2, 612, 343)
        const before = {
          map: 'summit',
          party: [{ id: 'hero' }],
          journey: { finale: 'watch', regions: ['harbor', 'grove', 'salt'] },
          flags: { ridgePaw: true, summitVillage: true, summitPalm: true },
          puzzle: {},
          panel: { point: 'summitDoor' }
        }
        const s = { ...before, puzzle: { summitDoor: 1 } }
        const last = world
        world = createWorld('summit', 'explore', undefined, before)
        const d = await add('dragon', 'baby', { keepsake: 'full' }, 0.71)
        d.position.set(6.803, 0.756, 2.18)
        d.rotation.y = -1.29
        d.freed = true
        d.bindings(0, 0)
        world.syncState(s, before)
        directStory(s, cast, before)
        let t = 0
        for (const dt of [0.11, 0.21, 0.33, 0.62]) {
          t += dt
          d.tick(dt, t)
          world.update(dt, t)
          const camera = world.cameraShot(s, { x: 5, z: 2 })
          pics.shoot('Paw ' + t.toFixed(2), camera.position.toArray(), camera.target.toArray(), camera.fov)
        }
        clear()
        world.dispose()
        world = last
        return pics.save()
      }
      async function tower() {
        const { rescueShot } = await import('/src/cast.ts')
        const pics = gallery(3, 4, 501, 268)
        const a = await add('hero', 'hero', { lead: true, keepsake: 'full', emptyHand: true })
        const d = await add('dragon', 'baby', {}, 0.668)
        a.position.set(-0.704, 0, 0.074)
        a.rotation.y = 1.26
        d.position.set(1.029, 0, -0.097)
        d.rotation.y = -1.135
        let time = 0
        function row(step, title, view, aim, fov = 31) {
          const panel = {
            step,
            point: step === 7 ? 'dragonIntro' : 'ending',
            kind: step === 7 ? 'dialog' : 'ending'
          }
          directStory({ panel, party: [{ id: 'hero' }] }, cast, {})
          const frames =
            step === 7 ? [0.49, 0.73, 0.83] : step === 3 ? [0.23, 0.45, 0.37] : [0.22, 0.41, 0.59]
          for (const dt of frames) {
            time += dt
            for (const p of cast.values()) p.tick(dt, time)
            if (step === 7 && dt === 0.73) {
              const gap = a.anchor('Token').distanceTo(d.anchor('EarL'))
              console.log('耳畔偏差', gap)
              check(gap < 0.025, '铜片没有放在幼龙耳畔')
            }
            if (step === 3 && dt !== 0.45) {
              const palm = a.anchor('GripR', 0.058, 0.003, 0.094)
              const miss = palm.distanceTo(b.anchor('BellRing', -0.38, -0.39, 0.48))
              console.log('两次敲钟触掌间距', miss)
              check(miss < 0.01, '敲钟时掌心未触钟身')
            }
            pics.shoot(title, view, aim, fov)
          }
        }
        const ear = rescueShot({ point: 'dragonIntro', step: 7 })
        row(7, 'Trust', ear.position.toArray(), ear.target.toArray(), ear.fov)
        check(a.anchor('Token').distanceTo(d.anchor('EarL')) > 0.25, '回望时没有撤手')
        d.freed = true
        d.bindings(0, 0)
        const b = await add('dragon', 'bell', {}, 0.74)
        b.position.set(-0.13, 0, -1.15)
        row(3, 'Chime', [1.62, 2.13, 3.83], [0, 0.68, 0])
        const m = await add('dragon', 'mother', {}, 1.17)
        m.freed = true
        m.bindings(0, 0)
        m.position.set(0.16, 0, -2.214)
        row(6, 'Wing', [0.177, 1.99, 6.711], [0, 1.79, -0.58], 35)
        row(10, 'Lift', [3.27, 2.24, 6.18], [0, 1, -0.63])
        check(b.anchor('BellRing').distanceTo(m.anchor('Toe1R', 0, 0, 0.08)) < 0.01, '母龙未抓住提环')
        clear()
        return pics.save()
      }
      async function playback() {
        const { BattlePlayback, groupMoves } = await import('/src/battle-playback.ts')
        const { impactLevel } = await import('/src/motion/events.ts')
        const roles = ['hero', 'ranger', 'mage', 'healer']
        const pics = gallery(3, 5, 470, 303)
        const calls = []
        world.scene.userData.contact = (skill) => calls.push(skill)
        const stage = async (s) => {
          clear()
          for (const [i, role] of roles.entries()) {
            const a = await add(role, role, { lead: i === 0, quality: 'field' })
            a.position.set(i < 2 ? -2.18 : -3.95, 0, (i % 2 ? -1.43 : 0.68) + (i < 2 ? 0 : 0.62))
            a.rotation.y = PI / 2 + Math.atan2(a.position.z, -a.position.x + 2)
            a.down = s.party[i].hp === 0
          }
          for (const [i, e] of s.battle.enemies.entries()) {
            const a = await add(e.kind, e.id, { quality: 'field' }, e.kind === 'dragon' ? 1.15 : 1.18)
            a.position.set(
              s.battle.enemies.length === 1 ? 2.54 : i % 2 ? 3.54 : 2.35,
              0,
              (i - (s.battle.enemies.length - 1) / 2) * 2.26
            )
            a.rotation.y = e.kind === 'dragon' ? -0.81 : -PI / 2 - Math.atan2(a.position.z, a.position.x + 2)
            if (e.kind === 'dragon') a.bindings(s.battle.rope, s.battle.lock)
          }
          for (const a of cast.values()) a.tick(0.01, 0.5)
        }
        const clean = () => {
          check(!world.scene.getObjectByName('BattleEffects'), '粒子残留')
          check(!document.querySelector('.combat-value'), '浮字残留')
          check(!document.getElementById('motion').textContent, '字幕残留')
        }
        const start = async (s, events, speed = 1) => {
          window.cues = []
          calls.length = 0
          const playback = new BattlePlayback(world.scene, cast, s, events, speed)
          await Promise.resolve()
          await Promise.resolve()
          return playback
        }
        const verify = async (s, events, speed = 1) => {
          const player = await start(s, events, speed)
          for (let i = 0; i < 430; i++) player.update(0.033)
          await player.done
          const groups = groupMoves(events)
          check(calls.join('/') === groups.map((g) => g[0].skill).join('/'), '触发场景次数不符 ' + calls)
          const expected = groups.flatMap((g) => [
            'windup:' + g[0].skill,
            'release:' + g[0].skill,
            ...g.map((e) => 'impact:' + e.skill)
          ])
          check(window.cues.join('/') === expected.join('/'), '声点不符 ' + window.cues)
          clean()
        }
        const snap = async (s, events, skill) => {
          const id = s.battle.id
          const event = events.find((e) => e.skill === skill)
          check(event, id + ' 缺目标动作 ' + skill)
          await stage(s)
          const player = await start(s, [event])
          const who = cast.get(event.actor),
            where = who.position.clone()
          player.update(0.001)
          const move = player.current
          check(move, skill + ' 未开始')
          for (const phase of [0.28, 0.49, 0.56]) {
            player.update(move.duration * (phase - move.time) + 1e-8)
            const from = new T.Vector3(0.13, 2.63, 8.66),
              aim = new T.Vector3(0, 1, 0)
            player.camera(from, aim, 1.57)
            pics.shoot(skill + ' ' + phase, from.toArray(), aim.toArray(), 42)
            player.project(camera)
            check(calls.length === (phase < 0.56 ? 0 : 1), '接触帧不符 ' + skill)
            check(window.cues.length === (phase < 0.36 ? 1 : phase < 0.56 ? 2 : 3), '声点帧不符 ' + skill)
            check(
              !document.querySelector('.combat-value') ===
                !!(phase < 0.56 || event.object || event.kind === 'miss'),
              '数值帧不符 ' + skill
            )
          }
          if (skill === 'untie')
            check(who.anchor('GripR', 0, 0.017, 0.061).distanceTo(move.aim) < 0.01, '手掌没有接触绳结')
          if (skill === 'lever')
            check(who.anchor('GripR', 0, 0.017, 0.061).distanceTo(move.aim) < 0.01, '手掌没有接触压杆')
          if (skill === 'slash') {
            console.log('剑尖误差', who.anchor('WeaponTip').distanceTo(move.aim))
            check(who.anchor('WeaponTip').distanceTo(move.aim) < 0.01, '剑尖没有接触敌人')
            check(where.distanceTo(who.position) > 1, '攻击位移不足')
          }
          player.finish(true)
          player.finish(true)
          player.update(30)
          await player.done
          check(
            where.equals(who.position) && window.cues.at(-1) === 'clear' && window.cues.length === 4,
            '取消未复位 ' + skill
          )
          clean()
        }
        for (const args of snaps) await snap(...args)
        for (const [s, events] of rounds) {
          await stage(s)
          await verify(s, events, 2.5)
        }
        console.log('逐场第一轮，真实服务端战斗事件', rounds.length)
        check(sweep.some((e) => e.fell) && sweep.some((e) => e.group), '群攻及倒地未触发')
        await stage(wolf)
        await verify(wolf, sweep)
        check(cast.get('hero').down, '倒地状态丢失')
        check(
          revive.some((e) => impactLevel(e, down) === 'rise'),
          '复活事件缺失'
        )
        await verify(down, revive)
        check(!cast.get('hero').down, '未恢复')
        await stage(death)
        const early = await start(death, events)
        early.update(0.08)
        early.finish(true)
        check(cast.get('gate0').visible, '取消时提前隐藏敌人')
        clean()
        await verify(death, events, 2)
        check(!cast.get('gate0').visible, '死亡未隐藏')
        console.log('取消、群攻、防御、倒地与唤醒、击破、倍速通过')
        clear()
        return pics.save()
      }
      window.movies = { travel, story, fight, recovery, palm, playback, tower, letter, faces, staffs }
    },
    await fixture()
  )
  const tests = process.argv.slice(2)
  for (const name of tests.length
    ? tests
    : ['story', 'palm', 'tower', 'travel', 'fight', 'recovery', 'playback', 'letter', 'faces', 'staffs']) {
    const data = await page.evaluate(async (name) => window.movies[name](), name)
    assert.ok(data.length > 4000)
    await writeFile('local-docs/' + name + '.jpg', Buffer.from(data, 'base64'))
    console.log('拍摄', name)
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
