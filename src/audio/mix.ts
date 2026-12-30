import { sample, type Material } from './materials'

export type Play<T = Material> = (id: T, gain: number, rate?: number, delay?: number, pan?: number) => void
type Clip = { buffer: AudioBuffer; offset: number; duration: number }

// 每个演出域独立保存未结束和已排期的声源。切后台、跳过及重试时连未来的接触点一起撤销。
export class Layer {
  private voices = new Set<AudioBufferSourceNode>()
  private group: GainNode

  constructor(
    private ac: BaseAudioContext,
    private output: AudioNode
  ) {
    this.group = ac.createGain()
    this.group.connect(output)
  }

  cue(pan = 0, volume = 1, delay = 0): Play<Material | AudioBuffer | Clip> {
    const start = this.ac.currentTime + delay
    return (id, gain, pitch = 1, offset = 0, at = pan) => {
      const t = start + offset
      const voice = this.ac.createBufferSource()
      const source = typeof id === 'string' ? sample(this.ac, id) : id
      voice.buffer = 'buffer' in source ? source.buffer : source
      voice.playbackRate?.setValueAtTime(pitch, t)
      const level = this.ac.createGain()
      level.gain.value = gain * volume
      voice.connect(level)
      if (at && this.ac.createStereoPanner) {
        const panner = this.ac.createStereoPanner()
        panner.pan.value = at
        level.connect(panner).connect(this.group)
      } else level.connect(this.group)
      this.voices.add(voice)
      voice.onended = () => {
        level.disconnect()
        this.voices.delete(voice)
      }
      if ('buffer' in source) voice.start(t, source.offset, source.duration)
      else voice.start(t)
    }
  }

  stop(hard = false) {
    if (!this.voices.size) return
    const old = this.group
    const t = this.ac.currentTime
    if (hard) old.disconnect()
    else {
      old.gain.setValueAtTime(1, t)
      old.gain.linearRampToValueAtTime(0, t + 0.022)
    }
    for (const v of this.voices) v.stop(hard ? t : t + 0.024)
    this.voices.clear()
    this.group = this.ac.createGain()
    this.group.connect(this.output)
  }
}

// 同一只棘轮的齿距相等，轴转速与余力影响实际响度和间隔。
export function ratchet(play: Play, n: number, delay = 0, rate = 1, interval = 0.063) {
  play('cog', 0.17, rate, delay)
  for (let i = 0; i < n; i++) {
    play(
      i % 2 ? 'pin' : 'stone',
      0.111 - (0.057 * i) / n,
      rate * (1 + Math.sin(i * 7.19) * 0.039),
      delay + interval * i
    )
  }
}
