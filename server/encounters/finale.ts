import { construction, defenses, materials, stones, support, tideAt } from '../../shared/combat'
import { threatAt } from '../../shared/balance'
import type { Round, Scene } from './round'

const samples = ['发问前就响了', '重复第一棒', '填满本该空的一格']
const shore = ['西岸软泥', '两墩深水', '东岸涨落']
const tideSteps = ['发问', '辨认真回条', '开闸并带首队', '带末队', '关闸', '等潮']
function threat(r: Scene, round = r.b.round) {
  const phase = threatAt(r.f.id, round)
  return !r.enemies[0].hp && defenses[phase][3] ? '机械停转' : phase
}

export function forecastFinale(r: Scene) {
  const {
    b,
    f,
    s,
    enemies: [e]
  } = r
  const group = support(s)
  const marks = group.map((x) => x.mark).join(' → ')
  const phase = threat(r)
  switch (f.id) {
    case 'summitWatch': {
      f.batches ??= 0
      const last = s.party.find((a) => a.id === f.last)?.name ?? '无人'
      const ready = f.progress === f.goal && f.batches === 2
      const ferry = s.journey?.core === 'ferry'
      const step = ready
        ? '请' + last + '在新一班前交班。'
        : f.batches === 2
          ? '继续轮换守印。'
          : ferry
            ? '第 2、4 班解缆，漏班可补。'
            : f.reported
              ? '答下岗放行。'
              : '报上岗，下班再答。'
      const status = `轮值 ${f.progress}/${f.goal} · 上次 ${last} · 撤离 ${f.batches}/2 · 失守 ${f.misses}/${f.limit}`
      r.mark(e, ready ? '等候交班' : phase, '守印台')
      const hint = ready ? step : '换人接印。' + step + '下轮' + threat(r, b.round + 1) + '。'
      r.describe(status, hint, ready ? '交班' : phase)
      break
    }
    case 'summitRoad': {
      const ready = f.delivered ? materials[f.progress][1] + '到位' : '待运料'
      const status = `${marks} · ${ready} · 已建 ${f.progress}/${f.goal} · 偏移 ${f.misses}/${f.limit}`
      const instruction = f.delivered
        ? '现在' + construction[f.progress] + '。'
        : '挑一件合适的大料，下一轮施工。'
      r.mark(e, phase, shore[f.progress])
      r.describe(status, shore[f.progress] + '，' + instruction, phase)
      break
    }
    case 'summitTide': {
      const tide = tideAt(b.round)
      const status = `潮位 ${tide}/6 · 过闸 ${f.progress}/${f.goal} · 漏窗 ${f.misses}/${f.limit}`
      const signal = group.map((x) => x.name + x.signal).join('、')
      const hint = f.missed
        ? '安全闩已落下。可在候潮台整备，或派一人守候下一潮。'
        : tideSteps[tide - 1] + '。约定迟一格，第二个动作要改变。' + signal
      r.mark(e, f.missed ? '退潮' : phase, '潮闸')
      r.describe(status, hint, f.missed ? '候潮' : phase)
      break
    }
    case 'chorusDrum': {
      const status = `${marks} · 余带 ${f.goal - f.progress} · 铜片受阻 ${f.misses}/${f.limit}`
      const hint =
        f.progress === f.goal
          ? '把光交给幼龙，仍要保护铜片。'
          : '样本「' + samples[f.progress] + '」。找出对应的边碑。'
      r.mark(e, phase, phase === '抢拍' ? '鼓面' : phase === '侧风' ? '左翼' : '铜片')
      r.describe(status, hint, phase)
      break
    }
  }
}

function defense(r: Round) {
  const [skill, , event, mechanical] = defenses[r.phase]
  const stopped = mechanical && !r.enemies[0].hp
  if (stopped) return true
  const guarded = r.action(skill) || (skill === 'tension' && r.action('steady'))
  if (guarded) r.blocked(event)
  return !!guarded
}

function watch(r: Round) {
  const { f, s } = r
  if (r.action('handover')) return true
  if (f.progress === f.goal && f.batches === 2) {
    r.note('handover', '等末班守印者交班。')
    return false
  }
  const seal = r.action('seal')
  const held = defense(r)
  if (!held || !seal || seal.actor === f.last) {
    const reason = !held ? r.phase + '未挡住' : !seal ? '无人接印' : '同一人不能连守两班'
    r.miss(defenses[r.phase][2], reason + '，失守')
    return false
  }
  f.last = seal.actor
  f.progress = Math.min(f.goal, f.progress + 1)
  if (r.action('report')) f.reported = true
  const batch = r.action('launch', 'reply')
  if (batch) {
    const leader = support(s)[f.batches!]
    f.reported = false
    f.batches = f.batches! + 1
    r.note(batch.skill, (leader?.name ?? '接班人') + '接走第' + f.batches + '批人。')
  }
  return false
}

function road(r: Round) {
  const { f } = r
  if (!defense(r)) {
    r.miss(defenses[r.phase][2], r.phase + '挡住了施工，原有材料保留。偏移')
    return false
  }
  if (r.action('build')) {
    f.progress++
    f.delivered = false
  } else {
    const sent = r.action('send', 'steady')
    if (sent) {
      f.delivered = sent.target === materials[f.progress][0]
      if (!f.delivered) r.note('send', shore[f.progress] + '，这件材料不合适。已搬回船上。')
    }
  }
  return f.progress === f.goal
}

function tide(r: Round) {
  const { f, b } = r
  const current = tideAt(b.round)
  if (current === 6 || (f.missed && r.action('nextTide'))) {
    b.round += 6 - current
    f.missed = false
    r.note('wave', '潮水回落。两扇窗又亮起来了。')
    return false
  }
  if (f.missed) return false
  const guarded = defense(r)
  const reply = r.action('collect')
  const ok = [
    !!r.action('ask'),
    reply?.target === 'late',
    !!r.action('open') && !!r.action('lead'),
    !!r.action('follow'),
    !!r.action('close')
  ][current - 1]
  if (!guarded || !ok) {
    f.progress = 0
    f.missed = true
    const reason = !guarded
      ? r.phase + '未排除'
      : current === 2 && reply
        ? '这张回条没有按约定改变'
        : '错过了' + tideSteps[current - 1]
    r.miss(defenses[r.phase][2], reason + '，队伍退回候潮台。漏窗')
    return false
  }
  if (current === 3 || current === 4) f.progress++
  return current === 5 && f.progress === f.goal
}

function chorus(r: Round) {
  const { f } = r
  if (!defense(r)) {
    r.miss(defenses[r.phase][2], r.phase + '偏开了光束。铜片受阻')
    return false
  }
  const cut = r.action('cut')
  if (cut) {
    const index = stones.findIndex(([id]) => cut.target === id)
    if (index === f.progress) {
      f.progress++
      r.note('cut', stones[index][1] + '的带子断了。')
    } else r.miss('cut', stones[index][1] + '的样本是「' + samples[index] + '」，比错了。铜片受阻')
  }
  return !!r.action('light')
}

export function resolveFinale(r: Round) {
  switch (r.f.id) {
    case 'summitWatch':
      return watch(r)
    case 'summitRoad':
      return road(r)
    case 'summitTide':
      return tide(r)
    case 'chorusDrum':
      return chorus(r)
    default:
      throw new Error('未知的终章战斗')
  }
}
