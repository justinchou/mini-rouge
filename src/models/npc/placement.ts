import { visible, type Pos, type GameState } from '../../../shared/game'
import { guests, guides, posts } from '../../../shared/lands/summit'
import { support } from '../../../shared/combat'
import { REGIONS } from '../../../shared/journey'
import type { Persona } from './cast'

const helpers = { harbor: 'harborLan', grove: 'groveQing', salt: 'saltShuo' } as const
type Mark = Pos & { id: string }
export type NpcPlace = Mark & {
  variant: Persona
  point?: string
  y: number
  scale: number
  yaw?: number
  anchor?: string
  move: string
}
export function npcCast(s: GameState, points: readonly Mark[]): NpcPlace[] {
  const f = s.flags,
    panel = s.panel?.point,
    j = s.journey,
    choice = j?.choices,
    battle = s.battle
  const result: NpcPlace[] = []
  function at(variant: Persona, x: number, z: number, options: Partial<NpcPlace> = {}) {
    const talking = panel === (options.point ?? variant)
    result.push({
      id: variant,
      variant,
      x,
      y: 0,
      z,
      scale: 0.93,
      move: talking ? 'Talk' : 'Idle',
      ...options
    })
  }
  function mark(variant: Persona, point: string = variant, options: Partial<NpcPlace> = {}) {
    const m = points.find((p) => p.id === point)
    if (m && visible(s, point)) at(variant, m.x, m.z, { point, ...options })
  }
  if (battle) {
    // 乘客是场景骨架的子级。位移、车轮损伤和吊索摆动均由载具提供。
    if (battle.id === 'ridgeEscort') {
      at('ridgeCourier', 0.914, -0.395, {
        y: 1.011,
        move: 'Ride',
        yaw: 1.34,
        anchor: 'MailCoach',
        scale: 0.753
      })
      at('ridgeLetter', 4.959, -3.61, { yaw: -0.954, move: 'Signal' })
    }
    if (battle.id === 'groveRescue') {
      cables()
      at('groveQing', -1.66, -2.86, { yaw: 0.992, move: 'Work' })
    }
    if (battle.id === 'harborTow')
      at('harborLan', -4.88, -2.49, { yaw: 1.164, move: battle.field?.lamp ? 'Signal' : 'Work' })
    if (battle.id === 'grovePounce') at('groveQing', -1.68, -3.47, { yaw: 1.159, move: 'Work' })
    if (battle.id === 'relayGroveBattle') at('groveQing', -3.28, -3.19, { yaw: 1.247, move: 'Work' })
    if (battle.id === 'saltWind') {
      const stake = !battle.field?.used && s.puzzle.saltBrace
      const x = stake ? (stake - 2) * 3.87 - 0.574 : 2.884
      at('saltShuo', x, stake ? -3.08 : -3.769, { yaw: stake ? 1.153 : -0.83, move: 'Work' })
    }
    if (battle.id === 'outpostLamp') at('outpostYu', -4.98, -2.17, { yaw: 1.202, move: 'Empty' })
    if (battle.id === 'capitalEcho') at('capitalWen', -3.14, -3.7, { yaw: 1.219, move: 'Empty' })
    if (battle.id === 'capitalLock') at('capitalBoatman', -4.712, -2.24, { yaw: 1.362, move: 'Work' })
    if (s.map === 'summit')
      support(s).forEach(({ id }, i) =>
        at(helpers[id], -5.04 + i * 1.318, -2.286, { yaw: 1.021, move: i ? 'Signal' : 'Work' })
      )
    return result
  }
  switch (s.map) {
    case 'village':
      if (s.room) {
        mark('shop')
        mark('baker')
        if (s.room === 'chime') at('chime', 1.01, -2.06, { point: 'letterTray' })
      } else {
        mark('elder')
        mark('gate')
        mark('baker', 'ridgeBreakfast')
        if (panel === 'seal' && s.panel!.step >= 3 && s.panel!.step <= 6) {
          at('chime', 2.776, 4.198, { yaw: 0.878, move: 'Recall', point: 'seal' })
          at('childhood', 3.563, 4.243, {
            yaw: -0.866,
            id: 'childhood:' + s.party[0].id,
            point: 'seal',
            move: s.panel!.step % 2 ? 'Talk' : 'Idle'
          })
        }
      }
      break
    case 'ridge':
      if (!f.ridgeLadder) mark('ridgeCourier')
      else if (!f.ridgeEscort)
        at('ridgeCourier', f.ridgeBell ? 4.08 : -0.279, f.ridgeBell ? 5.412 : 5.687, {
          point: f.ridgeBell ? 'ridgeCable' : 'ridgeFire'
        })
      else at('ridgeCourier', -7.91, -5.981, { point: 'ridgeSeat' })
      if (f.ridgeBirds) {
        if (!f.ridgeEscort) at('ridgeHe', -2.03, 5.58, { point: 'ridgeFire' })
        else at('ridgeHe', -1.217, -6.714, { point: 'ridgeLetter', yaw: 0.745 })
        if (!f.ridgeEscort)
          at('ridgeLetter', -0.793, -6.132, {
            point: 'ridgeBell',
            yaw: 0.228,
            move: panel !== 'ridgeBell' ? 'Idle' : f.ridgeWire && !f.ridgeBell ? 'CountBeats' : 'Signal'
          })
        else mark('ridgeLetter')
      }
      break
    case 'harbor':
      mark('harborLan')
      mark('harborDock')
      if (f.harborTow && !f.harborDock) at('harborKwai', 10.2, -7.189, { point: 'harborDock' })
      else mark('harborKwai')
      at('harborCook', 4.865, 13.118, { point: 'harborStove' })
      if (f.harborMemory) at('harborFisher', 6.097, 7.451, { point: 'harborSoup' })
      break
    case 'grove': {
      mark('groveCen')
      if (!f.groveChild) at('groveOak', -9.463, 14.256, { move: 'Sit', point: 'groveRoot', yaw: 0.734 })
      else mark('groveOak')
      if (!f.grovePounce) at('groveQing', -8.67, 13.268, { point: 'groveRoot' })
      else if (!f.groveRescue) mark('groveQing')
      else {
        if (f.groveKey) at('groveCen', 4.168, -13.525, { point: 'grovePear' })
        else at('groveCen', 9.113, 0.548, { point: 'groveWard' })
        const where = choice?.grove
        if (where === 'cart') at('groveQing', 1.931, -8.457, { point: 'groveCart' })
        else if (where === 'post') at('groveQing', -8.91, -7.764, { point: 'groveCrown' })
        else if (f.groveKey) at('groveQing', 5.922, -13.121, { point: 'grovePear' })
        else at('groveQing', 8.496, 1.845, { point: 'groveWard' })
        mark('groveTao')
      }
      cables()
      break
    }
    case 'salt':
      mark('saltShuo')
      mark('saltShuo', 'saltCart')
      mark('saltWell')
      mark('saltCarrier')
      mark('saltLan')
      if (visible(s, 'saltJi') && f.saltSat) {
        const pov = panel === 'saltJi' && s.puzzle.saltView && !f.saltTurn
        at('saltJi', pov ? -9.975 : -10.043, pov ? -14.971 : -14.612, {
          yaw: 0,
          point: 'saltJi',
          scale: pov ? 1.16 : 1.248,
          move: 'Reach'
        })
      } else mark('saltJi', 'saltJi', { yaw: 0 })
      mark('saltLiang', 'saltLiang', {
        yaw: -0.784,
        move: f.saltHat ? 'Bare' : f.saltCup ? 'Turn' : panel === 'saltCases' ? 'Cup' : 'Idle'
      })
      if (visible(s, 'saltFamily')) {
        mark('saltLiang', 'saltFamily', { move: 'Bare' })
        at('saltJi', 8.187, 14.647, { point: 'saltFamily', yaw: 0 })
        at('saltLan', 9.953, 14.723, { point: 'saltFamily' })
        at('saltCarrier', 6.22, 14.781, { point: 'saltCart' })
      } else if (s.entry !== 'saltLan' && !f.saltCups) at('saltLiang', -1.195, 8.431, { point: 'saltStove' })
      break
    case 'capital': {
      mark('capitalKeeper')
      mark('capitalBoatman')
      if (f.capitalWell) at('capitalDeck', -8.8, 8.92, { point: 'capitalPier' })
      if (f.capitalLadder) at('capitalMedic', 7.33, -0.82, { point: 'capitalLeaf' })
      if (f.capitalLock) {
        if (panel === 'capitalCatch' || (f.capitalWall && !f.capitalPot))
          at('capitalChild', 7.569, -5.226, {
            point: 'capitalCatch',
            yaw: -0.772,
            move: f.capitalHold ? 'Work' : 'Idle'
          })
        else if (f.capitalPot && (panel === 'capitalWindow' || panel === 'capitalShaft'))
          at('capitalChild', 11.268, panel === 'capitalWindow' ? -1.638 : 2.362, {
            point: panel,
            move: 'Empty',
            yaw: -1.793
          })
        else
          at('capitalChild', -3.394, 5.867, {
            y: 0.04,
            point: 'capitalSun',
            move: f.capitalPot && !f.capitalFlower && panel !== 'capitalSun' ? 'Carry' : 'Empty',
            yaw: 1.027
          })
      }
      if (panel === 'capitalShears') {
        const phase = s.panel!.step
        at('capitalWen', -5.472, -5.966, {
          point: panel,
          move: phase === 3 || (phase === 0 && f.capitalWax) ? 'Splice' : 'Cut',
          yaw: 0.185
        })
        if (phase === 2)
          at(j?.regions.includes('grove') ? 'groveCen' : 'capitalRelief', -3.785, -5.857, {
            yaw: -0.483,
            move: 'Signal'
          })
      } else if (panel === 'capitalTrack' && f.capitalOrder) {
        at('capitalWen', -9.42, -2.621, { point: panel, move: 'Sit', scale: 0.784, yaw: 1.777 })
        at('capitalMoon', -6.55, -2.621, { move: 'Sit', scale: 0.784, yaw: -1.777 })
      } else if (panel === 'capitalDesk') at('capitalWen', -5, -12.92, { point: panel, move: 'Empty' })
      else if (panel === 'capitalBook') at('capitalWen', -2, -15.9, { point: panel, move: 'Empty' })
      else if (panel === 'capitalWen' && f.capitalClip && !f.capitalWen)
        mark('capitalWen', 'capitalWen', { move: 'Splice' })
      else mark('capitalWen', 'capitalWen', f.capitalPot ? { move: 'Empty' } : {})
      break
    }
    case 'summit': {
      if (!j?.finale) break
      if (f.summitVillage) {
        if (!f.summitPalm) at('ridgeCourier', -1, -6.82, { point: 'summitGate' })
        else at('ridgeCourier', 4.2, 1.35, { point: 'summitDoor', move: f.summitDoor ? 'Empty' : 'Work' })
        at('baker', 4.14, 4.21, { point: 'summitMeal', yaw: 0.949 })
        break
      }
      const team = guides(s)
      for (const region of guests(s)) {
        const [initial, finish] = posts[region],
          completed = f[finish]
        const guide = 'summitGuide' + (team.indexOf(region) + 1)
        const leading = f.summitLamp
        const relieved =
          j.finale === 'watch' && f.summitRelease && s.puzzle.summitLeader === REGIONS.indexOf(region) + 1
        const spot = points.find((p) => p.id === (leading ? guide : initial))
        if (relieved && !leading) at(helpers[region], -3, -4.26, { move: 'Signal' })
        else if (spot) at(helpers[region], spot.x + (leading ? 0.85 : 0), spot.z, { point: spot.id })
        const end = points.find((p) => p.id === finish)
        if (!completed || !end) continue
        const x = end.x - 1.2,
          z = end.z + 0.6
        if (region === 'harbor') at(choice?.harbor === 'ship' ? 'capitalDeck' : 'harborFisher', x, z)
        else if (region === 'grove') {
          if (choice?.grove === 'cart') {
            at('groveElder', x, z)
            at('groveYounger', x - 0.69, z + 0.18)
          } else at('summitWalker', x, z)
        } else if (choice?.salt === 'roam') {
          at('saltCarrier', x, z)
          at('saltWell', x - 0.954, z + 0.241)
        } else at('groveCoal', x, z, { move: 'Sit', yaw: -0.63 })
      }
      const last = f['summitGuide' + team.length]
      if (j.finale === 'watch')
        at('capitalWen', last ? 8 : -5, last ? -14.5 : -4.3, { point: 'summitRelease', move: 'Empty' })
      if (j.finale === 'road' && f.summitPass) {
        at('summitReceipt', last || f.summitPedlar ? 8 : -3.3, last ? -14.5 : -4, {
          point: 'summitReceipt',
          move: f.summitReceipt ? 'Empty' : 'Talk'
        })
      }
      if (j.finale === 'tide')
        at('capitalChild', last ? 8 : 3.9, last ? -14.5 : -2.2, { point: 'summitChart' })
      if (j.core === 'ferry') at('capitalBoatman', -6.934, 2.718)
      break
    }
    case 'outpost':
      mark('outpostYu', 'outpostYu', f.outpostSigned ? { move: 'Empty' } : {})
      break
    case 'seabed':
      mark('seabedMan')
      break
    case 'postroad':
      mark('postroadQing')
      break
  }
  return result

  function cables() {
    const stage = battle?.field
    if (f.groveRescue) {
      at('groveElder', 8.957, -2.633, { point: 'grovePacks' })
      at('groveYounger', 8.182, -2.377, { point: 'grovePacks' })
      at('groveCoal', 10.602, -0.331, { yaw: -0.692, move: 'Sit' })
      return
    }
    if (!f.groveSafe && !stage) return
    if (f.groveSisters || stage) {
      if (stage?.high === 2) {
        at('groveElder', 4.51, -4.693, { yaw: -0.551 })
        at('groveYounger', 5.11, -4.591, { yaw: -0.625 })
      } else {
        at('groveElder', -0.263, 0.234, { anchor: 'GroveHighSeat', yaw: 0.184, move: 'Sit', scale: 0.797 })
        at('groveYounger', 0.263, 0.234, { anchor: 'GroveHighSeat', yaw: -0.19, move: 'Sit', scale: 0.81 })
      }
    } else {
      at('groveElder', -6.24, -3.923, { point: 'groveHigh' })
      at('groveYounger', -5.591, -4.032, { point: 'groveHigh' })
    }
    const change = (stage?.progress ?? 0) >= 2
    if (change || stage?.low === 2) at('groveCoal', 4.75, -3.374, { yaw: -0.594, move: 'Sit' })
    else if (f.groveBed || stage)
      at('groveCoal', 0, 0.067, { anchor: 'GroveLowSeat', move: 'Bed', yaw: 0, scale: 0.847 })
    else at('groveCoal', -4.123, -2.633, { point: 'groveLow', move: 'Sit', yaw: 0.385 })
    if (change) at('groveTao', 0, 0.204, { anchor: 'GroveLowSeat', move: 'Sit', yaw: 0.902, scale: 0.794 })
    else
      at('groveTao', battle ? -0.74 : -1.957, battle ? -3.48 : -2.204, {
        point: 'groveLoad',
        move: 'Work',
        yaw: 0.594
      })
  }
}
