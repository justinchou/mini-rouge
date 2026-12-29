import type { GameState } from '../../shared/game'
import { REGIONS } from '../../shared/journey'
import { guides, leaders } from '../../shared/lands/summit'
import { esc } from '../ui'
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
import { relayTrack } from './signals'

function shifts(s: GameState) {
  const used = String(s.puzzle.summitDrill || '')
  return ink(
    '轮班练习 · 按点选顺序试站',
    repeat(4, (i) => {
      const member = s.party[Number(used[i]) - 1]
      return place(
        48 + i * 88,
        28,
        dot(0, 0, 21, member ? metal : '#132739', member ? gold : dim) +
          label(0, 7, '一二三四'[i], member ? '#33251e' : dim, 18) +
          label(0, 46, member?.job || '待命', member ? gold : dim)
      )
    }),
    86
  )
}

function handover(s: GameState) {
  const hand = line(
    'M-12 9L-22-8Q-21-15-14-9L-10-5V-22Q-8-27-4-22V-8-27Q0-31 3-27V-8-22Q7-27 10-22V-5-16Q15-20 17-16V6L9 20H-7Z',
    gold,
    1,
    metal
  )
  const name = leaders[REGIONS[s.puzzle.summitLeader - 1]]
  return ink(
    '交接铜门内外的手印',
    repeat(2, (i) => {
      const lit = i === 0 || s.puzzle.summitRelease === 2
      return place(
        96 + i * 168,
        39,
        dot(0, 0, 35, lit ? wood : '#162f45', lit ? gold : dim) +
          `<g opacity="${lit ? 1 : 0.25}">${hand}</g>` +
          label(0, 57, i ? '门内 · ' + name : '门外', lit ? gold : dim)
      )
    })
  )
}

function boats(s: GameState) {
  return ink(
    '比较船底吃水与担架扣',
    ['seat', 'beam', 'empty']
      .map((key, i) => {
        const seen = s.flags['summitHull' + key]
        const hull =
          line('M-46-11H46L34 6H-32Z', gold, 1, wood) +
          (i === 1
            ? line('M-46-16H46', gold, 6)
            : i === 0
              ? dot(-20, -14, 5, 'none') +
                dot(20, -14, 5, 'none') +
                line('M-27-15V-26Q0-44 27-26V-15', mint, 2)
              : '')
        return place(
          60 + i * 120,
          50,
          line('M-55 0H55', sky, 1) +
            line('M-55 16H55', '#c7a879', 3) +
            (seen ? place(0, [0, 13, -3][i], hull) : label(0, -6, '待查', dim)) +
            label(0, 43, ['坐人船', '梁船', '空艇'][i])
        )
      })
      .join('')
  )
}

function model(s: GameState) {
  const n = s.puzzle.summitModel || 0
  const span = n > 1 ? line('M109 39H237', gold, 6) : ''
  const pile = n > 0 ? line('M66 39V87M83 39V87', gold, 7) + line('M30 38H111', gold, 6) : ''
  const ramp =
    s.flags.summitFixed || n === 3
      ? line('M238 40L322 53', gold, 6) +
        (n === 3 ? dot(238, 40, 7, metal) : line('M234 34l8 11m0-11-8 11', red, 4))
      : ''
  return ink(
    '河谷模型 · 西岸、桥墩和潮线',
    label(58, 17, '西岸软泥') +
      label(172, 17, '深水') +
      label(298, 17, '东岸潮线') +
      line('M3 65Q36 54 71 67T144 66T235 69T324 69L357 72V99H3Z', sky, 1, glass) +
      line('M2 52H34L49 68H97L104 98H2Z', '#b99478', 1, wood) +
      line('M106 97V45H122V97M219 97V45H235V97', '#89654b', 2, '#785953') +
      line('M106 44H122M219 44H235', '#faf4db', 3) +
      line('M282 53H353L344 65H298Z', gold, 1.5, wood) +
      line('M345 30V87M335 52H350M335 70H350', mint, 2.5) +
      pile +
      span +
      ramp
  )
}

function tides(s: GameState) {
  const cols = repeat(6, (k) => {
    const n = k + 1,
      safe = s.flags['summitTidet' + n]
    const deep = n > 1 && n < 6,
      exposed = n > 2
    const ship = line('M-13-8H13L7-1H-7Z', gold, 1, wood) + line('M0-9V-15L8-9', gold, 1, metal)
    const gate = line('M-11 4V-13H11V4', gold, 3)
    const wave = line('M-16 0Q-9-4 0 0T16 0V8H-16Z', sky, 1, glass)
    return place(
      96 + 45 * k,
      0,
      label(0, 14, n, safe ? mint : gold) +
        place(0, 39, deep ? ship + wave : line('M-16 4H16', '#dca86f', 6) + ship) +
        place(0, 71, gate + place(0, exposed ? 0 : -14, wave, exposed ? '' : 'scale(1 2.4)')) +
        (safe ? line('M-8 91l6 6 11-10', mint, 3) : line('M-8 94H8', dim, 1))
    )
  })
  return ink(
    '六格潮板 · 看上游船底和下游门楣，打勾为已试过的格子',
    label(35, 38, '上游') + label(35, 71, '下游') + label(35, 99, '试船') + cols
  )
}

function guide(s: GameState) {
  const team = guides(s)
  return ink(
    '接应顺序',
    team
      .map((r, i) => {
        const complete = s.flags['summitGuide' + (i + 1)]
        return place(
          180 + 108 * (i - (team.length - 1) / 2),
          31,
          (i === 0 ? '' : line('M-88 0H-21', complete ? mint : dim, 2)) +
            dot(0, 0, 19, complete ? metal : '#152f45') +
            label(0, 6, i + 1, complete ? '#342416' : gold) +
            label(0, 46, leaders[r])
        )
      })
      .join(''),
    85
  )
}

export function summitPage(s: GameState): Illustration {
  const p = s.panel!,
    f = s.flags
  const [a, b] = s.journey!.relays
  switch (p.point) {
    case 'summitDrill':
      return { art: shifts(s) }
    case 'summitHull':
      return { art: boats(s) }
    case 'summitFlag':
      if (!p.step) return { controls: buttons(p.choices, (key) => flag(key === 'one' ? 'short' : 'double')) }
      break
    case 'summitRelease':
      if (s.puzzle.summitLeader) return { art: handover(s) }
      break
    case 'summitModel':
      return { art: model(s) }
    case 'summitTides':
      return {
        art: tides(s),
        controls: p.choices
          .map(
            ({ id, label }) =>
              `<button class="choice btn tide-key" data-do="choose:${id}">${esc(label)}</button>`
          )
          .join('')
      }
    case 'summitRecords':
      if (p.step === 2) return { art: relayTrack(a) }
      break
    case 'summitWest':
    case 'summitNorth':
    case 'summitEast':
      if (p.step === 1) return { art: relayTrack(a, b, p.point) }
      break
    case 'summitMirrors':
    case 'summitHeads':
      return { art: relayTrack(a, p.step >= 2 ? b : undefined) }
    case 'summitAnswer':
      if (!f.chorusSent) return { art: relayTrack(a, b) }
      break
    case 'summitGuide1':
    case 'summitGuide2':
    case 'summitGuide3':
      return { art: guide(s) }
  }
  return {}
}
