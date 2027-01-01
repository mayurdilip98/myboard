'use strict';
// The "One screen" look, for fingers and for a mouse: one row on top, Play and the tools at the bottom, every sound on one screen,
// and editing inside the timeline. body.pad turns it on. The elements are the same ones as in the Classic look, moved.
const Pad=(()=>{
const on=()=>document.body.classList.contains('pad'),wide=()=>innerWidth>1130,main=document.querySelector('main'),grid=$('grid');
let openId=null,zoom=1,y=0,homes=[];
// ---------- moving the controls, and putting them back ----------
const move=(node,to)=>{const spot=document.createComment('');node.replaceWith(spot);homes.push([node,spot]);to.append(node)};
const icon=(name,label,onclick)=>el('button',{cls:'ico ico-'+name,title:label,'aria-label':label,onclick});
const ICONS={undo:'undo',redo:'redo',asTemplate:'template',save:'download',export:'export',mLoop:'loop',mSong:'song',rec:'rec'};
const NUMS={bloom:['Bloom',0,100],bpm:['BPM',60,180],swing:['Swing',0,60],vol:['Volume',0,100]};
const dock=el('div',{id:'dock'}),knobs=el('div',{id:'nums'}),menuBtn=icon('menu','Menu',()=>document.body.classList.contains('explain')?Touch.explain(false):openMenu());menuBtn.id='menuBtn';
const mixBtn=el('button',{id:'mix',title:'Mix two songs together',onclick:()=>openMix()},el('b',{},'Mix'));
function sync(){const want=lookNow()==='new';if(want===on())return;document.body.classList.toggle('pad',want);closeWheel();openId=null;zoom=1;y=0;
 if(want){const top=document.querySelector('.bar.transport');
  $('panel').after(dock);for(const id of['play'])move($(id),dock);move($('mLoop').parentNode,dock);move($('rec'),dock);dock.append(el('span',{cls:'rule'}));move($('gridbar'),dock);dock.append(mixBtn);
  knobs.replaceChildren(...Object.keys(NUMS).map(makeNumber));top.append(knobs,menuBtn);move($('key'),knobs);
  for(const id in ICONS)$(id).classList.add('ico','ico-'+ICONS[id])}
 else{for(const[n,spot]of homes.reverse())spot.replaceWith(n);homes=[];dock.replaceChildren();dock.remove();knobs.remove();menuBtn.remove();strips.forEach(s=>s.remove());for(const id in ICONS)$(id).classList.remove('ico','ico-'+ICONS[id])}
 if(want)main.append(...strips)}
function openMenu(){const go=(l,ic,f)=>el('button',{cls:'ico-'+ic,onclick:()=>{d.close();setTimeout(f)}},l),d=el('dialog',{cls:'drawer','aria-label':'Menu'},el('div',{cls:'dh'},el('h2',{},'Menu'),icon('close','Close',()=>d.close())),
  go(Keys.shown()?'Hide keyboard':'Keyboard','keys',()=>$('keysBtn').click()),go('Settings','settings',openSettings),go('Explain','explain',()=>Touch.explain(true)),go('Help','help',()=>$('help').click()));
 d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal()}
$('flower').addEventListener('click',()=>{if(on())goHome()});
// ---------- everything answers the finger straight away ----------
const pressed=new Map();
addEventListener('pointerdown',e=>{const b=e.target.closest?.('button,select,.number,.steps i,.sidescroll,.face');if(b&&!b.disabled){b.classList.add('press');pressed.set(e.pointerId,b)}},true);
const unpress=e=>{const b=pressed.get(e.pointerId);if(b){pressed.delete(e.pointerId);setTimeout(()=>b.classList.remove('press'),70)}};addEventListener('pointerup',unpress,true);addEventListener('pointercancel',unpress,true);
// Calls step(1) or step(-1) over and over while a finger rests against the top or bottom edge of the screen.
function edge(step){let t=0,d=0;return{at(cy,slow){const n=cy<8?1:cy>innerHeight-8?-1:0;if(n===d)return!!d;d=n;clearInterval(t);if(d)t=setInterval(()=>step(d),slow);return!!d},end(){clearInterval(t);d=0}}}
// ---------- a number you tap, hold and drag, or type ----------
// o: label, min, max, get, set, show(v), begin(), help. Also used on the Mix screen.
function number(o){const out=o.out||el('output'),plus=el('button',{cls:'up',tabIndex:-1,'aria-label':o.label+' up'}),minus=el('button',{cls:'dn',tabIndex:-1,'aria-label':o.label+' down'}),bar=el('i',{cls:'range'}),box=el('div',{cls:'number '+(o.cls||''),role:'spinbutton',tabIndex:0,'aria-label':o.label,'aria-valuemin':o.min,'aria-valuemax':o.max},plus,el('div',{cls:'num'},out,el('span',{textContent:o.label})),minus,bar);
 const paint=()=>{const v=o.get();if(!o.out)out.textContent=o.show?o.show(v):v;bar.style.setProperty('--p',(v-o.min)/(o.max-o.min)*100+'%');box.setAttribute('aria-valuenow',v)},put=v=>{o.set(clamp(Math.round(v),o.min,o.max));paint()};
 let shut;const grow=v=>{clearTimeout(shut);box.classList.toggle('held',v)},rest=()=>{clearTimeout(shut);shut=setTimeout(()=>grow(false),1600)};
 const type=()=>{if(o.noType)return;const i=el('input',{type:'text',inputMode:'numeric',maxLength:3,value:String(o.get()),cls:'typing','aria-label':o.label});let done=false;const end=ok=>{if(done)return;done=true;i.remove();const v=parseInt(i.value,10);if(ok&&!isNaN(v)){o.begin?.();put(v)}rest()};
  i.onblur=()=>end(true);i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();end(true)}if(e.key==='Escape'){e.preventDefault();end(false)}};box.append(i);i.focus();i.select()};
 let g=null;const roll=edge(d=>{put(o.get()+d);g&&(g.v=o.get(),g.y=g.last)});
 box.onpointerdown=e=>{if(e.target.matches('.typing')||e.button)return;e.preventDefault();try{box.setPointerCapture(e.pointerId)}catch(x){}clearTimeout(shut);g={y:e.clientY,last:e.clientY,v:o.get(),on:e.target.closest('.up')?1:e.target.closest('.dn')?-1:0,far:false,hold:setTimeout(()=>{if(g){grow(true);g.held=true}},220)}};
 box.onmousedown=e=>{if(!e.target.matches('.typing'))e.preventDefault()};
 box.onpointermove=e=>{if(!g)return;g.last=e.clientY;const d=g.y-e.clientY;if(!g.far){if(Math.abs(d)<7)return;g.far=true;g.y=e.clientY;clearTimeout(g.hold);o.begin?.();grow(true);return}if(!roll.at(e.clientY,70))put(g.v+(g.y-e.clientY)*(o.rate||Math.max(.25,(o.max-o.min)/320)))};
 const end=e=>{if(!g)return;const q=g;g=null;clearTimeout(q.hold);roll.end();if(!q.far&&e.type==='pointerup'&&!q.held){if(q.on){o.begin?.();put(o.get()+q.on);grow(true)}else if(box.classList.contains('held')||!o.out)type();else{grow(true);type()}}if(!box.querySelector('.typing'))rest()};box.onpointerup=box.onpointercancel=end;
 box.onkeydown=e=>{const d={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();e.stopPropagation();o.begin?.();put(o.get()+d)}else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();type()}};
 box.paint=paint;if(o.help){box.dataset.ask=o.help;box.dataset.askName=o.label}paint();return box}
function makeNumber(k){const[label,min,max]=NUMS[k],out=$(k+'O'),spot=document.createComment('');out.replaceWith(spot);homes.push([out,spot]);
 const b=number({label,min,max,out,help:k,begin:snap,get:()=>k==='bloom'?sec().bloom:st[k],set:v=>{if(k==='bloom')return setBloom(v);$(k).value=v;$(k).oninput({target:$(k)})}});b.dataset.k=k;return b}
const paintNumbers=()=>knobs.querySelectorAll('.number').forEach(b=>b.paint());
// ---------- choosers: swipe for the next one, hold and drag to roll through them, tap for the whole list ----------
let wheel=null;const closeWheel=()=>{wheel?.box?.remove();wheel?.roll.end();clearTimeout(wheel?.hold);wheel=null};
const choose=(s,i)=>{if(i===s.selectedIndex||i<0)return;s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))};
const mine=e=>{const s=e.target.closest?.('select');return s&&(on()||s.closest('.mixer2'))&&!s.disabled?s:null};
function drawWheel(){const w=wheel;if(!w.box){w.box=el('div',{cls:'wheel','aria-hidden':'true'});(w.s.closest('dialog')||document.body).append(w.box)}
 const t=i=>w.s.options[i]?.textContent||'';w.box.replaceChildren(...[-2,-1,0,1,2].map(d=>el('span',{cls:d?Math.abs(d)>1?'far':'':'now',textContent:t(w.i+d)})));
 const r=w.s.getBoundingClientRect(),W=Math.max(r.width+12,96),H=242;w.box.style.cssText=`width:${W}px;left:${clamp(r.left+r.width/2-W/2,4,innerWidth-W-4)}px;top:${clamp(r.top+r.height/2-H/2,4,innerHeight-H-4)}px`}
const turnTo=i=>{const n=clamp(i,0,wheel.s.options.length-1);if(n!==wheel.i||!wheel.box){wheel.i=n;drawWheel()}};
addEventListener('pointerdown',e=>{if(wheel||document.body.classList.contains('explain')||e.button)return;const s=mine(e);if(!s)return;e.preventDefault();e.stopPropagation();
 wheel={s,id:e.pointerId,y:e.clientY,i:s.selectedIndex,from:s.selectedIndex,t:e.timeStamp,roll:edge(d=>{turnTo(wheel.i+d);wheel.from=wheel.i;wheel.y=wheel.last}),hold:setTimeout(()=>wheel&&drawWheel(),260)}},true);
addEventListener('pointermove',e=>{const w=wheel;if(!w||e.pointerId!==w.id)return;w.last=e.clientY;const d=w.y-e.clientY;if(!w.moved&&Math.abs(d)<9)return;if(!w.moved){w.moved=true;clearTimeout(w.hold);w.hold=setTimeout(()=>wheel===w&&drawWheel(),130)}
 if(w.box){if(!w.roll.at(e.clientY,190))turnTo(w.from+Math.round(d/32))}},true);
addEventListener('pointerup',e=>{const w=wheel;if(!w||e.pointerId!==w.id)return;e.preventDefault();const d=w.y-e.clientY,had=!!w.box,i=w.i;closeWheel();if(had){if(w.moved)choose(w.s,i)}else if(w.moved)choose(w.s,clamp(w.from+Math.sign(d),0,w.s.options.length-1));else openList(w.s)},true);
addEventListener('pointercancel',e=>{if(wheel?.id===e.pointerId)closeWheel()},true);
// Keep the built-in list from opening as well.
for(const t of['touchstart','mousedown','click'])addEventListener(t,e=>{if(mine(e)&&!document.body.classList.contains('explain')&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
function openList(s){const d=el('dialog',{cls:'picklist','aria-label':s.getAttribute('aria-label')||'Choose'}),item=o=>el('button',{textContent:o.textContent,'aria-pressed':o.index===s.selectedIndex,onclick:()=>{d.close();choose(s,o.index)}}),seen=[...s.children].map(c=>c.matches('optgroup')?el('section',{},el('h3',{textContent:c.label}),el('div',{},...[...c.children].map(item))):item(c));
 d.append(el('div',{cls:'dh'},el('h2',{},s.dataset.name||s.getAttribute('aria-label')||s.closest('label')?.firstChild?.textContent?.trim()||'Choose'),icon('close','Close',()=>d.close())),el('div',{cls:'picks'},...seen));d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};document.body.append(d);d.showModal();d.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'})}
// ---------- scrolling ----------
// The list of sounds moves with the two strips, or with a swipe up or down over the squares. It never adds a beat.
let glide=0;const most=()=>Math.max(0,grid.scrollHeight-grid.clientHeight),place=()=>{grid.scrollTop=y;const m=most();for(const s of strips){s.classList.toggle('idle',m<2);s.querySelectorAll('button')[0].disabled=y<1;s.querySelectorAll('button')[1].disabled=y>m-1}};
const to=v=>{y=clamp(v,0,most());place()},calm=()=>{cancelAnimationFrame(glide);glide=0};
function slide(v){calm();const from=y,end=clamp(v,0,most()),t0=performance.now(),go=t=>{const x=Math.min(1,(t-t0)/220);to(from+(end-from)*(1-(1-x)**3));glide=x<1?requestAnimationFrame(go):0};glide=requestAnimationFrame(go)}
function dragger(){let last=0,t=0,v=0;return{start(cy){calm();last=cy;t=performance.now();v=0},move(cy){const n=performance.now(),d=last-cy;v=.7*v+.3*d/Math.max(1,n-t)*16;last=cy;t=n;to(y+d)},end(){if(performance.now()-t>80)return;const go=()=>{v*=.94;to(y+v);glide=Math.abs(v)>.4?requestAnimationFrame(go):0};glide=requestAnimationFrame(go)}}}
const strips=['left','right'].map(side=>{const go=d=>slide(y+d*3*(rowH+2)),s=el('div',{cls:'sidescroll '+side,role:'group','aria-label':'Scroll the sounds'},icon('up','Scroll sounds up',()=>go(-1)),el('span',{cls:'grip','aria-hidden':'true'}),icon('down','Scroll sounds down',()=>go(1))),D=dragger();let g=null;
 s.onpointerdown=e=>{g={y:e.clientY,far:false};D.start(e.clientY)};
 s.onpointermove=e=>{if(!g)return;if(!g.far&&Math.abs(e.clientY-g.y)>6){g.far=true;s.setPointerCapture(e.pointerId)}if(g.far)D.move(e.clientY)};
 s.onpointerup=s.onpointercancel=()=>{if(g?.far){D.end();s.addEventListener('click',e=>e.stopPropagation(),{capture:true,once:true});setTimeout(()=>s.dispatchEvent(new Event('click')))}g=null};return s});
grid.addEventListener('wheel',e=>{if(!on())return;if(e.ctrlKey){e.preventDefault();return setZoom(zoom*Math.exp(-e.deltaY/100),{x:e.clientX,y:e.clientY})}calm();to(y+e.deltaY*(e.deltaMode?30:1))},{passive:false});
// A pinch on a trackpad zooms the squares too. Safari and the Mac app send it as a gesture, other browsers as a wheel with Ctrl.
let g0=1;if(!Touch.device)for(const t of['gesturestart','gesturechange','gestureend'])grid.addEventListener(t,e=>{if(!on())return;e.preventDefault();if(t==='gesturestart')g0=zoom;else if(t==='gesturechange')setZoom(g0*e.scale,{x:e.clientX,y:e.clientY});else{if(Math.abs(zoom-1)<.12)setZoom(1);drawGridbar()}});
// touch.js hands over a finger that turned out to be swiping up or down.
function swipe(e){const D=dragger(),id=e.pointerId;D.start(e.clientY);const mv=q=>{if(q.pointerId===id&&!pinch)D.move(q.clientY)},up=q=>{if(q.pointerId!==id)return;if(!pinch&&q.type==='pointerup')D.end();removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)}
// ---------- zooming the squares with two fingers ----------
// Only the squares change size. The page itself, its text and its buttons never do.
const fingers=new Map();let pinch=null,rowH=46;
const spread=()=>{const[a,b]=[...fingers.values()];return{d:Math.max(30,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
// Called by touch.js for each new finger. Returns true when it belongs to a pinch.
function finger(e){if(!on()||e.pointerType==='mouse'||document.body.classList.contains('explain')||document.querySelector('dialog')||!e.target.closest?.('#grid .steps'))return false;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(fingers.size===2){calm();Touch.drop();drag=null;const s=spread();pinch={d:s.d,z:zoom,y:s.y,x:s.x}}if(fingers.size<2)return false;e.preventDefault();e.stopImmediatePropagation();return true}
addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(!pinch||fingers.size<2)return;e.stopImmediatePropagation();const s=spread();setZoom(pinch.z*s.d/pinch.d,s);to(y+pinch.y-s.y);pinch.y=s.y},true);
const lift=e=>{if(!fingers.delete(e.pointerId))return;if(pinch&&fingers.size<2){pinch=null;if(Math.abs(zoom-1)<.12)setZoom(1);drawGridbar()}};addEventListener('pointerup',lift,true);addEventListener('pointercancel',lift,true);
// A finger starts with one bar, a mouse can hit smaller squares and starts with two.
const barsAt=z=>{const room=main.clientWidth-12-52-(wide()?322:200)-54,fit=[2,1,.5,.25].filter(b=>b<=patLen(pat())&&Math.round(b*16/gridDiv())*(b===2?19:40)<=room),base=fit.find(b=>b<=(Touch.device?1:2))||.25,i=fit.indexOf(base)+(z<.75?-1:z>=3?2:z>=1.5?1:0);return fit[clamp(i,0,fit.length-1)]??base};
function setZoom(z,at){z=clamp(z,.5,4);if(z===zoom)return;const old=zoom,pb=barsAt(old),nb=barsAt(z),box=grid.querySelector('.track .steps')?.getBoundingClientRect();
 if(nb!==pb){const x=at&&box?clamp((at.x-box.left)/box.width,0,.999):0,beat=(page+x)*pb;zoom=z;page=Math.floor(beat/nb);follow=false;drawGrid();drawPanel()}
 else{const k=at?(y+at.y-grid.getBoundingClientRect().top)/(rowH+2):0;zoom=z;fit();if(at)to(k*(rowH+2)-(at.y-grid.getBoundingClientRect().top))}
 const b=$('zoomFit');if(b)b.querySelector('b').textContent=Math.round(zoom*100)+'%'}
const extra=()=>on()&&zoom!==1?[el('button',{id:'zoomFit',title:'Show every sound again',onclick:()=>{setZoom(1);follow=true;page=0;drawGrid();drawPanel()}},el('b',{textContent:Math.round(zoom*100)+'%'}),' Show all')]:[];
// ---------- fitting ----------
function fit(){const rows=grid.querySelectorAll('.row.track').length;rowH=clamp(Math.floor((grid.clientHeight-(grid.querySelector('.top')?.offsetHeight||20)-4)/Math.max(1,rows))-2,27,58);rowH=clamp(Math.round(rowH*zoom),20,110);grid.style.setProperty('--rowh',rowH+'px');
 if(Keys.shown()&&grid.clientHeight<120){Keys.show(false);toast('There is no room for the keyboard picture. '+(Touch.device?'Turn the iPad upright':'Make the window taller')+' to use it')}
 place();paintNumbers()}
// ---------- editing a sound inside the timeline ----------
function toggle(id){openId=openId===id?null:id;if(openId){drawPanel();showEdit()}else{drawPanel();to(y)}}
function showEdit(){const e=grid.querySelector('.edit'),r=e?.previousElementSibling;if(!e)return;const head=grid.querySelector('.top').offsetHeight,a=r.offsetTop-head,b=e.offsetTop+e.offsetHeight+6;if(b-y>grid.clientHeight||a<y)slide(Math.min(a,b-grid.clientHeight+Math.min(40,a)))}
function open(id){if(openId!==id)toggle(id)}
function edit(){grid.querySelector('.edit')?.remove();grid.querySelector('.row.open')?.classList.remove('open');const t=openId&&trackOf(openId);if(!t){openId=null;return}
 const row=grid.querySelector(`.row[data-id="${t.id}"]`),m=mixOf(t.id),set=k=>v=>{m[k]=v;mixed()};if(!row)return;row.classList.add('open');
 const pick=el('div',{cls:'set'},...(wide()?[]:[rowVolume(t)]),slider('Space',0,1,.01,m.rev,pc,set('rev'),null,t.rev),slider('Echo',0,1,.01,m.dly,pc,set('dly'),null,t.dly),slider('Left / right',-1,1,.05,m.pan,v=>v?Math.round(Math.abs(v)*100)+(v<0?' L':' R'):'Center',set('pan'),null,t.pan),
  slider('Pitch',-12,12,1,m.pitch,v=>(v>0?'+':'')+v,v=>{m.pitch=v;if(t.custom){clearTimeout(refit);refit=setTimeout(()=>prepClip(t.id),150)}keep()},null,0),t.len?slider('Length',1,t.id==='pad'?32:16,1,m.len,v=>v+' steps',v=>{m.len=v;keep()},null,t.len):'');
 const help={Space:'space',Echo:'echo','Left / right':'pan',Pitch:'pitch',Length:'length'};for(const l of pick.querySelectorAll('label')){const n=l.firstChild.textContent;if(help[n]){l.dataset.ask=help[n];l.dataset.askName=n}}
 pick.append(el('div',{cls:'do'},el('button',{textContent:'Surprise me',onclick:()=>{surprise(t);drawPanel();refreshCells()}}),el('button',{cls:'danger',textContent:'Clear',onclick:()=>clearNotes(t.id,st.sel)}),sec().off?.includes(t.id)?el('button',{textContent:'Turn on here',onclick:()=>sectionOff(sec(),t.id)}):'',el('button',{textContent:'Close',onclick:()=>toggle(t.id)})));
 const list=t.rows?rowsOf(t):[],box=el('div',{cls:'edit',style:'--c:'+tint(t)},pick);
 for(const r of list.slice().reverse()){const s=stepRow(t,r);rolls.push(s);box.append(el('div',{cls:'nr'},el('button',{textContent:r.label,onclick:()=>{lastRow[t.id]=r.put;jam(t,r.put)}}),s.box))}
 box.classList.toggle('flat',!wide()||list.length*33<(t.len?5:4)*56+46);rolls.id=t.id;row.after(box);shown=-1;place()}
addEventListener('resize',()=>{if(on())closeWheel()});
return{on,sync,number,finger,toggle,open,edit,fit,swipe,extra,bars:()=>barsAt(zoom),get openId(){return openId},icon,reset(){openId=null;zoom=1;y=0},
 reveal(i){const r=rolls[i]?.box.parentNode||grid.querySelector(`.row[data-id="${cur}"]`);if(!r)return;const h=grid.querySelector('.top').offsetHeight,a=r.offsetTop-h,b=r.offsetTop+r.offsetHeight;if(a<y)to(a);else if(b>y+grid.clientHeight)to(b-grid.clientHeight)}}})();
