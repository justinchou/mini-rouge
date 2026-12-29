import type { GameState } from '../../shared/game'
import { REGIONS, type Region } from '../../shared/journey'
import { esc, icon } from '../ui'
import type { Illustration } from './instruments'
import { dot, gold, ink, label, line, mint, place, red, repeat } from './etching'

export const message = {
  harbor: ['开', '空', '半窗', '开'],
  grove: ['高', '低', '空', '低'],
  salt: ['紧', '松', '紧', '空']
}
export const answer = { harbor: '半窗剪影', grove: '低铃软环', salt: '东南针痕' }

// 起手时只显示对方的动作。收到第一棒以后才有带凹槽的四格拓片。
export function relayKeys(s: GameState, last: string): Illustration {
  const first = s.journey?.relays[0]
  const shown = first
    ? message[first]
    : s.map === 'grove'
      ? ['高索', '低索', '换手', '低索']
      : ['开窗', '系巾', '半窗', '开窗']
  const controls = s
    .panel!.choices.map(({ id, label }, i) => {
      if (id === 'replay')
        return `<button class="choice btn" data-do="choose:replay">${icon('retry')}${esc(label)}</button>`
      return `<button class="choice beat-key ${last === id ? 'clash' : ''}" data-do="choose:${id}">
      <span class="${shown[i] === '空' ? '' : 'raised'}" style="--beat:${i + 1}">${shown[i]}</span>${esc(label)}</button>`
    })
    .join('')
  return { controls }
}

export function relayTrack(first: Region, second?: Region, fault = '', count = 4) {
  const gap = REGIONS.indexOf(first) + 1
  const content = message[first]
  const row = (title: string, y: number, records: string[], tint: string) =>
    label(42, y + 5, title, tint) +
    repeat(4, (i) => {
      const text = records[i]
      const x = 113 + i * 68
      const raised = text && text !== '空'
      return (
        `<rect x="${x - 30}" y="${y - 13}" width="60" height="26" rx="4" stroke="${raised ? tint : '#668195'}" fill="${raised ? tint : '#0b182a'}"/>` +
        label(x, y + 5, text || '·', raised ? '#172230' : '#d1e3f2', 14)
      )
    })
  let art = repeat(4, (i) => label(113 + 68 * i, 15, i + 1))
  art += row('第一棒', 35, content.slice(0, count), gold)
  if (second) {
    const reply = ['', '', '', '']
    reply[gap] = answer[second]
    art += row('第二棒', 65, reply, mint)
  }
  if (fault) {
    const label = fault === 'summitWest' ? '问讯前' : fault === 'summitNorth' ? '两棒间' : '旧齿模'
    const copy =
      fault === 'summitNorth'
        ? content
        : fault === 'summitWest'
          ? ['响', '', '', '']
          : content.map((c) => (c === '空' ? '响' : c))
    art += row(label, 95, copy, red)
  }
  return ink('接力拓片 · ' + content.slice(0, count).join('、'), art, fault ? 112 : second ? 83 : 54)
}

export function groveBells(s: GameState) {
  const f = s.flags
  if (!f.relayGroveLoose || f.relayGroveBattle) return ''
  const rows = [
    [true, false, true],
    [true, false, false],
    [false, false, true]
  ]
  const names = ['松手', '横帘', '掀帘按叶']
  if (f.relayGroveGrip) {
    rows.push([!f.relayGroveLink, true])
    names.push('人手握绳')
  }
  const n = f.relayGroveTest ? rows.length : f.relayGroveScreen ? 2 : 1
  const heads = ['扁叶', '长果', '鸟尾'].map((name, i) => label(116 + i * 97, 15, name)).join('')
  return ink(
    '树顶三铃 · 波纹代表铃响',
    heads +
      repeat(
        n,
        (i) =>
          label(46, 40 + 24 * i, names[i]) +
          repeat(rows[i].length, (k) =>
            place(
              116 + 97 * k,
              35 + 24 * i,
              rows[i][k]
                ? line('M-31 0h14l4-6 6 12 6-17 5 21 6-16 5 6h16', mint) + dot(0, 0, 3)
                : line('M-31 0H31', '#899cac', 1.5)
            )
          )
      ),
    28 + n * 24
  )
}
