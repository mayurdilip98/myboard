'use strict';
// The Mix screen: two songs at once, one disk to go from the old song to the new one.
// Each song is a copy, so mixing never changes a saved board. Both are played note by note, like the board itself,
// so their speed and key can change while they play without bending the sound.
let openMix;$('mixTop').onclick=()=>openMix();
{
const WORK=`registerProcessor('mixer-fx',class extends AudioWorkletProcessor{constructor(){super();this.N=sampleRate*4|0;this.b=[new Float32Array(this.N),new Float32Array(this.N)];this.w=0;this.m='pass';this.r=0;this.T=6000;this.s=0;this.rate=1;this.want=1;this.mix=0;this.rec=null;this.at=0;this.last=[0,0];this.k=0;
this.port.onmessage=e=>{const d=e.data;if(d.T)this.T=Math.max(200,d.T*sampleRate|0);if(d.m!==undefined&&d.m!==this.m){if(d.m==='glitch'){this.s=this.w;this.r=0}if(d.m==='scratch'){this.r=this.w-600;this.rate=1;this.want=0}this.m=d.m}if(d.rate!==undefined)this.want=d.rate;if(d.rec===true){this.rec=new Int16Array(16384);this.at=0}if(d.rec===false&&this.rec){this.port.postMessage({pcm:this.rec.slice(0,this.at),end:true});this.rec=null}}}
process(I,O){const i=I[0],o=O[0],n=o[0].length,N=this.N;for(let s=0;s<n;s++){for(let c=0;c<2;c++)this.b[c][this.w%N]=i.length?(i[c]||i[0])[s]:0;
const on=this.m==='pass'?0:1;this.mix+=(on-this.mix)*.004;let pos=0;if(this.m==='glitch'||this.g){const T=Math.max(200,this.T>>((this.r/this.T|0)%6>3?1:0));pos=this.s-T+(this.r%T);this.r++}if(this.m==='scratch'){this.rate+=(this.want-this.rate)*.003;this.r+=this.rate;this.r=Math.min(this.w-64,Math.max(this.w-N+4000,this.r));pos=this.r}
for(let c=0;c<2;c++){const dry=this.b[c][this.w%N];let wet=this.last[c];if(on){const a=Math.floor(pos),f=pos-a,x=this.b[c][((a%N)+N)%N],y=this.b[c][((a+1)%N+N)%N];wet=x+(y-x)*f;if(this.m==='glitch'){const T=this.T,q=this.r%T,ed=Math.min(1,q/90,(T-q)/90);wet=(this.r/T|0)%2?Math.round(wet*14)/14:wet;wet*=Math.max(0,ed)}else wet*=Math.min(1,Math.abs(this.rate)*3);this.last[c]=wet}else this.last[c]*=.99;
const v=dry*(1-this.mix)+wet*this.mix;o[c]&&(o[c][s]=v);if(this.rec){this.rec[this.at++]=Math.max(-1,Math.min(1,v))*32767}}
if(this.rec&&this.at>=this.rec.length){this.port.postMessage({pcm:this.rec},[this.rec.buffer]);this.rec=new Int16Array(16384);this.at=0}this.w++}return true}})`;
let work=null;const loadWork=()=>work=work||(async()=>{const u=URL.createObjectURL(new Blob([WORK],{type:'text/javascript'}));try{await ac.audioWorklet.addModule(u);return true}catch(e){console.error(e);return false}finally{URL.revokeObjectURL(u)}})();
// Runs f as if this song were the open board. Everything inside happens at once, so the real board never notices.
function as(d,f){const o=[st,TR,custom,bars];st=d.st;TR=d.TR;custom=d.custom;bars=d.bars;try{return f()}finally{[st,TR,custom,bars]=o}}
const NS='http://www.w3.org/2000/svg',svg=(t,a={},...k)=>{const e=document.createElementNS(NS,t);for(const x in a)e.setAttribute(x,a[x]);e.append(...k);return e};
const C=280,pt=(r,a)=>{a=(a-90)*Math.PI/180;return(C+r*Math.cos(a)).toFixed(1)+' '+(C+r*Math.sin(a)).toFixed(1)},arc=(r,a,b)=>`M${pt(r,a)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${pt(r,b)}`,SPAN=125;
const keyName=s=>NOTE[(2+s.key+12)%12]+((s.scale||'minor')==='major'?'':'m');
openMix=async()=>{if(document.querySelector('dialog'))return;stop();await flush();
 let alive=true,running=false,timer=0,x=0,kind='fade',auto=null,len=8,raf=0,recd=null,held=null;const home=!open,list=await readIndex();
 const songs=[...(home?[]:[['now',open.name+' (open now)']]),...list.boards.filter(b=>b.id!==open?.id).map(b=>['b:'+b.id,b.name]),...list.templates.map(b=>['b:'+b.id,b.name+' (template)']),...BUILTIN.filter(b=>b.id!=='t-blank').map(b=>['t:'+b.id,b.name+' (built in)'])];
 const fetchSong=async v=>v==='now'?[clone(st),custom]:v[0]==='t'?[BUILTIN.find(b=>b.id===v.slice(2)).make(),[]]:[await store.get('b-'+v.slice(2)),await store.get('a-'+v.slice(2))||[]];
 await boot();const fancy=await loadWork(),G=(v,...to)=>{const g=ac.createGain();g.gain.value=v;to.forEach(t=>g.connect(t));return g},now=()=>ac.currentTime,glideTo=(p,v,t=.02)=>p.setTargetAtTime(v,now(),t);
 const lim=ac.createDynamicsCompressor();lim.threshold.value=-4;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.1;lim.connect(ac.destination);
 const fx=fancy?new AudioWorkletNode(ac,'mixer-fx',{numberOfInputs:1,outputChannelCount:[2]}):null;if(fx)fx.connect(lim);const bus=G(.9,fx||lim);
 // ---------- one song ----------
 function makeDeck(side){const d={side,st:blank(),TR:[],custom:[],bars:[],pos:0,next:0,log:[],gain:1,ready:false},f=(type,hz,q)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=hz;if(q)b.Q.value=q;return b};
  d.in=G(1);const lo=f('lowshelf',200),mi=f('peaking',1000,.7),hi=f('highshelf',4200),lp=f('lowpass',20000,.8),hp=f('highpass',10,.8),chop=G(1),fade=G(1,bus),vol=G(1,fade);
  d.in.connect(lo);lo.connect(mi);mi.connect(hi);hi.connect(lp);lp.connect(hp);hp.connect(chop);chop.connect(vol);
  const del=ac.createDelay(2),fb=G(.62,del),send=G(0,del);del.connect(fb);del.connect(G(.8,bus));vol.connect(send);Object.assign(d,{lo,mi,hi,lp,hp,chop,fade,vol,send,del});return d}
 const A=makeDeck('old'),B=makeDeck('new'),both=[A,B];
 const silence=d=>{if(!d.e)return;for(const s of[...d.e.live])try{s.stop()}catch(e){}d.e.live.clear()};
 async function load(d,v){const my=d.want=v;const[s,snd]=await fetchSong(v);if(!alive||d.want!==my)return;if(!valid({st:s}))return toast('That song could not be read');
  const sounds=Array.isArray(snd)?snd:[];for(const c of sounds)if(!BUF[c.id])BUF[c.id]={0:{b:await ac.decodeAudioData(b64(c.data.split(',')[1])),pk:1}};if(!alive||d.want!==my)return;
  silence(d);d.e?.vol.disconnect();d.e=null;Object.assign(d,{st:s,custom:sounds,bpm0:s.bpm,key0:s.key,name:songs.find(x=>x[0]===v)[1]});s.mode='song';s.sel=0;
  as(d,()=>{TR=d.TR=makeTracks();layout();d.bars=bars;sounds.forEach(c=>prepClip(c.id));d.e=makeEngine(ac);d.e.vol.disconnect();d.e.vol.connect(d.in);applyMix(d.e,0)});
  const o=running&&other(d);d.pos=0;d.log=[];if(o){const wait=(16-o.pos%16)%16;d.next=o.next+wait*step(o)}else d.next=now()+.1;d.ready=true;paintDeck(d)}
 const other=d=>d===A?B:A,step=d=>15/d.st.bpm;
 const tune=d=>{as(d,()=>{applyMix(d.e);custom.forEach(c=>prepClip(c.id))});d.del.delayTime.setTargetAtTime(Math.min(1.9,step(d)*3),now(),.05);paintDeck(d)};
 // ---------- playing ----------
 function turn(){const t=now();for(const d of both){if(!d.ready)continue;if(d.next<t-.3)d.next=t+.05;while(d.next<t+.14){const dt=step(d);
   if(kind==='glitch'&&x>.03&&x<.97){const amount=d===A?x:1-x,g=d.chop.gain,cutIt=(d.pos*7+d.pos%3*5)%16/16<amount*.85;g.setValueAtTime(1,d.next);if(cutIt){g.setValueAtTime(d.pos%2?0:.9,d.next+dt*.45);g.setValueAtTime(d.pos%2?.9:0,d.next+dt*.72)}}else d.chop.gain.setValueAtTime(1,d.next);
   as(d,()=>playStep(d.e,d.pos,d.next));d.log.push([d.next,d.pos]);if(d.log.length>40)d.log.shift();d.pos++;d.next+=dt}}
  if(auto){const p=beatNow(auto.d);if(p>=auto.from){const k=Math.min(1,(p-auto.from)/auto.n);setX(auto.a+(auto.b-auto.a)*k);if(k>=1){auto=null;say('')}}}}
 const beatNow=d=>{const t=now();let q=null;for(const l of d.log)if(l[0]<=t)q=l;return q?q[1]+Math.min(1,(t-q[0])/step(d)):d.pos};
 function start(){if(running||!A.ready||!B.ready)return;running=true;ac.resume();const t=now()+.12;for(const d of both){d.pos-=d.pos%16;d.next=t;d.log=[];d.e.gate.gain.cancelScheduledValues(t-.1);d.e.gate.gain.setValueAtTime(1,t-.1)}turn();timer=setInterval(turn,25);go.textContent='Stop';go.classList.add('on')}
 function halt(){running=false;auto=null;clearInterval(timer);both.forEach(silence);go.textContent='Play both';go.classList.remove('on');say('')}
 // ---------- going from one song to the other ----------
 function setX(v){x=clamp(v,0,1);const a=Math.cos(x*Math.PI/2),b=Math.sin(x*Math.PI/2),K={fade:[a,b],echo:[a*a,b],filter:[x>.97?0:Math.min(1,a*1.3),x<.03?0:Math.min(1,b*1.3)],glitch:[Math.min(1,a*1.2),Math.min(1,b*1.2)],cut:[x<.5?1:0,x<.5?0:1]}[kind];
  glideTo(A.fade.gain,K[0],kind==='cut'?.003:.02);glideTo(B.fade.gain,K[1],kind==='cut'?.003:.02);
  const m=Math.sin(x*Math.PI);glideTo(A.send.gain,kind==='echo'?m*.9:0);glideTo(B.send.gain,0);glideTo(A.lp.frequency,kind==='filter'?20000*.008**x:20000);glideTo(B.hp.frequency,kind==='filter'?10*260**(1-x):10);glideTo(A.lp.Q,kind==='filter'?.8+m*4:.8);drawRim()}
 function matchSpeed(){B.st.bpm=A.st.bpm;if(running){const t=Math.max(A.next,now()+.05);let p=B.pos-B.pos%16+A.pos%16;if(p<B.pos-8)p+=16;silence(B);B.pos=p;B.next=A.next}tune(B)}
 const jump=(d,pos)=>{silence(d);d.pos=pos;if(running){const o=other(d);d.pos=pos-pos%16+o.pos%16;d.next=o.next}d.log=[];paintMap(d)};
 const say=t=>note.textContent=t;
 // ---------- drawing ----------
 const note=el('p',{role:'status'}),go=el('button',{cls:'go',textContent:'Play both',onclick:()=>running?halt():start()});
 const handle=svg('circle',{r:27,fill:'#edf3ea'}),rimA=svg('path',{stroke:'#edb64f','stroke-width':26,'stroke-linecap':'round'}),rimB=svg('path',{stroke:'#8cccff','stroke-opacity':.34,'stroke-width':26,'stroke-linecap':'round'}),ringA=svg('g'),ringB=svg('g'),
  lab=(y,s,w,t)=>{const e=svg('text',{x:C,y,'font-size':s,'font-weight':w,'text-anchor':'middle',class:'lab'});e.textContent=t;return e},end=(a,f,t)=>{const[px]=pt(262,a).split(' '),e=svg('text',{x:px,y:472,'font-size':16,'font-weight':700,'text-anchor':'middle',fill:f});e.textContent=t;return e},
  hit=svg('path',{d:arc(262,-SPAN,SPAN),stroke:'transparent','stroke-width':64,class:'rim'}),pad=svg('circle',{cx:C,cy:C,r:116,fill:'#264039',stroke:'#33524a','stroke-width':2,class:'pad2'}),core=svg('g',{},pad,lab(256,17,400,'Hold to'),lab(294,34,700,'Glitch'),lab(326,15,400,'Spin to scratch')),
  pic=svg('svg',{viewBox:'0 0 560 560',fill:'none',role:'slider',tabindex:0,'aria-label':'From the old song to the new song','aria-valuemin':0,'aria-valuemax':100},svg('circle',{cx:C,cy:C,r:248,fill:'#1b302c'}),rimB,rimA,ringA,ringB,svg('path',{d:`M${pt(132,0)}L${pt(238,0)}`,stroke:'#edf3ea','stroke-width':3}),core,end(-SPAN,'#edb64f','Old song'),end(SPAN,'#8cccff','New song'),hit,handle);
 function drawRim(){const a=-SPAN+x*2*SPAN,[cx,cy]=pt(262,a).split(' ');rimA.setAttribute('d',arc(262,-SPAN,Math.max(a,-SPAN+.1)));rimB.setAttribute('d',arc(262,Math.min(a,SPAN-.1),SPAN));handle.setAttribute('cx',cx);handle.setAttribute('cy',cy);pic.setAttribute('aria-valuenow',Math.round(x*100))}
 // The rings turn once every four bars. Long marks are beats: when both songs are in time, they meet at the white line together.
 function ring(d,g,r,col){const s=d.st.song[d.bars[Math.floor(d.pos/16)%d.bars.length]?.[0]||0],P=d.st.pats[s.pat],L=patLen(P)*16,n=new Array(L).fill(0);for(const id in P.n)for(const k in P.n[id]){const i=Math.floor(cut(k)[0]);if(i<L)n[i]+=loud(P.n[id][k])}let p='';for(let i=0;i<64;i++){const v=i%4===0?24+Math.min(14,n[i%L]*3):6+Math.min(16,n[i%L]*5);p+=`M${pt(r,i*360/64)}L${pt(r+v,i*360/64)}`}g.replaceChildren(svg('path',{d:p,stroke:col,'stroke-width':4,'stroke-linecap':'round'}));d.sec=s}
 const maps={};function paintMap(d){const cv=maps[d.side],g=cv.getContext('2d'),W=cv.width,H=cv.height,n=d.bars.length,w=W/n,col=d===A?'#edb64f':'#8cccff';g.clearRect(0,0,W,H);g.fillStyle=col;d.bars.forEach(([i,b],k)=>{const s=d.st.song[i],full=Object.values(d.st.pats[s.pat].n).filter(q=>Object.keys(q).length).length,h=H*.84*clamp(.12+full/16*.6+s.bloom/100*.28,.1,1);g.globalAlpha=b?.6:1;g.fillRect(k*w+1,(H-h)/2,Math.max(1.5,w-2.5),h)});g.globalAlpha=1;g.fillStyle='#edf3ea';const p=(running?beatNow(d):d.pos)/16%n;g.fillRect(p*w-2,0,4,H)}
 const ui={};function paintDeck(d){const u=ui[d.side];if(!u||!d.ready)return;u.bpm.paint();u.key.paint();u.bpm.querySelector('.num span').textContent='BPM'+(d.st.bpm!==d.bpm0?', was '+d.bpm0:'');u.key.querySelector('.num span').textContent='Key'+(d.st.key!==d.key0?', was '+keyName({...d.st,key:d.key0}):'');ring(d,d===A?ringA:ringB,d===A?192:140,d===A?'#edb64f':'#8cccff');paintMap(d)}
 function panel(d,title){const s=el('select',{'aria-label':'Choose the '+title.toLowerCase(),onchange:()=>{d.ready=false;load(d,s.value).catch(e=>{console.error(e);toast('That song could not be opened')})}},...songs.map(([v,l])=>el('option',{value:v,textContent:l}))),cv=el('canvas',{width:508,height:116,cls:'map',title:'Drag to move through the song'});maps[d.side]=cv;s.dataset.name=title;
  const at=e=>{const r=cv.getBoundingClientRect();return Math.floor(clamp((e.clientX-r.left)/r.width,0,.999)*d.bars.length)*16};let down=false;cv.onpointerdown=e=>{down=true;cv.setPointerCapture(e.pointerId);jump(d,at(e))};cv.onpointermove=e=>{if(down&&Math.floor(d.pos/16)!==at(e)/16)jump(d,at(e))};cv.onpointerup=cv.onpointercancel=()=>down=false;
  const sl=(l,v,min,max,f)=>el('label',{},l,el('input',{type:'range',min,max,value:v,'aria-label':title+' '+l,oninput:e=>f(+e.target.value)}));
  const u=ui[d.side]={s,bpm:Pad.number({label:'BPM',min:60,max:180,get:()=>d.st.bpm,set:v=>{if(d.ready&&v!==d.st.bpm){d.st.bpm=v;tune(d)}}}),key:Pad.number({label:'Key',min:-5,max:6,rate:.06,noType:true,get:()=>d.st.key,show:()=>keyName(d.st),set:v=>{if(d.ready&&v!==d.st.key){d.st.key=v;tune(d)}}})};
  return el('section',{cls:'deck '+d.side,'aria-label':title},el('h3',{},title),s,cv,el('div',{cls:'duo'},u.bpm,u.key),el('div',{cls:'eq'},sl('Volume',80,0,100,v=>glideTo(d.vol.gain,(v/80)**2)),sl('High',0,-30,10,v=>glideTo(d.hi.gain,v)),sl('Middle',0,-30,10,v=>glideTo(d.mi.gain,v)),sl('Low',0,-30,10,v=>glideTo(d.lo.gain,v))),
   el('div',{cls:'tr'},el('button',{textContent:'Start',title:'Back to the start of this song',onclick:()=>jump(d,0)}),el('button',{textContent:'◂ Nudge',title:'Play this song a tiny bit earlier',onclick:()=>{d.next-=.012}}),el('button',{textContent:'Nudge ▸',title:'Play this song a tiny bit later',onclick:()=>{d.next+=.012}})))}
 // ---------- the disk under your finger ----------
 const spot=e=>{const r=pic.getBoundingClientRect(),k=Math.min(r.width,r.height)/560,px=(e.clientX-r.left-r.width/2)/k,py=(e.clientY-r.top-r.height/2)/k;return{a:Math.atan2(px,-py)*180/Math.PI,r:Math.hypot(px,py)}};
 const glitch=(m,o={})=>fx?.port.postMessage({m,...o});
 pic.onpointerdown=e=>{const s=spot(e);e.preventDefault();if(held)return;if(s.r>226&&s.r<310){held={id:e.pointerId,rim:true};auto=null;say('');setX((clamp(s.a,-SPAN,SPAN)+SPAN)/(2*SPAN))}else if(s.r<226){if(!fx)return toast('Glitch and scratch do not work in this browser');held={id:e.pointerId,a:s.a,sum:0,t:performance.now()};core.classList.add('hot');glitch('glitch',{T:step(x<.5?A:B)})}else return;pic.setPointerCapture(e.pointerId)};
 pic.onpointermove=e=>{if(!held||held.id!==e.pointerId)return;const s=spot(e);if(held.rim){if(Math.abs(s.a)>SPAN+30)return;return setX((clamp(s.a,-SPAN,SPAN)+SPAN)/(2*SPAN))}
  let d=s.a-held.a;if(d>180)d-=360;if(d<-180)d+=360;const t=performance.now(),dt=Math.max(4,t-held.t);held.a=s.a;held.t=t;held.sum+=Math.abs(d);if(held.sum>14){held.spin=true;glitch('scratch',{rate:clamp(d/dt*6,-4,4)});clearTimeout(held.still);const h=held;h.still=setTimeout(()=>held===h&&glitch('scratch',{rate:0}),50)}};
 const release=e=>{if(!held||held.id!==e.pointerId)return;if(!held.rim){clearTimeout(held.still);glitch('pass');core.classList.remove('hot')}held=null};pic.onpointerup=pic.onpointercancel=release;
 pic.onkeydown=e=>{const d={ArrowRight:.05,ArrowUp:.05,ArrowLeft:-.05,ArrowDown:-.05}[e.key];if(d){e.preventDefault();e.stopPropagation();auto=null;setX(x+d)}};
 // ---------- recording ----------
 const rec=Pad.icon('rec','Record the mix',()=>recd?finish():begin());rec.classList.add('rc');rec.setAttribute('aria-pressed',false);
 function begin(){if(!fx)return toast('Recording the mix does not work in this browser');recd=[];if(!running)start();fx.port.postMessage({rec:true});rec.setAttribute('aria-pressed',true);sv.textContent='Stop and save';toast('Recording the mix')}
 let saved=null;const finish=()=>new Promise(r=>{if(!recd)return r();saved=r;fx.port.postMessage({rec:false});rec.setAttribute('aria-pressed',false);sv.textContent='Save the mix'});
 if(fx)fx.port.onmessage=e=>{if(!recd)return;recd.push(e.data.pcm);if(e.data.end){const parts=recd,n=parts.reduce((a,p)=>a+p.byteLength,0),h=new DataView(new ArrayBuffer(44)),W=(p,s)=>[...s].forEach((c,i)=>h.setUint8(p+i,c.charCodeAt(0)));recd=null;W(0,'RIFF');h.setUint32(4,36+n,true);W(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,2,true);h.setUint32(24,ac.sampleRate,true);h.setUint32(28,ac.sampleRate*4,true);h.setUint16(32,4,true);h.setUint16(34,16,true);W(36,'data');h.setUint32(40,n,true);
  save(new Blob([h,...parts],{type:'audio/wav'}),'My mix.wav','Saved your mix to Downloads').finally(()=>saved?.())}};
 const sv=el('button',{cls:'sv',textContent:'Save the mix',onclick:()=>recd?finish():toast('Press the red button to record your mix first. Then this saves it')});
 // ---------- putting it together ----------
 const kinds=el('div',{cls:'seg',role:'group','aria-label':'How the songs change over'},...[['fade','Fade'],['echo','Echo'],['filter','Filter'],['glitch','Glitch'],['cut','Cut']].map(([k,l])=>el('button',{textContent:l,'aria-pressed':k===kind,onclick:e=>{kind=k;kinds.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===e.target));setX(x)}})));
 const mixForMe=()=>{if(!A.ready||!B.ready)return;if(!running)start();const d=x<.5?A:B;auto={d,a:x,b:x<.5?1:0,from:Math.ceil((d.pos+1)/16)*16,n:len*16};say(`Changing to the ${x<.5?'new':'old'} song over ${len===1?'1 bar':len+' bars'}`)};
 const dlg=el('dialog',{cls:'mixer2','aria-label':'Mix two songs'},el('div',{cls:'mh'},Pad.icon('close','Close',()=>dlg.close()),el('h2',{},'Mix two songs'),el('span',{cls:'sp'}),el('button',{textContent:'Match speed',title:'Give the new song the speed of the old one, and line up the beats',onclick:()=>A.ready&&B.ready&&matchSpeed()}),el('button',{textContent:'Match key',title:'Give the new song the key of the old one',onclick:()=>{if(A.ready&&B.ready){B.st.key=A.st.key;tune(B)}}})),
  el('div',{cls:'decks'},panel(A,'Old song'),el('div',{cls:'disk'},pic),panel(B,'New song'),el('div',{cls:'trans'},note,kinds)),
  el('div',{cls:'mb'},go,rec,el('label',{},'Change over',el('select',{'aria-label':'How long the change takes',onchange:e=>len=+e.target.value},...[1,2,4,8,16].map(n=>el('option',{value:n,textContent:n===1?'1 bar':n+' bars',selected:n===len})))),el('button',{textContent:'Mix for me',onclick:mixForMe}),el('span',{cls:'sp'}),sv));
 dlg.addEventListener('keydown',e=>{if(e.key===' '&&!e.target.matches('input[type=text]')){e.preventDefault();e.stopPropagation();go.click()}},true);
 dlg.oncancel=e=>{if(recd){e.preventDefault();finish().then(()=>dlg.close())}};
 dlg.onclose=async()=>{if(recd)await finish();alive=false;halt();cancelAnimationFrame(raf);setTimeout(()=>{both.forEach(d=>{d.e?.vol.disconnect();d.fade.disconnect();d.del.disconnect()});bus.disconnect();fx?.disconnect();lim.disconnect()},60);dlg.remove();if(eng)applyMix(eng);if(!home)custom.forEach(c=>prepClip(c.id))};
 document.body.append(dlg);dlg.showModal();setX(0);
 const draw=()=>{raf=requestAnimationFrame(draw);if(!running)return;for(const d of both){if(!d.ready)continue;const g=d===A?ringA:ringB;g.setAttribute('transform',`rotate(${-beatNow(d)%64*360/64} ${C} ${C})`);const s=d.st.song[d.bars[Math.floor(Math.max(0,beatNow(d))/16)%d.bars.length]?.[0]||0];if(s!==d.sec)ring(d,g,d===A?192:140,d===A?'#edb64f':'#8cccff');paintMap(d)}};draw();
 ui.new.s.selectedIndex=Math.min(1,songs.length-1);try{await load(A,songs[0][0]);await load(B,ui.new.s.value)}catch(e){console.error(e);toast('A song could not be opened')}
 dlg.test={A,B,get x(){return x},get running(){return running},bus,fx,lim}};
}
