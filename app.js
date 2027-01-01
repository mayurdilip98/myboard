'use strict';
// The board itself: sounds, audio engine, timing and the main screen.
// Load order: samples, help, theory, app, clips (voice and sound editing), library (ready-made sounds), studio (panel, mixer, MIDI, export), home (boards and saving).
// When running as the Mac app, files and saving go through the app instead of the browser.
const native=window.webkit?.messageHandlers?.native;
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props)k==='cls'?e.className=props[k]:k.startsWith('aria')||k==='style'?e.setAttribute(k,props[k]):e[k]=props[k];e.append(...kids);return e};
// kind: hit | tone (chord notes) | scale (fixed notes) | chord | synth | slices. g = level in the original mix
const HAND=[62,65,67,69,72,74,77,79,81,84];
const BASE=[
 {id:'kick',name:'Kick',col:'#ff8a65',kind:'hit',g:.62,pan:0,rev:0,dly:0},
 {id:'clap',name:'Clap',col:'#ff8a65',kind:'hit',g:.32,pan:.05,rev:.4,dly:0},
 {id:'hat',name:'Hat',col:'#ffa873',kind:'hit',g:.2,pan:-.2,rev:.08,dly:0},
 {id:'shaker',name:'Shaker',col:'#ffa873',kind:'hit',g:.32,pan:.3,rev:.1,dly:0},
 {id:'bone',name:'Bone click',col:'#f7d154',kind:'hit',g:.46,pan:.6,rev:.3,dly:0},
 {id:'claypot',name:'Clay pot',col:'#f7d154',kind:'hit',g:.95,pan:-.35,rev:.15,dly:0},
 {id:'water',name:'Water drop',col:'#e6e66b',kind:'hit',g:.75,pan:.75,rev:.4,dly:.1},
 {id:'slap',name:'Hand slap',col:'#e6e66b',kind:'hit',g:.7,pan:-.6,rev:.2,dly:0},
 {id:'lowdrum',name:'Low drum',col:'#c3e06a',kind:'hit',g:.75,pan:.35,rev:.18,dly:0},
 {id:'gong',name:'Gong',col:'#c3e06a',kind:'hit',g:.18,pan:.2,rev:.5,dly:0,tonal:1},
 {id:'bass',name:'Bass',col:'#4fe3c1',kind:'tone',g:.4,pan:0,rev:0,dly:0,len:2,rows:['Root','Fifth','Octave']},
 {id:'harp',name:'Plucks',col:'#6fdcf0',kind:'tone',g:.3,pan:-.15,rev:.3,dly:.2,rows:['Chord 1','Chord 2','Chord 3','Chord 4','Chord 5','High 1','High 2','High 3']},
 {id:'handpan',name:'Handpan',col:'#7cc4ff',kind:'scale',g:.4,pan:.1,rev:.4,dly:.32,rows:HAND},
 {id:'kalimba',name:'Kalimba',col:'#7cc4ff',kind:'scale',g:.34,pan:-.1,rev:.4,dly:.35,rows:HAND},
 {id:'bowl',name:'Singing bowl',col:'#98a9ff',kind:'scale',g:.18,pan:.45,rev:.7,dly:.1,rows:[57,62,65,69,74,77]},
 {id:'roll',name:'Ringing chord',col:'#b79cff',kind:'chord',g:.4,pan:0,rev:.5,dly:.15,smp:'harp'},
 {id:'keys',name:'Soft keys',col:'#d98af0',kind:'chord',g:.09,pan:0,rev:.3,dly:.1,len:4},
 {id:'pad',name:'Warm pad',col:'#ff9fc0',kind:'chord',g:.1,pan:0,rev:.45,dly:0,len:16},
 {id:'swell',name:'Bloom swell',col:'#ff9fc0',kind:'chord',g:.28,pan:0,rev:.5,dly:0}];
let TR=BASE.slice();
// ---------- starting songs ----------
const hit=(...s)=>Object.fromEntries(s.map(x=>[x+':0',1])),line=(...a)=>Object.fromEntries(a.map(([s,r])=>[s+':'+r,1]));
// the "bloom" track, rebuilt as patterns
function starter(){
 const h=hit,n=line;
 const four=h(0,4,8,12,16,20,24,28),plk=n([4,1],[8,2],[11,4],[21,1],[24,3],[30,4]),pad=h(0,16),hats=h(2,6,14,18,22,30),shk=h(1,5,9,17,21,25),bone=h(3,19),pot=h(7,23),
 wat={'10:0':1,'29:0':.6},bass=n([2,0],[10,0],[18,0],[22,0],[30,0]),hp1=n([2,5],[6,6],[18,4],[25,3]),hp2=n([2,6],[6,8],[9,7],[18,7],[22,5]);
 const core={kick:four,clap:h(12,28),hat:hats,bone,claypot:pot,water:wat,slap:h(15),lowdrum:h(27),bass,harp:plk,pad,roll:h(0)};
 const pats=[{name:'Seed',n:{roll:h(0,16),harp:plk,pad,bowl:n([0,1])}},
 {name:'Kick in',n:{kick:four,bone,claypot:pot,roll:h(0,16),harp:plk,pad}},
 {name:'Groove',n:{...core,handpan:hp1}},
 {name:'Calm',n:{roll:h(0,16),harp:n([4,1],[11,4],[21,1],[30,4]),handpan:hp2,pad,keys:h(0,16),bowl:n([0,3]),swell:h(18)}},
 {name:'Bloom',n:{...core,shaker:shk,handpan:hp1,bowl:n([0,3])}},
 {name:'Full bloom',n:{...core,shaker:shk,handpan:hp2,bowl:n([0,4],[16,5]),gong:h(0),keys:h(7,26),swell:h(18)}},
 {name:'Petals fall',n:{kick:four,bone,claypot:pot,roll:h(0,16),harp:plk,pad,handpan:hp1,bass:n([2,0],[18,0])}}];
 const A=['Dm','Bb','Gm','Am'],B=['Bb','C','Dm','Am'];
 const song=[[0,8,A,8],[1,8,A,18],[2,16,A,42],[3,8,B,30],[4,16,A,78],[5,8,B,100],[6,8,A,50]].map(([pat,bars,ch,bloom])=>({pat,bars,ch:ch.slice(),bloom}));
 return{v:1,bpm:130,swing:10,key:0,vol:80,mix:{},pats,song,sel:4,mode:'loop'};
}
const blank=()=>({v:1,bpm:120,swing:0,key:0,vol:80,mix:{},pats:[{name:'Part 1',n:{}}],song:[{pat:0,bars:4,ch:['Dm','Bb','F','C'],bloom:70}],sel:0,mode:'loop'});
// 134 BPM in G minor, with space left for a voice
function vocalHouse(){
 const h=hit,n=line,four=h(0,4,8,12,16,20,24,28),clap=h(4,12,20,28),hats=h(2,6,10,14,18,22,26,30),shk=h(1,3,9,11,17,19,25,27),pad=h(0,16),bass=n([2,0],[6,0],[10,0],[14,2],[18,0],[22,0],[27,0],[30,1]),keys=h(0,3,10,16,19,26),lead=n([4,4],[7,3],[10,2],[20,4],[23,5],[26,3]);
 const pats=[{name:'Intro',n:{pad,keys:h(0,16),kalimba:n([4,4],[10,2],[20,4])}},{name:'Build',n:{pad,keys,hat:hats,shaker:shk,clap,kalimba:lead,swell:h(18)}},
 {name:'Drop',n:{kick:four,clap,hat:hats,shaker:shk,bass,keys,pad,kalimba:lead}},{name:'Breathe',n:{pad,roll:h(0,16),handpan:n([6,4],[14,2],[22,5]),swell:h(18)}},{name:'Outro',n:{kick:four,hat:hats,pad,keys:h(0,16)}}];
 const C=['Bb','C','Dm','F'],S=(pat,bars,bloom,auto)=>({pat,bars,ch:C.slice(),bloom,...(auto?{auto}:{})});
 return{v:1,bpm:134,swing:8,key:5,vol:80,mix:{},pats,song:[S(0,8,18),S(1,8,40,{bloom:[[0,.25],[1,.95]]}),S(2,16,100),S(3,8,35),S(1,8,40,{bloom:[[0,.25],[1,.95]]}),S(2,16,100),S(4,8,40,{bloom:[[0,.6],[1,.12]]})],sel:2,mode:'loop'};
}
// ---------- state ----------
// st holds everything that Undo can change. custom holds the audio of added sounds.
let st=blank(),custom=[],cur='handpan',lastRow={},undo=[],redo=[];
const clone=x=>JSON.parse(JSON.stringify(x));
const MIX={vol:80,mute:false,solo:false,rev:0,dly:0,pan:0,len:0,pitch:0,lo:0,mid:0,hi:0,cut:100,comp:0,drive:0,rows:'easy',mono:false};
const mixOf=id=>{const m=st.mix[id]||(st.mix[id]={});if(m.drive===undefined){const t=TR.find(x=>x.id===id)||{};for(const k in MIX)if(m[k]===undefined)m[k]=(['pan','rev','dly','len'].includes(k)?t[k]:null)??MIX[k]}return m};
const sec=()=>st.song[st.sel],pat=()=>st.pats[sec().pat],notes=id=>pat().n[id]||(pat().n[id]={}),trackOf=id=>TR.find(t=>t.id===id);
const buttons=()=>{$('undo').disabled=!undo.length;$('redo').disabled=!redo.length};
const snap=()=>{undo.push(JSON.stringify(st));if(undo.length>80)undo.shift();redo=[];buttons()};
function travel(from,to){if(!from.length)return;to.push(JSON.stringify(st));const m=st.mode;st=JSON.parse(from.pop());st.mode=m;picked=null;syncCustom();buttons();all()}
// Audio of removed sounds is kept until the board is closed, so Undo can bring it back.
const attic={};
function syncCustom(){for(const c of custom.slice())if(!st.mix[c.id]){attic[c.id]=c;custom=custom.filter(x=>x!==c);customChanged=true}for(const id in attic)if(st.mix[id]&&!custom.some(c=>c.id===id)){custom.push(attic[id]);customChanged=true}}
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('show'),3600)};
// ---------- notes ----------
// A note is stored as "step:row" → loudness, or [loudness, length]. Step counts 16ths and may be a fraction.
// Row is a position in the simple rows, or "n62" for one exact note.
const loud=x=>Array.isArray(x)?x[0]:x,lenOf=x=>Array.isArray(x)?x[1]:0,pack=(v,l)=>l?[v,l]:v;
const cut=k=>{const i=k.indexOf(':');return[+k.slice(0,i),k.slice(i+1)]},stepKey=(s,r)=>Math.round(s*1000)/1000+':'+r;
const patLen=p=>p.len||2;
const exact=r=>typeof r==='string'&&r[0]==='n'?+r.slice(1):null;
const fixedNote=(t,r)=>exact(r)??(t.kind==='scale'||t.kind==='synth'?easyMidi(t.rows[r]??HAND[0],st.scale||'minor'):null);
const noteName=n=>NOTE[(n+st.key+120)%12]+(Math.floor((n+st.key)/12)-1);
const chordName=c=>{const C=chordOf(c);return NOTE[(C[3]+st.key+120)%12]+C[4]};
// The rows shown for a sound, low to high. Notes that do not fit the chosen rows still get a row, so nothing is hidden.
function rowsOf(t){
 if(!t.rows)return[];const mode=mixOf(t.id).rows,fixed=t.kind==='scale'||t.kind==='synth',out=[];
 const add=(tok,midi,label)=>{const same=midi!=null&&out.find(r=>r.midi===midi);if(same)same.toks.push(String(tok));else out.push({toks:[String(tok)],put:tok,midi,label:label??noteName(midi)})};
 const wide=mode!=='easy'&&(fixed||t.kind==='tone');
 if(wide&&fixed||!wide){if(!wide)t.rows.forEach((r,i)=>add(i,fixed?easyMidi(r,st.scale||'minor'):null,fixed?undefined:r))}else t.rows.forEach((r,i)=>add(i,null,r));
 if(wide){const[a,b]=t.id==='bass'?[26,50]:t.kind==='synth'?[38,86]:[55,86];for(let m=a;m<=b;m++)if(mode==='all'||inScale(m,st.scale||'minor'))add('n'+m,m)}
 const have=new Set(out.flatMap(r=>r.toks));
 for(const k in pat().n[t.id]||{}){const r=cut(k)[1];if(have.has(r))continue;have.add(r);const m=fixedNote(t,r);if(m!=null)add(r,m)}
 return fixed||wide?out.sort((a,b)=>(a.midi??-1)-(b.midi??-1)):out;
}
// ---------- audio ----------
const BUF={};let ac=null,eng=null;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
async function loadAudio(){
 const c=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
 await Promise.all(Object.entries(SAMPLES).flatMap(([id,z])=>{BUF[id]={};return Object.entries(z).map(async([m,s])=>{BUF[id][m]={b:await c.decodeAudioData(b64(s.wav)),pk:s.peak/.95}})}));
 ac=c;for(const x of custom)await decodeCustom(x);
 eng=makeEngine(ac);applyMix(eng);
}
let booting;const boot=()=>(booting=booting||loadAudio()).then(()=>ac.resume());
const decodeCustom=async c=>{BUF[c.id]={0:{b:await ac.decodeAudioData(b64(c.data.split(',')[1])),pk:1}};prepClip(c.id)};
function impulse(c){const n=Math.round(2.6*c.sampleRate),b=c.createBuffer(2,n,c.sampleRate);let seed=11;const r=()=>(seed=(seed*16807)%2147483647)/1073741823.5-1;for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0,lo=0,e=0;for(let i=0;i<n;i++){const t=i/c.sampleRate;l+=(.55-.17*t)*(r()-l);lo+=.03*(l-lo);d[i]=(l-lo)*Math.exp(-t*2.7)*Math.min(1,t*60);e+=d[i]**2}const g=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=g}return b}
function makeEngine(c,stem){
 const G=(v,...to)=>{const g=c.createGain();g.gain.value=v;to.forEach(t=>g.connect(t));return g};
 const vol=G(.8,c.destination),lim=c.createDynamicsCompressor();lim.threshold.value=-7;lim.ratio.value=12;lim.knee.value=6;lim.attack.value=.002;lim.release.value=.12;lim.connect(vol);
 const an=c.createAnalyser();an.fftSize=1024;vol.connect(an);
 const gate=G(1,stem?vol:lim),duck=G(1,gate),flt=c.createBiquadFilter();flt.type='lowpass';flt.Q.value=.6;flt.connect(duck);
 const conv=c.createConvolver();conv.normalize=false;conv.buffer=impulse(c);conv.connect(G(.5,duck));
 const rev=c.createBiquadFilter();rev.type='highpass';rev.frequency.value=260;rev.connect(conv);
 const dly=G(1),d1=c.createDelay(2),d2=c.createDelay(2),dl=c.createBiquadFilter();dl.type='lowpass';dl.frequency.value=3000;dly.connect(dl);dl.connect(d1);const fb=G(.36,dl);d1.connect(d2);d2.connect(fb);
 const p1=c.createStereoPanner(),p2=c.createStereoPanner();p1.pan.value=-.75;p2.pan.value=.75;d1.connect(p1);d2.connect(p2);p1.connect(G(.8,duck));p2.connect(G(.6,duck));
 return{c,vol,an,gate,duck,flt,rev,dly,d1,d2,T:{},G,live:new Set(),moved:new Map()};
}
const cutHz=v=>120*(160**(clamp(v,0,100)/100)),usesCut=id=>mixOf(id).cut<100||st.song.some(s=>s.auto?.[id+'.cut']);
// Each sound: in → tone, dirt, squeeze, filter (only the ones in use) → level → movement → left/right → out, Space and Echo
function channel(e,t){
 if(e.T[t.id])return e.T[t.id];const c=e.c,ch={in:e.G(1),vol:e.G(1),auto:e.G(1),pan:c.createStereoPanner(),rev:e.G(0,e.rev),dly:e.G(0,e.dly)};
 ch.vol.connect(ch.auto);ch.auto.connect(ch.pan);ch.pan.connect(ch.rev);ch.pan.connect(ch.dly);
 if(c===ac){ch.an=c.createAnalyser();ch.an.fftSize=512;ch.pan.connect(ch.an)}
 return e.T[t.id]=ch;
}
const shape=k=>{const n=1024,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=Math.tanh(k*(i/(n-1)*2-1))/Math.tanh(k);return a};
function wire(e,t,ch,m){
 const c=e.c,eq=!!(m.lo||m.mid||m.hi),lp=usesCut(t.id),tonal=t.kind!=='hit'&&t.kind!=='slices'||t.tonal,out=m.bus?(m.bus==='music'?'flt':'gate'):t.id==='bass'?'duck':tonal?'flt':'gate',sig=[eq,m.drive>0,m.comp>0,lp,out].join();
 if(ch.sig!==sig){
  ch.sig=sig;[ch.in,ch.lo,ch.mid,ch.hi,ch.drv,ch.drvG,ch.comp,ch.compG,ch.lp].forEach(n=>n?.disconnect());ch.lo=ch.mid=ch.hi=ch.drv=ch.drvG=ch.comp=ch.compG=ch.lp=null;let last=ch.in;const then=n=>{last.connect(n);last=n;return n},bq=(type,f)=>{const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;return then(b)};
  if(eq){ch.lo=bq('lowshelf',220);ch.mid=bq('peaking',1100);ch.mid.Q.value=.7;ch.hi=bq('highshelf',4500)}
  if(m.drive>0){ch.drv=then(c.createWaveShaper());ch.drv.oversample='2x';ch.drvG=then(e.G(1))}
  if(m.comp>0){ch.comp=then(c.createDynamicsCompressor());ch.compG=then(e.G(1))}
  if(lp){ch.lp=bq('lowpass',18000);ch.lp.Q.value=.8}
  last.connect(ch.vol);if(ch.out)ch.pan.disconnect(ch.out);ch.pan.connect(ch.out=e[out]);
 }
 if(eq){ch.lo.gain.value=m.lo;ch.mid.gain.value=m.mid;ch.hi.gain.value=m.hi}
 if(ch.drv&&ch.drvAmt!==m.drive){const k=1+m.drive*14;ch.drv.curve=shape(k);ch.drvG.gain.value=k**-.55}ch.drvAmt=ch.drv?m.drive:null;
 if(ch.comp){ch.comp.threshold.value=-12-28*m.comp;ch.comp.ratio.value=2+m.comp*8;ch.comp.attack.value=.006;ch.comp.release.value=.14;ch.compG.gain.value=1/(1+1.4*m.comp)}
}
function applyMix(e,glide=.02){const solo=TR.some(t=>mixOf(t.id).solo),n=e.c.currentTime,set=(p,v)=>glide?p.setTargetAtTime(v,n,glide):p.value=v;
 for(const t of TR){const m=mixOf(t.id),ch=channel(e,t);wire(e,t,ch,m);set(ch.vol.gain,m.mute||solo&&!m.solo?0:(m.vol/80)**2);
  for(const k of['pan','rev','dly','cut'])if(!e.moved.has(t.id+'.'+k))set2(e,t.id+'.'+k,null,n,glide)}
 set(e.vol.gain,e.stem?.5:(st.vol/80)**2*.8);const d=Math.min(1.9,3*15/st.bpm);set(e.d1.delayTime,d);set(e.d2.delayTime,d)}
const bloomHz=v=>420*(38**(v/100));
// ---------- movement over time ----------
// A section may hold auto:{'bloom':[[x,y],…],'handpan.vol':…}; x runs over the section, both are 0 to 1.
function along(P,x){let a=P[0];for(const b of P){if(b[0]>=x)return b[0]===a[0]?b[1]:a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);a=b}return a[1]}
function set2(e,key,y,at,glide=.02){const[id,k]=key.split('.'),ch=e.T[id];if(!ch)return;const m=mixOf(id);
 const p=k==='vol'?ch.auto.gain:k==='pan'?ch.pan.pan:k==='cut'?ch.lp?.frequency:ch[k].gain;if(!p)return;
 const v=k==='vol'?(y==null?1:y*y):k==='pan'?(y==null?m.pan:y*2-1):k==='cut'?cutHz(y==null?m.cut:y*100):(y??m[k]);glide?p.setTargetAtTime(v,at,glide):p.value=v}
function autoStep(e,s,b,p,at){
 const A=s.auto||{},x=((b%s.bars)*16+p%16)/(s.bars*16);
 if(A.bloom)e.flt.frequency.setTargetAtTime(bloomHz(along(A.bloom,x)*100),at,.05);else if(p%16===0)e.flt.frequency.setTargetAtTime(bloomHz(s.bloom),at,.25);
 for(const k in A)if(k!=='bloom'&&A[k].length){set2(e,k,along(A[k],x),at,p===0?.002:.03);e.moved.set(k,1)}
 for(const k of e.moved.keys())if(!A[k]?.length){e.moved.delete(k);set2(e,k,null,at)}
}
// ---------- playing one sound ----------
// Ends a note that is already sounding. Used for held keys and for clips that play one at a time.
const letGo=(c,a,s,at,rel)=>{const g=a.gain;g.cancelScheduledValues(at);g.setTargetAtTime(0,at,rel/4);s.forEach(x=>{try{x.stop(at+rel*1.6)}catch(e){}})};
function track(e,t,a,srcs,out,hold,rel=.07){
 srcs.forEach(s=>e.live.add(s));let left=srcs.length;srcs.forEach(s=>s.onended=()=>{e.live.delete(s);if(!--left)out.disconnect()});
 if(hold&&e.tap)e.tap.push(()=>letGo(e.c,a,srcs,e.c.currentTime,rel));
}
function voice(e,t,note,at,g,pan=0,hold=0,det=0,slice=null){
 const clip=CLIP[t.id],set=clip?null:BUF[t.smp||t.id];if(!set&&!clip)return;let key=0,rate=1;const m=mixOf(t.id);
 if(note!=null){const want=note+st.key;key=Object.keys(set).reduce((a,b)=>Math.abs(b-want)<Math.abs(a-want)?b:a);rate=2**((want-key+m.pitch+det)/12)}else rate=2**((m.pitch+(t.tonal?st.key:0))/12);
 const z=clip||set[key];if(!z)return;const s=e.c.createBufferSource();s.buffer=z.b;s.playbackRate.value=rate;const a=e.c.createGain(),v=g*t.g*z.pk;at=Math.max(at,e.c.currentTime);
 let out=a;if(pan){out=e.c.createStereoPanner();out.pan.value=pan;a.connect(out)}const ch=channel(e,t);out.connect(ch.in);s.connect(a);
 if(m.mono){ch.last?.(at);ch.last=x=>letGo(e.c,a,[s],x,.02)}
 if(slice!=null&&clip){const[from,to]=clip.parts[slice]||[0,z.b.duration],d=(to-from)/rate;s.start(at,from,to-from);hold=Math.min(hold||d,Math.max(.01,d-.01))}else s.start(at);
 const rel=t.id==='pad'?.9:slice!=null?.012:.07;
 if(hold){const att=t.id==='pad'?.18:.004;a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+att);a.gain.setValueAtTime(v,at+Math.max(att,hold));a.gain.setTargetAtTime(0,at+Math.max(att,hold),rel/4);s.stop(at+Math.max(att,hold)+rel*1.6)}else a.gain.value=v;
 track(e,t,a,[s],out,hold,rel)}
function synthVoice(e,t,note,at,g,hold){
 const c=e.c,S=t.syn,m=mixOf(t.id),f=440*2**((note+st.key+m.pitch-69)/12),a=c.createGain(),lp=c.createBiquadFilter(),v=g*t.g,srcs=[];at=Math.max(at,c.currentTime);
 const osc=(type,hz,det,lv,pan)=>{const o=c.createOscillator(),og=e.G(lv);o.type=type;o.frequency.value=hz;o.detune.value=det;o.connect(og);if(pan){const p=c.createStereoPanner();p.pan.value=pan;og.connect(p);p.connect(lp)}else og.connect(lp);o.start(at);srcs.push(o)};
 if(S.width>0){osc(S.wave,f,0,.5);osc(S.wave,f,-28*S.width,.4,-.7*S.width);osc(S.wave,f,28*S.width,.4,.7*S.width)}else osc(S.wave,f,0,1);
 if(S.sub>0)osc('sine',f/2,0,S.sub);
 lp.type='lowpass';lp.Q.value=S.reso*18;const base=70*240**S.cut,top=Math.min(19000,base*2**(S.env*5)),att=Math.max(.003,S.att),end=at+Math.max(att,hold),q=lp.frequency;
 q.setValueAtTime(base,at);if(S.env>0){q.exponentialRampToValueAtTime(top,at+att);q.setTargetAtTime(base,at+att,S.dec/3+.005)}
 a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+att);a.gain.setTargetAtTime(v*S.sus,at+att,S.dec/3+.005);a.gain.setTargetAtTime(0,end,S.rel/4+.004);
 srcs.forEach(o=>o.stop(end+S.rel*1.6+.03));lp.connect(a);a.connect(channel(e,t).in);track(e,t,a,srcs,a,hold,S.rel+.02)}
function pump(e,at){const g=e.duck.gain;at=Math.max(at,e.c.currentTime);g.setTargetAtTime(1-.85*(st.pump??80)/100,at,.005);g.setTargetAtTime(1,at+.045,.075)}
function trigger(e,t,row,v,at,chord,len=0){
 const C=chordOf(chord)||CH.Dm,m=mixOf(t.id),L=len||m.len,hold=L?L*15/st.bpm*.96:0,abs=exact(row);
 if(t.kind==='slices')voice(e,t,null,at,v,0,len?hold:0,0,+row||0);
 else if(t.kind==='hit'){voice(e,t,null,at,v,0,len?hold:0);if(t.id==='kick'&&!m.mute)pump(e,at)}
 else if(t.kind==='synth')synthVoice(e,t,fixedNote(t,row),at,v,hold);
 else if(abs!=null&&t.kind!=='chord')voice(e,t,abs,at,v,0,hold);
 else if(t.id==='bass')voice(e,t,C[0]+[0,7,12][row],at,v,0,hold);
 else if(t.id==='harp')voice(e,t,row<5?C[2][row]:C[2][row-3]+12,at,v,row%2?.35:-.35,hold);
 else if(t.kind==='scale')voice(e,t,fixedNote(t,row),at,v,0,hold);
 else if(t.id==='roll')[C[0]+12,...C[2]].forEach((n,i)=>voice(e,t,n,at+i*.03,v,(i-2.5)*.22,hold));
 else if(t.id==='swell')C[2].slice(0,4).forEach((n,i)=>voice(e,t,n,at,v,(i-1.5)*.4,hold));
 else if(t.id==='pad')C[1].forEach((n,i)=>{voice(e,t,n,at,v*.6,-.6,hold,-.05);voice(e,t,n,at,v*.6,.6,hold,.05)});
 else C[1].forEach((n,i)=>voice(e,t,n,at+i*.006,v,(i-1.5)*.3,hold))}
// ---------- timing ----------
const S16=()=>15/st.bpm;let playing=false,pos=0,nextT=0,timer=0,queue=[],bars=[];
const layout=()=>{bars=[];st.song.forEach((s,i)=>{for(let b=0;b<s.bars;b++)bars.push([i,b])})};
const barAt=n=>{if(st.mode==='song'){const[i,b]=bars[n%bars.length];return{i,b}}return{i:st.sel,b:n}};
function playStep(e,p,at){const{i,b}=barAt(Math.floor(p/16)),s=st.song[i],P=st.pats[s.pat],step=(b%patLen(P))*16+p%16,sw=p%2?st.swing/100*S16():0,ch=s.ch[b%s.ch.length];
 autoStep(e,s,b,p,at);
 for(const t of TR){const q=P.n[t.id];if(!q||s.off?.includes(t.id))continue;const skip=e.only&&e.only!==t.id;if(skip&&t.id!=='kick')continue;
  for(const k in q){const[x,r]=cut(k);if(Math.floor(x)!==step)continue;const when=at+sw+(x-step)*S16();if(skip){if(!mixOf('kick').mute)pump(e,when)}else trigger(e,t,r,loud(q[k]),when,ch,lenOf(q[k]))}}
 return{i,step,ch,bar:st.mode==='song'?Math.floor(p/16)%bars.length:b%s.bars}}
const tickSound=(at,strong)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=strong?1760:1175;g.gain.setValueAtTime(.22,at);g.gain.exponentialRampToValueAtTime(.001,at+.05);o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+.06);eng.live.add(o);o.onended=()=>eng.live.delete(o)};
function tick(){if(nextT<ac.currentTime-.3)nextT=ac.currentTime+.05;while(nextT<ac.currentTime+.14){if(metro&&pos%4===0)tickSound(nextT,pos%16===0);const q=playStep(eng,pos,nextT);queue.push({...q,t:nextT});pos++;nextT+=S16()}}
let metro=false;
// Returns the moment the first bar starts. countIn adds four clicks before it.
async function play(countIn){await boot();if(playing)return nextT;layout();playing=true;pos=0;if(st.mode==='song'){for(let i=0;i<st.sel;i++)pos+=st.song[i].bars*16}
 queue=[];const n=ac.currentTime;eng.gate.gain.cancelScheduledValues(n);eng.gate.gain.setValueAtTime(1,n);eng.flt.frequency.setValueAtTime(bloomHz(sec().bloom),n);nextT=n+.08;
 if(countIn){for(let i=0;i<4;i++)tickSound(nextT+i*S16()*4,i===0);nextT+=S16()*16}const first=nextT;tick();timer=setInterval(tick,25);$('play').textContent='Stop';$('play').classList.add('on');return first}
function stop(){if(!playing)return;playing=false;clearInterval(timer);const n=ac.currentTime,g=eng.gate.gain;g.setTargetAtTime(0,n,.02);for(const s of[...eng.live])try{s.stop(n+.12)}catch(e){}g.setValueAtTime(1,n+.16);eng.duck.gain.cancelScheduledValues(n);eng.duck.gain.setTargetAtTime(1,n,.02);
 for(const k of eng.moved.keys())set2(eng,k,null,n+.15);eng.moved.clear();queue=[];paint(-1);$('play').textContent='Play';$('play').classList.remove('on');markCard(-1);$('where').textContent='1. 1. 1'}
// ---------- keyboard playing and recording ----------
let recording=false,nowChord='Dm';
// Plays a sound right now and writes it down when recording. Returns a function to call when the key is let go.
async function jam(t,row=0,v=1,held=false){
 await boot();if(!trackOf(t.id))return;const canHold=held&&(t.len||t.kind==='synth'),from=ac.currentTime;eng.tap=canHold?[]:null;
 trigger(eng,t,row,v,from,playing?nowChord:sec().ch[0],canHold?64:0);const ends=eng.tap||[];eng.tap=null;let n,k;
 if(recording&&playing){const heard=from-(ac.outputLatency||0),q=queue.reduce((a,b)=>!a||Math.abs(b.t-heard)<Math.abs(a.t-heard)?b:a,null);
  if(q&&q.t-heard<S16()*2){snap();const P=st.pats[st.song[q.i].pat],d=gridDiv(),L=patLen(P)*16,s=(Math.round((q.step+(heard-q.t)/S16())/d)*d+L)%L;n=P.n[t.id]=P.n[t.id]||{};k=stepKey(s,row);n[k]=v;refreshCells();keep()}}
 return()=>{ends.forEach(f=>f());if(n&&canHold&&n[k]!=null){n[k]=pack(v,clamp(Math.round((ac.currentTime-from)/S16()*2)/2,.5,32));refreshCells();keep()}}}
// ---------- the grid ----------
const GRIDS={'1/16':1,'1/32':.5,'Triplets':4/3,'Fast triplets':2/3};
let page=0,cells={},rolls=[],lane=null,drag=null,view='beats';
const gridDiv=()=>GRIDS[st.grid]||1,pageBars=()=>Math.min(patLen(pat()),gridDiv()<1?1:2),pages=()=>Math.ceil(patLen(pat())/pageBars()),cols=()=>Math.round(pageBars()*16/gridDiv()),colStep=i=>page*pageBars()*16+i*gridDiv();
const colOf=s=>Math.floor((s-colStep(0))/gridDiv()+.01);
// every note of a sound that falls in one column, optionally only on some rows
const within=(id,i,toks)=>Object.keys(pat().n[id]||{}).filter(k=>{const[s,r]=cut(k);return colOf(s)===i&&(!toks||toks.includes(r))});
const mark=(c,v,tail)=>{c.classList.toggle('on',v>0);c.classList.toggle('tail',!v&&!!tail);c.style.setProperty('--v',v>0?.35+.65*v:1)};
function refreshCells(){const n=cols();
 for(const id in cells){const a=new Array(n).fill(0),q=pat().n[id]||{};for(const k in q){const i=colOf(cut(k)[0]);if(i>=0&&i<n)a[i]=Math.max(a[i],loud(q[k]))}cells[id].forEach((c,i)=>mark(c,a[i]))}
 const q=pat().n[cur]||{};rolls.forEach(R=>{const a=new Array(n).fill(0),tail=[];for(const k in q){const[s,r]=cut(k);if(!R.row.toks.includes(r))continue;const i=colOf(s);if(i>=0&&i<n)a[i]=Math.max(a[i],loud(q[k]));for(let j=i+1;j<n&&j<i+lenOf(q[k])/gridDiv()-.01;j++)tail[j]=1}R.list.forEach((c,i)=>mark(c,a[i],tail[i]))});
 drawLane?.();markPicked()}
function stepRow(t,row){const box=el('div',{cls:'steps'}),list=[],n=cols(),d=gridDiv();
 for(let i=0;i<n;i++){const s=i*d,c=el('i');if(Math.floor(s/4+.01)%2===0)c.classList.add('b');if(i&&Math.abs(s%16)<.01)c.classList.add('bar');c.dataset.s=i;list.push(c);box.append(c)}
 const toks=row?row.toks:null;box._keys=i=>within(t.id,i,toks).map(k=>t.id+'|'+k);const put=()=>row?row.put:t.rows?(lastRow[t.id]??0):0;
 const set=i=>{const q=notes(t.id);if(drag.stretch){const s=cut(drag.stretch)[0];q[drag.stretch]=pack(loud(q[drag.stretch]),Math.max(d,colStep(i)+d-s))}else{const old=within(t.id,i,toks);if(drag.v){if(old.length)old.forEach(k=>q[k]=pack(drag.v,lenOf(q[k])));else q[stepKey(colStep(i),put())]=drag.v}else old.forEach(k=>delete q[k])}if(drag.v||drag.stretch){drag.made.push(...box._keys(i));picked={kind:'notes',keys:new Set(drag.made)}}else picked=null;refreshCells();keep()};
 box.onpointerdown=ev=>{const c=ev.target.closest('i');if(!c)return;ev.preventDefault();const i=+c.dataset.s,old=within(t.id,i,toks),q=notes(t.id),now=old.length?Math.max(...old.map(k=>loud(q[k]))):0,want=ev.button===2||ev.ctrlKey?.5:1;snap();
  drag={v:now===want||now&&want===1?0:want,set,box,last:i,made:[]};if(row)lastRow[t.id]=row.put;if(cur!==t.id)select(t.id);
  if(ev.shiftKey&&row){const k=old[0]||stepKey(colStep(i),put());if(!old.length)q[k]=1;drag.stretch=k}
  set(i);if((drag.v||drag.stretch)&&!playing)jam(t,put(),drag.v||1)};
 box.oncontextmenu=ev=>ev.preventDefault();return{box,list,row}}
addEventListener('pointermove',ev=>{if(!drag)return;const c=document.elementFromPoint(ev.clientX,ev.clientY)?.closest?.('.steps i');if(c&&c.parentNode===drag.box&&+c.dataset.s!==drag.last){const to=+c.dataset.s;if(drag.stretch){drag.last=to;return drag.set(to)}const d=Math.sign(to-drag.last);while(drag.last!==to){drag.last+=d;drag.set(drag.last)}}});
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
// ---------- selecting and deleting ----------
// picked is the last thing clicked: a sound, section, clip, movement point or a set of notes ("sound|step:row").
let picked=null;
const pick=p=>{picked=p;markPicked()};
function markPicked(){
 document.querySelectorAll('.picked').forEach(e=>e.classList.remove('picked'));const p=picked;if(!p)return;const on=e=>e?.classList.add('picked'),row=id=>$('grid').querySelector(`.row[data-id="${id}"]`);
 if(p.kind==='sound')on(row(p.id)?.querySelector('.name'));else if(p.kind==='section')on($('cards')?.children[p.i]);else if(p.kind==='clip')on(row(p.id)?.querySelector('.clips')?.children[p.i]);
 else if(p.kind==='notes')document.querySelectorAll('.steps i.on').forEach(c=>{if(c.parentNode._keys?.(+c.dataset.s).some(k=>p.keys.has(k)))on(c)})}
// Cmd-drag or Option-drag over the squares selects the beats inside the box.
function boxSelect(ev){const x=ev.clientX,y=ev.clientY,b=el('div',{cls:'lasso'}),area=ev.target.closest('.rollbox')||$('grid');document.body.append(b);
 const move=e=>{const l=Math.min(x,e.clientX),r=Math.max(x,e.clientX),t=Math.min(y,e.clientY),m=Math.max(y,e.clientY),keys=new Set();b.style.cssText=`left:${l}px;top:${t}px;width:${r-l}px;height:${m-t}px`;
  area.querySelectorAll('.steps i.on').forEach(c=>{const q=c.getBoundingClientRect();if(q.right>=l&&q.left<=r&&q.bottom>=t&&q.top<=m)c.parentNode._keys?.(+c.dataset.s).forEach(k=>keys.add(k))});pick(keys.size?{kind:'notes',keys}:null)};
 const up=()=>{b.remove();removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);move(ev)}
addEventListener('pointerdown',e=>{if(!(e.metaKey||e.altKey)||e.button||!e.target.closest?.('.track,.roll')||e.target.closest('.side,button'))return;e.preventDefault();e.stopPropagation();boxSelect(e)},true);
const askDelete=text=>ask(text+' You can undo this.','Delete',true);
async function removeSound(id){const t=trackOf(id);if(!t)return;if(TR.length<2)return toast('A board needs at least one sound');
 if(!await askDelete(`Delete "${t.name}" and all its beats from this board?`))return;
 snap();if(t.custom){attic[id]=custom.find(c=>c.id===id);custom=custom.filter(c=>c.id!==id);customChanged=true;delete CLIP[id]}else if(t.lib)st.added=st.added.filter(s=>s.id!==id);else if(t.kind==='synth')st.synths=st.synths.filter(s=>s.id!==id);else st.gone=[...(st.gone||[]),id];
 st.pats.forEach(p=>delete p.n[id]);st.song.forEach(s=>{for(const k in s.auto||{})if(k.startsWith(id+'.'))delete s.auto[k];if(s.off){s.off=s.off.filter(x=>x!==id);if(!s.off.length)delete s.off}});delete st.mix[id];
 const i=TR.indexOf(t);cur=(TR[i+1]||TR[i-1]).id;picked=null;all()}
async function removeSection(i){const s=st.song[i];if(!s)return;if(st.song.length<2)return toast('A song needs at least one section');
 if(!await askDelete(`Delete the section "${st.pats[s.pat].name}"?`))return;snap();st.song.splice(i,1);if(st.sel>=i)st.sel=Math.max(0,st.sel-1);picked=null;all()}
async function clearNotes(id,i){const s=st.song[i],P=st.pats[s.pat],n=Object.keys(P.n[id]||{}).length,uses=st.song.filter(x=>x.pat===s.pat).length;if(!n)return toast('There are no beats here to delete');
 if(!await askDelete(`Delete all ${trackOf(id).name} beats in "${P.name}"?`+(uses>1?` This changes all ${uses} sections that use it.`:'')))return;snap();delete P.n[id];picked=null;all()}
async function deletePicked(){const p=picked;if(!p)return toast('Click what you want to delete first, then press Delete');
 if(p.kind==='sound')return removeSound(p.id);if(p.kind==='section')return removeSection(p.i);if(p.kind==='clip')return clearNotes(p.id,p.i);if(p.kind==='point')return p.remove();
 const P=pat(),list=[...p.keys].map(k=>{const i=k.indexOf('|');return[k.slice(0,i),k.slice(i+1)]}).filter(([id,k])=>P.n[id]?.[k]!=null);if(!list.length){picked=null;return toast('Click what you want to delete first, then press Delete')}
 if(!await askDelete(list.length>1?`Delete these ${list.length} beats?`:`Delete this ${trackOf(list[0][0]).name} beat?`))return;snap();for(const[id,k]of list)delete P.n[id][k];picked=null;refreshCells();keep()}
// ---------- drawing the main screen ----------
// Two looks share this code. Classic is the first version: fewer controls and four colors, one per family of sounds.
const classic=()=>document.body.classList.contains('classic');
const family=t=>t.lib?{'Drums':'drum','Percussion':'rare','Instruments':'note','Effects':'chord'}[inLib[t.lib].group]:t.kind==='chord'?'chord':t.kind==='hit'||t.kind==='slices'?(['kick','clap','hat','shaker'].includes(t.id)?'drum':'rare'):'note';
const tint=t=>classic()?`var(--${family(t)})`:t.col;
// A small value box: drag sideways to change, double-click to reset.
function numbox(label,min,max,step,v,reset,fmt,on){const o=el('output',{textContent:fmt(v)}),i=el('input',{type:'range',min,max,step,value:v,'aria-label':label,title:label}),fill=()=>{i.style.setProperty('--p',(i.value-min)/(max-min)*100+'%');o.textContent=fmt(+i.value)};i.oninput=()=>{fill();on(+i.value)};i.ondblclick=()=>{i.value=reset;i.oninput()};fill();return el('span',{cls:'nb'},i,o)}
const panText=v=>v?Math.round(Math.abs(v)*100)+(v<0?'L':'R'):'C';
const toggle=(t,k,l,d)=>el('button',{cls:'t '+k,textContent:l,title:d,'aria-label':d+' '+t.name,'aria-pressed':k==='mute'?!mixOf(t.id)[k]:mixOf(t.id)[k],onclick:()=>{const m=mixOf(t.id);m[k]=!m[k];mixed();syncMix(t.id)}});
const plainToggle=(t,k,l,d)=>{const b=toggle(t,k,l,d);b.setAttribute('aria-pressed',mixOf(t.id)[k]);return b};
// Volume, mute and the rest appear in both the track list and the mixer, so redraw the other one.
function syncMix(id){const r=$('grid').querySelector(`.row[data-id="${id}"] .ctl`),t=trackOf(id);if(r&&!r.matches(':active'))r.replaceWith(controls(t));if(tab==='mixer')drawMixer()}
function controls(t){const m=mixOf(t.id);if(classic())return el('div',{cls:'ctl'},plainToggle(t,'mute','M','Mute'),plainToggle(t,'solo','S','Solo'),el('input',{type:'range',min:0,max:120,value:m.vol,title:'Double-click to reset','aria-label':t.name+' volume',oninput:e=>{mixOf(t.id).vol=+e.target.value;mixed()},ondblclick:e=>{e.target.value=80;e.target.oninput(e)}}));
 return el('div',{cls:'ctl'},toggle(t,'mute',String(TR.indexOf(t)+1),'Turn on or off'),toggle(t,'solo','S','Solo'),
 numbox(t.name+' volume',0,120,1,m.vol,80,v=>v,v=>{mixOf(t.id).vol=v;mixed()}),numbox(t.name+' left or right',-1,1,.05,m.pan,t.pan,panText,v=>{mixOf(t.id).pan=v;mixed()}),el('i',{cls:'meter'}))}
function drawGrid(){
 cells={};page=clamp(page,0,pages()-1);document.body.style.setProperty('--n',cols());$('grid').className=view;
 const sections=el('div',{cls:'row cards'},el('div',{cls:'side'},'Song',info('cards')),el('div',{id:'cards'})),old=classic();
 $('songbar').replaceChildren(...(old?[el('div',{id:'cards'}),info('cards')]:[]));
 const head=old?el('div',{cls:'row head'},el('div',{cls:'side'},el('span',{},'Sound',info('sound')),el('span',{cls:'ms'},'M  S',info('msC')),el('span',{},'Volume',info('rowvolC'))),beatNumbers()):view==='beats'?el('div',{cls:'row head'},el('div',{cls:'side'},el('span',{},'Sound',info('sound')),el('span',{},'On  S',info('ms')),el('span',{},'Vol  Pan',info('rowvol'))),beatNumbers()):'';
 $('grid').replaceChildren(el('div',{cls:'top'},old?'':sections,head),...TR.map(t=>{
  const row=el('div',{cls:'row track',style:'--c:'+tint(t)});row.dataset.id=t.id;let body;
  if(view==='beats'){const r=stepRow(t);cells[t.id]=r.list;body=r.box}else body=el('div',{cls:'clips'});
  row.append(el('div',{cls:'side'},el('button',{cls:'name',textContent:t.name,title:'Play and select. Press Delete to remove',onclick:()=>{select(t.id);pick({kind:'sound',id:t.id});jam(t,lastRow[t.id]??0)}}),controls(t)),body);return row}),view==='song'?el('div',{id:'playhead'}):'');
 drawSong();markRows();refreshCells();drawGridbar()}
function beatNumbers(){const hs=el('div',{cls:'steps'}),d=gridDiv();for(let i=0;i<cols();i++){const s=colStep(i);hs.append(el('span',{cls:i&&Math.abs(s%16)<.01?'bar':'',textContent:Math.abs(s%4)<.01||Math.abs(s%4)>3.99?Math.round(s/4)+1:''}))}return hs}
function markRows(){const solo=TR.some(t=>mixOf(t.id).solo);for(const r of $('grid').querySelectorAll('.row[data-id]')){const m=mixOf(r.dataset.id);r.classList.toggle('sel',r.dataset.id===cur);r.classList.toggle('off',m.mute||solo&&!m.solo)}}
const mixed=()=>{if(eng)applyMix(eng);markRows();keep()};
function select(id){if(cur===id&&tab!=='mixer')return;cur=id;if(tab==='mixer')tab='notes';markRows();drawPanel()}
// Small picture of a pattern, drawn inside its clip.
function miniature(t,s){const P=st.pats[s.pat],q=P.n[t.id],keys=Object.keys(q),L=patLen(P)*16,rows=[...new Set(keys.map(k=>fixedNote(t,cut(k)[1])??+cut(k)[1]))].sort((a,b)=>b-a),H=14,reps=Math.max(1,Math.ceil(s.bars/patLen(P)));
 const one=keys.map(k=>{const[x,r]=cut(k),y=rows.length>1?rows.indexOf(fixedNote(t,r)??+r)/(rows.length-1)*(H-3)+1:H/2-1;return`M${x} ${y.toFixed(1)}h${Math.max(.8,Math.min(L-x,lenOf(q[k])||mixOf(t.id).len||1)-.2)}v2h-${Math.max(.8,Math.min(L-x,lenOf(q[k])||mixOf(t.id).len||1)-.2)}z`}).join('');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${s.bars*16} ${H}`);svg.setAttribute('preserveAspectRatio','none');
 for(let i=0;i<reps;i++){const p=document.createElementNS(ns,'path');p.setAttribute('d',one);p.setAttribute('transform',`translate(${i*L})`);svg.append(p)}return svg}
function drawSong(){const go=i=>{st.sel=i;if(playing&&st.mode==='song'){pos=0;for(let k=0;k<i;k++)pos+=st.song[k].bars*16}all()};let bar=1;
 $('cards')?.replaceChildren(...st.song.map((s,i)=>{const c=el('button',{cls:'card','aria-pressed':i===st.sel,style:`--b:${s.bars};--o:${s.bloom}%`,title:st.pats[s.pat].name+', '+s.bars+' bars. Press Delete to remove',onclick:()=>{go(i);pick({kind:'section',i})},ondblclick:()=>setView('beats')},...(classic()?[el('b',{textContent:st.pats[s.pat].name}),el('small',{textContent:s.bars+(s.bars===1?' bar':' bars')})]:[el('small',{textContent:bar}),el('b',{textContent:st.pats[s.pat].name})]));bar+=s.bars;return c}));
 if(view==='song')for(const r of $('grid').querySelectorAll('.row[data-id]')){const t=trackOf(r.dataset.id);r.querySelector('.clips').replaceChildren(...st.song.map((s,i)=>{
  const has=Object.keys(st.pats[s.pat].n[t.id]||{}).length>0,off=s.off?.includes(t.id),c=el('button',{cls:'clip'+(has?' has':'')+(off?' out':'')+(i===st.sel?' here':''),style:`--b:${s.bars}`,'aria-label':`${t.name} in ${st.pats[s.pat].name}${has?off?', turned off':'':', empty'}`,title:has?'Click to choose, double-click to edit, right-click to turn off in this section':'Double-click to add beats here',
   onclick:()=>{if(st.sel!==i)go(i);select(t.id);pick({kind:'clip',i,id:t.id})},ondblclick:()=>{select(t.id);setView('beats')},oncontextmenu:e=>{e.preventDefault();if(has)sectionOff(s,t.id)}});if(has)c.append(miniature(t,s));return c}))}
 if(playing)layout();markPicked()}
const sectionOff=(s,id)=>{snap();s.off=s.off?.includes(id)?s.off.filter(x=>x!==id):[...(s.off||[]),id];if(!s.off.length)delete s.off;drawSong();drawInspect();drawPanel();keep()};
function markCard(i){[...($('cards')?.children||[])].forEach((c,k)=>c.classList.toggle('playing',k===i))}
function setView(v){view=classic()?'beats':v;drawTop();drawGrid()}
function chordPicker(s,i,edit){const scale=st.scale||'minor',home=inKey(scale),c=s.ch[i],opt=k=>el('option',{value:k,textContent:chordName(k),selected:k===c});let found=home.includes(c);
 const sel=el('select',{'aria-label':'Chord for bar '+(i+1),onchange:e=>edit(()=>s.ch[i]=e.target.value)},el('optgroup',{label:'Fits the key'},...home.map(opt)));
 for(const q in QUAL){const g=el('optgroup',{label:{maj:'Major',m:'Minor',7:'Seventh',maj7:'Major seventh',m7:'Minor seventh',add9:'Added ninth',m9:'Minor ninth',sus2:'Open (sus2)',sus4:'Open (sus4)',dim:'Tense (dim)',aug:'Tense (aug)'}[q]});for(let p=0;p<12;p++){const pc=(p-st.key+120)%12,k=pc+':'+q;g.append(opt(k));found=found||k===c}sel.append(g)}
 if(!found)sel.prepend(opt(c));return sel}
function drawInspect(){const s=sec(),I=$('inspect'),edit=f=>{snap();f();all()};
 const ps=el('select',{onchange:e=>edit(()=>s.pat=+e.target.value)},...st.pats.map((p,i)=>el('option',{value:i,textContent:p.name,selected:i===s.pat})));
 const ch=el('div',{cls:'chords'},el('span',{},'Chords',info('chords')),...s.ch.map((c,i)=>chordPicker(s,i,edit)),
  classic()?'':el('button',{textContent:s.ch.length>4?'4 chords':'8 chords',title:'How many bars before the chords repeat',onclick:()=>edit(()=>s.ch=s.ch.length>4?s.ch.slice(0,4):[...s.ch,...s.ch].slice(0,8))}));
 const nums=[1,2,4,8,12,16,24,32];if(!nums.includes(s.bars))nums.push(s.bars);
 const barSel=el('select',{onchange:e=>edit(()=>s.bars=+e.target.value)},...nums.map(b=>el('option',{value:b,textContent:b,selected:b===s.bars})));
 const move=d=>edit(()=>{const j=st.sel+d;[st.song[st.sel],st.song[j]]=[st.song[j],st.song[st.sel]];st.sel=j});
 const B=(t,f,d,l)=>el('button',{textContent:t,title:l||t,'aria-label':l||t,onclick:f,disabled:!!d});
 I.replaceChildren(el('label',{},el('span',{},'Pattern',info('pattern')),ps),el('label',{},'Name',el('input',{type:'text',maxLength:24,value:pat().name,onchange:e=>edit(()=>pat().name=e.target.value.trim()||'Untitled')})),el('label',{},el('span',{},'Bars',info('bars')),barSel),ch,
  B('Add section',()=>edit(()=>{st.pats.push({name:'New '+(st.pats.length+1),n:{}});st.song.splice(st.sel+1,0,{pat:st.pats.length-1,bars:4,ch:s.ch.slice(),bloom:s.bloom});st.sel++})),
  B('Duplicate',()=>edit(()=>{st.pats.push({...clone(pat()),name:(pat().name+' 2').slice(0,24)});st.song.splice(st.sel+1,0,{...clone(s),pat:st.pats.length-1});st.sel++})),
  B(classic()?'Move left':'←',()=>move(-1),st.sel===0,'Move section left'),B(classic()?'Move right':'→',()=>move(1),st.sel===st.song.length-1,'Move section right'),B('Delete',()=>removeSection(st.sel),st.song.length<2),info('sections'),classic()?sharedNote():'');
}
const sharedNote=()=>{const n=st.song.filter(x=>x.pat===sec().pat).length;return n>1?el('span',{cls:'hint',textContent:`"${pat().name}" is used in ${n} sections. Edits change all of them.`}):''};
function drawGridbar(){const P=pat(),L=patLen(P),pb=pageBars(),seg=(...b)=>el('div',{cls:'seg'},...b);
 const setLen=async n=>{if(n<L&&Object.values(P.n).some(q=>Object.keys(q).some(k=>cut(k)[0]>=n*16))&&!await askDelete(`Make this pattern shorter? Beats after bar ${n} will be deleted.`))return drawGridbar();snap();for(const id in P.n){const q=P.n[id];if(n>L)for(const k of Object.keys(q)){const[s,r]=cut(k);for(let x=s+L*16;x<n*16;x+=L*16)q[stepKey(x,r)]=clone(q[k])}else for(const k of Object.keys(q))if(cut(k)[0]>=n*16)delete q[k]}P.len=n;page=0;drawGrid();drawPanel();keep()};
 // Classic only needs this bar for patterns too long to fit, made in the Studio look.
 const turn=pages()>1?[seg(...Array.from({length:pages()},(_,i)=>el('button',{textContent:pb>1?`Bars ${i*pb+1}–${Math.min(L,i*pb+pb)}`:'Bar '+(i+1),'aria-pressed':i===page,onclick:()=>{follow=false;turnPage(i);drawGridbar()}}))),
  el('button',{textContent:'Follow','aria-pressed':follow,cls:'tog',title:'Turn the page while the music plays',onclick:()=>{follow=!follow;drawGridbar()}})]:[];
 if(classic())return $('gridbar').replaceChildren(...turn);
 $('gridbar').replaceChildren(seg(...[['beats','Beats'],['song','Song']].map(([v,l])=>el('button',{textContent:l,'aria-pressed':view===v,onclick:()=>setView(v)}))),info('view'),
 ...(view==='song'?[el('span',{cls:'hint',textContent:'Double-click a clip to edit its beats. Right-click to turn that sound off in one section.'})]:[
  el('label',{},el('span',{},'Pattern length',info('patlen')),el('select',{onchange:e=>setLen(+e.target.value)},...[1,2,4,8].map(n=>el('option',{value:n,textContent:n===1?'1 bar':n+' bars',selected:n===L})))),
  el('label',{},el('span',{},'Square size',info('gridsize')),el('select',{onchange:e=>{st.grid=e.target.value;page=0;drawGrid();drawPanel();keep()}},...Object.keys(GRIDS).map(g=>el('option',{value:g,textContent:g,selected:GRIDS[g]===gridDiv()})))),
  ...turn,sharedNote()]))}
let follow=true;
function turnPage(i){if(i===page)return;page=i;$('grid').querySelector('.head .steps')?.replaceWith(beatNumbers());refreshCells();shown=-1}
function drawTop(){for(const k of['bpm','swing','vol'])$(k).value=st[k];$('bpmO').textContent=st.bpm;$('swingO').textContent=st.swing+'%';$('volO').textContent=st.vol;$('bloom').value=sec().bloom;$('bloomO').textContent=sec().auto?.bloom?'moving':sec().bloom+'%';
 $('key').replaceChildren(...[-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map(k=>el('option',{value:k,textContent:NOTE[(2+k+12)%12]+(classic()?' '+SCALES[st.scale||'minor'].name.toLowerCase():''),selected:k===st.key})));$('scale').replaceChildren(...Object.entries(SCALES).map(([k,s])=>el('option',{value:k,textContent:s.name,selected:k===(st.scale||'minor')})));
 $('mLoop').setAttribute('aria-pressed',st.mode==='loop');$('mSong').setAttribute('aria-pressed',st.mode==='song')}
const COL=['#ffd08a','#ffb3a1','#b8f0a0','#a1e8ff','#e0b3ff'];
function all(){
 TR=[...BASE.filter(t=>!st.gone?.includes(t.id)),...(st.synths||[]).map((s,i)=>({id:s.id,name:s.name,col:COL[(i+2)%5],kind:'synth',g:.2,pan:0,rev:.25,dly:.15,len:2,rows:HAND,syn:s})),...(st.added||[]).map(libTrack),
  ...custom.map((c,i)=>{const n=st.mix[c.id]?.clip?.cuts?.length||0;return{id:c.id,name:c.name,col:COL[i%5],kind:n?'slices':'hit',g:.6,pan:0,rev:.15,dly:0,custom:1,...(n?{rows:Array.from({length:n+1},(_,i)=>'Slice '+(i+1))}:{})}})];
 st.sel=clamp(st.sel,0,st.song.length-1);if(!trackOf(cur))cur=TR[0].id;if(ac)custom.forEach(c=>prepClip(c.id));if(eng)applyMix(eng);drawTop();drawInspect();drawGrid();drawPanel();keep()}
// ---------- playhead, meters and flower ----------
let shown=-1;function paint(s){const i=s<0?-1:colOf(s);if(i===shown)return;for(const L of[...Object.values(cells),...rolls.map(r=>r.list)]){L[shown]?.classList.remove('now');L[i]?.classList.add('now')}shown=i}
const fx=$('flower').getContext('2d'),wave=new Float32Array(1024),small=new Float32Array(512);let lev=0,opn=.5;
function flower(){let pk=0;if(eng){eng.an.getFloatTimeDomainData(wave);for(const x of wave)pk=Math.max(pk,Math.abs(x))}lev+=(pk-lev)*(pk>lev?.5:.12);opn+=(sec().bloom/100-opn)*.1;
 fx.clearRect(0,0,176,176);fx.save();fx.translate(88,88);for(const[n,R,c,o]of(classic()?[[9,80,'#ef7d5f',0],[7,60,'#edb64f',.35],[5,38,'#edf3ea',.7]]:[[9,80,'#ff8a65',0],[7,60,'#f7d154',.35],[5,38,'#f4f4f2',.7]])){const len=R*(.5+.4*opn+.1*lev),w=len*(.1+.22*opn);fx.fillStyle=c;fx.globalAlpha=.82;for(let k=0;k<n;k++){fx.save();fx.rotate(k/n*6.2832+o);fx.beginPath();fx.moveTo(0,0);fx.bezierCurveTo(w,-len*.35,w,-len*.8,0,-len);fx.bezierCurveTo(-w,-len*.8,-w,-len*.35,0,0);fx.fill();fx.restore()}}
 fx.globalAlpha=1;fx.fillStyle=classic()?'#12211f':'#2b2b2c';fx.beginPath();fx.arc(0,0,8+lev*5,0,7);fx.fill();fx.restore()}
const levels={};
function meters(){if(!eng)return;for(const t of TR){const ch=eng.T[t.id];if(!ch?.an)continue;ch.an.getFloatTimeDomainData(small);let p=0;for(const x of small)p=Math.max(p,Math.abs(x));const db=p>.0001?clamp(1+20*Math.log10(p)/48,0,1):0,l=levels[t.id]||0;levels[t.id]=db>l?db:Math.max(0,l-.02)}
 levels.main=lev>.001?clamp(1+20*Math.log10(lev)/48,0,1):0;document.querySelectorAll('.meter').forEach(m=>{const id=m.dataset.id||m.closest('[data-id]')?.dataset.id;m.style.setProperty('--l',(levels[id]||0).toFixed(3))})}
function frame(){if(!document.body.classList.contains('athome')){if(playing){let q=null;while(queue.length&&queue[0].t<=ac.currentTime){q=queue[0];if(queue[1]&&queue[1].t<=ac.currentTime)queue.shift();else break}
  if(q){nowChord=q.ch;if(st.mode==='song'&&q.i!==st.sel&&!drag&&!busyEditing()){st.sel=q.i;page=0;drawTop();drawInspect();drawGrid();drawPanel();shown=-1}markCard(q.i);
   if(q.i===st.sel){const pg=Math.floor(q.step/16/pageBars());if(follow&&pg!==page&&!drag&&view==='beats'){turnPage(pg);drawGridbar()}paint(q.step)}
   $('where').textContent=`${q.bar+1}. ${Math.floor(q.step%16/4)+1}. ${q.step%4+1}`;
   const h=$('playhead'),c=h&&$('cards').children[q.i];if(c){const b=st.mode==='song'?q.bar-st.song.slice(0,q.i).reduce((a,s)=>a+s.bars,0):q.bar;h.style.display='block';h.style.left=c.offsetLeft+c.offsetWidth*(b+(q.step%16)/16)/st.song[q.i].bars+'px'}}}else if($('playhead'))$('playhead').style.display='none';
  flower();meters()}requestAnimationFrame(frame)}
const busyEditing=()=>!!document.querySelector('dialog')||document.activeElement?.matches('input[type=text]');
// ---------- controls ----------
$('play').onclick=()=>playing?stop():play();
const mode=m=>{const was=playing;stop();st.mode=m;drawTop();keep();if(was)setTimeout(play,180)};$('mLoop').onclick=()=>mode('loop');$('mSong').onclick=()=>mode('song');
$('rec').onclick=()=>{recording=!recording;$('rec').setAttribute('aria-pressed',recording);if(recording&&!playing)play(metro)};
$('metro').onclick=()=>{metro=!metro;$('metro').setAttribute('aria-pressed',metro)};
const setBloom=v=>{if(sec().auto?.bloom)return toast('Bloom is moving in this section. Change it under Over time'+(classic()?' in the Studio look.':'.'));sec().bloom=Math.round(clamp(v,0,100));$('bloom').value=sec().bloom;$('bloomO').textContent=sec().bloom+'%';$('cards').children[st.sel]?.style.setProperty('--o',sec().bloom+'%');if(eng)eng.flt.frequency.setTargetAtTime(bloomHz(sec().bloom),ac.currentTime,.05);keep()};
$('bloom').oninput=e=>{setBloom(+e.target.value);e.target.value=sec().bloom};let fd=null;$('flower').onpointerdown=e=>{fd=[e.clientY,sec().bloom];$('flower').setPointerCapture(e.pointerId)};$('flower').onpointermove=e=>fd&&setBloom(fd[1]+(fd[0]-e.clientY)*.7);$('flower').onpointerup=$('flower').onpointercancel=()=>fd=null;
let refit;for(const k of['bpm','swing','vol']){$(k).onpointerdown=snap;$(k).oninput=e=>{st[k]=+e.target.value;drawTop();if(eng)applyMix(eng);if(k==='bpm'){clearTimeout(refit);refit=setTimeout(()=>custom.forEach(c=>prepClip(c.id)),200)}keep()}}
$('key').onchange=e=>{snap();st.key=+e.target.value;all()};
$('scale').onchange=e=>{snap();const a=inKey(st.scale||'minor'),b=inKey(e.target.value);for(const s of st.song)s.ch=s.ch.map(c=>a.includes(c)?b[a.indexOf(c)]:c);st.scale=e.target.value;all()};
$('undo').onclick=()=>travel(undo,redo);$('redo').onclick=()=>travel(redo,undo);
addEventListener('keydown',e=>{if(document.body.classList.contains('athome')||e.target.matches('input[type=text]')||document.querySelector('dialog'))return;const k=e.key.toLowerCase();if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select'))return;
 if(k===' '){e.preventDefault();if(!e.repeat)$('play').click();return}if(e.repeat)return;if(k==='backspace'||k==='delete'){e.preventDefault();return deletePicked()}if(k==='escape'){picked=null;return markPicked()}if(k==='r')return $('rec').click();if(k==='c'&&!classic())return $('metro').click();
 const d='1234567890'.indexOf(k);if(d>=0)return TR[d]&&jam(TR[d]);const a='asdfghjkl;'.indexOf(k);if(a>=0){let t=trackOf(cur);if(!t.rows)t=trackOf('handpan')||TR.find(x=>x.rows);if(t&&a<t.rows.length){lastRow[t.id]=a;jam(t,a,1,true).then(f=>held[k]?.up?f?.():held[k]={f});held[k]={}}}});
const held={};addEventListener('keyup',e=>{const k=e.key.toLowerCase(),h=held[k];if(h){if(h.f){h.f();delete held[k]}else h.up=true}if(e.key===' '&&e.target.matches('button'))e.preventDefault()});
// Small question boxes. ask → true or false, askName → text or null.
const ask=(text,yes,ready)=>new Promise(r=>{const d=el('dialog',{},el('p',{textContent:text}),el('div',{},el('button',{textContent:'Cancel',onclick:()=>d.close()}),el('button',{cls:'solid',textContent:yes,onclick:()=>d.close('yes')})));d.onclose=()=>{r(d.returnValue==='yes');d.remove()};document.body.append(d);d.showModal();if(ready)d.querySelector('.solid').focus()});
const askName=(text,value,yes)=>new Promise(r=>{const i=el('input',{type:'text',maxLength:40,value,'aria-label':text}),d=el('dialog',{},el('p',{textContent:text}),i,el('div',{},el('button',{textContent:'Cancel',onclick:()=>d.close()}),el('button',{cls:'solid',textContent:yes,onclick:()=>d.close('yes')})));i.onkeydown=e=>{if(e.key==='Enter')d.close('yes')};d.onclose=()=>{r(d.returnValue==='yes'&&i.value.trim()?i.value.trim():null);d.remove()};document.body.append(d);d.showModal();i.select()});
