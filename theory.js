'use strict';
// Keys, scales and chords. Everything is written around D and moved by the Key control (st.key).
const NOTE=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
// easy = the five notes used by the simple note rows, in the same order for every scale
const SCALES={
 minor:{name:'Minor',pc:[0,2,3,5,7,8,10],easy:[0,3,5,7,10]},
 major:{name:'Major',pc:[0,2,4,5,7,9,11],easy:[0,2,4,7,9]},
 dorian:{name:'Dorian',pc:[0,2,3,5,7,9,10],easy:[0,3,5,7,10]},
 harmonic:{name:'Harmonic minor',pc:[0,2,3,5,7,8,11],easy:[0,3,5,7,11]}};
const QUAL={maj:['',[0,4,7]],m:['m',[0,3,7]],7:['7',[0,4,7,10]],maj7:['maj7',[0,4,7,11]],m7:['m7',[0,3,7,10]],add9:['add9',[0,4,7,14]],m9:['m9',[0,3,7,10,14]],sus2:['sus2',[0,2,7]],sus4:['sus4',[0,5,7]],dim:['dim',[0,3,6]],aug:['aug',[0,4,8]]};
// The six original chords, voiced by hand: [bass root, voicing, pluck notes, pitch class, suffix]
const CH={Dm:[26,[57,60,64,65],[62,65,69,72,76],2,'m'],Bb:[34,[57,60,62,65],[58,65,69,72,74],10,''],Gm:[31,[58,62,65,69],[62,65,67,70,74],7,'m'],Am:[33,[55,60,64,67],[60,64,67,69,76],9,'m'],C:[36,[55,60,62,64],[60,64,67,74,76],0,''],F:[29,[57,60,64,67],[60,65,69,72,76],5,'']};
const madeChords={};
// Any other chord is stored as "pitch class:quality", for example "4:m7".
function chordOf(code){
 if(Object.hasOwn(CH,code))return CH[code];if(Object.hasOwn(madeChords,code))return madeChords[code];
 const m=/^(\d|1[01]):(\w+)$/.exec(code);if(!m||!Object.hasOwn(QUAL,m[2]))return null;
 const pc=+m[1],[suf,iv]=QUAL[m[2]],pcs=[...new Set(iv.map(i=>(pc+i)%12))],all=[];
 for(let n=55;n<96;n++)if(pcs.includes(n%12))all.push(n);
 return madeChords[code]=[26+(pc+10)%12,all.slice(0,Math.max(4,pcs.length)),all.filter(n=>n>=58).slice(0,5),pc,suf];
}
function inKey(scale){
 if(scale==='minor')return['Dm','4:dim','F','Gm','Am','Bb','C'];
 const P=SCALES[scale].pc;
 return P.map((p,i)=>{const at=k=>P[(i+k)%7]+(i+k>6?12:0)-p,q=Object.keys(QUAL).find(k=>QUAL[k][1].join()===[0,at(2),at(4)].join());return(p+2)%12+':'+q});
}
// A simple-row note, moved to the matching step of another scale.
const easyMidi=(m,scale)=>{const r=m-62,o=Math.floor(r/12),i=SCALES.minor.easy.indexOf(r-o*12);return i<0?m:62+o*12+SCALES[scale].easy[i]};
const inScale=(m,scale)=>SCALES[scale].pc.includes(((m-62)%12+12)%12);
