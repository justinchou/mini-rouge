export type ActorLook = {
  id: string
  kind: string
  lead?: boolean
  weapon?: string | null
  armor?: string | null
  quality: 'near' | 'field'
  wide?: boolean
  keepsake?: 'full' | 'empty'
  emptyHand?: boolean
}

import type { Object3D, SkinnedMesh } from 'three'
import { Sculpt } from './sculpt'
import { heroes } from './heroes'
import { dragon } from './dragon'

export function dressActor(source: Object3D, look: ActorLook) {
  const sculpt = new Sculpt(source, look.quality === 'near')
  if (look.kind === 'dragon') dragon(sculpt, look)
  else if (['hero', 'ranger', 'mage', 'healer'].includes(look.kind)) heroes(sculpt, look)
  else throw new Error('未登记主角模型 ' + look.kind)
  const group = sculpt.finish()
  if (look.kind === 'dragon' && look.wide) {
    // 勺子特写与全桌远景沿用同一套骨架。切镜时只切换网格，保留当前动作和表情。
    const field = new Sculpt(source, false)
    dragon(field, look, false)
    const body = group.getObjectByName('Body') as SkinnedMesh
    const wide = field.finish(body).getObjectByName('Body')!
    wide.name = 'WideBody'
    wide.visible = false
    group.add(wide)
  }
  if (look.emptyHand)
    for (const piece of group.children) if (piece.name.startsWith('Weapon')) piece.visible = false
  return group
}
