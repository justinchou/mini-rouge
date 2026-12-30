// 每种声源只在首次用到时生成一份单声道干声。叠音、左右位置与接触时刻由 Web Audio 负责。
export const rate = 24000
const tau = Math.PI * 2
const clip = (seconds: number) => new Float32Array(Math.ceil(rate * seconds))
const rand = () => Math.random() * 2 - 1

// 敲击激发一组独立衰减、非等距的结构共振。高次振型先被材料吸收。
function strike(f: number, tail: number, ratios: number[], hardness: number) {
  const a = clip(tail)
  for (let j = 0; j < ratios.length; j++) {
    const step = (tau * f * ratios[j]) / rate
    const decay = Math.exp(-(5.9 + j * 2.5) / a.length)
    let amp = (j % 2 ? -1 : 1) / (1 + j * 0.52)
    const phase = rand()
    for (let i = 0; i < a.length; i++) {
      a[i] += Math.sin(i * step + phase) * amp
      amp *= decay
    }
  }
  let hit = hardness,
    tailNoise = 0.35 * hardness
  const touch = resonator(f * 1.4, f * 2.1)
  for (let i = 0; i < a.length; i++) {
    a[i] += hit * rand() + tailNoise * touch(rand())
    hit *= 0.985
    tailNoise *= 0.998
  }
  return a
}

// 随机激励经过一对共轭极点。可调带宽区分宽阔的风声与窄带的轮轴啸声。
function resonator(f: number, width: number) {
  const r = Math.exp((-Math.PI * width) / rate)
  const angle = (tau * f) / rate
  const k = 2 * r * Math.cos(angle)
  const level = Math.sin(angle) * Math.sqrt(1 - r * r)
  let x = 0,
    y = 0
  return (n: number) => {
    const v = n * level + x * k - y * r * r
    y = x
    x = v
    return v
  }
}

function friction(seconds: number, f: number, width: number, attack: number, ridges = 0) {
  const a = clip(seconds)
  const color = resonator(f, width),
    air = resonator(f * 1.61, width * 1.7)
  let p = 0
  for (let i = 0; i < a.length; i++) {
    const t = i / a.length
    p += (tau * ridges * (1.25 - t + rand() * 0.12)) / rate
    const swell = Math.min(1, t / attack) * Math.exp((-4.5 * Math.max(0, t - attack)) / (1 - attack))
    const rough = ridges ? 0.45 + 0.55 * Math.sin(p) : 1
    a[i] = swell * rough * (color(rand()) + (1 - t) * air(rand()) * 0.73)
  }
  return a
}

// 离散的砂砾、盐晶、冰屑和水泡。气泡随破裂上扬，硬颗粒弹跳后越来越轻。
function grains(seconds: number, count: number, f: number, tail: number, water = false) {
  const a = clip(seconds)
  for (let k = 0; k < count; k++) {
    const start = Math.floor(a.length * Math.random() ** 1.6 * 0.81)
    const step = (tau * f * (1 + rand() * 0.65)) / rate
    const duration = rate * tail * (1 + rand() * 0.52)
    const height = Math.random() * (1 - start / a.length)
    for (let i = 0; i < duration && start + i < a.length; i++) {
      const t = i / duration
      const value = water
        ? Math.sin(i * step * (1 + t * 0.21)) + rand() * 0.28
        : Math.sin(i * step) + rand() * 0.86
      a[start + i] += value * height * Math.min(1, i / 6) * Math.exp(-5 * t)
    }
  }
  return a
}

// 一股水先撞击叶片，然后碎成水帘，夹带的小股空气最后才浮出。
function water(splash: boolean) {
  const a = friction(0.53, splash ? 1220 : 596, splash ? 1610 : 740, splash ? 0.076 : 0.143)
  const spray = grains(0.41, splash ? 237 : 23, splash ? 2310 : 1017, splash ? 0.023 : 0.053, true)
  const slap = friction(0.34, 251, 356, 0.041)
  for (let i = 0; i < spray.length; i++) {
    a[i] += (slap[i] || 0) * (splash ? 0.65 : 0.31)
    a[i + 674] += spray[i] * (splash ? 0.42 : 1.25)
  }
  return a
}

// 脉冲列驱动两段共鸣腔，脉冲间隔受气息和颤动调制。
function throat(seconds: number, base: number, formant: number, lift: number, rasp: number, rising = false) {
  const a = clip(seconds),
    chest = resonator(formant, formant * 0.44),
    mouth = resonator(formant * 2.38, formant * 0.6)
  let p = 0,
    jitter = 1
  for (let i = 0; i < a.length; i++) {
    const t = i / a.length
    const contour = rising ? t * t : Math.sin(4.14 * t - 0.29)
    p += (base * jitter * (1 + lift * contour + 0.034 * Math.sin(41 * t))) / rate
    if (p >= 1) {
      p -= 1
      jitter = 1 + rand() * rasp
    }
    const v = (p < 0.44 ? Math.sin((p * tau) / 0.44) : 0) + rand() * (0.045 + rasp * 0.68)
    a[i] = (chest(v) + mouth(v) * 0.31) * Math.sin(Math.PI * t) ** 1.35
  }
  return a
}

// 衔接处交叉淡化同一随机声场的头尾，播放时持续循环，没有逐帧新建声源。
function bed(f: number, width: number, waves: number, spray = 0) {
  const a = clip(5.8)
  const low = resonator(f, width),
    high = resonator(f * 3.7, width * 2.6)
  const span = a.length - rate * 0.4
  for (let i = 0; i < a.length; i++) {
    const t = i / span
    const swell = 0.73 + 0.18 * Math.sin(t * waves * tau) + 0.09 * Math.sin(11 * tau * t)
    a[i] = (low(rand()) + 0.48 * high(rand())) * swell
  }
  if (spray) {
    for (let i = 0; i < 11; i++) {
      const burst = grains(0.51, 173, spray, 0.029, true)
      const start = Math.floor((0.03 + i * 0.49) * rate)
      for (let j = 0; j < burst.length; j++) a[start + j] += burst[j] * 0.49
    }
  }
  for (let i = 0; i < a.length - span; i++) {
    const theta = (Math.PI * 0.5 * i) / (a.length - span)
    a[i] = a[i] * Math.sin(theta) + a[i + span] * Math.cos(theta)
  }
  return a.subarray(0, span)
}

const sources = {
  wood: () => strike(231, 0.23, [1, 2.72, 4.09, 5.32, 8.7], 0.7),
  stone: () => strike(378, 0.135, [1, 1.45, 2.87, 5.35, 6.93, 11], 1.15),
  iron: () => strike(417, 0.64, [0.73, 1, 1.042, 1.52, 2.73, 4.12, 6.93, 8.73], 1.28),
  pin: () => strike(1221, 0.21, [1, 1.96, 3.31, 5.42, 6.55], 1.31),
  glass: () => strike(1031, 1.03, [1, 1.008, 2.64, 4.91, 6.55], 0.16),
  bell: () => strike(674, 1.35, [0.504, 1, 1.187, 1.508, 2.01, 2.71, 4.03], 0.22),
  bronze: () => strike(392, 3.55, [0.499, 1, 1.004, 1.196, 1.504, 2.013, 2.752, 4.03, 5.18], 0.11),
  drum: () => strike(130, 0.48, [1, 1.59, 2.14, 2.3, 2.65, 3.14], 0.5),
  twang: () => strike(187, 0.32, [1, 2.02, 3.07, 4.14, 6.31, 9.3], 0.41),
  boot: () => friction(0.155, 153, 186, 0.045),
  weight: () => friction(0.56, 81, 63, 0.038),
  rumble: () => friction(1.17, 65, 87, 0.073),
  thump: () => friction(0.27, 295, 312, 0.046),
  hiss: () => friction(0.275, 4000, 3200, 0.12),
  gust: () => friction(0.65, 420, 350, 0.31),
  swish: () => friction(0.285, 1120, 1000, 0.28),
  silk: () => friction(0.412, 2570, 2700, 0.43, 21),
  cloth: () => friction(0.387, 915, 735, 0.21, 38),
  paper: () => friction(0.257, 3850, 2740, 0.32, 47),
  hinge: () => friction(0.46, 524, 36, 0.21, 34),
  cord: () => friction(0.44, 1420, 770, 0.32, 61),
  cog: () => friction(0.354, 735, 226, 0.05, 22),
  scrape: () => friction(0.558, 630, 410, 0.17, 47),
  snow: () => friction(0.255, 2330, 1900, 0.09, 112),
  grit: () => grains(0.21, 79, 1340, 0.021),
  crack: () => grains(0.164, 27, 4360, 0.012),
  leaves: () => grains(0.309, 142, 3450, 0.025),
  spark: () => grains(0.255, 18, 2710, 0.062),
  splash: () => water(true),
  bubble: () => water(false),
  rain: () => bed(480, 522, 8, 1470),
  surf: () => bed(258, 380, 2, 830),
  wind: () => bed(196, 207, 2),
  rustle: () => bed(1230, 1630, 3),
  squeal: () => throat(0.259, 1080, 2160, 0.28, 0.029),
  snarl: () => throat(0.396, 97, 510, 0.4, 0.22),
  call: () => throat(0.617, 239, 573, 0.33, 0.066),
  answer: () => throat(1.028, 119, 317, 0.39, 0.063),
  risingBreath: () => throat(0.738, 149, 482, 0.94, 0.081, true),
  sigh: () => throat(0.28, 173, 694, 0.21, 0.32),
  pipe: () => throat(0.77, 152, 312, 0.003, 0.003)
}
export type Material = keyof typeof sources

const buffers = new Map<Material, AudioBuffer>()
export function sample(ac: BaseAudioContext, id: Material) {
  let buffer = buffers.get(id)
  if (!buffer) {
    const loop = id === 'rain' || id === 'surf' || id === 'wind' || id === 'rustle'
    buffer = renderSample(ac, sources[id](), loop)
    buffers.set(id, buffer)
  }
  return buffer
}

export function renderSample(ac: BaseAudioContext, a: Float32Array, loop = false) {
  const buffer = ac.createBuffer(1, a.length, rate)
  const data = buffer.getChannelData(0)
  if (!loop) {
    // 在干声中烘入不等间距的早反射，避免移动端每一击再加卷积节点。
    for (const [lag, gain] of [
      [311, 0.16],
      [479, -0.134],
      [862, 0.108],
      [1273, -0.076],
      [2129, 0.048]
    ]) {
      for (let i = lag; i < a.length; i++) a[i] += gain * a[i - lag]
    }
  }
  let peak = 0
  for (const v of a) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < a.length; i++) {
    const env = loop ? 1 : Math.min(1, i / 12, (a.length - 1 - i) / 96)
    data[i] = (a[i] * env) / (peak || 1)
  }
  return buffer
}
