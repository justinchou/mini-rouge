import * as T from 'three'
import type { GameState } from '../../../../shared/game'
import { Clay, type V, TAU } from '../../clay'
import type { Garden } from '../../land'
import { part, gear, cable, brass, bronze, rimGold, iron, oak, ink, paper } from '../../workshop'
import { drive, reveal, lamp, sail, sides, flat, scarlet, teal } from './craft'

// 远潮与近岸细浪错速，水下颜色随深浅变化。船、木桩与水尺共用同一条吃水线。
export function sea(g: Garden) {
  const geometry = new T.PlaneGeometry(86, 84, 170, 165)
  geometry.rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: `
      uniform float t;
      varying vec3 p;
      varying float light;
      void main(){
        p=position;
        vec2 h=p.xz;
        float a=h.y*2.2+t*1.6+cos(h.x*1.7+t*.7);
        float b=h.x*1.7+h.y*4.8+t*2.+sin(a)*1.8;
        light=sin(a)+.65*cos(b)+.34*sin(b*1.75+t);
        p.y=-.59+.069*light;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 p;
      varying float light;
      void main(){
        float foam=smoothstep(1.15,1.49,light+.24*sin(7.*p.x-31.*p.z));
        float shore=1.-smoothstep(6.,16.,abs(p.x)+abs(p.z)*.48+3.*sin(.37*p.x+.45*p.z));
        vec3 col=mix(vec3(.013,.073,.109),vec3(.022,.265,.265),.18+.15*light+.67*shore);
        col+=foam*vec3(.23,.32,.28);
        col+=vec3(.076,.15,.13)*smoothstep(.23,.56,light)*smoothstep(6.,13.,abs(p.x));
        float mist=smoothstep(14.,43.,length(cameraPosition-p));
        gl_FragColor=vec4(mix(col,vec3(.18,.39,.44),mist),1.);
        #include <colorspace_fragment>
      }`
  })
  const surf = new T.Mesh(geometry, mat)
  surf.name = '潮面'
  g.scene.add(surf)
  g.ticks.push((t) => {
    mat.uniforms.t.value = t
  })
  for (let i = 0; i < 60; i++) {
    const x = (g.rand() - 0.5) * 64
    const z = -35 - g.rand() * 5
    g.land.rock(
      i % 3 ? 0x3a656a : 0x46576c,
      [x, -1, z],
      [1 + g.rand() * 3, 1.9 + g.rand() * 5, 1.77],
      [0, g.rand() * 3, 0.42]
    )
  }
}

export function beam(g: Garden, at: V, len: number, spread: number) {
  const geo = new T.CylinderGeometry(0.16, spread, len, 22, 1, true)
  geo.translate(0, -len / 2, 0)
  geo.rotateX(1.571)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying float v; void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float v; void main(){gl_FragColor=vec4(1.,.87,.44,.11*v*v+.04*v);}`
    })
  )
  mesh.name = '镜光'
  mesh.position.set(...at)
  g.scene.add(mesh)
  return mesh
}

export function lens(b: Clay, size: number) {
  b.at([0, 0, 0], 0, size, () => {
    b.cylinder(iron, [0, 0, 0], 0.61, 0.56, 0.32, 24, flat)
    b.ball(0x4cbdbe, [0, 0, 0.18], [0.507, 0.508, 0.142])
    for (let j = 1; j < 6; j++)
      b.ring(j === 5 ? brass : 0x8be1ce, [0, 0, 0.33 - 0.0047 * j * j], 0.107 * j, 0.011 * j, undefined, 24)
    b.ring(rimGold, [0, 0, 0.21], 0.57, 0.044)
    b.ball(0xf0fbde, [-0.17, 0.24, 0.302], [0.137, 0.049, 0.021], [0, 0, 0.47])
    for (let j = 0; j < 12; j++) {
      const a = (TAU * j) / 12
      b.cylinder(brass, [Math.cos(a) * 0.49, Math.sin(a) * 0.49, -0.18], 0.03, 0.052, 0.111, 6, flat)
    }
    for (const d of sides) {
      b.box(bronze, [d * 0.68, -0.35, 0], [0.071, 0.84, 0.161])
      b.bar(brass, [d * 0.52, 0, 0], [d * 0.78, 0, 0], 0.123)
    }
    b.bar(brass, [-0.67, -0.75, 0], [0.67, -0.75, 0], 0.077)
  })
}

// 每道肋骨保持船尾平、船头上翘。两盏灯跟肋骨一起转，只有直帆按地理方位重新选灯。
export function hull(b: Clay) {
  const rib = (i: number, y: number, d: number): V => {
    const t = i / 14
    const stem = Math.pow(t, 4)
    return [
      (t - 0.5) * 4.89 + 0.32 * y * stem,
      y + 0.55 * stem + 0.18 * (1 - t) ** 4,
      d * (0.47 + 0.39 * y) * (0.58 + 0.75 * Math.sin(Math.PI * t) - 0.57 * t)
    ]
  }
  for (const side of sides) {
    const rows = [-0.33, 0.17, 0.36, 0.48, 0.72, 0.81]
    for (let i = 0; i < 14; i++) {
      for (let j = 0; j < 5; j++) {
        const c = [ink, scarlet, rimGold, teal, oak][j],
          a = rows[j],
          h = rows[j + 1]
        const p = rib(i, a, side),
          q = rib(i + 1, a, side),
          r = rib(i, h, side),
          s = rib(i + 1, h, side)
        b.tri(c, p, q, r, [0.65, 0.74, 1])
        b.tri(c, q, s, r, [0.74, 1.05, 1])
      }
      b.bar(brass, rib(i, 0.82, side), rib(i + 1, 0.82, side), 0.048)
      if (i % 2 === 0) b.bud(brass, rib(i, 0.593, side), [0.072, 0.07, 0.065])
    }
    for (const i of [0, 14]) {
      const p = rib(i, 0, side),
        q = rib(i, 0.8, side)
      b.tri(oak, p, q, rib(i, 0, 0))
      b.tri(0xbb7746, q, rib(i, 0, 0), rib(i, 0.8, 0))
    }
  }
  for (let i = 0; i < 14; i++) {
    b.tri(oak, rib(i, 0.79, -1), rib(i, 0.79, 1), rib(i + 1, 0.79, -1))
    b.tri(oak, rib(i + 1, 0.79, 1), rib(i, 0.79, 1), rib(i + 1, 0.79, -1))
  }
  for (const s of sides) b.beam(bronze, [-2.53, 0.31, 0.25 * s], [-2.51, 1.15, 0.25 * s], 0.065)
  for (let j = 0; j < 4; j++)
    b.bar(paper, [-2.55, 0.35 + j * 0.204, -0.23], [-2.55, 0.35 + j * 0.204, 0.23], 0.028)
  b.box(iron, [-2.67, 0.09, 0], [0.36, 0.77, 0.086], [0, 0, -0.23])
  b.bar(brass, [2.36, 1, 0], [2.96, 1.56, 0], 0.16, 0.076)
  b.rock(rimGold, [2.95, 1.56, 0], [0.19, 0.14, 0.121])
  for (let i = 0; i < 7; i++)
    b.ring(iron, [2.95, 1.41 - i * 0.168, 0], 0.093, 0.023, [0, (i % 2) * 1.27, 0], 8)
}

function first(s: GameState) {
  return (
    !s.flags.harborTurn ||
    (s.panel?.point === 'harborFlag' && s.panel.choices?.some((c) => c.id === 'second'))
  )
}

export function ship(g: Garden, fake: boolean, battle = false) {
  const x = battle ? 0 : fake ? -4.61 : 4.61,
    z = battle ? -5.43 : -29.61
  const root = part(g, fake ? '斜帆' : '直帆', [x, -0.59, z], (b) => {
    hull(b)
    fittings(b)
    b.bar(oak, [0, 0.58, 0], [0, 4.48, 0], 0.105, 0.047)
    for (const d of sides) {
      cable(b, [0, 4.13, 0], [d * 2.21, 1.12, 0], 0.026, 0.15)
      b.bar(iron, [d * 2, 0.85, 0], [d * 2, 1.76, 0], 0.048)
      lamp(b, [d * 2, 1.85, 0], 1.15, 0x384052)
    }
    sail(b, [0, 3.96, 0], [0.9, 4.13, 0], [0, 4.4, 0], [1.14, 4.36, 0], scarlet, 0.1)
    b.beam(ink, [-1.34, 4, 0.095], [1.36, fake ? 2.77 : 4, 0.095], 0.095)
  })
  const canvas = part(g, '小满帆面', [0, 1.42, 0], (b) => {
    sail(
      b,
      [-1.6, 0, 0.11],
      [1.62, 0, 0.11],
      [-1.28, 2.57, 0.11],
      [1.32, fake ? 1.37 : 2.57, 0.11],
      0xf3cb88,
      0.29
    )
    b.ring(scarlet, [0, 1.14, 0.712], 0.41, 0.083)
    b.ring(scarlet, [0, 1.14, 0.46], 0.41, 0.057)
    b.box(scarlet, [0, 1.12, 0.46], [0.38, 0.38, 0.052], [0, 0, 0.785])
    b.box(scarlet, [0, 1.12, 0.712], [0.38, 0.38, 0.054], [0, 0, 0.785])
    b.beam(ink, [-1.58, 0, 0.126], [1.63, 0, 0.126], 0.078)
  })
  root.add(canvas)
  if (!fake)
    drive(
      g,
      (s) => battle || !!s.flags.harborTail,
      (t) => {
        canvas.scale.y = 1 - 0.91 * t
      }
    )
  else {
    const cog = reveal(
      g,
      '识破浮标',
      [0, 0, 0],
      (b) => gear(b, 0, 0.44, 0.65, 0.77),
      (s) => s.flags.harborFake
    )
    root.add(cog)
  }
  let dock = 0
  if (!battle) {
    drive(
      g,
      (s) => !first(s),
      (v) => {
        root.rotation.y = (fake ? v : 1 - v) * Math.PI
      },
      1.35
    )
    if (!fake)
      drive(
        g,
        (s) => !!s.flags.harborTow,
        (v) => {
          dock = v
        },
        1.25
      )
  }
  for (const d of sides) {
    const glow = g.glow([2 * d, 1.88, 0.22], 2.58, 0.91, 0xffbe49)
    const source = part(
      g,
      '小满答灯',
      [2 * d, 1.85, 0],
      (b) => b.cylinder(0xffed94, [0, 0, 0], 0.228, 0.233, 0.447, 9),
      true
    )
    root.add(source, glow)
    g.sync.push((s) => {
      const side = s.puzzle.harborWindow === 1 ? -1 : 1
      const answered = first(s) || s.flags.harborAgain
      const lit = d === (fake || !first(s) ? side : -side)
      glow.visible = source.visible = battle
        ? !!s.battle?.field?.seen
        : !!(s.puzzle.harborWindow && answered && lit && !s.flags.harborTow)
    })
  }
  g.ticks.push((t) => {
    root.position.set(x + (14.56 - x) * dock, -0.55 + Math.sin(t * 1.6 + x) * 0.083, z + 20.77 * dock)
    root.rotation.z = Math.sin(t * 1.01 + x) * 0.036
    root.rotation.x = Math.cos(t * 0.8 + x) * 0.06
    if (!battle && !fake && dock) root.rotation.y = -dock * Math.PI * 0.5
  })
  return root
}

// 河船的舱盖、抽水筒、缆桩和桨座会跟随船身一起侧倾。
export function fittings(b: Clay) {
  b.at([0, 0.816, 0], 0, 1, () => {
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.427
      const w = 1.496 - 0.067 * j * j + (j < 0 ? 0.289 : 0)
      b.box(j % 2 ? 0x9d6945 : 0xbe8349, [x, 0.023 + 0.124 * (x / 2) ** 4, 0], [0.416, 0.073, w])
    }
    b.box(iron, [-0.776, 0.126, 0], [1.22, 0.173, 0.772])
    for (let j = 0; j < 5; j++)
      b.box(j % 2 ? 0x955338 : oak, [-1.231 + 0.224 * j, 0.221, 0], [0.215, 0.092, 0.706])
    for (const d of sides) {
      b.box(brass, [-0.783, 0.282, d * 0.237], [1.071, 0.039, 0.085])
      b.box(oak, [0.156, 0.18, d * 0.713], [0.136, 0.248, 0.153])
      b.ring(bronze, [0.156, 0.323, d * 0.713], 0.072, 0.024, [0, 1.57, 0], 10)
      b.bar(0xeabb72, [1.18, 0.286, d * 0.657], [-0.726, 0.415, d * 0.766], 0.038)
      b.box(0xcc5834, [-0.876, 0.417, d * 0.766], [0.616, 0.069, 0.139], [0, d * 0.037, -0.06])
    }
    for (let j = 0; j < 3; j++)
      b.ring(0xdeaa68, [0.674, 0.122 + j * 0.053, 0], 0.269 + j * 0.021, 0.037, flat, 14)
    b.cylinder(teal, [1.46, 0.284, 0], 0.277, 0.321, 0.382, 10)
    b.ring(brass, [1.46, 0.463, 0], 0.274, 0.026, flat)
    b.ring(ink, [1.46, 0.423, 0], 0.234, 0.022)
  })
}

function barrel(b: Clay, x: number, z: number, size: number) {
  b.at([x, 0, z], 0, size, () => {
    b.cylinder(0x5a3727, [0, 0.414, 0], 0.378, 0.378, 0.839, 12)
    b.cylinder(0xe5ae67, [0, 0.803, 0], 0.39, 0.381, 0.055, 12)
    for (let i = 0; i < 12; i++) {
      const t = (TAU * i) / 12
      b.box(
        i % 2 ? 0x9e5a32 : 0xab703d,
        [0.383 * Math.sin(t), 0.426, 0.383 * Math.cos(t)],
        [0.197, 0.854, 0.074],
        [0, t, 0]
      )
    }
    for (const h of [0.125, 0.686]) b.cylinder(iron, [0, h, 0], 0.44, 0.438, 0.086, 12)
    b.cylinder(ink, [0.133, 0.841, 0.037], 0.074, 0.074, 0.039)
  })
}

export function quay(g: Garden, fight = false) {
  const b = g.land
  const z = fight ? 3.756 : 16.321
  // 两侧缆绳间给下船的人留一条通路。
  for (const d of sides) {
    const n = fight ? 2 : 5
    for (let j = 0; j < n; j++) {
      const u = (1.321 + j * 2.636) * d
      b.bar(ink, [u, -1.118, z], [u, 0.826, z], 0.163, 0.135)
      for (let k = 0; k < 3; k++) b.ring(brass, [u, 0.521 + k * 0.074, z], 0.167, 0.039, flat, 10)
      if (j < n - 1) cable(b, [u, 0.572, z], [u + 2.636 * d, 0.572, z], 0.041, 0.293, 8)
      if (j % 2 === 0) {
        lamp(b, [u, 1.098, z], 0.97)
        g.glow([u, 1.043, z], 1.571, 0.416)
      }
    }
    if (!fight) cable(b, [d * 1.312, 0.729, z], [d * 2, 0.396, z + 2.111], 0.041, 0.31)
    for (let j = 0; j < (fight ? 3 : 9); j++) {
      const u = (fight ? 6.31 : 12.606) * d,
        v = z - j * (fight ? 3.063 : 3.816)
      b.bar(oak, [u, -1, v], [u, 0.686, v], 0.137)
      if (j > 0) cable(b, [u, 0.591, v], [u, 0.591, v + (fight ? 3.063 : 3.816)], 0.053, 0.339, 9)
      if (j % 3 === 1) b.ring(scarlet, [u - 0.027 * d, 0.474, v], 0.412, 0.082, [0, 0.591 * d, 0])
    }
  }
  const stocks = fight
    ? [
        [5.78, 2.91],
        [-5.83, 2.707]
      ]
    : [
        [-6.576, 14.882],
        [6.58, 14.755],
        [9.938, 7.246],
        [-9.707, 6.371],
        [9.478, -12.04],
        [-9.532, -11.243]
      ]
  for (const [x, v] of stocks) {
    barrel(b, x, v, 0.981)
    barrel(b, x + 0.727, v - 0.557, 0.846)
    for (let j = 0; j < 3; j++)
      b.ring(0xdaa15b, [x + 0.688, 0.061 + j * 0.053, v + 0.186], 0.256 + j * 0.037, 0.052, flat, 13)
    g.shade.put(x + 0.2, v, 1.385, 1.07)
    g.block(x + 0.26, v - 0.168, 0.918, 0.773)
  }
  if (fight) return
  for (const [x, v] of [
    [-5, 7.87],
    [0, 7.87],
    [5, 7.87],
    [-4, 13.427],
    [4, 14.6]
  ]) {
    g.light.put(x, v, 2, 1.667, 0xff8942, 0.248)
    for (let j = 0; j < 5; j++) {
      const u = x - 1.147 + j * 0.574
      b.box(j % 2 ? 0xa95e34 : oak, [u, 0.016, v], [0.563, 0.031, 0.859])
      for (const s of sides) b.bud(iron, [u, 0.045, v + s * 0.347], [0.042, 0.018, 0.043])
    }
  }
  // 水线有湿痕，台边留贝壳、海星和晒开的网。
  for (let j = 0; j < 148; j++) {
    const x = g.rand() * 24 - 12,
      v = 1.916 + g.rand() * 14
    const gray = j % 5 === 1
    if (gray) {
      for (let k = 0; k < 3; k++) b.box(0xc5552b, [x, 0.027, v], [0.238, 0.031, 0.049], [0, k * 1.047, 0])
    } else {
      g.shade.put(x, v, 0.65 + g.rand(), 0.26 + g.rand() * 0.22, 0x0c444e, 0.21)
      b.bud(g.pick([0xc8a56a, 0x968160, 0xb8937a]), [x, 0.023, v], [0.063, 0.032, 0.047])
    }
  }
  for (const d of sides) {
    const x = d * 8.452,
      v = 13.825
    b.at([x, 0.027, v], -0.3 * d, 1, () => {
      for (let j = 0; j < 12; j++) {
        const t = 0.17 * j - 0.916
        b.bar(0x426f72, [t, 0.017, -0.911], [t, 0.017, 0.916], 0.016, 0.016, 4)
        b.bar(0x587b6e, [-0.916, 0.016, t], [0.961, 0.016, t], 0.016, 0.016, 4)
        if (j % 2) b.bud(j % 3 ? 0xf29445 : paper, [t, 0.095, 0.919], [0.087, 0.084, 0.077])
      }
    })
    for (let j = 0; j < 7; j++) {
      const u = x + 0.743 + d * g.rand() * 0.176,
        z = 8.486 + g.rand()
      b.bar(0x407359, [x, 0.041, 8.175], [u, 0.069, z], 0.015, 0.066)
      b.bud(0x638946, [u, 0.066, z], [0.127, 0.03, 0.218], [0, g.rand() * 2, 0])
    }
  }
}

export function lighthouse(g: Garden) {
  const b = g.land,
    z = -18.972
  b.at([0, 0, z], 0, 1, () => {
    b.cylinder(0x3d4f61, [0, -0.548, 0], 4.237, 4.969, 1.293, 20)
    for (let row = 0; row < 13; row++) {
      const r = 3.611 - row * 0.122
      for (let j = 0; j < 18; j++) {
        const a = (TAU * (j + 0.5 * (row % 2))) / 18
        if (row < 5 && Math.cos(a) > 0.81 && Math.abs(Math.sin(a)) * r < 1.337) continue
        const stripe = row === 4 || row === 5 || row === 10 || row === 11
        const c = stripe
          ? g.pick([0xbd483a, 0x963a31, 0x995040])
          : row < 3
            ? g.pick([0x555661, 0x635d5a, 0x695f63])
            : g.pick([0xd4cebb, 0xd2ac93, 0xbc9989])
        b.at([0, 0.239 + row * 0.501, 0], a, 1, () =>
          b.box(c, [0, 0, r], [r * 0.354, 0.49, 0.426], [-0.218, 0, 0], 0.157)
        )
      }
    }
    b.box(ink, [0, 1.11, 2.958], [2.672, 2.35, 0.211])
    for (let i = -5; i <= 5; i++) b.box(oak, [0.198 * i, 1.111, 3.104], [0.187, 2.226, 0.16])
    for (const d of sides) {
      b.box(iron, [0, 1.11 + 0.711 * d, 3.213], [2.239, 0.131, 0.121])
      b.ring(rimGold, [d * 0.244, 1.166, 3.304], 0.142, 0.037)
    }
    for (const row of [3.49, 5.622]) {
      const r = row > 5 ? 2.531 : 3.016
      for (let j = 0; j < 7; j++)
        b.at([0, row, 0], (j * TAU) / 7, 1, () => {
          b.box(ink, [0, 0, r], [0.478, 0.812, 0.341])
          b.box(0xffba54, [0, 0, r + 0.18], [0.34, 0.662, 0.033])
          b.box(bronze, [0, 0.067, r + 0.205], [0.357, 0.083, 0.022])
        })
    }
    for (let j = 0; j < 16; j++) {
      const a = (TAU * j) / 16
      b.beam(
        iron,
        [Math.sin(a) * 2.3, 5.536, Math.cos(a) * 2.3],
        [Math.sin(a) * 3.014, 6.289, Math.cos(a) * 3.014],
        0.165
      )
    }
  })
}
