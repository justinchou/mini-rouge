import type { Action, BattleEvent, GameState, Pos } from '../shared/game'
import { onFootfall } from './motion/events'
import { Ambience } from './audio/ambience'
import { perform, warning, type Phase } from './audio/combat'
import { dialogueEmotion } from './audio/dialogue-emotion'
import { Greetings } from './audio/greetings'
import { interaction } from './audio/interaction'
import { Layer } from './audio/mix'
import { steps } from './audio/steps'
import { passages, speakerOnRight, type Speaker } from './dialogue'
import { scoreFor, timbres, type Voice } from './score'

export let muted = localStorage.getItem('mr-silent') === '1'
export let scoreOff = localStorage.getItem('mr-score') === '1'
export let effectsOff = localStorage.getItem('mr-fx') === '1'
let ctx: AudioContext | undefined
let master: GainNode, score: GainNode, fx: GainNode, instruments: GainNode
const waves = new Map<Voice, PeriodicWave>()
let battleLayer: Layer, walking: Layer, objects: Layer, ui: Layer, signals: Layer, ambience: Ambience
let lastState: GameState | undefined
let cursor = 0,
  seq = 0,
  theme = '',
  dragonFree = false
let track = scoreFor('village')
let bellsEnd = 0
let preview: Layer
let speech: Layer
let lastSpeech = -Infinity
let greetings: Greetings
let speechPage = 0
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
  if (s?.panel?.point !== 'sampleBell') preview?.stop()
  if (mode !== 'explore') stopAmbience()
  if (mode === 'title') resetEffects()
  if (mode !== 'rescue' && mode !== 'ending') bellsEnd = 0
  const field = s?.map ?? 'village'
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

function enabled() {
  return ctx && !muted && !effectsOff && !document.hidden
}

export function clearBattleSounds() {
  battleLayer?.stop(document.hidden)
  if (ctx && !scoreOff) score.gain.setTargetAtTime(0.76, ctx.currentTime, 0.042)
}
export function stopAmbience() {
  ambience?.stop(document.hidden)
  walking?.stop(document.hidden)
}
export function resetEffects() {
  lastState = undefined
  if (!ctx) return
  stopAmbience()
  clearBattleSounds()
  for (const layer of [objects, ui, signals, preview, speech]) layer.stop(document.hidden)
  lastSpeech = -Infinity
  speechPage++
  greetings.reset()
  if (bellsEnd > ctx.currentTime) cursor = ctx.currentTime + 0.03
  bellsEnd = 0
}

export function updateAmbience(s: GameState, position: Pos, dt: number) {
  if (enabled() && !s.battle) ambience.update(s, position, dt)
  else stopAmbience()
}
onFootfall((e) => {
  if (enabled()) steps(walking.cue(e.foot === 'both' ? 0 : e.foot === 'L' ? -0.094 : 0.094, 0.55), e)
})

async function dialogue(before: GameState, after: GameState) {
  const old = before.panel,
    p = after.panel
  if (
    p &&
    old &&
    p.point === old.point &&
    p.step === old.step &&
    p.text === old.text &&
    p.title === old.title &&
    p.speaker === old.speaker &&
    p.speakerRole === old.speakerRole
  )
    return
  const page = ++speechPage
  speech.stop()
  if (!p || p.cue || after.battle || bellsEnd > ctx!.currentTime) return
  if (p.kind === 'shop' && old?.kind === 'shop') return
  // 一页每人只在第一次开口时回应。旁白、题字和同页后续接话不堆叠声音。
  const lines = new Map<Speaker, string>()
  for (const { speaker, text } of passages(after)) {
    if (speaker && !lines.has(speaker)) lines.set(speaker, text)
  }
  const speakers = [...lines.keys()]
  if (!speakers.length) return
  const now = ctx!.currentTime
  const start = now + (now - lastSpeech < 0.34 ? 0.24 : 0.055)
  lastSpeech = now
  const buffers = await Promise.all(speakers.map((id) => greetings.load(id)))
  // 翻页、关闭、静音或读档都撤销这页请求，即使解码结束时已经重新打开了音效。
  if (page !== speechPage || !enabled() || bellsEnd > ctx!.currentTime) return
  let delay = Math.max(0, start - ctx!.currentTime)
  const play = speech.cue()
  for (const [i, id] of speakers.entries()) {
    const buffer = buffers[i]
    if (!buffer) continue
    const mood = id === 'shop' ? 'warm' : dialogueEmotion(id, lines.get(id)!, p)
    const clip = greetings.choose(id, mood)
    const pan = speakerOnRight(speakers, after.party[0].id, id) ? 0.12 : -0.12
    play({ buffer, ...clip }, 0.75, 1, delay, pan)
    delay += clip.duration + 0.1
  }
}

export function playInteraction(before: GameState, after: GameState, action: Action) {
  if (
    before === after ||
    lastState === after ||
    (after.version > before.version &&
      lastState?.version === after.version &&
      lastState.plays === after.plays)
  )
    return
  lastState = after
  if (!enabled()) return
  if (
    ['restart', 'create', 'resume', 'replay', 'explore', 'retry', 'retreat', 'continue'].includes(action.type)
  ) {
    resetEffects()
    return
  }
  if (
    before.map !== after.map ||
    before.room !== after.room ||
    before.entry !== after.entry ||
    !!before.battle !== !!after.battle
  ) {
    stopAmbience()
    objects.stop()
    signals.stop()
  }
  const point = before.panel?.point
  const repeatable =
    point === 'ridgeBell' ||
    point === 'harborDike' ||
    point === 'harborDock' ||
    point === 'harborLens' ||
    point === 'groveRelay' ||
    point === 'saltRelay' ||
    point === 'summitRecords' ||
    point === 'seabedLever' ||
    point === 'seabedTracks' ||
    point === 'capitalPeaks' ||
    point === 'capitalOld' ||
    point === 'capitalDrum'
  if (repeatable || action.type === 'close') signals.stop()
  interaction((repeatable ? signals : objects).cue(), before, after, action)
  void dialogue(before, after)
}

export function sound(kind: string, audition = false) {
  if (!enabled()) return
  const now = ctx!.currentTime
  if (kind === 'bell' || kind === 'reply') {
    if (audition) preview.stop()
    const start = audition ? now : Math.max(now, bellsEnd) + (kind === 'bell' ? 0.23 : 0)
    const play = (audition ? preview : ui).cue(0, 1, start - now)
    if (kind === 'bell') {
      play('bronze', 0.34, 1)
      play('bronze', 0.316, 0.999, 0.82)
      if (!audition) bellsEnd = start + 1.97
    } else {
      for (let i = 0; i < 3; i++) play('answer', 0.254, 1 + 0.016 * i, i * 0.7)
      if (!audition) bellsEnd = start + 2.33
    }
  } else {
    const play = ui.cue()
    if (kind === 'open') play('bell', 0.131, 1.3)
    else if (kind === 'win') {
      ;[392, 523, 659, 784, 1046].forEach((f, i) => play('bell', 0.153, f / 674, 0.115 * i))
    } else play('wood', 0.052, 1.78)
  }
}

function mix() {
  if (!ctx) return
  const t = ctx.currentTime
  if (muted || effectsOff) resetEffects()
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
  if (!window.AudioContext || document.hidden) return
  if (!ctx) {
    ctx = new AudioContext()
    const limiter = ctx.createDynamicsCompressor()
    limiter.connect(ctx.destination)
    master = channel(limiter)
    score = channel(master)
    fx = channel(master)
    instruments = channel(score)
    battleLayer = new Layer(ctx, fx)
    walking = new Layer(ctx, fx)
    objects = new Layer(ctx, fx)
    ui = new Layer(ctx, fx)
    preview = new Layer(ctx, fx)
    signals = new Layer(ctx, fx)
    speech = new Layer(ctx, fx)
    greetings = new Greetings(ctx)
    ambience = new Ambience(ctx, fx)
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
  if (document.hidden) {
    resetEffects()
    void ctx.suspend().catch(() => {})
  } else resume()
})

export function signalEnemies(s: GameState, intro: boolean) {
  if (!enabled() || !s.battle) return
  s.battle.enemies.forEach((e, i) => {
    if (e.hp > 0 && (e.charge || (intro && !i))) warning(battleLayer.cue(0.21, 0.87, 0.1 + i * 0.22), e)
  })
}
export function battleSound(e: BattleEvent, phase: Phase, s: GameState) {
  if (!enabled()) return
  const actor = s.battle?.enemies.find((a) => a.id === e.actor)
  const side = actor || e.kind === 'hazard' ? 0.21 : -0.21
  const pan =
    phase === 'impact' ? (e.kind === 'guard' || e.kind === 'heal' || e.kind === 'item' ? side : -side) : side
  perform(battleLayer.cue(pan, e.group && phase === 'impact' ? 0.81 : 1), e, phase, s)
  if (
    phase === 'impact' &&
    (e.guarded || e.skill === 'charge' || e.skill === 'bellSurge' || (e.armorBefore && !e.armorAfter)) &&
    !scoreOff
  ) {
    const t = ctx!.currentTime
    score.gain.cancelScheduledValues(t)
    score.gain.setTargetAtTime(0.26, t, 0.02)
    score.gain.setTargetAtTime(0.76, t + 0.18, 0.12)
  }
}
