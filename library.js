'use strict';
// Ready-made sounds and the "Add a sound" popup. Every sound is made by code when it is first needed,
// so a board only remembers which ones it uses: st.added = [{id, name, lib}].
const LSR=48000,TAU=Math.PI*2;
// A sound is a function of time. Each call starts with its own fixed noise, so it comes out the same every time.
function bake(secs,make){let seed=7;const noise=()=>(seed=seed*16807%2147483647)/1073741823.5-1,n=Math.round(secs*LSR),d=new Float32Array(n),f=make(noise);let pk=1e-6;for(let i=0;i<n;i++){d[i]=f(i/LSR);pk=Math.max(pk,Math.abs(d[i]))}
 const fade=Math.min(n,480);for(let i=0;i<n;i++)d[i]*=.95/pk*Math.min(1,(n-i)/fade);return d}
const fall=(t,k)=>Math.exp(-t*k),hz=m=>440*2**((m-69)/12);
// A tone whose pitch can move: call it with the frequency for each moment.
const osc=(wave=Math.sin)=>{let p=0;return f=>{p=(p+f/LSR)%1;return wave(p*TAU)}};
const tri=x=>Math.asin(Math.sin(x))*2/Math.PI,squ=x=>Math.tanh(Math.sin(x)*6),saw=x=>{let y=0;for(let k=1;k<9;k++)y+=Math.sin(x*k)/k;return y*.6};
// Filter with low, band and high outputs. res: 0 to 1.
const filt=()=>{let a=0,b=0;const o={low:0,band:0,high:0,go(x,f,res=0){const g=Math.tan(Math.PI*Math.min(f,LSR*.45)/LSR),k=2-1.9*res,h=(x-(g+k)*a-b)/(1+g*(g+k)),m=g*h+a;a=g*h+m;const l=g*m+b;b=g*m+l;o.low=l;o.band=m;o.high=h;return o}};return o};
const metal=(fs,o=fs.map(()=>osc(squ)))=>()=>{let x=0;fs.forEach((f,i)=>x+=o[i](f));return x/fs.length};
const KEYS4=[62,69,76,83],PENTA=[62,65,67,69,72,74,77,79,81,84];
// one: a single hit. keys: a playable instrument, made at a few pitches. g: level on the board.
const LIB={
 'Textures':{
  grunge:{name:'Grungy glass',g:.34,about:'A cracked, gritty clink with a rough tail.',one:()=>bake(1.1,n=>{const o=[1873,2791,3917,5233,6871].map((f,i)=>[osc(),f,1/(i*.5+1),5+i*3]),f=filt(),h=filt();let e=0;return t=>{if(n()>.992+.007*Math.min(1,t*2.5))e=.5+.5*Math.abs(n());e*=.985;const ring=o.reduce((x,[s,q,a,d])=>x+s(q*(1-.01*t))*a*fall(t,d),0);return h.go(Math.tanh(3.4*(ring*.5+f.go(n(),3600,.5).band*(.9*fall(t,26)+.5*e*fall(t,3)))),900).high}})},
  bottle:{name:'Beer bottle',g:.42,about:'A hollow bottle knock with a low ring.',one:()=>bake(.8,n=>{const a=osc(),b=osc(),c=osc(),d=osc(),f=filt();return t=>.75*a(392)*fall(t,8)*Math.min(1,t*400)+.55*b(1318)*fall(t,16)+.35*c(2955)*fall(t,24)+.18*d(4710)*fall(t,34)+.3*f.go(n(),410,.9).band*fall(t,7)+.25*n()*fall(t,420)})},
  wood:{name:'Wood',g:.5,about:'A dry, woody thud, like a knock on a door.',one:()=>bake(.3,n=>{const a=osc(),b=osc(),c=osc(tri),f=filt();return t=>a(168+40*fall(t,70))*fall(t,20)+.6*b(341)*fall(t,30)+.3*c(742)*fall(t,62)+.5*f.go(n(),900,.4).band*fall(t,110)})},
  air:{name:'Air',g:.3,about:'A soft breath that fades in and out.',one:()=>bake(1.8,n=>{const f=filt(),h=filt();return t=>h.go(f.go(n(),1500+1400*Math.sin(Math.PI*t/1.8),.35).band,350).high*Math.sin(Math.PI*t/1.8)**2})},
  fire:{name:'Fire',g:.36,about:'Crackles over a low, warm rumble. Lasts about 4 seconds.',one:()=>bake(4,n=>{const f=filt(),g=filt();let e=0,p=0;return t=>{if(n()>.9988)p=e=.35+.65*Math.abs(n());e*=p>.8?.994:.975;const edge=Math.min(1,t*3)*Math.min(1,(4-t)*1.5);return(1.5*f.go(n(),150+50*Math.sin(t*5.3)).low+1.5*g.go(n()*e,2600,.3).band)*edge}})},
  glitch:{name:'Glitch',g:.26,about:'A broken, stuttering digital burst.',one:()=>bake(.5,n=>{const a=osc(squ),F=[220,1760,440,3520,110,880,2640,660],c=[...Array(16)].map(()=>[F[Math.floor(Math.abs(n())*7.99)],Math.abs(n())>.22,Math.abs(n())>.62]);let held=0,k=0;return t=>{const[f,live,dust]=c[Math.min(15,Math.floor(t/.03125))];if(k++%(dust?9:5)===0)held=dust?n():a(f*5);return live?Math.round(held*4)/4*fall(t%.03125,18):0}})}},
 'Drums':{
  deepkick:{name:'Deep kick',g:.62,about:'A long, round kick with a lot of low end.',one:()=>bake(.9,()=>{const o=osc();return t=>Math.tanh(1.6*o(44+95*fall(t,32))*fall(t,4.6))+.25*fall(t,400)})},
  hardkick:{name:'Hard kick',g:.55,about:'Short and punchy, for fast music.',one:()=>bake(.4,n=>{const o=osc();return t=>Math.tanh(3.2*o(52+240*fall(t,46))*fall(t,10))+.3*n()*fall(t,260)})},
  snare:{name:'Snare',g:.4,about:'The classic backbeat on beats 2 and 4.',one:()=>bake(.35,n=>{const a=osc(),b=osc(),f=filt();return t=>.6*(a(188)+.6*b(331))*fall(t,24)+.9*f.go(n(),1700).high*fall(t,17)})},
  softsnare:{name:'Brushed snare',g:.4,about:'A soft, papery snare for slow songs.',one:()=>bake(.4,n=>{const f=filt();return t=>f.go(n(),3100,.25).band*Math.min(1,t*130)*fall(t,12)})},
  rim:{name:'Rim click',g:.4,about:'A tight wooden tick.',one:()=>bake(.12,n=>{const a=osc(tri),b=osc();return t=>(a(1710)+.7*b(480))*fall(t,75)+.2*n()*fall(t,500)})},
  snap:{name:'Finger snap',g:.42,about:'Light and dry. Try it in place of a clap.',one:()=>bake(.22,n=>{const f=filt();return t=>f.go(n(),2300,.72).band*(fall(Math.abs(t-.012),420)+(t>.018?fall(t-.018,36):0))})},
  openhat:{name:'Open hat',g:.2,about:'A hat that rings. Put it between the kicks.',one:()=>bake(.55,n=>{const m=metal([320,431,617,803,1049,1381]),f=filt();return t=>f.go(m()+.5*n(),7600).high*fall(t,8)})},
  ride:{name:'Ride cymbal',g:.16,about:'A steady shimmer for the busiest part.',one:()=>bake(1.6,n=>{const m=metal([411,587,739,1013,1327,1741]),f=filt(),b=osc();return t=>f.go(m()+.25*n(),5200).high*(.35*fall(t,2.6)+.65*fall(t,22))+.05*b(3120)*fall(t,5)})},
  crash:{name:'Crash cymbal',g:.22,about:'Marks the start of a new section.',one:()=>bake(2.6,n=>{const m=metal([297,443,629,877,1163,1559]),f=filt();return t=>f.go(.6*m()+n(),3800).high*(.8*fall(t,1.9)+.4*fall(t,14))})},
  tom:{name:'Tom',g:.55,about:'A tuned drum for fills. Change its pitch under Effects.',one:()=>bake(.6,n=>{const o=osc();return t=>o(98+62*fall(t,18))*fall(t,7)+.12*n()*fall(t,120)})}},
 'Percussion':{
  conga:{name:'Conga',g:.5,about:'A warm hand drum with a round tone.',one:()=>bake(.45,n=>{const a=osc(),b=osc();return t=>a(212+24*fall(t,40))*fall(t,10)+.3*b(517)*fall(t,26)+.2*n()*fall(t,210)})},
  bongo:{name:'Bongo',g:.45,about:'Higher and quicker than the conga.',one:()=>bake(.25,n=>{const a=osc(),b=osc();return t=>a(402+40*fall(t,60))*fall(t,20)+.35*b(973)*fall(t,42)+.25*n()*fall(t,260)})},
  cowbell:{name:'Cowbell',g:.24,about:'Two metal tones. A little goes a long way.',one:()=>bake(.4,()=>{const a=osc(squ),b=osc(squ),f=filt();return t=>f.go(a(562)+b(845),1900,.4).band*(.6*fall(t,45)+.4*fall(t,9))})},
  woodblock:{name:'Wood block',g:.4,about:'A hollow knock.',one:()=>bake(.16,()=>{const a=osc(),b=osc();return t=>(a(1046)+.5*b(1590))*fall(t,42)})},
  tambourine:{name:'Tambourine',g:.26,about:'Bright jingles that lift a chorus.',one:()=>bake(.35,n=>{const f=filt(),m=metal([2217,3041,3907,5113]);return t=>f.go(n()*.7+m(),8200,.3).high*(fall(t,16)+.5*fall(Math.abs(t-.045),90))})},
  triangle:{name:'Triangle',g:.16,about:'A clear, long ring.',one:()=>bake(1.8,()=>{const o=[2637,4186,5980,7902].map(f=>[osc(),f]);return t=>o.reduce((x,[s,f],i)=>x+s(f)*fall(t,2+i*1.3)/(i+1),0)})},
  clave:{name:'Claves',g:.34,about:'Two sticks. The heartbeat of Latin rhythms.',one:()=>bake(.12,()=>{const a=osc();return t=>a(2480)*fall(t,46)})},
  rainstick:{name:'Rain stick',g:.3,about:'Falling grains that last about two seconds.',one:()=>bake(2.2,n=>{const f=filt();let e=0;return t=>{if(n()>.9965-.002*Math.sin(t*1.4))e=.4+.6*Math.abs(n());e*=.9965;return f.go(n()*e,4300,.45).band*Math.min(1,t*5)*Math.min(1,(2.2-t)*1.5)}})}},
 'Instruments':{
  piano:{name:'Piano',g:.34,about:'A simple felt piano for melodies.',keys:m=>bake(2.4,n=>{const f=hz(m),o=[1,2,3,4,5,6].map(k=>[osc(),f*k*Math.sqrt(1+.0004*k*k),.9**k/k**1.25,1.3+k*.75]);return t=>o.reduce((x,[s,h,a,d])=>x+s(h)*a*fall(t,d),0)*Math.min(1,t*500)+.02*n()*fall(t,160)})},
  marimba:{name:'Marimba',g:.38,about:'Warm wooden bars. Good for bouncy patterns.',keys:m=>bake(1.1,()=>{const f=hz(m),a=osc(),b=osc(),c=osc();return t=>a(f)*fall(t,5.5)+.35*b(f*3.93)*fall(t,19)+.12*c(f*9.2)*fall(t,48)})},
  musicbox:{name:'Music box',g:.26,about:'Tiny and sparkling.',keys:m=>bake(1.8,()=>{const f=hz(m+12),a=osc(),b=osc(),c=osc();return t=>a(f)*fall(t,3.2)+.4*b(f*2.01)*fall(t,6)+.22*c(f*5.42)*fall(t,15)})},
  bell:{name:'Glass bell',g:.2,about:'A clear bell with a long tail.',keys:m=>bake(3,()=>{const f=hz(m),c=osc(x=>x),o=osc();let p=0;return t=>{p=(p+f/LSR)%1;return Math.sin(p*TAU+2.4*fall(t,2.4)*o(f*3.51))*fall(t,1.7)}})},
  flute:{name:'Flute',g:.3,about:'Soft and breathy, for slow melodies.',len:4,keys:m=>bake(3,n=>{const f=hz(m),a=osc(),b=osc(),c=osc(),q=filt();return t=>{const v=1+.005*Math.sin(TAU*5*t)*Math.min(1,t*2);return(a(f*v)+.28*b(f*2*v)+.08*c(f*3*v)+.22*q.go(n(),f*2,.75).band)*Math.min(1,t*14)}})},
  nylon:{name:'Nylon guitar',g:.38,about:'A gently plucked string.',keys:m=>bake(2.2,n=>{const L=LSR/hz(m)-.5,N=Math.floor(L)+2,b=new Float32Array(N);let p=0,l=0;const f=filt();for(let i=0;i<N;i++)b[i]=f.go(n(),2600).low;const mid=b.reduce((x,y)=>x+y,0)/N;for(let i=0;i<N;i++)b[i]-=mid;let w=0;return()=>{let r=w-L;while(r<0)r+=N;const i=Math.floor(r),a=b[i%N]+(b[(i+1)%N]-b[i%N])*(r-i);l=.5*a+.5*p;p=a;b[w]=l*.9965;w=(w+1)%N;return a}})},
  brass:{name:'Brass stab',g:.24,about:'Bold and bright. Use short notes.',len:2,keys:m=>bake(1.6,()=>{const f=hz(m),a=osc(saw),b=osc(saw),q=filt();return t=>q.go(a(f*.997)+b(f*1.004),500+3600*Math.min(1,t*22)*fall(t,2.2),.2).low*Math.min(1,t*70)*fall(t,.7)})},
  choir:{name:'Choir',g:.24,about:'Synthetic voices singing "ah". Good behind a vocal.',len:8,keys:m=>bake(4,n=>{const f=hz(m),v=[-.09,0,.08].map((d,i)=>[osc(saw),f*2**(d/12),i]),q=[[700,1],[1150,.55],[2700,.22]].map(x=>[filt(),...x]);return t=>{let x=.04*n();for(const[s,h,i]of v)x+=s(h*(1+.004*Math.sin(TAU*(4.6+i*.5)*t+i)));return q.reduce((y,[k,c,a])=>y+k.go(x,c,.86).band*a,0)*Math.min(1,t*5)}})}},
 'Effects':{
  riser:{name:'Riser',g:.3,about:'Builds for about 4 seconds. Place it before a drop.',one:()=>bake(4,n=>{const f=filt(),a=osc(saw);return t=>{const x=t/4;return(f.go(n(),300*36**x,.55).band+.22*a(110*4**x))*x*x}})},
  downer:{name:'Fall',g:.3,about:'The opposite of a riser. Good just after a drop.',one:()=>bake(3,n=>{const f=filt(),a=osc();return t=>(f.go(n(),9000*fall(t,1.3)+120,.5).band+.3*a(420*fall(t,1.1)+40))*fall(t,1.1)*Math.min(1,t*60)})},
  impact:{name:'Impact',g:.5,about:'A deep boom for the first beat of a section.',one:()=>bake(2.6,n=>{const a=osc(),f=filt();return t=>Math.tanh(2*a(34+60*fall(t,9))*fall(t,1.9))+.5*f.go(n(),2400*fall(t,5)+90).low*fall(t,3)})},
  vinyl:{name:'Vinyl crackle',g:.3,about:'Four seconds of old-record dust. Repeat it for warmth.',one:()=>bake(4,n=>{const f=filt();let e=0;return()=>{if(n()>.9994)e=(n()>0?1:-1)*(.3+.7*Math.abs(n()));e*=.86;return e+.05*f.go(n(),1200).band}})},
  laser:{name:'Zap',g:.24,about:'A quick falling laser.',one:()=>bake(.3,()=>{const a=osc(tri);return t=>a(160+3400*fall(t,20))*fall(t,11)})},
  bubble:{name:'Bubble',g:.4,about:'A small rising pop.',one:()=>bake(.16,()=>{const a=osc();return t=>a(330+2400*t*(1+t*16))*fall(t,24)*Math.min(1,t*300)})},
  wind:{name:'Wind',g:.3,about:'A slow breath of air, about 5 seconds.',one:()=>bake(5,n=>{const f=filt();return t=>f.go(n(),420+380*Math.sin(t*1.7)+160*Math.sin(t*4.1),.78).band*Math.sin(Math.PI*t/5)})},
  siren:{name:'Dub siren',g:.18,about:'A wobbling call with lots of echo.',dly:.5,one:()=>bake(1,()=>{const a=osc(squ),f=filt();return t=>f.go(a(620+230*Math.sin(TAU*6*t)),2200).low*Math.min(1,t*80)*fall(t,1.6)})}}};
const LIBCOL={'Textures':'#f2a5c8','Drums':'#ff8a65','Percussion':'#f7d154','Instruments':'#6fdcf0','Effects':'#d98af0'},inLib={};
for(const[group,set]of Object.entries(LIB))for(const[k,s]of Object.entries(set)){inLib[k]={...s,group};ABOUT['lib-'+k]=s.about}
const known=k=>typeof k==='string'&&Object.hasOwn(inLib,k);
// Makes the audio the first time a sound is used.
function readyLib(k){const id='lib-'+k;if(BUF[id])return;const s=inLib[k],set={},put=(key,d)=>{const b=new AudioBuffer({length:d.length,numberOfChannels:1,sampleRate:LSR});b.copyToChannel(d,0);set[key]={b,pk:1}};if(s.keys)for(const m of KEYS4)put(m,s.keys(m));else put(0,s.one());BUF[id]=set}
// The track for one added sound, used by all() in app.js.
function libTrack(a){readyLib(a.lib);const s=inLib[a.lib];return{id:a.id,name:a.name,col:LIBCOL[s.group],kind:s.keys?'scale':'hit',g:s.g,pan:0,rev:s.keys?.3:s.group==='Effects'?.25:.12,dly:s.dly??(s.keys?.15:0),smp:'lib-'+a.lib,lib:a.lib,...(s.keys?{rows:PENTA}:{}),...(s.len?{len:s.len}:{})}}
// ---------- the popup ----------
function openLibrary(){
 snapOnce=false;let group='Textures',ringing=null;
 const shelf=el('div',{cls:'libgrid'}),tabs=el('div',{cls:'seg'}),hush=()=>{if(ringing)try{ringing.stop()}catch(e){}ringing=null};
 const hear=async k=>{await boot();hush();readyLib(k);const s=inLib[k],b=BUF['lib-'+k],z=b[s.keys?69:0],n=ac.createBufferSource(),v=ac.createGain();n.buffer=z.b;n.playbackRate.value=s.keys?2**((st.key+5)/12):1;v.gain.value=s.g;n.connect(v);v.connect(eng.vol);n.start();ringing=n};
 const back=t=>{if(!snapOnce){snap();snapOnce=true}st.gone=st.gone.filter(x=>x!==t.id);if(!st.gone.length)delete st.gone;cur=t.id;tab='notes';all();Touch.reveal();hearOld(t);draw()};
 const hearOld=async t=>{await boot();hush();const B=BUF[t.smp||t.id],k=Object.keys(B).reduce((a,b)=>Math.abs(b-69)<Math.abs(a-69)?b:a),n=ac.createBufferSource(),v=ac.createGain();n.buffer=B[k].b;v.gain.value=t.g*B[k].pk;n.connect(v);v.connect(eng.vol);n.start();ringing=n};
 const count=k=>(st.added||[]).filter(a=>a.lib===k).length;
 const add=k=>{if(!snapOnce){snap();snapOnce=true}const n=count(k),a={id:'ad'+newId(),name:inLib[k].name+(n?' '+(n+1):''),lib:k};(st.added=st.added||[]).push(a);cur=a.id;tab='notes';all();Touch.reveal();hear(k);draw()};
 // Redrawing keeps the focus in the same place, for anyone using the keys.
 const draw=()=>{const at=[tabs,shelf].map(b=>[...b.querySelectorAll('button')].indexOf(document.activeElement));fill();[tabs,shelf].forEach((b,i)=>at[i]>=0&&b.querySelectorAll('button')[at[i]]?.focus())};
 const fill=()=>{tabs.replaceChildren(...[...Object.keys(LIB),'Originals'].map(g=>el('button',{textContent:g,'aria-pressed':g===group,onclick:()=>{group=g;draw();shelf.scrollTop=0}})));
  if(group==='Originals')return shelf.replaceChildren(...BASE.map(t=>{const off=st.gone?.includes(t.id);return el('div',{cls:'libcard',style:'--c:'+tint(t)},el('button',{cls:'hear',title:'Hear '+t.name,onclick:()=>hearOld(t)},el('b',{textContent:t.name}),el('span',{textContent:ABOUT[t.id]})),off?el('button',{cls:'plus',textContent:'Add','aria-label':'Put back '+t.name,onclick:()=>back(t)}):el('small',{textContent:'On your board'}))}));
  shelf.replaceChildren(...Object.entries(LIB[group]).map(([k,s])=>{const n=count(k);return el('div',{cls:'libcard',style:'--c:'+tint({lib:k,col:LIBCOL[group]})},el('button',{cls:'hear',title:'Hear '+s.name,'aria-label':'Hear '+s.name,onclick:()=>hear(k)},el('b',{textContent:s.name}),el('span',{textContent:s.about})),el('button',{cls:'plus',textContent:n?'Add again':'Add','aria-label':(n?'Add another ':'Add ')+s.name,onclick:()=>add(k)}),n?el('small',{textContent:n>1?`On your board ×${n}`:'On your board'}):'')}))};
 const d=el('dialog',{cls:'wide library'},el('h2',{},'Add a sound'),el('p',{},Touch.on()?'Tap a sound to hear it. Add as many as you like.':'Click a sound to hear it. Add as many as you like. With keys: arrows move, Return presses.'),tabs,shelf,
  el('div',{cls:'ends'},el('button',{textContent:'Add your own sound',onclick:pickOwn}),...(Touch.on()&&!classic()?[el('button',{textContent:'Record your voice',onclick:()=>{d.close();$('micSound').click()}}),el('button',{textContent:'Add a synth',onclick:()=>{d.close();$('addSynth').click()}})]:[]),el('span',{cls:'hint',textContent:'WAV or MP3, under 12 MB'}),el('button',{cls:'solid',textContent:'Done',onclick:()=>d.close()})));
 d.onclose=()=>{hush();d.remove()};d.onclick=e=>{if(e.target===d)d.close()};draw();document.body.append(d);d.showModal();
}
// Everything added in one visit is undone in one step.
let snapOnce=false;
$('addSound').onclick=openLibrary;
