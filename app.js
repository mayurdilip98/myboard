'use strict';
// When running as the Mac app, files and autosave go through the app instead of the browser.
const native=window.webkit?.messageHandlers?.native;
const $=id=>document.getElementById(id),STEPS=32,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props)k==='cls'?e.className=props[k]:k.startsWith('aria')||k==='style'?e.setAttribute(k,props[k]):e[k]=props[k];e.append(...kids);return e};
const NOTE=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
// chord = bass root, voicing, pluck notes. All inside D minor, so nothing clashes.
const CH={Dm:[26,[57,60,64,65],[62,65,69,72,76],2,'m'],Bb:[34,[57,60,62,65],[58,65,69,72,74],10,''],Gm:[31,[58,62,65,69],[62,65,67,70,74],7,'m'],Am:[33,[55,60,64,67],[60,64,67,69,76],9,'m'],C:[36,[55,60,62,64],[60,64,67,74,76],0,''],F:[29,[57,60,64,67],[60,65,69,72,76],5,'']};
// kind: hit | tone (chord notes) | scale (fixed notes) | chord. g = level in the original mix
const HAND=[62,65,67,69,72,74,77,79,81,84];
const BASE=[
 {id:'kick',name:'Kick',fam:'drum',kind:'hit',g:.62,pan:0,rev:0,dly:0},
 {id:'clap',name:'Clap',fam:'drum',kind:'hit',g:.32,pan:.05,rev:.4,dly:0},
 {id:'hat',name:'Hat',fam:'drum',kind:'hit',g:.2,pan:-.2,rev:.08,dly:0},
 {id:'shaker',name:'Shaker',fam:'drum',kind:'hit',g:.32,pan:.3,rev:.1,dly:0},
 {id:'bone',name:'Bone click',fam:'rare',kind:'hit',g:.46,pan:.6,rev:.3,dly:0},
 {id:'claypot',name:'Clay pot',fam:'rare',kind:'hit',g:.95,pan:-.35,rev:.15,dly:0},
 {id:'water',name:'Water drop',fam:'rare',kind:'hit',g:.75,pan:.75,rev:.4,dly:.1},
 {id:'slap',name:'Hand slap',fam:'rare',kind:'hit',g:.7,pan:-.6,rev:.2,dly:0},
 {id:'lowdrum',name:'Low drum',fam:'rare',kind:'hit',g:.75,pan:.35,rev:.18,dly:0},
 {id:'gong',name:'Gong',fam:'rare',kind:'hit',g:.18,pan:.2,rev:.5,dly:0,tonal:1},
 {id:'bass',name:'Bass',fam:'note',kind:'tone',g:.4,pan:0,rev:0,dly:0,len:2,rows:['Root','Fifth','Octave']},
 {id:'harp',name:'Plucks',fam:'note',kind:'tone',g:.3,pan:-.15,rev:.3,dly:.2,rows:['Chord 1','Chord 2','Chord 3','Chord 4','Chord 5','High 1','High 2','High 3']},
 {id:'handpan',name:'Handpan',fam:'note',kind:'scale',g:.4,pan:.1,rev:.4,dly:.32,rows:HAND},
 {id:'kalimba',name:'Kalimba',fam:'note',kind:'scale',g:.34,pan:-.1,rev:.4,dly:.35,rows:HAND},
 {id:'bowl',name:'Singing bowl',fam:'note',kind:'scale',g:.18,pan:.45,rev:.7,dly:.1,rows:[57,62,65,69,74,77]},
 {id:'roll',name:'Ringing chord',fam:'chord',kind:'chord',g:.4,pan:0,rev:.5,dly:.15,smp:'harp'},
 {id:'keys',name:'Soft keys',fam:'chord',kind:'chord',g:.09,pan:0,rev:.3,dly:.1,len:4},
 {id:'pad',name:'Warm pad',fam:'chord',kind:'chord',g:.1,pan:0,rev:.45,dly:0,len:16},
 {id:'swell',name:'Bloom swell',fam:'chord',kind:'chord',g:.28,pan:0,rev:.5,dly:0}];
let TR=BASE.slice();
// ---------- starting song: the "bloom" track, rebuilt as patterns ----------
function starter(){
 const h=(...s)=>Object.fromEntries(s.map(x=>[x+':0',1])),n=(...a)=>Object.fromEntries(a.map(([s,r])=>[s+':'+r,1]));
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
let st=starter(),custom=[],cur='handpan',lastRow={},undo=[];
const mixOf=id=>{const t=TR.find(x=>x.id===id);return st.mix[id]=Object.assign({vol:80,mute:false,solo:false,pan:t.pan,rev:t.rev,dly:t.dly,len:t.len||0,pitch:0},st.mix[id])};
const sec=()=>st.song[st.sel],pat=()=>st.pats[sec().pat],notes=id=>pat().n[id]||(pat().n[id]={});
const snap=()=>{undo.push(JSON.stringify(st));if(undo.length>80)undo.shift();$('undo').disabled=false};
let saveT;const keep=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{if(native)return native.postMessage({type:'keep',text:JSON.stringify({st,custom})});try{localStorage.setItem('musicboard',JSON.stringify({st,custom}))}catch(e){toast('Too big to remember automatically. Press Save to keep it.')}},300)};
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('show'),3200)};
// ---------- audio ----------
const BUF={};let ac=null,eng=null;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
async function loadAudio(){
 if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
 await Promise.all(Object.entries(SAMPLES).flatMap(([id,z])=>{BUF[id]={};return Object.entries(z).map(async([m,s])=>{BUF[id][m]={b:await ac.decodeAudioData(b64(s.wav)),pk:s.peak/.95}})}));
 for(const c of custom)await decodeCustom(c);
 eng=makeEngine(ac);applyMix(eng);
}
let booting;const boot=()=>(booting=booting||loadAudio()).then(()=>ac.resume());
const decodeCustom=async c=>{BUF[c.id]={0:{b:await ac.decodeAudioData(b64(c.data.split(',')[1])),pk:1}}};
function impulse(c){const n=Math.round(2.6*c.sampleRate),b=c.createBuffer(2,n,c.sampleRate);let seed=11;const r=()=>(seed=(seed*16807)%2147483647)/1073741823.5-1;for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0,lo=0,e=0;for(let i=0;i<n;i++){const t=i/c.sampleRate;l+=(.55-.17*t)*(r()-l);lo+=.03*(l-lo);d[i]=(l-lo)*Math.exp(-t*2.7)*Math.min(1,t*60);e+=d[i]**2}const g=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=g}return b}
function makeEngine(c){
 const G=(v,...to)=>{const g=c.createGain();g.gain.value=v;to.forEach(t=>g.connect(t));return g};
 const vol=G(.8,c.destination),lim=c.createDynamicsCompressor();lim.threshold.value=-7;lim.ratio.value=12;lim.knee.value=6;lim.attack.value=.002;lim.release.value=.12;lim.connect(vol);
 const an=c.createAnalyser();an.fftSize=1024;vol.connect(an);
 const gate=G(1,lim),duck=G(1,gate),flt=c.createBiquadFilter();flt.type='lowpass';flt.Q.value=.6;flt.connect(duck);
 const conv=c.createConvolver();conv.normalize=false;conv.buffer=impulse(c);conv.connect(G(.5,duck));const rev=G(1,conv);
 const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=260;hp.connect(conv);rev.disconnect();rev.connect(hp);
 const dly=G(1),d1=c.createDelay(2),d2=c.createDelay(2),dl=c.createBiquadFilter();dl.type='lowpass';dl.frequency.value=3000;dly.connect(dl);dl.connect(d1);const fb=G(.36,dl);d1.connect(d2);d2.connect(fb);
 const p1=c.createStereoPanner(),p2=c.createStereoPanner();p1.pan.value=-.75;p2.pan.value=.75;d1.connect(p1);d2.connect(p2);p1.connect(G(.8,duck));p2.connect(G(.6,duck));
 const T={};const e={c,vol,an,gate,duck,flt,rev,dly,d1,d2,T,G,live:new Set()};return e;
}
function channel(e,t){if(e.T[t.id])return e.T[t.id];const c=e.c,pan=c.createStereoPanner(),vol=e.G(1,pan),tonal=t.kind!=='hit'||t.tonal;
 pan.connect(tonal&&t.id!=='bass'?e.flt:t.id==='bass'?e.duck:e.gate);const rev=e.G(0,e.rev),dly=e.G(0,e.dly);pan.connect(rev);pan.connect(dly);return e.T[t.id]={vol,pan,rev,dly}}
function applyMix(e,glide=.02){const solo=TR.some(t=>mixOf(t.id).solo),n=e.c.currentTime,set=(p,v)=>glide?p.setTargetAtTime(v,n,glide):p.value=v;
 for(const t of TR){const m=mixOf(t.id),ch=channel(e,t);set(ch.vol.gain,m.mute||solo&&!m.solo?0:(m.vol/80)**2);set(ch.pan.pan,m.pan);set(ch.rev.gain,m.rev);set(ch.dly.gain,m.dly)}
 set(e.vol.gain,(st.vol/80)**2*.8);const d=Math.min(1.9,3*15/st.bpm);set(e.d1.delayTime,d);set(e.d2.delayTime,d)}
const bloomHz=v=>420*(38**(v/100));
function voice(e,t,note,at,g,pan=0,hold=0,det=0){
 const set=BUF[t.smp||t.id];if(!set)return;let key=0,rate=1;const m=mixOf(t.id);
 if(note!=null){const want=note+st.key;key=Object.keys(set).reduce((a,b)=>Math.abs(b-want)<Math.abs(a-want)?b:a);rate=2**((want-key+m.pitch+det)/12)}else rate=2**((m.pitch+(t.tonal?st.key:0))/12);
 const z=set[key];if(!z)return;const s=e.c.createBufferSource();s.buffer=z.b;s.playbackRate.value=rate;const a=e.c.createGain(),v=g*t.g*z.pk;at=Math.max(at,e.c.currentTime);
 let out=a;if(pan){out=e.c.createStereoPanner();out.pan.value=pan;a.connect(out)}out.connect(channel(e,t).vol);s.connect(a);
 s.start(at);if(hold){const att=t.id==='pad'?.18:.004,rel=t.id==='pad'?.9:.07;a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+att);a.gain.setValueAtTime(v,at+Math.max(att,hold));a.gain.setTargetAtTime(0,at+Math.max(att,hold),rel/4);s.stop(at+Math.max(att,hold)+rel*1.6)}else a.gain.value=v;
 e.live.add(s);s.onended=()=>{e.live.delete(s);out.disconnect()}}
function trigger(e,t,row,v,at,chord){
 const C=CH[chord]||CH.Dm,m=mixOf(t.id),hold=m.len?m.len*15/st.bpm*.96:0;
 if(t.kind==='hit'){voice(e,t,null,at,v);if(t.id==='kick'&&!m.mute){const g=e.duck.gain;at=Math.max(at,e.c.currentTime);g.setTargetAtTime(.32,at,.005);g.setTargetAtTime(1,at+.045,.075)}}
 else if(t.id==='bass')voice(e,t,C[0]+[0,7,12][row],at,v,0,hold);
 else if(t.id==='harp')voice(e,t,row<5?C[2][row]:C[2][row-3]+12,at,v,row%2?.35:-.35);
 else if(t.kind==='scale')voice(e,t,t.rows[row],at,v);
 else if(t.id==='roll')[C[0]+12,...C[2]].forEach((n,i)=>voice(e,t,n,at+i*.03,v,(i-2.5)*.22));
 else if(t.id==='swell')C[2].slice(0,4).forEach((n,i)=>voice(e,t,n,at,v,(i-1.5)*.4));
 else if(t.id==='pad')C[1].forEach((n,i)=>{voice(e,t,n,at,v*.6,-.6,hold,-.05);voice(e,t,n,at,v*.6,.6,hold,.05)});
 else C[1].forEach((n,i)=>voice(e,t,n,at+i*.006,v,(i-1.5)*.3,hold))}
// ---------- timing ----------
const S16=()=>15/st.bpm;let playing=false,pos=0,nextT=0,timer=0,queue=[],bars=[];
const layout=()=>{bars=[];st.song.forEach((s,i)=>{for(let b=0;b<s.bars;b++)bars.push([i,b])})};
const barAt=n=>{if(st.mode==='song'){const[i,b]=bars[n%bars.length];return{i,b}}return{i:st.sel,b:n}};
function playStep(e,p,at){const{i,b}=barAt(Math.floor(p/16)),s=st.song[i],step=(b%2)*16+p%16,sw=p%2?st.swing/100*S16():0,ch=s.ch[b%4];
 if(p%16===0)e.flt.frequency.setTargetAtTime(bloomHz(s.bloom),at,.25);
 const N=st.pats[s.pat].n;for(const t of TR){const q=N[t.id];if(q)for(let r=0,R=t.rows?t.rows.length:1;r<R;r++){const v=q[step+':'+r];if(v)trigger(e,t,r,v,at+sw,ch)}}return{i,step,ch}}
function tick(){if(nextT<ac.currentTime-.3)nextT=ac.currentTime+.05;while(nextT<ac.currentTime+.14){const q=playStep(eng,pos,nextT);queue.push({...q,t:nextT});pos++;nextT+=S16()}}
async function play(){await boot();if(playing)return;layout();playing=true;pos=0;if(st.mode==='song'){for(let i=0;i<st.sel;i++)pos+=st.song[i].bars*16}
 queue=[];const n=ac.currentTime;eng.gate.gain.cancelScheduledValues(n);eng.gate.gain.setValueAtTime(1,n);eng.flt.frequency.setValueAtTime(bloomHz(sec().bloom),n);nextT=n+.08;tick();timer=setInterval(tick,25);$('play').textContent='Stop'}
function stop(){if(!playing)return;playing=false;clearInterval(timer);const n=ac.currentTime,g=eng.gate.gain;g.setTargetAtTime(0,n,.02);const L=[...eng.live];for(const s of L)try{s.stop(n+.12)}catch(e){}g.setValueAtTime(1,n+.16);eng.duck.gain.cancelScheduledValues(n);eng.duck.gain.setTargetAtTime(1,n,.02);queue=[];paint(-1);$('play').textContent='Play';markCard(-1)}
// ---------- keyboard playing and recording ----------
let recording=false,nowChord='Dm';
async function jam(t,row=0,v=1){await boot();if(!TR.some(x=>x.id===t.id))return;trigger(eng,t,row,v,ac.currentTime,playing?nowChord:sec().ch[0]);
 if(recording&&playing){const q=queue.reduce((a,b)=>!a||Math.abs(b.t-ac.currentTime)<Math.abs(a.t-ac.currentTime)?b:a,null);if(q){snap();const n=st.pats[st.song[q.i].pat].n;(n[t.id]=n[t.id]||{})[q.step+':'+row]=v;refreshCells();keep()}}}
// ---------- drawing ----------
const chordName=c=>NOTE[(CH[c][3]+st.key+120)%12]+CH[c][4],noteName=n=>NOTE[(n+st.key+120)%12]+(Math.floor((n+st.key)/12)-1);
let cells={},rolls=[];
const val=(id,s)=>{const q=pat().n[id];if(!q)return 0;const t=TR.find(x=>x.id===id);let v=0;for(let r=0;r<(t.rows?t.rows.length:1);r++)v=Math.max(v,q[s+':'+r]||0);return v};
const mark=(c,v)=>{c.classList.toggle('on',v>0);c.classList.toggle('soft',v>0&&v<1)};
function refreshCells(){for(const id in cells)cells[id].forEach((c,s)=>mark(c,val(id,s)));rolls.forEach((R,r)=>R&&R.forEach((c,s)=>mark(c,notes(cur)[s+':'+r]||0)))}
let drag=null;
function stepRow(t,row){const box=el('div',{cls:'steps'}),list=[];for(let s=0;s<STEPS;s++){const c=el('i',{title:`${t.name}, beat ${Math.floor(s/4)+1}.${s%4+1}`});if(Math.floor(s/4)%2===0)c.classList.add('b');c.dataset.s=s;list.push(c);box.append(c)}
 const set=(s)=>{const n=notes(t.id);if(row!=null||!t.rows){const k=s+':'+(row||0);drag.v?n[k]=drag.v:delete n[k]}else if(drag.v)n[s+':'+(lastRow[t.id]??0)]=drag.v;else for(let r=0;r<t.rows.length;r++)delete n[s+':'+r];refreshCells();keep()};
 box.onpointerdown=ev=>{const c=ev.target.closest('i');if(!c)return;ev.preventDefault();const s=+c.dataset.s,now=row!=null?(notes(t.id)[s+':'+row]||0):val(t.id,s),want=ev.button===2||ev.ctrlKey?.5:1;snap();drag={v:now===want||now&&want===1?0:want,set,box,last:s};if(row!=null)lastRow[t.id]=row;if(cur!==t.id)select(t.id);set(s);if(drag.v&&!playing)jam(t,row??lastRow[t.id]??0,drag.v)};
 box.oncontextmenu=ev=>ev.preventDefault();return{box,list}}
addEventListener('pointermove',ev=>{if(!drag)return;const c=document.elementFromPoint(ev.clientX,ev.clientY)?.closest?.('.steps i');if(c&&c.parentNode===drag.box&&+c.dataset.s!==drag.last){const to=+c.dataset.s,d=Math.sign(to-drag.last);while(drag.last!==to){drag.last+=d;drag.set(drag.last)}}});
addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
function drawGrid(){cells={};const hs=el('div',{cls:'steps'});for(let i=0;i<32;i++)hs.append(el('span',{textContent:i%4?'':i/4+1}));
 $('grid').replaceChildren(el('div',{cls:'row head'},el('span',{},'Sound',info('sound')),el('span',{cls:'ms'},'M  S',info('ms')),el('span',{},'Volume',info('rowvol')),hs,info('steps')),...TR.map(t=>{const m=mixOf(t.id),{box,list}=stepRow(t);cells[t.id]=list;
 const row=el('div',{cls:'row '+t.fam}),tog=(k,l,d)=>el('button',{cls:'t',textContent:l,title:d,'aria-label':d+' '+t.name,'aria-pressed':m[k],onclick:e=>{mixOf(t.id)[k]=!mixOf(t.id)[k];e.target.setAttribute('aria-pressed',mixOf(t.id)[k]);mixed()}});
 row.append(el('button',{cls:'name',textContent:t.name,title:'Play and select',onclick:()=>{select(t.id);jam(t,lastRow[t.id]??0)}}),tog('mute','M','Mute'),tog('solo','S','Solo'),el('input',{type:'range',min:0,max:120,value:m.vol,'aria-label':t.name+' volume',oninput:e=>{mixOf(t.id).vol=+e.target.value;mixed()}}),box);row.dataset.id=t.id;return row}));markRows();refreshCells()}
function markRows(){const solo=TR.some(t=>mixOf(t.id).solo);for(const r of $('grid').querySelectorAll('.row[data-id]')){const m=mixOf(r.dataset.id);r.classList.toggle('sel',r.dataset.id===cur);r.classList.toggle('off',m.mute||solo&&!m.solo)}}
const mixed=()=>{if(eng)applyMix(eng);markRows();keep()};
function slider(l,min,max,step,v,fmt,on,help){const o=el('output',{textContent:fmt(v)});return el('label',{},el('span',{},l,help?info(help):''),o,el('input',{type:'range',min,max,step,value:v,oninput:e=>{o.textContent=fmt(+e.target.value);on(+e.target.value)}}))}
function select(id){cur=id;markRows();drawPanel()}
function drawPanel(){const t=TR.find(x=>x.id===cur)||TR[0];cur=t.id;const m=mixOf(t.id),P=$('panel');P.className=t.fam;const pc=v=>Math.round(v*100)+'%';
 const head=el('div',{cls:'ph'},el('h2',{},t.name,Object.assign(info('about:'+t.id),{})),slider('Space',0,1,.01,m.rev,pc,v=>{m.rev=v;mixed()},'space'),slider('Echo',0,1,.01,m.dly,pc,v=>{m.dly=v;mixed()},'echo'),
  slider('Left / right',-1,1,.05,m.pan,v=>v?Math.round(Math.abs(v)*100)+(v<0?' L':' R'):'Center',v=>{m.pan=v;mixed()},'pan'),slider('Pitch',-12,12,1,m.pitch,v=>(v>0?'+':'')+v,v=>{m.pitch=v;keep()},'pitch'));
 if(t.len)head.append(slider('Length',1,t.id==='pad'?32:16,1,m.len,v=>v+' steps',v=>{m.len=v;keep()},'length'));
 head.append(el('button',{textContent:'Surprise me',onclick:()=>{surprise(t);refreshCells()}}),el('button',{textContent:'Clear',onclick:()=>{snap();pat().n[t.id]={};refreshCells();keep()}}));
 head.append(info('tools'));if(t.rows)head.append(el('span',{cls:'hint'},'Note rows',info('notes')));head.querySelector('h2 .i').dataset.name=t.name;
 if(t.custom)head.append(el('button',{textContent:'Remove sound',onclick:async()=>{if(!await ask('Remove "'+t.name+'" from this project?','Remove'))return;custom=custom.filter(c=>c.id!==t.id);st.pats.forEach(p=>delete p.n[t.id]);delete st.mix[t.id];cur='kick';all()}}));
 P.replaceChildren(head);rolls=[];if(t.rows){const R=el('div',{cls:'roll'});for(let r=t.rows.length-1;r>=0;r--){const{box,list}=stepRow(t,r);rolls[r]=list;R.append(el('div',{cls:'nr'},el('button',{textContent:typeof t.rows[r]==='number'?noteName(t.rows[r]):t.rows[r],onclick:()=>{lastRow[t.id]=r;jam(t,r)}}),box))}P.append(R)}refreshCells()}
function surprise(t){snap();const n=pat().n[t.id]={},R=Math.random;
 if(t.id==='kick'){for(let s=0;s<32;s+=4)n[s+':0']=1;if(R()<.5)n[[14,22,30][Math.floor(R()*3)]+':0']=.5}
 else if(t.kind==='hit'){const c=1+Math.floor(R()*4),off=[1,2,3,5,6,7,10,11,13,14,15,12];for(let i=0;i<c;i++){const s=off[Math.floor(R()*off.length)];n[s+':0']=R()<.3?.5:1;if(R()<.75)n[s+16+':0']=1}}
 else if(t.kind==='chord'){n['0:0']=1;n[[16,16,14,22][Math.floor(R()*4)]+':0']=1}
 else{let r=Math.floor(t.rows.length/2);for(let s=t.id==='bass'?2:0;s<32;s+=[2,3,3,4,5][Math.floor(R()*5)]){r=clamp(r+Math.floor(R()*5)-2,0,t.rows.length-1);n[s+':'+(t.id==='bass'&&R()<.7?0:r)]=R()<.25?.5:1}}keep()}
function drawSong(){$('cards').replaceChildren(...st.song.map((s,i)=>{const c=el('button',{cls:'card','aria-pressed':i===st.sel,style:`--b:${s.bars};--o:${s.bloom}%`,onclick:()=>{st.sel=i;if(playing&&st.mode==='song'){pos=0;for(let k=0;k<i;k++)pos+=st.song[k].bars*16}all()}},el('b',{textContent:st.pats[s.pat].name}),el('span',{textContent:s.bars+' bars'}));return c}));if(playing)layout()}
function markCard(i){[...$('cards').children].forEach((c,k)=>c.classList.toggle('playing',k===i))}
function drawInspect(){const s=sec(),I=$('inspect'),edit=f=>{snap();f();all()};
 const ps=el('select',{onchange:e=>edit(()=>s.pat=+e.target.value)},...st.pats.map((p,i)=>el('option',{value:i,textContent:p.name,selected:i===s.pat})));
 const ch=el('div',{cls:'chords'},el('span',{},'Chords',info('chords')),...s.ch.map((c,i)=>el('select',{'aria-label':'Chord for bar '+(i+1),onchange:e=>edit(()=>s.ch[i]=e.target.value)},...Object.keys(CH).map(k=>el('option',{value:k,textContent:chordName(k),selected:k===c})))));
 const bars=el('select',{onchange:e=>edit(()=>s.bars=+e.target.value)},...[2,4,8,12,16,32].map(b=>el('option',{value:b,textContent:b,selected:b===s.bars})));
 const move=d=>edit(()=>{const j=st.sel+d;[st.song[st.sel],st.song[j]]=[st.song[j],st.song[st.sel]];st.sel=j}),uses=st.song.filter(x=>x.pat===s.pat).length;
 const B=(t,f,d)=>el('button',{textContent:t,onclick:f,disabled:!!d});
 I.replaceChildren(el('label',{},el('span',{},'Pattern',info('pattern')),ps),el('label',{},'Name',el('input',{type:'text',maxLength:24,value:pat().name,onchange:e=>edit(()=>pat().name=e.target.value.trim()||'Untitled')})),el('label',{},el('span',{},'Bars',info('bars')),bars),ch,
  B('Add section',()=>edit(()=>{st.pats.push({name:'New '+(st.pats.length+1),n:{}});st.song.splice(st.sel+1,0,{pat:st.pats.length-1,bars:4,ch:s.ch.slice(),bloom:s.bloom});st.sel++})),
  B('Duplicate',()=>edit(()=>{st.pats.push({name:pat().name+' 2',n:JSON.parse(JSON.stringify(pat().n))});st.song.splice(st.sel+1,0,{...s,ch:s.ch.slice(),pat:st.pats.length-1});st.sel++})),
  B('Move left',()=>move(-1),st.sel===0),B('Move right',()=>move(1),st.sel===st.song.length-1),B('Delete',()=>edit(()=>{st.song.splice(st.sel,1);st.sel=Math.max(0,st.sel-1)}),st.song.length<2),info('sections'));
 if(uses>1)I.append(el('span',{textContent:`Used in ${uses} sections. Edits change all of them.`,style:'color:var(--dim)'}))}
function drawTop(){for(const k of['bpm','swing','vol'])$(k).value=st[k];$('bpmO').textContent=st.bpm;$('swingO').textContent=st.swing+'%';$('volO').textContent=st.vol;$('bloom').value=sec().bloom;$('bloomO').textContent=sec().bloom+'%';
 $('key').replaceChildren(...[-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map(k=>el('option',{value:k,textContent:NOTE[(2+k+12)%12]+' minor',selected:k===st.key})));$('mLoop').setAttribute('aria-pressed',st.mode==='loop');$('mSong').setAttribute('aria-pressed',st.mode==='song')}
function all(){TR=BASE.concat(custom.map(c=>({id:c.id,name:c.name,fam:'rare',kind:'hit',g:.6,pan:0,rev:.15,dly:0,custom:1})));st.sel=clamp(st.sel,0,st.song.length-1);if(eng)applyMix(eng);drawTop();drawSong();drawInspect();drawGrid();drawPanel();keep()}
// ---------- playhead and flower ----------
let shown=-1;function paint(s){if(s===shown)return;for(const L of[...Object.values(cells),...rolls.filter(Boolean)]){L[shown]?.classList.remove('now');L[s]?.classList.add('now')}shown=s}
const fx=$('flower').getContext('2d'),wave=new Float32Array(1024);let lev=0,opn=.5;
function flower(){let pk=0;if(eng){eng.an.getFloatTimeDomainData(wave);for(const x of wave)pk=Math.max(pk,Math.abs(x))}lev+=(pk-lev)*(pk>lev?.5:.12);opn+=(sec().bloom/100-opn)*.1;
 fx.clearRect(0,0,176,176);fx.save();fx.translate(88,88);for(const[n,R,c,o]of[[9,80,'#ef7d5f',0],[7,60,'#edb64f',.35],[5,38,'#edf3ea',.7]]){const len=R*(.5+.4*opn+.1*lev),w=len*(.1+.22*opn);fx.fillStyle=c;fx.globalAlpha=.82;for(let k=0;k<n;k++){fx.save();fx.rotate(k/n*6.2832+o);fx.beginPath();fx.moveTo(0,0);fx.bezierCurveTo(w,-len*.35,w,-len*.8,0,-len);fx.bezierCurveTo(-w,-len*.8,-w,-len*.35,0,0);fx.fill();fx.restore()}}
 fx.globalAlpha=1;fx.fillStyle='#12211f';fx.beginPath();fx.arc(0,0,8+lev*5,0,7);fx.fill();fx.restore()}
function frame(){if(playing){let q=null;while(queue.length&&queue[0].t<=ac.currentTime){q=queue[0];if(queue[1]&&queue[1].t<=ac.currentTime)queue.shift();else break}
  if(q){nowChord=q.ch;if(st.mode==='song'&&q.i!==st.sel&&!drag){st.sel=q.i;drawTop();drawSong();drawInspect();refreshCells();drawPanel();shown=-1}markCard(q.i);paint(q.step)}}flower();requestAnimationFrame(frame)}
// ---------- controls ----------
$('play').onclick=()=>playing?stop():play();
const mode=m=>{const was=playing;stop();st.mode=m;drawTop();keep();if(was)setTimeout(play,180)};$('mLoop').onclick=()=>mode('loop');$('mSong').onclick=()=>mode('song');
$('rec').onclick=()=>{recording=!recording;$('rec').setAttribute('aria-pressed',recording);if(recording&&!playing)play()};
const setBloom=v=>{sec().bloom=Math.round(clamp(v,0,100));$('bloom').value=sec().bloom;$('bloomO').textContent=sec().bloom+'%';$('cards').children[st.sel]?.style.setProperty('--o',sec().bloom+'%');if(eng)eng.flt.frequency.setTargetAtTime(bloomHz(sec().bloom),ac.currentTime,.05);keep()};
$('bloom').oninput=e=>setBloom(+e.target.value);let fd=null;$('flower').onpointerdown=e=>{fd=[e.clientY,sec().bloom];$('flower').setPointerCapture(e.pointerId)};$('flower').onpointermove=e=>fd&&setBloom(fd[1]+(fd[0]-e.clientY)*.7);$('flower').onpointerup=$('flower').onpointercancel=()=>fd=null;
for(const k of['bpm','swing','vol'])$(k).oninput=e=>{st[k]=+e.target.value;drawTop();if(eng)applyMix(eng);keep()};
$('key').onchange=e=>{snap();st.key=+e.target.value;all()};
$('undo').onclick=()=>{if(!undo.length)return;const m=st.mode;st=JSON.parse(undo.pop());st.mode=m;$('undo').disabled=!undo.length;all()};
$('reset').onclick=async()=>{if(await ask('Replace everything on the board with the original song? You can still undo this.','Start over')){snap();stop();st=starter();all()}};
addEventListener('keydown',e=>{if(e.target.matches('input[type=text]')||document.querySelector('dialog'))return;const k=e.key.toLowerCase();if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();$('undo').click();return}if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select'))return;
 if(k===' '){e.preventDefault();if(!e.repeat)$('play').click();return}if(e.repeat)return;if(k==='r')return $('rec').click();
 const d='1234567890'.indexOf(k);if(d>=0)return jam(TR[d]);const a='asdfghjkl;'.indexOf(k);if(a>=0){let t=TR.find(x=>x.id===cur);if(!t.rows)t=TR.find(x=>x.id==='handpan');if(a<t.rows.length){lastRow[t.id]=a;jam(t,a)}}});
addEventListener('keyup',e=>{if(e.key===' '&&e.target.matches('button'))e.preventDefault()});
const ask=(text,yes)=>new Promise(r=>{const d=el('dialog',{},el('p',{textContent:text}),el('div',{},el('button',{textContent:'Cancel',onclick:()=>d.close()}),el('button',{cls:'solid',textContent:yes,onclick:()=>d.close('yes')})));d.onclose=()=>{r(d.returnValue==='yes');d.remove()};document.body.append(d);d.showModal()});
const dataURL=b=>new Promise((r,j)=>{const q=new FileReader();q.onload=()=>r(q.result);q.onerror=j;q.readAsDataURL(b)});
const down=async(blob,name,msg)=>{if(native)return native.postMessage({type:'save',name,data:(await dataURL(blob)).split(',')[1]});toast(msg);const a=el('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
$('save').onclick=()=>{down(new Blob([JSON.stringify({app:'musicboard',st,custom})],{type:'application/json'}),'my-music.json','Project saved to your Downloads folder')};
$('open').onclick=()=>native?native.postMessage({type:'open',kind:'project'}):$('openF').click();
const valid=d=>d?.st?.pats?.length&&d.st.song?.length&&d.st.song.every(s=>d.st.pats[s.pat]?.n&&Array.isArray(s.ch)&&s.ch.every(c=>CH[c])&&s.bars>0&&s.bars<=64)&&d.st.bpm>=40&&d.st.bpm<=300;
$('openF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await f.text());if(!valid(d))throw 0;stop();snap();st=d.st;custom=d.custom||[];if(ac)for(const c of custom)await decodeCustom(c);all();toast('Opened '+f.name)}catch(x){toast('That file is not a Music Board project')}};
$('addSound').onclick=()=>native?native.postMessage({type:'open',kind:'sound'}):$('soundF').click();
window.nativeFile=(kind,name,b)=>{const f=new File([b64(b)],name,{type:kind==='sound'?'audio/wav':'application/json'});return(kind==='sound'?$('soundF'):$('openF')).onchange({target:{files:[f],value:''}})};
$('soundF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>12e6)return toast('Please choose a sound under 12 MB');await boot();const data=await new Promise(r=>{const q=new FileReader();q.onload=()=>r(q.result);q.readAsDataURL(f)});const c={id:'my'+Date.now(),name:f.name.replace(/\.[^.]+$/,'').slice(0,24),data};try{await decodeCustom(c)}catch(x){return toast('Could not read that sound. Try a WAV or MP3.')}custom.push(c);cur=c.id;all();toast('Added '+c.name);jam(TR.find(t=>t.id===c.id))};
// ---------- export ----------
async function render(){layout();const n=st.mode==='song'?bars.length:4*Math.ceil(Math.min(sec().bars,16)/4),len=n*16*S16()+3.5,c=new OfflineAudioContext(2,Math.ceil(len*48000),48000),e=makeEngine(c);applyMix(e,0);e.flt.frequency.value=bloomHz(st.song[barAt(0).i].bloom);const bar=b=>{for(let p=b*16;p<(b+1)*16;p++)playStep(e,p,.02+p*S16())};
 // hand over one bar at a time: far fewer sounds are waiting at once, so export is much faster
 if(c.suspend){bar(0);for(let b=1;b<n;b++)c.suspend(b*16*S16()-.1).then(()=>{bar(b);c.resume()})}else for(let b=0;b<n;b++)bar(b);return c.startRendering()}
function wav(b){const n=b.length,L=b.getChannelData(0),R=b.getChannelData(1),o=new DataView(new ArrayBuffer(44+n*4)),W=(p,s)=>[...s].forEach((c,i)=>o.setUint8(p+i,c.charCodeAt(0)));let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(L[i]),Math.abs(R[i]));const g=pk>0?.89/pk:1;
 W(0,'RIFF');o.setUint32(4,36+n*4,true);W(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,2,true);o.setUint32(24,b.sampleRate,true);o.setUint32(28,b.sampleRate*4,true);o.setUint16(32,4,true);o.setUint16(34,16,true);W(36,'data');o.setUint32(40,n*4,true);
 for(let i=0;i<n;i++){const f=Math.min(1,(n-i)/24000);o.setInt16(44+i*4,L[i]*g*f*32767,true);o.setInt16(46+i*4,R[i]*g*f*32767,true)}return new Blob([o],{type:'audio/wav'})}
$('export').onclick=async()=>{const b=$('export');b.disabled=true;b.textContent='Exporting';try{await boot();await down(wav(await render()),st.mode==='song'?'my-song.wav':'my-loop.wav',(st.mode==='song'?'Whole song':'This section')+' saved to your Downloads folder')}catch(x){console.error(x);toast('Export failed. Try again, or use a shorter song.')}b.disabled=false;b.textContent='Export WAV'};
// ---------- start ----------
try{const d=native?window.NATIVE_STATE:JSON.parse(localStorage.getItem('musicboard'));if(valid(d)){st=d.st;custom=d.custom||[]}}catch(e){}
$('undo').disabled=true;all();frame();
