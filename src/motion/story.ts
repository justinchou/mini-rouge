import * as T from 'three'
import type { Action, GameState } from '../../shared/game'
import type { Pawn } from '../actor'
import {
  Body,
  face,
  foot,
  follow,
  plant,
  ramp,
  pulse,
  sides,
  sin,
  PI,
  worldRotation,
  mix,
  curl
} from './body'
import { dragon, handHeight } from './combat'
import { operate } from './tasks'

type Beat =
  | 'Kneel'
  | 'Trust'
  | 'Meet'
  | 'Offer'
  | 'Receive'
  | 'Palm'
  | 'Print'
  | 'Look'
  | 'Release'
  | 'Nuzzle'
  | 'Ring'
  | 'Chime'
  | 'Open'
  | 'Stamp'
  | 'TestWing'
  | 'Glide'
  | 'Greet'
  | 'Paw'
  | 'Lift'
  | 'Carry'
  | 'Take'
  | 'Turn'
  | 'Knot'
  | 'Grab'
  | 'Shove'
  | 'Study'
  | 'Signal'
  | 'Duck'
  | 'Breakfast'
  | 'Peek'
  | 'Call'
  | 'Guide'
export type Moment = { key: Beat; peer?: Pawn; t: number }

// 对话中保持的状态由当前进度决定。只有一次性操作依赖上一帧剧情。
export function directStory(s: GameState, pawns: Map<string, Pawn>, before?: GameState, action?: Action) {
  const p = s.panel,
    step = p?.step ?? 0,
    id = p?.point
  const hero = pawns.get(s.party[0]?.id),
    baby = pawns.get('baby'),
    mother = pawns.get('mother'),
    bell = pawns.get('bell')
  let lead: Beat | undefined, child: Beat | undefined, adult: Beat | undefined, ring: Beat | undefined
  if (id === 'dragonIntro' && step >= 6) {
    lead = step === 7 ? 'Offer' : 'Kneel'
    child = step === 7 ? 'Meet' : 'Trust'
  } else if (p?.kind === 'ending' && step < 13) {
    lead = step === 8 ? 'Offer' : step === 3 ? 'Ring' : step <= 5 ? 'Kneel' : undefined
    child =
      step === 0
        ? 'TestWing'
        : step === 8
          ? 'Receive'
          : step === 7
            ? 'Greet'
            : step <= 5
              ? 'Trust'
              : undefined
    adult = step === 6 ? 'Glide' : step === 7 ? 'Greet' : step >= 10 ? 'Lift' : undefined
    ring = step === 3 ? 'Chime' : step >= 10 ? 'Carry' : undefined
  } else if (id === 'summitPalm' || (before?.panel?.point === 'summitPalm' && id === 'summitAside')) {
    const prints = id === 'summitPalm' && s.puzzle.summitPalm === 1
    lead = prints ? 'Palm' : id === 'summitAside' ? 'Release' : 'Kneel'
    child = prints ? 'Print' : id === 'summitAside' ? 'Nuzzle' : 'Look'
    adult = prints ? 'Stamp' : undefined
  } else if (id === 'summitDoor') {
    lead = s.puzzle.summitDoor === 1 ? 'Take' : s.puzzle.summitDoor === 2 ? 'Turn' : undefined
    if (s.flags.ridgePaw && lead === 'Take') child = 'Paw'
  } else if (id === 'summitMeal') lead = child = 'Breakfast'
  else if (id === 'summitAnswer') child = 'Call'
  else if (s.journey?.finale === 'chorus' && (id === 'summitDescent' || id?.startsWith('summitGuide')))
    child = 'Guide'
  else if (id === 'seal' && step >= 3) lead = 'Open'
  else if (before && s.flags.ridgePaw && !before.flags.ridgePaw) child = 'Paw'
  else if (id === 'ridgeBreakfast') child = 'Peek'
  else if (before && action && action.type === 'choose') {
    const choices: Record<string, Beat> = {
      stamp: 'Stamp',
      thread: 'Knot',
      rope: 'Knot',
      loop: 'Knot',
      tie: 'Knot',
      grip: 'Grab',
      take: 'Grab',
      press: 'Shove',
      push: 'Shove',
      pull: 'Shove',
      turn: 'Turn',
      lift: 'Grab',
      signal: 'Signal',
      send: 'Signal',
      look: 'Study',
      read: 'Study',
      rub: 'Study',
      touch: 'Grab',
      clip: 'Grab',
      hang: 'Grab'
    }
    lead = action.id === 'try' && before.panel?.point === 'outpostHigh' ? 'Duck' : choices[action.id]
  }
  baby?.act(child, hero, !before)
  hero?.act(lead, lead === 'Ring' ? bell : baby, !before)
  if (id === 'summitMeal' || before?.panel?.point === 'summitMeal') {
    for (const ally of s.party.slice(1))
      pawns.get(ally.id)?.act(id === 'summitMeal' ? 'Breakfast' : undefined, baby, !before)
  }
  mother?.act(adult, bell, !before)
  bell?.act(ring, mother, !before)
}

// 铜片贴耳后，手与头同步撤开，留出幼龙眨眼回望的间隙。
const listen = (t: number) => 1 - ramp(t, 1.27, 1.78)

function companion(body: Body, { key, t }: Moment, clock: number) {
  const taste = key === 'Breakfast' ? 0.5 - 0.5 * Math.cos(5 * t) : 0
  const blink = key === 'Meet' ? pulse(t, 1.59, 1.74, 1.8, 1.95) : 0.7 * taste ** 5
  dragon(body, 'Idle', 0.175 + 0.024 * sin(clock * 2), clock, false, blink)
  const b = body.b,
    mother = body.look.id === 'mother'
  if (key === 'Breakfast') {
    b.Head.rotation.x += 0.062 * taste
    b.Jaw.rotation.x += 0.091 * taste
  } else if (key === 'Peek') {
    b.Head.rotation.x -= 0.36 + 0.062 * sin(t * 3)
    b.Head.rotation.y += 0.22
    if (b.Token) b.Token.rotation.y -= 0.46 + 0.18 * sin(t * 4)
  } else if (key === 'Guide' || key === 'Call') {
    const flying = key === 'Guide'
    const cry = pulse(t, 0.25, 0.57, 0.62, 0.85) + pulse(t, 0.88, 1.13, 1.21, 1.38)
    b.Head.rotation.x -= flying ? 0.07 : 0.185 + 0.22 * cry
    b.Jaw.rotation.x += flying ? 0 : 0.38 * cry
    if (flying) b.Root.position.y = 0.64 + 0.075 * sin(t * 7.3)
    for (const s of sides) {
      const k = s === 'L' ? 1 : -1
      b['Wing' + s].rotation.z += k * (flying ? 0.17 + 0.52 * sin(t * 7.3 + 0.9) : 0.16 * cry)
      b['WingTip' + s].rotation.z += k * (flying ? 0.26 * sin(t * 7.3 + 0.39) : 0.08 * cry)
      if (flying) b['Foot' + s].rotation.x += 0.67
    }
  } else if (key === 'Glide') {
    const settle = 1 - ramp(t, 0, 1.12)
    b.Root.position.y = 1.6 * settle
    b.Torso.position.y -= 0.14 * pulse(t, 0.8, 1.09, 1.12, 1.48)
    for (const s of sides) {
      const k = s === 'L' ? 1 : -1
      b['Wing' + s].rotation.z += k * settle * (0.53 + 0.43 * sin(t * 12))
      b['WingTip' + s].rotation.z += k * 0.49 * settle * sin(t * 12 - 0.38)
      b['Foot' + s].rotation.x -= 0.47 * settle
    }
  } else if (key === 'TestWing') {
    for (const s of sides) {
      const k = s === 'L' ? 1 : -1,
        u = s === 'L' ? t - 0.63 : t
      const lift = pulse(u, 0.05, 0.41, 0.53, 1.14) * (s === 'L' ? 0.67 : 1)
      b['Wing' + s].rotation.z += k * 0.77 * lift
      b['WingTip' + s].rotation.z += k * 0.37 * pulse(u, 0.25, 0.63, 0.68, 1.23)
      for (let j = 0; j < 4; j++) b['Ray' + j + s].rotation.z += k * (j - 1.5) * 0.117 * lift
    }
  } else if (key === 'Paw' || key === 'Stamp' || key === 'Lift') {
    const carry = key === 'Lift'
    const wave = carry
      ? ramp(t, 0.18, 1)
      : key === 'Paw'
        ? ramp(t, 0.025, 0.42)
        : pulse(t, 0.025, 0.31, 0.58, 0.9)
    const paw = key === 'Paw'
    const toe = paw ? 'L' : 'R'
    b.Head.rotation.x += carry ? 0.13 : (paw ? -0.316 : 0.26) * wave
    b.Torso.rotation.z += 0.084 * wave
    b['Foot' + toe].rotation.x -= wave * (carry ? 1.21 : 0.64)
    if (carry) {
      b.FootR.position.y += 0.48 * wave
      b.Torso.rotation.x -= 0.23 * wave
    }
    if (key === 'Paw') {
      b.FootL.rotation.x -= 0.054 * wave
      b.FootL.position.y += 0.162 * wave
      b.FootL.position.x -= 0.134 * wave
      b.FootL.position.z += 0.224 * wave
      b.Head.rotation.y += 0.19 * wave
    }
    for (let j = 0; j < 3; j++) b['Toe' + j + toe].rotation.x += (j === 2 ? -0.48 : 0.47) * wave
  } else if (key === 'Greet') {
    const hug = pulse(t, 0.02, 0.66, 0.86, 1.54)
    b.Head.rotation.x += hug * (mother ? 0.45 : -0.28)
    b.Head.rotation.z += hug * (mother ? 0.12 : -0.21)
    b.Torso.position.z += 0.24 * hug
  } else {
    const hand = key === 'Print' || key === 'Look' || key === 'Nuzzle'
    const glance = key === 'Meet' ? pulse(t, 0, 0.18, 0.64, 1.16) : 1 - ramp(t, 0.23, 0.86)
    const close = key === 'Receive' || hand
    const approach = hand
      ? 0.699
      : close
        ? 0.185 + 0.514 * ramp(t, 0.15, 1.23)
        : key === 'Meet'
          ? 0.192 + 0.23 * ramp(t, 0, 0.69) * listen(t)
          : 0.217 * ramp(t, 0.81, 1.51)
    b.Root.position.z += approach
    b.Root.position.x -= 0.073 * approach
    const turn = hand
      ? 1
      : close
        ? ramp(t, 0.07, 1.1)
        : key === 'Meet'
          ? -0.58 * ramp(t, 0.07, 0.74) * listen(t)
          : 0
    b.Head.rotation.set(0.011 + 0.159 * glance - 0.34 * turn, -0.115 + 1.07 * turn, -0.015 - 0.065 * glance)
    if (key === 'Meet') {
      // 幼龙侧耳时钟沿往后滑，给主角的脸和递铜片的手留出空隙。
      const tilt = ramp(t, 0.19, 0.81) * listen(t)
      b.BellRing.position.z -= 0.265 * tilt
      b.BellRing.position.y += 0.065 * tilt
      b.BellRing.rotation.x -= 0.092 * tilt
    }
    b.FootL.rotation.x -= 0.36 * pulse(t, 0.32, 0.61, 0.68, 1.02)
    b.HindR.rotation.x -= 0.21 * pulse(t, 0.64, 0.76, 0.93, 1.24)
    if (key === 'Nuzzle') {
      const dip = pulse(t, 0.21, 0.66, 0.73, 1.19)
      b.Head.rotation.y -= 0.48 * dip
      b.Head.rotation.x += 0.31 * dip
      b.Head.position.z += 0.07 * dip
    }
    if (hand && b.Token) {
      const hold = key === 'Nuzzle' ? 1 - ramp(t, 0.09, 0.58) : key === 'Print' ? ramp(t, 0.13, 0.64) : 0
      worldRotation(b.Token, 0.19, PI + 0.13 * sin(t * 5), 0, key === 'Nuzzle' ? hold : 1)
      b.Token.position.y += 0.09 * hold
      b.Token.position.z += 0.029 * hold
      b.Token.scale.setScalar(1 + 0.42 * hold)
    }
  }
}

function kneel(body: Body, { key, t, peer }: Moment, clock: number) {
  const b = body.sample('Idle', 0)
  body.weapons(false, false)
  const crouch = key === 'Kneel' ? ramp(t, 0, 0.67) : 1
  const meet = key === 'Palm' || key === 'Offer'
  const whisper = meet && !peer?.freed
  const hold = whisper ? listen(t) : 1
  const reach = meet ? ramp(t, 0.16, 1.12) * hold : 0
  const ring = key === 'Ring' ? pulse(t, 0, 0.23, 0.24, 0.5) + pulse(t, 0.79, 1.05, 1.06, 1.34) : 0
  plant(
    b,
    mix(0.545, 0.214, crouch),
    foot(0.012 + 0.143 * crouch),
    foot(0.012 + 0.295 * crouch, 0.092 * pulse(t, 0, 0.29, 0.31, 0.59))
  )
  b.Torso.rotation.set((0.226 + 0.012 * sin(clock * 2)) * crouch - 0.094 * reach, 0.158 * crouch, 0)
  b.Head.rotation.set(0.027 * crouch + 0.12 * ring, -0.11 * crouch, 0.01)
  b.ArmR.rotation.set(
    -0.688 * crouch + (whisper ? -0.465 : 0.224) * reach - 0.63 * ring,
    0.663 * crouch,
    0.093 * crouch
  )
  b.ElbowR.rotation.x = -0.592 * crouch + 0.21 * reach
  b.ArmL.rotation.set(0.514 * crouch, 0, 0.11 * crouch)
  b.ElbowL.rotation.x = -0.354 * crouch
  b.GripL.rotation.set(0.04, 0.08, 0.077)
  worldRotation(b.GripR, 0, PI / 2, PI / 2, crouch)
  b.Cape.rotation.x += 0.49 * crouch
  curl(b, 'R', 0.18 * ring)
  face(b, clock, -0.61)
  if ((meet || key === 'Ring') && peer?.getObjectByName('Torso')) {
    if (key === 'Palm') peer.align('Print', t, clock)
    if (whisper) peer.align('Meet', t, clock)
    if (whisper) {
      b.Torso.rotation.x -= 0.205 * reach
      b.Head.rotation.x += 0.22 * reach
      b.Head.position.z -= 0.076 * reach
      b.ArmR.rotation.x += 0.231 * reach
    }
    b.Torso.rotation.z += (whisper ? -0.013 : 0.32) * reach
    if (key === 'Ring') peer.align('Chime', t, clock)
    const to =
      key === 'Ring'
        ? peer.anchor('BellRing', -0.38, -0.39, 0.48)
        : key === 'Palm'
          ? peer.anchor('Token')
          : whisper
            ? peer.anchor('EarL')
            : peer.anchor('Torso', 0.065, 0.002, 1.162)
    if (key === 'Ring') {
      b.Torso.rotation.y += 0.72 * ring
      handHeight(body, new T.Vector3(), to.y - 0.058, ring)
    }
    worldRotation(b.GripR, 0, PI / 2, PI / 2, crouch)
    const palm = b.GripR.localToWorld(new T.Vector3(0.058, 0.003, 0.094))
    const diff = body.mesh.worldToLocal(to).sub(body.mesh.worldToLocal(palm))
    const weight = key === 'Ring' ? ring : ramp(t, 0.53, 1.15) * hold
    b.Torso.position.y += T.MathUtils.clamp(diff.y, -0.062, 0.06) * weight
    b.Root.position.addScaledVector(
      diff.setY(0).clampLength(0, whisper || key === 'Ring' ? 0.497 : 0.357),
      weight
    )
    b.Finger0R.rotation.x += 0.23 * weight
  }
  if (meet && b.Token) {
    const lift = whisper ? 1 - ramp(t, 0.57, 1.1) * hold : 1
    const center = b.GripR.localToWorld(new T.Vector3(0.058 + 0.075 * lift, 0.003, 0.094))
    follow(b.Token, center, ramp(t, 0, 0.48))
    worldRotation(b.Token, 0.19, PI * ramp(t, 0.34, 1.13), -0.16)
  }
}

export function scenePose(body: Body, m: Moment, clock: number) {
  const { key, t, peer } = m
  if (body.look.id === 'bell') {
    const b = body.sample('Idle', 0)
    if (key === 'Carry' && peer?.getObjectByName('Toe1R')) {
      peer.align('Lift', t, clock)
      const pos = peer.anchor('Toe1R', 0, 0, 0.08)
      const ring = b.BellRing.getWorldPosition(new T.Vector3())
      const local = body.mesh.worldToLocal(pos).sub(body.mesh.worldToLocal(ring))
      b.Root.position.addScaledVector(local, ramp(t, 0, 0.83))
    } else {
      const sway = (u: number) => (u > 0 ? 0.065 * sin(19 * u) * Math.exp(-u * 3.2) : 0)
      b.Root.rotation.z = sway(t - 0.23) + sway(t - 1.05)
    }
  } else if (body.look.kind === 'dragon') companion(body, m, clock)
  else if (key === 'Breakfast') {
    const b = body.sample('Idle', (clock * 0.45) % 1)
    const turn = peer ? body.mesh.worldToLocal(peer.getWorldPosition(new T.Vector3())) : new T.Vector3()
    const glance = T.MathUtils.clamp(Math.atan2(turn.x, turn.z), -0.87, 0.87) * ramp(t, 0.03, 0.46)
    b.Head.rotation.y += glance
    b.Head.rotation.x += 0.084 + 0.048 * sin(t * 5)
    b.Torso.rotation.x += 0.09
    b.ArmR.rotation.x -= 0.7 * pulse(t, 0, 0.46, 0.69, 1.27)
    face(b, clock, glance)
    body.weapons(false, false)
  } else if (key === 'Open') {
    const b = body.sample('Idle', 0.173)
    b.Head.rotation.x += 0.31
    if (b.Token) {
      const hold = ramp(t, 0, 0.52)
      b.ArmR.rotation.set(-0.64, 0.42, -0.05)
      b.ElbowR.rotation.x = -0.81
      handHeight(body, new T.Vector3(), 0.872, 1)
      worldRotation(b.GripR, 0, 0.8, PI / 2)
      follow(b.Token, b.GripR.localToWorld(new T.Vector3(0.137, 0.003, 0.078)), hold)
      worldRotation(b.Token, -0.27, 0.3 + PI * pulse(t, 0.31, 0.74, 1.25, 1.91), -0.11, hold)
    }
  } else if (key === 'Release') kneel(body, { key: 'Palm', t: Math.max(0, 1.16 - t * 1.49), peer }, clock)
  else if (['Kneel', 'Ring', 'Offer', 'Palm'].includes(key)) kneel(body, m, clock)
  else {
    const moves: Partial<Record<Beat, string>> = {
      Take: 'collect',
      Turn: 'inspect',
      Stamp: 'fake',
      Grab: 'pass',
      Shove: 'lever',
      Knot: 'buckle',
      Study: 'inspect',
      Duck: 'press',
      Signal: 'report'
    }
    if (t > 0.98) return false
    operate(body, moves[key]!, t / 0.98)
  }
  return true
}
