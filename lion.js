import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const combo='Triple_Combo_Attack';
export async function loadLion(){
 const {scene,animations}=await new GLTFLoader().loadAsync(new URL('./lion.glb',import.meta.url).href);
 const clips=Object.fromEntries(animations.map(c=>[c.name,c]));
 const hips=clips[combo].tracks.find(t=>t.name.endsWith('Hips.position')).values;
 // Keep the original vertical motion. The arena owns forward travel and knockback.
 for(const clip of animations)for(const t of clip.tracks){
  if(!t.name.endsWith('Hips.position'))continue;
  for(let i=0;i<t.values.length;i+=3){
   t.values[i]=hips[0];t.values[i+2]=hips[2]
  }
 }
 clips.Idle=new T.AnimationClip('Idle',1,clips[combo].tracks.map(t=>{
  const pose=t.values.slice(0,t.getValueSize());
  return new t.constructor(t.name,[0],pose)
 }));
 return function makeLion(side,outfit='classic',hue='auto'){
  const root=new T.Group(),body=clone(scene);
  root.add(body);body.scale.setScalar(1.42);
  const color=hue==='auto'?(side?'Mage':'Knight'):hue;
  body.traverse(node=>{
   if(!node.isMesh)return;
   node.frustumCulled=false;
   const mat=node.material=node.material.clone();
   mat.roughness=.62;mat.metalness=.18;
   mat.color.set({classic:0xffffff,royal:0xffda90,frost:0xa9e6ff}[outfit]);
   // Remap the blue fabric in the texture; leave skin and gold accents intact.
   const tint={Mage:'bgr',Rogue_Hooded:'rbg',Barbarian:'bgr'}[color];
   if(tint){
    mat.customProgramCacheKey=()=>color;
    mat.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
       float blue=smoothstep(0.0,.09,diffuseColor.b-diffuseColor.r);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.${tint}*${color==='Barbarian'?'vec3(1.,1.65,.4)':'vec3(1.)'},blue);`)
    }
   }
  });
  const mixer=new T.AnimationMixer(body);
  let active,state,time=0;
  function run(clip,rate=1){
   const next=mixer.clipAction(clips[clip]);
   if(active&&active!==next)active.fadeOut(.085);
   next.reset().setEffectiveTimeScale(rate).setLoop(clip==='Idle'?T.LoopRepeat:T.LoopOnce,clip==='Idle'?Infinity:1);
   next.clampWhenFinished=true;next.fadeIn(.085).play();active=next
  }
  function play(name){
   time=0;state=name;
   if(name==='Death_A'){run('Dead',2.9);return 1.04}
   if(name==='Hit_A'){run('BeHit_FlyUp',3.2);return .89}
   if(name==='Kneel'){run('Dead',2.65);return 1.08}
   if(name===combo){run(combo,1.8);return 1.5}
   if(name==='Skill_03'){run(name,1.2);return 1.36}
   run('Idle');return 1
  }
  play('Idle');mixer.update(.12);
  function update(dt){
   const previous=time;time+=dt;
   const rise=state==='Hit_A'?.41:state==='Kneel'?.53:Infinity;
   if(previous<rise&&time>=rise)run('Arise',state==='Hit_A'?3.95:3.5);
   mixer.update(dt);
   body.rotation.x=state==='Idle'?.014*Math.sin(time*2.6):0;
   body.position.y=state==='Cheer'?.17*Math.abs(Math.sin(time*5)):0
  }
  function dispose(){
   mixer.stopAllAction();mixer.uncacheRoot(body);
   body.traverse(n=>{if(n.isMesh)n.material.dispose();n.skeleton?.dispose()})
  }
  return {root,play,update,dispose}
 }
}
