'use strict';
// Everything for fingers. Loaded before app.js, so its listeners come first.
// body.touch turns on the large layout in touch.css. It is on by itself on tablets and phones, and can be changed in Settings.
const Touch=(()=>{
// An iPad with a trackpad says it has a mouse, and calls itself a Mac, but it is the only "Mac" with a touch screen.
const device=matchMedia('(pointer:coarse)').matches||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1,on=()=>document.body.classList.contains('touch');
const TOOLS={beat:['Add','Tap to add or remove a beat'],soft:['Soft','Tap for a softer beat'],long:['Long','Drag sideways over the note rows to make a note longer'],pick:['Select','Drag a box around beats, then press Delete']};
let tool='beat',wait=null;
// ---------- no zooming or selecting with fingers ----------
if(device||navigator.maxTouchPoints>1){const no=e=>e.preventDefault(),hard={passive:false};
 for(const t of['gesturestart','gesturechange','gestureend'])document.addEventListener(t,no,hard);
 for(const t of['touchstart','touchmove'])document.addEventListener(t,e=>{if(e.touches.length>1&&e.cancelable&&!e.target.closest?.('#kbd,#grid .name,.nr>button'))e.preventDefault()},hard);
 // The board itself never moves. Only lists in popups and on the homepage may scroll.
 document.addEventListener('touchmove',e=>{if(e.cancelable&&(e.scale&&e.scale!==1||on()&&!e.target.closest?.('dialog,#home,input')))e.preventDefault()},hard);
 // After typing a name, put the page back where the on-screen keyboard pushed it from.
 addEventListener('focusout',()=>setTimeout(()=>scrollTo(0,0),50));
 document.addEventListener('dblclick',e=>{if(!e.target.closest?.('input[type=text]'))e.preventDefault()});
 document.addEventListener('selectstart',e=>{if(!e.target.closest?.('input[type=text],.guide'))e.preventDefault()});
 document.addEventListener('contextmenu',e=>{if(!e.target.closest?.('input[type=text]'))e.preventDefault()})}
// ---------- squares ----------
// Wait and see what the finger does: a tap or a sideways drag edits, a swipe up or down turns to the next rows.
const again=(at,e)=>at.dispatchEvent(Object.assign(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId,isPrimary:true,button:tool==='soft'?2:0,shiftKey:tool==='long',metaKey:tool==='pick'}),{ready:true}));
addEventListener('pointerdown',e=>{if(!e.ready&&Pad.finger(e))return;if(e.ready||!on()||e.pointerType==='mouse'&&tool==='beat'||e.button)return;
 const box=e.target.closest?.('.steps:not(.lane)');if(!box||!box.closest('.track,.roll,.edit')||!e.target.closest('i')&&tool!=='pick')return;e.stopImmediatePropagation();
 if(!e.isPrimary)return;if(tool==='pick'){e.preventDefault();return again(e.target,e)}wait={at:e.target,clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId}},true);
addEventListener('pointermove',e=>{if(!wait||e.pointerId!==wait.pointerId)return;const x=Math.abs(e.clientX-wait.clientX),y=Math.abs(e.clientY-wait.clientY);if(x>9&&x>y){const w=wait;wait=null;again(w.at,w)}else if(Pad.on()&&y>9){wait=null;Pad.swipe(e)}else if(y>40){const roll=wait.at.closest('.roll'),d=e.clientY<wait.clientY?1:-1;wait=null;turn(roll?'notes':'rows',d)}},true);
addEventListener('pointerup',e=>{if(!wait||e.pointerId!==wait.pointerId)return;const w=wait;wait=null;if(Math.abs(e.clientY-w.clientY)<15)again(w.at,w)},true);
addEventListener('pointercancel',()=>wait=null,true);
// ---------- sound on iPad ----------
// Play through the speaker even in silent mode, and wake the sound up again after a call or another app.
const session=type=>{try{if(navigator.audioSession)navigator.audioSession.type=type}catch(e){}};session('playback');
for(const t of['pointerup','touchend','click'])addEventListener(t,()=>{if(ac&&ac.state!=='running')ac.resume().catch(()=>{})},true);
// ---------- fitting the screen ----------
// Nothing on the board scrolls. fit() counts how many rows there is room for and shows that many; the page buttons show the rest.
const ROW=48,at={rows:0,notes:{},mix:0},show={rows:1,notes:0,mix:1};let size=0,shownFor='',busy=false;
const noteKey=()=>cur+mixOf(cur).rows,board=()=>on()&&!document.body.classList.contains('athome');
const say=(id,from,n,all,name)=>{const p=$(id);if(!p)return;p.hidden=n>=all||!n;p.querySelector('span').textContent=`${name} ${from+1}–${Math.min(all,from+n)} of ${all}`;const[a,b]=p.querySelectorAll('button');a.disabled=from<=0;b.disabled=from+n>=all};
function fit(){if(!board()||busy)return;if(Pad.on())return Pad.fit();busy=true;try{const C=document.body.classList;C.remove('tight');
 const main=document.querySelector('main'),P=$('panel'),top=$('grid').querySelector('.top'),notes=[...P.querySelectorAll('.roll .nr')],strips=[...P.querySelectorAll('.strip')],rows=[...$('grid').querySelectorAll('.row.track')],free=()=>main.clientHeight-top.offsetHeight-14;
 // With the keyboard picture open on a short screen, the panel makes way, and if that is not enough the picture does.
 if(Keys.shown()&&free()<ROW+(notes.length?2*ROW:0)){C.add('tight');if(free()<ROW){C.remove('tight');Keys.show(false);toast('This screen is too short for the keyboard picture. Turn the iPad upright to use it')}}
 const hide=(list,from,n)=>list.forEach((e,i)=>e.classList.toggle('offpage',i<from||i>=from+n));
 if(strips.length){const n=Math.max(1,Math.floor((P.clientWidth-32)/107)-1),all=strips.length-1;show.mix=n;at.mix=clamp(at.mix,0,Math.max(0,all-n));hide(strips.slice(0,-1),at.mix,n);say('notePager',at.mix,n,all,'Sounds')}
 else if(notes.length){hide(notes,0,0);say('notePager',0,1,99,'Notes');const R=Math.max(2,Math.floor(free()/ROW)),all=notes.length;let n=size<0?0:size>0?R-1:Math.max(2,Math.floor(R/2));if(size>=0)n=Math.min(all,R-1,Math.max(n,R-rows.length));
  const k=noteKey();if(at.notes[k]==null)at.notes[k]=Math.round((all-n)/2);at.notes[k]=clamp(at.notes[k],0,all-n);show.notes=n;hide(notes,at.notes[k],n);say('notePager',at.notes[k],n,all,'Notes')}
 else say('notePager',0,1,1,'');
 const n=Math.max(0,Math.floor(free()/ROW)),all=rows.length;show.rows=Math.max(1,n);
 const i=TR.findIndex(t=>t.id===cur);if(shownFor!==cur){shownFor=cur;if(i<at.rows)at.rows=i;else if(i>=at.rows+n)at.rows=i-n+1}
 at.rows=clamp(at.rows,0,Math.max(0,all-n));hide(rows,at.rows,n);say('rowPager',at.rows,n,all,'Sounds');
 $('grid').style.setProperty('--rowh',n?Math.min(58,Math.floor(free()/Math.min(n,all)))-2+'px':'46px')}finally{busy=false}}
function turn(what,d){if(what==='notes'&&document.querySelector('.strip'))what='mix';if(what==='notes')at.notes[noteKey()]=(at.notes[noteKey()]||0)+d*Math.max(1,show.notes-1);else at[what]+=d*Math.max(1,show[what]-(what==='rows'&&show.rows>2?1:0));closeTip();fit()}
// Used by the laptop keys, so the square they are on is always in view.
function reveal(r){if(!board())return;if(Pad.on())return Pad.reveal(r);if(r==null)return;const k=noteKey(),i=rolls.length-1-r;if(i<at.notes[k])at.notes[k]=i;else if(i>=at.notes[k]+show.notes)at.notes[k]=i-show.notes+1;fit()}
addEventListener('resize',()=>{if(board()){page=0;drawGrid();drawPanel()}});
// Squares per page: as many bars as fit with squares of at least 45.
const bars=()=>{if(Pad.on())return Pad.bars();const room=innerWidth-32-(innerWidth>1130?322:200)-5;for(const b of[1,.5])if(Math.round(b*16/gridDiv())*47<=room)return b;return .25};
// ---------- the extra buttons ----------
const pager=(id,what)=>el('div',{cls:'seg pager',id,hidden:true},el('button',{textContent:what==='rows'?'▲':'◂','aria-label':'Previous',onclick:()=>turn(what,-1)}),el('span'),el('button',{textContent:what==='rows'?'▼':'▸','aria-label':'Next',onclick:()=>turn(what,1)}));
function tools(){if(!on())return[];
 return[...(view==='beats'?[el('div',{cls:'seg tools-seg',role:'group','aria-label':'What a tap does'},...Object.entries(TOOLS).map(([k,[l,say]])=>el('button',{textContent:l,title:say,'aria-pressed':k===tool,onclick:()=>{setTool(k);drawGridbar();toast(say)}})))]:[]),
  el('button',{id:'pickedDelete',textContent:'Delete',title:'Delete what you tapped last: a sound, a section or the selected beats',onclick:deletePicked}),
  el('button',{textContent:'+ Sound',title:'Add a sound',cls:'addb',onclick:()=>$('addSound').click()}),...(Pad.on()?[]:[pager('rowPager','rows')])]}
function setTool(k){tool=k;document.body.dataset.tool=k}
const resize=d=>{size=clamp(size+d,-1,1);document.body.classList.toggle('lowpanel',size<0);drawPanel()};
const room=()=>on()?[pager('notePager','notes'),el('div',{cls:'seg room'},el('button',{textContent:'−',title:'Less room for this panel','aria-label':'Less room for this panel',disabled:size<0,onclick:()=>resize(-1)}),el('button',{textContent:'+',title:'More room for this panel','aria-label':'More room for this panel',disabled:size>0,onclick:()=>resize(1)}))]:[];
// ---------- Explain: the next thing you tap is explained, not pressed ----------
const asking=()=>document.body.classList.contains('explain');
function explain(v=!asking()){document.body.classList.toggle('explain',v);$('explain').setAttribute('aria-pressed',v);closeTip();if(v)toast('Tap anything to read what it does. '+(Pad.on()?'Tap the menu button':'Tap Explain again')+' to stop')}
const STOP='.bar,.inspect,.ph,.side,.ctl,.under,.devices,.seg,main,section,body';
function about(t){const k=t.closest('[data-ask]');if(k)return[k.dataset.ask,k.dataset.askName];if(t.closest('#mix,#mixTop'))return['mix'];if(Pad.on()){const b=t.closest('button,select'),h={key:'key',play:'play',mLoop:'mode',mSong:'mode',rec:'rec',asTemplate:'file',save:'file',export:'file',addSound:'add'}[b?.id]||(b?.matches('.addb')&&b.closest('#dock')?'add':'');if(h)return[h];if(b?.matches('#undo,#redo'))return null}if(t.closest('.sidescroll,#zoomFit'))return['touch'];const c=t.closest('.steps i,.lane,.track .name,.t,.nb,.ctl input,.card,.nr>button,.tools-seg,.pager,.room,.clip,#pickedDelete');
 if(c){if(c.matches('.track .name')){const s=trackOf(c.closest('.row').dataset.id);return['about:'+(s.lib?'lib-'+s.lib:s.id),s.name]}
  if(c.matches('.lane'))return['lane'];if(c.matches('.t'))return[classic()?'msC':'ms'];if(c.matches('.nb,.ctl input'))return[classic()?'rowvolC':'rowvol'];if(c.matches('.card'))return['cards'];if(c.matches('.clip'))return['view'];if(c.matches('.nr>button'))return[classic()?'notesC':'notes'];return['touch']}
 for(let n=t;n&&!n.matches(STOP);n=n.parentElement){const i=n.matches('button.i')?n:n.querySelector('button.i')||[n.nextElementSibling].find(x=>x?.matches('.i')||x?.matches('span[data-i]'));const b=i?.matches?.('span')?i.querySelector('.i'):i;if(b)return[b.dataset.help,b.dataset.name]}
 const g=t.closest('.seg,#inspect,.ph,.device');const b=g?.matches('.seg')?g.nextElementSibling?.querySelector?.('.i')||(g.nextElementSibling?.matches('.i')?g.nextElementSibling:null):g?.matches('#inspect')?g.querySelector(':scope>.i'):g?.querySelector(g.matches('.ph')?':scope>.i':'.i');return b?[b.dataset.help,b.dataset.name]:null}
for(const t of['pointerdown','click','change'])addEventListener(t,e=>{if(!asking()||!board()||document.querySelector('dialog')||e.target.closest?.('#explain,#tip,#menuBtn'))return;e.preventDefault();e.stopImmediatePropagation();if(t!=='click')return;
 const c=e.target.closest('button,select,input,label,i,canvas')||e.target,a=about(e.target);if(a)showTip(c,...a);else if(c.title)showTip(c,null,c.textContent||'This control',c.title);else closeTip()},true);
function use(v){document.body.classList.toggle('touch',v);if(!v){setTool('beat');document.body.classList.remove('explain','lowpanel');size=0}}
setTool('beat');
return{device,on,tools,drop:()=>wait=null,room,use,explain,session,fit,reveal,bars,near:n=>on()?Math.max(n,24):n}})();
