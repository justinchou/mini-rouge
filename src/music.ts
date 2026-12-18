// 原创的钟声、拨弦和应答旋律。只在首次操作后唤醒音频。
let ctx: AudioContext | undefined,
  bus: GainNode,
  seq = 0,
  theme = 'title'
export let muted = localStorage.getItem('mr-silent') === '1'
function note(freq: number, t = 0, d = 0.6, vol = 0.055, wave: OscillatorType = 'sine', end = 0) {
  if (!ctx || muted) return
  const start = ctx.currentTime + t,
    osc = ctx.createOscillator(),
    g = ctx.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, start)
  if (end) osc.frequency.exponentialRampToValueAtTime(end, start + d * 0.9)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.045, d * 0.15))
  g.gain.exponentialRampToValueAtTime(0.0001, start + d)
  osc.connect(g).connect(bus)
  osc.start(start)
  osc.stop(start + d + 0.04)
  osc.onended = () => {
    osc.disconnect()
    g.disconnect()
  }
}
function bell(f: number, t: number) {
  for (const [r, v, d] of [
    [1, 0.16, 3.4],
    [2.01, 0.059, 2.5],
    [2.76, 0.035, 2],
    [4.03, 0.017, 1.5]
  ])
    note(f * r, t, d, v)
}
function play() {
  if (!ctx || muted || document.hidden) return
  const combat = theme === 'battle',
    beat = seq++ % 32
  const prog = combat ? [146.83, 130.81, 116.54, 110] : [130.81, 98, 110, 87.31]
  const root = prog[Math.floor(beat / 8)]
  if (beat % 8 === 0) note(root, 0, 4, 0.055, 'triangle')
  const a = [2, 3, 4, 5, 6, 0, 4, 3][beat % 8]
  if (a && (beat < 24 || beat % 2 === 0)) note(root * a, 0, 1.8, 0.038)
  if (combat) {
    note(90, 0, 0.18, 0.07, 'triangle', 39)
    note(root * 2, 0.25, 0.42, 0.027, 'triangle')
  } else if (beat % 4 === 0)
    note([659, 784, 587, 523, 440, 523, 587, 392][beat / 4], 0, 2.55, 0.042, 'triangle')
}
export function sound(kind: string) {
  if (!ctx || muted) return
  if (kind === 'open') bell(659, 0)
  else if (kind === 'win') {
    ;[392, 523, 659, 784, 1046].forEach((f, i) => note(f, 0.1 * i, 1.3, 0.08, 'triangle'))
  } else if (kind === 'bell') {
    bell(392, 0)
    bell(392, 0.82)
  } else if (kind === 'reply') {
    for (let i = 0; i < 3; i++) {
      note(117, i * 0.7, 0.95, 0.11, 'triangle', 197)
      note(234, i * 0.7, 0.99, 0.08, 'sine', 392)
    }
  } else if (kind === 'magic' || kind === 'heal' || kind === 'rescue') {
    ;[523, 784, 988].forEach((f, i) => note(f, 0.068 * i, 0.71, 0.062))
  } else if (kind === 'attack' || kind === 'guard') {
    note(238, 0, 0.19, 0.11, 'triangle', 54)
    note(700, 0, 0.09, 0.033, 'sawtooth', 105)
  } else note(714, 0, 0.14, 0.044, 'sine', 903)
}
export function music(s: string) {
  theme = s
}
export function resume() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.gain.value = muted ? 0 : 0.6
    bus.connect(ctx.destination)
    window.setInterval(play, 485)
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
}
export function toggleAudio() {
  resume()
  muted = !muted
  localStorage.setItem('mr-silent', muted ? '1' : '0')
  if (ctx) bus.gain.setTargetAtTime(muted ? 0 : 0.6, ctx.currentTime, 0.035)
  sound('open')
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) void ctx.suspend()
  else resume()
})
