import { FIGHTS, OBJECTIVES } from '../../shared/balance'
import { traction } from '../../shared/combat'
import type { Round, Scene } from './round'

const spans = ['桥头', '桥心', '风口', '北岸']
export function forecastRidge(r: Scene) {
  const { b, f, s, enemies, phase } = r
  const lead = enemies[0]
  const index = (b.round - 1) % 2
  const hint = FIGHTS[b.id].hint
  switch (f.id) {
    case 'ridgeBirds':
      f.progress = enemies.filter((e) => !e.hp).length
      r.mark(enemies[index], '俯冲', r.pick())
      r.mark(enemies[1 - index], '啄邮袋', '邮袋')
      r.describe(
        f.paper ? '纸屑纷飞 · 首次普攻减半' : '邮袋完好',
        hint,
        enemies
          .filter((e) => e.hp)
          .map((e) => e.name.slice(-2) + e.intent)
          .join(' · ')
      )
      break
    case 'ridgeRivets':
      r.mark(enemies[index], '拔板', '桥板')
      r.mark(enemies[1 - index], '撞击', r.pick())
      r.describe(
        `已固定 ${f.progress}/${f.goal}`,
        hint,
        enemies
          .filter((e) => e.hp)
          .map((e) => e.name[0] + '机' + e.intent)
          .join(' · ')
      )
      break
    case 'ridgeEscort': {
      f.pull ??= 0
      const idle = f.ally || !lead.hp
      if (idle) r.mark(lead, f.ally ? '牵引 +1' : '驱动杆已断', '邮车')
      else if (phase === '挥杆') r.mark(lead, phase, r.pick())
      else r.mark(lead, phase, '邮车')
      const threat = phase === '横风' ? phase : idle ? '平稳' : phase
      const gear = s.flags.ridgeRatchet ? (f.used ? '棘爪已弹起' : '棘齿轮可用') : '普通轮'
      const signal = f.ally ? '铜卫牵引 +1' : f.seen || s.flags.ridgeSignal ? '可摇铃' : '可观察旗语'
      r.describe(
        `${spans[f.progress]} ${f.progress}/${f.goal} · 牵引 ${f.pull}/${OBJECTIVES.ridgeEscort.pull} · 车损 ${f.misses}/${f.limit} · ${gear} · ${signal}`,
        f.ally ? '石伯已回铃，铜卫每轮帮拉一点。遇横风仍要卡盘。' : hint,
        threat
      )
    }
  }
}

export function resolveRidge(r: Round) {
  const { f, b, s, enemies, phase } = r
  const lead = enemies[0]
  const index = (b.round - 1) % 2
  switch (f.id) {
    case 'ridgeBirds': {
      const pecker = enemies[1 - index]
      r.strike(enemies[index], 'dive')
      f.paper = !!pecker.hp && !r.hit(pecker)
      if (pecker.hp) r.note('peck', f.paper ? '纸屑扑面，下轮第一次普攻减半。' : '雪翎鸟松开了邮袋。', pecker)
      return !enemies.some((e) => e.hp)
    }
    case 'ridgeRivets':
      if (!enemies.some((e) => e.hp)) {
        f.progress = f.goal
        r.note('press', '两台机器都停了。工匠钉牢了余下的桥板。')
        return true
      }
      if (r.action('press') && ++f.progress === f.goal) return true
      if (enemies[index].hp) {
        if (r.action('lever')) r.blocked('pry', enemies[index])
        else if (f.progress) {
          f.progress--
          r.note('pry', '拨杆翘起，一块板被拔走了。', enemies[index])
        } else r.note('pry', '拨杆翘起，没有够到桥板。', enemies[index])
      }
      r.strike(enemies[1 - index], 'ram')
      return false
    case 'ridgeEscort': {
      const max = OBJECTIVES.ridgeEscort.pull
      f.pull = Math.min(max, (f.pull || 0) + traction(r.moves) + Number(!!f.ally))
      if (r.action('observe')) f.seen = true
      const active = lead.hp && !f.ally
      if (active && phase === '挥杆') r.strike(lead, 'swing')
      const hazard = phase === '横风' || (!!active && phase === '收桥')
      let blocked = hazard && !r.action('clamp', 'steady')
      if (blocked && s.flags.ridgeRatchet && !f.used) {
        f.used = true
        blocked = false
        r.note('ratchet', '棘爪弹起！自动卡住了绞盘。')
      }
      const hit = phase === '横风' ? 'gust' : 'retract'
      if (hazard && !blocked) r.blocked(hit)
      if (blocked) r.miss(hit, phase + '拦住车轮，牵引保留。车损')
      else if (f.pull === max && s.party.some((a) => a.hp)) {
        f.pull = 0
        r.note('advance', '阿谷摇旗，邮车驶到' + spans[f.progress++] + '！')
      }
      if (f.progress === f.goal) return true
      if (r.action('bell') && f.misses < f.limit) {
        f.ally = true
        r.note('answer', '石伯在北岸挥旗答铃。铜卫伸出双臂，接下来每轮牵引加一。')
      }
      return false
    }
    default:
      throw new Error('北岭遇到未知机关')
  }
}
