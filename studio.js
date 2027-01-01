'use strict';
// The bottom panel (notes, effects, movement over time, synth), the mixer, MIDI keyboards and exporting.
let tab='notes';
const pc=v=>Math.round(v*100)+'%';
function slider(l,min,max,step,v,fmt,on,help,reset){const o=el('output',{textContent:fmt(v)}),i=el('input',{type:'range',min,max,step,value:v,onpointerdown:snap,oninput:()=>{o.textContent=fmt(+i.value);on(+i.value)}});if(reset!=null){i.title='Double-click to reset';i.ondblclick=()=>{i.value=reset;i.oninput()}}return el('label',{},el('span',{},l,help?info(help):''),o,i)}
const device=(title,help,...kids)=>el('div',{cls:'device'},el('h3',{},title,help?info(help):''),el('div',{cls:'dials'},...kids));
function drawPanel(){
 const t=trackOf(cur)||TR[0];cur=t.id;const P=$('panel');P.style.setProperty('--c',tint(t));rolls=[];drawLane=null;if(Pad.on()){P.replaceChildren();Pad.edit();refreshCells();return Touch.fit()}if(classic()){drawClassicPanel(t,P);return Touch.fit()}
 const tabs=[['notes','Notes'],['fx','Effects'],['time','Over time'],...(t.kind==='synth'?[['synth','Shape the synth']]:[]),['mixer','Mixer']];if(!tabs.some(x=>x[0]===tab))tab='notes';
 const title=el('h2',{},el('i',{cls:'chip'}),t.name,info('about:'+(t.lib?'lib-'+t.lib:t.id)));title.querySelector('.i').dataset.name=t.name;
 const head=el('div',{cls:'ph'},tab==='mixer'?el('h2',{},'Mixer',info('mixer')):title,el('div',{cls:'seg'},...tabs.map(([k,l])=>el('button',{textContent:l,'aria-pressed':k===tab,onclick:()=>{tab=k;drawPanel()}}))),...Touch.room());
 P.replaceChildren(head);
 if(tab==='mixer')return drawMixer();
 if(tab==='notes'){
  head.append(el('button',{textContent:'Surprise me',onclick:()=>{surprise(t);drawPanel()}}),el('button',{textContent:'Clear',onclick:()=>clearNotes(t.id,st.sel)}),info('tools'));
  if(t.kind==='scale'||t.kind==='tone'||t.kind==='synth')head.append(el('label',{cls:'inline'},el('span',{},'Note rows',info('notes')),el('select',{onchange:e=>{mixOf(t.id).rows=e.target.value;drawPanel();keep()}},...[['easy','Simple'],['scale','Whole scale'],['all','Every note']].map(([v,l])=>el('option',{value:v,textContent:l,selected:mixOf(t.id).rows===v})))));
  if(sec().off?.includes(t.id))head.append(el('button',{textContent:'Off in this section. Turn on',onclick:()=>sectionOff(sec(),t.id)}));
  else if(Touch.on())head.append(el('button',{textContent:'Off here',title:'Silence this sound in this section only',onclick:()=>sectionOff(sec(),t.id)}));
 }
 if(t.custom)head.append(el('button',{textContent:'Edit and chop',cls:'solid',onclick:()=>editClip(t.id)}));
 if(t.custom||t.lib||t.kind==='synth')head.append(el('button',{textContent:'Rename',onclick:async()=>{const n=await askName('What should this sound be called?',t.name,'Rename');if(!n)return;snap();if(t.custom){custom.find(c=>c.id===t.id).name=n.slice(0,24);customChanged=true}else(t.lib?st.added:st.synths).find(s=>s.id===t.id).name=n.slice(0,24);all()}}));
 if(!Touch.on())head.append(el('button',{textContent:'Delete sound',title:'Or click its name and press the Delete key',onclick:()=>removeSound(t.id)}));
 if(tab==='notes')drawNotes(t,P);else if(tab==='fx')drawFx(t,P);else if(tab==='time')drawTime(t,P);else drawSynth(t,P);
 refreshCells();Touch.fit();
}
// ---------- notes, with loudness and length underneath ----------
let laneKind='loud',drawLane=null;
const LENS=[0,.25,.5,1,1.5,2,3,4,6,8,12,16,24,32];
function drawNotes(t,P){
 const list=rowsOf(t),R=el('div',{cls:'roll'});
 for(let r=list.length-1;r>=0;r--){const row=list[r],s=stepRow(t,row);rolls.push(s);const black=row.midi!=null&&[1,3,6,8,10].includes((row.midi+st.key+120)%12);R.append(el('div',{cls:'nr'+(black?' black':'')},el('button',{textContent:row.label,onclick:()=>{lastRow[t.id]=row.put;jam(t,row.put)}}),s.box))}
 const bars=el('div',{cls:'steps lane'}),cells=[];for(let i=0;i<cols();i++){const c=el('i',{},el('b'));c.dataset.s=i;cells.push(c);bars.append(c)}
 let pull=null;const val=c=>{const ks=within(t.id,c),q=pat().n[t.id];return ks.length?{ks,q}:null};
 const apply=e=>{const c=cells[clamp(Math.floor((e.clientX-bars.getBoundingClientRect().left)/bars.offsetWidth*cells.length),0,cells.length-1)],z=val(+c.dataset.s);if(!z)return;const r=bars.getBoundingClientRect(),y=clamp(1-(e.clientY-r.top-4)/(r.height-8),0,1);
  for(const k of z.ks)z.q[k]=laneKind==='loud'?pack(Math.max(.05,Math.round(y*20)/20),lenOf(z.q[k])):pack(loud(z.q[k]),LENS[Math.round(y*(LENS.length-1))]);refreshCells();keep()};
 bars.onpointerdown=e=>{snap();pull=true;bars.setPointerCapture(e.pointerId);apply(e)};bars.onpointermove=e=>pull&&apply(e);bars.onpointerup=bars.onpointercancel=()=>pull=null;
 drawLane=()=>cells.forEach((c,i)=>{const z=val(i);c.classList.toggle('has',!!z);if(!z)return c.title='';const k=z.ks[0],v=laneKind==='loud'?Math.max(...z.ks.map(k=>loud(z.q[k]))):LENS.findIndex(l=>l>=lenOf(z.q[k]))/(LENS.length-1);c.style.setProperty('--h',Math.max(.04,v)*100+'%');c.title=laneKind==='loud'?pc(v):lenOf(z.q[k])?lenOf(z.q[k])+' squares of 1/16':'Normal length'});
 const box=el('div',{cls:'nr lanerow'},el('div',{cls:'seg'},...[['loud','Loudness'],['len','Length']].map(([k,l])=>el('button',{textContent:l,'aria-pressed':k===laneKind,onclick:()=>{laneKind=k;drawPanel()}})),info('lane')),bars);
 const keepAt=P.dataset.at===t.id+mixOf(t.id).rows?+P.dataset.y:null,sc=el('div',{cls:'rollbox'},R);P.append(sc,classic()?'':box);P.dataset.at=t.id+mixOf(t.id).rows;
 sc.onscroll=()=>P.dataset.y=sc.scrollTop;sc.scrollTop=keepAt??(sc.scrollHeight-sc.clientHeight)/2;
}
function surprise(t){snap();const n=pat().n[t.id]={},R=Math.random,len=patLen(pat()),half=(s,r,v)=>{for(let x=s;x<len*16;x+=32)n[stepKey(x,r)]=v};
 if(t.id==='kick'){for(let s=0;s<32;s+=4)half(s,0,1);if(R()<.5)half([14,22,30][Math.floor(R()*3)],0,.5)}
 else if(t.kind==='hit'){const c=1+Math.floor(R()*4),off=[1,2,3,5,6,7,10,11,13,14,15,12];for(let i=0;i<c;i++){const s=off[Math.floor(R()*off.length)];half(s,0,R()<.3?.5:1);if(R()<.75)half(s+16,0,1)}}
 else if(t.kind==='chord'){half(0,0,1);half([16,16,14,22][Math.floor(R()*4)],0,1)}
 else if(t.kind==='slices'){for(let s=0;s<32;s+=[2,3,4,4,6][Math.floor(R()*5)])half(s,Math.floor(R()*t.rows.length),1)}
 else{let r=Math.floor(t.rows.length/2);for(let s=t.id==='bass'?2:0;s<32;s+=[2,3,3,4,5][Math.floor(R()*5)]){r=clamp(r+Math.floor(R()*5)-2,0,t.rows.length-1);half(s,t.id==='bass'&&R()<.7?0:r,R()<.25?.5:1)}}keep()}
// ---------- effects ----------
// The sound's volume again, for touch screens too narrow to show it on the row.
const rowVolume=t=>{const l=slider('Volume',0,120,1,mixOf(t.id).vol,v=>v,v=>{mixOf(t.id).vol=v;mixed();syncMix(t.id)},null,80);l.querySelector('input').setAttribute('aria-label','Sound volume');return l};
function drawFx(t,P){const m=mixOf(t.id),dB=v=>(v>0?'+':'')+v,set=k=>v=>{m[k]=v;mixed()};
 const pitch=slider('Pitch',-12,12,1,m.pitch,dB,v=>{m.pitch=v;if(t.custom){clearTimeout(refit);refit=setTimeout(()=>prepClip(t.id),150)}keep()},'pitch',0),extra=[pitch];
 if(t.len)extra.push(slider('Length',1,t.id==='pad'?32:16,1,m.len,v=>v+' steps',v=>{m.len=v;keep()},'length',t.len));
 const box=el('div',{cls:'devices'},device('Notes',null,...extra),
  device('Filter and tone','tone',slider('Filter',0,100,1,m.cut,v=>v>=100?'Open':v+'%',set('cut'),null,100),slider('Low',-18,12,1,m.lo,dB,set('lo'),null,0),slider('Middle',-18,12,1,m.mid,dB,set('mid'),null,0),slider('High',-18,12,1,m.hi,dB,set('hi'),null,0)),
  device('Punch','punch',slider('Squeeze',0,1,.01,m.comp,pc,set('comp'),null,0),slider('Dirt',0,1,.01,m.drive,pc,set('drive'),null,0)),
  device('Room',null,Touch.on()?rowVolume(t):'',slider('Space',0,1,.01,m.rev,pc,set('rev'),'space',t.rev),slider('Echo',0,1,.01,m.dly,pc,set('dly'),'echo',t.dly),slider('Left / right',-1,1,.05,m.pan,panText,set('pan'),'pan',t.pan)));
 if(t.id==='kick')box.append(device('Pumping','pump',slider('Amount',0,100,1,st.pump??80,v=>v+'%',v=>{st.pump=v;keep()},null,80)));
 if(t.custom)box.append(device('How it plays','how',el('button',{cls:'tog',textContent:'One at a time','aria-pressed':!!m.mono,onclick:e=>{m.mono=!m.mono;e.target.setAttribute('aria-pressed',m.mono);keep()}}),el('button',{cls:'tog',textContent:'Follow Bloom and the kick','aria-pressed':m.bus==='music',onclick:e=>{m.bus=m.bus==='music'?'dry':'music';e.target.setAttribute('aria-pressed',m.bus==='music');mixed()}})));
 P.append(box);
}
// ---------- movement over time ----------
let moveKind='vol';
function drawTime(t,P){const s=sec(),kinds=[['vol','Volume'],['cut','Filter'],['rev','Space'],['dly','Echo'],['pan','Left / right'],['bloom','Bloom, whole board']],key=moveKind==='bloom'?'bloom':t.id+'.'+moveKind,A=()=>s.auto?.[key]||[];
 const put=p=>{s.auto=s.auto||{};if(p?.length)s.auto[key]=p.sort((a,b)=>a[0]-b[0]);else delete s.auto[key];if(!Object.keys(s.auto).length)delete s.auto;if(eng)applyMix(eng);draw();drawTop();keep()};
 const W=1200,H=130,cv=el('canvas',{width:W*2,height:H*2,cls:'auto','aria-label':'Movement over this section'}),g=cv.getContext('2d');g.scale(2,2);let hold=null;
 const Y=v=>H-12-v*(H-24),dropPoint=async p=>{if(!A().includes(p)||!await askDelete('Delete this point?'))return;snap();put(A().filter(x=>x!==p));picked=null},draw=()=>{g.clearRect(0,0,W,H);for(let b=0;b<=s.bars;b++){g.fillStyle=b%4?'#3d3d3f':'#59595c';g.fillRect(b/s.bars*W,0,1,H);if(b<s.bars&&(s.bars<=16||b%4===0)){g.fillStyle='#a8a8a6';g.font='11px "Avenir Next",sans-serif';g.fillText('Bar '+(b+1),b/s.bars*W+5,13)}}
  const p=A(),col=moveKind==='bloom'?'#f7d154':t.col;if(!p.length){g.fillStyle='#a8a8a6';g.font='15px "Avenir Next",sans-serif';g.textAlign='center';g.fillText('Click to add points, or pick a shape above',W/2,H/2+6);g.textAlign='left';return}
  g.strokeStyle=col;g.lineWidth=2.5;g.beginPath();g.moveTo(0,Y(p[0][1]));p.forEach(([x,y])=>g.lineTo(x*W,Y(y)));g.lineTo(W,Y(p.at(-1)[1]));g.stroke();g.lineTo(W,H);g.lineTo(0,H);g.fillStyle=col+'33';g.fill();p.forEach(([x,y])=>{g.fillStyle=col;g.beginPath();g.arc(clamp(x*W,6,W-6),Y(y),6,0,7);g.fill()});const s1=picked?.kind==='point'&&A().includes(picked.p)&&picked.p;if(s1){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(clamp(s1[0]*W,7,W-7),Y(s1[1]),8,0,7);g.stroke()}};
 const at=e=>{const r=cv.getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width,0,1),clamp(1-((e.clientY-r.top)/r.height*H-12)/(H-24),0,1)]},near=([x,y])=>{const r=cv.getBoundingClientRect();return A().findIndex(p=>Math.hypot((p[0]-x)*r.width,(p[1]-y)*r.height)<Touch.near(14))};
 cv.onpointerdown=e=>{const q=at(e),i=near(q);if(e.button===2||e.ctrlKey){if(i>=0)dropPoint(A()[i]);return}snap();cv.setPointerCapture(e.pointerId);if(i>=0)hold=A()[i];else{const snapX=Math.round(q[0]*s.bars*4)/(s.bars*4);hold=[snapX,q[1]];put([...A(),hold])}const mine=hold;picked={kind:'point',p:mine,remove:()=>dropPoint(mine)};markPicked();draw()};
 cv.onpointermove=e=>{if(!hold)return;const q=at(e);hold[0]=Math.round(q[0]*s.bars*4)/(s.bars*4);hold[1]=q[1];put(A().slice())};cv.onpointerup=cv.onpointercancel=()=>hold=null;
 cv.ondblclick=e=>{const i=near(at(e));if(i>=0)dropPoint(A()[i])};cv.oncontextmenu=e=>e.preventDefault();
 const B=(l,p)=>el('button',{textContent:l,onclick:()=>{snap();put(p)}});
 P.append(el('div',{cls:'tools'},el('label',{cls:'inline'},el('span',{},'What moves',info('time')),el('select',{onchange:e=>{moveKind=e.target.value;drawPanel()}},...kinds.map(([v,l])=>el('option',{value:v,textContent:l+(s.auto?.[v==='bloom'?v:t.id+'.'+v]?' (moving)':''),selected:v===moveKind})))),
  B('Rise',[[0,.1],[1,1]]),B('Fall',[[0,1],[1,.1]]),B('Up and down',[[0,.2],[.5,1],[1,.2]]),B('Drop at the end',[[0,1],[.875,1],[.875,0],[1,0]]),el('button',{textContent:'Delete movement',disabled:!A().length,onclick:async()=>{if(!await askDelete('Delete this movement?'))return;snap();put(null);drawPanel()}}),el('span',{cls:'hint',textContent:'Applies to "'+pat().name+'", section '+(st.sel+1)+'. Click a point and press Delete to remove it.'})),cv);draw();
}
// ---------- synth ----------
const SYN={wave:'sawtooth',width:.4,sub:0,cut:.55,reso:.1,env:.3,att:.01,dec:.3,sus:.6,rel:.25};
const SOUNDS={'Warm lead':{},'Pluck':{wave:'sawtooth',width:.3,cut:.3,env:.6,att:.003,dec:.18,sus:0,rel:.2,reso:.15},'Deep bass':{wave:'square',width:0,sub:.7,cut:.22,env:.25,att:.004,dec:.25,sus:.7,rel:.08,reso:.1},'Organ':{wave:'sine',width:.1,sub:.5,cut:.9,env:0,att:.01,dec:.1,sus:1,rel:.1,reso:0},'Strings':{wave:'sawtooth',width:.9,cut:.45,env:.1,att:.5,dec:.5,sus:.8,rel:.9,reso:0},'House stab':{wave:'sawtooth',width:.6,cut:.4,env:.45,att:.003,dec:.25,sus:.1,rel:.15,reso:.25}};
$('addSynth').onclick=()=>{snap();st.synths=st.synths||[];const s={id:'sy'+Date.now(),name:'Synth '+(st.synths.length+1),...SYN};st.synths.push(s);cur=s.id;tab='synth';all();jam(trackOf(s.id),4)};
function drawSynth(t,P){const S=st.synths.find(s=>s.id===t.id),sec2=v=>v<1?Math.round(v*1000)+' ms':v.toFixed(1)+' s',set=k=>v=>{S[k]=v;keep()},sl=(l,k,max,f=pc)=>slider(l,0,max,max/200,S[k],f,set(k));let soon;
 const hear=()=>{clearTimeout(soon);soon=setTimeout(()=>{if(!playing)jam(t,4)},120)};
 const box=el('div',{cls:'devices',onchange:hear},device('Start from',null,...Object.keys(SOUNDS).map(n=>el('button',{textContent:n,onclick:()=>{snap();Object.assign(S,SYN,SOUNDS[n]);drawPanel();keep();hear()}}))),
  device('Wave','wave',el('div',{cls:'seg'},...[['sine','Smooth'],['triangle','Soft'],['sawtooth','Bright'],['square','Hollow']].map(([w,l])=>el('button',{textContent:l,'aria-pressed':S.wave===w,onclick:()=>{snap();S.wave=w;drawPanel();keep();hear()}}))),sl('Width','width',1),sl('Deep layer','sub',1)),
  device('Filter','synfilter',sl('Open','cut',1),sl('Ring','reso',1),sl('Sweep','env',1)),
  device('Shape','adsr',sl('Fade in','att',2,sec2),sl('Fall','dec',2,sec2),sl('Hold level','sus',1),sl('Fade out','rel',3,sec2)));
 P.append(box)}
// ---------- mixer ----------
function drawMixer(){const P=$('panel');P.querySelector('.mixer')?.remove();const solo=TR.some(t=>mixOf(t.id).solo);
 const strip=(name,col,id,v,max,on,...more)=>{const f=el('input',{type:'range',cls:'fader',min:0,max,value:v,'aria-label':name+' volume',oninput:()=>{o.textContent=f.value;on(+f.value)},onpointerdown:snap}),o=el('output',{textContent:v}),mt=el('i',{cls:'meter tall'});mt.dataset.id=id;return el('div',{cls:'strip',style:'--c:'+col},el('button',{cls:'name',textContent:name,title:name,onclick:()=>{if(id!=='main'){tab='fx';cur='';select(id);pick({kind:'sound',id})}}}),el('div',{cls:'fad'},f,mt,el('div',{cls:'scale'},...['0','12','24','36','48'].map(x=>el('span',{textContent:x})))),o,...more)};
 P.append(el('div',{cls:'mixer'},...TR.map(t=>{const m=mixOf(t.id),s=strip(t.name,t.col,t.id,m.vol,120,v=>{m.vol=v;mixed()},numbox(t.name+' left or right',-1,1,.05,m.pan,t.pan,panText,v=>{m.pan=v;mixed()}),numbox(t.name+' space',0,1,.01,m.rev,t.rev,v=>'Sp '+Math.round(v*100),v=>{m.rev=v;mixed()}),numbox(t.name+' echo',0,1,.01,m.dly,t.dly,v=>'Ec '+Math.round(v*100),v=>{m.dly=v;mixed()}),el('div',{cls:'two'},toggle(t,'mute',String(TR.indexOf(t)+1),'Turn on or off'),toggle(t,'solo','S','Solo')));s.classList.toggle('off',m.mute||solo&&!m.solo);return s}),
  strip('Main','#f4f4f2','main',st.vol,100,v=>{st.vol=v;drawTop();if(eng)applyMix(eng);keep()})));Touch.fit();
}
// Keep the track list's volume boxes right after using the mixer.
$('panel').addEventListener('change',e=>{if(tab==='mixer'||tab==='fx')for(const r of $('grid').querySelectorAll('.track')){const t=trackOf(r.dataset.id);r.querySelector('.ctl').replaceWith(controls(t))}});
$('grid').addEventListener('change',()=>{if(tab==='mixer')drawMixer();else if(tab==='fx')drawPanel()});
// ---------- MIDI keyboards ----------
const down={};
function midiIn(e){const[a,n,v]=e.data,kind=a&240;if(document.body.classList.contains('athome'))return;
 if(kind===144&&v){let t,row=0;if((a&15)===9){t=TR[n-36];if(!t)return}else{t=trackOf(cur);if(t.kind==='hit'||t.kind==='chord')row=0;else if(t.kind==='slices')row=((n-60)%t.rows.length+t.rows.length)%t.rows.length;else row='n'+(n-st.key)}
  const key=a+'.'+n,h=down[key]={};jam(t,row,Math.max(.05,Math.round(v/127*20)/20),true).then(f=>h.up?f?.():h.f=f)}
 else if(kind===128||kind===144){const h=down[(144|a&15)+'.'+n];if(h){h.up=true;h.f?.()}}}
let midiOn=null;
if(!navigator.requestMIDIAccess)$('midi').classList.add('no');
$('midi').onclick=async()=>{if(!navigator.requestMIDIAccess)return toast('MIDI keyboards work in Chrome or Edge, not in the Mac app. Your computer keys A to L work here.');
 try{midiOn=await navigator.requestMIDIAccess()}catch(e){return toast('MIDI was not allowed. Click again to retry.')}
 const hook=()=>{const ins=[...midiOn.inputs.values()];ins.forEach(i=>i.onmidimessage=midiIn);$('midi').setAttribute('aria-pressed',ins.length>0);return ins};midiOn.onstatechange=hook;const ins=hook();toast(ins.length?'Ready: '+ins.map(i=>i.name).join(', '):'No MIDI keyboard found. Plug one in and it will connect.')};
// ---------- export ----------
async function render(only){layout();const n=st.mode==='song'?bars.length:Math.max(patLen(pat()),sec().auto?sec().bars:4*Math.ceil(Math.min(sec().bars,16)/4)),len=n*16*S16()+3.5,c=new OfflineAudioContext(2,Math.ceil(len*48000),48000),e=makeEngine(c,!!only);e.stem=!!only;e.only=only;applyMix(e,0);e.flt.frequency.value=bloomHz(st.song[barAt(0).i].bloom);const bar=b=>{for(let p=b*16;p<(b+1)*16;p++)playStep(e,p,.02+p*S16())};
 // hand over one bar at a time: far fewer sounds are waiting at once, so export is much faster
 if(c.suspend){bar(0);for(let b=1;b<n;b++)c.suspend(b*16*S16()-.1).then(()=>{bar(b);c.resume()})}else for(let b=0;b<n;b++)bar(b);return c.startRendering()}
function wav(b,gain){const n=b.length,L=b.getChannelData(0),R=b.getChannelData(1),o=new DataView(new ArrayBuffer(44+n*4)),W=(p,s)=>[...s].forEach((c,i)=>o.setUint8(p+i,c.charCodeAt(0)));let pk=0;for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(L[i]),Math.abs(R[i]));const g=gain||(pk>0?.89/pk:1);
 W(0,'RIFF');o.setUint32(4,36+n*4,true);W(8,'WAVEfmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,2,true);o.setUint32(24,b.sampleRate,true);o.setUint32(28,b.sampleRate*4,true);o.setUint16(32,4,true);o.setUint16(34,16,true);W(36,'data');o.setUint32(40,n*4,true);
 for(let i=0;i<n;i++){const f=Math.min(1,(n-i)/24000);o.setInt16(44+i*4,clamp(L[i]*g*f,-1,1)*32767,true);o.setInt16(46+i*4,clamp(R[i]*g*f,-1,1)*32767,true)}return new Blob([o],{type:'audio/wav'})}
const save=async(blob,name,msg)=>{if(native)return native.postMessage({type:'save',name,data:(await fileURL(blob)).split(',')[1]});toast(msg);const a=el('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
// Packs files into one ZIP without compressing them.
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c}return t})();
async function zip(files){const parts=[],dir=[];let at=0;for(const[name,blob]of files){const d=new Uint8Array(await blob.arrayBuffer()),n=new TextEncoder().encode(name);let c=-1;for(let i=0;i<d.length;i++)c=CRC[(c^d[i])&255]^c>>>8;c=~c>>>0;
  const head=(sig,extra)=>{const v=new DataView(new ArrayBuffer(extra?46:30));let p=0;const u2=x=>{v.setUint16(p,x,true);p+=2},u4=x=>{v.setUint32(p,x,true);p+=4};u4(sig);if(extra)u2(20);u2(20);u2(2048);u2(0);u2(0);u2(33);u4(c);u4(d.length);u4(d.length);u2(n.length);u2(0);if(extra){u2(0);u2(0);u2(0);u4(0);u4(at)}return v.buffer};
  dir.push(head(0x02014b50,true),n);parts.push(head(0x04034b50),n,blob);at+=30+n.length+d.length}
 const size=dir.reduce((a,b)=>a+b.byteLength,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,at,true);return new Blob([...parts,...dir,e.buffer],{type:'application/zip'})}
let folderReady=null;window.nativeFolder=ok=>{folderReady?.(ok);folderReady=null};
// Sounds that would actually be heard, for separate files.
function heard(){const solo=TR.some(t=>mixOf(t.id).solo),secs=st.mode==='song'?st.song:[sec()];return TR.filter(t=>{const m=mixOf(t.id);return!m.mute&&(!solo||m.solo)&&secs.some(s=>!s.off?.includes(t.id)&&Object.keys(st.pats[s.pat].n[t.id]||{}).length)})}
async function exportParts(say){const list=heard(),files=[],base=fileName();if(!list.length)return toast('There is nothing to export yet');
 if(native){const p=new Promise(r=>folderReady=r);native.postMessage({type:'folder',name:base+' parts'});if(!await p)return}
 for(const[i,t]of list.entries()){say(`${i+1} of ${list.length}: ${t.name}`);const name=String(i+1).padStart(2,'0')+' '+t.name.replace(/[^\w -]/g,'')+'.wav',b=wav(await render(t.id),1);if(native)native.postMessage({type:'saveIn',name,data:(await fileURL(b)).split(',')[1]});else files.push([name,b])}
 if(native)toast('Saved '+list.length+' files');else await save(await zip(files),base+' parts.zip','Saved '+list.length+' sounds to your Downloads folder')}
const fileName=()=>($('boardName').value||'My music').replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'My music';
$('export').onclick=()=>{let as='one';const radio=(name,v,l,on,sub)=>el('label',{cls:'check'},el('input',{type:'radio',name,checked:on,onchange:()=>{if(name==='as')as=v;else{stop();st.mode=v;drawTop();keep()}}}),el('span',{},l,sub?el('small',{textContent:sub}):''));const say=el('span',{cls:'hint',role:'status'}),go=el('button',{cls:'solid',textContent:'Export'}),no=el('button',{textContent:'Cancel',onclick:()=>d.close()});let busy=false;
 const d=el('dialog',{cls:'wide'},el('h2',{},'Export'),el('fieldset',{},el('legend',{},'What'),radio('what','song','Whole song',st.mode==='song'),radio('what','loop','Only this section',st.mode==='loop')),el('fieldset',{},el('legend',{},'As'),radio('as','one','One music file',true,'A WAV to share or put in a video'),radio('as','parts','Each sound in its own file',false,'For mixing in GarageBand, Logic or Ableton')),el('div',{cls:'ends'},say,no,go));
 go.onclick=async()=>{busy=go.disabled=no.disabled=true;d.querySelectorAll('input').forEach(i=>i.disabled=true);say.textContent='Working…';try{await boot();custom.forEach(c=>prepClip(c.id));if(as==='one')await save(wav(await render()),fileName()+(st.mode==='song'?'':' loop')+'.wav','Saved to your Downloads folder');else await exportParts(x=>say.textContent=x)}catch(x){console.error(x);toast('Export failed. Try again, or use a shorter song.')}busy=false;d.close()};
 d.oncancel=e=>{if(busy)e.preventDefault()};d.onclose=()=>d.remove();document.body.append(d);d.showModal()};
