'use strict';
// Settings, and the two looks. "classic" is the first version of the board, "studio" has every tool.
// Both show the same boards and play the same music. The choices here are kept with the boards, as "settings".
const LOOKS={classic:['Classic','The original green board. Simple, with just the main controls.'],studio:['Studio','Every tool: timeline, mixer, effects, synths, voice recording and movement.']};
const lookNow=()=>classic()?'classic':'studio';
function useLook(k){document.body.classList.toggle('classic',k!=='studio');view='beats';tab='notes';page=0;shown=-1;
 if(classic()&&metro)$('metro').click();Pad.sync();
 if(document.body.classList.contains('athome'))return drawHome();drag=null;picked=null;all()}
let prefs={};const savePrefs=async p=>{Object.assign(prefs,p);try{await store.put('settings',prefs)}catch(e){console.error(e);toast('This choice could not be saved')}};
async function loadLook(){try{prefs=await store.get('settings')||{}}catch(e){console.error(e)}document.body.classList.toggle('classic',prefs.look!=='studio');Touch.use(prefs.touch??Touch.device);Pad.sync();Keys.show(prefs.keys??!Touch.on())}
const MINI=[['drum',[1,0,1,0,1,0,1,0]],['rare',[0,1,0,0,0,1,0,0]],['note',[0,0,1,0,1,0,0,1]],['chord',[1,0,0,0,1,0,0,0]]];
function openSettings(){if(document.querySelector('dialog'))return;
 const row=el('div',{cls:'looks',role:'group','aria-label':'Look'}),draw=()=>row.replaceChildren(...Object.entries(LOOKS).map(([k,[name,text]])=>el('button',{cls:'lookcard','aria-pressed':k===lookNow(),onclick:async()=>{if(k===lookNow())return;await useLook(k);draw();row.querySelector('[aria-pressed=true]').focus();savePrefs({look:k})}},
  el('span',{cls:'mini '+k,'aria-hidden':'true'},...MINI.map(([c,a])=>el('span',{cls:c},el('b'),...a.map(x=>el('i',{cls:x?'on':''}))))),el('b',{textContent:name}),el('span',{textContent:text}))));
 const d=el('dialog',{cls:'settings'},el('h2',{},'Settings'),el('p',{},'Choose how your board looks. Your music stays the same, and you can switch any time.'),row,el('label',{cls:'keyset'},el('input',{type:'checkbox',checked:Keys.shown(),onchange:e=>{Keys.show(e.target.checked);savePrefs({keys:e.target.checked})}}),'Show the laptop keyboard at the bottom'),el('label',{cls:'keyset'},el('input',{type:'checkbox',checked:Touch.on(),onchange:async e=>{const v=e.target.checked;Touch.use(v);savePrefs({touch:v});await useLook(lookNow());draw()}}),'Large controls for touch'),Touch.on()&&classic()&&open?el('button',{textContent:'Start over with the original song',onclick:()=>{d.close();setTimeout(()=>$('startOver').click(),120)}}):'',el('div',{},el('button',{cls:'solid',textContent:'Done',onclick:()=>d.close()})));
 d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};draw();document.body.append(d);d.showModal()}
$('settings').onclick=openSettings;$('explain').onclick=()=>Touch.explain();
// ---------- the sound panel in the Classic look ----------
function drawClassicPanel(t,P){const m=mixOf(t.id),set=k=>v=>{m[k]=v;mixed()},h=el('h2',{},t.name,info('about:'+(t.lib?'lib-'+t.lib:t.id)));h.querySelector('.i').dataset.name=t.name;
 const head=el('div',{cls:'ph'},h,Touch.on()?rowVolume(t):'',slider('Space',0,1,.01,m.rev,pc,set('rev'),'space',t.rev),slider('Echo',0,1,.01,m.dly,pc,set('dly'),'echo',t.dly),slider('Left / right',-1,1,.05,m.pan,v=>v?Math.round(Math.abs(v)*100)+(v<0?' L':' R'):'Center',set('pan'),'pan',t.pan),
  slider('Pitch',-12,12,1,m.pitch,v=>(v>0?'+':'')+v,v=>{m.pitch=v;if(t.custom){clearTimeout(refit);refit=setTimeout(()=>prepClip(t.id),150)}keep()},'pitch',0));
 if(t.len)head.append(slider('Length',1,t.id==='pad'?32:16,1,m.len,v=>v+' steps',v=>{m.len=v;keep()},'length',t.len));
 head.append(el('button',{textContent:'Surprise me',onclick:()=>{surprise(t);drawPanel()}}),el('button',{textContent:'Clear',onclick:()=>clearNotes(t.id,st.sel)}),Touch.on()?'':el('button',{textContent:'Delete sound',title:'Or click its name and press the Delete key',onclick:()=>removeSound(t.id)}),...Touch.room(),info('tools'));
 if(sec().off?.includes(t.id))head.append(el('button',{textContent:'Off in this section. Turn on',onclick:()=>sectionOff(sec(),t.id)}));
 if(t.rows)head.append(el('span',{cls:'hint'},'Note rows',info('notesC')));
 P.replaceChildren(head);if(t.rows)drawNotes(t,P);refreshCells()}
$('startOver').onclick=async()=>{if(await ask('Replace everything on this board with the original song? You can undo this.','Start over')){snap();stop();st=starter();picked=null;syncCustom();all()}};
