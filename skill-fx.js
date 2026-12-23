// Hiệu ứng chiêu thức nhiều lớp: tụ lực → phóng → nổ → dư âm. Chỉ tạo hình, không xử lý sát thương.
export function createSkillFx({THREE:T,S,parts,lite,wait}){
 const tex=(draw,size=512)=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.translate(size/2,size/2);draw(g,size/2);const t=new T.CanvasTexture(c);t.anisotropy=4;return t};
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const crack=tex((g,r)=>{
  g.strokeStyle='#fff';g.lineCap='round';g.shadowColor='#fff';g.shadowBlur=14;
  const branch=(a,x,y,w,len)=>{let d=0;while(d<len&&w>.6){const step=rnd(14,30);a+=rnd(-.55,.55);const nx=x+Math.cos(a)*step,ny=y+Math.sin(a)*step;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;d+=step;w*=.86;if(Math.random()<.22)branch(a+rnd(-1.2,1.2),x,y,w*.6,len*.35)}};
  for(let i=0;i<11;i++)branch(i/11*6.283+rnd(-.2,.2),0,0,rnd(8,14),r*rnd(.6,.96))
 });
 const rune=tex((g,r)=>{
  g.strokeStyle=g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=12;
  for(const [k,w] of [[.95,5],[.86,2],[.56,4],[.22,2]]){g.lineWidth=w;g.beginPath();g.arc(0,0,r*k,0,6.283);g.stroke()}
  for(let i=0;i<24;i++){g.save();g.rotate(i/24*6.283);g.lineWidth=3;g.beginPath();g.moveTo(0,-r*.84);g.lineTo(rnd(-10,10),-r*.71);g.lineTo(rnd(-14,14),-r*.6);g.stroke();g.restore()}
  g.lineWidth=3;for(const o of [0,Math.PI/3]){g.beginPath();for(let i=0;i<4;i++){const a=o+i*2.094;g[i?'lineTo':'moveTo'](Math.cos(a)*r*.55,Math.sin(a)*r*.55)}g.stroke()}
 });
 const soft=(stops)=>tex((g,r)=>{const gr=g.createRadialGradient(0,0,0,0,0,r);for(const [p,a] of stops)gr.addColorStop(p,`rgba(255,255,255,${a})`);g.fillStyle=gr;g.fillRect(-r,-r,r*2,r*2)},256);
 const dot=soft([[0,1],[.25,.6],[1,0]]),wave=soft([[0,0],[.6,0],[.86,.9],[1,0]]),
  beam=(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(0,0,4,128);return new T.CanvasTexture(c)})(),puff=soft([[0,.75],[.55,.35],[1,0]]);

 const light=new T.PointLight('#ffffff',0,26,1.6);S.add(light);
 const add=(geo,mat,life,upd)=>{const m=new T.Mesh(geo,mat);S.add(m);parts.push({m,t:0,life,upd});return m};
 const mat=(c,map,boost=1.6,blend=T.AdditiveBlending)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(boost),map,transparent:true,depthWrite:false,side:T.DoubleSide,blending:blend});
 const PI2=Math.PI*2,n=v=>lite()?Math.ceil(v*.5):v;

 // Hình phẳng trên nền sân.
 function decal(map,c,x,z,size,life,{grow=.12,spin=0,boost=1.8,y=.07,hold=.55}={}){
  const m=add(new T.PlaneGeometry(1,1),mat(c,map,boost),life,(o,k)=>{
   const t=k*life;o.scale.setScalar(size*(grow?Math.min(1,.25+.75*t/grow):1));o.rotation.z+=spin*.016;
   o.material.opacity=k<hold?1:1-(k-hold)/(1-hold)});
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.scale.setScalar(.01);return m}
 const shock=(c,x,size,life=.55,y=.09)=>{const m=add(new T.PlaneGeometry(1,1),mat(c,wave,2),life,(o,k)=>{o.scale.setScalar(.3+size*(1-(1-k)**3));o.material.opacity=(1-k)**1.5});m.rotation.x=-Math.PI/2;m.position.set(x,y,0)};
 const glowAt=(c,x,y,z,size,life,boost=2)=>{const m=add(new T.PlaneGeometry(1,1),mat(c,dot,boost),life,(o,k)=>{o.scale.setScalar(size*(.5+k));o.material.opacity=(1-k)**2});m.position.set(x,y,z)};
 function flashLight(c,x,power,life){const m=new T.Object3D();m.geometry=m.material={dispose(){}};light.color.set(c);light.position.set(x,2.2,1.6);S.add(m);parts.push({m,t:0,life,upd:(o,k)=>light.intensity=power*(1-k)**2})}
 // Làm tối sân để chiêu nổi bật.
 let dimmed=0;
 function dim(amount,life){
  const lights=[];S.traverse(o=>{if(o.isLight&&o!==light){o.userData.full??=o.intensity;lights.push(o)}});
  const m=new T.Object3D(),id=++dimmed;m.geometry=m.material={dispose(){}};S.add(m);
  parts.push({m,t:0,life,upd:(o,k)=>{if(id!==dimmed)return;const d=amount*Math.min(1,k*6,(1-k)*3);for(const l of lights)l.intensity=l.userData.full*(1-d)}})}
 function reset(){light.intensity=0;S.traverse(o=>{if(o.isLight&&o.userData.full!=null)o.intensity=o.userData.full})}

 // Đá văng có trọng lực, nảy một lần.
 function debris(x,count,power,hot){
  for(let i=0;i<n(count);i++){
   const s=rnd(.07,.2),v=new T.Vector3(rnd(-1,1),rnd(.8,2.2),rnd(-1,1)).multiplyScalar(power*rnd(.5,1));
   const m=add(new T.DodecahedronGeometry(s,0),new T.MeshStandardMaterial({color:'#3a3038',roughness:.9,emissive:hot,emissiveIntensity:.9,transparent:true,flatShading:true}),rnd(.9,1.4),(o,k,dt)=>{
    v.y-=13*dt;o.position.addScaledVector(v,dt);if(o.position.y<s){o.position.y=s;v.y=Math.abs(v.y)*.35;v.x*=.6;v.z*=.6}
    o.rotation.x+=7*dt;o.rotation.z+=5*dt;o.material.emissiveIntensity=.9*(1-k);o.material.opacity=Math.min(1,(1-k)*3)});
   m.position.set(x+rnd(-.4,.4),.2,rnd(-.4,.4))}}
 function smoke(x,count,c,size){
  for(let i=0;i<n(count);i++){const a=rnd(0,PI2),sp=rnd(.6,1.8),y=rnd(.2,.8);
   const m=add(new T.PlaneGeometry(1,1),mat(c,puff,1,T.NormalBlending),rnd(.9,1.5),(o,k)=>{o.position.set(x+Math.cos(a)*sp*k*1.6,y+k*1.2,Math.sin(a)*sp*k-.3);o.scale.setScalar(size*(.4+k));o.material.opacity=.5*Math.sin(Math.PI*Math.min(1,k*1.1))});
   m.position.set(x,y,0);m.scale.setScalar(.01)}}
 // Tia lửa vệt dài.
 function streaks(x,y,c,count,speed){
  for(let i=0;i<n(count);i++){const a=rnd(0,PI2),s=speed*rnd(.4,1.2),vx=Math.cos(a)*s,vy=Math.sin(a)*s;
   const m=add(new T.PlaneGeometry(1,1),mat(i%4?c:'#ffffff',dot,2.6),rnd(.25,.6),(o,k,dt)=>{const dy=vy-9*k;o.position.x+=vx*dt;o.position.y+=dy*dt;o.rotation.z=Math.atan2(dy,vx);o.scale.set(1*(1-k)+.05,.09*(1-k)+.01,1);o.material.opacity=1-k*k});
   m.position.set(x,y,.5);m.scale.setScalar(.01)}}
 // Hạt bay theo đường xoắn: in=true thì hút vào tâm.
 function swirl(x,y,c,count,radius,life,inward=true,size=.11){
  for(let i=0;i<n(count);i++){const a=rnd(0,PI2),r=radius*rnd(.6,1.2),h=rnd(-1,1);
   const m=add(new T.PlaneGeometry(1,1),mat(i%3?c:'#ffffff',dot,2.4),life*rnd(.7,1),(o,k)=>{const q=inward?1-k:k,ang=a+k*7;o.position.set(x+Math.cos(ang)*r*q,y+h*q*1.4,Math.sin(ang)*r*q*.7+.3);o.scale.setScalar(size*(1.6-k));o.material.opacity=Math.min(1,k*5)*(inward?1:1-k)});
   m.scale.setScalar(.01)}}
 // Sét gãy khúc, tự đổi hình liên tục.
 function bolt(from,to,c,width,life){
  const make=()=>{const pts=[];for(let j=0;j<=10;j++){const p=from.clone().lerp(to,j/10);if(j&&j<10){p.x+=rnd(-.45,.45);p.y+=rnd(-.2,.2);p.z+=rnd(-.25,.25)}pts.push(p)}const path=new T.CurvePath();for(let j=1;j<pts.length;j++)path.add(new T.LineCurve3(pts[j-1],pts[j]));return path};
  let path=make();
  for(const [w,col,op] of [[width*3.2,c,.45],[width,'#f4fcff',1]]){let last=0;
   add(new T.TubeGeometry(path,30,w,5,false),mat(col,null,2.2),life,(o,k)=>{const step=Math.floor(k*life/.05);if(step!==last){last=step;if(w===width*3.2)path=make();o.geometry.dispose();o.geometry=new T.TubeGeometry(path,30,w*(1-k*.6),5,false)}o.material.opacity=op*(1-k*k)})}}
 // Gai pha lê / cột đá trồi lên từ đất.
 function spikes(x,c,count,radius,height){
  for(let i=0;i<n(count);i++){const a=i/n(count)*PI2+rnd(-.2,.2),r=radius*rnd(.55,1.15),h=height*rnd(.55,1.2),px=x+Math.cos(a)*r,pz=Math.sin(a)*r*.8;
   const m=add(new T.ConeGeometry(.19,1,5),mat(c,null,1.5),1.1,(o,k)=>{const up=Math.min(1,k/.12),s=h*(1-(1-up)**3);o.scale.set(1,Math.max(.01,s),1);o.position.set(px,s/2,pz);o.material.opacity=k<.6?.92:.92*(1-(k-.6)/.4)});
   m.position.set(px,0,pz);m.scale.y=.01;m.rotation.z=-Math.cos(a)*.4;m.rotation.x=Math.sin(a)*.4}}
 // Lưỡi chém hình trăng khuyết.
 function crescent(c,x,y,dir,size,tilt,life=.3){
  for(const [inner,col,boost] of [[.72,c,2.2],[.94,'#ffffff',2.4]]){
   const m=add(new T.RingGeometry(inner,1.04,48,1,-1.25,2.5),mat(col,null,boost),life,(o,k)=>{o.rotation.z=(dir<0?Math.PI:0)+dir*(tilt-2.6*(1-(1-k)**3));o.scale.setScalar(size*(.85+k*.35));o.material.opacity=1-k*k});
   m.position.set(x,y,.75);m.scale.setScalar(.01)}}

 const COL={Viking:['#38c6ff','#1466ff'],Lion:['#ff9a1f','#ff3d0d'],Amethyst:['#b66bff','#7a2cff']};
 return{
  reset,
  charge(hero,x){
   const [a,b]=COL[hero];dim(.62,2.3);flashLight(a,x,40,1.1);
   decal(rune,a,x,0,4.6,1.15,{spin:hero==='Lion'?1:2.2});
   swirl(x,1.4,a,44,2.6,.7);glowAt(b,x,1.4,-.4,4.5,.8,1.2);
   if(hero==='Viking')for(let i=0;i<5;i++)bolt(new T.Vector3(x+rnd(-1.6,1.6),7,rnd(-.6,.6)),new T.Vector3(x+rnd(-.4,.4),1.7,.2),a,.022,.25+i*.11);
   if(hero==='Lion'){decal(crack,b,x,0,4.4,1.3,{grow:.6});debris(x,9,1.8,a);streaks(x,.3,a,18,3)}
   if(hero==='Amethyst')spikes(x,a,9,1.5,.9)
  },
  release(hero,from,to,dir){
   const [a,b]=COL[hero];
   if(hero==='Lion'){
    // Mặt đất nứt và phun lửa chạy dần tới đối thủ.
    for(let j=1;j<=6;j++){const x=from+(to-from)*j/6.4;
     // Dùng wait của game: không được thêm hiệu ứng ngay giữa lúc đang duyệt danh sách parts.
     wait(j*.065,()=>{decal(crack,j%2?a:b,x,0,2.1,1.1,{grow:.08});spikes(x,b,5,.35,1.5);debris(x,3,2,a);glowAt(a,x,.5,.4,2.2,.3)})}
    shock(a,from,4,.4)
   }else if(hero==='Viking'){crescent(a,to-dir*1.1,1.5,dir,1.9,1.5,.34)}
   else{for(let i=0;i<3;i++)shock(a,from,2.4+i,.35+i*.08)}
  },
  impact(hero,x,dir,ult){
   const [a,b]=COL[hero];
   if(!ult){crescent(a,x-dir*.35,1.35,dir,1.15,1.3);streaks(x,1.3,a,14,6);decal(crack,a,x,0,1.9,.6,{grow:.05,hold:.3});flashLight(a,x,28,.25);glowAt(a,x,1.3,.6,2.2,.2);return}
   flashLight(a,x,90,.8);glowAt('#ffffff',x,1.3,.8,2.8,.14,1.2);glowAt(a,x,1.4,-.3,6,.6,1.4);
   decal(crack,a,x,0,6.2,1.7,{grow:.1});decal(crack,'#ffffff',x,0,3,.45,{grow:.08,y:.08,hold:.1});
   shock(a,x,8,.6);shock('#ffffff',x,5,.38,.1);streaks(x,1.3,a,46,11);debris(x,22,3.4,b);smoke(x,11,hero==='Lion'?'#3b231c':'#22263c',2.6);
   if(hero==='Viking'){
    bolt(new T.Vector3(x,11,0),new T.Vector3(x,.1,0),a,.11,.5);bolt(new T.Vector3(x-2,8,-.5),new T.Vector3(x,.6,0),a,.04,.35);
    for(let i=0;i<7;i++){const t=i/7*PI2+rnd(-.3,.3);bolt(new T.Vector3(x,.15,0),new T.Vector3(x+Math.cos(t)*rnd(1.6,2.8),.1,Math.sin(t)*rnd(1,2)),a,.018,rnd(.35,.7))}
   }else if(hero==='Lion'){
    spikes(x,b,11,1.25,2.6);swirl(x,2.2,'#ffc53d',48,2.6,1.1,false,.16);
    const pillar=add(new T.CylinderGeometry(.6,1.05,7,24,1,true),mat(b,beam,1.1),.6,(o,k)=>{o.scale.set(1+k*.7,1,1+k*.7);o.material.opacity=.7*(1-k)**2});pillar.position.set(x,3.5,0);
    crescent('#ffbf49',x,1.4,dir,2.2,1.4,.42)
   }else{
    spikes(x,a,14,1.35,2.3);swirl(x,1.5,a,54,3,1,false,.15);decal(rune,b,x,0,5.4,1.2,{spin:-4});
    for(let i=0;i<3;i++){const m=add(new T.TorusGeometry(1,.04,6,60),mat(i%2?'#ffd9ff':a,null,2),.6+i*.14,(o,k)=>{o.scale.setScalar(.2+(2.4+i*.5)*(1-(1-k)**3));o.material.opacity=1-k});m.position.set(x,1.35,.2);m.rotation.x=1.15+i*.45;m.rotation.y=i*.7;m.scale.setScalar(.01)}
   }
  }
 }
}
