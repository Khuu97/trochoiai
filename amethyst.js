import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export async function loadAmethyst(){
 const {scene,animations}=await new GLTFLoader().loadAsync(new URL('./amethyst.glb',import.meta.url).href);
 // The original rig binds the ferrule to joint 34 and the crown to 24/25.
 // Isolate the staff in bind space once, before sharing geometry across clones.
 scene.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const hand=o.skeleton.bones.findIndex(b=>b.name==='mixamorigRightHand');
  if(hand<0)throw Error('Thiếu xương tay phải');
  const {position,skinIndex,skinWeight}=o.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   if(y<.18||x>-.24||z<.29)continue;
   const w=y>.78&&y<1.36?T.MathUtils.smoothstep(z,.29,.35):1;
   if(w===1){
    skinIndex.setXYZW(i,hand,0,0,0);
    skinWeight.setXYZW(i,1,0,0,0)
   }else{
    // Blend the cuff into the grip.
    const a=skinWeight.getX(i),b=skinWeight.getY(i),c=skinWeight.getZ(i);
    const k=(1-w)/(a+b+c||1);
    skinIndex.setW(i,hand);skinWeight.setXYZW(i,a*k,b*k,c*k,w)
   }
  }
 });
 const clips=Object.fromEntries(animations.map(c=>[c.name,c]));
 const hips=clips.Idle.tracks.find(t=>t.name.endsWith('Hips.position')).values;
 for(const clip of animations)for(const track of clip.tracks){
  if(!track.name.endsWith('Hips.position'))continue;
  for(let i=0;i<track.values.length;i+=3){
   track.values[i]=hips[0];track.values[i+2]=hips[2]
  }
 }
 return function makeAmethyst(side,style='classic',hue='auto'){
  const root=new T.Group(),body=clone(scene);
  root.add(body);body.scale.setScalar(1.33);body.rotation.y=.48;
  let mesh;
  const color=hue==='auto'&&side?'Mage':hue;
  body.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   mesh=o;o.frustumCulled=false;
   const m=o.material=o.material.clone();
   m.color.set({classic:0xffffff,royal:0xffd381,frost:0x9febff}[style]);
   const tint={Mage:'vec3(1.,.08,.24)',Knight:'vec3(.08,.42,1.)',Barbarian:'vec3(1.,.32,.03)',Rogue_Hooded:'vec3(.06,.87,.46)'}[color];
   if(!tint)return;
   m.customProgramCacheKey=()=>color;
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
     `#include <map_fragment>
      float violet=smoothstep(.01,.13,diffuseColor.b-diffuseColor.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,${tint}*diffuseColor.b,violet);`)
   }
  });
  const mixer=new T.AnimationMixer(body),arm=body.getObjectByName('mixamorigRightArm');
  const rest=new T.Quaternion(),axis=new T.Vector3(1,0,0),turn=new T.Quaternion();
  let active,state,time,posed=false;
  function run(clip,rate=1){
   const next=mixer.clipAction(clips[clip]);
   if(active&&active!==next)active.fadeOut(.1);
   next.reset().setEffectiveTimeScale(rate).setLoop(clip==='Idle'?T.LoopRepeat:T.LoopOnce,clip==='Idle'?Infinity:1);
   next.clampWhenFinished=true;
   if(active)next.fadeIn(.1);
   next.play();active=next
  }
  function play(name){
   time=0;state=name;
   if(name==='Death_A'){run('Dead',3);return 1}
   if(name==='Hit_A'){run('BeHit_FlyUp',3.2);return .89}
   if(name==='Kneel'){run('Dead',2.65);return 1.08}
   if(name==='Cast'||name==='Cheer'){run('Alert');return 1}
   run('Idle');return 1
  }
  play('Idle');mixer.update(.1);
  function update(dt){
   if(posed)arm.quaternion.copy(rest);
   const prev=time;time+=dt;
   const rise=state==='Hit_A'?.41:state==='Kneel'?.53:Infinity;
   if(prev<rise&&time>=rise)run('Arise',state==='Hit_A'?3.95:3.5);
   mixer.update(dt);
   posed=state==='Cast'||state==='Cheer';
   if(!posed)return;
   rest.copy(arm.quaternion);
   const lift=state==='Cheer'?.75:.83*(T.MathUtils.smoothstep(time,0,.37)-T.MathUtils.smoothstep(time,.43,.93));
   const parent=arm.parent.getWorldQuaternion(new T.Quaternion());
   axis.set(1,0,0).applyQuaternion(body.getWorldQuaternion(new T.Quaternion())).applyQuaternion(parent.invert());
   arm.quaternion.premultiply(turn.setFromAxisAngle(axis,-lift))
  }
  function tip(){
   // Vertex on the crystal of this optimized GLB. Follow its skinning during casts.
   body.updateWorldMatrix(true,true);
   return mesh.localToWorld(mesh.getVertexPosition(1226,new T.Vector3()))
  }
  return {root,play,update,tip,dispose(){
   mixer.stopAllAction();mixer.uncacheRoot(body);
   mesh.material.dispose();mesh.skeleton.dispose()
  }}
 }
}
