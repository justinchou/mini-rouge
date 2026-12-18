import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three'
test('Blender hero loads in Three.js with a skinned mesh, motion and a ground-level origin', async()=>{
 const bin=await readFile('public/models/hero.glb')
 const model=await new GLTFLoader().parseAsync(new Uint8Array(bin).buffer,'')
 const names=new Set(model.animations.map(a=>a.name))
 for(const name of ['Idle','Walk','Attack'])assert.ok(names.has(name),[...names].join(','))
 let skinned=false
 model.scene.traverse(obj=>{if(obj.type==='SkinnedMesh')skinned=true})
 assert.ok(skinned)
 const box=new Box3().setFromObject(model.scene)
 assert.ok(Math.abs(box.min.y)<.18, String(box.min.y))
 const height=box.getSize(new Vector3()).y
 assert.ok(height>1.4&&height<2.4, String(height))
})
