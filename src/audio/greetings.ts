import type { Speaker } from '../dialogue'
import type { Emotion } from './dialogue-emotion'
import { takes } from './voice-cues'

// 每个角色一条音轨。按实际表演分段，保留吸气和尾音，不用音高变化代替另一种反应。
const nod = 0,
  laugh = 1,
  ask = 2,
  gasp = 3,
  sigh = 4,
  greet = 5,
  aside = 6
const reactions: Record<Emotion, number[]> = {
  neutral: [nod, aside, greet],
  warm: [laugh, greet, nod],
  question: [ask, nod, greet],
  alarm: [gasp, ask, nod],
  sad: [sigh, nod]
}

export class Greetings {
  private recent = new Map<Speaker, number[]>()
  private previous?: number
  private buffers = new Map<Speaker, Promise<AudioBuffer | undefined>>()

  constructor(private ac: BaseAudioContext) {}

  reset() {
    this.recent.clear()
    this.previous = undefined
  }

  // 仅在遇见角色时加载。多人对白并行取音，快进后仍可复用正在解码的请求。
  load(id: Speaker) {
    let pending = this.buffers.get(id)
    if (pending) this.buffers.delete(id)
    else {
      pending = fetch(new URL(`./voices/${id}.mp3`, import.meta.url))
        .then(async (response) => {
          if (response.ok) return this.ac.decodeAudioData(await response.arrayBuffer())
        })
        .catch(() => undefined)
        .then((audio) => {
          if (!audio && this.buffers.get(id) === pending) this.buffers.delete(id)
          return audio
        })
    }
    if (this.buffers.size >= 12) this.buffers.delete(this.buffers.keys().next().value!)
    this.buffers.set(id, pending)
    return pending
  }

  choose(id: Speaker, emotion: Emotion) {
    const last = this.recent.get(id) ?? []
    const { ends, outgoing } = takes[id]
    const options = emotion === 'neutral' && outgoing ? [greet, nod, aside] : reactions[emotion]
    // 强烈情绪优先匹配。平常接话时有时换个起音，避免每次都按同样的次序轮播。
    const fresh = options.filter((i) => !last.includes(i))
    // 两人连续应声时，别让接话者紧跟着也「嗯」一声。
    if (emotion === 'neutral' && fresh.length > 1 && fresh[0] === this.previous) fresh.shift()
    const index =
      emotion === 'neutral' && fresh.length > 1 && Math.random() < 0.3
        ? fresh[1]
        : (fresh[0] ?? options.find((i) => i !== last[0])!)
    this.recent.set(id, [index, ...last.slice(0, 1)])
    this.previous = index
    const start = ends[index - 1] ?? 0
    return { offset: start / 1000, duration: (ends[index] - start) / 1000 }
  }
}
