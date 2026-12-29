import { Clay } from '../world/clay'
import type { Tool } from './tasks'

const gold = 0xefa844,
  iron = 0x354056,
  brass = 0xc26d36,
  cream = 0xffe4af,
  wood = 0x8f4b34,
  red = 0xcf3432

// 单件工具只用一份几何与材质，原点在握柄中心。
export function handTool(tool: Tool, object?: string) {
  const m = new Clay()
  if (tool === 'flag' || tool === 'hammer' || tool === 'rod' || tool === 'hook') {
    m.cylinder(wood, [0, 0.14, 0], 0.024, 0.028, 0.65, 12)
    for (const y of [-0.14, 0.14, 0.428]) m.cylinder(gold, [0, y, 0], 0.031, 0.034, 0.041)
    for (let i = -3; i <= 3; i++) m.cylinder(i % 2 ? iron : brass, [0, 0.024 * i, 0], 0.031, 0.031, 0.026)
  }
  if (tool === 'flag') {
    const hue = object === 'short' ? red : object === 'long' ? 0x64bbb5 : 0xf9b544
    m.ball(gold, [0, 0.483, 0], [0.046, 0.058, 0.046])
    m.tri(hue, [0, 0.425, 0], [0, 0.217, 0], [0.021, 0.367, 0.394])
    if (object !== 'short') m.tri(hue, [0, 0.211, 0], [0.021, 0.368, 0.394], [-0.023, 0.13, 0.38])
    m.bar(cream, [0, 0.42, 0], [0.02, 0.367, 0.39], 0.009)
  } else if (tool === 'hammer') {
    m.cylinder(iron, [0, 0.361, 0], 0.08, 0.09, 0.27, 8, [1.57, 0, 0])
    for (const s of [-1, 1]) m.cylinder(gold, [0, 0.361, s * 0.096], 0.093, 0.096, 0.023, 8, [1.57, 0, 0])
    m.cylinder(brass, [0, 0.356, 0], 0.099, 0.099, 0.069, 8, [1.57, 0, 0])
  } else if (tool === 'hook' || tool === 'loop') {
    const y = tool === 'hook' ? 0.445 : 0.16
    for (let i = 0; i < 3; i++) m.ring(i === 1 ? gold : brass, [0, y, 0.027 * (i - 1)], 0.13, 0.019)
    m.bar(iron, [0, y - 0.084, 0], [0.09, y + 0.08, 0], 0.017)
  } else if (tool === 'bell' || tool === 'lamp') {
    m.ring(gold, [0, -0.078, 0], 0.092, 0.019)
    m.cylinder(brass, [0, -0.184, 0], 0.042, 0.127, 0.108)
    m.ball(tool === 'lamp' ? 0xffde6a : gold, [0, -0.27, 0], [0.109, 0.121, 0.109])
    for (const y of [-0.213, -0.346]) m.cylinder(gold, [0, y, 0], 0.128, 0.134, 0.029, 14)
    if (tool === 'lamp') {
      for (let i = 0; i < 6; i++)
        m.cylinder(
          iron,
          [0.109 * Math.sin(i * 1.047), -0.282, 0.109 * Math.cos(i * 1.047)],
          0.012,
          0.014,
          0.158
        )
    } else m.cylinder(brass, [0, -0.273, 0], 0.074, 0.14, 0.136, 18)
  } else if (tool === 'plate' || tool === 'book') {
    m.box(tool === 'book' ? wood : gold, [0, 0.084, 0.023], [0.211, 0.232, 0.05])
    m.box(cream, [0, 0.086, 0.033], [0.188, 0.207, 0.044])
    m.ring(red, [0, 0.116, 0.061], 0.049, 0.01)
    for (const y of [0.014, 0.039]) m.box(brass, [0, y, 0.059], [0.135, 0.009, 0.006])
  } else if (tool === 'shield') {
    m.cylinder(iron, [0, 0, 0.083], 0.273, 0.264, 0.048, 22, [1.57, 0, 0])
    m.ring(gold, [0, 0, 0.112], 0.254, 0.022)
    m.ball(brass, [0, 0, 0.133], [0.105, 0.103, 0.044])
  }
  const mesh = m.mesh()
  mesh.name = tool
  return mesh
}
