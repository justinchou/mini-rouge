import type { GameState } from '../../shared/game'
import { lines } from '../../shared/lands/capital'
import {
  dot,
  dim,
  glass,
  gold,
  ink,
  label,
  line,
  metal,
  mint,
  place,
  red,
  repeat,
  sky,
  wood
} from './etching'

// 先铺已认出的两条方向线，选完列才标出该列。交点须由玩家亲手揭开。
function well(s: GameState) {
  const p = s.puzzle,
    f = s.flags
  const rulers = s.journey!.regions.slice(0, f.capitalThird ? 3 : f.capitalSight ? 2 : 1)
  const tile = 24,
    x = (i: number) => 30 + tile * i,
    y = (i: number) => 143 - tile * i
  const col = p.capitalColumn
  const grid = repeat(5, (k) => {
    const i = k + 1
    return (
      line(`M${x(i) - 12} 11V131M42 ${y(i) + 12}H162`, '#648196', 1) +
      label(x(i), 149, i, i === col ? gold : dim) +
      label(27, y(i) + 5, i, dim) +
      repeat(5, (j) => dot(x(i), y(j + 1), 2.3, '#6f8ea3', '#70889d'))
    )
  })
  const guides = rulers
    .map((region, i) => {
      const { x: a, y: b, dx, dy, name, direction } = lines[region]
      const color = { harbor: mint, grove: '#d0dd8f', salt: red }[region]
      return (
        line(`M${x(a)} ${y(b)}l${dx * 96} ${-dy * 96}`, color, 3) +
        dot(x(a), y(b), 5, color, '#253750') +
        place(
          x(a + dx * 4),
          y(b + dy * 4),
          line('M-8-5L0 0-8 5', color, 3),
          `rotate(${(Math.atan2(-dy, dx) * 180) / Math.PI})`
        ) +
        label(265, 51 + 31 * i, name + ' · ' + direction, color, 17)
      )
    })
    .join('')
  return ink(
    '井盖方格 · 左下角第一列第一行，向右向上递增',
    line('M42 11H162V131H42Z', '#587587', 1, '#0e2436') +
      (col ? line(`M${x(col)} 13V129`, '#ffe8ae45', 20) : '') +
      grid +
      guides +
      (f.capitalCross ? dot(x(col), y(3), 8, metal) : '') +
      label(265, 17, '上北 · 右东', dim) +
      label(265, 146, col ? '第 ' + col + ' 列' : '列向右，行向上'),
    156
  )
}

function peaks(s: GameState) {
  const row = (west: boolean) => {
    const on = west ? s.flags.capitalWest : s.flags.capitalEast
    const y = west ? 30 : 78
    const play = s.panel!.step === (west ? 1 : 2)
    const track = line('M83 0H345', '#6a7f90', 1) + label(39, 5, west ? '西峰' : '东峰', play ? gold : dim)
    if (!on) return place(0, y, track + label(214, -6, '待听', dim))
    const calls = repeat(2, (i) => dot(106 + i * 47, -8, 8, '#253a4f', sky))
    const answer = repeat(3, (i) =>
      place((west ? 251 : 144) + 35 * i, 9, line('M-9 7L0-8 9 7Z', gold, 1, metal))
    )
    return place(0, y, track + calls + answer + line('M153-18v36', sky, 1))
  }
  return ink('归巢日 · 蓝圈是幼龙，铜三角是回应', row(true) + row(false))
}

function receipts(s: GameState) {
  const lanes = [
    [4, 4],
    [5, 5],
    [6, 9]
  ]
  const art = lanes
    .map(([a, b], i) =>
      place(
        0,
        39 + 28 * i,
        label(35, 5, ['缆工', '医生', '孩子'][i]) +
          line('M71 0H341', '#698397', 1) +
          dot(88 + (a - 4) * 48, 0, 10, glass, sky) +
          dot(88 + (b - 4) * 48, 0, 6, metal) +
          (s.flags.capitalSame && i === 2 ? dot(335, -8, 2.5, wood) : '')
      )
    )
    .join('')
  return ink(
    '三封回执 · 大圈发出，小圈收到',
    label(34, 16, '刻度', dim) + repeat(6, (i) => label(88 + i * 48, 16, i + 4, dim)) + art,
    110
  )
}

function imprint(s: GameState) {
  const f = s.flags
  const stop = f.capitalUpper
  const hand = line(
    'M-11 7L-17-3Q-19-10-13-6L-9-3V-14Q-6-19-4-14V-6-18Q-1-22 1-18V-6-15Q5-19 6-15V-5-10Q10-13 11-10V6L7 13H-6Z',
    '#ffebbc',
    1,
    metal
  )
  const row = (upper: boolean) => {
    const held = stop || (!upper && f.capitalLower)
    return place(
      0,
      upper ? 26 : 78,
      label(39, 5, upper ? '上轴' : '下轴') +
        line('M87 0H332', dim, 26) +
        line('M87 0H332', '#192f43', 23) +
        repeat(4, (i) => line(`M${116 + 56 * i}-10v20`, '#6a8192', 1)) +
        dot(82, 0, 16, wood) +
        dot(82, 0, 6) +
        dot(335, 0, 15, wood) +
        dot(335, 0, 6) +
        (held ? line('M76-18v36M88-18v36', red, 5) : '') +
        (stop
          ? label(154, 5, '停', red)
          : place(
              held ? 259 : 144,
              1,
              hand +
                (upper
                  ? line('M2-21H17V16H2Z', '#192f43', 1, '#192f43')
                  : held
                    ? dot(0, 1, 3, '#5b3725')
                    : '')
            ))
    )
  }
  return ink('两处阻挡点 · 上轴与下轴的纸带', row(true) + row(false))
}

function breath(s: GameState) {
  const f = s.flags
  const groove = (y: number, trace: string, tint: string) =>
    place(
      0,
      y,
      line('M65 0H345', '#5b7385', 1) +
        repeat(6, (i) => line(`M${78 + i * 50}-15v30`, '#455569', 1)) +
        line(trace, tint, 2.5)
    )
  return ink(
    '手摇铜鼓 · 沿同一条刻度比对两道纹路',
    label(33, 34, '发声') +
      label(33, 85, '回声') +
      groove(29, 'M72 0Q84-27 99-4T139-3Q150-15 163 10', gold) +
      groove(
        80,
        f.chorusExtend
          ? 'M171 0Q184-23 206-4T243 0Q258-18 275-2T325-16'
          : f.chorusReplay
            ? 'M166 0q7 1 11-1'
            : '',
        mint
      ) +
      (!f.chorusLift ? line('M94 68H145V93H94Z', red) + label(119, 86, '平安', red) : '')
  )
}

function sequence(s: GameState) {
  const day = s.panel!.point === 'capitalDay'
  const n = s.panel!.step
  const titles = day ? ['家属来信', '装置重启', '两峰应声', '幼龙落山'] : ['氧化', '剪痕', '补焊']
  return ink(
    '按发生顺序放入铜片',
    titles
      .map((v, i) => {
        const w = 360 / titles.length
        const placed = i < n
        return place(
          w * (i + 0.5),
          27,
          line(`M-39-19H35L39-15V18H-39Z`, placed ? gold : dim, 1, placed ? wood : '#132437') +
            label(0, 5, placed ? v : i + 1, placed ? gold : dim)
        )
      })
      .join(''),
    54
  )
}

export function capitalPage(s: GameState) {
  const f = s.flags
  switch (s.panel!.point) {
    case 'capitalWell':
      return f.capitalGrid ? well(s) : ''
    case 'capitalPrint':
      return !f.capitalPrint ? receipts(s) : ''
    case 'capitalPeaks':
      return f.capitalDate ? peaks(s) : ''
    case 'capitalDay':
      return sequence(s)
    case 'capitalTrack':
      return !f.capitalOrder ? sequence(s) : ''
    case 'capitalTrial':
      return f.capitalBlank ? imprint(s) : ''
    case 'capitalDrum':
      return f.chorusTurn ? breath(s) : ''
    case 'capitalHoles':
      return ink(
        '试管 · 左右各有高低二孔',
        repeat(2, (i) =>
          place(
            93 + 173 * i,
            6,
            line('M-31 0H31V82Q0 110-31 82Z', gold, 2, glass) +
              repeat(2, (k) =>
                place(
                  0,
                  22 + k * 42,
                  dot(0, 0, 12, s.puzzle.capitalHole === i * 2 + k + 1 ? metal : '#0c2437') +
                    label(52, 5, (i ? '右' : '左') + (k ? '低' : '高'))
                )
              )
          )
        )
      )
    default:
      return ''
  }
}
