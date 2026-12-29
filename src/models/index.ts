export type ActorLook = {
  id: string
  kind: string
  lead?: boolean
  weapon?: string | null
  armor?: string | null
  quality: 'near' | 'field'
  keepsake?: 'full' | 'empty'
  emptyHand?: boolean
}

import type { Object3D } from 'three'
import { Sculpt } from './sculpt'
import { heroes } from './heroes'
import { dragon } from './dragon'

export function dressActor(source: Object3D, look: ActorLook) {
  const sculpt = new Sculpt(source, look.quality === 'near')
  if (look.kind === 'dragon') dragon(sculpt, look)
  else if (['hero', 'ranger', 'mage', 'healer'].includes(look.kind)) heroes(sculpt, look)
  else throw new Error('未登记主角模型 ' + look.kind)
  const group = sculpt.finish()
  if (look.emptyHand)
    for (const piece of group.children) if (piece.name.startsWith('Weapon')) piece.visible = false
  return group
}
