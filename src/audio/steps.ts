import type { Footfall } from '../motion/events'
import type { Material } from './materials'
import type { Play } from './mix'

const footing: Record<string, [Material, Material, number]> = {
  wood: ['wood', 'hinge', 0.95],
  stone: ['stone', 'grit', 0.91],
  metal: ['iron', 'pin', 0.88],
  sand: ['grit', 'hiss', 0.83],
  grass: ['leaves', 'silk', 0.78],
  dirt: ['thump', 'grit', 1.12],
  salt: ['crack', 'stone', 1.13],
  snow: ['snow', 'crack', 0.76],
  water: ['splash', 'bubble', 1.07]
}

export function steps(play: Play, e: Footfall) {
  const r = (e.foot === 'L' ? 0.957 : 1.024) * (0.95 + Math.random() * 0.1)
  const cloth = e.variant === 'healer' ? 'silk' : e.variant === 'ranger' ? 'cord' : 'cloth'
  const kit =
    e.armor === 'mail' || e.armor === 'capitalCuff'
      ? 'iron'
      : e.armor === 'harborRing'
        ? 'pin'
        : e.armor === 'saltCoat'
          ? 'grit'
          : e.armor?.toLowerCase().includes('cape')
            ? 'silk'
            : e.variant === 'hero'
              ? 'pin'
              : e.variant === 'mage'
                ? 'glass'
                : e.variant === 'ranger'
                  ? 'wood'
                  : 'bell'
  if (e.kind === 'idle') {
    play('gust', 0.036, r * 0.76)
    play(cloth, 0.059, r * 0.86, 0.135)
    play(kit, 0.019, r * 1.3, 0.264)
    return
  }
  if (e.kind === 'air') {
    play('swish', 0.11, r * 0.88)
    play(cloth, 0.104, r * 1.1, 0.018)
    return
  }
  const run = e.kind === 'run',
    land = e.kind === 'land',
    jump = e.kind === 'jump'
  const [contact, scuff, tune] = footing[e.surface] ?? footing.stone
  const strength = land ? 1.45 : jump ? 1.14 : run ? 1 : 0.69
  const gap = land ? 0.026 : jump ? 0.038 : run ? 0.023 : 0.069
  const p = tune * r
  play('boot', strength * 0.167, r * (land ? 0.71 : run ? 1.13 : 1))
  play(contact, strength * 0.15, p)
  play(scuff, strength * 0.078, p * 1.17, gap)
  play(cloth, strength * 0.055, run ? 1.36 : 1.1, gap)
  play(kit, strength * (e.armor?.includes('mail') ? 0.066 : 0.034), r * 1.22, gap + 0.038)
  if (jump) play('scrape', 0.104, p * 1.7, 0.01)
  if (land) {
    play(contact, 0.129, p * 0.89, 0.063)
    play('weight', 0.19, 1.21)
    play('cloth', 0.101, 0.81, 0.102)
  }
}
