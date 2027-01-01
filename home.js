'use strict';
// The homepage, and where boards and templates are kept.
// Each board is two records: b-<id> holds the music, a-<id> holds the audio of added sounds. "index" lists them all.
// ---------- storage: files in the Mac app, IndexedDB in a browser ----------
const waiting={};let asked=0;window.nativeGot=(n,v)=>{waiting[n]?.(v);delete waiting[n]};
let dbP;const db=()=>dbP=dbP||new Promise((r,j)=>{const q=indexedDB.open('musicboard',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const act=async(how,f)=>{const s=(await db()).transaction('kv',how);return new Promise((r,j)=>{const q=f(s.objectStore('kv'));s.oncomplete=()=>r(q.result);s.onerror=s.onabort=()=>j(s.error)})};
const store=native?{get:k=>new Promise(r=>{waiting[++asked]=r;native.postMessage({type:'store-get',key:k,n:String(asked)})}),put:async(k,v)=>native.postMessage({type:'store-put',key:k,text:JSON.stringify(v)}),del:async k=>native.postMessage({type:'store-del',key:k})}
 :{get:async k=>await act('readonly',s=>s.get(k))??null,put:(k,v)=>act('readwrite',s=>s.put(v,k)),del:k=>act('readwrite',s=>s.delete(k))};
// One change to the store at a time, so the list never gets mixed up.
let line_=Promise.resolve();const inLine=f=>{const p=line_.then(f);line_=p.catch(()=>{});return p};
const newIndex=()=>({v:2,boards:[],templates:[]}),readIndex=async()=>await store.get('index')||newIndex();
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const okNote=x=>typeof x==='number'&&x>=0&&x<=1||Array.isArray(x)&&x.length===2&&x.every(n=>typeof n==='number'&&n>=0&&n<=64);
const valid=d=>!!(d?.st?.pats?.length&&d.st.song?.length&&d.st.pats.every(p=>p?.n&&[undefined,1,2,4,8].includes(p.len)&&Object.values(p.n).every(q=>Object.entries(q).every(([k,x])=>/^[\d.]+:n?\d+$/.test(k)&&okNote(x))))&&d.st.song.every(s=>d.st.pats[s.pat]&&Array.isArray(s.ch)&&s.ch.length&&s.ch.every(chordOf)&&s.bars>0&&s.bars<=64)&&d.st.bpm>=40&&d.st.bpm<=300&&(!d.st.scale||SCALES[d.st.scale])&&(!d.st.gone||Array.isArray(d.st.gone)&&(BASE.some(t=>!d.st.gone.includes(t.id))||d.st.added?.length||d.st.synths?.length||d.custom?.length))&&(!d.st.added||Array.isArray(d.st.added)&&d.st.added.every(a=>/^ad\w+$/.test(a?.id)&&typeof a.name==='string'&&known(a.lib)))&&d.st.mix);
// ---------- the open board ----------
let open=null,saveT,dirty=false;
const about=(id,name,s)=>({id,name,updated:Date.now(),bpm:s.bpm,key:NOTE[(2+s.key+12)%12]+' '+SCALES[s.scale||'minor'].name.toLowerCase(),secs:s.song.map(x=>[x.bars,x.bloom,Object.values(s.pats[x.pat].n).filter(n=>Object.keys(n).length).length])});
const keep=()=>{if(!open||document.body.classList.contains('athome'))return;dirty=true;$('saved').textContent='';clearTimeout(saveT);saveT=setTimeout(flush,350)};
async function writeBoard(id,name,s,sounds,kind='boards'){await inLine(async()=>{if(sounds)await store.put('a-'+id,sounds);await store.put('b-'+id,s);const x=await readIndex(),i=x[kind].findIndex(b=>b.id===id),e=about(id,name,s);if(i<0)x[kind].unshift(e);else x[kind][i]=e;await store.put('index',x)})}
async function flush(){clearTimeout(saveT);if(!open||!dirty)return;dirty=false;const sounds=customChanged?custom:null;customChanged=false;
 try{await writeBoard(open.id,open.name,clone(st),sounds);if(!dirty)$('saved').textContent='Saved'}catch(e){console.error(e);dirty=true;if(sounds)customChanged=true;toast('This board could not be saved here. Use Save file to keep a copy.')}}
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>document.hidden&&flush());
function show(id,name,s,sounds){stop();open={id,name};st=s;custom=sounds||[];customChanged=false;undo=[];redo=[];picked=null;for(const k in attic)delete attic[k];page=0;cur='handpan';tab='notes';view='beats';for(const k in CLIP)delete CLIP[k];recording=false;$('rec').setAttribute('aria-pressed',false);
 document.body.classList.remove('athome');$('boardName').value=name;document.title=name+' · Music Board';buttons();
 const ready=ac?Promise.all(custom.map(decodeCustom)):Promise.resolve();return ready.then(()=>{all();$('saved').textContent='';$('grid').parentNode.scrollTop=0})}
async function openBoard(id){const e=(await readIndex()).boards.find(b=>b.id===id),s=await store.get('b-'+id),a=await store.get('a-'+id);if(!e||!valid({st:s}))return toast('That board could not be read');await show(id,e.name,s,a)}
async function createBoard(name,s,sounds){const id=newId(),x=await readIndex(),names=x.boards.map(b=>b.name);let n=name,i=2;while(names.includes(n))n=name+' '+i++;await writeBoard(id,n,s,sounds?.length?sounds:null);await openBoard(id)}
// ---------- homepage ----------
const BUILTIN=[{id:'t-blank',name:'Blank board',text:'Start from silence',make:blank},{id:'t-house',name:'House with a voice',text:'134 BPM, G minor, room for your vocal',make:vocalHouse},{id:'t-bloom',name:'Bloom',text:'The original organic house song',make:starter}];
const when=t=>{const d=new Date(t),today=new Date(),days=Math.round((new Date(today.toDateString())-new Date(d.toDateString()))/864e5);return days===0?'Today, '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):days===1?'Yesterday':d.toLocaleDateString([],{day:'numeric',month:'short',year:d.getFullYear()===today.getFullYear()?undefined:'numeric'})};
// A board's picture is its own song: one block per section, wider when longer, taller when more open.
const SHADE=['#98a9ff','#7cc4ff','#4fe3c1','#c3e06a','#f7d154','#ffa873','#ff8a65'];
const SHADE1=['#b6aef2','#9fc3cf','#79d0a9','#a9c987','#edb64f','#ee9a57','#ef7d5f'];
const picture=secs=>el('div',{cls:'pic','aria-hidden':'true'},...secs.map(([b,o,n])=>el('i',{style:`flex-grow:${+b||1};height:${22+.74*clamp(+o||0,0,100)}%;background:${n?(classic()?SHADE1:SHADE)[clamp(Math.round((+n-1)/2.2),0,6)]:classic()?'#33524a':'#59595c'}`})));
async function drawHome(){const x=await inLine(readIndex),H=$('home'),B=(l,f,t)=>el('button',{textContent:l,title:t||'',onclick:f});
 const redraw=f=>async()=>{try{if(await inLineEdit(f))drawHome()}catch(e){console.error(e);toast('That did not work. Try again.')}};
 const inLineEdit=async f=>f();
 const edit=(kind,id,f)=>inLine(async()=>{const x=await readIndex();f(x,x[kind].find(b=>b.id===id));await store.put('index',x)});
 const rename=(kind,b)=>redraw(async()=>{const n=await askName('Rename "'+b.name+'"',b.name,'Rename');if(n)await edit(kind,b.id,(_,e)=>e.name=n);return n});
 const remove=(kind,b)=>redraw(async()=>{const what=kind==='boards'?'board':'template';if(!await ask(`Delete the ${what} "${b.name}"? `+(native?'Its files go to the Trash.':'This cannot be undone.'),'Delete'))return;await edit(kind,b.id,x=>x[kind]=x[kind].filter(e=>e.id!==b.id));await inLine(async()=>{await store.del('b-'+b.id);await store.del('a-'+b.id)});return true});
 const copy=(b,to,name)=>redraw(async()=>{const s=await store.get('b-'+b.id),a=await store.get('a-'+b.id),n=to==='templates'?await askName('Name this template',b.name,'Save template'):name;if(!n)return;await writeBoard(newId(),n,s,a,to);if(to==='templates')toast('Saved as a template');return true});
 const start=make=>async e=>{e.currentTarget.disabled=true;try{await make()}catch(x){console.error(x);toast('Could not make that board')}};
 const card=(name,text,pic,go,...more)=>el('article',{cls:'boardcard'},el('button',{cls:'face',onclick:go},pic,el('b',{textContent:name}),el('span',{textContent:text})),more.length?el('div',{cls:'acts'},...more):'');
 const boards=x.boards.slice().sort((a,b)=>b.updated-a.updated);
 H.replaceChildren(el('div',{cls:'hometop'},el('h1',{},'Music Board'),el('span',{cls:'push'}),B('Open a file',()=>native?native.postMessage({type:'open',kind:'project'}):$('openF').click()),B('Settings',openSettings),B('Help',openGuide)),
  el('h2',{},'Your boards'),el('div',{cls:'shelf'},el('button',{cls:'newboard',onclick:start(()=>createBoard('New board',blank()))},el('b',{},'+'),'New board'),
   ...boards.map(b=>card(b.name,`${b.bpm} BPM, ${b.key}. ${when(b.updated)}`,picture(b.secs),()=>openBoard(b.id),B('Rename',rename('boards',b)),B('Copy',copy(b,'boards',(b.name+' copy').slice(0,40)),'Make a copy of this board'),B('Template',copy(b,'templates'),'Save as a template'),B('Delete',remove('boards',b))))),
  el('h2',{},'Start from a template'),el('div',{cls:'shelf'},
   ...x.templates.map(b=>card(b.name,`Yours. ${b.bpm} BPM, ${b.key}`,picture(b.secs),start(async()=>createBoard(b.name,await store.get('b-'+b.id),await store.get('a-'+b.id))),B('Rename',rename('templates',b)),B('Delete',remove('templates',b)))),
   ...BUILTIN.map(b=>{const s=b.make();return card(b.name,b.text,picture(about('','',s).secs),start(()=>createBoard(b.id==='t-blank'?'New board':b.name,b.make())))})));
}
// On the homepage, Delete works on the outlined board: the last one pointed at or reached with Tab.
let aimed=null;const aim=e=>{const c=e.target.closest?.('.boardcard')||null;if(c===aimed)return;aimed?.classList.remove('aimed');aimed=c;c?.classList.add('aimed')};
$('home').addEventListener('pointermove',aim);$('home').addEventListener('focusin',aim);
addEventListener('keydown',e=>{if(!document.body.classList.contains('athome')||e.repeat||e.metaKey||e.ctrlKey||!['Backspace','Delete'].includes(e.key)||document.querySelector('dialog'))return;const c=aimed?.isConnected?aimed:null;if(!c)return toast('Point at a board first, then press Delete');e.preventDefault();const b=[...c.querySelectorAll('.acts button')].find(b=>b.textContent==='Delete');b?b.click():toast('The built-in templates stay, so you always have a place to start')});
async function goHome(){stop();await flush();open=null;document.body.classList.add('athome');document.title='Music Board';await drawHome()}
$('goHome').onclick=goHome;
$('boardName').onchange=e=>{const n=e.target.value.trim()||'Untitled';e.target.value=open.name=n;document.title=n+' · Music Board';keep()};$('boardName').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('asTemplate').onclick=async()=>{const n=await askName('Name this template',open.name,'Save template');if(!n)return;try{await writeBoard(newId(),n,clone(st),custom.length?custom:null,'templates');toast('Saved. You will find it on the homepage under templates.')}catch(e){console.error(e);toast('The template could not be saved')}};
// ---------- project files ----------
$('save').onclick=()=>save(new Blob([JSON.stringify({app:'musicboard',name:open.name,st,custom})],{type:'application/json'}),fileName()+'.json','Saved to your Downloads folder');
$('openF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let d;try{d=JSON.parse(await f.text());if(!valid(d))throw 0}catch(x){return toast('That file is not a Music Board project')}
 const sounds=(Array.isArray(d.custom)?d.custom:[]).filter(c=>/^my\d+$/.test(c?.id)&&/^data:[^,]*;base64,/.test(c.data)).map(c=>({id:c.id,name:String(c.name).slice(0,24),data:c.data}));await createBoard(String(d.name||f.name.replace(/\.json$/i,'')).slice(0,40),d.st,sounds);toast('Opened as a new board')};
window.nativeFile=(kind,name,b)=>{const f=new File([b64(b)],name,{type:kind==='sound'?'audio/wav':'application/json'});return(kind==='sound'?$('soundF'):$('openF')).onchange({target:{files:[f],value:''}})};
// ---------- start ----------
(async()=>{
 await loadLook();
 try{const x=await store.get('index');if(!x){
  // First start after the update: bring over the one board from before. The old copy is left where it was.
  let old=null;try{old=native?window.NATIVE_STATE:JSON.parse(localStorage.getItem('musicboard'))}catch(e){}
  await store.put('index',newIndex());if(valid(old))await writeBoard(newId(),'My first board',old.st,old.custom?.length?old.custom:null)}
  await drawHome()}catch(e){console.error(e);$('home').textContent='Your boards could not be read. Close any other Music Board windows and reload.'}
 frame();
})();
