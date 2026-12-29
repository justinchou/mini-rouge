import * as T from 'three'
import type { GameState, Pos } from '../../../../shared/game'
import { type Clay, TAU, softTexture } from '../../clay'
import { type Garden, shot, type Shot } from '../../land'
import { brass, bronze, rimGold, iron, ink, oak, paper } from '../../workshop'
import { flat, foot, lamp, post, sides } from '../regions/craft'

// 尺寸用米。镜头对准物证，画框避让控制栏的偏移由舞台统一做。
export function close(x: number, y: number, z: number, depth = 3, rise = 1, offset = 0.54) {
  return shot([x + offset, y + rise, z + depth], [x, y, z], 35)
}

export function views(
  prefix: string,
  points: (Pos & { id: string; name: string })[],
  shots: Record<string, Shot>
) {
  for (const p of points) shots[p.id.slice(prefix.length)] ??= close(p.x, 0.94, p.z, 3.53, 1.27)
  return (s: GameState) => {
    const panel = s.panel
    if (!panel) return
    // 旁白与地标同名，直接从存档进入旁白时也能恢复上一个物件镜头。
    const id = panel.point === prefix + 'Aside' ? points.find((p) => p.name === panel.title)?.id : panel.point
    if (id) return shots[id.slice(prefix.length)]
  }
}

// 只响应本机成功的选择。重放和读档使用物件最终姿势，避免再次触发。
export function gesture(
  g: Garden,
  id: string,
  keys: string[],
  seconds: number,
  pose: (t: number, key: string) => void
) {
  let t = seconds,
    key = ''
  g.sync.push((_, old, a) => {
    if (!old || old.panel?.point === id) {
      if (t < seconds) pose(seconds, key)
      t = seconds
    }
    if (old?.panel?.point === id && a?.type === 'choose' && keys.includes(a.id)) {
      key = a.id
      t = 0
      pose(0, key)
    }
  })
  g.ticks.push((_, dt) => {
    if (t >= seconds) return
    t = Math.min(seconds, t + dt)
    pose(t, key)
  })
}

export function gatepost(g: Garden, x: number, z: number, c: number) {
  const b = g.land
  foot(g, x, z, 0.37)
  post(b, x, z, 1.67)
  b.box(ink, [x, 1.16, z], [1.07, 0.61, 0.23])
  b.box(c, [x, 1.16, z + 0.13], [0.96, 0.52, 0.07])
  b.ring(brass, [x, 1.16, z + 0.2], 0.185, 0.033, undefined, 12)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    b.box(
      rimGold,
      [x + 0.135 * Math.cos(a), 1.16 + 0.135 * Math.sin(a), z + 0.198],
      [0.066, 0.03, 0.036],
      [0, 0, a]
    )
  }
  b.box(paper, [x, 1.16, z + 0.198], [0.098, 0.098, 0.044], [0, 0, 0.785])
  lamp(b, [x, 1.93, z], 0.98)
  g.glow([x, 1.93, z + 0.18], 1.42, 0.51)
}

// 直立的纸、信箱及测量架共用铆钉搪瓷板。
export function plate(b: Clay, x: number, y: number, z: number, w: number, h: number, c: number) {
  b.box(ink, [x, y, z], [w + 0.061, h + 0.061, 0.106])
  b.box(c, [x, y, z + 0.059], [w, h, 0.041], undefined, 0.12)
  for (const i of sides)
    for (const j of sides)
      b.bud(brass, [x + i * (w / 2 - 0.055), y + j * (h / 2 - 0.055), z + 0.084], [0.024, 0.024, 0.017])
}

export function dial(b: Clay, x: number, y: number, z: number, r: number, n: number) {
  b.cylinder(iron, [x, y, z], r, r * 1.13, 0.12, 16, flat)
  b.ring(bronze, [x, y, z + 0.066], r, 0.024, undefined, 16)
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 3.9
    b.box(
      i === 0 ? paper : brass,
      [x + Math.sin(a) * r * 0.74, y + Math.cos(a) * r * 0.74, z + 0.07],
      [0.025, r * 0.32, 0.02],
      [0, 0, -a]
    )
  }
  b.cylinder(rimGold, [x, y, z + 0.09], r * 0.18, r * 0.2, 0.07, 8, flat)
}

export function weather(g: Garden, kind: 'snow' | 'rain' | 'sea') {
  const snow = kind === 'snow',
    sea = kind === 'sea'
  const n = snow ? 1350 : sea ? 440 : 960,
    geo = new T.BufferGeometry()
  const source = Array.from({ length: n }, () => [
    g.rand() * 32,
    g.rand() * 9,
    g.rand() * 36,
    g.rand() * 0.46 + 0.71
  ])
  const p = new T.BufferAttribute(new Float32Array(n * 3), 3)
  geo.setAttribute('position', p)
  const system = new T.Points(
    geo,
    new T.PointsMaterial({
      color: sea ? 0x73ffe6 : 0xd9f8ff,
      size: sea ? 0.092 : snow ? 0.082 : 0.058,
      map: softTexture(),
      transparent: true,
      opacity: sea ? 0.63 : snow ? 0.95 : 0.57,
      depthWrite: false,
      blending: T.AdditiveBlending
    })
  )
  system.frustumCulled = false
  g.scene.add(system)
  g.scene.getObjectByName('Motes')!.visible = false
  g.ticks.push((time) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, k] = source[i],
        t = time * k
      p.setXYZ(
        i,
        ((x + t * (sea ? 0.22 : snow ? 2.23 : 1.04)) % 32) - 16,
        sea ? (y + t * 0.77) % 9 : 9 - ((y + t * (snow ? 1.71 : 8.15)) % 9),
        z - 18 + Math.sin(t * 1.53 + i) * 0.42
      )
    }
    p.needsUpdate = true
  })
}

export function boot(b: Clay, x: number, z: number, y: number, s: number, color: number) {
  b.at([x, y, z], 0, s, () => {
    b.cylinder(oak, [0, 0.241, 0], 0.11, 0.083, 0.268, 9)
    b.cylinder(ink, [0, 0.376, 0], 0.131, 0.127, 0.062, 10)
    b.cylinder(brass, [0, 0.173, 0], 0.104, 0.103, 0.037, 10)
    b.ball(color, [0, 0.089, 0.063], [0.122, 0.097, 0.202])
    b.bud(ink, [0, 0.023, 0.065], [0.141, 0.049, 0.241])
    b.cylinder(iron, [0, 0.407, 0], 0.095, 0.095, 0.018, 10)
  })
}
