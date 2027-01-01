'use strict';
// Everything the laptop keyboard can do, and the picture of it at the bottom of the screen.
// Keys are found by their place (e.code), so they stay put on other keyboard layouts.
// boardKeys and homeKeys list what each key does right now. Key presses and the picture both read that list.
const Keys=(()=>{
const DIGITS=[...'1234567890'].map(d=>'Digit'+d),NOTES=[...'ASDFGHJKL'].map(l=>'Key'+l).concat('Semicolon');
const home=()=>document.body.classList.contains('athome'),inSong=()=>view==='song'&&!classic();
// ---------- the cursor ----------
// col counts squares from the start of the pattern, -1 is the sound's name. note is a row at the bottom, or null for the beat rows.
let on=false,col=null,note=null,from=null,oct=0;
const rowNow=()=>note==null?TR.findIndex(t=>t.id===cur):note;
const rowList=()=>note==null?TR.map(t=>({t,row:null})):rolls.map(r=>({t:trackOf(rolls.id||cur),row:r.row}));
const between=(a,b)=>[Math.min(a,b),Math.max(a,b)];
const box=()=>{const r=rowNow(),f=from||{r,c:col};return[...between(f.r,r),...between(f.c,col)]};
const colAt=s=>Math.floor(s/gridDiv()+.01);
function beatsIn(r1,r2,c1,c2){const out=new Set();for(const{t,row}of rowList().slice(r1,r2+1))for(const k in pat().n[t.id]||{}){const[s,r]=cut(k),c=colAt(s);if(c>=c1&&c<=c2&&(!row||row.toks.includes(r)))out.add(t.id+'|'+k)}return out}
const beat=()=>{if(!on||col==null||col<0||inSong())return null;const keys=beatsIn(rowNow(),rowNow(),col,col);return keys.size?{kind:'notes',keys}:null};
// Called by markPicked, so it runs after every redraw.
function mark(){
 document.querySelectorAll('.cur,.inbox').forEach(e=>e.classList.remove('cur','inbox'));if(!on||col==null||inSong())return;
 if(note!=null){if(!rolls.length)note=null;else note=clamp(note,0,rolls.length-1)}col=Math.min(col,pages()*cols()-1);
 const first=page*cols(),list=r=>note==null?cells[TR[r]?.id]:rolls[r]?.list;
 if(from){const[a,b,c,d]=box();for(let r=a;r<=b;r++)for(let i=c;i<=d;i++)list(r)?.[i-first]?.classList.add('inbox')}
 cursorCell()?.classList.add('cur')}
const cursorCell=()=>{const r=rowNow();if(col>=0)return(note==null?cells[cur]:rolls[r]?.list)?.[col-page*cols()];return note==null?$('grid').querySelector(`.row[data-id="${cur}"] .name`):rolls[r]?.box.parentNode.querySelector('button')};
function place(){on=true;document.activeElement?.blur();if(col>=0){const p=Math.floor(col/cols());if(p!==page){follow=false;turnPage(p);drawGridbar()}}
 if(from){const keys=beatsIn(...box());picked=keys.size?{kind:'notes',keys}:null}else picked=col<0&&note==null?{kind:'sound',id:cur}:null;
 markPicked();Touch.reveal(note);cursorCell()?.scrollIntoView({block:'nearest',inline:'nearest'})}
function move(dx,dy,extend,far){
 if(inSong()){if(dx)section(dx);if(dy)select(TR[clamp(rowNow()+dy,0,TR.length-1)].id);picked={kind:'clip',i:st.sel,id:cur};markPicked();return $('grid').querySelector(`.row[data-id="${cur}"]`)?.scrollIntoView({block:'nearest'})}
 if(col==null){col=0;return place()}
 if(!extend)from=null;else if(!from){col=Math.max(0,col);from={r:rowNow(),c:col}}
 if(dx){const b=Math.round(4/gridDiv()),to=far?(dx>0?Math.floor(col/b)*b+b:Math.ceil(col/b)*b-b):col+dx;col=clamp(to,extend||far?0:-1,pages()*cols()-1)}
 if(dy&&note!=null&&!far)note=clamp(note+dy,0,rolls.length-1);
 else if(dy){if(extend&&note!=null)from=null;const t=TR[clamp(TR.findIndex(t=>t.id===cur)+dy,0,TR.length-1)];if(t.id!==cur){if(!t.rows)note=null;select(t.id)}}
 place()}
// Enter adds or removes. With Shift it makes a beat softer, or normal again.
function enter(soft){
 if(inSong()){picked=null;return setView('beats')}if(!on){if(col==null)col=0;return place()}
 if(col<0){const{t,row}=rowList()[rowNow()];return void jam(t,row?row.put:lastRow[t.id]??0)}
 const[a,b,c,d]=box(),many=a!==b||c!==d,have=beatsIn(a,b,c,d),each=f=>have.forEach(x=>{const i=x.indexOf('|');f(pat().n[x.slice(0,i)],x.slice(i+1))});let hear=null;
 if(have.size&&soft){snap();let v=0;each((q,k)=>v=Math.max(v,loud(q[k])));v=v>.5?.5:1;each((q,k)=>q[k]=pack(v,lenOf(q[k])));hear=v}
 else if(have.size&&!many){snap();each((q,k)=>delete q[k])}
 else{const empty=[];for(let r=a;r<=b;r++)for(let i=c;i<=d;i++)if(!beatsIn(r,r,i,i).size)empty.push([rowList()[r],i]);if(!empty.length)return toast('These squares are full. Press Delete to clear them');
  snap();hear=soft?.5:1;for(const[{t,row},i]of empty)notes(t.id)[stepKey(i*gridDiv(),row?row.put:t.rows?lastRow[t.id]??0:0)]=hear}
 const{t,row}=rowList()[rowNow()];if(row)lastRow[t.id]=row.put;if(hear&&!playing)jam(t,row?row.put:t.rows?lastRow[t.id]??0:0,hear);refreshCells();place();keep()}
function longer(d){const set=picked?.kind==='notes'?picked:beat();if(!set)return toast('Move to a note with the arrow keys first');
 const list=[...set.keys].map(x=>{const i=x.indexOf('|');return[x.slice(0,i),x.slice(i+1)]}).filter(([id,k])=>pat().n[id]?.[k]!=null&&trackOf(id).kind!=='hit');if(!list.length)return toast('Drum hits have no length. Try this on a note');
 once('length');for(const[id,k]of list){const q=pat().n[id];q[k]=pack(loud(q[k]),clamp(Math.round(lenOf(q[k])||mixOf(id).len||1)+d,1,32))}refreshCells();keep()}
function chooseAll(){if(inSong())return setView('beats');from=null;if(col==null)col=0;on=true;const r=rowNow(),keys=beatsIn(r,r,0,1e9);if(!keys.size)return toast('This row has no beats yet');picked={kind:'notes',keys};markPicked()}
function swapRows(){if(inSong())return setView('beats');from=null;if(note!=null){note=null;if(col==null)col=0;return place()}
 if(!trackOf(cur).rows)return toast(trackOf(cur).name+' has no note rows. Choose a sound such as Handpan');if(Pad.on())Pad.open(cur);if(!rolls.length){tab='notes';drawPanel()}const last=lastRow[cur]??0,m=fixedNote(trackOf(cur),last),at=rolls.findIndex(r=>r.row.toks.includes(String(last))||m!=null&&r.row.midi===m);note=Math.max(0,at);if(col==null)col=0;place()}
function escape(){const had=picked||from;picked=null;from=null;if(!had)on=false;markPicked()}
// Arrows carry on from the last square clicked with the mouse.
addEventListener('pointerdown',e=>{const c=e.target.closest?.('.steps i');if(!c||e.button>1||home())return;const r=rolls.findIndex(r=>r.box===c.parentNode);if(r<0&&!c.closest('.track'))return;note=r<0?null:r;col=page*cols()+ +c.dataset.s;from=null;on=false;mark()},true);
// ---------- what the keys do ----------
// Holding a key down counts as one change for Undo.
let lastTag='',lastAt=0;const once=tag=>{const n=Date.now();if(tag!==lastTag||n-lastAt>1200)snap();lastTag=tag;lastAt=n};
const click=(where,what)=>$(where)?.querySelector(what)?.click(),rowButton=(id,what)=>click('grid',`.row[data-id="${id}"] ${what}`);
const section=d=>$('cards').children[st.sel+d]?.click();
const nudge=(id,by,say)=>{const i=$(id);once(id);i.value=+i.value+by;i.oninput({target:i});toast(say+' '+st[id])};
const bloomBy=d=>{if(sec().auto?.bloom)return setBloom(0);once('bloom');setBloom(sec().bloom+d);toast('Bloom '+sec().bloom+'%')};
const volumeBy=d=>{const t=trackOf(cur),m=mixOf(cur);once('vol.'+cur);m.vol=clamp(m.vol+d,0,120);mixed();syncMix(cur);toast(t.name+' volume '+m.vol)};
const lead=()=>{const t=trackOf(cur);return t?.rows?t:trackOf('handpan')||TR.find(x=>x.rows)},hasOct=t=>t?.kind==='scale'||t?.kind==='synth';
const rowFor=(t,i)=>oct&&hasOct(t)?'n'+(fixedNote(t,i)+12*oct):i;
const octave=d=>{const t=lead();if(!hasOct(t))return toast((t?t.name:'This sound')+' has no octaves. Try Handpan or Kalimba');oct=clamp(oct+d,-2,2);toast(octText())};
const octText=()=>oct?(Math.abs(oct)>1?'Two octaves ':'One octave ')+(oct>0?'up':'down'):'Normal octave';
function boardKeys(){
 const old=classic(),t=trackOf(cur),L=lead(),m=mixOf(cur),plain={},shift={},P=(code,label,run,more)=>plain[code]={label,run,...more},S=(code,label,run,more)=>shift[code]={label,run,...more},again={repeat:true};
 TR.slice(0,10).forEach((x,i)=>{const c={c:tint(x)};P(DIGITS[i],x.name,()=>jam(x),c);S(DIGITS[i],x.name,()=>{note=null;rowButton(x.id,'.name')},{...c,say:'Choose '+x.name,on:x.id===cur})});
 if(L)NOTES.forEach((code,i)=>{if(i<L.rows.length)P(code,hasOct(L)?noteName(fixedNote(L,i)+12*oct):L.rows[i],()=>{const r=rowFor(L,i);lastRow[L.id]=r;return jam(L,r,1,true)},{c:tint(L),hold:true})});
 P('Space',playing?'Stop':'Play',()=>$('play').click(),{on:playing});P('Escape','Clear choice',escape);P('Backspace','Delete',deletePicked);
 P('KeyR','Record',()=>$('rec').click(),{on:recording});if(!old)P('KeyC','Click',()=>$('metro').click(),{on:metro});
 P('KeyZ','Octave −',()=>octave(-1),{on:oct<0});P('KeyX','Octave +',()=>octave(1),{on:oct>0});
 P('KeyM','Mute',()=>rowButton(cur,'.t.mute'),{on:m.mute,say:'Mute '+t.name});P('KeyN','Solo',()=>rowButton(cur,'.t.solo'),{on:m.solo,say:'Solo '+t.name});
 P('KeyW',st.mode==='song'?'This section':'Whole song',()=>mode(st.mode==='song'?'loop':'song'));P('KeyB',note==null?'To notes':'To beats',swapRows);P('KeyU','Pick all',chooseAll,{say:'Choose every beat in this row'});
 P('Minus','Sound −',()=>volumeBy(-5),{...again,say:t.name+' quieter'});P('Equal','Sound +',()=>volumeBy(5),{...again,say:t.name+' louder'});
 P('BracketLeft','Bloom −',()=>bloomBy(-5),again);P('BracketRight','Bloom +',()=>bloomBy(5),again);
 P('Comma','Section ←',()=>section(-1),{...again,say:'Previous section'});P('Period','Section →',()=>section(1),{...again,say:'Next section'});
 P('Quote','Longer',()=>longer(1),again);P('Slash','Hide keys',()=>toggle());P('Enter','Add, remove',()=>enter(false));
 for(const[code,l,x,y]of[['ArrowLeft','←',-1,0],['ArrowRight','→',1,0],['ArrowUp','↑',0,-1],['ArrowDown','↓',0,1]]){P(code,l,far=>move(x,y,false,far),again);S(code,l,far=>move(x,y,true,far),{...again,say:'Choose more squares'})}
 S('Enter','Softer',()=>enter(true));S('Quote','Shorter',()=>longer(-1),again);
 S('Minus','All −',()=>nudge('vol',-5,'Volume'),{...again,say:'Whole board quieter'});S('Equal','All +',()=>nudge('vol',5,'Volume'),{...again,say:'Whole board louder'});
 S('BracketLeft','Speed −',()=>nudge('bpm',-1,'Speed'),again);S('BracketRight','Speed +',()=>nudge('bpm',1,'Speed'),again);
 S('Comma','Move ←',()=>click('inspect','[aria-label="Move section left"]'),{say:'Move section left'});S('Period','Move →',()=>click('inspect','[aria-label="Move section right"]'),{say:'Move section right'});
 S('KeyN','New section',()=>click('inspect','[aria-label="Add section"]'));S('KeyD','Duplicate',()=>click('inspect','[aria-label="Duplicate"]'),{say:'Duplicate section'});
 S('KeyA','Add sound',()=>$('addSound').click());S('KeyS','Settings',openSettings);S('KeyE','Export',()=>$('export').click());S('KeyF','Download',()=>$('save').click());S('KeyT','Template',()=>$('asTemplate').click(),{say:'Save as template'});
 S('KeyH','All boards',goHome);S('Slash','Guide',openGuide);
 if(!old){P('KeyT','Next tab',()=>{const b=[...$('panel').querySelectorAll('.ph>.seg button:not(.i)')],i=b.findIndex(x=>x.getAttribute('aria-pressed')==='true');b[(i+1)%b.length]?.click()});P('KeyO',sec().off?.includes(cur)?'On here':'Off here',()=>sectionOff(sec(),cur),{say:'Turn this sound off or on in this section'});
  S('KeyB',view==='song'?'Beats view':'Song view',()=>setView(view==='song'?'beats':'song'));S('KeyM','Mixer',()=>{tab=tab==='mixer'?'notes':'mixer';drawPanel()});S('KeyV','Voice',()=>$('micSound').click(),{say:'Record your voice'});S('KeyY','Add synth',()=>$('addSynth').click())}
 return{plain,shift}}
// ---------- the homepage ----------
let homeAt=0;
const faces=()=>[...$('home').querySelectorAll('.newboard,.face')];
function homeMove(k){const all=faces(),i=all.indexOf(document.activeElement);if(i<0)return(aimed?.isConnected?aimed.querySelector('.face'):all[clamp(homeAt,0,all.length-1)])?.focus();stepFocus(all,k);homeAt=all.indexOf(document.activeElement)}
const homeDo=name=>{const c=aimed?.isConnected?aimed:null;if(!c)return toast('Choose a board first, with the arrow keys or by pointing at it');const b=[...c.querySelectorAll('.acts button')].find(b=>b.textContent===name);b?b.click():toast(name==='Delete'?'The built-in templates stay, so you always have a place to start':'You can do that with your own boards only')};
function homeKeys(){const plain={},P=(code,label,run,more)=>plain[code]={label,run,...more};
 P('KeyN','New board',()=>$('home').querySelector('.newboard').click());P('KeyO','Open file',()=>[...$('home').querySelectorAll('.hometop button')].find(b=>b.textContent==='Open a file').click());P('KeyR','Rename',()=>homeDo('Rename'));P('KeyC','Copy',()=>homeDo('Copy'));P('KeyT','Template',()=>homeDo('Template'),{say:'Save as template'});P('KeyS','Settings',openSettings);
 P('Backspace','Delete',()=>homeDo('Delete'));P('Slash','Hide keys',()=>toggle());P('Enter','Open',()=>{const b=aimed?.isConnected?aimed.querySelector('.face'):null;b?b.click():homeMove('ArrowRight')});
 for(const[code,l]of[['ArrowLeft','←'],['ArrowRight','→'],['ArrowUp','↑'],['ArrowDown','↓']])P(code,l,()=>homeMove(code),{repeat:true});
 return{plain,shift:{Slash:{label:'Guide',run:openGuide}}}}
// Arrow keys between buttons: left and right go in reading order, up and down to the closest one.
function stepFocus(list,k){const i=list.indexOf(document.activeElement),mid=r=>r.left+r.width/2;let to=null;
 if(i<0)to=list[0];else if(k==='ArrowLeft')to=list[i-1];else if(k==='ArrowRight')to=list[i+1];
 else{const a=list[i].getBoundingClientRect(),up=k==='ArrowUp';let best=1e9;for(const b of list){const r=b.getBoundingClientRect(),gap=up?a.top-r.bottom:r.top-a.bottom;if(gap<-4)continue;const d=gap*4+Math.abs(mid(r)-mid(a));if(d<best){best=d;to=b}}}
 to?.focus();to?.scrollIntoView({block:'nearest'})}
function popup(e,d){if(e.key==='Enter'&&e.target.matches('input[type=radio]')){e.preventDefault();return d.querySelector('.solid')?.click()}
 if(e.metaKey||e.ctrlKey||e.altKey||!/^Arrow/.test(e.key)||e.target.matches('input,select'))return;e.preventDefault();
 if(d.matches('.guide'))return void(/Up|Down/.test(e.key)&&d.querySelector('.body').scrollBy(0,e.key==='ArrowUp'?-70:70));
 stepFocus([...d.querySelectorAll('button:not(.i):not(:disabled)')],e.key)}
// ---------- pressing ----------
const keymap=()=>home()?homeKeys():boardKeys(),held={},lit=new Set();let shiftOn=false,latch=false;
const find=(code,shift)=>{const m=keymap();return shift&&m.shift[code]||m.plain[code]};
function press(code,shift,repeat,far){const a=find(code,shift);if(!a)return false;if(repeat&&!a.repeat)return true;if(!a.repeat)lastTag='';
 if(a.hold){release(code);const h=held[code]={};a.run().then(f=>h.up?f?.():h.f=f)}else a.run(far);draw();return true}
function release(code){const h=held[code];if(h){h.up=true;h.f?.();delete held[code]}}
const place_={Delete:'Backspace',NumpadEnter:'Enter',NumpadSubtract:'Minus',NumpadAdd:'Equal',ShiftLeft:'Shift',ShiftRight:'Shift'},where=c=>place_[c]||c.replace(/^Numpad(?=\d$)/,'Digit');
const typing=e=>e.target.matches?.('input[type=text]');
addEventListener('keydown',e=>{const code=where(e.code||''),d=document.querySelector('dialog');if(d)return popup(e,d);if(typing(e))return;
 if(!e.metaKey&&!e.ctrlKey){lit.add(code);shiftOn=e.shiftKey;learn(e);draw()}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!home()){e.preventDefault();lastTag='';return $(e.shiftKey?'redo':'undo').click()}
 if(e.metaKey||e.ctrlKey||e.key==='?'||e.target.matches('select')||e.altKey&&!/^Arrow/.test(code))return;
 if(e.target.matches('input[type=range]')&&/^(Arrow|Page|Home|End)/.test(code)||code==='Enter'&&e.target.matches('button,input'))return;
 if(home()&&code==='Space')return;if(press(code,e.shiftKey,e.repeat,e.altKey))e.preventDefault()});
addEventListener('keyup',e=>{const code=where(e.code||'');release(code);lit.delete(code);shiftOn=e.shiftKey;draw();
 // Space always plays on the board, even when a button has the focus.
 if(e.key===' '&&e.target.matches?.('button')&&!home()&&!document.querySelector('dialog'))e.preventDefault()});
addEventListener('blur',()=>{Object.keys(held).forEach(release);lit.clear();shiftOn=false;draw()});
// After using a slider or a list with the mouse, give the keys back to the board.
const letKeysGo=e=>{const a=e.target;if(a.matches?.('header input[type=range],header select,main input[type=range],#panel input[type=range],#panel select,#inspect select,#gridbar select'))setTimeout(()=>a.blur())};
addEventListener('pointerup',e=>e.target.matches?.('input')&&letKeysGo(e));addEventListener('change',e=>e.target.matches?.('select')&&letKeysGo(e));
// ---------- the picture ----------
const CAPS={Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backspace:'delete',Tab:'tab',CapsLock:'caps lock',Enter:'return',Shift:'shift',Space:'space',Fn:'fn',Ctrl:'control',Opt:'option',Cmd:'command',Escape:'esc'};
for(const d of DIGITS)CAPS[d]=d.slice(5);for(const l of'QWERTYUIOPASDFGHJKLZXCVBNM')CAPS['Key'+l]=l;
// Shows the letters of the keyboard you really have. Chrome can tell us, otherwise we learn them as you press.
const LEARN=/^(Key|Digit|Bracket|Minus|Equal|Semicolon|Quote|Comma|Period|Slash|Back(quote|slash))/;
const cap=(code,l)=>{l=l.toUpperCase();if(l.length===1&&l!==' '&&CAPS[code]!==l){CAPS[code]=l;if(parts[code])parts[code].cap.textContent=l}};
const learn=e=>{if(!e.shiftKey&&!e.altKey&&e.key.length===1&&LEARN.test(e.code))cap(e.code,e.key)};
const letters=(s,p='Key')=>[...s].map(l=>[p+l,4]);
const ROWS=[[['Backquote',4],...DIGITS.map(d=>[d,4]),['Minus',4],['Equal',4],['Backspace',6]],[['Tab',6],...letters('QWERTYUIOP'),['BracketLeft',4],['BracketRight',4],['Backslash',4]],
 [['CapsLock',7],...letters('ASDFGHJKL'),['Semicolon',4],['Quote',4],['Enter',7]],[['Shift',9],...letters('ZXCVBNM'),['Comma',4],['Period',4],['Slash',4],['Shift',9]],
 [['Fn',4],['Ctrl',4],['Opt',4],['Cmd',5],['Space',20],['Cmd',5],['Opt',4],['arrows',12]]];
const FIXED={Tab:'Next button',Cmd:'+ Z: undo',Opt:'+ ←→: beat'},parts={},shifts=[];let status,modes,clicked=null;
function makeKey(code,span){const c=el('small',{textContent:CAPS[code]||''}),l=el('span',{textContent:home()?'':FIXED[code]||''}),b=el('button',{cls:'key',type:'button',tabIndex:-1,style:`--w:${span}`},c,l);b.dataset.code=code;if(code==='Shift')shifts.push(b);else if(!parts[code])parts[code]={b,cap:c,l,was:''};return b}
function build(){const P=$('kbd');modes=el('div',{cls:'seg'},...[['Main keys',false],['Shift keys',true]].map(([t,v])=>el('button',{textContent:t,onclick:()=>{latch=v;draw()}})));status=el('span',{cls:'hint'});
 P.replaceChildren(el('div',{cls:'kbtop'},makeKey('Escape',4),modes,status,info('keys'),el('span',{cls:'push'}),el('button',{textContent:'Hide keyboard',title:'Show or hide it with the / key',onclick:()=>toggle(false)})),
  el('div',{cls:'keys'},...ROWS.flat().map(([c,w])=>c==='arrows'?el('div',{cls:'arrows',style:`--w:${w}`},...['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].map(a=>makeKey(a,4))):makeKey(c,w))));
 P.onmousedown=e=>{if(!e.target.closest('.i'))e.preventDefault()};
 P.onpointerdown=e=>{const b=e.target.closest('.key');if(!b||e.button)return;const code=b.dataset.code;if(code==='Shift'){latch=!latch;return draw()}clicked=code;lit.add(code);press(code,latch||e.shiftKey,false,e.altKey);draw()};
 // Screen readers press with a click that has no pointer.
 P.onclick=e=>{const b=e.target.closest('.key');if(b&&!e.detail&&b.dataset.code!=='Shift'){press(b.dataset.code,latch);setTimeout(()=>release(b.dataset.code),250)}};
 const up=()=>{if(clicked){release(clicked);lit.delete(clicked);clicked=null;draw()}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 navigator.keyboard?.getLayoutMap?.().then(m=>{for(const[c,l]of m)if(LEARN.test(c))cap(c,l)}).catch(()=>{})}
const spot=()=>{if(home()||!on||col==null||inSong())return'';const{t,row}=rowList()[rowNow()]||{};if(!t)return'';if(col<0)return` You are on ${t.name}.`;const s=col*gridDiv();return` You are on ${t.name}${row?' '+row.label:''}, beat ${Math.floor(s/4+.01)+1}, square ${Math.floor((s%4)/gridDiv()+.01)+1}.`};
function draw(){if($('kbd').hidden||!status)return;const shift=shiftOn||latch,m=keymap(),h=home(),L=h?null:lead();
 for(const code in parts){const p=parts[code],a=shift&&m.shift[code]||m.plain[code],text=a?a.label:(!h||code==='Tab')&&FIXED[code]||'',was=[text,a?.c,a?.on,a?.say].join('|');if(p.was!==was){p.was=was;p.l.textContent=text;p.b.disabled=!a;p.b.classList.toggle('on',!!a?.on);p.b.classList.toggle('tint',!!a?.c);p.b.style.setProperty('--c',a?.c||'');p.b.title=a?.say||text;p.b.setAttribute('aria-label',(CAPS[code]||code)+(a?': '+(a.say||text):''))}p.b.classList.toggle('down',lit.has(code))}
 shifts.forEach(b=>{b.classList.toggle('down',shift);b.lastChild.textContent=h?'':'More keys'});modes.hidden=h;[...modes.children].forEach((b,i)=>b.setAttribute('aria-pressed',!!i===shift));
 const say=h?'Arrow keys choose a board, Return opens it.':(L?`${CAPS.KeyA} to ${CAPS.KeyL} play ${L.name}${oct&&hasOct(L)?', '+octText().toLowerCase():''}.`:'')+(spot()||' Arrow keys move around the squares.');if(status.textContent!==say)status.textContent=say}
function show(v){if(v&&!status)build();$('kbd').hidden=!v;document.body.classList.toggle('kb',v);$('keysBtn').setAttribute('aria-pressed',v);if(v)draw();Touch.fit()}
function toggle(v=$('kbd').hidden){show(v);savePrefs({keys:v});if(!v)toast('Keyboard hidden. The keys still work. Press / to show it')}
$('keysBtn').onclick=()=>toggle();
// The mouse changes things too, so look again a few times a second.
setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog'))draw()},250);
return{mark,beat,reset:()=>{on=false;col=note=from=null;oct=0;lastTag='';homeAt=1},show,toggle,shown:()=>!$('kbd').hidden};
})();
