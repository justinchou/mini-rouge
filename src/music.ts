import type { BattleEvent, GameState, Monster, MapId } from '../shared/game'
import { scoreFor, timbres, type Voice } from './score'

export let muted = localStorage.getItem('mr-silent') === '1'
export let scoreOff = localStorage.getItem('mr-score') === '1'
export let effectsOff = localStorage.getItem('mr-fx') === '1'
let ctx: AudioContext | undefined
let master: GainNode, score: GainNode, fx: GainNode, instruments: GainNode, motion: GainNode
const waves = new Map<Voice, PeriodicWave>()
let noise: AudioBuffer
let cursor = 0,
  seq = 0,
  theme = '',
  field: MapId = 'village',
  millStopped = false,
  dragonFree = false
let track = scoreFor(field)
let bellsEnd = 0
let preview: GainNode | undefined
const hz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12)

function channel(parent: AudioNode) {
  const g = ctx!.createGain()
  g.connect(parent)
  return g
}
function fade(g: GainNode) {
  const t = ctx!.currentTime
  g.gain.cancelScheduledValues(t)
  g.gain.setTargetAtTime(0, t, 0.022)
  setTimeout(() => g.disconnect(), 180)
}
function voice(pitch: number, t: number, d: number, volume: number, kind: Voice) {
  const ac = ctx!
  if (!waves.has(kind)) {
    const harm = [0, ...timbres[kind]]
    waves.set(kind, ac.createPeriodicWave(new Float32Array(harm.length), new Float32Array(harm)))
  }
  const o = ac.createOscillator(),
    g = channel(instruments)
  o.setPeriodicWave(waves.get(kind)!)
  o.frequency.value = hz(pitch)
  const pluck = ['harp', 'pizz', 'mallet'].includes(kind)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(volume, t + (pluck ? 0.004 : Math.min(0.065, d * 0.16)))
  if (!pluck) g.gain.linearRampToValueAtTime(volume * 0.72, t + d * 0.75)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d + (pluck ? 0.19 : 0.12))
  o.connect(g)
  o.start(t)
  o.stop(t + d + 0.32)
  o.onended = () => g.disconnect()
}

// 乐谱按音频时钟逐小节推进，战斗倍速只影响动作触发的音效。
function beat(i: number, t: number, step: number) {
  const j = i % 8,
    bar = Math.floor(i / 8) % track.bass.length,
    line = track.melody[bar]
  const bass = track.bass[bar]
  const symphonic = track.boss
  const n = line[j]
  if (n > 0) {
    let span = 1
    while (line[j + span] === 0) span++
    if (dragonFree && j === 0) voice([76, 79, 72, 77, 67, 81, 74, 72][bar], t, step * 6, 0.061, 'flute')
    const flute = dragonFree || (symphonic && i % 128 >= 64 && bar % 2 === 1)
    voice(n, t, step * span * 0.97, 0.097, flute ? 'flute' : track.voice)
    if (symphonic && j === 0 && !dragonFree) voice(n - 12, t + 0.012, step * span, 0.047, 'horn')
  }
  if (!j || (j === 4 && theme !== 'rescue')) {
    voice(bass - 12, t, step * 3.95, 0.092, symphonic ? 'strings' : 'harp')
    voice(bass + 7, t + 0.016, step * 3.4, 0.036, track.pulse)
  }
  if (j % 2 || symphonic) {
    const shift =
      track === scoreFor('tower', 'watcher') ? [0, 12, 7, 19, 12, 7, 12, 19] : [0, 7, 12, 19, 7, 12, 19, 7]
    voice(
      bass + shift[j],
      t,
      step * (track.pulse === 'organ' ? 3.7 : 1.35),
      j % 2 ? 0.045 : 0.038,
      track.pulse
    )
  }
  if (symphonic && !dragonFree && (j === 0 || j === 4 || (j === 7 && bar % 2 === 0)))
    tone(128, t, 0.27, 0.19, 44, instruments, 'triangle')
  if (theme.startsWith('battle:') && !effectsOff && !muted) {
    if (j === 0) gust(field === 'forest' ? 1920 : field === 'mill' ? 800 : 400, 1.8, 0.025, t, motion)
    if (field === 'mill' && !millStopped && j % 4 === 0) tone(330, t, 0.09, 0.035, 192, motion)
    if (field === 'tower' && j % 4 === 2) tone(1100 + j * 100, t, 0.055, 0.021, 700, motion)
  }
}
function play() {
  if (!ctx || ctx.state !== 'running' || document.hidden || theme === 'rescue' || theme === 'quiet') return
  const step = 30 / track.bpm,
    now = ctx.currentTime
  if (cursor < now - 0.08) cursor = now + 0.02
  while (cursor < now + 0.19) {
    beat(seq++, cursor, step)
    cursor += step
  }
}
export function music(mode: string, s?: GameState) {
  if (ctx && preview && s?.panel?.point !== 'sampleBell') {
    fade(preview)
    preview = undefined
  }
  if (mode !== 'rescue' && mode !== 'ending') bellsEnd = 0
  field = s?.map ?? 'village'
  millStopped = !!s?.flags.wheel
  const battle = s?.battle
  dragonFree = !!(battle?.id === 'dragon' && (!battle.rope || !battle.lock))
  const key =
    mode === 'battle'
      ? mode + ':' + field + ':' + battle!.id
      : mode === 'rescue' && (s?.panel?.step ?? 0) >= 6
        ? 'reunion'
        : s?.panel?.kind === 'victory' && s.panel.point === 'dragon'
          ? 'quiet'
          : mode
  if (key === theme) return
  theme = key
  track = scoreFor(field, battle?.id)
  seq = 0
  if (ctx) {
    fade(instruments)
    instruments = channel(score)
    clearBattleSounds()
    cursor = Math.max(ctx.currentTime + (s?.panel?.kind === 'victory' ? 1.2 : 0.04), bellsEnd)
  }
}
export function clearBattleSounds() {
  if (ctx) {
    fade(motion)
    motion = channel(fx)
  }
}
function tone(
  freq: number,
  start: number,
  d: number,
  volume: number,
  end: number,
  out: GainNode,
  wave: OscillatorType = 'sine'
) {
  const ac = ctx!,
    o = ac.createOscillator(),
    g = channel(out)
  o.type = wave
  o.frequency.setValueAtTime(freq, start)
  if (end) o.frequency.exponentialRampToValueAtTime(end, start + d * 0.88)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.025, d * 0.08))
  g.gain.exponentialRampToValueAtTime(0.0001, start + d)
  o.connect(g)
  o.start(start)
  o.stop(start + d + 0.02)
  o.onended = () => g.disconnect()
}
function gust(freq: number, d: number, volume: number, t: number, out: GainNode) {
  const ac = ctx!,
    src = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    g = channel(out)
  src.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(freq, t)
  filter.frequency.exponentialRampToValueAtTime(freq * 0.42, t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(volume, t + d * 0.14)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  src.connect(filter).connect(g)
  src.start(t, Math.random() * 0.3, d)
  src.onended = () => g.disconnect()
}

function metal(f: number, t: number, amp: number, tail = 0.52) {
  ;[1, 1.48, 2.71, 4.09].forEach((r, i) =>
    tone(f * r, t, 0.08 + tail / (1 + i * 0.45), amp / (i + 1), 0, motion)
  )
}
function bell(f: number, t: number, out = fx) {
  for (const [r, v, d] of [
    [1, 0.16, 3.4],
    [2.01, 0.059, 2.5],
    [2.76, 0.035, 2],
    [4.03, 0.017, 1.5]
  ])
    tone(f * r, t, d, v, 0, out)
}
export function sound(kind: string, audition = false) {
  if (!ctx || muted || effectsOff) return
  const t = ctx.currentTime
  if (kind === 'open') bell(659, t)
  else if (kind === 'win') {
    ;[392, 523, 659, 784, 1046].forEach((f, i) => tone(f, t + 0.115 * i, 1.45, 0.095, 0, fx, 'triangle'))
  } else if (kind === 'bell' || kind === 'reply') {
    if (audition) {
      if (preview) fade(preview)
      preview = channel(fx)
    }
    const out = audition ? preview! : fx
    const start = audition ? t : Math.max(t, bellsEnd)
    if (kind === 'bell') {
      bell(392, start, out)
      bell(392, start + 0.82, out)
      if (!audition) bellsEnd = start + 1.97
    } else {
      for (let i = 0; i < 3; i++) {
        tone(117, start + i * 0.7, 0.95, 0.16, 197, out, 'triangle')
        tone(234, start + i * 0.7, 0.99, 0.09, 392, out)
      }
      if (!audition) bellsEnd = start + 2.33
    }
  } else tone(714, t, 0.14, 0.042, 903, fx)
}
function mix() {
  if (!ctx) return
  const t = ctx.currentTime
  for (const [bus, v] of [
    [master, muted ? 0 : 0.78],
    [score, scoreOff ? 0 : 0.76],
    [fx, effectsOff ? 0 : 1]
  ] as const) {
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(v, t, 0.016)
  }
}
export function resume() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    const limiter = ctx.createDynamicsCompressor()
    limiter.connect(ctx.destination)
    master = channel(limiter)
    score = channel(master)
    fx = channel(master)
    instruments = channel(score)
    motion = channel(fx)
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2.5), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    mix()
    window.setInterval(play, 65)
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
}
export function toggleAudio() {
  resume()
  muted = !muted
  localStorage.setItem('mr-silent', muted ? '1' : '0')
  mix()
  sound('open')
}
export function toggleMix(channel: 'score' | 'effects') {
  if (channel === 'score') scoreOff = !scoreOff
  else effectsOff = !effectsOff
  localStorage.setItem('mr-score', scoreOff ? '1' : '0')
  localStorage.setItem('mr-fx', effectsOff ? '1' : '0')
  mix()
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) void ctx.suspend()
  else resume()
})

// 敌人的音高、摩擦声与节奏分别来自身形、材质和动作。
const calls: Record<Monster, [number, number, number[]]> = {
  rat: [810, 3100, [0, 0.085]],
  wolf: [166, 1250, [0, 0.26]],
  boar: [102, 430, [0, 0.19, 0.32]],
  armor: [370, 1950, [0, 0.09, 0.22]],
  ghost: [861, 5100, [0, 0.21]],
  guard: [219, 490, [0, 0.35]],
  watcher: [690, 1600, [0, 0.19]],
  sentinel: [143, 960, [0, 0.21, 0.34, 0.41]],
  dragon: [254, 570, [0, 0.39]]
}
function monster(kind: Monster, t: number, heavy: boolean) {
  const [base, noiseFreq, beats] = calls[kind]
  const metalBody = ['armor', 'guard', 'watcher', 'sentinel'].includes(kind)
  const hits = heavy ? beats : [0]
  for (const [i, delay] of hits.entries()) {
    const start = t + delay
    if (metalBody) metal(base * (1 + i * 0.07), start, 0.108, kind === 'watcher' ? 0.94 : 0.42)
    else
      tone(
        base,
        start,
        kind === 'dragon' ? 0.72 : 0.34,
        0.112,
        base * (kind === 'ghost' || kind === 'dragon' ? 1.75 : 0.53),
        motion,
        'triangle'
      )
    gust(noiseFreq, kind === 'dragon' ? 0.55 : 0.24, 0.21, start, motion)
    if (heavy && kind !== 'ghost') tone(119, start, 0.24, 0.12, 43, motion)
  }
}
export function signalEnemies(s: GameState, intro: boolean) {
  if (!ctx || muted || effectsOff || !s.battle) return
  s.battle.enemies.forEach((e, i) => {
    if (e.hp > 0 && (e.charge || (intro && !i))) monster(e.kind, ctx!.currentTime + 0.1 + i * 0.22, e.charge)
  })
}
export function battleSound(e: BattleEvent, phase: 'windup' | 'release' | 'impact', s: GameState) {
  if (!ctx || muted || effectsOff) return
  const t = ctx.currentTime,
    actor = s.battle?.enemies.find((a) => a.id === e.actor),
    target = s.battle?.enemies.find((a) => a.id === e.target)
  const ping = (f: number, d = 0.28, end = 0, delay = 0) =>
    tone(f, t + delay, d, 0.112, end, motion, 'triangle')
  const air = (f: number, d = 0.24) => gust(f, d, 0.38, t, motion)
  const arrow = ['arrow', 'shoot'].includes(e.skill) || (e.actor === 'ranger' && e.skill === 'attack')
  if (phase === 'windup') {
    if (actor) monster(actor.kind, t, e.skill === 'charge')
    else if (arrow) ping(214, 0.23, 490)
    else if (e.skill === 'guard' || e.skill === 'cover') metal(e.skill === 'cover' ? 291 : 442, t, 0.108)
    else if (e.skill === 'herb' || e.skill === 'untie') air(4380)
    else if (e.skill === 'tea') ping(1130, 0.16, 665)
    else if (
      e.kind === 'magic' ||
      e.kind === 'heal' ||
      e.skill === 'spark' ||
      e.actor === 'mage' ||
      e.actor === 'healer'
    )
      ping(e.actor === 'mage' ? 330 : 523, 0.4, e.actor === 'mage' ? 988 : 784)
    else air(740)
    return
  }
  if (phase === 'release') {
    if (arrow) {
      ping(650, 0.17, 157)
      air(3900, 0.16)
    } else if (e.skill === 'lightning' || e.skill === 'spark') {
      air(6600, 0.23)
      ping(1260, 0.15, 212)
    } else if (e.skill === 'slash') {
      air(2880)
      metal(640, t, 0.073, 0.28)
    } else if (e.skill === 'glow' || e.skill === 'prayer') ping(784, 0.51, 1046)
    else air(actor?.kind === 'dragon' ? 490 : 1360)
    return
  }
  if ((e.guarded || e.skill === 'charge' || (e.armorBefore && !e.armorAfter)) && !scoreOff) {
    score.gain.cancelScheduledValues(t)
    score.gain.setTargetAtTime(0.26, t, 0.02)
    score.gain.setTargetAtTime(0.76, t + 0.18, 0.12)
  }
  if (e.kind === 'heal' || e.kind === 'item') {
    if (e.skill === 'herb') air(4300)
    if (e.skill === 'tea') ping(670, 0.22, 1170)
    const pitches = e.revived ? [64, 67, 72, 76, 79] : e.skill === 'prayer' ? [72, 76, 79] : [76, 79]
    pitches.forEach((n, i) => ping(hz(n), 0.69, 0, i * 0.068))
  } else if (e.kind === 'rescue') {
    if (e.target === 'lock')
      for (let i = 0; i < Math.abs(e.hp); i++) metal(691 - i * 90, t + i * 0.05, 0.089, 0.24)
    else {
      air(2850, 0.31)
      ping(385, 0.19, 125)
    }
    if (!e.remaining) gust(540, 0.91, 0.3, t + 0.12, motion)
  } else if (e.guarded || e.kind === 'guard') {
    metal(e.covered ? 259 : 351, t, 0.153, 0.73)
    ping(116, 0.21, 54)
  } else {
    const kind = target?.kind
    if (kind === 'armor' || kind === 'guard' || kind === 'sentinel' || kind === 'watcher')
      metal(calls[kind][0], t, 0.14)
    else if (kind === 'rat') {
      air(3000, 0.16)
      ping(290, 0.13, 89)
    } else if (kind === 'ghost') {
      ping(1140, 0.5, 370)
      air(4500)
    } else if (kind === 'wolf') air(1430)
    else if (kind === 'boar') {
      air(720)
      metal(273, t, 0.071, 0.24)
    } else air(actor ? calls[actor.kind][1] : 950)
    if (e.armorBefore && e.armorAfter === 0) {
      metal(984, t + 0.023, 0.105)
      metal(639, t + 0.092, 0.114)
    }
    if (e.skill === 'glow') ping(1046, 0.57, 784)
    ping(e.skill === 'lightning' ? 113 : 196, e.skill === 'charge' ? 0.57 : 0.25, 51)
    if (e.fell && kind) tone(calls[kind][0], t + 0.12, 0.61, 0.117, calls[kind][0] / 3, motion, 'triangle')
  }
  const [delay, tail, level] = {
    village: [0.036, 0.16, 0.023],
    forest: [0.053, 0.14, 0.014],
    mill: [0.09, 0.32, 0.044],
    church: [0.16, 1.15, 0.063],
    tower: [0.117, 0.58, 0.047]
  }[s.map]
  tone(e.guarded ? 351 : 244, t + delay, tail, level, 194, motion)
}
