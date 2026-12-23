// Âm thanh chiêu thức: chồng nhiều lớp tiếng thu sẵn (CC0, xem sfx/NGUON.md).
// Mỗi lớp: [tên tệp, thời điểm trọng âm (giây sau mốc hoạt ảnh), âm lượng, tốc độ phát]
const CUES={
 Viking:{
  charge:[['riser-1s-strong',1.05,.55,.9],['bass-rumble-short',0,.8],['reverse-whoosh-long-strong',1.1,.4]],
  swing:[['whoosh-medium-hard',.1,.9,.8]],
  release:[['whoosh-medium-hard',.12,1,.75],['swish-hard',.14,.8,.8]],
  hit:[['impact-heavy-hard',0,1,.85],['cinematic-metal-big',0,.4,1.35]],
  impact:[['cinematic-thunder-massive',0,1],['cinematic-metal-big',0,.55],['bass-sub-drop-medium',.02,.7],['?lightning',0,1]]
 },
 Lion:{
  charge:[['riser-1s-strong',1.15,.5,.75],['bass-rumble-medium',0,1,.85],['reverse-whoosh-long-strong',1.18,.4,.8]],
  swing:[['whoosh-fast-hard',.08,.8]],
  claw:[['swish-hard',0,.9,.75],['impact-medium-hard',.02,.9,.8]],
  release:[['whoosh-slow-hard',.25,1,.7],['faller-1s-strong',0,.45],['bass-808-short',0,.5],['?fire',.12,.7]],
  hit:[['impact-deep-hard',0,1],['boom-hit-strong',0,.7]],
  impact:[['cinematic-drum-massive',0,.9],['boom-drop-strong',0,1],['cinematic-slam-big',0,.45],['?fireBig',0,1]]
 },
 Amethyst:{
  charge:[['reverse-whoosh-long-strong',1.12,.6],['shimmer-long-sparkle',.05,.6,.8],['riser-1s-soft',1.15,.6]],
  swing:[['reverse-whoosh-short-strong',.38,.7,1.1],['shimmer-short-sparkle',.05,.45]],
  release:[['zip-out-hard',0,.8,.7],['whoosh-medium-medium',.15,.8,1.15],['shimmer-medium-bright',.05,.5]],
  hit:[['impact-deep-firm',0,.8,1.1],['shimmer-short-bright',0,.8,1.2],['?ice',0,.6]],
  impact:[['cinematic-slam-massive',0,.9,1.1],['shimmer-long-bright',.02,.6,.75],['bass-sub-drop-short',0,.7],['?iceBig',0,1]]
 }
};
// Lớp nguyên tố: sét (Viking), lửa (Sư Tử), băng (Pháp sư).
const ELEMENT={lightning:'set-danh.flac',fire:'lua-phong.flac',fireBig:'lua-no.flac',ice:'bang-trung.flac',iceBig:'bang-no.flac'};
const SYNC={};
const base=new URL('./sfx/',import.meta.url);
const names=[...new Set(Object.values(CUES).flatMap(h=>Object.values(h).flat().map(l=>l[0])))];
const fileOf=n=>n[0]==='?'?ELEMENT[n.slice(1)]:n+'.flac';
let downloads,index;
const load=()=>downloads??=(async()=>{
 index=await (await fetch(new URL('sync.json',base))).json();
 return Promise.all(names.filter(fileOf).map(async n=>{
  try{const r=await fetch(new URL(fileOf(n),base));if(!r.ok)throw r.status;return[n,await r.arrayBuffer()]}
  catch(e){console.warn('Thiếu tiếng',n,e);return null}
 }))
})();
load().catch(console.warn);
export function createSkillAudio(ac,dest=ac.destination,track=()=>{}){
 const comp=ac.createDynamicsCompressor();
 comp.threshold.value=-10;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.25;
 const master=ac.createGain();master.gain.value=.85;comp.connect(master).connect(dest);
 const buffers={};
 const ready=load().then(list=>Promise.all(list.filter(Boolean).map(async([n,data])=>{buffers[n]=await ac.decodeAudioData(data.slice(0))}))).catch(console.warn);
 function cue(hero,name,at=ac.currentTime+.01){
  for(const [n,when,vol,rate=1] of CUES[hero]?.[name]??[]){
   const buf=buffers[n];if(!buf)continue;
   // Đặt sao cho trọng âm của tệp rơi đúng mốc; nếu đã trễ thì bỏ phần đầu.
   let start=at+when-(index[fileOf(n).replace('.flac','')]??0)/rate,skip=0;
   if(start<at){skip=(at-start)*rate;start=at}
   const s=ac.createBufferSource();s.buffer=buf;s.playbackRate.value=rate;
   const g=ac.createGain();g.gain.value=vol;s.connect(g).connect(comp);
   track(s);s.start(start,skip)
  }
 }
 cue.ready=ready;
 return cue
}
