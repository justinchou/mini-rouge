import type { Speaker } from '../dialogue'
import { cast, type Persona } from '../models/npc/cast'
import { rate, renderSample } from './materials'

// 从起音过渡到主元音，再稍微收口。前三个共振峰控制开口、舌位和圆唇。
const vowels = {
  a: [770, 1280, 2530],
  e: [610, 1790, 2490],
  i: [300, 2260, 2920],
  o: [530, 900, 2460],
  u: [325, 780, 2350],
  m: [265, 1150, 2200],
  ə: [495, 1450, 2420]
}

type Vowel = keyof typeof vowels
function syllable(
  start: Vowel,
  body: Vowel,
  end: Vowel,
  ms: number,
  breath: number,
  rise: number,
  tail: number
) {
  return { start: vowels[start], body: vowels[body], end: vowels[end], ms, breath, rise, tail }
}

const calls = {
  哟: syllable('i', 'o', 'u', 288, 7, 1.29, 0.81),
  呀: syllable('i', 'a', 'ə', 257, 6, 1.14, 1.31),
  哇: syllable('u', 'a', 'o', 307, 12, 1.31, 0.98),
  嘿: syllable('e', 'e', 'i', 298, 53, 1.22, 0.78),
  哈: syllable('a', 'a', 'ə', 293, 64, 1.16, 0.76),
  嚯: syllable('o', 'o', 'u', 326, 58, 1.24, 0.82),
  嗯: syllable('ə', 'm', 'm', 298, 9, 1.12, 0.87),
  哎: syllable('a', 'e', 'i', 343, 18, 1.15, 0.78),
  哦: syllable('ə', 'o', 'u', 310, 14, 1.08, 1.18),
  咦: syllable('e', 'i', 'i', 276, 11, 0.97, 1.37),
  啊: syllable('a', 'a', 'o', 316, 9, 1.09, 0.89)
}

type Call = keyof typeof calls
function speaker(hz: number, size: number, air: number, pace: number, first: Call, second: Call) {
  return { hz, size, air, pace, first, second }
}

// 声线、声道共振频率比、气声、语速和常用口头音。主角改名不改变本人的声音。
// prettier-ignore
const voices: Record<Speaker, ReturnType<typeof speaker>> = {
  hero: speaker(142, 1.02, .42, 1.01, '嘿', '嗯'),
  ranger: speaker(169, 1.08, .51, 1.09, '哟', '哈'),
  mage: speaker(234, 1.21, .38, 1.12, '呀', '咦'),
  healer: speaker(218, 1.16, .86, .95, '哦', '啊'),
  elder: speaker(108, .94, .79, .89, '嚯', '嗯'),
  gate: speaker(114, .92, .31, 1.06, '嘿', '啊'),
  shop: speaker(193, 1.14, .57, 1.06, '哎', '哟'),
  baker: speaker(127, .97, .52, .96, '哈', '哟'),
  chime: speaker(171, 1.12, .97, .81, '哎', '嗯'),
  childhood: speaker(321, 1.46, .61, 1.05, '哇', '呀'),
  ridgeCourier: speaker(153, 1.04, .46, 1.13, '哎', '嘿'),
  ridgeHe: speaker(185, 1.08, .63, .97, '哟', '哎'),
  ridgeLetter: speaker(117, 1, .85, .83, '嗯', '哎'),
  harborLan: speaker(226, 1.13, .54, 1.08, '嘿', '哎'),
  harborDock: speaker(180, 1.09, .38, 1.02, '啊', '嚯'),
  harborKwai: speaker(257, 1.24, .54, 1.17, '哟', '呀'),
  harborCook: speaker(205, 1.11, .66, .91, '哎', '呀'),
  harborFisher: speaker(125, 1, .66, .88, '哦', '啊'),
  groveQing: speaker(210, 1.18, .32, 1.12, '哈', '嘿'),
  groveCen: speaker(121, .96, .71, .91, '哎', '嚯'),
  groveOak: speaker(287, 1.37, .66, 1.08, '咦', '哇'),
  groveElder: speaker(270, 1.29, .69, .99, '哦', '嘿'),
  groveYounger: speaker(302, 1.4, .52, 1.15, '呀', '哟'),
  groveCoal: speaker(116, .98, .98, .91, '嗯', '啊'),
  groveTao: speaker(136, 1.03, .48, .88, '哈', '嚯'),
  saltShuo: speaker(130, .95, .37, 1.04, '嚯', '嘿'),
  saltLan: speaker(203, 1.15, .89, .95, '啊', '哎'),
  saltJi: speaker(298, 1.38, .7, 1.03, '呀', '咦'),
  saltLiang: speaker(111, .99, .72, .94, '嗯', '哦'),
  saltCarrier: speaker(160, 1.08, .45, 1.1, '嘿', '哟'),
  saltWell: speaker(176, 1.14, .85, .86, '哦', '哎'),
  capitalBoatman: speaker(121, .94, .44, 1.07, '哟', '嚯'),
  capitalDeck: speaker(212, 1.17, .53, 1.09, '嘿', '哦'),
  capitalKeeper: speaker(106, .93, .46, .93, '啊', '嘿'),
  capitalWen: speaker(132, 1.02, .94, .8, '哦', '嗯'),
  capitalChild: speaker(279, 1.32, .45, 1.09, '哇', '嘿'),
  capitalMedic: speaker(199, 1.18, .76, .97, '嗯', '哎'),
  capitalMoon: speaker(227, 1.2, .8, .96, '啊', '咦'),
  summitReceipt: speaker(139, .99, .62, 1.05, '哎', '哈'),
  summitWalker: speaker(191, 1.16, .78, .91, '哦', '嗯'),
  outpostYu: speaker(216, 1.14, .68, 1.06, '嗯', '哟'),
  postroadQing: speaker(192, 1.18, .47, 1.15, '哇', '哟'),
  seabedMan: speaker(241, 1.17, .54, 1.14, '咦', '哈'),
  capitalRelief: speaker(128, 1.02, .55, 1.02, '嘿', '嗯'),
  towerGuard: speaker(94, .86, .22, .85, '嚯', '啊'),
  ridgeGuard: speaker(103, .91, .27, .97, '嗯', '嘿'),
  harborSkipper: speaker(122, .94, .49, 1.04, '哈', '嘿'),
  groveApprentice: speaker(282, 1.35, .56, 1.09, '咦', '哦'),
  saltVendor: speaker(189, 1.1, .57, .98, '啊', '咦'),
  springElder: speaker(118, .99, .92, .82, '哎', '嗯'),
  sandKids: speaker(291, 1.33, .53, 1.02, '呀', '嘿'),
  littleCourier: speaker(207, 1.21, .65, 1.1, '哇', '哦'),
  nightWatch: speaker(134, .98, .77, .9, '哦', '嗯'),
  driver: speaker(125, .95, .52, 1.05, '嘿', '哟'),
  boatChild: speaker(312, 1.42, .65, 1.12, '咦', '呀'),
  yardClerk: speaker(144, 1, .47, .99, '哦', '嘿')
}

const tau = Math.PI * 2
const noise = () => Math.random() * 2 - 1
function smooth(t: number) {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

// 声带慢开快合。气流变化率和气声一同通过四级串接的声道共振腔。
function utter(id: Speaker, call: Call, pitch: number, speed: number) {
  const { start, body, end, ms, breath, rise, tail } = calls[call]
  const { hz, size, air, pace } = voices[id]
  const tremulous = (id === 'springElder' || cast[id as Persona]?.age === '老') && call !== '嗯'
  const samples = new Float32Array(Math.round((ms * rate) / (1000 * speed * pace)))
  const radius = [86, 113, 168, 240].map((width) => Math.exp((-Math.PI * width * size) / rate))
  const k = [0, 0, 0, 0],
    prev = [...k],
    last = [...k]
  const close = 0.105 + air * 0.089
  const apex = 0.39 + noise() * 0.082
  const lift = rise + noise() * 0.055
  const offset = noise() * Math.PI
  let phase = 0,
    jitter = 1,
    pressure = 1,
    n = 0,
    low = 0,
    bodyTone = 0,
    airTone = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length
    const time = i / rate
    if (i % 16 === 0) {
      const open = smooth((t - 0.07) / 0.33),
        round = smooth((t - 0.49) / 0.5)
      for (let j = 0; j < k.length; j++) {
        const f = j === 3 ? 3630 : start[j] + (body[j] - start[j]) * open + (end[j] - body[j]) * round
        k[j] = 2 * radius[j] * Math.cos((tau * f * size) / rate)
      }
    }
    const arc = 0.8 + (lift - 0.8) * smooth(t / apex) + (tail - lift) * smooth((t - apex) / 0.47)
    const tremor =
      Math.sin(tau * 5.7 * time + offset) * (tremulous ? 0.049 : 0.016) + Math.sin(87 * time) * 0.009
    phase += (pitch * hz * jitter * (arc + tremor)) / rate
    if (phase >= 1) {
      phase -= 1
      jitter = 1 + noise() * (tremulous ? 0.036 : 0.016)
      pressure = 1 + noise() * 0.105 + (tremulous ? 0.13 * (-1) ** n++ : 0)
    }
    const pulse =
      phase < 0.42
        ? Math.sin((Math.PI * phase) / 0.42)
        : phase < 0.42 + close
          ? -(0.42 / close) * Math.sin((Math.PI * (phase - 0.42)) / close)
          : 0
    // 放松声带时让气声从共鸣里透出来，尾音比元音更晚消失。
    const voiced = smooth((t - breath / ms) / 0.16) * smooth((0.89 - t) / 0.34)
    const hiss = noise() * (air * 0.16 + (1 - voiced) * 0.87)
    let v = pulse * voiced * pressure + hiss
    for (let j = 0; j < k.length; j++) {
      const r2 = radius[j] ** 2
      v = v * (1 - k[j] + r2) + k[j] * prev[j] - r2 * last[j]
      last[j] = prev[j]
      prev[j] = v
    }
    low += 0.022 * (v - low)
    bodyTone += 0.23 * (v - bodyTone)
    airTone += 0.48 * (hiss - airTone)
    const sound = v - low + (v - bodyTone) * 0.85 + airTone * 0.66
    samples[i] = sound * smooth(t / 0.166) * smooth((1 - t) / 0.39)
  }
  return samples
}

export function greeting(ac: BaseAudioContext, id: Speaker, turn: number, chuckle = false) {
  const voice = voices[id]
  const pitch = 1 + noise() * 0.043
  if (id === 'elder' && chuckle) {
    const first = utter(id, '嚯', pitch * 1.18, 2)
    const last = utter(id, '嚯', pitch * 0.91, 1.22)
    const both = new Float32Array(first.length + last.length + Math.round(rate * 0.015))
    both.set(first)
    both.set(last, both.length - last.length)
    return renderSample(ac, both)
  }
  return renderSample(ac, utter(id, turn % 2 ? voice.second : voice.first, pitch, 1 + noise() * 0.055))
}
