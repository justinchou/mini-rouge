import type { Action, GameState } from '../../shared/game'
import { homes, plates } from '../../shared/lands/salt'
import type { Material } from './materials'
import { ratchet, type Play } from './mix'
import { chapters } from './lands'

function door(play: Play, room: NonNullable<GameState['room']>, opening: boolean) {
  const pitch = {
    shop: 1.28,
    baker: 1.06,
    elder: 0.82,
    chime: 1.41,
    inn: 0.91,
    post: 1.15,
    machine: 0.72,
    grain: 0.87
  }[room]
  if (opening) {
    play('pin', 0.171, pitch)
    play('wood', 0.186, pitch, 0.081)
    play('hinge', 0.153, pitch, 0.104)
    play('swish', 0.092, 0.82, 0.16)
  } else {
    play('hinge', 0.136, pitch * 1.14)
    play('wood', 0.278, pitch * 0.89, 0.307)
    play('boot', 0.184, 0.86, 0.31)
    play('pin', 0.142, pitch, 0.366)
  }
  if (room === 'shop' || room === 'chime') play('bell', 0.103, pitch, 0.149)
  if (room === 'machine') play('iron', 0.142, 0.7, opening ? 0.107 : 0.321)
}

function bridge(play: Play, forest: boolean) {
  // 桥墩先承重，木梁回弹、紧绷的索具把余振带回近岸。
  const strike = forest ? 1.02 : 0.77
  play('rumble', 0.277, forest ? 1.11 : 0.89, strike + 0.026)
  play('drum', 0.24, forest ? 0.69 : 0.87, strike + 0.008)
  play('thump', 0.127, 0.71, strike + 0.137, -0.27)
  play('cord', 0.097, 0.73, strike + 0.218, 0.31)
  play('iron', 0.082, 0.71, strike + 0.286, -0.23)
  if (forest) {
    play('twang', 0.242, 1.16)
    play('hiss', 0.181, 0.99, 0.024)
    play('iron', 0.192, 1.34, 0.3, -0.23)
    play('cord', 0.214, 0.86, 0.31)
    ratchet(play, 8, 0.36, 0.93, 0.056)
    play('hinge', 0.192, 0.61, 0.466)
    play('gust', 0.237, 1.32, 0.649)
    for (const [i, t] of [1.02, 1.058, 1.119, 1.218].entries()) {
      play('wood', 0.307 - i * 0.04, 0.63 + i * 0.121, t, i % 2 ? 0.29 : -0.29)
    }
    play('weight', 0.347, 0.79, 1.02)
    play('grit', 0.171, 0.86, 1.071)
    play('splash', 0.17, 0.75, 1.188)
    for (let i = 0; i < 6; i++) play('silk', 0.125 - i * 0.016, 1.68, 1.131 + i * 0.176, 0.16 + i * 0.12)
  } else {
    play('iron', 0.238, 0.81)
    play('twang', 0.158, 0.67, 0.067)
    ratchet(play, 9, 0.079, 0.7, 0.069)
    play('scrape', 0.184, 0.64, 0.148)
    play('weight', 0.323, 0.87, 0.77)
    play('stone', 0.247, 0.75, 0.77, -0.28)
    play('iron', 0.216, 0.68, 0.806, 0.31)
    play('snow', 0.155, 0.78, 0.818)
    play('wood', 0.161, 0.9, 0.948)
    for (let i = 0; i < 3; i++) play('bell', 0.098 - i * 0.021, 0.85 + i * 0.18, 0.834 + 0.091 * i)
  }
}

function water(play: Play, old: GameState, s: GameState, id: string, key: string) {
  if (id === 'sluice') {
    if ((s.puzzle.sluice || 0) === (old.puzzle.sluice || 0)) {
      play('iron', 0.19, 0.69)
      play('wood', 0.13, 0.84, 0.054)
      return
    }
    const upper = key === '0'
    ratchet(play, upper ? 3 : 2, 0, upper ? 1.05 : 0.84)
    play('scrape', 0.187, upper ? 0.92 : 0.69, 0.067)
    play('splash', 0.213, upper ? 0.76 : 1.17, 0.199)
    if (s.flags.sluice) {
      play('iron', 0.189, 0.81, 0.378)
      play('bubble', 0.177, 0.72, 0.54)
    }
    return
  }
  const forwards = key === '0' || key === 'plus'
  if (id === 'gears') {
    ratchet(play, forwards ? 5 : 3, 0, forwards ? 1.53 : 1.12, 0.047)
    play('wood', 0.126, 1.41, 0.191)
    return
  }
  play('wood', 0.193, forwards ? 0.78 : 1.13)
  play('hinge', 0.149, forwards ? 0.83 : 1.19, 0.023)
  play('splash', 0.166, forwards ? 0.93 : 1.39, 0.118)
  if (forwards) play('wood', 0.147, 0.93, 0.164)
  if (s.puzzle.wheel === 0) {
    play('pin', 0.194, 1.3, 0.306)
    play('spark', 0.158, 0.77, 0.329)
    play(s.party[0]?.id === 'mage' ? 'glass' : 'wood', 0.171, 1.06, 0.382)
    play('bubble', 0.134, 0.79, 0.474)
  }
}

function pickup(play: Play, id: string) {
  if (id === 'mushroom') {
    play('leaves', 0.186, 1.08)
    play('bubble', 0.127, 1.53, 0.075)
    play('glass', 0.066, 1.39, 0.127)
  } else if (id === 'flour') {
    play('cloth', 0.212, 0.62)
    play('grit', 0.181, 0.63, 0.061)
    play('thump', 0.143, 0.78, 0.273)
  } else if (id === 'stump') {
    play('wood', 0.171, 0.89)
    play('leaves', 0.177, 0.71, 0.117)
  } else {
    play('pin', 0.167, 0.86)
    play('hinge', 0.143, 1.14, 0.057)
    play('wood', 0.212, 0.86, 0.265)
    play(id === 'ridgeGearChest' ? 'cog' : id === 'ridgeSlopeChest' ? 'leaves' : 'spark', 0.144, 0.94, 0.317)
    if (id === 'crate' || id === 'vChest') play('glass', 0.078, 0.79, 0.424)
  }
}

const touch: Record<string, Material> = {
  tracks: 'grit',
  mirror: 'silk',
  breadShelf: 'crack',
  villageMap: 'paper',
  album: 'cloth',
  guestbook: 'paper',
  sorting: 'wood',
  gauge: 'iron',
  pawMarks: 'grit',
  gnawed: 'cloth',
  hymn: 'paper',
  hearth: 'leaves',
  ridgeBreadSign: 'cloth',
  ridgeChimeSign: 'bell',
  harborRoll: 'cog',
  harborDry: 'wood',
  harborShaft: 'hinge',
  harborStern: 'cord',
  groveShort: 'wood',
  groveLong: 'pin',
  groveWell: 'sigh',
  groveKiln: 'grit',
  saltPot: 'iron',
  saltHoof: 'boot',
  saltPin: 'pin',
  saltWheel: 'wood',
  saltFruit: 'leaves',
  saltLight: 'glass',
  outpostBowl: 'wood'
}

export function interaction(play: Play, old: GameState, s: GameState, a: Action) {
  const opened = (k: string) => s.flags[k] && !old.flags[k]
  if (a.type === 'turn') {
    if (opened('capitalLock')) {
      play('splash', 0.23, 0.59)
      play('bubble', 0.171, 0.75, 0.412)
      play('stone', 0.153, 0.89, 1.1)
    }
    return
  }
  if (a.type !== 'choose' && a.type !== 'interact' && a.type !== 'next' && a.type !== 'travel') return
  if (s.room !== old.room) return door(play, (s.room || old.room)!, !!s.room)
  const id = a.type === 'interact' ? a.id : old.panel?.point || ''
  const key = a.type === 'choose' ? a.id : ''
  const p = s.panel
  if (s.map !== old.map) {
    if (id === 'toTower' || id === 'toChurch' || id === 'churchBack' || id === 'towerBack') {
      play('hinge', 0.193, 0.52)
      play('iron', 0.166, 0.55, 0.29)
      play('weight', 0.24, 0.67, 0.44)
    } else if (id === 'score' || key === 'church') {
      play('pipe', 0.124, 1.03)
      play('gust', 0.193, 0.78, 0.121)
    } else if (s.map === 'harbor' || old.map === 'harbor') {
      play('wood', 0.169, 0.76)
      play('splash', 0.161, 0.76, 0.061)
    } else {
      play('grit', 0.108, 0.83)
      play('cloth', 0.126, 0.87, 0.067)
      if (s.map === 'ridge' || old.map === 'ridge') play('bell', 0.126, 1.16, 0.139)
    }
    return
  }
  if (s.battle || p?.cue) return
  if (id === 'bridge' && old.panel?.step === 0 && p?.point === 'bridge' && p.step === 1)
    return bridge(play, true)
  if (opened('ridgeBridge')) return bridge(play, false)
  if (
    opened('capitalBox') ||
    ((id.endsWith('Chest') || ['stump', 'mushroom', 'flour', 'crate'].includes(id)) && opened(id))
  )
    return pickup(play, id)
  if (p?.kind === 'ending') {
    switch (p.step) {
      case 0:
        play('silk', 0.162, 0.76, 0.18)
        play('cloth', 0.132, 0.68, 0.83)
        break
      case 4:
        play('bubble', 0.064, 1.31, 0.317)
        break
      case 6:
        play('gust', 0.233, 0.59)
        play('cloth', 0.155, 0.61, 0.349)
        play('weight', 0.273, 0.67, 1.09)
        break
      case 7:
        play('sigh', 0.074, 0.69, 0.249)
        play('call', 0.119, 1.23, 0.487)
        break
      case 8:
        play('silk', 0.078, 0.78, 0.26)
        play('pin', 0.109, 0.92, 1.09)
        break
      case 10:
        play('iron', 0.115, 0.71, 0.286)
        play('bronze', 0.064, 0.84, 0.746)
        break
    }
    return
  }
  if (id === 'wheel' && p?.point === 'wheel' && p.step === 2 && a.type === 'next') {
    play('call', 0.127, 0.94)
    play('call', 0.102, 0.91, 0.692)
    return
  }
  if (a.type === 'next') return
  if (homes.includes(id)) {
    if (!key || old.flags[id]) return
    play('cord', 0.167, 1.26, 0, -0.28)
    if (!opened(id)) {
      play('cord', 0.141, 0.78, 0.176, 0.31)
      return play('cloth', 0.153, 1.18, 0.339)
    }
    play('wood', 0.139, 0.88, 0.126)
    play(touch[id], 0.173, 1.12, 0.213, 0.28)
    if (id === 'saltHoof') play('iron', 0.129, 1.54, 0.229)
    if (plates(s)) play('twang', 0.215, 0.95, 0.391)
    return
  }
  if (id === 'saltShoes') {
    if (!key && !s.flags.saltHeel && !s.flags[id]) return play('grit', 0.104, 1.21)
    if (opened('saltHeel')) {
      play('grit', 0.152, 1.04)
      return play('pin', 0.112, 0.91, 0.121)
    }
    if (key === 'front' || opened(id)) {
      play('boot', 0.163, 0.89)
      play('grit', 0.134, 0.92, 0.057)
      if (opened(id)) play('leaves', 0.151, 0.79, 0.243)
    }
    return
  }
  if (a.type === 'interact' && touch[id]) {
    play(touch[id], 0.113, 1.07)
    return
  }
  if (key && ['sluice', 'wheel', 'gears'].includes(id)) return water(play, old, s, id, key)
  if ((id === 'organ' && (key || s.flags.organ)) || (id === 'score' && (key === 'sun' || key === 'listen'))) {
    const n = key === 'sun' ? 2 : Number(key) || 0
    play('wood', 0.12, 1.4)
    play('gust', 0.124, 1.2, 0.047)
    if (key !== 'listen') play('pipe', 0.19, [0.86, 1.15, 1.42][n], 0.041)
    return
  }
  if (id === 'star' || id === 'seal' || id === 'net' || id === 'echo') {
    if (!key) return
    const index = Number(key)
    if (id === 'net') {
      play((['cord', 'boot', 'twang'] as const)[index], 0.184, 1.17)
      if (index === 1) play('leaves', 0.174, 0.89, 0.085)
    } else if (id === 'echo') play(index ? 'answer' : 'call', 0.176, index ? 1.28 : 1.61)
    else {
      play(id === 'star' ? 'glass' : 'pin', 0.133, 0.82 + index * 0.209)
      if (p?.kind === 'dialog') play(id === 'star' ? 'bell' : 'hinge', 0.15, 1.39, 0.119)
    }
    if (!s.puzzle[id]) play('wood', 0.142, 0.73, 0.142)
    return
  }
  if (key && ['wolf', 'rat', 'ghost'].includes(id)) {
    play(id === 'wolf' ? 'cord' : id === 'rat' ? 'grit' : 'paper', 0.163, 1 + (old.panel?.step || 0) * 0.092)
    if (opened(id)) play(id === 'wolf' ? 'leaves' : id === 'rat' ? 'iron' : 'bell', 0.144, 1.19, 0.096)
    return
  }
  switch (id) {
    case 'well':
      play('bubble', 0.176, 0.88)
      return play('splash', 0.114, 1.38, 0.113)
    case 'altar':
      return play('glass', 0.122, 0.78)
    case 'lamp':
      if (opened(id)) {
        play('spark', 0.157, 1.42)
        play('swish', 0.123, 0.86, 0.074)
      }
      return
    case 'candle':
      if (opened(id)) play('hiss', 0.154, 0.72)
      return
    case 'baker':
      if (opened(id)) {
        play('cloth', 0.14, 0.74)
        play('crack', 0.095, 0.76, 0.183)
      }
      return
    case 'bell':
      if (opened(id)) play('bronze', 0.205, 0.93)
      else for (let i = 0; i < 3; i++) play('bell', 0.099 - i * 0.017, 0.93, 0.252 * i)
      return
    case 'training':
      return play(key === 'guard' ? 'iron' : 'twang', 0.144, 0.91)
    case 'stairs':
      if (key)
        play(key === 'hero' ? 'iron' : key === 'ranger' ? 'twang' : key === 'mage' ? 'spark' : 'silk', 0.17)
      return
    case 'mailbag':
      if (opened(id)) play('paper', 0.157)
      return
    case 'letterTray':
      if (opened('mailDelivered')) {
        play('paper', 0.169)
        for (let i = 0; i < 4; i++) play('pin', 0.08, i % 2 ? 1.58 : 1.31, 0.197 + 0.314 * i)
      }
      return
    case 'forestWhistle':
      return play('pipe', 0.093, 2.97)
    default:
      chapters(play, old, s, id, key)
  }
}
