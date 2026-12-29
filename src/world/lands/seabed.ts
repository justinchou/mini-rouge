import * as T from 'three'
import { points, levels } from '../../../shared/lands/seabed'
import { type Clay, type V, TAU } from '../clay'
import { type Garden, type Landscape } from '../land'
import { brass, bronze, rimGold, ink, oak, paper, iron, bench, part, cable, gear } from '../workshop'
import { drive, flat, sides, scarlet, teal, post, lamp, foot, light, planks, reveal } from './regions/craft'
import { pave, jade, night } from './royal/court'
import { close, views, gesture, gatepost, weather, plate, dial, boot } from './replay/fixtures'

const patina = 0x267677,
  coral = 0xfb7755,
  deep = 0x123755,
  water = 0x27c3d3

function spiral(b: Clay, x: number, y: number, z: number, r: number, c: number) {
  let prev: V = [x, y, z]
  for (let i = 1; i <= 36; i++) {
    const a = i * 0.318,
      d = (r * i) / 36
    const q: V = [x + Math.cos(a) * d, y + Math.sin(a) * d, z]
    b.beam(c, prev, q, r * 0.101)
    prev = q
  }
}

function gallery(g: Garden) {
  const b = g.land
  light(g, 0x80d8e7, 0xffdaaa, 0x4ad6ff, 0x184671, 0.039, 0.96)
  g.scene.getObjectByName('Horizon')!.visible = false
  g.scene.getObjectByName('Mountains')!.visible = false
  g.scene.background = new T.Color(0x184671)
  weather(g, 'sea')
  planks(b, 0, -10.5, 24, 9, 0, 0x726557)
  pave(g, 0, 4.5, 24, 21, 0x476887)
  for (const d of sides) {
    const glass = part(g, '玻璃廊', [d * 11.93, 0, 0], (c) => {
      c.box(0x60ccd2, [0, 1.841, 0], [0.053, 3.681, 29.41])
      for (let j = 0; j < 9; j++) {
        c.beam(jade, [0, 2.033, j * 3.26 - 14.03], [0, 2.68, j * 3.26 - 13.58], 0.047)
        c.beam(jade, [0, 2.12, j * 3.26 - 13.69], [0, 2.49, j * 3.26 - 13.44], 0.023)
      }
    })
    glass.material.transparent = true
    glass.material.opacity = 0.153
    glass.material.depthWrite = false
    for (let i = 0; i < 10; i++) {
      const x = d * 11.94,
        z = -14.8 + i * 3.26
      b.cylinder(patina, [x, 1.77, z], 0.158, 0.221, 3.94, 9)
      for (const y of [0.27, 1.14, 3.45]) b.cylinder(brass, [x, y, z], 0.238, 0.24, 0.084, 9)
      b.box(iron, [x, 1.06, z + 1.66], [0.118, 0.135, 3.327])
      lamp(b, [x, 3.82, z], 1.19, jade)
      g.glow([x, 3.87, z], 1.88, 0.58, 0x49f9ed)
      const r = 1.74 + 2 * g.rand()
      b.rock(0x193c63, [d * 15, -0.527, z], [r, r, r])
      for (let j = -2; j < 3; j++) {
        const end: V = [x + d * 1.77 + j * 0.26, r + 0.47 + g.rand(), z + 0.19 * j]
        b.bar(i % 2 ? coral : jade, [x + d * 1.76, r - 0.76, z], end, 0.073, 0.023)
        b.bud(paper, end, [0.093, 0.121, 0.097])
      }
    }
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 1.57,
        z = d * 16
      b.rock(deep, [x, 0.428, z], [2.16, 1.92, 1.74])
      for (let j = 0; j < 4; j++)
        b.bud(
          i % 2 ? patina : teal,
          [x, 0.38, z + 0.35],
          [0.34, 1 + g.rand() * 2, 0.29],
          [0.36, 0, j * 0.392 - 0.57]
        )
    }
  }
  for (let j = 0; j < 3; j++) {
    const school = part(g, '洄游鱼群', [0, 0, 0], (c) => {
      for (let i = 0; i < 14; i++) {
        const color = i % 3 ? jade : coral
        c.at([g.rand() * 11, 1 + g.rand() * 3, g.rand() * 3], 0, 0.5 + g.rand() * 0.42, () => {
          c.bud(color, [0, 0, 0], [0.421, 0.189, 0.102])
          c.tri(color, [-0.271, 0, 0], [-0.629, 0.239, 0], [-0.629, -0.239, 0])
          c.bud(ink, [0.216, 0.051, 0.069], [0.038, 0.039, 0.038])
        })
      }
    })
    school.rotation.y = j === 0 ? 0 : 1.571
    g.ticks.push((t) => {
      const d = ((t * 0.91 + j * 14) % 46) - 23
      school.position.set(
        j === 0 ? d : j === 1 ? 12.84 : -15.4,
        0.27 * Math.sin(t * 2.44 + j),
        j === 0 ? -18 : -d
      )
    })
  }
  // 曲面玻璃折射的移动焦散，叠加在地面，不改角色材质。
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float time;
      void main(){
        float u=2.1*p.x + sin(p.y*1.7+time*.7);
        float v=3.2*p.y + sin(u-time);
        float a = abs(sin(u+time*.27)+sin(v+sin(u*.8)));
        float b = abs(cos(v*.8-time)+sin(p.x*2.2+p.y*.7));
        float f = pow(1.-smoothstep(.0,.36,min(a,b)),2.);
        gl_FragColor=vec4(.17,.91,1.,f*.139);
      }`
  })
  const caustic = new T.Mesh(new T.PlaneGeometry(23.9, 20.88), material)
  caustic.rotation.x = -1.571
  caustic.position.set(0, 0.023, 4.51)
  g.scene.add(caustic)
  g.ticks.push((t) => {
    material.uniforms.time.value = t
  })
  for (const [x, z, w] of [
    [-8, -6, 6],
    [4, 1, 9],
    [9, -6, 12],
    [-3, 2, 7]
  ]) {
    b.box(iron, [x, 0.006, z + w / 2], [0.32, 0.028, w])
    for (const d of sides) b.box(brass, [x + d * 0.13, 0.026, z + w / 2], [0.037, 0.023, w])
  }
  for (const d of sides) b.box(brass, [2.9, 0.026, 2 + d * 0.14], [12.16, 0.029, 0.039])
}

function card(c: Clay, fifth: boolean) {
  plate(c, 0, 0, 0, 0.462, 0.592, paper)
  if (fifth) spiral(c, 0, 0, 0.107, 0.193, teal)
  else {
    c.bud(teal, [0, 0.043, 0.097], [0.101, 0.147, 0.023], [0, 0, -0.26])
    c.bud(ink, [-0.04, -0.118, 0.096], [0.063, 0.069, 0.036])
    for (let j = 0; j < 3; j++) c.bud(teal, [(j - 1) * 0.069, 0.207, 0.1], [0.031, 0.04, 0.03])
  }
  c.box(patina, [0, 0, -0.068], [0.479, 0.61, 0.038])
  for (const i of sides) c.box(brass, [0, 0.238 * i, -0.094], [0.344, 0.024, 0.022])
}
function lobby(g: Garden) {
  const b = g.land
  foot(g, 1, -9, 1.81, 0.644)
  plate(b, 1, 1.32, -9.31, 3.61, 1.327, deep)
  b.bar(brass, [-0.82, 1.351, -9.13], [2.81, 1.351, -9.13], 0.043)
  for (let i = 0; i < 5; i++) {
    const x = 1 + (i - 2) * 0.66
    const tile = part(g, '候潮牌' + i, [x, 1.349, -9.067], (c) => card(c, i === 4))
    drive(
      g,
      (s) => !!s.flags.seabedLobby && (i !== 4 || !s.flags.seabedWaiting),
      (t) => {
        tile.rotation.x = Math.PI * (1 - T.MathUtils.smoothstep(t, 0.136 * i, 0.136 * i + 0.394))
      },
      1.18
    )
    if (i !== 4) b.box(bronze, [x, 0.53, -9.27], [0.082, 1.06, 0.078])
    const towel = (c: Clay) => {
      c.box(i === 4 ? coral : paper, [0, 0, 0], [0.341, 0.427, 0.107])
      c.box(teal, [0, -0.118, 0.061], [0.34, 0.039, 0.025])
      for (let j = -2; j < 3; j++) c.box(ink, [j * 0.071, -0.216, 0], [0.039, 0.094, 0.042])
    }
    reveal(g, '干毛巾' + i, [x, 0.533, -9.162], towel, (s) => i < 4 || !!s.journey?.evidence)
    if (i !== 4) b.box(ink, [x, 0.059, -8.541], [0.426, 0.096, 0.48])
  }
  foot(g, -4, -9, 0.42)
  foot(g, -8, -9, 1.748, 0.661)
  foot(g, -8, -5, 0.839, 0.67)
  for (let i = 0; i < 5; i++) {
    const fifth = i === 4,
      x = fifth ? -8 : -8 + (i - 1.5) * 0.794,
      z = fifth ? -5 : -9
    const checked = fifth ? 'seabedShoe' : 'seabedCards' + (i + 1)
    post(b, x - 0.347, z - 0.239, 1.69, 0.062)
    b.box(ink, [x, 0.027, z + 0.21], [0.739, 0.053, 1.123])
    b.bar(brass, [x - 0.368, 1.254, z - 0.148], [x + 0.369, 1.254, z - 0.148], 0.054)
    const tile = part(g, fifth ? '第五牌' : '人牌' + i, [x, 1.254, z - 0.146], (c) => card(c, fifth))
    const lid = part(g, checked, [x - 0.339, 0.169, z + 0.217], (c) => {
      c.box(oak, [0.339, 0, 0], [0.653, 0.083, 0.994])
      c.box(brass, [0.335, 0.046, 0.385], [0.42, 0.019, 0.042])
    })
    drive(
      g,
      (s) => !!s.flags[checked],
      (t) => {
        lid.rotation.z = t * 1.231
      }
    )
    if (fifth) {
      // 木牌翻到背面后只夹着铅笔写的上联，下格仍留给回话。
      const slip = reveal(
        g,
        '等候回话',
        [0, -0.074, -0.104],
        (c) => {
          c.box(paper, [0, 0, 0], [0.373, 0.184, 0.014])
          for (const d of sides) {
            c.box(ink, [0, d * 0.029, -0.011], [d > 0 ? 0.211 : 0.307, 0.019, 0.008])
            c.box(brass, [d * 0.141, 0.082, -0.012], [0.022, 0.076, 0.025])
          }
        },
        (s) => !!s.flags.seabedWaiting
      )
      tile.add(slip)
      b.bar(brass, [x, 0.116, z - 0.221], [x, 0.116, z + 0.699], 0.061)
      b.bar(brass, [x, 0.116, z - 0.211], [x, 0.889, z - 0.211], 0.062)
      const shoe = reveal(
        g,
        '试木鞋',
        [x, 0.24, z + 0.379],
        (c) => boot(c, 0, 0, 0, 0.96, bronze),
        (s) => !!s.flags.seabedStepOn
      )
      drive(
        g,
        (s) => !!s.flags.seabedShoe,
        (t) => {
          shoe.position.x = x + 0.536 * t
          shoe.position.y = 0.24 - 0.217 * t
        }
      )
      drive(
        g,
        (s) => !!s.flags.seabedWaiting,
        (t) => {
          tile.rotation.x = t * Math.PI
        }
      )
      gesture(g, 'seabedMan', ['ask', 'ring'], 0.27, (t) => {
        tile.rotation.x = (TAU * t) / 0.27
      })
    } else {
      b.bar(brass, [x, 0.126, z], [x, 0.113, z + 0.572], 0.037)
      b.bar(brass, [x, 0.119, z], [x, 0.945, z - 0.151], 0.042)
      gesture(g, 'seabedCards', [String(i + 1)], 0.49, (t) => {
        tile.rotation.x = (t / 0.49) * TAU
      })
    }
  }
  post(b, -3.34, -9.04, 1.35, 0.048)
  // 铃旁的复示牌让玩家同框比较翻转和落锤的先后。
  const repeat = part(g, '试铃复示牌', [-3.34, 0.84, -9], (c) => card(c, true))
  drive(
    g,
    (s) => !!s.flags.seabedWaiting,
    (t) => {
      repeat.rotation.x = t * Math.PI
    }
  )
  gesture(g, 'seabedMan', ['ask', 'ring'], 0.27, (t) => {
    repeat.rotation.x = (TAU * t) / 0.27
  })
  b.cylinder(brass, [-3.34, 1.46, -9.04], 0.076, 0.184, 0.21, 12)
  const bell = part(g, '铃舌', [-3.34, 1.358, -9.04], (c) =>
    c.bud(paper, [0, -0.091, 0], [0.055, 0.102, 0.055])
  )
  gesture(g, 'seabedMan', ['ring'], 0.71, (t) => {
    bell.rotation.z = t < 0.28 ? 0 : Math.sin((t - 0.28) * 27) * 0.74 * (0.71 - t) * 2
  })
}

function gauge(g: Garden) {
  const b = g.land
  foot(g, 4, -5, 0.79, 0.42)
  plate(b, 4, 0.944, -5, 1.49, 1.29, bronze)
  for (const d of sides) post(b, 4 + d * 0.844, -5, 1.478)
  b.bar(brass, [3.16, 1.39, -4.92], [4.84, 1.39, -4.92], 0.053)
  reveal(
    g,
    '水位纸',
    [4, 1, -4.866],
    (c) => {
      c.box(paper, [0, 0, 0], [1.158, 0.72, 0.031])
      for (const i of sides)
        for (let j = 0; j < (i < 0 ? 2 : 1); j++)
          c.box(teal, [0.274 * i, -0.19 + j * 0.324, 0.023], [0.364, 0.071, 0.027])
    },
    (s) => !!s.flags.seabedGauge
  )
  foot(g, -3, -4, 1.05, 0.464)
  b.cylinder(patina, [-3.684, 0.72, -4], 0.159, 0.257, 1.512, 12)
  b.cylinder(brass, [-3.684, 1.459, -4], 0.246, 0.261, 0.141, 12)
  dial(b, -3.67, 1.084, -3.786, 0.218, 5)
  const handle = part(g, '泵杆', [-3.673, 1.468, -4], (c) => {
    c.bar(bronze, [0, 0, 0], [1.411, 0.281, 0], 0.054)
    c.bar(ink, [1.341, 0.268, 0], [1.739, 0.352, 0], 0.082)
  })
  gesture(g, 'seabedPump', ['pull', 'start', 'two', 'fill'], 0.492, (t) => {
    handle.rotation.z = -0.61 * Math.sin((t * Math.PI) / 0.492)
  })
  plate(b, -2.684, 0.741, -4, 1.367, 0.899, deep)
  for (let j = 0; j < 5; j++) {
    const x = -3.19 + j * 0.25
    b.cylinder(iron, [x, 0.778, -3.845], 0.096, 0.108, 0.732, 8)
    const air = part(
      g,
      '气囊' + j,
      [x, 0.449, -3.718],
      (c) => {
        c.cylinder(j === 4 ? coral : jade, [0, 0.307, 0], 0.092, 0.108, 0.612, 8)
        c.cylinder(brass, [0, 0.619, 0], 0.102, 0.107, 0.05, 8)
      },
      true
    )
    drive(
      g,
      (s) => levels(s.puzzle.seabedStep).air > j,
      (t) => {
        air.scale.y = 0.048 + 0.952 * t
      }
    )
  }
}

function tank(g: Garden, x: number, z: number, west: boolean) {
  const b = g.land
  foot(g, x, z, 1.32, 1.08)
  b.cylinder(iron, [x, 0.178, z], 1.16, 1.28, 0.34, 18)
  for (const y of [0.34, 1.612]) {
    b.ring(brass, [x, y, z], 1.04, 0.078, flat, 24)
    b.ring(patina, [x, y + 0.084, z], 1.037, 0.043, flat, 24)
  }
  for (const d of sides)
    for (const i of sides)
      b.bar(bronze, [x + d * 0.81, 0.321, z + i * 0.63], [x + d * 0.81, 1.594, z + i * 0.63], 0.068)
  b.cylinder(deep, [x, 0.354, z], 1.016, 1.016, 0.049, 20)
  for (let i = 0; i < 16; i++)
    b.bud(
      g.pick([mossBlue, stoneBlue]),
      [x + g.rand() * 1.23 - 0.612, 0.377, z + g.rand() * 1.23 - 0.612],
      [0.194, 0.074, 0.127]
    )
  gear(b, x, 0.677, z, 0.229)
  const name = west ? '西井' : '东槽'
  const fluid = part(g, name, [x, 0.351, z], (c) => {
    c.cylinder(water, [0, 0.269, 0], 1.047, 1.047, 0.538, 20)
    c.ring(jade, [0, 0.521, 0], 0.926, 0.027, flat, 20)
    for (let i = 0; i < 6; i++) c.bud(jade, [g.rand() - 0.5, 0.534, g.rand() - 0.5], [0.174, 0.024, 0.089])
  })
  fluid.material.transparent = true
  fluid.material.opacity = 0.849
  drive(
    g,
    (s) => levels(s.puzzle.seabedStep)[west ? 'west' : 'east'],
    (t) => {
      fluid.scale.y = t
      fluid.visible = t > 0.01
    }
  )
  b.box(ink, [x, 0.946, z + 1.105], [0.174, 1.28, 0.08])
  for (let i = 0; i < 3; i++) b.box(rimGold, [x, 0.36 + 0.538 * i, z + 1.163], [0.25, 0.039, 0.059])
}
const mossBlue = 0x439087,
  stoneBlue = 0x345678

function gate(g: Garden, model: boolean) {
  const b = g.land
  const x = model ? 1 : 4,
    z = model ? -2 : 2,
    y = model ? 1.36 : 1.18
  const step = model ? 'seabedPractice' : 'seabedStep'
  if (model) {
    bench(g, x, z, 3.19, 1.28)
    for (const d of sides) {
      const at = x + d * 1.06
      plate(b, at, 1.416, z - 0.367, 0.682, 0.886, deep)
      for (let j = 0; j < 2; j++) {
        b.ring(bronze, [at, 1.267 + j * 0.336, z - 0.241], 0.144, 0.022)
        reveal(
          g,
          '水珠' + d + j,
          [at, 1.267 + j * 0.336, z - 0.211],
          (c) => c.ball(water, [0, 0, 0], [0.143, 0.145, 0.124]),
          (s) => levels(s.puzzle[step])[d > 0 ? 'east' : 'west'] > j
        )
      }
    }
    for (let i = 0; i < 5; i++)
      reveal(
        g,
        '模型气' + i,
        [x + (i - 2) * 0.223, 0.885, z + 0.378],
        (c) => c.bud(rimGold, [0, 0, 0], [0.09, 0.08, 0.088]),
        (s) => levels(s.puzzle[step]).air > i
      )
    reveal(
      g,
      '模型管尾',
      [x + 1.163, 0.875, z + 0.39],
      (c) => spiral(c, 0, 0, 0, 0.112, coral),
      (s) => !!s.flags.seabedPracticeClear
    )
  } else {
    foot(g, x, z, 1.28, 0.761)
    for (const d of sides) {
      b.cylinder(patina, [x + 1.084 * d, 0.86, z], 0.143, 0.198, 1.72, 10)
      b.bar(brass, [x + 1.084 * d, 1.699, z], [x + d * 0.18, 1.997, z], 0.093)
    }
    b.box(night, [x, 0.403, z], [2.37, 0.813, 0.852])
    gear(b, x, 0.578, z + 0.474, 0.306)
  }
  plate(b, x, y + 0.043, z - 0.14, 1.292, 1.074, teal)
  b.box(deep, [x + 0.273, y + 0.277, z - 0.027], [0.112, 0.516, 0.053], [0, 0, -0.583])
  b.box(iron, [x, y + 0.266, z + 0.011], [0.099, 0.54, 0.039])
  const pin = part(g, step + '销', [x, y - 0.307, z + 0.093], (c) => {
    c.bar(brass, [0, 0, 0], [0, 0.774, 0], 0.073)
    c.cylinder(rimGold, [0, 0.754, 0], 0.101, 0.093, 0.133, 8)
    c.cylinder(ink, [0, 0, 0], 0.134, 0.148, 0.186, 9, flat)
    c.cylinder(rimGold, [0, 0, 0.124], 0.084, 0.084, 0.072, 8, flat)
  })
  drive(
    g,
    (s) => !!levels(s.puzzle[step]).east,
    (t) => {
      pin.rotation.z = -0.61 * t
    },
    0.314
  )
  gesture(g, model ? 'seabedModel' : 'seabedGate', ['gate'], 0.32, (t) => {
    pin.position.y = y - 0.307 + 0.123 * Math.sin((t * Math.PI) / 0.32)
  })
}
function outlets(g: Garden) {
  const b = g.land
  for (const [x, z, id] of [
    [9, 6, 'seabedSea'],
    [5, 10, 'seabedValve']
  ] as const) {
    foot(g, x, z, 1.149, 0.738)
    for (const d of sides) {
      b.cylinder(patina, [x + 0.746 * d, 0.754, z], 0.198, 0.247, 1.522, 10)
      for (const y of [0.181, 1.19, 1.413]) b.cylinder(brass, [x + 0.746 * d, y, z], 0.22, 0.248, 0.071, 10)
    }
    b.bar(bronze, [x - 0.743, 1.326, z], [x + 0.743, 1.326, z], 0.139)
    const knob = part(g, id + '轮', [x, 1.318, z + 0.146], (c) => gear(c, 0, 0, 0, 0.39, 13))
    gesture(g, id, ['drain', 'flush'], 0.451, (t) => {
      knob.rotation.z = (TAU * t) / 0.451
    })
    b.cylinder(iron, [x, 0.53, z], 0.477, 0.548, 1.13, 16, flat)
    b.ring(brass, [x, 0.53, z + 0.576], 0.422, 0.055, undefined, 18)
    b.cylinder(night, [x, 0.53, z + 0.577], 0.368, 0.359, 0.035, 17, flat)
    if (id === 'seabedValve') {
      const plug = part(g, '泥塞', [x, 0.531, z + 0.62], (c) => c.rock(oak, [0, 0, 0], [0.402, 0.377, 0.127]))
      drive(
        g,
        (s) => !!s.flags.seabedClear,
        (t) => {
          plug.position.set(x + 0.684 * t, 0.531 - 0.434 * t, z + 0.629 + t * 0.288)
          plug.rotation.x = t * 1.54
        }
      )
      reveal(
        g,
        '管尾',
        [x, 0.53, z + 0.611],
        (c) => spiral(c, 0, 0, 0, 0.309, jade),
        (s) => !!s.flags.seabedClear,
        true
      )
    } else {
      const grate = part(g, '排海闸', [x, 0.53, z + 0.617], (c) => {
        for (let i = -2; i <= 2; i++) c.box(teal, [i * 0.132, 0, 0], [0.077, 0.63, 0.066])
      })
      gesture(g, id, ['drain'], 0.66, (t) => {
        grate.position.y = 0.53 + 0.566 * Math.sin((t * Math.PI) / 0.66)
      })
    }
  }
}

function marks(c: Clay, i: number, trial: number) {
  if (i === 1) {
    for (const [j, h] of [0.126, 0.076, 0.154].entries()) {
      const x = (j - 1) * 0.513
      c.beam(teal, [x - 0.147, -0.074, 0], [x, h - 0.068, 0], 0.021)
      c.beam(teal, [x, h - 0.068, 0], [x + 0.141, -0.074, 0], 0.021)
    }
    if (trial === 1) c.bud(teal, [0.8, -0.049, 0], [0.056, 0.038, 0.018])
  } else if (i !== 0 || trial !== 2) {
    for (let j = 0; j < (trial === 1 ? 2 : 1); j++) {
      const x = -0.51 + 0.513 * j
      if (!i) c.box(ink, [x, 0, 0], [0.069, 0.184, 0.028])
      else c.ring(scarlet, [x, 0, 0], 0.073, 0.023, undefined, 12)
    }
  }
}

function signals(g: Garden, lever: boolean) {
  const b = g.land,
    z = lever ? 2 : 6,
    id = lever ? 'seabedLever' : 'seabedTracks'
  bench(g, -8, z, 3.358, 0.817, 0.656)
  plate(b, -8, 1.371, z - 0.147, 3.121, 1.364, night)
  for (const [i, suffix] of ['A', 'B', 'C'].entries()) {
    const y = 1.754 - i * 0.389
    const muted = 'seabedMute' + suffix
    const tape = part(g, id + suffix, [-8, y, z], (c) => {
      c.box(paper, [0, 0, 0], [2.318, 0.329, 0.073])
      c.box(bronze, [0, -0.071, 0.041], [2.22, 0.013, 0.011])
      for (const j of [-1, 0, 1]) c.box(bronze, [j * 0.513, -0.119, 0.043], [0.019, 0.071, 0.011])
      for (let j = 0; j <= i; j++) c.box(ink, [-1.068 + 0.044 * j, 0.015, 0.041], [0.027, 0.136, 0.028])
      for (const d of sides) c.cylinder(oak, [d * 1.211, 0, 0], 0.081, 0.094, 0.353, 10)
    })
    const traces = [0, 1, 2].map((n) => part(g, id + suffix + n, [-8, y, z + 0.071], (c) => marks(c, i, n)))
    const clamp = part(g, id + suffix + '夹', [-7.179, y, z + 0.087], (c) => {
      c.box(iron, [0, 0, 0], [0.129, 0.331, 0.113])
      c.box(brass, [0, 0, 0.047], [0.071, 0.232, 0.074])
    })
    const beat = part(
      g,
      id + suffix + '响',
      [-6.576, y, z + 0.033],
      (c) => c.bud(jade, [0, 0, 0], [0.082, 0.085, 0.052]),
      true
    )
    const breath =
      i === 1 && !lever
        ? reveal(
            g,
            '独立呼吸纹',
            [-7.16, y, z + 0.096],
            (c) => spiral(c, 0, 0, 0, 0.109, teal),
            (s) => !!s.flags.seabedAlone
          )
        : undefined
    let trial = 0,
      off = false
    beat.visible = false
    g.sync.push((s) => {
      off = !lever && !!s.flags[muted]
      trial = lever
        ? s.flags.seabedOff
          ? s.panel?.point === id
            ? s.panel.step
            : 2
          : s.flags.seabedMore
            ? 1
            : 0
        : (s.puzzle.seabedReplay ?? 2)
      clamp.visible = off
      const row = lever ? i : 2 - ((i + 3 - (s.puzzle.seabedUnder || 0)) % 3)
      for (const mesh of [tape, clamp, beat, ...traces]) mesh.position.y = 1.754 - row * 0.389
      if (breath) breath.position.y = tape.position.y
      traces.forEach((m, n) => {
        m.visible = !off && n === trial && !!s.flags.seabedTap
      })
    })
    gesture(g, id, ['tap', 'more', 'off', 'play0', 'play1', 'play2', 'play', 'keep'], 2.095, (t) => {
      const pulses = i === 1 ? [0.08, 0.66, 1.28] : !i && trial === 2 ? [] : trial === 1 ? [0, 0.64] : [0]
      beat.visible = !off && pulses.some((delay) => t >= delay && t < delay + 0.19)
    })
  }
  if (lever) {
    const rod = part(g, '发信杆', [-9.429, 0.677, z + 0.241], (c) => {
      c.bar(bronze, [0, 0, 0], [0, 0.871, 0], 0.057)
      c.ball(coral, [0, 0.897, 0], [0.108, 0.156, 0.101])
    })
    drive(
      g,
      (s) => !!s.flags.seabedOff,
      (t) => {
        rod.position.y = 0.677 + 0.258 * t
        rod.rotation.z = t * 1.37
      }
    )
    const cog = part(g, '进纸轮', [-6.551, 0.778, z + 0.152], (c) => gear(c, 0, 0, 0, 0.197, 10))
    drive(
      g,
      (s) => s.puzzle.seabedTick || 0,
      (t) => {
        cog.rotation.z = -t * 1.57
      }
    )
  }
}

function drum(g: Garden) {
  const b = g.land
  bench(g, -4, 9, 1.976, 1.112)
  plate(b, -4, 1.414, 9, 1.81, 1.137, paper)
  spiral(b, -4.18, 1.428, 9.102, 0.512, teal)
  reveal(
    g,
    '细波',
    [-3.41, 1.358, 9.115],
    (c) => spiral(c, 0, 0, 0, 0.168, teal),
    (s) => !!s.flags.seabedWave
  )
  const reed = part(g, '隔声簧片', [-4.37, 1.132, 9.162], (c) => {
    c.box(brass, [0.548, 0, 0], [1.17, 0.139, 0.074])
    for (const d of sides) c.bud(ink, [0.536 + d * 0.419, 0, 0.038], [0.047, 0.051, 0.038])
  })
  drive(
    g,
    (s) => s.puzzle.seabedPress || 0,
    (t) => {
      reed.rotation.z = 0.178 * t
      reed.position.y = 1.132 + Math.max(0, t - 1)
      reed.visible = t < 2
    }
  )
  foot(g, 0, 12, 1.24, 0.733)
  for (const d of sides) {
    b.box(night, [d * 0.818, 0.561, 12], [0.176, 1.113, 0.661])
    b.cylinder(brass, [d * 0.732, 1.132, 12], 0.517, 0.529, 0.134, 18, [0, 1.57, 1.57])
  }
  const roller = part(g, '空鼓', [0, 1.132, 12], (c) => {
    c.bar(paper, [-0.71, 0, 0], [0.71, 0, 0], 0.456, 0.456, 32)
    c.bar(bronze, [0.761, 0, 0], [1.181, 0, 0], 0.091)
    c.bar(iron, [1.137, 0, 0], [1.137, 0.356, 0], 0.061)
    c.bar(oak, [1.137, 0.356, 0], [1.349, 0.356, 0], 0.072)
  })
  gesture(g, 'seabedDrum', ['crank'], 0.726, (t) => {
    roller.rotation.x = (TAU * t) / 0.726
  })
  for (const d of sides)
    reveal(
      g,
      '接头' + d,
      [0.061, 0.346, 12],
      (c) => cable(c, [0, 0, 0], [d * 0.729, 0.616, 0], 0.067, 0.097),
      (s) => s.puzzle.seabedWire === (d < 0 ? 1 : 2)
    )
  const answer = reveal(
    g,
    '记录螺纹',
    [0, 1.151, 12.473],
    (c) => spiral(c, 0, 0, 0, 0.312, teal),
    (s) => !!s.flags.seabedSpiral
  )
  const imprint = part(g, '平安章', [0, 1.151, 12.475], (c) => {
    for (let i = -2; i <= 2; i++) c.ring(scarlet, [i * 0.217, 0, 0], 0.078, 0.021, undefined, 12)
  })
  imprint.visible = false
  g.sync.push((s, old, action) => {
    imprint.visible =
      old?.panel?.point === 'seabedDrum' &&
      action?.type === 'choose' &&
      action.id === 'crank' &&
      s.puzzle.seabedWire === 1
  })
  gesture(g, 'seabedDrum', ['crank'], 0.726, (t) => {
    imprint.scale.setScalar(Math.min(1, t / 0.237))
    answer.scale.setScalar(Math.min(1, t / 0.346))
  })
}

function shells(g: Garden) {
  const b = g.land
  foot(g, 0, 6, 0.909, 0.613)
  b.cylinder(0x83a5b3, [0, 0.123, 6], 0.647, 0.331, 0.232, 16)
  reveal(
    g,
    '浅水',
    [0, 0.251, 6],
    (c) => c.cylinder(water, [0, 0, 0], 0.587, 0.564, 0.041, 16),
    (s) => !!s.flags.seabedDish
  )
  reveal(
    g,
    '遮阴',
    [0, 0.857, 5.69],
    (c) => {
      c.bud(patina, [0, 0, 0], [0.851, 0.087, 0.662], [0.46, 0, 0])
      c.bar(bronze, [0.568, -0.861, -0.16], [0.568, 0.041, -0.16], 0.039)
      c.bar(brass, [0.568, 0.041, -0.16], [-0.551, 0.041, -0.16], 0.024)
    },
    (s) => !!s.flags.seabedShade
  )
  foot(g, -10, 10, 1.13, 0.592)
  for (const d of sides) {
    const large = d < 0
    const crab = part(g, large ? '大蟹' : '小蟹', [0, 0, 0], (c) =>
      c.at([0, 0, 0], 0, large ? 1 : 0.72, () => {
        c.ball(coral, [0, 0.227, 0], [0.293, 0.142, 0.247])
        for (const i of sides) {
          for (let j = 0; j < 3; j++)
            c.bar(scarlet, [i * 0.182, 0.19, j * 0.084], [i * 0.342, 0.021, j * 0.114], 0.036)
          c.ball(coral, [i * 0.288, 0.234, 0.266], [0.089, 0.12, 0.061])
          c.bud(ink, [i * 0.109, 0.333, 0.207], [0.051, 0.06, 0.047])
        }
      })
    )
    const shell = part(g, large ? '五孔' : '三孔', [0, 0, 0], (c) =>
      c.at([0, 0, 0], 0, large ? 1 : 0.72, () => {
        c.ball(paper, [0, 0.471, -0.061], [0.306, 0.291, 0.303])
        spiral(c, 0, 0.51, 0.252, 0.176, bronze)
        for (let i = 0; i < (large ? 5 : 3); i++) {
          const a = (i - (large ? 2 : 1)) * 0.305
          c.bud(
            night,
            [Math.sin(a) * 0.282, 0.613 + Math.cos(a) * 0.033, 0.263 * Math.cos(a) - 0.061],
            [0.034, 0.039, 0.034]
          )
        }
      })
    )
    g.sync.push((s) => {
      const done = s.flags.seabedShells,
        put = s.flags.seabedLarge && large
      const x = done ? 1.753 + d * 0.36 : -10 + d * 0.451
      crab.visible = !!s.flags.seabedClear
      crab.position.set(
        s.flags.seabedShade ? x : 0.342 * d,
        0,
        s.flags.seabedShade ? (done ? 12 : 10.45) : 6.607
      )
      shell.position.set(x, put || done ? 0 : -0.251, done ? 12 : put ? 10.45 : 9.706)
    })
    reveal(
      g,
      '蟹迹',
      [1.796 + d * 0.341, 0.039, 12.412],
      (c) => {
        for (let i = 0; i < 15; i++) c.bud(ink, [0.061 * (i % 2), 0, i * 0.097], [0.036, 0.019, 0.024])
      },
      (s) => !!s.flags.seabedShells
    )
  }
}

export const seabed: Landscape = (g) => {
  gallery(g)
  lobby(g)
  gauge(g)
  gate(g, true)
  gate(g, false)
  tank(g, 9, -2, false)
  tank(g, -3, 2, true)
  outlets(g)
  signals(g, true)
  signals(g, false)
  drum(g)
  shells(g)
  gatepost(g, 1, -13, teal)
  const spawn = { x: 1, z: -11 }
  const shellShot = close(-10, 0.316, 10.121, 2.493, 1.104, 0.228)
  const viewsFor = views('seabed', points, {
    Lobby: close(1, 1.076, -9, 3.311, 1.38, 0.11),
    Man: close(-3.781, 0.897, -9, 3.177, 0.616, 0.233),
    Cards: close(-8, 0.707, -8.816, 3.581, 1.858),
    Fifth: close(-8, 0.699, -4.743, 2.937, 1.228),
    Gauge: close(4, 1.01, -5, 1.866, 0.361),
    Pump: close(-3, 0.913, -4, 2.891, 0.78),
    Model: close(1, 1.271, -2, 3.142, 1.244),
    East: close(9, 0.861, -2, 3.38, 2.666),
    Well: close(-3, 0.861, 2, 3.38, 2.666),
    Gate: close(4, 1.093, 2, 3.12, 0.934),
    Sea: close(9, 0.733, 6, 3.112, 0.841),
    Valve: close(5, 0.726, 10, 3.137, 0.87),
    Lever: close(-8, 1.343, 2, 3.311, 0.633, 0.268),
    Tracks: close(-8, 1.343, 6, 3.311, 0.633, 0.268),
    Reed: close(-4, 1.424, 9, 1.973, 0.452),
    Drum: close(0.233, 0.911, 12, 3.11, 1.249),
    Dish: close(0, 0.317, 6, 2.017, 1.153),
    Shells: shellShot
  })
  return {
    spawn,
    entries: {},
    arrivals: { church: spawn },
    canWalk: (x, z) => Math.abs(x) <= 11.27 && Math.abs(z) <= 14.43 && g.free(x, z),
    surface: ({ x, z }) =>
      z < -6
        ? 'wood'
        : (Math.abs(z - 2) < 0.24 && x >= -3 && x <= 9) ||
            (Math.abs(x - 9) < 0.19 && z < 6) ||
            (Math.abs(x - 4) < 0.19 && z >= 1 && z <= 10) ||
            (Math.abs(x + 8) < 0.19 && z <= 0) ||
            (Math.abs(x + 3) < 0.19 && z >= 2 && z <= 9)
          ? 'metal'
          : 'stone',
    cameraShot: (s) => {
      if (s.panel?.point === 'seabedModel' && s.flags.seabedModel)
        return close(1, 1.332, -2, 2.141, 0.553, 1.51)
      const current = viewsFor(s)
      if (current === shellShot && s.flags.seabedShells) return close(1.769, 0.32, 12.414, 2.171, 1.249)
      return current
    }
  }
}
