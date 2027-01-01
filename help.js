'use strict';
// Every explanation on the board. Loaded before app.js.
const HELP={
 play:['Play and Stop','Starts or stops the music. You can also press Space.'],
 mode:['This section / Whole song','<b>This section</b> repeats only the selected box, which is best while you are building. <b>Whole song</b> plays all the boxes from left to right, starting at the selected one. Press W to switch.'],
 rec:['Record','Turn it on, then play with your keyboard. What you play lands on the nearest square. Number keys play drums, A to L play notes, Z and X change the octave. With Click on, you get 4 clicks before it starts.'],
 bloom:['Bloom','How open the sound is. Low is dark and muffled, high is bright and wide. You can also drag the flower up or down. Each section has its own bloom. To make it move, use <b>Over time</b> in the Studio look.'],
 metro:['Click','A metronome. It helps you play in time and is never exported. Shortcut: C.'],
 midi:['MIDI keyboard','Connects a music keyboard you plug in, and it records how hard you press. This works in Chrome and Edge. The Mac app cannot do it, so use the keys A to L there, with Z and X for lower and higher.'],
 scale:['Scale','The family of notes your music uses. Minor is moody, Major is bright, Dorian is warm and a little hopeful, Harmonic minor is dramatic. Chords that fit the old scale change to fit the new one.'],
 bpm:['Speed','Beats per minute. 130 is house music, 90 is relaxed, 150 is fast.'],
 swing:['Swing','Delays every second step a little so the beat feels more human. 0% is exact and straight.'],
 key:['Key','Moves all the notes up or down together. Use it to match a singer or another track. Drums stay the same.'],
 vol:['Volume','How loud the whole board is. To change one sound, use the slider on its row.'],
 file:['Saving and exporting','Your board saves itself. <b>Save as template</b> keeps a copy on the homepage to start new boards from. <b>Save file</b> makes a project file for backup or another computer. <b>Export</b> makes music: one WAV, or each sound in its own file.'],
 cards:['Song sections','Each box is one part of your song, such as an intro or a drop. Wider boxes last longer, and the number is its first bar. The yellow line shows its bloom. Click a box to edit it.'],
 pattern:['Pattern','The beats and notes inside this section. Two sections can share one pattern, and then an edit changes both. Use Duplicate to get a separate copy.'],
 bars:['Bars','How long this section lasts. One bar is 4 beats. The pattern repeats until the section ends.'],
 chords:['Chords','The harmony, one chord per bar, repeating every 4 or 8 bars. Bass, plucks, keys and pad follow it by themselves. The first group in each list always fits your key. The others can add surprise.'],
 keys:['Laptop keyboard','Shows what each key does right now. Press a key and it lights up, or click it here. Hold <b>Shift</b> for the second set. Colored keys play sounds. Press <b>/</b> to hide or show this, and <b>?</b> for the full list.'],
 del:['Deleting','Click what you want gone, so it gets an orange outline, then press <b>Delete</b> on your keyboard. This works for sounds, sections, clips, beats and movement points. To choose many beats, hold Cmd and drag a box around them. You are asked once each time, and <b>Undo</b> brings it back.'],
 sections:['Add, Duplicate, Move, Delete','<b>Add section</b> makes an empty part. <b>Duplicate</b> copies this one so you can make a variation. <b>Move</b> changes its place in the song.'],
 sound:['Sounds','Click a name to hear it and open its settings at the bottom. Oranges are drums, yellows are rare percussion, blues and greens play notes, purples and pinks play chords.'],
 ms:['On and S','The numbered button turns a sound on or off. <b>S</b> is solo: plays only this sound. You can solo several at once.'],
 msC:['M and S','<b>M</b> is mute: this sound goes silent. <b>S</b> is solo: plays only this sound. You can solo several at once.'],
 rowvolC:['Row volume','How loud this one sound is. The Volume at the top changes everything. Double-click to reset it.'],
 notesC:['Note rows','Higher rows are higher notes. Every row fits your key, so you cannot hit a wrong note. Click a row name to hear it.'],
 look:['Settings','Choose how the board looks. <b>Classic</b> is the original, simple board. <b>Studio</b> adds the timeline, mixer, effects, synths, voice recording and movement over time. Your music is the same in both.'],
 rowvol:['Volume and left / right','Drag a box sideways to change it, double-click to reset it. The thin bar shows how loud the sound is right now.'],
 steps:['Beat squares','Time runs from left to right. Click to add or remove a hit, drag to paint many, right-click for a softer hit. The numbers count the beats. In the note rows, hold Shift and drag to make a note longer.'],
 space:['Space','Adds room around the sound. Low is close and dry, high is far away in a big hall.'],
 echo:['Echo','Repeats the sound, bouncing left and right in time with the beat.'],
 pan:['Left / right','Where the sound sits between your two speakers. Spreading sounds out makes each one easier to hear.'],
 pitch:['Pitch','Makes this sound higher or lower. 12 steps is one octave.'],
 length:['Length','How long each note is held.'],
 tools:['Surprise me and Clear','<b>Surprise me</b> writes a random idea for this sound only. <b>Clear</b> deletes its beats in this pattern. <b>Delete sound</b> removes the whole row. Undo brings either one back. An original sound can also be added again later from <b>Add a sound</b>, Originals.'],
 notes:['Note rows','Higher rows are higher notes. <b>Simple</b> shows only notes that always sound good. <b>Whole scale</b> shows every note in your key. <b>Every note</b> adds the ones outside it. Click a row name to hear it.'],
 add:['Add a sound','Opens a collection of ready-made drums, percussion, instruments and effects. Click one to hear it, then press <b>Add</b>. Each becomes a new row. To use your own, press <b>Add your own sound</b> there and load a WAV or MP3. Longer ones open in the editor, where you can trim, fit and chop them.'],
 mic:['Record your voice','Records from your microphone while the section plays, so you stay in time. Then trim it, fit it to the beat or chop it into pieces you can play with A to L.'],
 synth:['Synth','Makes a new sound from scratch. Pick a starting point, then shape it. You can add several.'],
 view:['Beats and Song','<b>Beats</b> shows the squares for one section. <b>Song</b> shows every sound across the whole song, like a timeline.'],
 patlen:['Pattern length','How many bars before the squares repeat. Making it longer copies what you have. Making it shorter removes what no longer fits.'],
 gridsize:['Square size','How much time one square covers. 1/16 is normal, 1/32 is for fast rolls, and triplets fit three in the space of two.'],
 lane:['Loudness and Length','Drag the bars up or down to set each note. At the bottom, Length means the normal length for that sound.'],
 mixer:['Mixer','Every sound side by side. The slider is volume and the meter shows its level. Below are left / right, Space (Sp) and Echo (Ec). Click a name for its effects.'],
 tone:['Filter and tone','<b>Filter</b> makes the sound darker as you lower it. Low, Middle and High turn each part of the sound up or down. Lower the Low on anything that is not bass or kick for a cleaner mix.'],
 punch:['Punch','<b>Squeeze</b> evens out loud and quiet moments, which helps voices. <b>Dirt</b> adds warm distortion.'],
 pump:['Pumping','How much the music dips each time the kick hits. This is the breathing feel of house music.'],
 how:['How it plays','<b>One at a time</b> stops the last hit when a new one starts. <b>Follow Bloom and the kick</b> makes this sound open, close and pump with the music.'],
 time:['Over time','Draw how something changes during this section, such as a filter that opens before the drop. Click to add points and drag them.'],
 wave:['Wave','The raw tone. <b>Width</b> spreads it out, <b>Deep layer</b> adds a low note underneath.'],
 synfilter:['Synth filter','<b>Open</b> is brightness. <b>Ring</b> makes the edge whistle. <b>Sweep</b> opens the filter at the start of each note.'],
 adsr:['Shape','How each note starts, falls, holds and ends. Short values give plucks, long values give strings.']};
const ABOUT={kick:'The deep pulse. It also makes the music dip for a moment so it can punch through.',clap:'Usually on beats 2 and 4.',hat:'A short metal tick that gives drive.',shaker:'Soft movement between the beats.',bone:'A dry, high click.',claypot:'A hollow clay drum that bends upward.',water:'A falling drop of water.',slap:'An open-hand drum slap.',lowdrum:'A warm hand drum.',gong:'A long metal tone. Once per section is enough.',bass:'The low notes. Keep it off the kick so both stay clear.',harp:'Plucked strings that follow the chords.',handpan:'A soft steel drum, good for the main melody.',kalimba:'A small thumb piano, brighter than the handpan.',bowl:'A long shimmering tone. Use just a few.',roll:'The rolling chord from the ending you liked.',keys:'Gentle electric piano chords.',pad:'A warm layer that fills the background.',swell:'A reversed chord that rises. It takes about 14 squares to reach its peak, so place it before a big moment.'};
// ---- the small i buttons ----
const info=k=>{const b=document.createElement('button');b.type='button';b.className='i';b.textContent='i';b.dataset.help=k;b.setAttribute('aria-label','What is '+(HELP[k]?.[0]||'this sound')+'?');return b};
const tip=document.createElement('div');tip.id='tip';tip.setAttribute('role','status');tip.hidden=true;document.body.append(tip);let tipFor=null;
const closeTip=()=>{tip.hidden=true;tipFor?.classList.remove('on');tipFor=null};
addEventListener('click',e=>{const b=e.target.closest?.('button.i');if(!b){if(!e.target.closest?.('#tip'))closeTip();return}e.preventDefault();e.stopPropagation();if(tipFor===b)return closeTip();closeTip();tipFor=b;b.classList.add('on');
 const k=b.dataset.help,h=document.createElement('b'),p=document.createElement('p');if(k.startsWith('about:')){h.textContent=b.dataset.name;p.textContent=ABOUT[k.slice(6)]||'A sound you added yourself.'}else{h.textContent=HELP[k][0];p.innerHTML=HELP[k][1]}
 tip.replaceChildren(h,p);tip.hidden=false;const r=b.getBoundingClientRect(),w=tip.offsetWidth,t=tip.offsetHeight;tip.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2))+'px';tip.style.top=(r.bottom+t+16<innerHeight?r.bottom+8:Math.max(10,r.top-t-8))+'px'},true);
addEventListener('keydown',e=>{if(e.key==='Escape')closeTip()});addEventListener('scroll',closeTip,true);addEventListener('resize',closeTip);
document.querySelectorAll('[data-i]').forEach(x=>{const b=info(x.dataset.i);x.dataset.at==='after'?x.after(b):x.append(b)});
// ---- the full guide ----
// Keys in the guide: [keys, what they do, Studio only]. Small words and + are shown as plain text.
const KEYLIST={'Play':[['Space','Play or stop'],['1 to 0','Play the first 10 sounds, Kick to Gong'],['A to L and ;','Play notes, low to high, on the selected sound'],['Z and X','Those notes one octave lower or higher'],['R','Record what you play'],['W','Switch between this section and the whole song'],['C','Click on or off',1]],
 'Beats and notes':[['← ↑ ↓ →','Move around the squares. Go left past the first square to reach the sound itself'],['Return','Add or remove a beat'],['Shift + Return','Make a beat softer, or normal again'],['Shift + ← ↑ ↓ →','Choose several squares. Return then fills them, Delete clears them'],['Option + ← →','Jump a whole beat'],['Option + ↑ ↓','Go to another sound, also from the note rows'],['B','Jump between the beat rows and the note rows'],['U','Choose every beat in this row'],["'",'Make a note longer. With Shift, shorter'],['Delete','Delete what you chose. Asks once'],['Esc','Clear your choice. Press again to hide the outline']],
 'Sounds':[['Shift + 1 to 0','Choose one of the first 10 sounds'],['M and N','Mute, or solo: play only this sound'],['- and =','This sound quieter or louder'],['Shift + - and =','The whole board quieter or louder'],['[ and ]','Close or open the bloom'],['Shift + [ and ]','Slower or faster'],['Shift + A','Add a sound'],['Shift + Y','Add a synth',1],['Shift + V','Record your voice',1],['T','Next tab at the bottom',1],['Shift + M','Mixer',1],['O','Turn this sound off or on in this section',1]],
 'Sections':[[', and .','Previous or next section'],['Shift + , and .','Move this section left or right'],['Shift + D','Duplicate this section'],['Shift + N','New empty section'],['Shift + B','Switch between Beats and Song',1]],
 'Everything else':[['Cmd + Z','Undo. Add Shift to redo'],['/','Show or hide the laptop keyboard'],['?','Open this guide'],['Shift + S','Settings'],['Shift + E','Export'],['Shift + F','Save file'],['Shift + T','Save as template'],['Shift + H','Back to all boards'],['Cmd and drag','Select many beats with the mouse']],
 'On the homepage':[['← ↑ ↓ →','Choose a board'],['Return','Open it'],['N','New board'],['R C T','Rename, copy, or save as template'],['Delete','Delete it. Asks once'],['O','Open a file'],['S','Settings']],
 'In popups':[['← ↑ ↓ →','Move between the buttons'],['Return','Press the button'],['Esc','Close']]};
const keyGuide=old=>'<p>Nearly everything works from the keyboard. The picture at the bottom shows what each key does, lights up as you press, and can be clicked. Hold Shift to see the second set. Your computer shortcuts are left alone, and the keys rest while you type a name.</p>'+Object.entries(KEYLIST).map(([h,rows])=>`<h4>${h}</h4><table class="keylist">${rows.filter(r=>!old||!r[2]).map(([k,t])=>`<tr><td>${keycaps(k)}</td><td>${t}</td></tr>`).join('')}</table>`).join('');
const keycaps=k=>k.split(' ').map(x=>['to','and','or','drag','+'].includes(x)?x:`<kbd>${x}</kbd>`).join(' ');
function openGuide(){closeTip();if(document.querySelector('dialog'))return;const d=document.createElement('dialog');d.className='guide';
 const old=document.body.classList.contains('classic'),only=['metro','midi','scale','view','patlen','gridsize','mic','synth','lane','tone','punch','pump','how','time','mixer','wave','synfilter','adsr'];
 const list=ks=>'<dl>'+ks.filter(k=>!old||!only.includes(k)).map(k=>old&&HELP[k+'C']?k+'C':k).map(k=>`<dt>${HELP[k][0]}</dt><dd>${HELP[k][1]}</dd>`).join('')+'</dl>';
 d.innerHTML=`<header><h2>How to use your music board</h2><button class="solid" data-x>Close</button></header><div class="body">
 <h3>Make your first beat</h3><ol><li>Press <b>Play</b>. Keep it running while you change things.</li><li>Click squares in the Kick and Hand slap rows and listen.</li><li>Click <b>Handpan</b>, then add 3 or 4 notes at the bottom.</li><li>Drag the flower up to open the sound.</li><li>Press <b>Duplicate</b>, change a few squares, and you have a second part.</li><li>${old?'Press':'Look at it under <b>Song</b>, then press'} <b>Export</b>.</li></ol>
 <h3>Boards and templates</h3><p>The homepage holds all your boards. Each one saves itself as you work. Press <b>Save as template</b> to keep a board as a starting point: new boards made from it are copies, so the template never changes.</p><h3>Settings</h3><p>${HELP.look[1]}</p>${old?'':`<h3>Use your voice</h3><ol><li>Put on headphones and press <b>Record your voice</b>.</li><li>Drag Start and End to trim it, then choose how many bars it should last.</li><li>Press <b>At each word or hit</b> to chop it, then <b>Put slices on the grid</b>.</li><li>Move the slices around, or play them with A to L.</li></ol>`}<h3>Keyboard</h3>${keyGuide(old)}
 <h3>Top bar</h3>${list(['play','rec','mode','metro','midi','bloom','bpm','swing','vol','key','scale','file'])}<h3>Song</h3>${list(['view','cards','pattern','bars','chords','sections'])}<h3>Beat grid</h3>${list(['del','sound','ms','rowvol','steps','patlen','gridsize','mic','add','synth'])}<h3>Sound settings</h3>${list(['notes','lane','tools','tone','punch','pump','space','echo','pan','pitch','length','how','time','mixer','wave','synfilter','adsr'])}
 <h3>Tips for a clean mix</h3><ul><li>Leave empty squares. Space makes each beat stand out.</li><li>Put two drums on different squares, not the same one.</li><li>If it sounds crowded, mute sounds one by one until it clears.</li><li>Bring sounds in one at a time, and open the bloom slowly.</li></ul></div>`;
 d.querySelector('[data-x]').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>d.remove();document.body.append(d);d.showModal();d.querySelector('.body').scrollTop=0}
document.getElementById('help').onclick=openGuide;
addEventListener('keydown',e=>{if(e.key==='?'&&!e.target.matches('input[type=text]')){e.preventDefault();openGuide()}});
