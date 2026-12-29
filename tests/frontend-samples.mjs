import { advance, initialAccount } from '../server/engine.ts'
import { Route, chapterOne, ridge, district, capital, conclude, investigate, relay } from './route-play.ts'

// 在完整引擎路线的操作边界留存按键前的状态。分岔各自从同一存档继续。
export function samples() {
  const panels = new Map(),
    states = new Map(),
    locks = new Map()
  const select = [
    'saltMap:middle',
    'saltJi:view',
    'saltPoles:long',
    'saltHook:confirmStation',
    'saltWind:start',
    'saltLiang:chop',
    'capitalWell:col3',
    'capitalPeaks:both',
    'capitalDesk:confirmFerry',
    'capitalFerry:leave',
    'summitModel:plank',
    'summitTides:t3',
    'summitDrill:try',
    'outpostWindow:stack',
    'postroadBridge:lay',
    'seabedModel:side',
    'seabedTracks:a',
    'summitRecords:gap2',
    'summitAnswer:wait',
    'groveRelay:gap2'
  ]
  function walk(route) {
    const s = initialAccount()
    let last = ''
    for (const action of route.actions) {
      const p = s.panel
      if (s.battle?.id === 'summitTide' && !states.has('battle')) states.set('battle', structuredClone(s))
      const name = p?.point + ':' + (action.id || action.type)
      if (select.includes(name) && !states.has(name)) states.set(name, structuredClone(s))
      if (p && (p.choices.length || p.point === 'seabedAside')) {
        const key = [p.point, p.text, p.step, ...p.choices.map((c) => c.id)].join('/')
        if (!panels.has(key)) {
          const { legacy, ...world } = s
          panels.set(key, [structuredClone(world), last])
        }
      }
      const condition = s.flags.creating
        ? '创建'
        : s.journey?.ending
          ? '后日谈'
          : s.journey?.finale
            ? (s.legacy.endings.length ? '重玩' : '首通') + (s.battle ? '战斗' : p ? '对白' : '山道')
            : (s.flags.dawn ? '次日' : '首章') + (s.battle ? '战斗' : p ? '对白' : '走动')
      if (!locks.has(condition)) locks.set(condition, structuredClone(s))
      advance(s, action)
      last = action.type === 'choose' ? action.id : ''
    }
    locks.set('后日谈', s)
  }
  const start = new Route()
  chapterOne(start)
  const sunrise = structuredClone(start.state)
  ridge(start, true)
  district(start, 'harbor')
  district(start, 'salt')
  district(start, 'grove')
  for (const core of ['ferry', 'relay']) {
    const main = start.fork()
    capital(main, core)
    for (const story of ['watch', core === 'ferry' ? 'road' : 'tide']) {
      const completed = main.fork()
      conclude(completed, story)
      walk(completed)
      if (story === 'road') states.set('road', structuredClone(completed.state))
      if (story === 'watch' && core === 'relay') continue
      const order =
        story === 'watch'
          ? ['harbor', 'grove', 'salt']
          : story === 'road'
            ? ['grove', 'salt', 'harbor']
            : ['salt', 'harbor', 'grove']
      completed.act({ type: 'replay', node: 'finale', story })
      investigate(completed)
      relay(completed, order[0])
      for (const next of order.slice(1)) {
        const ending = completed.fork()
        relay(ending, next)
        conclude(ending, 'chorus')
        walk(ending)
      }
    }
  }
  return { sunrise, panels: [...panels.values()], states, locks }
}
