'use strict';
// Every explanation on the board. Loaded before app.js.
const HELP={
 play:['Play and Stop','Starts or stops the music. You can also press Space.'],
 mode:['This section / Whole song','<b>This section</b> repeats only the selected box, which is best while you are building. <b>Whole song</b> plays all the boxes from left to right, starting at the selected one.'],
 rec:['Record','Turn it on, then play with your keyboard. What you play lands on the nearest square. Number keys play drums, A to L play notes. Turn it off when you are done.'],
 bloom:['Bloom','How open the sound is. Low is dark and muffled, high is bright and wide. You can also drag the flower up or down. Each section has its own bloom.'],
 bpm:['Speed','Beats per minute. 130 is house music, 90 is relaxed, 150 is fast.'],
 swing:['Swing','Delays every second step a little so the beat feels more human. 0% is exact and straight.'],
 key:['Key','Moves all the notes up or down together. Use it to match a singer or another track. Drums stay the same.'],
 vol:['Volume','How loud the whole board is. To change one sound, use the slider on its row.'],
 file:['Undo, Save, Open, Export','<b>Undo</b> takes back your last change. <b>Save</b> keeps a project file you can edit later. <b>Open</b> loads one. <b>Export WAV</b> makes a music file to share or use in a video. It exports the whole song or only this section, whichever is switched on.'],
 cards:['Song sections','Each box is one part of your song, such as an intro or a drop. Wider boxes last longer. The yellow line shows its bloom. Click a box to edit it.'],
 pattern:['Pattern','The beats and notes inside this section. Two sections can share one pattern, and then an edit changes both. Use Duplicate to get a separate copy.'],
 bars:['Bars','How long this section lasts. One bar is 4 kicks. The grid shows 2 bars, and they repeat until the section ends.'],
 chords:['Chords','The harmony, one chord per bar, repeating every 4 bars. Bass, plucks, keys and pad follow it by themselves. Chords with an m usually sound sadder.'],
 sections:['Add, Duplicate, Move, Delete','<b>Add section</b> makes an empty part. <b>Duplicate</b> copies this one so you can make a variation. <b>Move</b> changes its place in the song.'],
 sound:['Sounds','Click a name to hear it and open its settings at the bottom. Colors: orange is drums, yellow is rare percussion, green plays notes, purple plays chords.'],
 ms:['M and S','<b>M</b> is mute: silences this sound. <b>S</b> is solo: plays only this sound. You can solo several at once.'],
 rowvol:['Sound volume','How loud this one sound is in the mix.'],
 steps:['Beat squares','Time runs from left to right. Click to add or remove a hit, drag to paint many, right-click for a softer hit. The numbers count the beats, with 4 squares in each.'],
 space:['Space','Adds room around the sound. Low is close and dry, high is far away in a big hall.'],
 echo:['Echo','Repeats the sound, bouncing left and right in time with the beat.'],
 pan:['Left / right','Where the sound sits between your two speakers. Spreading sounds out makes each one easier to hear.'],
 pitch:['Pitch','Makes this sound higher or lower. 12 steps is one octave.'],
 length:['Length','How long each note is held.'],
 tools:['Surprise me and Clear','<b>Surprise me</b> writes a random idea for this sound only. <b>Clear</b> empties it. Undo brings the old one back.'],
 notes:['Note rows','Higher rows are higher notes. Every row fits the key, so nothing here sounds wrong. Click a row name to hear it.'],
 add:['Your own sound','Load a WAV or MP3 and it becomes a new row. Short sounds work best, like a clap, a voice or a door.']};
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
function openGuide(){closeTip();if(document.querySelector('dialog'))return;const d=document.createElement('dialog');d.className='guide';
 const list=ks=>'<dl>'+ks.map(k=>`<dt>${HELP[k][0]}</dt><dd>${HELP[k][1]}</dd>`).join('')+'</dl>';
 d.innerHTML=`<header><h2>How to use your music board</h2><button class="solid" data-x>Close</button></header><div class="body">
 <h3>Make your first beat</h3><ol><li>Press <b>Play</b>. Keep it running while you change things.</li><li>Click squares in the Kick and Hand slap rows and listen.</li><li>Click <b>Handpan</b>, then add 3 or 4 notes at the bottom.</li><li>Drag the flower up to open the sound.</li><li>Press <b>Duplicate</b>, change a few squares, and you have a second part.</li><li>Switch to <b>Whole song</b>, then press <b>Export WAV</b>.</li></ol>
 <h3>Keyboard</h3><table><tr><td><kbd>Space</kbd></td><td>Play or stop</td></tr><tr><td><kbd>1</kbd> to <kbd>0</kbd></td><td>Play the first 10 sounds, Kick to Gong</td></tr><tr><td><kbd>A</kbd> to <kbd>L</kbd>, <kbd>;</kbd></td><td>Play notes, low to high, on the selected sound</td></tr><tr><td><kbd>R</kbd></td><td>Record on or off</td></tr><tr><td><kbd>Cmd</kbd> <kbd>Z</kbd></td><td>Undo</td></tr><tr><td><kbd>?</kbd></td><td>Open this guide</td></tr></table>
 <h3>Top bar</h3>${list(['play','mode','rec','bloom','bpm','swing','key','vol','file'])}<h3>Song</h3>${list(['cards','pattern','bars','chords','sections'])}<h3>Beat grid</h3>${list(['sound','ms','rowvol','steps','add'])}<h3>Sound settings</h3>${list(['space','echo','pan','pitch','length','tools','notes'])}
 <h3>Tips for a clean mix</h3><ul><li>Leave empty squares. Space makes each beat stand out.</li><li>Put two drums on different squares, not the same one.</li><li>If it sounds crowded, mute sounds one by one until it clears.</li><li>Bring sounds in one at a time, and open the bloom slowly.</li></ul></div>`;
 d.querySelector('[data-x]').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>d.remove();document.body.append(d);d.showModal();d.querySelector('.body').scrollTop=0}
document.getElementById('help').onclick=openGuide;
addEventListener('keydown',e=>{if(e.key==='?'&&!e.target.matches('input[type=text]')){e.preventDefault();openGuide()}});
