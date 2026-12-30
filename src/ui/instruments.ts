import type { Choice, GameState } from '../../shared/game'
import { routes } from '../../shared/lands/ridge'
import { esc, icon } from '../ui'
import { groveDiagram } from './grove'
import { badge, buttons, dot, gold, mint } from './etching'
import { groveBells, relayKeys } from './signals'
import { capitalPage } from './capital'
import { saltPage } from './salt'
import { specialPage } from './special'
import { summitPage } from './summit'

export type Illustration = { art?: string; text?: string; controls?: string }
const beats = [1, 2, 3, 4]
const wires = [
  ['pine', '松枝', 'tent'],
  ['wheat', '麦穗', 'herb'],
  ['feather', '羽毛', 'feather']
]

function strip(n: number, send: boolean, show = true, mismatch = false, animate = false) {
  return (
    '<span class="strip">' +
    beats
      .map((beat) => {
        const lit = show && (send ? beat !== n : beat === n)
        const wrong = mismatch && n === beat
        return `<i style="--beat:${beat}" class="${lit ? 'raised' : ''} ${wrong ? 'miss' : ''} ${animate ? 'play' : ''}">
      ${show ? beat : '·'}${lit ? '<span class="sr-only">响</span>' : ''}</i>`
      })
      .join('') +
    '</span>'
  )
}
function bellBoard(s: GameState, last: string): Illustration {
  const p = s.panel!,
    f = s.flags
  const line = (key: string) => p.choices.find((c) => c.id === key)
  if (line('beat1')) {
    const controls = p.choices
      .map(({ id, label }, i) =>
        i === 4
          ? `<button class="btn choice" data-do="choose:${id}">${icon('retry')}${esc(label)}</button>`
          : `<button class="choice beat-key ${last === id ? 'clash' : ''}" data-do="choose:${id}">
      <span class="${i < 3 ? 'raised' : ''}" style="--beat:${i + 1}">${i < 3 ? '响' : '空'}</span>${esc(label)}</button>`
      )
      .join('')
    return { controls, text: p.text.split('\n第 1 格')[0] }
  }
  if (f.ridgeBell) {
    const signal = line('signal')
    return {
      art: `<div class="paired">${signal ? '通行信号' : '两岸接通'}${strip(signal ? 1 : 0, true, true, false, true)}</div>`
    }
  }
  const trials = [2, 3].map((n) => {
    const done = f['ridgeTest' + n]
    const animate = last === 'test' + n
    const records = [2, n, 3].map((answer, i) => {
      const [key] = wires[i]
      const miss = (last === 'overlay' || last === key) && n !== answer
      return strip(answer, false, done === true, miss, animate)
    })
    return `<div class="trial ${animate ? 'selected' : ''}"><button class="choice" data-do="choose:test${n}">
      ${icon(done ? 'retry' : 'bell', 16)} ${esc(line('test' + n)!.label)}${strip(n, true, true, false, animate)}
      </button>${records.join('')}</div>`
  })
  const connectors = wires.map(([key, name, symbol]) => {
    const ch = line(key)
    return ch
      ? `<button data-do="choose:${key}" class="btn choice tiny">${icon(symbol, 16)}${esc(ch.label)}</button>`
      : `<span>${icon(symbol, 16)} ${name}</span>`
  })
  const overlay = line('overlay')
  return {
    text: p.text.split('\n■')[0],
    controls: `<div class="test-bench">${trials.join('')}<div class="contacts"><b>摇铃试线</b>${connectors.join('')}</div></div>
      ${overlay ? '<button class="btn choice tiny" data-do="choose:overlay">' + esc(overlay.label) + '</button>' : ''}`
  }
}
function letters(options: Choice[]) {
  const marks: Record<string, string> = {
    bell: icon('bell', 22),
    wheat:
      '<svg viewBox="0 0 40 26" width="36" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 24L30 3M14 19Q10 9 16 12L16 17 M20 13Q15 4 22 6L22 11 M16 17Q26 20 24 15L20 14 M23 11Q32 14 30 9L27 8 M30 24L9 3M24 18Q30 9 24 12L23 16M20 13Q24 5 18 6L17 11M17 11Q8 14 9 9L12 8"/></svg>',
    dove: icon('feather', 22)
  }
  return options
    .map(({ id, label }) =>
      marks[id]
        ? `<button class="choice mail" data-do="choose:${id}"><i>${marks[id]}</i>${esc(label)}</button>`
        : `<button class="choice btn" data-do="choose:${id}">${icon('eye')}${esc(label)}</button>`
    )
    .join('')
}
function ship(east: boolean, slant: boolean, bowLight: boolean, lit: boolean) {
  const litEnd = east === bowLight
  const end = (right: boolean) => {
    const on = lit && right === litEnd
    const mark = right === east ? '首' : '尾'
    return `<g transform="translate(${right ? 121 : 19} 39)"><path d="M0 0V12" stroke="#ffdfa5" stroke-width="2"/>
    <circle r="6" fill="${on ? '#ffdc82' : '#112e43'}" stroke="${on ? '#fff6c5' : '#67869a'}"/>
    <text y="-11" text-anchor="middle" font-size="13" fill="${on ? '#ffdc82' : '#bdd3e0'}">${mark}</text></g>`
  }
  return `<svg viewBox="0 0 140 76" role="img" aria-label="${slant ? '斜帆' : '直帆'}朝${east ? '东' : '西'}${lit ? (bowLight ? '，首灯亮' : '，尾灯亮') : ''}">
    <path d="M0 66Q15 61 32 66T66 66T96 66T140 66M30 73H110" stroke="#6bb9cc" fill="none"/>
    <g transform="${east ? '' : 'translate(140 0) scale(-1 1)'}">
    <path d="M69 5V58" stroke="#d0b081" stroke-width="3"/>
    <path d="${slant ? 'M70 9L106 40H70ZM64 15L37 39H64Z' : 'M40 11Q70 15 99 11L103 39Q72 42 38 39Z'}" fill="${slant ? '#ca8466' : '#bcd7c5'}" stroke="#fbe8b8"/>
    <path d="M12 48L82 50L134 45Q127 57 108 62H29L15 58Z" stroke="#e7ca88" fill="#804a37"/>
    <path d="M22 54L123 52" stroke="#d59a60"/></g>${end(false)}${end(true)}</svg>`
}
function boats(s: GameState) {
  const f = s.flags
  const left = s.puzzle.harborWindow === 1
  const replay = s.panel?.choices[0]?.id
  const pair = (
    turned: boolean,
    lit: boolean
  ) => `<div class="fleet"><span>${turned ? '掉头后' : '初见'}</span>
    ${ship(!turned, true, !left, lit)}${ship(turned, false, turned ? !left : left, lit)}</div>`
  return `<div class="boats"><div class="fleet"><span>窗口</span><strong>${left ? '◆ ' : ''}西礁 · 斜帆</strong><strong>${!left ? '◆ ' : ''}东槽 · 直帆</strong></div>
    ${replay === 'compare' ? '' : pair(false, true)}${f.harborTurn && replay !== 'second' ? pair(true, !!f.harborAgain) : ''}</div>`
}
const symbols = ['star', 'moon', 'sun']
function symbolKey(point: string, id: string) {
  const n = Number(id)
  if (point === 'organ') return icon(symbols[n])
  if (point === 'star') {
    const tint = ['#55adff', '#ffbd41', '#e5ebf2'][n]
    return badge(
      dot(20, 20, 15, 'none', tint) +
        '<path d="M20 8L23 17 32 20 23 23 20 32 17 23 8 20 17 17Z" fill="' +
        tint +
        '"/>',
      tint
    )
  }
  if (point === 'echo')
    return n
      ? badge('<path d="M5 20H35" stroke-width="6"/>', '#bbcfff')
      : badge(dot(20, 20, 5, '#85ffea', '#85ffea'))
  const signs = [
    'M6 35L25 15M11 29Q7 10 34 6Q33 35 11 29ZM19 21V15M15 25H22',
    'M20 25C2 33 2 18 12 17C1 4 19 2 20 11C23 1 39 5 29 17C42 19 35 33 20 25ZM16 18A4 4 0 1 0 24 18A4 4 0 1 0 16 18M20 25V37',
    'M29 6Q35 31 15 33C-1 28 7 8 29 6ZM11 26Q14 16 24 14'
  ]
  return badge('<path d="' + signs[n] + '"/>', [mint, '#ff9f82', gold][n])
}
export function instrument(s: GameState, last: string): Illustration {
  const p = s.panel!,
    n = s.puzzle,
    f = s.flags
  const has = (key: string) => p.choices.some((c) => c.id === key)
  const point = p.point
  if (point === 'ridgeBell') return bellBoard(s, last)
  if (has('gap1') && ['harborLens', 'harborDock', 'groveRelay', 'saltRelay', 'summitRecords'].includes(point))
    return relayKeys(s, last)
  if (p.choices.some((c) => c.label.startsWith('确认')) && has('back')) {
    const lock = point.startsWith('capital') && has('leave')
    return {
      text: p.text + (lock ? '\n吃过归家的早饭后，才能再换冒险。' : ''),
      controls: p.choices
        .map(
          ({ id, label }) =>
            `<button class="choice btn ${id === 'back' ? '' : 'irrevocable'}" data-do="choose:${id}">${icon(id === 'back' ? 'back' : 'lock', 17)}${esc(label)}</button>`
        )
        .join('')
    }
  }
  if (point === 'groveRelay' || point === 'groveCurtain') return { art: groveBells(s) }
  if (point.startsWith('salt')) return saltPage(s, last)
  if (point.startsWith('capital')) return { art: capitalPage(s) }
  if (point.startsWith('summit')) return summitPage(s)
  if (/^(outpost|postroad|seabed)/.test(point)) return specialPage(s, last)
  if (point.startsWith('grove')) return { art: groveDiagram(s, last) }
  if (point === 'ridgeBreakfast' && has('sack')) return { controls: letters(p.choices) }
  if (point === 'ridgeFork')
    return {
      controls: p.choices
        .map(({ id, label }) => {
          const i = routes.findIndex((r) => r.map === id)
          return `<button class="btn choice" data-do="choose:${id}">${icon(n.ridgeRoute === i + 1 ? 'check' : 'compass')}${routes[i].path} · ${esc(label)}</button>`
        })
        .join('')
    }
  if (point === 'ridgeSeat' && has('morning'))
    return {
      art: `<div class="tickets"><span>禾婶</span><b>早${p.step === 1 ? ' ✓' : ''}</b><b>午${p.step === 2 ? ' ✓' : ''}</b><i>—</i><span>石伯</span><i>—</i><b>午</b><b>晚</b></div>`
    }
  if (point === 'ridgeTrace') return { art: '<div class="record"><i></i><i></i><i></i></div>' }
  if (point === 'harborDike' && has('spring'))
    return {
      art: `<div class="paired">岸灯 ${strip(n.harborGap, true)} 两船 ${strip(n.harborGap, false)}</div>`
    }
  if (
    n.harborWindow &&
    (point === 'harborFlag' ||
      (point === 'harborAside' && p.text.includes('左西右东')) ||
      (['harborWest', 'harborEast'].includes(point) && has('open')))
  )
    return { art: boats(s), text: p.text.replace(/(斜帆|直帆)朝([东西]) · ([首尾])/g, '$1$2·$3') }
  if (point === 'harborCage' && has('balance')) {
    const load = n.harborWeights || 0
    return {
      art: `<div class="scales" style="--angle:${(load - 3) * 3}deg"><span>吊笼 3</span><i></i><span>砝码 ${load}</span></div>`
    }
  }
  if (point === 'score')
    return {
      art: `<div class="pipes">${[0, 1, 1, 0, 2].map((i) => `<span class="${i === 2 && !s.journey?.score ? 'still' : ''}">${icon(symbols[i])}</span>`).join('')}</div>`
    }
  if (p.kind !== 'puzzle') return {}
  if (point === 'sluice')
    return {
      art: `<div class="water-level">${Array.from({ length: 6 }, (_, i) => `<span class="${i < (n.sluice || 0) ? 'full' : ''}">${i + 1}</span>`).join('')}</div>`
    }
  if (point === 'wheel')
    return {
      art: `<div class="wheel">${icon('star', 15)}<i style="rotate:${(n.wheel ?? 4) * 45}deg"></i></div>`
    }
  if (['organ', 'star', 'seal', 'echo'].includes(point))
    return { controls: buttons(p.choices, (id) => symbolKey(point, id)) }
  return {}
}
