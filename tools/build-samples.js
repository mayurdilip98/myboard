// Renders every instrument to samples/*.wav and packs them into samples.js for the board.
// Run from the project folder:  node tools/build-samples.js
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(__dirname,'make_bloom.js'),'utf8');
const head=src.slice(0,src.indexOf('// ---------- harmony')).replace('DUR=142.8','DUR=1').replace("const fs=require('fs');",'');
const rare=src.slice(src.indexOf('// rare instruments'),src.indexOf('// how open'));
const body=`
const padNote=m=>{const f=hz(m),det=[-.09,.02,.11],ph=det.map(()=>rnd()),s=new SVF();return mk(7,t=>{let x=0;for(let k=0;k<3;k++){const dt=f*2**(det[k]/12)*(1+.0012*Math.sin(TAU*4.6*t+k*2))/SR;ph[k]=(ph[k]+dt)%1;x+=2*ph[k]-1-blep(ph[k],dt)}s.run(x/3,2200,.8);return s.lp})};
const rev=m=>{const s=harp(m,3.5,.5),n=Math.round(1.6*SR),o=new Float32Array(n);for(let k=0;k<n;k++){const x=k/n;o[k]=(s[n-1-k]||0)*x*x*Math.min(1,(n-k)/500)}return o};
return {SR,S:{kick:{0:kick},clap:{0:clap},hat:{0:tin},shaker:{0:SH[0]},bone:{0:bone},claypot:{0:udu},water:{0:water(640,1.5)},slap:{0:slap},lowdrum:{0:low},gong:{0:gong(38,4)},
bass:{26:bassN(26,3.2,400),31:bassN(31,3.2,400),36:bassN(36,3.2,400)},
harp:Object.fromEntries([38,45,57,62,67,72,77,82].map(m=>[m,harp(m,3.5,.45)])),
handpan:Object.fromEntries([62,69,76,83].map(m=>[m,hpan(m,1)])),kalimba:Object.fromEntries([62,69,76,83].map(m=>[m,kal(m,.9)])),
bowl:{57:bowl(57,4.5),65:bowl(65,4.5),74:bowl(74,4)},keys:{57:keys(57,2.4),64:keys(64,2.4)},pad:{55:padNote(55),62:padNote(62),69:padNote(69)},swell:{60:rev(60),67:rev(67),74:rev(74)}}};`;
const {SR,S}=new Function('require','process',head+rare+body)(require,{argv:[]});
const out={};let bytes=0;
for(const k in S){out[k]={};for(const m in S[k]){const a=S[k][m];let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v));
 let n=a.length;while(n>1&&Math.abs(a[n-1])<pk*.0004)n--;const g=.95/pk,b=Buffer.alloc(44+n*2);
 b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)b.writeInt16LE(Math.round(a[i]*g*32767),44+i*2);
 fs.writeFileSync(path.join(ROOT,'samples',k+(m==0?'':'-'+m)+'.wav'),b);out[k][m]={peak:+pk.toFixed(3),wav:b.toString('base64')};bytes+=b.length;
 console.log(k,m,'peak',pk.toFixed(2),'sec',(n/SR).toFixed(2))}}
fs.writeFileSync(path.join(ROOT,'samples.js'),'window.SAMPLES='+JSON.stringify(out)+';');console.log((bytes/1e6).toFixed(1)+' MB');
