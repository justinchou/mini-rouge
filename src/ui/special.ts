import type { GameState } from '../../shared/game'
import { boards } from '../../shared/lands/outpost'
import { levels, sluices } from '../../shared/lands/seabed'
import { addresses } from '../../shared/lands/postroad'
import {
  buttons,
  dim,
  dot,
  flag,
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
import type { Illustration } from './instruments'

function paper(s: GameState, comparing: boolean) {
  const cols = ['问讯', '＋1 格', '＋2 格']
  const heading = cols.map((v, i) => label(110 + 95 * i, 15, v)).join('')
  const rows = boards
    .map((key, i) => {
      const here = s.panel!.point === key
      const turns = comparing || (!here && s.flags[key]) ? 4 : s.puzzle[key] || 0
      let mark = ''
      if (turns === 1) mark = line('M69 0Q90-12 116 0T160 0T206 0T256 0T339 0', sky)
      if (turns >= 2) {
        mark += dot(110, 0, 8, metal)
        if (i === 2) mark += dot(130, 0, 8, metal)
        if (turns === 4 && i === 0) mark += line('M256 0Q275-22 289 0T315 0Q322-9 330 0', mint, 2.5)
      }
      return place(
        0,
        35 + 29 * i,
        label(35, 5, ['西北', '正北', '东北'][i], here ? gold : dim) +
          repeat(3, (k) =>
            line(`M${66 + k * 95} 0h87`, turns >= k + 2 ? '#7993a3' : '#395368', turns >= k + 2 ? 2 : 1)
          ) +
          mark
      )
    })
    .join('')
  return ink('听雪纸 · 问讯印对齐，看纸上何时出现新纹', heading + rows, 110)
}

function postBridge(s: GameState) {
  const f = s.flags
  const loose = !f.postroadLevel
  const pile = line('M-21 0H21V51H-21Z M-21 9H21 M-11 23V34M8 36V46', gold, 1, wood)
  const plank = repeat(s.puzzle.postroadLength || 0, (i) =>
    line(`M${60 + i * 40} 31v-15h40v15Z`, gold, 1, metal)
  )
  return ink(
    '五格河面 · 板头先搭半格',
    line(
      'M5 74Q17 68 28 74T60 74T90 74T120 74T150 74T180 74T210 74T240 74T270 74T300 74T329 74T355 74',
      sky
    ) +
      place(59, 43, pile) +
      place(301, 62, pile) +
      (f.postroadLevel ? line('M279 44H322L321 62H280Z', '#e4dcc2', 2, '#8b8882') : '') +
      (f.postroadBrace ? line('M24 79L58 44M26 79H38', mint, 5) : '') +
      repeat(5, (i) => label(100 + 40 * i, 65, i + 1, sky)) +
      line('M80 10V87M280 10V87', dim, 1) +
      plank +
      label(181, 98, loose ? '两岸相差一格' : '两端水平'),
    116
  )
}

function milepost(s: GameState) {
  const direction = s.puzzle.postroadArrow
  const sign =
    line('M-15-31L0-42 15-31V37H-15Z', gold, 1, wood) + line('M0-22V-5', gold, 2) + line('M0 2V29', metal, 8)
  return ink(
    '河堤石座 · 上坡与下游两端的凹槽',
    label(64, 23, '上坡 · 浅', mint) +
      label(64, 88, '下游 · 深', sky) +
      place(
        177,
        53,
        line('M-34-40H34V40H-34Z', dim, 2, '#456179') +
          line('M-24-32V-9', '#1e3344', 2) +
          line('M-24 12V34', '#1e3344', 8)
      ) +
      place(direction ? 177 : 254, 53, sign, direction === 2 ? 'rotate(180)' : '') +
      label(301, 24, direction === 2 ? '渡口' : '拱门') +
      label(301, 92, direction === 2 ? '拱门' : '渡口')
  )
}

function arch(s: GameState, last: string) {
  const f = s.flags
  const marks = [
    line('M-27 0Q-6-25 16 0Q-6 25-27 0L-36-9V9Z', sky) + dot(6, 0, 2),
    line('M-29 18V6A29 29 0 0 1 29 6V18M-18 18V8A18 18 0 0 1 18 8V18', gold, 3),
    line('M-29 18V6Q-29-17-7-23L-5-16H0', gold, 3) +
      (f.postroadPatch ? line('M0-16H5L7-23Q29-17 29 6V18', gold, 3) : '')
  ]
  const names = ['鸭塘', '九仓', '石拱']
  return ink(
    '投递拓印 · 把牌背和水线同时对齐',
    addresses
      .map((key, i) =>
        place(
          61 + 119 * i,
          36,
          label(0, 53, names[i], s.panel!.point === key ? gold : dim) +
            (!f[key + 'flip']
              ? label(0, 6, '待查', dim)
              : place(
                  0,
                  0,
                  marks[i] +
                    (i > 0 ? label(0, 12, '九') : '') +
                    (f[key + 'hinge'] && i === 2 ? line('M-37 18H37M-30 23H29', sky, 2) : ''),
                  i === 2 && last === 'side' ? 'rotate(-90)' : ''
                ))
        )
      )
      .join(''),
    98
  )
}

function water(s: GameState) {
  const model = s.panel!.point === 'seabedModel'
  const { east, west, air } = levels(model ? s.puzzle.seabedPractice : s.puzzle.seabedStep)
  const clear = model ? s.flags.seabedPracticeClear : s.flags.seabedClear
  const tank = (name: string, i: number) =>
    line('M-35-45V0H35V-45', gold, 3) +
    repeat(i, (n) =>
      line(`M-32 ${-20 * n - 3}v-15Q-14 ${-20 * n - 23} 0 ${-20 * n - 18}t32 0v15Z`, sky, 1, glass)
    ) +
    repeat(2, (n) => line(`M-34 ${-20 * (n + 1)}h10`, gold)) +
    label(0, 21, name + ' ' + i)
  return ink(
    (model ? '模型' : '实物') + ' · 西井' + west + '，东槽' + east + '，余气' + air,
    place(56, 75, tank('西井', west)) +
      place(221, 75, tank('东槽', east)) +
      line('M91 66H186M257 66H303V88M257 47H333V33', '#ad7949', 6) +
      line('M91 66H186M257 66H303V88M257 47H333V33', '#f9d89a', 1) +
      place(138, 65, line('M0-15V13', mint, 5) + dot(0, 0, 4), east ? 'rotate(-37)' : '') +
      label(137, 44, east ? '销斜' : '销直', mint, 14) +
      label(59, 16, model ? '模型余气' : '实物余气', sky) +
      repeat(5, (i) => dot(121 + 27 * i, 11, 7, i < air ? metal : '#152536', i < air ? gold : dim)) +
      label(323, 22, '排海') +
      label(329, 93, '支管', sky, 14) +
      (clear ? line('M296 93Q303 103 310 93', sky, 2) : dot(303, 90, 7, wood, red))
  )
}

function tapes(s: GameState) {
  const f = s.flags,
    p = s.puzzle,
    panel = s.panel!
  const mixing = panel.point === 'seabedTracks'
  const index = mixing || f.seabedOff ? panel.step : f.seabedMore ? 1 : 0
  const under = mixing ? p.seabedUnder || 0 : 0
  const tick = mixing || f.seabedOff ? 0 : p.seabedTick || 0
  const stream = 'M65 0q16-20 36 0h121q17-11 36 0q16-24 42 0' + (index === 1 ? 'q12 11 22-2' : '')
  const tapes = repeat(3, (i) => {
    // 操作沿用从底到顶的顺序，纸带在屏幕上的高度与实物一致。
    const track = mixing ? (2 - i + under) % 3 : i
    const muted = mixing && f['seabedMute' + 'ABC'[track]]
    const beats = index === 1 ? [69, 192] : [69]
    const wave =
      track === 0
        ? index === 2
          ? ''
          : beats.map((x) => place(x, 0, line('M-15 0h7l5-8 4 16 5-17 4 9h12', sky, 2.3))).join('')
        : track === 1
          ? line(stream, mint, 2.4)
          : beats
              .map((x) =>
                place(x, 0, line('M-19-10H19V11H-19Z', red, 1.5, '#532d27') + label(0, 5, '平安', red, 13))
              )
              .join('')
    return place(
      0,
      30 + i * 31,
      label(21, 5, (mixing ? ['上', '中', '底'][i] : '') + '甲乙丙'[track], muted ? dim : gold) +
        line('M43 0H341', '#536c80', 1) +
        (muted ? line('M84-9H301V10H84Z', '#d0ad84', 1, wood) + label(192, 5, '压住', gold, 13) : wave)
    )
  })
  return ink(
    '试杆记录 · ' + ['一敲', '加敲', '拔掉发信杆'][index],
    repeat(5, (i) => label(69 + i * 61, 13, i + 1, i === tick && !mixing && !f.seabedOff ? gold : dim, 13)) +
      tapes,
    108
  )
}

export function specialPage(s: GameState, last: string): Illustration {
  const p = s.panel!,
    f = s.flags
  if (boards.includes(p.point)) return { art: paper(s, false) }
  if (addresses.includes(p.point)) return { art: arch(s, last) }
  if (sluices.includes(p.point) && f[p.point]) return { art: water(s) }
  switch (p.point) {
    case 'outpostWindow':
    case 'outpostYu':
      if (boards.every((key) => f[key])) return { art: paper(s, true) }
      break
    case 'outpostLow':
    case 'outpostMid':
    case 'outpostHigh':
      if (p.step === 1) return { controls: buttons(p.choices, flag) }
      break
    case 'postroadSeat':
      return { art: milepost(s) }
    case 'postroadBridge':
      return { art: postBridge(s) }
    case 'postroadBox':
      if (f.postroadVoice)
        return {
          art: ink(
            '搁板和横栓',
            line('M56 6H298V95H56Z', gold, 1, wood) +
              line('M56 18V39M56 62V82', gold, 8) +
              line('M84 23H312', gold, 6) +
              place(143, 67, line('M-65 0H125', sky, 8), f.postroadBag ? '' : 'rotate(-8)') +
              (f.postroadBag ? line('M96 72H223V89H96Z', gold, 1, metal) : '') +
              place(
                f.postroadFoot ? 97 : 203,
                56,
                repeat(2, (i) => place(i * 30, 0, line('M-9-25H4V-10L15-5V3H-9Z', mint, 1, glass)))
              )
          )
        }
      break
    case 'seabedModel':
      return { art: water(s) }
    case 'seabedPump':
      if (f.seabedPump) return { art: water(s) }
      break
    case 'seabedAside':
      if (p.text.includes('横销') && p.text.includes('余气')) return { art: water(s) }
      break
    case 'seabedTracks':
    case 'seabedLever':
      if (f.seabedTap) return { art: tapes(s) }
      break
  }
  return {}
}
