import type { GameState } from '../../shared/game'
import { homes, sites } from '../../shared/lands/salt'
import {
  badge,
  buttons,
  dim,
  dot,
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
import { relayTrack } from './signals'

const signs: Record<string, string> = {
  锅: 'M6 16H34Q33 32 20 32T6 16M2 17H38M9 12Q20 4 31 12ZM18 6h4',
  蹄: 'M8 9C-5 44 45 44 32 6L25 8C34 32 6 32 15 8L9 6ZM10 15v2m2 6 2 2m6 3h1m6-5 2-2m1-7v2',
  针: 'M5 36L24 6C30 0 33 8 28 12ZM24 11l3-4M34 22C18 28 17 11 26 9S43 9 35 17',
  灯: 'M18 4h4M9 9H31M9 30H31M20 10v19M16 10C11 22 15 24 16 29M24 10Q29 20 24 29M11 10Q1 19 11 29H29Q39 19 29 10ZM20 30v6',
  果: 'M19 11C12 11 15 18 9 22C-4 37 45 42 32 22C25 17 29 10 19 11ZM19 11Q20 7 25 3M19 10Q11 12 9 4Q18 4 19 10ZM13 26L15 24',
  轮: 'M5 20A15 15 0 1 0 35 20A15 15 0 1 0 5 20M16 20A4 4 0 1 0 24 20A4 4 0 1 0 16 20M5 20H16M24 20H35M20 5V16M20 24V35M10 10L17 17M23 23L30 30M10 30L17 23M23 17L30 10'
}

function campKnots() {
  return ink(
    '发水总绳 · 每户一个大结，每人一个小结',
    [...'锅蹄针灯果轮']
      .map((mark, i) =>
        place(
          6 + (i % 3) * 118,
          17 + Math.floor(i / 3) * 32,
          label(10, 5, mark) +
            line('M24 0H111', '#c19a6e', 3) +
            dot(37, 0, 9) +
            repeat([2, 4, 2, 3, 2, 3][i], (k) => dot(56 + k * 15, 0, 4))
        )
      )
      .join('') +
      label(102, 86, '灰蓝织边', sky) +
      line('M145 81H259', sky, 3) +
      dot(170, 81, 9) +
      dot(191, 81, 4) +
      dot(206, 81, 4) +
      line('M240 72l22 4-7 6 7 4-22 5Z', sky, 1, glass),
    98
  )
}

function footprints(s: GameState) {
  const f = s.flags
  return ink(
    '三地拓片 · 查看灶心和六道桩孔',
    sites
      .map((key, i) => {
        const stamp = f[key + 'Print'],
          seen = f[key + 'Ash']
        const rim = line('M-51 4l5-4H42L51 9V70L44 78H-42L-51 72Z', '#bd986b', 1, '#e9d4a7')
        const holes = [
          [-33, 17],
          [-2, 12],
          [30, 19],
          [30, 53],
          [-2, 61],
          [-33, 54]
        ]
          .map(([x, y], k) =>
            place(
              x,
              y,
              i && (k === 2 || k === 3)
                ? line('M-9 0H9', '#6c391f', 6) + line('M-9 3H9', '#a67646', 1.5)
                : dot(0, 0, 5, '#5a3f30', '#a37452')
            )
          )
          .join('')
        const middle =
          i === 2
            ? line('M-15 1L-7-11 9-8 12 3 3 11-12 8Z M-7-11L-3 3 9-8M-3 3L3 11', '#524138', 1, '#726c6e')
            : dot(0, 0, 12, '#ae855e', '#614630') +
              dot(1, -1, 8, '#433527', '#695137') +
              line(i === 0 ? 'M-22-6V7L-17 11' : 'M-22-6V2', '#73523c', 6)
        return place(
          i * 118 + 62,
          3,
          rim +
            (seen ? place(-3, 36, middle) : label(-3, 42, f[key + 'Dust'] ? '？' : '灰', '#694a35')) +
            (stamp ? holes : '') +
            label(0, 96, ['西地', '中地', '东地'][i])
        )
      })
      .join('')
  )
}

function poles(s: GameState, wrong: boolean) {
  const f = s.flags
  const shafts = [2, 1]
    .map((n, i) => {
      const z = i ? 274 : 86
      if (i === 0 && !f.saltWall) return label(z, 75, '西槽待查', dim)
      const above = f.saltLevel ? 2 : wrong ? (i ? 3 : 1) : 0
      return place(
        z,
        56,
        line(`M-21 0V${15 * n}H21V0`, '#e4ba75', 3, '#0a1b29') +
          repeat(above ? above + n : n, (k) =>
            line(`M-10 ${n * 15 - k * 15 - 1}v-13H10v13Z`, above ? gold : dim, 1, above ? wood : 'none')
          ) +
          label(0, n * 15 + 16, i ? '东 · 一段' : '西 · 两段')
      )
    })
    .join('')
  const middle = f.saltLevel
    ? line('M52 26H308', gold, 5) + label(180, 18, '各露两段', mint)
    : wrong
      ? line('M86 41L274 11', red, 3) + label(180, 64, '滑落', red)
      : repeat(2, (i) =>
          place(
            160 + i * 41,
            74,
            repeat(i + 3, (k) => line(`M-9 ${-k * 15}v-13H9v13Z`, gold, 1, wood)) + label(0, 21, 3 + i)
          )
        )
  return ink(
    '垫石槽与脊杆 · 每道刻线一段',
    line('M20 56H65M107 56H140M220 56H253M295 56H340', dim, 3) + shafts + middle
  )
}

function wind(s: GameState) {
  const p = s.puzzle,
    f = s.flags,
    id = s.panel!.point
  const practice = id === 'saltPractice',
    needle = id === 'saltNeedle',
    relay = id === 'saltRelay'
  const heading = relay ? 90 : practice ? [0, 0, 90, -90][p.saltGust] : 0
  const cloth =
    line('M-6-6Q12-16 22-9L40-6 31 0 40 7Q10-1-6 6Z', '#ffcf99', 1, '#b95343') + line('M-3-5L-3 4')
  const vane = line('M-33 0L27-5 38 0 27 5Z', mint, 1, glass)
  const stakes = [
    [-66, 0],
    [0, -37],
    [0, 37]
  ]
    .map(([x, y], i) => {
      const locked = practice && (f.saltPress || f.saltTrial) && p.saltGust === i + 1
      return (
        dot(x, y, 6, locked ? mint : wood, locked ? mint : gold) +
        (locked ? line(`M${x - 4} ${y}l3 4 6-8`, '#162b3e') : '')
      )
    })
    .join('')
  const rig = relay
    ? repeat(p.relaySaltCloth || 0, (i) =>
        place(
          [0, 0, 55][i],
          [-37, 37, 30][i],
          line('M-13-6H13L10 7H-10Z', mint, 2, glass) + (i === 2 ? dot(0, 0, 3, '#142739') : '')
        )
      )
    : ''
  const part =
    needle && f.saltVane
      ? place(0, 0, vane, f.saltScreen ? 'rotate(45)' : '')
      : place(0, 0, cloth, `rotate(${heading})`)
  return ink(
    '上北下南，左西右东',
    place(
      175,
      56,
      line('M-66 0L0-37 66 0 0 37Z M0-39V39M-72 0H70', '#926e51', 1) +
        label(-96, 6, practice ? '西背' : '西') +
        label(96, 6, '东') +
        label(-27, -36, '北') +
        label(-27, 42, '南') +
        (needle || relay ? label(83, 39, '东南', sky) : '') +
        stakes +
        rig +
        part +
        dot(0, 0, 4)
    ),
    110
  )
}

const bowl =
  line('M-30-8H30Q24 16 0 16T-30-8Z', '#f7dec1', 1, glass) + line('M-15 16H15M-28-2H28', '#f7dec1', 3)
const mug =
  line('M-14-14H14L12 14H-12Z', gold, 1.5, wood) + line('M-13-9H13M-12 9H12M-6-10V9M6-10V9', gold, 1)
const handle = line('M14-8Q31-10 23 2Q18 9 14 8', gold, 4)
const jug = line(
  'M-12-7Q-33 15-10 18H11Q27 16 14-3L25-17 10-10H-12ZM-13-6Q-30-18-25 5M-6-13H7',
  mint,
  2,
  glass
)

function family(s: GameState, last: string) {
  const p = s.puzzle,
    f = s.flags
  if (s.panel!.point === 'saltTickets') {
    const girl = p.saltSeat === 1 ? 111 : 244,
      dad = 355 - girl
    const hand = p.saltHand === 1 ? 1 : -1
    const seats = [111, 244]
      .map((x) =>
        place(
          x,
          36,
          line('M-48-23Q0-30 48-23V23H-48Z M-52 28H52', '#c39868', 2, wood) +
            label(0, 48, p.saltSeat ? (x === girl ? '小霁' : '老梁') : x === 111 ? '左座' : '右座')
        )
      )
      .join('')
    return ink(
      '看雪邮车 · 左窗右走道',
      label(20, 42, '窗', sky) +
        label(332, 42, '走道', sky) +
        seats +
        (p.saltSeat
          ? place(
              girl,
              36,
              dot(0, 0, 13, '#ebbc8f') + line('M-14-3Q0-28 14-3L4-6 0-2Z', '#643625', 2, '#432d2f')
            ) +
            dot(dad, 36, 16, '#e7b98d') +
            line(`M${dad - 20} 28h40m-34-2v-9h26v9`, gold, 3, wood)
          : '') +
        (p.saltHand
          ? place(dad - hand * 33, 36, mug + handle, 'scale(.68)') +
            place(dad + hand * 33, 36, jug, 'scale(.65)')
          : ''),
      91
    )
  }
  if (s.panel!.point === 'saltCases') {
    const cup = (i: number) => f['saltCup' + i]
    return ink(
      '行李中的三只杯',
      place(58, 42, line('M-25-19H25V21H-25Z M-34-19H34', sky, 2, '#537787')) +
        place(
          180,
          42,
          line('M-18-21H18L11 19H-11Z', gold, 1, '#f5e6c6') +
            (cup(1) ? line('M10-20L6-10 13-3 5 4 7 12', '#7b3632') : '')
        ) +
        place(302, 42, mug + (cup(2) ? place(0, 0, handle, 'scale(-1 1)') : '')) +
        repeat(3, (i) => label(58 + 122 * i, 87, ['铁杯', '瓷杯', '木杯'][i] + (cup(i) ? ' · 已查' : ''))),
      95
    )
  }
  const facing = !p.saltView || f.saltTurn
  const sign = facing ? -1 : 1
  const turned = f.saltTurn ? -sign : sign
  const distance = f.saltTurn || last === 'right' ? 50 : 0
  return ink(
    facing ? '迎面看小霁 · 画面左边是右手和碗' : '小霁视角 · 左手空着，右手有碗',
    line('M34 8H326L345 72H15Z', '#c39561', 2, wood) +
      place(180 + sign * 100, 39, bowl + label(0, 57, '她的右手 · 碗')) +
      place(
        180 - sign * 100,
        39,
        line('M-24 7Q0 22 24 7L17 0 3 5 6-2Q-1-6-16 2Z', '#e8bc95', 2, '#b48165') +
          label(0, 57, f.saltTurn ? '她的左手 · 杯' : '她的左手 · 空')
      ) +
      place(180 + turned * distance, 39, mug + place(0, 0, handle, `scale(${turned} 1)`))
  )
}

export function saltPage(s: GameState, last: string): Illustration {
  const p = s.panel!,
    f = s.flags
  if (homes.includes(p.point))
    return { controls: buttons(p.choices, (id) => badge(`<path d="${signs[id]}"/>`)) }
  switch (p.point) {
    case 'saltRope':
      if (f.saltPulled && !f.saltCount) return { art: campKnots() }
      break
    case 'saltSignal':
      if (f.saltLow || f.saltHigh)
        return {
          art: ink(
            '灯坡两次反光',
            ['发问', '坡顶', '坡西', '东边低处']
              .map((v, i) =>
                place(
                  45 + 90 * i,
                  20,
                  label(0, 0, v) +
                    [f.saltLow, f.saltHigh]
                      .map((seen, k) =>
                        repeat(2, (n) =>
                          place(
                            34 * n - 17,
                            26 + 32 * k,
                            !seen
                              ? label(0, 4, '·', dim)
                              : n === k && i === 3
                                ? dot(0, 0, 11, 'none', dim)
                                : dot(0, 0, 12) + label(0, 5, n === k ? '低' : '高', '#422919')
                          )
                        )
                      )
                      .join('')
                )
              )
              .join(''),
            96
          )
        }
      break
    case 'saltMap':
      return { art: footprints(s) }
    case 'saltPoles':
      if (f.saltStone) return { art: poles(s, last === 'short') }
      break
    case 'saltDitch':
      return {
        art: ink(
          '盐珠试沟',
          repeat(3, (i) => {
            const j = i + 1,
              seen = f['saltBall' + j],
              blocked = f['saltBlock' + j]
            return place(
              0,
              19 + i * 34,
              label(28, 5, '沟' + j) +
                line('M58-5H120Q134-5 151 1T197 4L255-3', seen ? sky : dim, 3) +
                (seen ? dot(251, -3, 5) : '') +
                (blocked ? line('M143-7l14 14m-14 0 14-14', red, 5) : '') +
                label(308, 5, seen ? ['睡垫', '饮水井', '废水坑'][i] : '待查', seen ? gold : dim)
            )
          })
        )
      }
    case 'saltDoor':
      if (!p.choices.some((c) => c.id === 'east')) break
      return { art: wind(s) }
    case 'saltRelay':
      if (f.relaySaltHook && !s.journey?.relays.length)
        return { art: relayTrack('salt', undefined, '', s.puzzle.relaySaltBeat || 0) }
      if (f.relaySaltEcho || p.choices[0]?.id === 'plant') break
      return { art: wind(s) }
    case 'saltPractice':
    case 'saltNeedle':
      return { art: wind(s) }
    case 'saltJi':
      if (!p.choices.some((c) => c.id === 'view' || c.id === 'hat')) break
      return { art: family(s, last) }
    case 'saltCases':
    case 'saltTickets':
      return { art: family(s, last) }
  }
  return {}
}
