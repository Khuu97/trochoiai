import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// Cartoon look: rounded blocks, 3-tone toon shading, soft rim light and an ink outline.
const toneMap=(()=>{const t=new T.DataTexture(new Uint8Array([120,185,235,255]),4,1,T.RedFormat);
 t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t})();
function rim(m){
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
  `#include <opaque_fragment>
  float fr=pow(1.0-max(dot(normalize(normal),normalize(vViewPosition)),0.0),2.6);
  gl_FragColor.rgb+=vec3(1.0,.93,.82)*fr*.32;`)};
 m.customProgramCacheKey=()=>'heroRim';return m
}
const toon=()=>rim(new T.MeshToonMaterial({vertexColors:true,gradientMap:toneMap}));
const inkMat=new T.MeshBasicMaterial({color:'#160f26',side:T.BackSide});
// Box with rounded edges: inner vertices keep the box shape, edge vertices bend onto an arc.
function rbox(w,h,d,r=Math.min(w,h,d)*.32){
 const g=new T.BoxGeometry(1,1,1,8,8,8),pos=g.attributes.position,nor=g.attributes.normal;
 const half=[w/2,h/2,d/2],v=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  const c=[pos.getX(i),pos.getY(i),pos.getZ(i)].map((u,a)=>{const t=Math.abs(u*2),k=.5,e=half[a]-r;
   return Math.sign(u)*(t<=k?t/k*e:e+(t-k)/(1-k)*r)});
  v.set(...c);p.set(...c.map((u,a)=>Math.max(-(half[a]-r),Math.min(half[a]-r,u))));
  n.subVectors(v,p);if(n.lengthSq()<1e-9)n.set(nor.getX(i),nor.getY(i),nor.getZ(i));n.normalize();
  v.copy(p).addScaledVector(n,r);pos.setXYZ(i,v.x,v.y,v.z);nor.setXYZ(i,n.x,n.y,n.z)
 }
 return g
}
function outline(geo,width=.024){
 const g=new T.BufferGeometry();g.setAttribute('position',geo.attributes.position.clone());
 const m=mergeVertices(g,1e-4);m.computeVertexNormals();
 const pos=m.attributes.position,nor=m.attributes.normal;
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i)+nor.getX(i)*width,pos.getY(i)+nor.getY(i)*width,pos.getZ(i)+nor.getZ(i)*width);
 const o=new T.Mesh(m,inkMat);o.userData.ink=true;return o
}

// Coordinates are local to each joint. +Z is forward.
const styles={
 Knight:['#2264d6','#a4c8ec','#36496d'],
 Barbarian:['#c24e1c','#934727','#5e2a1b'],
 Rogue_Hooded:['#218757','#69b03b','#133f38'],
 Mage:['#cd2349','#fa594e','#6b173f']
};
const gold='#ffc353',ink='#261932',skin='#ffbb83',ivory='#fff0c8';
const templates=new Map();
function build(id,outfit,hue){
 const [cloth,light,dark]=styles[hue]||styles[id],knight=id==='Knight',mage=id==='Mage',rogue=id==='Rogue_Hooded';
 const root=new T.Group();
 function joint(parent,name,x,y,z){
  const g=new T.Group();g.name=name;parent.add(g);g.position.set(x,y,z);return g
 }
 const body=joint(root,'body',0,.52,0),head=joint(body,'face',0,1.19,0);
 function part(g,geometry,color,x,y,z,w=1,h=1,d=1,angle=0){
  const m=new T.Mesh(geometry,null);m.userData.tint=color;m.scale.set(w,h,d);
  m.position.set(x,y,z);m.rotation.z=angle;g.add(m);return m
 }
 const box=(g,c,x,y,z,w,h,d,a)=>part(g,rbox(w,h,d),c,x,y,z,1,1,1,a);
 const gem=(g,c,x,y,z,w,h,d,a)=>part(g,new T.OctahedronGeometry(),c,x,y,z,w,h,d,a);
 const tube=(g,c,x,y,z,top,base,h,depth=1)=>part(g,new T.CylinderGeometry(top,base,h,20),c,x,y,z,1,1,depth);
 const ball=(g,c,x,y,z,w,h,d)=>part(g,new T.SphereGeometry(1,18,12),c,x,y,z,w,h,d);
 const cape=joint(body,'cape',0,.77,-.21);
 tube(cape,cloth,0,-.46,-.15,.28,.53,.94,.22);
 tube(cape,gold,0,-.93,-.15,.52,.54,.045,.22);
 tube(body,knight?light:cloth,0,.44,0,.41,.3,.64,.74);
 tube(body,dark,0,.12,0,.35,.38,.16,.8);
 box(body,gold,0,.13,.303,.22,.15,.05);
 tube(body,cloth,0,.77,0,.36,.43,.14,.83);
 gem(body,gold,0,.69,.345,.135,.16,.05);
 gem(body,light,0,.69,.39,.07,.09,.03);
 if(mage||rogue){
  tube(body,cloth,0,-.06,0,.31,.48,.52,.8);
  tube(body,gold,0,-.31,0,.47,.49,.05,.8)
 }
 box(head,skin,0,.01,0,.9,.72,.8);
 if(mage)ball(head,dark,0,.06,-.12,.5,.42,.42);else ball(head,dark,0,.17,-.09,.525,.52,.46);
 for(const s of [-1,1]){
  const leg=joint(body,'leg'+s,s*.205,0,0);
  tube(leg,dark,0,-.21,0,.15,.15,.42);
  box(leg,knight?light:dark,0,-.4,.055,.31,.23,.41);
  box(leg,ink,0,-.49,.055,.32,.065,.43);
  tube(leg,gold,0,-.29,0,.17,.17,.046);
  const arm=joint(body,'arm'+s,s*.415,.675,0);
  tube(arm,rogue||mage?cloth:skin,0,-.25,0,.142,.119,.47);
  ball(arm,knight?light:dark,0,-.035,0,.205,.19,.225);
  tube(arm,gold,0,-.13,0,.194,.18,.055);
  tube(arm,dark,0,-.43,0,.15,.14,.16);
  ball(arm,skin,0,-.56,.03,.135,.15,.145);
  // Big glossy cartoon eyes with two highlights, brows and blush.
  ball(head,ink,s*.17,-.02,.385,.078,.11,.05);
  ball(head,'#ffffff',s*.17+.027,.022,.428,.03,.034,.016);
  ball(head,'#ffffff',s*.17-.022,-.055,.428,.014,.016,.01);
  box(head,ink,s*.18,.125,.405,.17,.04,.035,s*.2);
  if(!rogue)ball(head,'#ff8c86',s*.29,-.125,.375,.07,.038,.03);
  if(knight){
   box(head,light,s*.417,0,.184,.135,.55,.32,s*.09);
   gem(head,gold,s*.46,.09,.35,.09,.115,.055)
  }else if(!rogue){
   gem(head,mage?'#89234b':'#e4611f',s*.44,-.04,.1,.11,.3,.13,s*.14)
  }
 }
 if(!rogue)box(head,'#7a2d2d',0,-.19,.395,.1,.032,.025);
 if(knight){
  tube(head,light,0,.38,0,.365,.55,.39,.94);
  tube(head,dark,0,.205,0,.556,.554,.077,.94);
  tube(head,gold,0,.26,0,.535,.55,.046,.95);
  gem(head,gold,0,.285,.51,.087,.15,.05);
  for(let i=0;i<6;i++)gem(head,i%2?cloth:'#409eff',0,.63+.095*Math.sin(i*.9),-.13*i,.136,.225,.185)
 }else if(mage){
  tube(head,cloth,0,.251,0,.75,.78,.095,.91);
  tube(head,gold,0,.212,0,.779,.78,.034,.91);
  tube(head,cloth,0,.53,0,.19,.52,.52);
  tube(head,dark,0,.358,0,.424,.5,.111);
  tube(head,cloth,-.108,.803,0,.013,.217,.37).rotation.z=.81;
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5;gem(head,gold,.083*Math.sin(a),.44+.083*Math.cos(a),.47,.065,.126,.055,-a)
  }
 }else if(rogue){
  ball(head,cloth,0,.16,-.138,.6,.63,.531);
  for(const s of [-1,1]){
   box(head,cloth,s*.452,0,.18,.15,.66,.38,s*.09);
   box(head,light,s*.234,.293,.365,.555,.204,.23,-s*.43)
  }
  tube(head,dark,0,-.23,0,.468,.413,.224,.98);
  gem(head,gold,0,.385,.505,.091,.13,.04)
 }else{
  for(let i=-2;i<=2;i++)gem(head,'#f77725',i*.19,.38,.13,.205,.37-.045*Math.abs(i),.34,-i*.13);
  tube(head,dark,0,.226,0,.526,.53,.115,.94);
  for(const s of [-1,1]){
   tube(head,ivory,s*.58,.398,0,.014,.154,.54).rotation.z=-s*.56;
   gem(head,'#cf5119',s*.21,-.288,.275,.193,.296,.166,s*.16)
  }
  gem(head,gold,0,.23,.506,.082,.105,.042)
 }
 // Embroidered mantle, belt studs and class-specific details.
 for(const side of [-1,1]){
  gem(body,gold,side*.22,.14,.245,.038,.047,.035);
  box(cape,gold,side*.37,-.56,-.226,.043,.72,.048,side*.25);
  if(knight)box(head,ink,side*.235,.428,.414,.037,.18,.078,-side*.1);
  if(mage)gem(head,ivory,side*.54,.303,.24,.045,.07,.045);
  if(rogue)box(head,gold,side*.296,.267,.452,.23,.025,.024,-side*.43);
  if(id==='Barbarian')gem(head,gold,side*.31,.21,.415,.043,.06,.042)
 }
 if(outfit==='royal'){
  for(const side of [-1,1]){
   const shoulder=body.getObjectByName('arm'+side);
   tube(shoulder,gold,0,.035,0,.152,.245,.14);
   gem(shoulder,light,0,.058,.197,.08,.093,.052);
   box(body,gold,side*.168,.474,.278,.055,.46,.043,-side*.54)
  }
  for(let i=-2;i<=2;i++)gem(cape,gold,i*.18,-.94,-.16,.084,.151,.046);
 }else if(outfit==='frost'){
  tube(body,'#c6f8ff',0,.78,0,.406,.49,.162,.9);
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6;
   gem(body,j%2?'#8ceaff':'#f2ffff',.44*Math.sin(a),.687,.38*Math.cos(a),.102,.177,.09)
  }
  for(const side of [-1,1]){
   const cuff=body.getObjectByName('arm'+side);
   tube(cuff,'#9cefff',0,-.437,0,.17,.16,.106)
  }
 }
 const hand=body.getObjectByName('arm-1');
 if(knight){
  const crest=joint(hand,'crest',-.075,-.43,.19);
  crest.rotation.y=-.68;
  for(const [r,z,c] of [[.39,0,gold],[.337,.04,cloth]]){
   part(crest,new T.CylinderGeometry(r,r,.062,8),c,0,0,z).rotation.x=Math.PI/2
  }
  gem(crest,gold,0,0,.11,.16,.24,.048);
  gem(crest,ivory,0,0,.151,.072,.12,.027)
 }else if(mage){
  const star=joint(hand,'star',-.16,-.38,.31);
  for(let j=0;j<5;j++){
   const a=j*Math.PI*2/5;
   gem(star,gold,.09*Math.sin(a),.09*Math.cos(a),0,.072,.14,.046,-a)
  }
  gem(star,ivory,0,0,.04,.08,.08,.05)
 }else if(rogue){
  for(let j=-1;j<=1;j++){
   gem(head,j?'#9adb4e':gold,-.46+j*.06,.58,.07,.06,.23,.05,.6+j*.34)
  }
 }else{
  for(const side of [-1,1]){
   const arm=body.getObjectByName('arm'+side);
   for(let j=-1;j<=1;j++)gem(arm,ivory,j*.1,.12,0,.067,.128,.066,-j*.4)
  }
 }
 // Weapons: held in the right hand (arm1) so attack swings carry them.
 const grip=body.getObjectByName('arm1'),steel='#e3ecf7',wood='#7a4a2c';
 const keep=(g,geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.userData.keep=true;g.add(m);return m};
 if(knight){
  const w=joint(grip,'weapon',0,-.58,.06);w.rotation.x=1.35;
  box(w,steel,0,.7,0,.15,1.1,.045);gem(w,steel,0,1.28,0,.075,.13,.022);
  box(w,'#9fb4cf',0,.68,.024,.035,.95,.01);
  box(w,gold,0,.13,0,.46,.09,.12);gem(w,light,0,.12,.055,.05,.06,.03);
  tube(w,'#3b2a3f',0,-.01,0,.045,.045,.2);gem(w,gold,0,-.14,0,.07,.07,.07)
 }else if(id==='Barbarian'){
  const w=joint(grip,'weapon',0,-.58,.05);w.rotation.x=1.2;
  tube(w,wood,0,.4,0,.055,.06,1.55);
  for(const y of [-.2,.75])tube(w,gold,0,y,0,.065,.065,.06);
  for(const s of [-1,1]){
   const blade=part(w,new T.CylinderGeometry(.5,.5,.07,24,1,false,0,Math.PI),steel,s*.05,1,0);
   blade.rotation.z=Math.PI/2;blade.rotation.y=s>0?0:Math.PI;blade.scale.set(1,1,.85);
   box(w,'#9aa6b8',s*.1,1,0,.12,.34,.1)
  }
  gem(w,'#ff7a2e',0,1,0,.1,.12,.1);gem(w,steel,0,1.22,0,.07,.14,.07)
 }else if(rogue){
  const bow=joint(body.getObjectByName('arm-1'),'bow',0,-.56,.05);bow.rotation.set(.45,-Math.PI/2,0);
  const arc=part(bow,new T.TorusGeometry(.62,.04,8,28,2.3),wood,-.57,0,0);arc.rotation.z=-1.15;
  for(const s of [-1,1])gem(bow,gold,.62*Math.cos(1.15)-.57,s*.62*Math.sin(1.15),0,.05,.07,.05);
  keep(bow,new T.CylinderGeometry(.008,.008,1.14,4),new T.MeshBasicMaterial({color:'#f6ecd0'}),.62*Math.cos(1.15)-.57,0,0);
  const q=joint(body,'quiver',.2,.62,-.5);q.rotation.z=-.4;
  tube(q,'#6b3f22',0,0,0,.13,.11,.62);tube(q,gold,0,.28,0,.14,.14,.05);
  for(let j=-1;j<=1;j++){tube(q,'#d9c9a3',j*.05,.4,0,.012,.012,.25);gem(q,j?'#9adb4e':'#ffffff',j*.05,.55,0,.04,.08,.012)}
 }else if(mage){
  const w=joint(grip,'weapon',0,-.58,.05);w.rotation.x=.5;
  tube(w,'#5b3326',0,.6,0,.045,.055,2.4);
  for(const y of [-.45,1.5])tube(w,gold,0,y,0,.058,.058,.07);
  for(let j=0;j<3;j++){const a=j*Math.PI*2/3;gem(w,gold,.12*Math.sin(a),1.8,.12*Math.cos(a),.045,.2,.045,0)}
  keep(w,new T.IcosahedronGeometry(.15,2),new T.MeshBasicMaterial({color:new T.Color(light).multiplyScalar(2.2)}),0,1.84,0).name='orb';
  keep(w,new T.IcosahedronGeometry(.25,2),new T.MeshBasicMaterial({color:light,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}),0,1.84,0).name='aura'
 }
 // Combine rigid pieces per joint so motion stays independent.
 root.traverse(g=>{
  if(!g.isGroup)return;
  const meshes=g.children.filter(o=>o.isMesh&&!o.userData.keep&&!o.userData.ink);
  if(!meshes.length)return;
  const parts=meshes.map(m=>{
   m.updateMatrix();const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
   geo.applyMatrix4(m.matrix);geo.deleteAttribute('uv');
   const tint=new T.Color(m.userData.tint),rgb=new Float32Array(geo.attributes.position.count*3);
   for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
   geo.setAttribute('color',new T.BufferAttribute(rgb,3));return geo
  });
  g.remove(...meshes);const merged=mergeGeometries(parts),mesh=new T.Mesh(merged,toon());
  mesh.castShadow=true;g.add(mesh,outline(merged))
 });
 return root
}
export function createHero(id,outfit="classic",hue="auto"){
 const key=[id,outfit,hue].join("/");
 if(!templates.has(key))templates.set(key,build(id,outfit,hue));
 const root=templates.get(key).clone();
 root.traverse(m=>{if(m.isMesh&&!m.userData.ink&&!m.userData.keep)m.material=rim(m.material.clone())});
 const node=n=>root.getObjectByName(n),body=node('body'),head=node('face'),cape=node('cape');
 const arms=[node('arm-1'),node('arm1')],legs=[node('leg-1'),node('leg1')];
 let action='Idle',time=0,length=1;
 function play(name){
  action=name;time=0;length=name==='Kneel'?1.08:name==='Hit_A'?.87:name==='Death_A'?.66:.78;return length
 }
 const star=node("star"),orb=node("aura");
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // Wind-up, contact at 40% of the existing clip, then recovery.
 const pulse=(t,start,peak,end)=>t<=start||t>=end?0:
  Math.sin(Math.PI*.5*(t<peak?(t-start)/(peak-start):(end-t)/(end-peak)))**2;
 function update(dt){
  time+=dt;if(star)star.rotation.z=.24*Math.sin(time*2);if(orb)orb.scale.setScalar(1+.18*Math.sin(time*4));const t=Math.min(1,time/length),idle=Math.sin(time*3),run=action==='Running_A'?Math.sin(time*19):0;
  const smooth=x=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q)};
  const down=smooth(t/.34),recover=1-smooth((t-.56)/.44);
  const hurt=action==='Hit_A',defeat=action==='Death_A';
  const kneel=action==='Kneel'?down*recover*(reduced.matches?.38:1):0;
  const fall=defeat?smooth(t/.72):hurt?down*recover*(reduced.matches?.19:1):0;
  const hit=hurt?pulse(t,0,.16,.47):0;
  const cheer=action==='Cheer'?1:0,attack=/Attack|Shoot/.test(action)?Math.sin(Math.PI*Math.min(1,t*1.18)):0;
  const active=/Attack|Shoot/.test(action)&&!reduced.matches;
  const wind=active?pulse(t,0,.22,.4):0,strike=active?pulse(t,.21,.4,.8):0;
  const mage=id==='Mage',archer=id==='Rogue_Hooded',heavy=id==='Barbarian';
  const rise=mage?.23*attack:heavy?-.16*wind-.09*strike:archer?-.1*wind:-.06*wind;
  body.position.z=active?(heavy?.21:.14)*(strike-wind):-.36*fall+.1*kneel;
  body.rotation.y=archer?-.65*wind+.24*strike:heavy?.55*wind-.63*strike:mage?.32*attack:.43*wind-.37*strike;
  head.rotation.y=-body.rotation.y*.65;
  body.position.y=(active?rise:0)+.52+.021*idle+.075*Math.abs(run)+cheer*.16*Math.abs(idle)-fall*.13-.22*kneel;
  body.rotation.x=-fall*1.46-hit*.23+.86*kneel+attack*.21+.1*Math.abs(run);
  body.rotation.x+=heavy?.38*strike-.3*wind:mage?-.23*strike:.12*strike;
  cape.rotation.x=.22+.13*Math.abs(run)+.085*idle+.48*strike;
  head.rotation.x=.045*idle-.16*attack+.42*kneel+.17*fall;
  arms.forEach((a,i)=>{
   const s=i?1:-1;a.rotation.z=s*(.2+.05*idle+cheer*2.1+hit*.61);
   a.rotation.x=-.45+s*run*.8-attack*(i?1.72:1.04)-cheer*.44;
   if(active){
    if(mage){a.rotation.z+=s*1.25*wind;a.rotation.x=-.45-1.37*strike-.64*wind}
    else if(archer){a.rotation.x=-.45-(i?.48:1.14)*wind-1.18*strike;a.rotation.y=s*.37*wind}
    else if(heavy){a.rotation.x=-.45-2.37*wind-.82*strike;a.rotation.z+=s*.33*wind}
    else a.rotation.x=-.45-(i?1.25*strike:1.05*wind+.55*strike)
   }else a.rotation.y=0;
   a.rotation.x+=kneel*(i?-.56:.41)-fall*.35;
   a.rotation.z+=s*(kneel*.18+fall*.65);
   legs[i].rotation.x=-s*(.14+run*.86+.28*wind+.18*strike)+fall*.23+kneel*(i?.38:-1.72)
  })
 }
 update(0);return {root,play,update}
}
