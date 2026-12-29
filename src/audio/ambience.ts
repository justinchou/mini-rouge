import type { GameState, Pos } from '../../shared/game'
import { sample, type Material } from './materials'
import { Layer } from './mix'

// 距离曲线的近端与远端斜率都为零。听点始终在队首，不随特写镜头漂移。
export function distanceGain(distance: number, radius: number) {
  const t = Math.max(0, Math.min(1, 1 - distance / radius))
  return t * t * (3 - 2 * t)
}

type Emit = (
  id: string,
  sound: Material,
  x: number,
  z: number,
  radius: number,
  gain: number,
  rate?: number
) => void
export function environment(s: GameState, p: Pos, emit: Emit) {
  const f = s.flags
  if (s.room) {
    if (s.map === 'mill')
      emit('throughWall', 'surf', -1.46, -2.38, 12, f.mage ? 0.044 : f.sluice ? 0.012 : 0.068, 0.56)
    if (s.room === 'inn' || s.room === 'baker') emit('fire', 'rustle', 0, -2, 8, 0.056, 0.62)
    return
  }
  if (s.map === 'mill' || s.map === 'forest') {
    const far = s.map === 'forest'
    const x = far ? -8.33 : -4.66,
      z = far ? -13.21 : -6.04
    const removed = f.wheel || s.puzzle.wheel === 0
    const pressure = f.mage ? 0.66 : f.sluice ? (removed ? 0.055 : 0.27) : 1 - (s.puzzle.sluice || 0) * 0.042
    emit('wheel', 'rain', x, z, far ? 8.5 : 12, pressure * (far ? 0.14 : 0.245), 0.7 + 0.34 * pressure)
    if (far) {
      emit('river', 'surf', p.x, -2.5, 5, 0.101, 0.88)
      emit('canopy', 'rustle', 7, 7, 11, 0.046)
    }
    return
  }
  if (s.map === 'village' || (s.map === 'summit' && f.summitVillage)) {
    emit('trees', 'rustle', -7, 3, 11, 0.041, 0.81)
    emit('oven', 'wind', 7, 4, 6, 0.048, 1.2)
    return
  }
  switch (s.map) {
    case 'church':
      emit('draft', 'wind', 0, -6, 14, 0.036, 0.66)
      break
    case 'tower':
      emit('arch', 'wind', p.x, -4, 17, 0.074, 1.19)
      break
    case 'ridge':
      emit('pass', 'wind', p.x, -2.5, 10, 0.125, 1.13)
      emit('stove', 'rustle', -1, 4.5, 4, 0.079, 0.65)
      break
    case 'harbor':
      emit('jetty', 'surf', -11, -7.5, 14, 0.132)
      emit('beach', 'rain', 11, 7.5, 16, 0.104, 0.69)
      if (!f.harborSlip) emit('shaft', 'wind', 4.5, -8, 5, 0.1, 0.57)
      break
    case 'grove':
      emit('trees', 'rustle', p.x, -8.6, 20, 0.077, 0.71)
      if (!f.groveRescue) emit('frame', 'wind', 5, 0.53, 7, 0.091, 0.62)
      break
    case 'salt':
      if (s.entry === 'saltLan') emit('hearth', 'rustle', -5.55, -11.76, 7, 0.053, 0.61)
      else {
        emit('salt', 'wind', 7.55, -11, 24, 0.104, 1.43)
        emit('trough', 'rain', -8, 5, 6, 0.069, 0.74)
        emit('well', 'surf', 3.62, -15.24, 5, 0.073, 0.56)
      }
      break
    case 'capital':
      emit('stairs', 'surf', -5.59, 6.22, 11, f.capitalLock ? 0.039 : 0.152, 0.69)
      emit('shaft', 'wind', -3, -10.4, 10, f.capitalEcho ? 0.021 : 0.074, 0.58)
      break
    case 'summit':
      emit('peak', 'wind', p.x, -9, 19, 0.112, 0.85)
      if (s.journey?.finale === 'tide' || s.journey?.finale === 'road')
        emit('ferry', 'surf', 0, -4, 12, 0.126)
      break
    case 'outpost':
      emit('blizzard', 'wind', -6, -6, 21, 0.156, 1.34)
      emit('blowing', 'rustle', -8, -10, 16, 0.079, 1.08)
      emit('stove', 'rustle', 8, 1, 6, 0.063, 0.56)
      break
    case 'postroad':
      emit('rain', 'rain', 3, -4, 17, 0.072, 1.28)
      emit('canal', 'surf', -4, 8, 11, 0.097, 0.79)
      break
    case 'seabed':
      emit('well', 'surf', -3, 2, 8, f.seabedClear ? 0.037 : 0.16, 0.51)
      emit('valve', f.seabedClear ? 'wind' : 'rain', 5, 10, 7, 0.111, f.seabedClear ? 1.18 : 0.73)
      break
  }
}

type Loop = {
  voice: AudioBufferSourceNode
  gain: GainNode
  stereo: StereoPannerNode
  sound: Material
  active: boolean
}
export class Ambience {
  private loops = new Map<string, Loop>()
  private beats: Layer
  private paddle = 0
  constructor(
    private ac: BaseAudioContext,
    private output: AudioNode
  ) {
    this.beats = new Layer(ac, output)
  }

  update(s: GameState, p: Pos, dt: number) {
    const t = this.ac.currentTime
    for (const loop of this.loops.values()) loop.active = false
    environment(s, p, (key, sound, x, z, radius, level, rate = 1) => {
      const gain = level * distanceGain(Math.hypot(p.x - x, p.z - z), radius)
      if (gain <= 0) return
      const pan = Math.min(0.76, Math.max(-0.76, (x - p.x) / 7))
      let loop = this.loops.get(key)
      if (loop && loop.sound !== sound) {
        this.remove(key, loop)
        loop = undefined
      }
      if (!loop) {
        const voice = this.ac.createBufferSource(),
          g = this.ac.createGain(),
          stereo = this.ac.createStereoPanner()
        voice.buffer = sample(this.ac, sound)
        voice.loop = true
        g.gain.value = 0
        stereo.pan.value = pan
        voice.playbackRate.value = rate
        voice.connect(g).connect(stereo).connect(this.output)
        voice.start(t, Math.random() * voice.buffer.duration)
        loop = { voice, gain: g, stereo, sound, active: true }
        this.loops.set(key, loop)
      }
      loop.active = true
      // 重复提交同值会让音频参数时间线无谓增长。
      const approach = (param: AudioParam, v: number) => {
        if (Math.abs(param.value - v) > 0.0001) param.setTargetAtTime(v, t, 0.093)
      }
      approach(loop.gain.gain, gain)
      approach(loop.stereo.pan, pan)
      approach(loop.voice.playbackRate, rate)
      if (key === 'wheel') {
        // 对应八片辐条，修好后转速减半。手推模式只有滴水，操作声由交互发出。
        this.paddle -= Math.min(dt, 0.12)
        if (this.paddle <= 0) {
          const play = this.beats.cue(pan)
          if (!s.flags.sluice || s.flags.mage) {
            play('wood', gain * 0.29, 0.57 + Math.random() * 0.15)
            play('splash', gain * 0.47, 0.71 + Math.random() * 0.14, 0.048)
            play('hinge', gain * 0.12, 0.55, 0.079)
            this.paddle = Math.PI / 4 / (s.flags.mage ? 0.435 : 0.87)
          } else {
            play('bubble', gain * 0.89, 1.35)
            this.paddle = 1.48
          }
        }
      }
    })
    for (const [key, loop] of this.loops) if (!loop.active) this.remove(key, loop)
  }

  private remove(key: string, loop: Loop, hard = false) {
    const t = this.ac.currentTime
    const param = loop.gain.gain
    if (hard) loop.stereo.disconnect()
    else {
      param.cancelScheduledValues(t)
      param.setValueAtTime(param.value, t)
      param.linearRampToValueAtTime(0, t + 0.069)
    }
    loop.voice.stop(hard ? t : t + 0.07)
    loop.voice.onended = () => loop.stereo.disconnect()
    this.loops.delete(key)
    if (key === 'wheel') {
      this.paddle = 0
      this.beats.stop(hard)
    }
  }

  stop(hard = false) {
    for (const [key, loop] of this.loops) this.remove(key, loop, hard)
  }
}
