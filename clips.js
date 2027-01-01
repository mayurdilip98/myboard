'use strict';
// Your own sounds: loading, recording your voice, trimming, fitting to the beat and chopping.
// Settings live in st.mix[id].clip = {a,b,rev,norm,fit,cuts}: start and end in seconds, fit in bars (0 = off), cuts in seconds.
// CLIP[id] is the finished audio: {b: buffer, pk: level, parts: [[from,to],…]}.
const CLIP={};
// Changes how long audio lasts without changing its pitch (WSOLA: overlapping slices, each placed where it lines up best).
function stretch(chs,sr,f){
 if(Math.abs(f-1)<.003)return chs;
 const H=Math.round(.022*sr),W=H*2,S=Math.round(.011*sr),n=chs[0].length,m=Math.max(1,Math.round(n*f)),win=new Float32Array(W),out=chs.map(()=>new Float32Array(m));
 for(let i=0;i<W;i++)win[i]=.5-.5*Math.cos(Math.PI*2*i/W);
 const mono=new Float32Array(n);for(const c of chs)for(let i=0;i<n;i++)mono[i]+=c[i];
 const score=(x,ref)=>{let s=0,e=1e-9;for(let i=0;i<H;i+=3){const p=mono[x+i]||0;s+=p*(mono[ref+i]||0);e+=p*p}return s/Math.sqrt(e)};
 let src=-H;
 for(let o=-H;o<m;o+=H){
  if(o>-H){const want=Math.round(o/f),ref=src+H;let best=want,bs=-Infinity;const look=(from,to,by)=>{for(let x=from;x<=to;x+=by){const s=score(x,ref);if(s>bs){bs=s;best=x}}};look(want-S,want+S,6);look(best-5,best+5,1);src=best}
  for(let c=0;c<chs.length;c++){const a=chs[c],b=out[c];for(let i=Math.max(0,-o);i<W&&o+i<m;i++)b[o+i]+=(a[src+i]||0)*win[i]}
 }
 return out;
}
// Finds where new words or hits begin.
function findHits(d,sr,a,b){
 const hop=Math.round(.01*sr),env=[];for(let i=Math.round(a*sr);i<b*sr;i+=hop){let e=0;for(let j=i;j<i+hop;j++)e+=(d[j]||0)**2;env.push(Math.sqrt(e/hop))}
 const top=Math.max(...env,1e-6),found=[];for(let i=3;i<env.length;i++){const before=(env[i-1]+env[i-2]+env[i-3])/3,rise=env[i]-before;if(rise>top*.12&&env[i]>before*1.6)found.push([i,rise])}
 const keep=[];for(const[i,r]of found.sort((x,y)=>y[1]-x[1]))if(keep.length<15&&i*.01>.06&&keep.every(k=>Math.abs(k-i)>=9))keep.push(i);
 return keep.sort((x,y)=>x-y).map(i=>a+i*.01-.005);
}
// Makes the finished audio. Does nothing for sounds without clip settings, or when nothing has changed.
function prepClip(id){
 const m=st.mix[id],k=m?.clip,raw=BUF[id]?.[0]?.b;if(!k||!raw||!ac){delete CLIP[id];return}
 const pitch=m.pitch||0,sig=JSON.stringify([k,k.fit?st.bpm:0,pitch]);if(CLIP[id]?.sig===sig&&CLIP[id].raw===raw)return;
 const sr=raw.sampleRate,from=Math.round(clamp(k.a,0,raw.duration)*sr),to=Math.max(from+Math.round(.01*sr),Math.round(clamp(k.b,0,raw.duration)*sr)),secs=(to-from)/sr;
 let chs=Array.from({length:Math.min(2,raw.numberOfChannels)},(_,c)=>raw.getChannelData(c).slice(from,to));if(k.rev)chs.forEach(c=>c.reverse());
 // Pitch is done by playing faster or slower, so make up for it here and the length stays the same.
 const f=(k.fit?k.fit*240/st.bpm/secs:1)*2**(pitch/12);chs=stretch(chs,sr,f);
 const n=chs[0].length,b=ac.createBuffer(chs.length,n,sr),fade=Math.min(n>>1,Math.round(.004*sr));let pk=0;
 chs.forEach((c,i)=>{for(let j=0;j<fade;j++){c[j]*=j/fade;c[n-1-j]*=j/fade}for(const x of c)pk=Math.max(pk,Math.abs(x));b.copyToChannel(c,i)});
 const marks=k.cuts.map(x=>(x-k.a)/(k.b-k.a)).map(x=>k.rev?1-x:x).sort((x,y)=>x-y).map(x=>clamp(x,0,1)*b.duration),edges=[0,...marks,b.duration];
 CLIP[id]={sig,raw,b,pk:k.norm&&pk>0?.95/pk:1,parts:edges.slice(1).map((e,i)=>[edges[i],e])};
}
// ---------- adding sounds ----------
const fileURL=b=>new Promise((r,j)=>{const q=new FileReader();q.onload=()=>r(q.result);q.onerror=j;q.readAsDataURL(b)});
async function addCustom(name,data,clip){
 await boot();const c={id:'my'+Date.now(),name:name.slice(0,24)||'My sound',data};
 try{await decodeCustom(c)}catch(x){toast('Could not read that sound. Try a WAV or MP3.');return null}
 const d=BUF[c.id][0].b.duration;snap();custom.push(c);customChanged=true;st.mix[c.id]={clip:{a:0,b:d,rev:false,norm:false,fit:0,cuts:[],...clip},mono:true};cur=c.id;tab='notes';all();return c;
}
let customChanged=false;
const pickOwn=()=>native?native.postMessage({type:'open',kind:'sound'}):$('soundF').click();
$('soundF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>12e6)return toast('Please choose a sound under 12 MB');const c=await addCustom(f.name.replace(/\.[^.]+$/,''),await fileURL(f));if(!c)return;document.querySelector('dialog.library')?.close();toast('Added '+c.name);if(BUF[c.id][0].b.duration>1.5)editClip(c.id);else jam(trackOf(c.id))};
// ---------- recording your voice ----------
let mic=null;
async function openMic(){
 if(!navigator.mediaDevices?.getUserMedia)return toast('This window cannot use a microphone. Open the board in Chrome, or update macOS.');
 Touch.session('play-and-record');let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){Touch.session('playback');return toast(e.name==='NotAllowedError'?'The microphone is blocked. Allow it in System Settings, Privacy & Security, Microphone.':'No microphone was found.')}
 await boot();stop();
 const src=ac.createMediaStreamSource(stream),tap=ac.createScriptProcessor(1024,1,1),chunks=[];let on=false,first=0,level=0,from=0,limit=0;
 const bar=el('i',{cls:'level'}),time=el('output',{textContent:'0.0 s'}),along=el('input',{type:'checkbox',checked:true}),go=el('button',{cls:'solid',textContent:'Start recording'}),close=el('button',{textContent:'Cancel'});
 tap.onaudioprocess=e=>{const d=e.inputBuffer.getChannelData(0);level=0;for(const x of d)level=Math.max(level,Math.abs(x));if(on){if(!chunks.length)first=(e.playbackTime||ac.currentTime)-2*d.length/ac.sampleRate;chunks.push(d.slice());if(chunks.length*1024>ac.sampleRate*120)finish()}};
 src.connect(tap);tap.connect(ac.destination);
 const d=el('dialog',{cls:'wide'},el('h2',{},'Record your voice'),el('p',{},'Wear headphones, so the microphone hears only you. Recording stops by itself after 2 minutes.'),el('label',{cls:'check'},along,'Play this section while I record, after 4 clicks'),el('div',{cls:'microw'},el('div',{cls:'levelbox'},bar),time),el('div',{cls:'ends'},close,go));
 const draw=()=>{if(!d.isConnected)return;bar.style.width=Math.min(100,level*130)+'%';if(on)time.textContent=ac.currentTime<from?'Ready…':(ac.currentTime-from).toFixed(1)+' s';requestAnimationFrame(draw)};
 const off=()=>{on=false;tap.onaudioprocess=null;src.disconnect();tap.disconnect();stream.getTracks().forEach(t=>t.stop());Touch.session('playback')};
 async function finish(){if(!on)return;off();stop();d.close();if(!chunks.length)return toast('Nothing was recorded. Try again.');
  const n=chunks.length*1024,all=new Float32Array(n);chunks.forEach((c,i)=>all.set(c,i*1024));
  // Skip the count-in, and the time sound takes to get out of the speakers and back in.
  const late=along.checked?(ac.outputLatency||0)+(ac.baseLatency||0):0,skip=clamp(Math.round((from+late-first)*ac.sampleRate),0,Math.max(0,n-2400)),part=all.subarray(skip),takes=custom.filter(c=>/^Voice/.test(c.name)).length+1;
  const c=await addCustom('Voice '+takes,await fileURL(wav1(part,ac.sampleRate)),{norm:true});if(c)editClip(c.id)}
 go.onclick=async()=>{if(on)return finish();chunks.length=0;along.disabled=true;go.textContent='Stop';go.classList.add('red');on=true;from=ac.currentTime;if(along.checked){st.mode='loop';drawTop();from=await play(true)}};
 close.onclick=()=>{off();stop();d.close()};d.oncancel=()=>{off();stop()};d.onclose=()=>d.remove();document.body.append(d);d.showModal();draw();
}
$('micSound').onclick=openMic;
function wav1(f,sr){const n=f.length,o=new DataView(new ArrayBuffer(44+n*2)),W=(p,s)=>[...s].forEach((c,i)=>o.setUint8(p+i,c.charCodeAt(0)));W(0,'RIFF');o.setUint32(4,36+n*2,true);W(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,1,true);o.setUint32(24,sr,true);o.setUint32(28,sr*2,true);o.setUint16(32,2,true);o.setUint16(34,16,true);W(36,'data');o.setUint32(40,n*2,true);for(let i=0;i<n;i++)o.setInt16(44+i*2,clamp(f[i],-1,1)*32767,true);return new Blob([o],{type:'audio/wav'})}
// ---------- the clip editor ----------
async function editClip(id){
 await boot();const t=trackOf(id),raw=BUF[id][0].b,m=mixOf(id);snap();if(!m.clip)m.clip={a:0,b:raw.duration,rev:false,norm:false,fit:0,cuts:[]};const k=m.clip;
 const cv=el('canvas',{width:1440,height:320}),g=cv.getContext('2d'),W=1440,H=320,data=raw.getChannelData(0),X=s=>s/raw.duration*W,msg=el('span',{cls:'hint'});let hold=null,playingPart=null;
 const peaks=new Float32Array(W);let top=.001;for(let x=0;x<W;x++){let p=0;for(let i=Math.floor(x/W*data.length);i<(x+1)/W*data.length;i++)p=Math.max(p,Math.abs(data[i]));peaks[x]=p;top=Math.max(top,p)}
 function draw(){g.clearRect(0,0,W,H);for(let x=0;x<W;x++){const s=x/W*raw.duration,inside=s>=k.a&&s<=k.b,h=Math.max(1,peaks[x]/top*(H/2-22));g.fillStyle=inside?t.col:'#5a5a5c';g.fillRect(x,H/2-h,1,h*2)}
  for(const[s,l]of[[k.a,'Start'],[k.b,'End']]){const x=X(s);g.fillStyle='#fff';g.fillRect(clamp(x-2,0,W-4),0,4,H);g.font='600 22px "Avenir Next",sans-serif';g.textAlign=l==='Start'?'left':'right';g.fillText(l,clamp(x+(l==='Start'?10:-10),0,W),H-8)}
  k.cuts.slice().sort((a,b)=>a-b).forEach(s=>{g.fillStyle='#ffb454';g.fillRect(X(s)-1.5,0,3,H);g.beginPath();g.moveTo(X(s)-11,0);g.lineTo(X(s)+11,0);g.lineTo(X(s),16);g.fill()});
  const len=k.b-k.a,f=k.fit?k.fit*240/st.bpm/len:1;msg.textContent=`${len.toFixed(2)} seconds`+(k.fit?`, played ${Math.abs(1/f-1)<.01?'at its own speed':Math.round(Math.abs(1/f-1)*100)+'% '+(f<1?'faster':'slower')}${f>1.6||f<.6?'. That is a big change, so it may sound rough.':''}`:'')+(k.cuts.length?`, ${k.cuts.length+1} slices`:'');
  document.querySelectorAll('.cliped [data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==='rev'?k.rev:k.norm))}
 const done=()=>{k.cuts=k.cuts.filter(s=>s>k.a+.02&&s<k.b-.02);prepClip(id);all();draw()};
 const at=e=>{const r=cv.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width,0,1)*raw.duration},near=(s,x)=>Math.abs(s-x)<raw.duration*Math.max(.012,Touch.near(0)/(cv.clientWidth||720));
 cv.onpointerdown=e=>{const x=at(e),c=k.cuts.findIndex(s=>near(s,x));cv.setPointerCapture(e.pointerId);if(c>=0)hold={c,x,moved:false};else if(near(k.a,x))hold={e:'a'};else if(near(k.b,x))hold={e:'b'};else if(x>k.a&&x<k.b){if(k.cuts.length>=31)return toast('32 slices is the most');k.cuts.push(x);hold={c:k.cuts.length-1,x,moved:true}}draw()};
 cv.onpointermove=e=>{if(!hold)return;const x=at(e);if(hold.e==='a')k.a=Math.min(x,k.b-.05);else if(hold.e==='b')k.b=Math.max(x,k.a+.05);else if(hold.moved||Math.abs(x-hold.x)>raw.duration*.004){hold.moved=true;k.cuts[hold.c]=clamp(x,k.a+.02,k.b-.02)}draw()};
 cv.onpointerup=cv.onpointercancel=()=>{if(!hold)return;if(hold.c!=null&&!hold.moved)k.cuts.splice(hold.c,1);hold=null;done()};
 const B=(l,f,o={})=>el('button',{textContent:l,onclick:f,...o}),flag=(key,l)=>{const b=B(l,()=>{k[key]=!k[key];done()},{cls:'tog'});b.dataset.k=key;return b};
 const even=n=>()=>{k.cuts=Array.from({length:n-1},(_,i)=>k.a+(k.b-k.a)*(i+1)/n);done()};
 const hear=()=>{playingPart?.stop();const c=CLIP[id],s=ac.createBufferSource(),v=ac.createGain();s.buffer=c.b;s.playbackRate.value=2**(m.pitch/12);v.gain.value=c.pk*.6;s.connect(v);v.connect(eng.vol);s.start();playingPart=s};
 const place=()=>{const c=CLIP[id],rate=2**(m.pitch/12),d=gridDiv(),L=Math.min(8,Math.max(patLen(pat()),[1,2,4,8].find(n=>n*240/st.bpm>=c.b.duration/rate-.05)||8));if(L>patLen(pat()))$('gridbar').querySelector('select').value=L,$('gridbar').querySelector('select').onchange({target:{value:L}});
  const q=pat().n[id]={};c.parts.forEach(([from],i)=>{const s=Math.round(from/rate/S16()/d)*d;if(s<L*16)q[stepKey(s,i)]=1});all();toast('The slices are on the grid, in their original order')};
 const d=el('dialog',{cls:'wide cliped'},el('h2',{},t.name),el('p',{},'Drag Start and End to trim. Click the wave to cut it, click a cut again to remove it.'),cv,msg,
  el('div',{cls:'tools'},B('Play',hear,{cls:'solid'}),flag('norm','Full volume'),flag('rev','Backwards'),el('label',{},'Make it last',el('select',{onchange:e=>{k.fit=+e.target.value;done()}},...[[0,'its own length'],[.5,'half a bar'],[1,'1 bar'],[2,'2 bars'],[4,'4 bars'],[8,'8 bars']].map(([v,l])=>el('option',{value:v,textContent:l,selected:v===k.fit}))))),
  el('div',{cls:'tools'},el('b',{},'Chop'),B('At each word or hit',()=>{k.cuts=findHits(data,raw.sampleRate,k.a,k.b);done();if(!k.cuts.length)toast('No clear breaks found. Click the wave to cut it yourself.')}),B('4',even(4)),B('8',even(8)),B('16',even(16)),B('No cuts',()=>{k.cuts=[];done()}),B('Put slices on the grid',place)),
  el('div',{cls:'ends'},B('Done',()=>d.close(),{cls:'solid'})));
 d.onclose=()=>{playingPart?.stop();d.remove()};document.body.append(d);d.showModal();done();
}
