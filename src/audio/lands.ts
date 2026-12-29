import type { GameState } from '../../shared/game'
import { REGIONS, type Region } from '../../shared/journey'
import type { Material } from './materials'
import { ratchet, type Play } from './mix'

function ridgeBell(play: Play, key: string) {
  const test = key === 'test2' || key === 'test3'
  const beat = key.startsWith('beat') ? Number(key.at(-1)) : 0
  const gap = test ? Number(key.at(-1)) : key === 'signal' ? 1 : 4
  if (key === 'pine' || key === 'feather' || key === 'overlay') {
    play(key === 'overlay' ? 'paper' : 'cord', 0.169)
    play('wood', 0.123, 0.84, 0.121)
    return
  }
  if (!test && !beat && !['signal', 'replay', 'wheat'].includes(key)) return
  if (key === 'wheat') play('pin', 0.122, 1.13)
  for (let i = 1; i <= 4; i++) {
    const t = 0.036 + 0.254 * (i - 1)
    if (i !== gap) play('bell', 0.192, test || key === 'signal' ? 1.31 : 0.89, t, test ? -0.31 : 0.31)
    if (i === beat) play('bell', 0.17, 1.31, t, -0.31)
    if (test) {
      if (i === 2) play('wood', 0.165, 1.18, t + 0.062, -0.29)
      if (i === gap) play('pin', 0.131, 1.09, t + 0.073, 0.03)
      if (i === 3) play('silk', 0.152, 1.53, t + 0.068, 0.39)
    }
  }
}

// 转柄时第二口气被盖印声遮住。抬轮后先听第一道线，再多转两格听到远处的回应。
function oldDrum(play: Play, step: string) {
  ratchet(play, 3, 0, 0.87)
  play('gust', 0.114, 1.11, 0.134)
  play('sigh', 0.192, 0.77, 0.177)
  if (step === 'replay') return
  play('gust', 0.103, 0.81, 0.756)
  play('sigh', 0.119, 1.08, 0.842)
  if (step === 'turn') play('drum', 0.237, 1.17, 0.919)
  else play('risingBreath', 0.12, 1, 0.826)
}

// 首棒的空位不随玩家选择改变。第二棒从另一侧补入半窗、低铃或铜针。
function relay(play: Play, place: Region, reply?: Region) {
  const gap = REGIONS.indexOf(place) + 2
  for (let i = 1; i <= 4; i++) {
    const t = 0.27 * (i - 1)
    if (i === gap) {
      if (reply === 'harbor') play('wood', 0.104, 1.19, t, 0.33)
      if (reply === 'grove') play('bell', 0.153, 0.91, t, 0.33)
      if (reply === 'salt') play('pin', 0.15, 1.22, t, 0.33)
      continue
    }
    if (place === 'grove') play('bell', 0.157, i === 1 ? 1.49 : 0.91, t, -0.31)
    else if (place === 'salt') play(i === 2 ? 'cord' : 'twang', 0.163, i === 2 ? 0.75 : 1.15, t, -0.31)
    else play('wood', i === 3 ? 0.087 : 0.186, 1.19, t, -0.31)
  }
}
function tape(play: Play, s: GameState, n: number, solo: boolean) {
  const f = s.flags
  if (n !== 2 && (!solo || !f.seabedMuteA)) {
    play('iron', 0.164, 0.81, 0, -0.43)
    if (n === 1) play('iron', 0.164, 0.81, 0.64, -0.43)
  }
  if (!solo || !f.seabedMuteB) {
    play('answer', 0.155, 1.72, 0.08)
    play('answer', 0.114, 2.14, 0.66)
    play('answer', 0.182, 1.33, 1.28)
    if (n === 1) play('gust', 0.079, 1.6, 1.98)
  }
  if (!solo || !f.seabedMuteC) {
    play('drum', 0.218, 1.18, 0, 0.42)
    if (n === 1) play('drum', 0.218, 1.18, 0.64, 0.42)
  }
}

// 同一扇窗、同一把杆子有自己的音色，手的动作再叠加纸、布、金属等触感。
const props: Record<string, [Material, number]> = {
  ridgeBreakfast: ['paper', 1.15],
  ridgeCourier: ['cloth', 0.82],
  ridgeBirds: ['squeal', 1.63],
  ridgeLoft: ['leaves', 1.3],
  ridgeDesk: ['paper', 0.93],
  ridgePhoto: ['wood', 1.36],
  ridgeDrum: ['drum', 1.16],
  ridgeVise: ['iron', 1.2],
  ridgeEscort: ['wood', 1.41],
  ridgeLetter: ['cloth', 1.37],
  ridgePress: ['pin', 0.76],
  ridgeTrace: ['drum', 0.91],
  ridgeSeat: ['wood', 0.84],
  ridgePost: ['paper', 1.17],
  ridgeFork: ['paper', 0.91],
  ridgeChimeSign: ['pin', 1.36],
  ridgeBreadSign: ['wood', 1.39],
  ridgeFire: ['crack', 1.04],
  harborFish: ['wood', 1.27],
  harborNet: ['cord', 0.93],
  harborSoup: ['iron', 1.24],
  harborTags: ['wood', 1.32],
  harborLine: ['twang', 0.87],
  harborCrab: ['crack', 0.86],
  harborDike: ['hinge', 1.06],
  harborPegs: ['cord', 1.23],
  harborCage: ['iron', 0.9],
  harborWalk: ['wood', 0.83],
  harborPontoon: ['splash', 0.9],
  harborDesk: ['pin', 1.13],
  harborModel: ['wood', 1.48],
  harborWest: ['glass', 1.02],
  harborEast: ['glass', 1.27],
  harborFlag: ['silk', 0.89],
  harborGauge: ['wood', 0.78],
  harborShoal: ['splash', 1.39],
  harborBeam: ['wood', 0.64],
  harborReef: ['stone', 0.79],
  harborTow: ['cord', 0.61],
  harborDock: ['splash', 0.75],
  harborBowl: ['stone', 1.47],
  harborLens: ['glass', 0.94],
  harborBasin: ['bubble', 1.22],
  harborKwai: ['cloth', 1.12],
  harborRelay: ['glass', 0.76],
  groveRoot: ['wood', 0.67],
  grovePath: ['wood', 1.02],
  groveBark: ['scrape', 1.6],
  groveCen: ['paper', 0.84],
  grovePounce: ['cord', 1.37],
  groveBirch: ['leaves', 0.78],
  groveLine: ['twang', 0.87],
  groveSill: ['wood', 0.83],
  groveEast: ['cord', 0.91],
  groveHatch: ['leaves', 0.85],
  groveFloor: ['wood', 1.13],
  groveLoad: ['cord', 0.88],
  groveRoll: ['cog', 1.15],
  groveRescue: ['bell', 1.37],
  groveWard: ['cloth', 1.15],
  grovePost: ['paper', 0.85],
  groveWater: ['bubble', 1.06],
  groveWheel: ['wood', 0.69],
  groveStove: ['iron', 0.81],
  grovePear: ['leaves', 0.69],
  groveListen: ['paper', 1.26],
  groveBell: ['pin', 1.13],
  groveOak: ['cloth', 0.86],
  groveInn: ['paper', 1.32],
  grovePacks: ['leaves', 1.26],
  groveTao: ['stone', 1.37],
  groveCurtain: ['silk', 0.69],
  groveRelay: ['cord', 0.96],
  saltShuo: ['wood', 1.14],
  saltCart: ['cloth', 0.92],
  saltRope: ['cord', 0.83],
  saltHook: ['iron', 1.27],
  saltHerd: ['snarl', 1.1],
  saltTrack: ['grit', 0.76],
  saltKnee: ['iron', 0.81],
  saltSignal: ['pin', 1.19],
  saltShard: ['crack', 1.34],
  saltPouch: ['cloth', 1.04],
  saltShelter: ['stone', 1.17],
  saltRail: ['wood', 0.91],
  saltSeam: ['pin', 1.37],
  saltWest: ['crack', 0.79],
  saltMiddle: ['crack', 1.12],
  saltEast: ['crack', 1.41],
  saltSample: ['cloth', 1.07],
  saltMap: ['paper', 0.79],
  saltDoor: ['cloth', 0.83],
  saltPoles: ['wood', 0.73],
  saltDitch: ['grit', 1.15],
  saltWind: ['silk', 1.08],
  saltPractice: ['cloth', 1.2],
  saltBeast: ['snarl', 0.77],
  saltLan: ['wood', 1.41],
  saltLiang: ['wood', 1.28],
  saltJi: ['wood', 1.22],
  saltNeedle: ['pin', 1.32],
  saltWell: ['bubble', 0.83],
  saltWater: ['splash', 0.72],
  saltDune: ['grit', 0.77],
  saltSpring: ['bubble', 1.13],
  saltBench: ['wood', 0.96],
  saltTickets: ['paper', 1.15],
  saltRelay: ['cord', 1.06],
  saltPeg: ['iron', 0.79],
  capitalWell: ['paper', 0.86],
  capitalDoor: ['iron', 0.67],
  capitalBox: ['wood', 1.21],
  capitalCanal: ['splash', 0.71],
  capitalMud: ['thump', 1.27],
  capitalFish: ['wood', 1.44],
  capitalGauge: ['iron', 1.29],
  capitalBoatman: ['bubble', 1.13],
  capitalHoles: ['bubble', 0.84],
  capitalLock: ['twang', 0.76],
  capitalWen: ['pin', 0.86],
  capitalWall: ['wood', 1.33],
  capitalCord: ['cord', 1.31],
  capitalLeaf: ['paper', 1.28],
  capitalFoot: ['boot', 1.08],
  capitalCatch: ['wood', 1.09],
  capitalPrint: ['drum', 1.12],
  capitalSeason: ['stone', 0.88],
  capitalPeaks: ['paper', 0.69],
  capitalDay: ['glass', 0.84],
  capitalShears: ['iron', 1.22],
  capitalTrack: ['scrape', 1.34],
  capitalTrial: ['pin', 1.06],
  capitalFerry: ['wood', 0.79],
  capitalRelay: ['drum', 1.34],
  capitalHigh: ['cord', 1.27],
  capitalLow: ['cord', 0.77],
  capitalBook: ['paper', 1.19],
  capitalPie: ['crack', 0.88],
  capitalBasket: ['paper', 1.17],
  capitalSun: ['glass', 1.17],
  capitalWindow: ['hinge', 1.14],
  capitalShaft: ['gust', 1.32],
  capitalRope: ['twang', 0.81],
  summitRoll: ['paper', 0.74],
  summitLan: ['glass', 0.86],
  summitBeam: ['splash', 1.19],
  summitQing: ['cord', 1.07],
  summitBell: ['twang', 0.86],
  summitShuo: ['silk', 1.02],
  summitTent: ['cloth', 0.89],
  summitJoint: ['pin', 1.17],
  summitBook: ['paper', 0.86],
  summitDrill: ['thump', 0.94],
  summitHull: ['wood', 0.78],
  summitRings: ['iron', 0.95],
  summitHigh: ['wood', 1.31],
  summitLow: ['crack', 0.92],
  summitTurn: ['iron', 0.76],
  summitFlag: ['cord', 1.22],
  summitRelease: ['iron', 0.62],
  summitStone: ['stone', 0.86],
  summitPost: ['paper', 0.98],
  summitMud: ['thump', 0.91],
  summitSpan: ['splash', 0.77],
  summitRise: ['wood', 0.79],
  summitCargo: ['cord', 0.71],
  summitSigns: ['wood', 1.39],
  summitPass: ['wood', 0.82],
  summitPedlar: ['hinge', 1.28],
  summitReceipt: ['paper', 0.73],
  summitUp: ['bubble', 0.91],
  summitDown: ['wood', 0.76],
  summitTides: ['wood', 1.3],
  summitAsk: ['hinge', 1.19],
  summitReply: ['hinge', 0.79],
  summitChart: ['paper', 0.94],
  summitDates: ['wood', 1.09],
  summitCalendar: ['paper', 1.31],
  summitMirrors: ['glass', 0.94],
  summitHeads: ['cog', 1.09],
  summitSafety: ['pin', 1.25],
  summitWest: ['stone', 0.68],
  summitNorth: ['stone', 0.96],
  summitEast: ['stone', 1.13],
  summitLamp: ['iron', 0.82],
  summitLoop: ['snow', 0.85],
  summitGate: ['wood', 0.78],
  summitDescent: ['leaves', 1.22],
  outpostBoard: ['snow', 0.83],
  outpostYu: ['paper', 0.96],
  outpostSeat: ['wood', 0.89],
  outpostBox: ['hinge', 0.78],
  outpostBack: ['cloth', 0.92],
  outpostLow: ['snow', 1.16],
  outpostMid: ['cloth', 0.73],
  outpostHigh: ['gust', 1.18],
  outpostTongue: ['twang', 0.96],
  outpostAxle: ['iron', 0.86],
  outpostWindow: ['paper', 0.98],
  outpostChip: ['wood', 1.21],
  outpostBowl: ['wood', 1.49],
  postroadBox: ['wood', 0.72],
  postroadQing: ['paper', 0.79],
  postroadSign: ['wood', 1.09],
  postroadSeat: ['stone', 0.89],
  postroadBridge: ['wood', 0.76],
  postroadRope: ['cord', 0.78],
  postroadGate: ['hinge', 0.7],
  postroadDuck: ['bubble', 0.91],
  postroadYard: ['wood', 1.27],
  postroadArch: ['stone', 1.17],
  postroadMap: ['paper', 1.23],
  postroadBench: ['wood', 0.88],
  postroadRegister: ['pin', 0.81],
  postroadSend: ['twang', 0.67],
  postroadProxy: ['drum', 1.18],
  postroadInside: ['paper', 0.81],
  postroadHatch: ['hinge', 1.19],
  postroadHold: ['wood', 1.04],
  postroadWood: ['wood', 1.31],
  postroadRail: ['grit', 0.71],
  seabedLobby: ['wood', 0.91],
  seabedMan: ['wood', 1.29],
  seabedCards: ['wood', 1.41],
  seabedFifth: ['iron', 0.81],
  seabedGauge: ['paper', 1.06],
  seabedPump: ['hinge', 0.77],
  seabedSea: ['hinge', 1.38],
  seabedGate: ['iron', 1.16],
  seabedValve: ['pin', 0.89],
  seabedModel: ['wood', 1.17],
  seabedLever: ['iron', 1.12],
  seabedTracks: ['paper', 1.29],
  seabedReed: ['pin', 0.73],
  seabedDrum: ['drum', 0.81],
  seabedDish: ['bubble', 1.27],
  seabedShells: ['stone', 1.43]
}

const handling: Record<string, Material> = {
  pull: 'cord',
  loose: 'cloth',
  tight: 'twang',
  grip: 'cord',
  release: 'twang',
  knot: 'cord',
  tie: 'cord',
  thread: 'cord',
  clip: 'pin',
  unplug: 'iron',
  unlink: 'pin',
  peg: 'wood',
  press: 'boot',
  push: 'scrape',
  lower: 'hinge',
  hold: 'cloth',
  open: 'hinge',
  shut: 'wood',
  lift: 'swish',
  raise: 'cord',
  put: 'thump',
  pushOff: 'boot',
  hang: 'pin',
  catch: 'cloth',
  take: 'cloth',
  give: 'silk',
  carry: 'cloth',
  sack: 'grit',
  bag: 'cloth',
  cloth: 'cloth',
  screen: 'cloth',
  cover: 'silk',
  sheath: 'silk',
  turn: 'scrape',
  rub: 'scrape',
  wipe: 'silk',
  spin: 'cog',
  measure: 'splash',
  pour: 'splash',
  draw: 'scrape',
  trace: 'scrape',
  chalk: 'scrape',
  dry: 'silk',
  sign: 'scrape',
  sweep: 'swish',
  paper: 'paper',
  book: 'paper',
  read: 'paper',
  letter: 'paper',
  flip: 'paper',
  peel: 'paper',
  copy: 'paper',
  list: 'paper',
  write: 'scrape',
  fold: 'paper',
  throw: 'swish',
  left: 'wood',
  right: 'pin',
  drill: 'wood',
  arrow: 'twang',
  shaft: 'cog',
  knife: 'iron',
  pick: 'crack',
  knock: 'wood',
  tap: 'pin',
  blow: 'gust',
  pin: 'pin',
  ring: 'bell',
  cut: 'twang',
  fit: 'wood',
  hinge: 'hinge',
  send: 'paper',
  pump: 'gust',
  hammer: 'weight',
  brick: 'stone',
  stone: 'stone',
  wall: 'scrape',
  probe: 'wood',
  down: 'cloth',
  up: 'cord',
  walk: 'boot',
  shade: 'silk',
  remove: 'iron',
  throwOff: 'cloth',
  stitch: 'pin',
  soup: 'bubble',
  water: 'splash',
  wings: 'silk',
  snow: 'snow',
  gear: 'cog',
  lamp: 'glass',
  mirror: 'glass',
  weight: 'stone',
  pickUp: 'wood'
}

export function chapters(play: Play, old: GameState, s: GameState, id: string, k: string) {
  const f = s.flags,
    p = s.puzzle
  const opened = (key: string) => f[key] && !old.flags[key]
  const at = (name: Material, rate = 1, delay = 0, gain = 0.157) => play(name, gain, rate, delay)
  const stamp = (t: number, pitch = 1) => {
    at('paper', 1.17, 0, 0.103)
    at('drum', pitch, t, 0.235)
    at('wood', pitch * 0.83, t + 0.009)
    at('pin', pitch * 1.21, t + 0.12, 0.082)
  }
  if (id === 'ridgeBell') return ridgeBell(play, k)
  if (opened('ridgeLoop') || opened('ridgeProof')) {
    at('bell', 1.21)
    at('wood', 0.71, 0.064)
    at('snow', 0.67, 0.109)
    return
  }
  if (opened('ridgePaw')) {
    at('cloth', 1.37)
    at('bubble', 1.63, 0.418)
    return
  }
  if (opened('ridgeSign')) {
    at('scrape', 0.91)
    at('wood', 0.81, 0.29)
    return at('snow', 1.19, 0.36)
  }
  if (opened('ridgeShovel') || opened('ridgePine')) {
    at('scrape')
    return at('snow', 0.84, 0.073)
  }
  if (opened('ridgeArrow')) {
    at('twang', 0.91, 0, 0.219)
    at('hiss', 0.78, 0.031)
    at('pin', 1.16, 0.53)
    at('cord', 0.58, 0.581)
    at('scrape', 0.77, 0.827)
    return at('twang', 0.62, 1.41)
  }
  if (opened('ridgeAnchor')) {
    at('iron', 0.68)
    at('stone', 0.78, 0.107)
    return at('twang', 0.74, 0.181)
  }
  if (opened('ridgeLadder') || opened('ridgeRack') || opened('capitalLadder')) {
    if (id === 'ridgeRack') at('twang', 1.34)
    at('hinge', 0.69, 0.123)
    const hit = id === 'capitalLadder' ? 0.81 : 0.58
    at('wood', 0.74, hit, 0.226)
    return at(id === 'ridgeLadder' ? 'snow' : 'stone', 0.78, hit + 0.041)
  }
  if (opened('ridgeBirds')) {
    at('silk')
    at('squeal', 1.64, 0.127)
    return at('pin', 1.12, 0.245)
  }
  if (id === 'ridgeCable' && k === 'rope') {
    at('cord')
    return at('snow', 1.17, 0.213)
  }
  if (id === 'ridgeVise' && (k === 'ratchet' || k === 'plain'))
    return ratchet(play, k === 'ratchet' ? 6 : 3, 0, 0.87)
  if (id === 'ridgeDrum' && k === 'stop') {
    ratchet(play, 3)
    return at('drum', 0.87, 0.198)
  }
  if (id === 'ridgeEscort' && k === 'lock') return ratchet(play, 4, 0, 1.35)
  if (id === 'ridgePost' && k === 'send') return stamp(0.174, 1.18)
  if (id === 'ridgePine' || id === 'summitSign') {
    if (k) at(k === 'snow' ? 'snow' : k === 'chalk' ? 'scrape' : 'cloth', 0.83)
    return
  }
  if (id === 'summitMeal' && !k) {
    at('wood', 1.49, 0.231)
    return at('iron', 1.33, 0.297, 0.081)
  }
  if (!k || k === 'preview' || k === 'later') return
  if (k === 'rest') {
    at('leaves', 0.81)
    return at('sigh', 0.84, 0.172, 0.1)
  }
  if (id === 'harborDike' && (k === 'slant' || k === 'straight' || k.startsWith('gap'))) {
    for (let i = 1; i <= 4; i++) {
      const t = 0.27 * (i - 1)
      if (i === p.harborGap) {
        play('pin', 0.111, 1.19, t, -0.43)
        play('pin', 0.111, 0.93, t, 0.43)
      } else at('wood', 1.19, t)
    }
    return
  }
  const [first, second] = s.journey?.relays || []
  if (s.journey && old.journey && s.journey.relays.length > old.journey.relays.length)
    return relay(play, first, second)
  if (/^gap[1-4]$/.test(k)) {
    const place = first || (s.map === 'grove' ? 'grove' : 'harbor')
    if (k !== 'gap' + (REGIONS.indexOf(place) + 2)) return at('scrape', 1.25)
    return relay(play, place)
  }
  if (id === 'summitRecords') {
    if (k === 'replay' && !old.puzzle.chorusRecords) return oldDrum(play, 'extend')
    if (k === 'play' || k === 'replay') return relay(play, first)
    if (opened('chorusRecords') && k === second) return relay(play, first, second)
    return at('scrape', 0.84)
  }
  if (
    id.startsWith('summit') &&
    s.panel?.point === id &&
    s.panel.text !== old.panel?.text &&
    (f.summitDisconnected || (p[id] === old.puzzle[id] && s.puzzle[id] !== undefined)) &&
    k !== 'replay'
  ) {
    at('wood', 0.79, 0, 0.112)
  }
  if (k === 'stamp')
    return stamp(
      id === 'summitDoor' ? 0.41 : 0.181,
      id === 'summitCalendar' ? 1.47 : id === 'summitDoor' ? 0.83 : 1.07
    )
  if (id === 'harborBowl' && k === 'knock') {
    for (const t of [0, 0.196, 0.668]) {
      at('stone', 1.43, t)
      at('glass', 1.08, t, 0.077)
    }
    return
  }
  if (id === 'harborCage' && k.startsWith('weight')) return at('stone', 1.45 - Number(k.at(-1)) * 0.197)
  if (id === 'harborCage' && k === 'up') {
    ratchet(play, 7)
    at('cord', 0.63, 0.109)
    return at('iron', 0.74, 0.594)
  }
  if (id === 'harborHatch' && k === 'door') {
    at('pin')
    at('hinge', 0.73, 0.049)
    return at('splash', 0.83, 0.368)
  }
  if (id === 'harborDesk') {
    if (k === 'pump') {
      at('hinge')
      return at('gust', 1.12, 0.083)
    }
    if (k.startsWith('stop')) {
      ratchet(play, 4)
      at('iron', 0.76, 0.193)
      return at(f.harborSlip ? 'splash' : 'wood', 0.94, 0.31)
    }
    if (['well', 'wave', 'feather', 'normal'].includes(k)) {
      at('pin', 1.16)
      return at(
        k === 'wave' ? 'splash' : k === 'well' ? 'cog' : k === 'feather' ? 'paper' : 'bell',
        0.94,
        k === 'well' ? 0.01 : 0.25
      )
    }
  }
  if (id === 'harborFlag' && k === 'turn') {
    at('silk', 0.86)
    return at('cord', 1.12, 0.097)
  }
  if (opened('harborFake')) {
    at('splash', 0.81)
    return ratchet(play, 4, 0.19)
  }
  if (k === 'confirmShip' || k === 'confirmShore') {
    ratchet(play, 5)
    return at(k === 'confirmShip' ? 'splash' : 'glass', 0.78, 0.26)
  }
  if (opened('harborCrab')) {
    at('crack', 0.73)
    at('splash', 0.86, 0.19)
    return at('stone', 1.49, 0.213)
  }
  if (id.startsWith('grove') && (k === 'one' || k === 'two' || k === 'twice')) {
    at('wood', 1.27)
    if (k !== 'one') at('wood', 1.17, 0.154)
    return
  }
  if (id === 'groveHigh' || id === 'groveLow') {
    const high = id === 'groveHigh'
    at(k === 'hang' ? 'pin' : 'wood', high ? 1.46 : 0.84)
    at('cord', high ? 1.43 : 0.96, 0.09)
    if (k === 'brick' && p[id] === 3) {
      at(high ? 'cloth' : 'twang', 0.76, 0.196)
      at('boot', high ? 0.87 : 1.24, 0.328)
    }
    return
  }
  if (id === 'groveCrown' || id === 'groveCart') {
    if (k === 'ring') {
      at('bell', id === 'groveCrown' ? 1.37 : 0.73)
      at(id === 'groveCart' ? 'wood' : 'leaves', 0.97, 0.227)
    } else at(k === 'walk' ? 'boot' : 'cord')
    return
  }
  if (id === 'groveRoll') {
    ratchet(play, 3, 0, k === 'high' ? 1.23 : 0.81)
    return at(k === 'cog' ? 'iron' : 'swish', 1.22, 0.085)
  }
  if (id === 'groveRelay' && k === 'bird') return at('bell', 1.56)
  if (id === 'groveRescue') return at('bell', k === 'high' ? 1.45 : 0.85)
  if (opened('groveKey')) {
    at('pin')
    return at('hinge', 1.16, 0.087)
  }
  if (opened('groveRope')) {
    at('twang')
    at('swish')
    return at('wood', 0.77, 0.284)
  }
  if ((id === 'saltDoor' && k === 'enter') || (id === 'saltCurtain' && k === 'leave')) {
    at('cloth', k === 'enter' ? 0.78 : 1.11)
    return at('silk', 1.16, 0.197)
  }
  if (id === 'saltHook' && k === 'tap') {
    at('iron', 1.18)
    return at('iron', 1.18, 0.261)
  }
  if (id === 'saltCases') return at(k === 'look0' ? 'iron' : k === 'look1' ? 'glass' : 'wood', 1.16)
  if (id === 'saltJi' && k === 'left') {
    at('scrape', 1.53)
    return at('wood', 1.34, 0.229)
  }
  if (id === 'saltPractice' && k === 'hammer') {
    at('swish')
    at('wood', 0.76, 0.179, 0.249)
    return at('grit', 0.93, 0.191)
  }
  if (id === 'saltDitch' && k.startsWith('roll')) {
    at('crack')
    return at('grit', 0.61 + Number(k.at(-1)) * 0.176, 0.079)
  }
  if ((id === 'saltCart' || id === 'saltShuo') && k === 'borrow') {
    at('cloth', 0.89)
    if (id === 'saltCart') at('wood', 0.76, 0.184)
    return
  }
  if (id === 'saltLan' && ['one', 'two', 'three'].includes(k)) {
    const count = k === 'one' ? 1 : k === 'two' ? 2 : 3
    for (let i = 0; i < count; i++) at('wood', 1.41, i * 0.158)
    if (opened('saltCups')) at('glass', 1.14, 0.217, 0.092)
    return
  }
  if (id === 'saltRope') {
    if (opened('saltPulled')) {
      at('cord', 0.8)
      return at('twang', 0.71, 0.263)
    }
    if (k === 'turn') return at('paper', 0.92)
    if (k === 'demo') for (let i = 0; i < 3; i++) at('twang', 1.08 + i * 0.19, i * 0.167)
  }
  if (k === 'confirmStation' || k === 'confirmRoam') {
    at('stone', 0.74)
    return at(k === 'confirmStation' ? 'glass' : 'cloth', 0.87, 0.16)
  }
  if (id === 'capitalDoor' && k === 'fit' && !old.items.capitalWedge && s.items.capitalWedge) {
    at('bronze', 1.41)
    at('cog', 0.92, 0.094)
    at('iron', 0.78, 0.263)
    return at('pin', 1.12, 0.292)
  }
  if (id === 'capitalPeaks' && ['west', 'east', 'both'].includes(k)) {
    at('pin')
    if (k !== 'east') for (const t of [0.13, 0.64]) play('call', 0.169, 1.31, t, -0.51)
    if (k !== 'west')
      for (const t of [0.12, 0.87, 1.61]) play('answer', 0.149, 1.34, t + (k === 'both' ? 1.16 : 0), 0.51)
    return
  }
  if (k === 'sever' || k === 'cut') {
    at('iron', 1.23)
    return at('twang', 1.28, 0.063)
  }
  if (k === 'weld' || k === 'splice') {
    at('hiss')
    return at('spark', 1.12, 0.067)
  }
  if (id === 'capitalDesk' && (k === 'ferry' || k === 'relay')) {
    at('cog', 1.19, 0, 0.119)
    return at(k === 'ferry' ? 'wood' : 'pin', 0.95, 0.114)
  }
  if (k === 'confirmFerry' || k === 'confirmRelay') {
    at('iron', 0.78)
    ratchet(play, 6, 0.092, 0.76)
    return at(k === 'confirmFerry' ? 'splash' : 'drum', 0.81, 0.398)
  }
  if (id === 'capitalTrial' || id === 'summitHeads') {
    ratchet(play, 3, 0, k === 'upper' ? 1.32 : 0.76)
    if (k !== 'blank') return at('drum', k === 'upper' ? 1.36 : 0.74, 0.123)
    return
  }
  if (id === 'capitalFerry' && k === 'cast') {
    at('cord')
    at('splash', 0.78, 0.09)
    return at('wood', 0.82, 0.59)
  }
  if (id === 'capitalOld') {
    if (k === 'north' || k === 'nw') {
      at('paper', 0.93)
      return at(k === 'nw' ? 'pin' : 'gust', 1.14, 0.108)
    }
    if (k === 'zero') return stamp(0.147, 0.84)
    if (k === 'one' || k === 'two') {
      ratchet(play, k === 'one' ? 1 : 2, 0, 0.92, 0.18)
      at('drum', 1.19, 0.045)
      if (opened('chorusReader')) at('sigh', 0.86, 0.31)
      return
    }
    if (k === 'nine' || k === 'six') {
      at('scrape', 1.37)
      return at(k === 'nine' ? 'iron' : 'wood', 1.18, 0.141)
    }
    if (k === 'up' || k === 'down') return at(k === 'up' ? 'pin' : 'thump', 1.32)
    if (k === 'inside' || k === 'outside') {
      at('hinge', 1.28)
      return at(k === 'inside' ? 'pin' : 'paper', 0.91, 0.159)
    }
    if (k === 'round') {
      ratchet(play, 5, 0, 0.91)
      return at('drum', 0.81, 0.353)
    }
    if (['rod', 'short', 'long', 'wall'].includes(k)) {
      at('pin', k === 'rod' ? 0.81 : 1.27)
      if (!f.chorusStamp) at('drum', 0.98)
      if (k !== 'wall') at('twang', 1.04, 0.19)
      if (k !== 'long') at('sigh', 0.78, 0.381)
      return
    }
  }
  if (id === 'capitalDrum') {
    if (k === 'turn' || k === 'replay' || k === 'extend' || k === 'show') return oldDrum(play, k)
    if (k === 'lift') {
      at('hinge', 1.26)
      return at('pin', 1.11, 0.163)
    }
    if (k === 'press') return at('thump', 0.95)
    if (k === 'answer') {
      at('weight', 1.16)
      return at('weight', 0.91, 0.52)
    }
    return at('scrape', 1.13)
  }
  if (id === 'summitQing' && (k === 'low' || k === 'high')) return at('bell', k === 'low' ? 0.84 : 1.38)
  if (id === 'summitBell' && k === 'bench') {
    at('hinge', 0.84)
    return at('wood', 0.77, 0.269)
  }
  if (id === 'summitRelease' && k === 'release') {
    ratchet(play, 5)
    at('bronze', 0.71, 0.233)
    return at('weight', 0.76, 0.426)
  }
  if (id === 'summitModel') {
    if (k === 'rise' || k === 'lift') {
      at('splash', 0.71)
      return at('hinge', 1.08, 0.196)
    }
    at(k === 'pile' ? 'thump' : k === 'beam' ? 'wood' : 'iron', 0.87)
    return at('splash', 1.38, 0.114)
  }
  if (id === 'summitTides') {
    at('wood')
    return at(k === 'open3' ? 'splash' : 'bubble', 0.74, 0.121)
  }
  if (id === 'summitAnswer') {
    if (k === 'fake') return stamp(0.013)
    if (k === 'send') {
      at('pin', 1.09)
      at('silk', 0.83, 0.213, 0.067)
      at('call', 1.32, 0.328)
      return at('call', 1.43, 0.927)
    }
    if (k === 'wait') {
      play('answer', 0.178, 0.68, 0.63, -0.37)
      play('answer', 0.158, 0.56, 1.71, 0.37)
      play('gust', 0.109, 0.59, 0.784, -0.32)
      play('rumble', 0.16, 0.77, 1.15, -0.32)
      play('snarl', 0.063, 0.52, 2.04, 0.31)
      play('rumble', 0.173, 0.71, 2.47, 0.31)
      at('gust', 0.59, 2.72)
      at('weight', 0.64, 3.89)
    }
    return
  }
  if (id === 'summitPalm') {
    if (k === 'palm') {
      at('thump', 0.72, 0.315)
      at('cloth', 0.83, 0.701)
      return at('pin', 1.19, 1.15, 0.091)
    }
    return at('sigh', 0.97, 0.273, 0.091)
  }
  if (id === 'summitDoor') {
    if (k === 'take') {
      at('paper', 0.86)
      if (f.ridgePaw) at('silk', 1.32, 0.364, 0.119)
    }
    if (k === 'turn') {
      at('paper', 0.72, 0.13)
      at('cloth', 1.31, 0.592)
    }
    return
  }
  if (id.startsWith('summitGuide'))
    return at(k === 'ship' || k === 'shore' ? 'splash' : k === 'post' || k === 'cart' ? 'bell' : 'cord', 0.88)
  if (id.startsWith('outpost') || id.startsWith('seabed') || id.startsWith('postroad')) {
    if (special(play, s, id, k)) return
  }
  const prop = props[id]
  const gesture = handling[k]
  if (prop) at(prop[0], prop[1], 0, 0.129)
  if (gesture && gesture !== prop?.[0]) at(gesture, 1.14, prop ? 0.063 : 0, 0.117)
}

function special(play: Play, s: GameState, id: string, k: string) {
  if (/^outpost(West|North|East)$/.test(id)) {
    const again = k === 'again'
    if (k === 'insert') play('paper', 0.172, 0.74)
    if (k === 'cover' || again) {
      play('drum', 0.21, 1.16)
      if (id === 'outpostEast') play('wood', 0.196, 1.09, 0.008, 0.45)
    }
    if (k === 'turn' || again) {
      play('cog', 0.141, 1.34, again ? 0.267 : 0)
      if (again) play('cog', 0.141, 1.34, 0.53)
      if (id === 'outpostWest' && (again || s.puzzle[id] === 4)) {
        play('call', 0.144, 1.38, again ? 0.62 : 0.091)
        play('call', 0.124, 2.17, again ? 1.09 : 0.562)
      }
    }
  } else if (/^outpost(Low|Mid|High)$/.test(id) && k !== 'try') {
    play('silk', 0.147, k === 'short' ? 1.43 : k === 'long' ? 0.76 : 1.12)
    play(s.flags[id] ? 'pin' : 'wood', 0.151, 1.16, 0.148)
    if (k === 'double') play('pin', 0.109, 0.91, 0.247)
  } else if (id === 'postroadBox' && k === 'right') {
    play('iron', 0.147, 0.91)
    play('scrape', 0.198, 1.18, 0.049)
    play('hinge', 0.128, 0.77, 0.194)
  } else if (id === 'postroadBridge' && k === 'lay') {
    play('scrape', 0.17, 0.76)
    play('wood', 0.258, 0.73, 0.369, -0.28)
    play('wood', 0.236, 0.91, 0.461, 0.28)
    play('splash', 0.134, 0.74, 0.524)
  } else if (id.startsWith('postroad') && k === 'paper') {
    play('paper', 0.163, 1.1)
    play(id === 'postroadProxy' ? 'drum' : 'wood', 0.174, 0.79, 0.126)
    if (id === 'postroadSend') play('paper', 0.112, 0.83, 0.227)
    if (id === 'postroadDuck' || id === 'postroadArch') play('splash', 0.091, 1.31, 0.087)
  } else if (id === 'postroadWood' && k === 'take') {
    play('wood', 0.162, 0.81)
    play('splash', 0.173, 0.89, 0.09)
  } else if (id === 'postroadRail' && k === 'low') {
    for (let i = 0; i < 3; i++) play('bubble', 0.131, 1.43 + i * 0.135, i * 0.174)
  } else if (id === 'seabedMan' && k === 'ring') {
    play('wood', 0.174, 0.79)
    play('bell', 0.189, 0.92, 0.28)
  } else if (id === 'seabedPump') {
    play('hinge', 0.164, 0.82)
    play('gust', 0.198, 1.39, 0.146)
    play('bubble', 0.137, 0.81, 0.38)
  } else if (k === 'drain' || k === 'gate' || k === 'flush') {
    const model = id === 'seabedModel'
    const step = s.puzzle[model ? 'seabedPractice' : 'seabedStep']
    ratchet(play, 3, 0, model ? 1.47 : 0.81)
    play(
      k === 'drain' ? 'splash' : k === 'gate' ? 'bubble' : 'hiss',
      model ? 0.131 : 0.223,
      model ? 1.31 : 0.68,
      0.119
    )
    if (step === 1 || step === 3 || step === 5) play('iron', 0.139, model ? 1.41 : 0.84, 0.314)
    if (k === 'flush' && step === 5) play('gust', 0.145, 0.86, 0.396)
  } else if (id === 'seabedLever' && k === 'turn') {
    ratchet(play, 2, 0, 1.17)
  } else if (id === 'seabedLever') {
    if (k === 'off') play('pin', 0.159, 1.18)
    tape(play, s, k.startsWith('play') ? Number(k.at(-1)) : k === 'off' ? 2 : k === 'more' ? 1 : 0, false)
  } else if (id === 'seabedTracks') {
    play('paper', 0.137, 1.17)
    if (k === 'play' || k === 'keep') tape(play, s, s.puzzle.seabedReplay ?? 2, true)
    else play('wood', 0.167, 1.21, 0.121)
  } else if (id === 'seabedReed') {
    play('twang', 0.146, 1.37)
    if (s.puzzle.seabedPress === 2) play('pin', 0.12, 0.84, 0.076)
  } else if (id === 'seabedDrum' && k === 'crank') {
    ratchet(play, 5)
    play(s.puzzle.seabedWire === 2 ? 'drum' : 'wood', 0.189, 0.79, 0.237)
    if (s.puzzle.seabedWire === 2) play('answer', 0.119, 1.17, 0.346)
  } else return false
  return true
}
