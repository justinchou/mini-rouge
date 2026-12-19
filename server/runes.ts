import type { GameState, Role } from '../shared/game'

// 每名新伙伴只能在入队时选择一项训练，作为反复试玩时的成长分支。
const training: Record<Role, [string, string]> = {
  hero: ['晨光的倒影', '剑刃上的光与护盾上的光，哪一种让你想起太阳？'],
  ranger: ['弓匠的赠礼', '师父只给了我一段银丝。你说缠在弓弦上好，还是织进肩甲里好？'],
  mage: ['最后一颗雷晶', '剩下这颗雷晶可以嵌进杖尖，也可以别在斗篷上。先说好，碰杖尖还是会竖头发。'],
  healer: [
    '祝福的颜色',
    '朝霞织成的祷带只够打一个结。系在杖上，我就能呼唤更强的光，系在袖口，我可以站得更稳。'
  ]
}

export function train(s: GameState, id: string) {
  if (!['seal', 'net', 'mage', 'healer'].includes(id)) return
  const step = id === 'seal' ? 0 : s.party.length - 1
  const trainee = s.party[step]
  const [title, text] = training[trainee.id]
  s.panel = {
    point: 'training',
    kind: 'dialog',
    title,
    text,
    speaker: trainee.name,
    step,
    canClose: false,
    choices: [
      { id: 'power', label: '强化武器 · 攻击 +3' },
      { id: 'guard', label: '强化护具 · 防御 +3' }
    ]
  }
}

export function learn(s: GameState, step: number, id: string) {
  const a = s.party[step]
  const power = id === 'power'
  if (power) a.atk += 3
  else a.def += 3
  const skill = {
    hero: '4 级时，旭日斩对蓄力敌人造成额外伤害。',
    ranger: '4 级时，破甲箭可完全穿透目标的护甲。',
    mage: '4 级时，雷鸣对厚甲敌人特别有效。',
    healer: '4 级时，祈愿可以额外恢复 18 点生命。'
  }
  s.flags[a.id + '_' + id] = true
  s.panel = {
    point: 'note',
    kind: 'dialog',
    title: a.name + ' · ' + a.job,
    text: (power ? '攻击' : '防御') + '永久提升了 3 点。' + skill[a.id],
    step: 0,
    canClose: false,
    choices: []
  }
}
