import type { BattleEvent, Enemy, GameState, Monster } from '../../shared/game'
import { impactLevel } from '../motion/events'
import type { Material } from './materials'
import { ratchet, type Play } from './mix'

// 发力的部位、离手时的材料和受创时暴露的材质，按物种而非怪物名称选取。
type Gesture = [Material, Material, Material, number]
export const bodies: Record<Monster, Gesture> = {
  rat: ['squeal', 'paper', 'grit', 1.27],
  wolf: ['snarl', 'swish', 'cloth', 1.21],
  boar: ['snarl', 'boot', 'thump', 0.76],
  armor: ['iron', 'cog', 'iron', 0.78],
  ghost: ['paper', 'gust', 'silk', 0.88],
  guard: ['hinge', 'swish', 'iron', 0.86],
  watcher: ['pin', 'twang', 'bell', 1.19],
  sentinel: ['cog', 'iron', 'bronze', 0.64],
  dragon: ['hinge', 'cord', 'bronze', 0.91],
  snowbird: ['squeal', 'silk', 'leaves', 1.62],
  riveter: ['cog', 'pin', 'iron', 1.15],
  bridgeGuard: ['hinge', 'weight', 'iron', 0.57],
  sailCrab: ['crack', 'twang', 'stone', 0.86],
  winchBuoy: ['cog', 'splash', 'iron', 0.91],
  lynx: ['snarl', 'leaves', 'cloth', 1.61],
  craneArm: ['hinge', 'cord', 'wood', 0.73],
  pulley: ['cord', 'cog', 'wood', 1.24],
  packBeast: ['snarl', 'grit', 'crack', 0.98],
  saltClaw: ['stone', 'hiss', 'crack', 0.72],
  sluiceBeast: ['snarl', 'bubble', 'splash', 0.71],
  echoShaft: ['drum', 'cog', 'iron', 1.26],
  driveBelt: ['cloth', 'twang', 'cord', 0.81],
  sealKeeper: ['bronze', 'gust', 'iron', 0.81],
  ferryWinch: ['cog', 'cord', 'wood', 0.62],
  tideGate: ['iron', 'splash', 'weight', 0.61],
  replyDrum: ['drum', 'paper', 'drum', 0.69],
  frostLamp: ['glass', 'snow', 'crack', 0.87],
  bellRig: ['bell', 'cord', 'pin', 1.48]
}

function build(e: Enemy) {
  // 同形双敌各有轻重，特别是长针和短针。
  const [effort, release, skin, pitch] = bodies[e.kind]
  const rate = pitch * (e.id.endsWith('1') ? (e.kind === 'watcher' ? 0.61 : 0.83) : 1)
  return { effort, release, skin, rate }
}
export function warning(play: Play, enemy: Enemy) {
  const { effort, release, rate } = build(enemy)
  play(effort, 0.223, rate)
  play(release, 0.142, rate, 0.093)
  if (enemy.charge) {
    play('weight', 0.19, 0.78)
    play(effort, 0.138, rate * 0.91, 0.216)
  }
}

export const gestures: Record<string, Gesture> = {
  hero: ['iron', 'swish', 'stone', 1.12],
  ranger: ['cord', 'twang', 'wood', 1.31],
  mage: ['spark', 'hiss', 'crack', 1.38],
  healer: ['silk', 'glass', 'pin', 1.03],
  guard: ['cloth', 'wood', 'iron', 1.09],
  cover: ['boot', 'iron', 'wood', 0.72],
  slash: ['scrape', 'swish', 'iron', 0.81],
  arrow: ['hinge', 'twang', 'iron', 0.94],
  lightning: ['spark', 'crack', 'weight', 0.82],
  glow: ['glass', 'silk', 'bell', 1.26],
  prayer: ['cloth', 'bell', 'glass', 0.84],
  shoot: ['cord', 'twang', 'hiss', 1.51],
  spark: ['pin', 'hiss', 'spark', 1.13],
  untie: ['cloth', 'cord', 'silk', 1.28],
  herb: ['leaves', 'grit', 'silk', 1.13],
  tea: ['glass', 'bubble', 'splash', 1.31],
  hit: ['boot', 'swish', 'thump', 1.1],
  charge: ['weight', 'gust', 'boot', 0.71],
  press: ['wood', 'pin', 'wood', 0.89],
  lever: ['scrape', 'hinge', 'iron', 1.23],
  pull: ['cloth', 'cord', 'twang', 0.86],
  towArrow: ['cord', 'twang', 'pin', 0.81],
  clamp: ['pin', 'cog', 'iron', 0.78],
  steady: ['iron', 'cord', 'wood', 0.76],
  observe: ['cloth', 'silk', 'paper', 1.24],
  bell: ['wood', 'swish', 'bell', 1.12],
  answer: ['silk', 'gust', 'bell', 0.76],
  ratchet: ['iron', 'cog', 'pin', 1.3],
  advance: ['pin', 'cog', 'wood', 0.67],
  dive: ['silk', 'gust', 'hiss', 1.59],
  peck: ['swish', 'paper', 'wood', 1.53],
  pry: ['pin', 'scrape', 'wood', 0.92],
  ram: ['twang', 'iron', 'weight', 0.88],
  swing: ['cog', 'swish', 'iron', 0.67],
  retract: ['cord', 'cog', 'iron', 0.82],
  gust: ['cloth', 'gust', 'twang', 0.81],
  slacken: ['cloth', 'cord', 'splash', 0.88],
  cutSail: ['iron', 'swish', 'cloth', 1.51],
  lamp: ['wood', 'silk', 'glass', 1.19],
  mirror: ['cog', 'glass', 'spark', 1.16],
  mist: ['bell', 'gust', 'glass', 0.93],
  loosen: ['cord', 'hinge', 'splash', 0.85],
  ring: ['cord', 'swish', 'iron', 1.27],
  rail: ['cloth', 'boot', 'wood', 0.83],
  pawl: ['iron', 'twang', 'cog', 1.3],
  dock: ['cord', 'splash', 'wood', 0.66],
  furl: ['cloth', 'cord', 'wood', 0.72],
  taut: ['cord', 'twang', 'boot', 1.26],
  hook: ['iron', 'swish', 'pin', 0.82],
  bowWave: ['gust', 'splash', 'wood', 1.04],
  sternWave: ['splash', 'gust', 'thump', 0.8],
  rewind: ['twang', 'cog', 'cord', 1.24],
  branch: ['wood', 'swish', 'leaves', 1.16],
  haul: ['cord', 'cog', 'wood', 0.91],
  brace: ['cloth', 'boot', 'cord', 1.26],
  cog: ['iron', 'cog', 'pin', 1.08],
  chime: ['cord', 'pin', 'bell', 1.31],
  crouch: ['leaves', 'cloth', 'boot', 0.91],
  pounce: ['grit', 'swish', 'thump', 0.89],
  highSweep: ['cord', 'swish', 'wood', 1.48],
  lowSweep: ['wood', 'swish', 'cord', 0.73],
  jam: ['cog', 'scrape', 'pin', 0.78],
  lure: ['cloth', 'silk', 'crack', 1.43],
  stake: ['wood', 'scrape', 'grit', 1.06],
  hammer: ['iron', 'swish', 'wood', 0.74],
  foot: ['cloth', 'boot', 'grit', 0.84],
  shade: ['silk', 'gust', 'glass', 1.37],
  lift: ['cord', 'cloth', 'silk', 0.89],
  beam: ['boot', 'hinge', 'wood', 0.7],
  fork: ['wood', 'scrape', 'iron', 1.07],
  rush: ['grit', 'boot', 'weight', 1.24],
  shelter: ['cloth', 'gust', 'crack', 0.78],
  claw: ['iron', 'hiss', 'crack', 0.91],
  sand: ['grit', 'gust', 'hiss', 1.17],
  wind: ['hiss', 'gust', 'cloth', 1.31],
  drain: ['iron', 'hinge', 'splash', 0.76],
  upper: ['cloth', 'cog', 'pin', 1.32],
  lower: ['boot', 'cog', 'iron', 0.82],
  borrow: ['twang', 'hiss', 'bubble', 0.83],
  plug: ['cloth', 'thump', 'bubble', 1.1],
  tow: ['cord', 'twang', 'splash', 0.71],
  inspect: ['cloth', 'paper', 'pin', 1.29],
  prop: ['boot', 'wood', 'iron', 0.97],
  detach: ['cord', 'twang', 'cloth', 1.37],
  slot: ['wood', 'scrape', 'stone', 1.04],
  lockAxis: ['cog', 'pin', 'iron', 0.74],
  crank: ['wood', 'hinge', 'drum', 1.04],
  mold: ['pin', 'scrape', 'drum', 1.23],
  relax: ['twang', 'hinge', 'cord', 1.28],
  wait: ['silk', 'paper', 'wood', 1.12],
  fake: ['paper', 'pin', 'drum', 1.61],
  paw: ['splash', 'hiss', 'stone', 0.83],
  pressure: ['bubble', 'hiss', 'iron', 0.77],
  flood: ['bubble', 'splash', 'weight', 0.82],
  sweep: ['cord', 'hiss', 'twang', 0.84],
  stamp: ['cog', 'pin', 'drum', 1.12],
  tighten: ['cord', 'scrape', 'twang', 1.38],
  seal: ['cloth', 'pin', 'drum', 1.25],
  door: ['boot', 'iron', 'weight', 0.83],
  flame: ['cloth', 'gust', 'spark', 1.13],
  buckle: ['cord', 'iron', 'pin', 1.34],
  launch: ['twang', 'splash', 'wood', 0.94],
  report: ['wood', 'silk', 'bell', 1.43],
  reply: ['pin', 'cloth', 'bell', 0.81],
  handover: ['cloth', 'wood', 'drum', 1.14],
  send: ['cloth', 'cord', 'wood', 1.25],
  build: ['wood', 'swish', 'iron', 0.74],
  bags: ['grit', 'cloth', 'thump', 0.85],
  tension: ['wood', 'cord', 'twang', 1.29],
  push: ['boot', 'swish', 'iron', 0.72],
  ask: ['pin', 'swish', 'bell', 1.27],
  collect: ['paper', 'cloth', 'pin', 1.02],
  open: ['cord', 'cog', 'splash', 0.93],
  lead: ['cloth', 'silk', 'wood', 1.35],
  follow: ['silk', 'cloth', 'wood', 0.98],
  close: ['cog', 'hinge', 'iron', 0.74],
  isolate: ['paper', 'twang', 'pin', 1.18],
  flow: ['wood', 'bubble', 'splash', 0.79],
  pick: ['iron', 'scrape', 'pin', 1.18],
  nextTide: ['cloth', 'gust', 'splash', 0.73],
  mute: ['wood', 'cloth', 'drum', 0.66],
  wing: ['iron', 'gust', 'silk', 0.79],
  shield: ['iron', 'swish', 'stone', 0.74],
  cut: ['pin', 'hiss', 'twang', 1.2],
  light: ['silk', 'glass', 'bronze', 1.56],
  bash: ['cog', 'gust', 'weight', 0.71],
  snuff: ['gust', 'swish', 'hiss', 0.86],
  shake: ['cord', 'iron', 'twang', 0.86],
  wash: ['splash', 'hiss', 'grit', 0.71],
  unwind: ['cog', 'twang', 'cord', 0.91],
  crash: ['splash', 'wood', 'weight', 0.73],
  echo: ['drum', 'paper', 'bell', 0.84],
  wave: ['gust', 'splash', 'weight', 0.77],
  chain: ['cog', 'iron', 'pin', 0.76],
  steal: ['paper', 'cog', 'drum', 1.28],
  crosswind: ['hiss', 'gust', 'twang', 1.58],
  rock: ['stone', 'swish', 'grit', 0.91],
  flag: ['cloth', 'silk', 'pin', 0.94],
  block: ['boot', 'gust', 'iron', 0.91],
  shovel: ['wood', 'scrape', 'snow', 1.31],
  warm: ['cloth', 'hiss', 'bubble', 1.17],
  badge: ['paper', 'iron', 'pin', 1.15],
  tail: ['cord', 'wood', 'twang', 1.13],
  loop: ['cloth', 'swish', 'cord', 1.23],
  reel: ['silk', 'cord', 'cog', 0.84],
  pass: ['cloth', 'twang', 'wood', 1.09],
  pad: ['wood', 'scrape', 'cord', 0.78],
  deflect: ['iron', 'swish', 'pin', 1.38],
  snow: ['gust', 'snow', 'boot', 0.86],
  ice: ['hiss', 'crack', 'glass', 0.76],
  slice: ['iron', 'hiss', 'cord', 1.32]
}

export type Phase = 'windup' | 'release' | 'impact'
export function perform(play: Play, e: BattleEvent, phase: Phase, s: GameState) {
  if (e.kind === 'hazard') {
    const strong = e.skill === 'bellSurge'
    if (phase === 'windup') {
      play('hinge', 0.172, strong ? 0.7 : 0.96)
      play('cord', 0.152, 0.77, 0.069)
    } else if (phase === 'release') {
      play('bronze', strong ? 0.39 : 0.264, strong ? 0.79 : 0.96)
      play('bell', strong ? 0.19 : 0.107, strong ? 0.92 : 1.1)
      if (strong) play('rumble', 0.162, 1.24, 0.05)
    } else {
      play('weight', strong ? 0.25 : 0.156, strong ? 0.82 : 1.17)
      if (e.guarded) play('iron', 0.204, e.covered ? 0.63 : 0.87)
      if (e.fell) play('boot', 0.24, 0.73, 0.135)
    }
    return
  }
  const actor = s.battle?.enemies.find((a) => a.id === e.actor)
  const target = s.battle?.enemies.find((a) => a.id === e.target)
  const skill = e.skill === 'attack' ? e.actor : e.skill
  const [prepare, launch, impact, rate] = gestures[skill] ?? gestures.hit
  const pitch =
    rate *
    (e.object === 'high' || e.object === 'long'
      ? 1.19
      : e.object === 'low' || e.object === 'short'
        ? 0.81
        : 1)
  const body = actor && build(actor)
  if (phase === 'windup') {
    if (body) play(body.effort, 0.167, body.rate * 1.09)
    play(prepare, body ? 0.119 : 0.155, pitch * 1.16)
    if (e.partner) play(skill === 'mist' ? 'spark' : 'twang', 0.146, 1.15, 0.079, 0.06)
    if (skill === 'slash' || skill === 'lightning') play('boot', 0.158, 0.86)
    return
  }
  if (phase === 'release') {
    play(launch, 0.206, pitch * 1.18)
    if (body) play(body.release, 0.135, body.rate * 1.2, 0.013)
    if (['shoot', 'arrow', 'ranger', 'towArrow'].includes(skill)) {
      play('hiss', 0.167, 1.53, 0.008)
      if (skill === 'towArrow') ratchet(play, 4, 0.012, 1.35, 0.035)
    }
    if (skill === 'lightning') play('spark', 0.181, 1.27)
    if (skill === 'mist' || skill === 'steady') play('swish', 0.149, 0.92, 0.027, 0.17)
    if (skill === 'slash') play('iron', 0.094, 1.5)
    return
  }
  const level = impactLevel(e, s)
  play(impact, e.group ? 0.143 : 0.215, pitch)
  if (e.kind === 'rescue') {
    if (e.target === 'lock') ratchet(play, Math.abs(e.hp), 0.021, 1.21)
    else play('cord', 0.164, 0.73)
    if (!e.remaining) {
      play(e.target === 'lock' ? 'iron' : 'cloth', 0.143, 0.82, 0.097)
      play('call', 0.132, 1.23, 0.17)
    }
    return
  }
  if (skill === 'mold') play('paper', 0.139, 1.34, 0.064)
  if (skill === 'advance') {
    ratchet(play, 5, 0.014, 0.76)
    play('wood', 0.167, 0.83, 0.31)
    play('cord', 0.156, 0.76, 0.34)
  }
  if (skill === 'hammer' || skill === 'build') play('weight', 0.206, 1.24)
  if (skill === 'lightning') {
    play('crack', 0.21, 1.26)
    play('gust', 0.176, 0.69, 0.044)
  }
  if (skill === 'chime' || skill === 'answer') play('bell', 0.131, pitch * 1.19, 0.149)
  if (skill === 'prayer' || skill === 'glow') play('silk', 0.162, 0.72, 0.064)
  if (level === 'none') return
  if (level === 'rise') {
    play('gust', 0.185, 0.89)
    play('sigh', 0.134, 0.86, 0.14)
    play('silk', 0.128, 1.13, 0.21)
    play('boot', 0.142, 1.09, 0.29)
    return
  }
  if (level === 'block') {
    play('iron', 0.216, e.covered ? 0.61 : 0.83)
    play('boot', 0.172, 0.76, 0.013)
    play(e.kind === 'miss' ? 'cog' : 'pin', 0.102, 0.93, 0.062)
    play('iron', 0.093, 1.21, 0.12)
    return
  }
  const victim = target && build(target)
  const heavy = level === 'heavy' || level === 'fall'
  const role = s.party.find((a) => a.id === e.target)
  if (role) {
    play(role.armor === 'mail' || role.id === 'hero' ? 'iron' : 'cloth', 0.122, 0.93)
    play('sigh', heavy ? 0.149 : 0.072, { hero: 0.8, ranger: 1, mage: 1.21, healer: 1.35 }[role.id], 0.043)
  }
  if (victim) {
    play(victim.skin, 0.169, victim.rate)
    if (heavy) play(victim.effort, 0.111, victim.rate * 0.78, 0.038)
  }
  if (e.armorBefore && e.armorAfter === 0) {
    play('pin', 0.177, 1.27, 0.026)
    play('iron', 0.146, 0.81, 0.104)
    play('grit', 0.157, 0.73, 0.159)
  }
  play(heavy ? 'weight' : 'thump', heavy ? 0.285 : 0.159, heavy ? 0.92 : 1.29)
  if (heavy) {
    play('scrape', 0.157, 1.37, 0.067)
    play('drum', 0.18, 0.76, 0.024)
    if (level === 'heavy') play('boot', 0.166, 0.93, 0.217)
  }
  if (level === 'fall') {
    play('boot', 0.242, 0.66, 0.168)
    play(victim?.skin ?? 'cloth', 0.172, 0.76, 0.206)
    play('grit', 0.078, 0.81, 0.246)
    play('rumble', 0.164, 1.53, 0.254)
    play(role?.id === 'hero' ? 'iron' : 'thump', 0.131, 0.78, 0.306)
  }
}
