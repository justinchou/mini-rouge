import { Body, type Side, foot, plant, sin, cos, PI, mix, ramp, pulse, face, sides } from './body'

const stride = (run: boolean) => (run ? 1.77 : 1.06)
function sole(t: number, run: boolean, weight: number) {
  const stance = run ? 0.31 : 0.555
  const u = Math.min(1, t / stance)
  const swing = Math.max(0, (t - stance) / (1 - stance))
  const front = run ? 0.21 : 0.245
  const z = front - stride(run) * stance * (u - ramp(swing, 0.05, 0.87))
  const pitch =
    mix(run ? 0.19 : -0.18, 0, ramp(u, 0, 0.27)) +
    (run ? 0.61 : 0.39) * (ramp(u, 0.57, 1) - ramp(swing, 0.03, 0.79)) +
    (run ? 0.19 : -0.18) * ramp(swing, 0.68, 1)
  return foot(mix(0.012, z, weight), (run ? 0.205 : 0.089) * sin(PI * swing) ** 1.4 * weight, pitch * weight)
}

export const takeoff = 0.147,
  apex = 0.431,
  landing = 0.715,
  recovered = 0.918

export class Travel {
  private cycle = 0
  private blend = 0
  private jumpTime = recovered
  private idle = 0
  private elapsed = 0
  private run = 0
  get jumping() {
    return this.jumpTime < recovered
  }
  jump() {
    if (!this.jumping) this.jumpTime = 0
  }
  advance(dt: number, distance: number, walking: boolean, running: boolean) {
    this.elapsed += dt
    const before = this.jumpTime
    this.jumpTime = Math.min(recovered, before + dt)
    const t = this.jumpTime
    const previous = this.cycle
    const step = walking && !this.jumping
    this.run = mix(this.run, Number(running), ramp(dt * 10, 0, 0.52))
    this.blend = Math.max(0, Math.min(1, this.blend + (step ? dt : -dt) * 8))
    if (step) this.cycle += Math.min(0.46, distance / mix(stride(false), stride(true), this.run))
    const contact = Math.floor(previous * 2) !== Math.floor(this.cycle * 2)
    this.idle = walking || this.jumping ? 0 : this.idle + dt
    const rustle = this.idle > 4.9
    if (rustle) this.idle = 0
    return {
      foot: contact ? ((this.cycle % 1 < 0.5 ? 'L' : 'R') as Side) : undefined,
      jump: before < takeoff && t >= takeoff,
      air: before < apex && t >= apex,
      land: before < landing && t >= landing,
      rustle
    }
  }
  pose(body: Body) {
    const w = this.blend,
      run = this.run,
      t = this.cycle % 1,
      theta = 2 * PI * t
    const kind = body.look.kind,
      heavy = kind === 'hero',
      robe = kind === 'mage' || kind === 'healer'
    const clock = this.elapsed + ({ hero: 0, ranger: 1.7, mage: 2.5, healer: 3.1 }[kind] ?? 0)
    const b = body.sample('Idle', (clock * (heavy ? 0.34 : 0.41)) % 1)
    const breathing = sin(clock * 2.14)
    b.Torso.rotation.z += 0.025 * sin(clock * 1.48) * (1 - w)
    b.Torso.rotation.x += (heavy ? 0.066 : kind === 'healer' ? -0.035 : 0.006) + w * mix(0.062, 0.31, run)
    b.Torso.rotation.y += cos(theta) * w * (robe ? 0.09 : 0.164)
    b.Head.rotation.x -= w * mix(0.047, 0.214, run)
    b.Head.rotation.y -= cos(theta) * w * 0.099
    face(b, clock, sin(clock * 1.48), w * run * 0.43)
    b.Cape.rotation.x += w * (mix(0.24, 0.59, run) + 0.078 * sin(theta * 2 - 0.64))
    b.Cape.rotation.z += w * 0.093 * sin(theta + 0.48)
    if (b.Tassel) b.Tassel.rotation.z += 0.16 * breathing + w * 0.32 * sin(theta)
    for (const s of sides) {
      const sign = s === 'L' ? 1 : -1
      const swing = sign * cos(theta - 0.45) * w * mix(robe ? 0.21 : 0.36, 0.67, run)
      b['Arm' + s].rotation.x += swing
      b['Arm' + s].rotation.z += sign * (0.063 + 0.039 * breathing + w * 0.117)
      b['Elbow' + s].rotation.x -= 0.073 + w * (0.21 + 0.31 * run + 0.095 * sign * sin(theta))
      b['Grip' + s].rotation.x += w * (0.21 + 0.19 * run) - swing * (robe ? 0.94 : 0.71)
    }
    const stance = (u: number) => {
      const a = sole(u, false, w),
        b = sole(u, true, w)
      return foot(mix(a.z, b.z, run), mix(a.lift, b.lift, run), mix(a.pitch, b.pitch, run))
    }
    let height = mix(
      heavy ? 0.535 : 0.554,
      mix(0.528 - 0.026 * cos(theta * 2), 0.506 - 0.079 * cos(theta * 2 - 1.86), run),
      w
    )
    let left = stance(t),
      right = stance((t + 0.5) % 1)
    if (this.jumping) {
      const p = this.jumpTime
      const bend = pulse(p, 0, 0.091, 0.091, takeoff) + 0.95 * pulse(p, landing, 0.78, 0.78, recovered)
      const air = ramp(p, 0.083, 0.255) * (1 - ramp(p, 0.548, landing))
      const arc = Math.max(0, 1 - ((p - apex) / (landing - apex)) ** 2)
      const swing = pulse(p, 0.085, 0.239, 0.293, 0.64)
      const rise = pulse(p, 0.085, takeoff, landing - 0.05, landing)
      b.Torso.rotation.x += 0.47 * bend - 0.16 * air
      b.Head.rotation.x -= 0.269 * bend + 0.068 * swing
      b.Cape.rotation.x += 0.51 * air + 0.35 * bend
      for (const s of sides) {
        const k = s === 'L' ? 1 : -1
        b['Arm' + s].rotation.x += 0.35 * bend - swing * (0.86 + 0.44 * k)
        b['Arm' + s].rotation.z += k * 0.51 * air
        b['Elbow' + s].rotation.x -= 0.43 * air
        b['Grip' + s].rotation.x += 0.83 * swing - 0.55 * bend
      }
      height = 0.54 + 0.414 * arc - 0.151 * bend
      left = foot(0.052 + 0.126 * air, 0.414 * arc + 0.148 * air, 0.24 * rise)
      right = foot(0.012 - 0.239 * air, 0.414 * arc + 0.089 * air, 0.56 * air)
    }
    plant(b, height, left, right)
  }
}
