import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// Heroic low-poly style (theo ảnh bìa): dáng người lớn, giáp nhiều mặt cắt,
// chi tiết phát sáng (khe mắt, lưỡi kiếm, pha lê) để hiệu ứng bloom bắt sáng.
// Coordinates are local to each joint. +Z is forward.
const HIP=.9;
const styles={
 Knight:['#1f4fc4','#9cc8ff','#17244d'],
 Barbarian:['#b8461a','#ffb067','#4a2216'],
 Rogue_Hooded:['#1f7a4d','#8fdc5a','#123a2c'],
 Mage:['#5b2a9e','#d99bff','#24113f']
};
const GLOW={Knight:'#62e4ff',Barbarian:'#ffa33a',Rogue_Hooded:'#a6ff5a',Mage:'#d873ff'};
const gold='#f2b744',ink='#140f22',skin='#e9a47c',ivory='#f4e6c4',steel='#c3cede',steelD='#6f7b93',leather='#5a3724',wood='#6b4128';
function rim(m){
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
  `#include <opaque_fragment>
  float fr=pow(1.0-max(dot(normalize(normal),normalize(vViewPosition)),0.0),2.4);
  gl_FragColor.rgb+=vec3(.75,.85,1.0)*fr*.38;`)};
 m.customProgramCacheKey=()=>'heroRim2';return m
}
const solid=()=>rim(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.5,metalness:.12}));
const inkMat=new T.MeshBasicMaterial({color:'#0d0a1c',side:T.BackSide});
function outline(geo,width=.016){
 const g=new T.BufferGeometry();g.setAttribute('position',geo.attributes.position.clone());
 const m=mergeVertices(g,1e-4);m.computeVertexNormals();
 const pos=m.attributes.position,nor=m.attributes.normal;
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i)+nor.getX(i)*width,pos.getY(i)+nor.getY(i)*width,pos.getZ(i)+nor.getZ(i)*width);
 const o=new T.Mesh(m,inkMat);o.userData.ink=true;return o
}
const glowMats=new Map();
function glowMat(c,op=1){
 const k=c+op;if(!glowMats.has(k))glowMats.set(k,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(op<1?1.4:2.4),transparent:op<1,opacity:op,
  blending:op<1?T.AdditiveBlending:T.NormalBlending,depthWrite:op>=1,side:T.DoubleSide}));
 return glowMats.get(k)
}
const templates=new Map();
function shieldShape(w,h){
 const s=new T.Shape();s.moveTo(-w,h*.45);s.lineTo(w,h*.45);s.lineTo(w,-h*.05);
 s.quadraticCurveTo(w*.95,-h*.4,0,-h*.62);s.quadraticCurveTo(-w*.95,-h*.4,-w,-h*.05);s.closePath();return s
}
function lionShape(){
 // Đầu sư tử cách điệu: bờm răng cưa + mõm.
 const s=new T.Shape();const n=14;
 for(let i=0;i<=n*2;i++){const a=Math.PI/2+i*Math.PI/n,r=i%2?.12:.19;const x=Math.cos(a)*r*.95,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}
 const hole=new T.Path();hole.absellipse(0,0,.085,.1,0,Math.PI*2,true);s.holes.push(hole);return s
}
function build(id,outfit,hue){
 const [cloth,light,dark]=styles[hue]||styles[id],glow=GLOW[id];
 const knight=id==='Knight',mage=id==='Mage',rogue=id==='Rogue_Hooded',barb=id==='Barbarian';
 const royal=outfit==='royal',frost=outfit==='frost',trim=royal?'#ffd65a':frost?'#bff6ff':gold;
 const root=new T.Group();
 function joint(parent,name,x,y,z){const g=new T.Group();g.name=name;parent.add(g);g.position.set(x,y,z);return g}
 function part(g,geometry,color,x,y,z,w=1,h=1,d=1,angle=0){
  const m=new T.Mesh(geometry,null);m.userData.tint=color;m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=angle;g.add(m);return m
 }
 const box=(g,c,x,y,z,w,h,d,a)=>part(g,new T.BoxGeometry(),c,x,y,z,w,h,d,a);
 const gem=(g,c,x,y,z,w,h,d,a)=>part(g,new T.OctahedronGeometry(),c,x,y,z,w,h,d,a);
 const tube=(g,c,x,y,z,top,base,h,depth=1,seg=8)=>part(g,new T.CylinderGeometry(top,base,h,seg),c,x,y,z,1,1,depth);
 const ball=(g,c,x,y,z,w,h,d,seg=8)=>part(g,new T.SphereGeometry(1,seg,Math.max(4,seg-2)),c,x,y,z,w,h,d);
 const cone=(g,c,x,y,z,r,h,seg=6)=>part(g,new T.ConeGeometry(r,h,seg),c,x,y,z);
 const shine=(g,geo,c,x,y,z,op=1)=>{const m=new T.Mesh(geo,glowMat(c,op));m.position.set(x,y,z);m.userData.keep=true;g.add(m);return m};

 const body=joint(root,'body',0,HIP,0),head=joint(body,'face',0,.9,0);head.scale.setScalar(1.28);
 const cape=joint(body,'cape',0,.8,-.2);
 // Áo choàng phía sau
 if(!barb){
  tube(cape,cloth,0,-.62,-.1,.3,.52,1.28,.2,10);
  tube(cape,trim,0,-1.25,-.1,.51,.53,.04,.2,10)
 }else{
  ball(cape,'#7a5236',0,-.05,0,.42,.2,.18,7)
 }
 // Thân
 const torso=knight?steel:barb?skin:cloth,torsoD=knight?steelD:barb?'#c6825e':dark;
 tube(body,dark,0,.05,0,.31,.35,.24,.85);
 tube(body,trim,0,.18,0,.32,.32,.07,.85);
 gem(body,glow,0,.18,.24,.05,.06,.03);
 tube(body,torsoD,0,.32,0,.28,.3,.22,.8);
 tube(body,torso,0,.6,0,.44,.31,.44,.72);
 tube(body,knight?'#2a3555':torsoD,0,.85,0,.2,.29,.1,.9);
 if(knight){
  for(const s of [-1,1])box(body,steelD,s*.13,.6,.235,.16,.3,.04,s*.12);
  gem(body,cloth,0,.62,.3,.11,.15,.04);shine(body,new T.OctahedronGeometry(.045),glow,0,.62,.33);for(const s of [-1,1])box(body,cloth,s*.36,.5,0,.06,.3,.3,s*.25);
  box(body,cloth,0,-.1,.25,.3,.36,.04);box(body,trim,0,-.27,.25,.3,.03,.045)                      // tabard
 }else if(barb){
  box(body,leather,0,.55,.2,.06,.55,.05,.7);                // dây đeo chéo
  for(const s of [-1,1])box(body,'#b06a4a',s*.12,.5,.215,.14,.12,.03);
  ball(body,'#7a5236',0,.86,-.03,.3,.14,.24,7)               // cổ lông
 }else{
  box(body,light,0,.55,.215,.05,.42,.03);
  for(const s of [-1,1])box(body,trim,s*.09,.58,.215,.02,.4,.03)
 }
 // Váy áo dài (pháp sư) / áo khoác ngắn (cung thủ)
 if(mage){
  tube(body,cloth,0,-.4,0,.27,.5,1.0,.85,10);
  tube(body,trim,0,-.89,0,.5,.51,.05,.85,10);
  box(body,light,0,-.38,.33,.06,.9,.03,0);
  gem(body,glow,0,.6,.28,.07,.1,.03)
 }else if(rogue){
  tube(body,cloth,0,-.15,0,.27,.38,.42,.85,8);
  tube(body,trim,0,-.36,0,.38,.385,.035,.85,8)
 }else{
  for(const s of [-1,1])box(body,knight?steel:leather,s*.15,-.07,.04,.17,.24,.28,s*.08)
 }
 // Chân
 for(const s of [-1,1]){
  const leg=joint(body,'leg'+s,s*.18,0,0);
  tube(leg,knight?steelD:dark,0,-.22,0,.15,.12,.44);
  ball(leg,knight?steel:leather,0,-.45,.03,.135,.12,.13,6);
  tube(leg,knight?steel:barb?'#7a5236':leather,0,-.65,0,.145,.12,.36);
  box(leg,knight?steel:ink,0,-.86,.05,.24,.13,.37);
  box(leg,trim,0,-.52,.1,.1,.04,.03)
 }
 // Tay
 for(const s of [-1,1]){
  const arm=joint(body,'arm'+s,s*.45,.76,0);
  const upper=knight?steelD:barb?skin:mage?cloth:dark;
  tube(arm,upper,0,-.17,0,.12,.105,.3);
  ball(arm,knight?steel:upper,0,-.33,0,.11,.11,.11,6);
  if(mage){tube(arm,cloth,0,-.47,.02,.12,.15,.3,1,8);tube(arm,trim,0,-.62,.02,.15,.15,.03,1,8)}
  else{tube(arm,knight?steel:leather,0,-.48,0,.135,.115,.28);tube(arm,trim,0,-.36,0,.13,.13,.03)}
  ball(arm,knight?steelD:mage?skin:barb?skin:leather,0,-.67,.02,.1,.105,.105,6);
  // Giáp vai
  if(knight){
   ball(arm,steel,s*.05,.03,0,.26,.19,.24,7);
   tube(arm,trim,s*.05,-.07,0,.25,.26,.035);ball(arm,cloth,s*.05,-.1,0,.22,.06,.21,7);
   gem(arm,steelD,s*.06,.12,0,.07,.12,.12)
  }else if(barb){
   ball(arm,'#7a5236',s*.04,.03,0,.24,.16,.21,6);
   for(let j=-1;j<=1;j++)cone(arm,ivory,s*.05+j*.07,.16,0,.035,.16,5)
  }else{
   ball(arm,mage?dark:cloth,s*.04,.02,0,.19,.15,.18,7);
   tube(arm,trim,s*.04,-.06,0,.18,.19,.03)
  }
  if(royal){gem(arm,'#ffd65a',s*.05,.15,0,.06,.1,.06);tube(arm,'#ffd65a',s*.03,-.08,0,.2,.21,.035)}
  if(frost)for(let j=0;j<3;j++)gem(arm,j%2?'#bff6ff':'#7fe3ff',s*(.06+j*.04),.1+j*.05,-.03,.04,.13,.04,-s*.5)
 }
 // Đầu
 if(knight){
  tube(head,steelD,0,.06,0,.1,.12,.12);
  tube(head,steel,0,.27,0,.2,.22,.34,1,8);
  ball(head,steel,0,.43,0,.2,.12,.2,8);
  box(head,trim,0,.45,0,.04,.16,.42);
  box(head,steelD,0,.27,.205,.3,.09,.03);
  for(const s of [-1,1])for(let j=0;j<3;j++)box(head,ink,s*.06,.17-j*.045,.21,.025,.02,.02);
  shine(head,new T.BoxGeometry(.28,.028,.03),glow,0,.29,.218);
  shine(head,new T.BoxGeometry(.028,.12,.03),glow,0,.22,.218);
  // chùm lông mũ
  for(let i=0;i<7;i++)gem(head,i%2?cloth:light,0,.56-.035*i,-.06-.09*i,.07,.2-.012*i,.09,-.9);
  if(royal)for(let j=-2;j<=2;j++)gem(head,'#ffd65a',j*.08,.5,.15,.03,.08,.03)
 }else if(mage){
  ball(head,'#130b24',0,.24,.09,.16,.2,.16,8);
  shine(head,new T.SphereGeometry(.03,6,4),'#ffd6ff',-.065,.27,.23);
  shine(head,new T.SphereGeometry(.03,6,4),'#ffd6ff',.065,.27,.23);
  shine(head,new T.SphereGeometry(.06,6,4),glow,-.065,.27,.22,.5);
  shine(head,new T.SphereGeometry(.06,6,4),glow,.065,.27,.22,.5);
  ball(head,cloth,0,.29,-.05,.25,.3,.27,8);                // mũ trùm
  part(head,new T.TorusGeometry(.18,.03,4,16),trim,0,.25,.19,1,1.2,1);
  cone(head,cloth,0,.5,-.12,.12,.34,6).rotation.x=-.9
 }else if(rogue){
  ball(head,skin,0,.25,.07,.15,.18,.15,8);
  tube(head,'#16251d',0,.17,.08,.155,.145,.13,1,8);          // khăn che mặt
  for(const s of [-1,1]){
   box(head,ink,s*.06,.27,.205,.045,.025,.02);
   shine(head,new T.BoxGeometry(.02,.016,.01),glow,s*.06,.27,.218);
   box(head,ink,s*.065,.31,.2,.06,.014,.02,s*.25)
  }
  ball(head,cloth,0,.3,-.07,.24,.28,.25,8);
  part(head,new T.TorusGeometry(.17,.028,4,16),dark,0,.26,.17,1,1.2,1);
  cone(head,cloth,0,.5,-.14,.11,.3,6).rotation.x=-.9
 }else{
  ball(head,skin,0,.27,.02,.17,.2,.17,8);
  for(const s of [-1,1]){
   box(head,ink,s*.065,.28,.16,.04,.03,.02);
   box(head,'#5a2410',s*.07,.32,.16,.07,.022,.03,s*.3)
  }
  gem(head,cloth,0,.12,.12,.15,.17,.08);                   // râu
  for(const s of [-1,1])gem(head,light,s*.06,.08,.13,.04,.12,.04);
  ball(head,steelD,0,.37,0,.19,.12,.19,8);                  // mũ sừng
  tube(head,trim,0,.34,0,.19,.19,.03,1,8);
  for(const s of [-1,1]){
   const h=cone(head,ivory,s*.22,.48,0,.045,.26,6);h.rotation.z=-s*.9;
   cone(head,ivory,s*.3,.6,0,.03,.12,5).rotation.z=-s*.2
  }
  if(royal)for(let j=-2;j<=2;j++)gem(head,'#ffd65a',j*.07,.47,.1,.03,.07,.03)
 }
 if(frost&&!knight)for(let j=-1;j<=1;j++)gem(head,'#bff6ff',j*.07,.5,.12,.03,.09,.03);
 // Vũ khí cầm tay phải (arm1) để đòn đánh vung theo.
 const grip=body.getObjectByName('arm1'),offhand=body.getObjectByName('arm-1');
 if(knight){
  const w=joint(grip,'weapon',0,-.68,.04);w.rotation.x=1.35;
  box(w,steel,0,.66,0,.11,1.05,.035);gem(w,steel,0,1.24,0,.055,.1,.017);
  shine(w,new T.BoxGeometry(.03,.98,.04),glow,0,.66,0);
  box(w,trim,0,.1,0,.4,.07,.08);gem(w,glow,0,.1,.045,.045,.055,.02);
  tube(w,'#2a1d2e',0,-.03,0,.035,.035,.2,1,6);gem(w,trim,0,-.15,0,.06,.06,.06);
  // Khiên có hình sư tử
  const crest=joint(offhand,'crest',-.04,-.45,.16);crest.rotation.set(.45,-.45,0);
  const ex=(shape,depth)=>new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  part(crest,ex(shieldShape(.36,.92),.05),trim,0,0,-.02);
  part(crest,ex(shieldShape(.32,.84),.05),cloth,0,.01,.02);
  part(crest,ex(lionShape(),.03),'#e8f1ff',0,.06,.06);
  ball(crest,'#c9dcff',0,.06,.07,.085,.1,.02,6);
  for(const s of [-1,1])box(crest,ink,s*.035,.09,.09,.025,.012,.01,-s*.3);
  gem(crest,'#e8f1ff',0,.04,.095,.03,.03,.015);box(crest,'#e8f1ff',0,-.01,.09,.07,.02,.01);
  gem(crest,trim,0,.33,.08,.04,.05,.02)
 }else if(barb){
  const w=joint(grip,'weapon',0,-.68,.04);w.rotation.x=1.2;
  tube(w,wood,0,.42,0,.045,.05,1.55,1,6);
  for(const y of [-.25,.8])tube(w,trim,0,y,0,.06,.06,.05,1,6);
  const axe=new T.Shape();axe.moveTo(0,-.13);axe.lineTo(.2,-.15);axe.quadraticCurveTo(.3,-.2,.42,-.36);
  axe.quadraticCurveTo(.58,0,.42,.36);axe.quadraticCurveTo(.3,.2,.2,.15);axe.lineTo(0,.13);axe.closePath();
  const blade=part(w,new T.ExtrudeGeometry(axe,{depth:.06,bevelEnabled:false}),steel,-.03,1.02,0);blade.rotation.y=Math.PI/2;
  const spike=new T.Shape();spike.moveTo(0,-.08);spike.lineTo(.24,0);spike.lineTo(0,.08);spike.closePath();
  part(w,new T.ExtrudeGeometry(spike,{depth:.05,bevelEnabled:false}),steelD,-.025,1.02,0).rotation.y=-Math.PI/2;
  shine(w,new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0,-.37,-.43),new T.Vector3(0,0,-.6),new T.Vector3(0,.37,-.43)),10,.02,4),glow,0,1.02,0);
  gem(w,glow,0,1.02,0,.08,.1,.08);gem(w,steel,0,1.25,0,.06,.14,.06)
 }else if(rogue){
  const bow=joint(offhand,'bow',0,-.67,.04);bow.rotation.set(.45,-Math.PI/2,0);
  const arc=part(bow,new T.TorusGeometry(.62,.035,5,16,2.3),wood,-.57,0,0);arc.rotation.z=-1.15;
  for(const s of [-1,1])gem(bow,trim,.62*Math.cos(1.15)-.57,s*.62*Math.sin(1.15),0,.05,.08,.05);
  box(bow,leather,.04,0,0,.07,.16,.07);
  shine(bow,new T.CylinderGeometry(.008,.008,1.14,4),glow,.62*Math.cos(1.15)-.57,0,0);
  const q=joint(body,'quiver',.17,.55,-.32);q.rotation.z=-.4;
  tube(q,leather,0,0,0,.11,.09,.55,1,6);tube(q,trim,0,.25,0,.12,.12,.04,1,6);
  for(let j=-1;j<=1;j++){tube(q,ivory,j*.045,.37,0,.01,.01,.22,1,4);gem(q,j?light:'#ffffff',j*.045,.5,0,.035,.07,.01)}
 }else{
  const w=joint(grip,'weapon',0,-.68,.05);w.rotation.x=.5;
  tube(w,wood,0,.55,0,.035,.05,2.3,1,6);
  for(const y of [-.5,1.55])tube(w,trim,0,y,0,.055,.055,.06,1,6);
  for(let j=0;j<4;j++){const a=j*Math.PI/2;const c=gem(w,trim,.1*Math.sin(a),1.72,.1*Math.cos(a),.035,.2,.035,0);c.rotation.x=.35*Math.cos(a);c.rotation.z=-.35*Math.sin(a)}
  shine(w,new T.OctahedronGeometry(.13,0),'#f0b8ff',0,1.86,0).scale.y=1.6;
  const aura=new T.Group();aura.name='aura';aura.position.set(0,1.86,0);w.add(aura);
  for(let j=0;j<3;j++){
   const r=shine(aura,new T.TorusGeometry(.26+j*.06,.014,4,24,Math.PI*1.3),j%2?'#ff9bf3':glow,0,0,0,.85);
   r.rotation.set(.6+j*.9,j*1.1,j*2)
  }
  shine(aura,new T.IcosahedronGeometry(.26,1),glow,0,0,0,.18);
  // quả cầu phép tay trái
  const star=joint(offhand,'star',0,-.74,.08);
  shine(star,new T.IcosahedronGeometry(.07,1),'#ffd6ff',0,0,0);
  shine(star,new T.IcosahedronGeometry(.13,1),glow,0,0,0,.3)
 }
 // Gộp các mảnh cứng theo từng khớp để chuyển động vẫn độc lập.
 root.traverse(g=>{
  if(!g.isGroup)return;
  const meshes=g.children.filter(o=>o.isMesh&&!o.userData.keep&&!o.userData.ink);
  if(!meshes.length)return;
  const parts=meshes.map(m=>{
   m.updateMatrix();let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry;
   geo.applyMatrix4(m.matrix);geo.deleteAttribute('uv');geo.deleteAttribute('normal');geo.computeVertexNormals();
   const tint=new T.Color(m.userData.tint),rgb=new Float32Array(geo.attributes.position.count*3);
   for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
   geo.setAttribute('color',new T.BufferAttribute(rgb,3));return geo
  });
  g.remove(...meshes);const merged=mergeGeometries(parts),mesh=new T.Mesh(merged,solid());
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
 function raw(dt){
  time+=dt;if(star)star.rotation.z=.24*Math.sin(time*2);if(orb){orb.rotation.y=time*2.2;orb.rotation.x=.3*Math.sin(time*1.3)}const t=Math.min(1,time/length),idle=Math.sin(time*3),run=action==='Running_A'?Math.sin(time*19):0;
  const smooth=x=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q)};
  const down=smooth(t/.34),recover=1-smooth((t-.56)/.44);
  const hurt=action==='Hit_A',defeat=action==='Death_A';
  const kneel=action==='Kneel'?down*recover*(reduced.matches?.38:1):0;
  const fall=defeat?smooth(t/.72):hurt?down*recover*(reduced.matches?.19:1):0;
  // Roll onto the free arm, tuck a knee and transfer weight back to the feet.
  const brace=hurt&&!reduced.matches?pulse(t,.38,.61,.83):0;
  const push=hurt&&!reduced.matches?pulse(t,.58,.78,.96):0;
  const hit=hurt?pulse(t,0,.16,.47):0;
  const cheer=action==='Cheer'?1:0,attack=/Attack|Shoot/.test(action)?Math.sin(Math.PI*Math.min(1,t*1.18)):0;
  const active=/Attack|Shoot/.test(action)&&!reduced.matches;
  const wind=active?pulse(t,0,.22,.4):0,strike=active?pulse(t,.21,.4,.8):0;
  const mage=id==='Mage',archer=id==='Rogue_Hooded',heavy=id==='Barbarian';
  const rise=mage?.23*attack:heavy?-.16*wind-.09*strike:archer?-.1*wind:-.06*wind;
  body.position.z=active?(heavy?.21:.14)*(strike-wind):-.36*fall+.1*kneel;
  body.rotation.y=archer?-.65*wind+.24*strike:heavy?.55*wind-.63*strike:mage?.32*attack:.43*wind-.37*strike;
  head.rotation.y=-body.rotation.y*.65;
  body.position.y=(active?rise:0)+HIP+.021*idle+.075*Math.abs(run)+cheer*.16*Math.abs(idle)-fall*.13-.22*kneel-.28*fall-.1*push;
  body.rotation.x=.36*push-fall*1.46-hit*.23+.86*kneel+attack*.21+.1*Math.abs(run);
  body.rotation.x+=heavy?.38*strike-.3*wind:mage?-.23*strike:.12*strike;
  cape.rotation.x=.22+.13*Math.abs(run)+.085*idle+.48*strike;
  head.rotation.x=.22*brace+.045*idle-.16*attack+.42*kneel+.17*fall;
  // Sống động khi đứng yên: thở, đổi trọng tâm, đầu nghiêng nhẹ.
  const calm=(action==='Idle'?1:.25)*(reduced.matches?0:1);
  body.rotation.z=.31*brace+calm*.028*Math.sin(time*1.55);
  body.position.x=calm*.018*Math.sin(time*1.55+1);
  head.rotation.z=-calm*.035*Math.sin(time*1.55+.8);
  head.rotation.y+=calm*.07*Math.sin(time*.9);
  body.scale.y=1+calm*.012*Math.sin(time*2.7);
  arms.forEach((a,i)=>{
   const s=i?1:-1;a.rotation.z=s*(.2+.05*idle+cheer*2.1+hit*.61);
   a.rotation.x=-.45+s*run*.8-attack*(i?1.72:1.04)-cheer*.44+calm*.05*Math.sin(time*2.3+i*1.7);
   if(active){
    if(mage){a.rotation.z+=s*1.25*wind;a.rotation.x=-.45-1.37*strike-.64*wind}
    else if(archer){a.rotation.x=-.45-(i?.48:1.14)*wind-1.18*strike;a.rotation.y=s*.37*wind}
    else if(heavy){a.rotation.x=-.45-2.37*wind-.82*strike;a.rotation.z+=s*.33*wind}
    else a.rotation.x=-.45-(i?1.25*strike:1.05*wind+.55*strike)
   }else a.rotation.y=0;
   a.rotation.x+=(i?1.48*brace:.48*push)+kneel*(i?-.56:.41)-fall*.35;
   a.rotation.z+=s*((i?-.48:.17)*brace+kneel*.18+fall*.65);
   legs[i].rotation.x=-s*(.14+run*.86+.28*wind+.18*strike)+fall*.23+push*(i?.32:-.66)+kneel*(i?.38:-1.72)
  })
 }
 // Lò xo giảm chấn: khớp đuổi theo tư thế mục tiêu, có đà và nảy nhẹ (không bật tức thì).
 const springs=[[body,560,30],[head,300,21],[cape,120,9],[arms[0],620,31],[arms[1],620,31],[legs[0],700,34],[legs[1],700,34]].map(([j,k,c])=>({j,k,c,p:new Float32Array(9),v:new Float32Array(9),on:false}));
 function settle(dt){
  const snap=dt>.25||reduced.matches,n=snap?1:Math.max(1,Math.ceil(dt/.01)),h=snap?0:dt/n;
  for(const sp of springs){
   const j=sp.j,t=[j.position.x,j.position.y,j.position.z,j.rotation.x,j.rotation.y,j.rotation.z,j.scale.x,j.scale.y,j.scale.z];
   if(snap||!sp.on){sp.p.set(t);sp.v.fill(0);sp.on=true}
   else for(let r=0;r<n;r++)for(let c=0;c<9;c++){sp.v[c]+=((t[c]-sp.p[c])*sp.k-sp.v[c]*sp.c)*h;sp.p[c]+=sp.v[c]*h}
   j.position.set(sp.p[0],sp.p[1],sp.p[2]);j.rotation.set(sp.p[3],sp.p[4],sp.p[5]);j.scale.set(sp.p[6],sp.p[7],sp.p[8])
  }
 }
 function update(dt){raw(dt);settle(dt)}
 raw(0);settle(1);return {root,play,update}
}
