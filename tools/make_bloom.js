// Original organic-house track. 130 BPM, D minor. Everything synthesised here.
const fs=require('fs');
const SR=48000,BPM=130,BARS=76,BEAT=60/BPM,BAR=4*BEAT,S16=BEAT/4,DUR=142.8,N=Math.round(DUR*SR),TAU=2*Math.PI;
let seed=7;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const nz=()=>rnd()*2-1,hz=m=>440*2**((m-69)/12),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const bus=()=>[new Float32Array(N),new Float32Array(N)];
const B={kick:bus(),drum:bus(),bass:bus(),pluck:bus(),pad:bus(),vox:bus(),fx:bus(),rev:bus(),dly:bus()};
const SW=0.10; // swing: delay of odd 16ths, in 16ths
const T=(bar,st)=>bar*BAR+(st+(Math.floor(st)%2?SW:0))*S16;
function put(sig,t,g,pan,b,rev=0,dly=0){const i0=Math.round(t*SR);if(i0<0)return;const a=(pan+1)*Math.PI/4,l=Math.cos(a)*g*1.414,r=Math.sin(a)*g*1.414;
 const[L,R]=B[b],[VL,VR]=B.rev,[DL,DR]=B.dly;for(let i=0;i<sig.length&&i0+i<N;i++){const s=sig[i],k=i0+i;L[k]+=s*l;R[k]+=s*r;if(rev){VL[k]+=s*l*rev;VR[k]+=s*r*rev}if(dly){DL[k]+=s*l*dly;DR[k]+=s*r*dly}}}
// state-variable filter
class SVF{constructor(){this.a=0;this.b=0}run(x,f,q){if(f!==this.f||q!==this.q){this.f=f;this.q=q;const w=Math.PI*clamp(f,20,SR*.45)/SR,w2=w*w;this.g=w<.35?w*(1+w2*(1/3+w2*(2/15+w2*17/315))):Math.tan(w);this.k=1/q;this.h=1/(1+this.g*(this.g+this.k))}const g=this.g,k=this.k,h=this.h;const v3=x-this.b,v1=h*this.a+g*h*v3,v2=this.b+g*v1;this.a=2*v1-this.a;this.b=2*v2-this.b;this.lp=v2;this.bp=v1*k;this.hp=x-k*v1-v2;return v2}}
const blep=(p,d)=>p<d?(p/=d,p+p-p*p-1):p>1-d?(p=(p-1)/d,p*p+p+p+1):0;
const mk=(d,f)=>{const n=Math.round(d*SR),o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=f(i/SR,i);const fd=Math.min(n,240);for(let i=0;i<fd;i++)o[n-1-i]*=i/fd;return o};

// ---------- drums ----------
const kick=(()=>{let p=0,s=new SVF();return mk(.42,t=>{const f=47+115*Math.exp(-t*38)+260*Math.exp(-t*260);p+=f/SR;const c=nz()*Math.exp(-t*420);s.run(c,3200,.8);return Math.tanh(1.5*Math.sin(TAU*p)*Math.exp(-t*7.5)*Math.min(1,t*1500))+s.lp*.35})})();
const clap=(()=>{const s=new SVF();return mk(.32,t=>{let e=0;for(const d of[0,.011,.021])if(t>=d)e=Math.max(e,Math.exp(-(t-d)*(d==.021?17:150)));s.run(nz()*e,1500,1.1);return s.bp*1.5+s.hp*.16})})();
const hat=(d,f)=>{const s=new SVF();return mk(d*5,t=>{s.run(nz()*Math.exp(-t/d)*Math.min(1,t*3000),f,.9);return s.hp})};
const shk=()=>{const s=new SVF();return mk(.1,t=>{s.run(nz()*Math.sin(Math.PI*clamp(t/.085,0,1))**1.6,6200,1.3);return s.bp})};
const conga=(f,d,slap)=>{let p=0;const s=new SVF();return mk(d*5,t=>{p+=f*(1+.22*Math.exp(-t*55))/SR;s.run(nz()*Math.exp(-t*(slap?90:200)),slap?2400:1100,1.2);return(Math.sin(TAU*p)+.28*Math.sin(TAU*p*1.51)*Math.exp(-t*30))*Math.exp(-t/d)*Math.min(1,t*2500)*(slap?.45:1)+s.bp*(slap?1.1:.5)})};
const wood=f=>mk(.09,t=>(Math.sin(TAU*f*t)+.5*Math.sin(TAU*f*2.43*t))*Math.exp(-t*75)*Math.min(1,t*4000));
const ride=(()=>{const s=new SVF(),fr=[411,587,743,911,1290,1673];return mk(.5,t=>{let x=0;for(const f of fr)x+=Math.sign(Math.sin(TAU*f*3.1*t));s.run(x/6+nz()*.5,8200,.8);return s.hp*Math.exp(-t*9)})})();
// ---------- tonal ----------
const harp=(m,d,br)=>{ // Karplus-Strong string
 const f=hz(m),b=.32,P=SR/f-b,L=Math.floor(P-.2),fr=P-L,ap=(1-fr)/(1+fr),D=new Float32Array(L),g=10**(-3/(f*d));let z=0;
 for(let i=0;i<L;i++){z+=br*(nz()-z);D[i]=z}const pk=Math.max(1,Math.floor(L*.19)),C=D.slice();let mean=0;for(let i=0;i<L;i++){D[i]=C[i]-C[(i+pk)%L]*.8;mean+=D[i]/L}let mx=0;for(let i=0;i<L;i++){D[i]-=mean;mx=Math.max(mx,Math.abs(D[i]))}for(let i=0;i<L;i++)D[i]/=mx;
 let k=0,pv=0,ax=0,ay=0;return mk(Math.min(d,2.2),t=>{const x=D[k],l=(1-b)*x+b*pv;pv=x;const y=ap*l+ax-ap*ay;ax=l;ay=y;D[k]=y*g;k=(k+1)%L;return x*Math.min(1,t*1500)})};
const kal=(m,v)=>{const f=hz(m),th=new SVF();return mk(1.5,t=>{th.run(nz()*Math.exp(-t*260),1900,1);return(Math.sin(TAU*f*t+.5*Math.sin(TAU*f*2*t)*Math.exp(-t*9))*Math.exp(-t*4.2)+.3*v*Math.sin(TAU*f*5.42*t)*Math.exp(-t*26)+.14*v*Math.sin(TAU*f*2.98*t)*Math.exp(-t*13)+th.bp*.4)*Math.min(1,t*900)})};
const keys=(m,d)=>{const f=hz(m);return mk(d+.5,t=>{const e=Math.exp(-t*1.9)*Math.min(1,t*220)*(t>d?Math.exp(-(t-d)*12):1);return Math.sin(TAU*f*t+(1.3*Math.exp(-t*5)+.25)*Math.sin(TAU*f*1.001*t)+.35*Math.exp(-t*24)*Math.sin(TAU*f*9*t))*e})};
const bassN=(m,d,cut)=>{const f=hz(m);let p=0;const s=new SVF(),dt=f*2/SR;let p2=0;return mk(d+.06,t=>{p=(p+f/SR)%1;p2=(p2+dt)%1;const e=Math.min(1,t*250)*(t>d?Math.max(0,1-(t-d)/.06):1);const w=2*p2-1-blep(p2,dt);s.run(w,130+cut*Math.exp(-t*11),1.3);return Math.tanh((Math.sin(TAU*p)*1.05+s.lp*.42)*1.25)*e*(.8+.2*Math.exp(-t*6))})};
function pad(m,t0,d,g,c0,c1,att){const f=hz(m);for(let ch=0;ch<2;ch++){const det=[-.09,.02,.11].map(x=>x+(ch?.035:-.035)),ph=det.map(()=>rnd()),s=new SVF(),n=Math.round((d+1.1)*SR),i0=Math.round(t0*SR),o=B.pad[ch],rv=B.rev[ch],lfo=rnd()*6;
 for(let i=0;i<n&&i0+i<N;i++){const t=i/SR;let x=0;for(let k=0;k<3;k++){const dt=f*2**(det[k]/12)*(1+.0012*Math.sin(TAU*4.6*t+k*2+lfo))/SR;ph[k]=(ph[k]+dt)%1;x+=2*ph[k]-1-blep(ph[k],dt)}
  const e=Math.min(1,t/att)*(t>d?Math.exp(-(t-d)*4.5):1);s.run(x/3,(c0+(c1-c0)*Math.min(1,t/d))*(1+.18*Math.sin(TAU*.31*t+lfo+ch)),.8);const y=s.lp*e*g;o[i0+i]+=y;rv[i0+i]+=y*.45}}}
const FM={a:[[780,1],[1190,.55],[2750,.22]],o:[[480,1],[860,.5],[2500,.12]],u:[[350,1],[700,.3],[2300,.07]]};
const vox=(m0,m1,d,v0,v1)=>{ // wordless formant "voice"
 const A=FM[v0],C=FM[v1],s=A.map(()=>new SVF()),br=new SVF();let p=0;return mk(d+.22,t=>{const gl=clamp((t-.02)/.09,0,1),m=m0+(m1-m0)*gl*gl*(3-2*gl)+.16*Math.sin(TAU*5.3*t)*clamp((t-.18)/.3,0,1),f=hz(m),dt=f/SR;p=(p+dt)%1;
 const src=(2*p-1-blep(p,dt))*.8+nz()*.07,mx=clamp(t/(d*.8),0,1);let y=0;for(let k=0;k<3;k++){s[k].run(src,A[k][0]+(C[k][0]-A[k][0])*mx,k?9:6);y+=s[k].bp*(A[k][1]+(C[k][1]-A[k][1])*mx)}
 return y*Math.min(1,t/.035)*(t>d?Math.exp(-(t-d)*22):1)})};

// ---------- harmony ----------  root bass, voicing, harp notes
const CH={Dm:[26,[57,60,64,65],[62,65,69,72,76]],Bb:[34,[57,60,62,65],[58,65,69,72,74]],Gm:[31,[58,62,65,69],[62,65,67,70,74]],Am:[33,[55,60,64,67],[60,64,67,69,76]],C:[36,[55,60,62,64],[60,64,67,74,76]],F:[29,[57,60,64,67],[60,65,69,72,76]]};
const P1=['Dm','Bb','Gm','Am'],P2=['Bb','C','Dm','Am'],P3=['Gm','Am','Bb','C'];
const prog=b=>b>=74?'Dm':b>=36&&b<40?P2[b%4]:b>=40&&b<44?P3[b%4]:b>=60&&b<68?P2[b%4]:P1[b%4];
const H1=[[[0,69],[3,74],[6,77],[10,76],[12,74]],[[0,72],[3,74],[6,69],[12,67],[14,69]],[[0,70],[3,74],[6,79],[10,77],[12,74]],[[0,76],[3,72],[6,69],[11,72],[14,76]]];
const H2=[[[0,74],[3,77],[6,81],[10,79],[12,77]],[[0,76],[3,79],[6,76],[11,74],[14,72]],[[0,77],[3,76],[6,74],[9,69],[12,72],[14,74]],[[0,72],[4,74],[6,76],[11,79],[14,76]]];
const V1=[[2,69,69,5,'o','a'],[10,72,74,3,'a','a']],V2=[[2,74,72,4,'a','o'],[8,69,69,6,'o','u']],V3=[[2,70,74,6,'o','a'],[11,72,70,3,'a','o']],V4=[[2,72,72,3,'a','a'],[6,76,74,3,'a','o'],[10,72,69,5,'o','u']];
const U1=[[0,77,77,5,'a','a'],[6,74,77,8,'o','a']],U2=[[0,76,79,6,'o','a'],[8,76,74,6,'a','o']],U3=[[0,77,76,4,'a','a'],[5,74,74,8,'a','u']],U4=[[2,72,76,6,'o','a'],[10,74,72,4,'a','u']];

// ---------- arrangement: "bloom", instrumental ----------
// 0 seed | 8 kick | 16 groove | 32 closed bud | 40 opening | 44 bloom | 60 full bloom | 68 petals fall | 75 end
const kicks=[];const inn=(b,a,c)=>b>=a&&b<c;
// rare instruments, all synthesised
const bowl=(m,d)=>{const f=hz(m);return mk(d,t=>{let y=0;for(const[r,a,k]of[[1,1,.7],[2.71,.42,1.3],[5.15,.16,2.6],[8.3,.05,5]])y+=a*Math.exp(-t*k)*(Math.sin(TAU*f*r*t)+Math.sin(TAU*(f*r+.9*r)*t))*.5;return y*(1-Math.exp(-t*28))})};
const hpan=(m,v)=>{const f=hz(m),s=new SVF();return mk(1.9,t=>{s.run(nz()*Math.exp(-t*190),900,1);return(Math.sin(TAU*f*t)*Math.exp(-t*2.7)+.42*v*Math.sin(TAU*f*2.003*t)*Math.exp(-t*4)+.24*v*Math.sin(TAU*f*2.997*t)*Math.exp(-t*6)+.06*v*Math.sin(TAU*f*5.1*t)*Math.exp(-t*18)+s.bp*.5)*Math.min(1,t*600)})};
const water=(f,up)=>{let p=0;return mk(.16,t=>{p+=f*(1+up*(1-Math.exp(-t*26)))/SR;return Math.sin(TAU*p)*Math.exp(-t*30)*Math.min(1,t*900)})};
const udu=(()=>{let p=0;const s=new SVF();return mk(.5,t=>{p+=(118+85*(1-Math.exp(-t*15)))/SR;s.run(nz()*Math.exp(-t*130),700,1.5);return Math.sin(TAU*p)*Math.exp(-t*10)*Math.min(1,t*700)+s.bp*.7})})();
const gong=(m,d)=>{const f=hz(m);return mk(d,t=>(Math.sin(TAU*f*t+1.1*Math.exp(-t*2.5)*Math.sin(TAU*f*1.52*t))+.35*Math.sin(TAU*f*2.41*t)*Math.exp(-t*2))*Math.exp(-t*1.3)*Math.min(1,t*160))};
const bone=mk(.07,t=>(Math.sin(TAU*1730*t)+.6*Math.sin(TAU*2610*t))*Math.exp(-t*85)*Math.min(1,t*4000));
const tin=hat(.045,8200),SH=[0,1,2,3].map(shk),slap=conga(330,.07,1),low=conga(247,.12);
// how open the flower is, 0..1
const open=b=>b<16?.05+b*.012:b<32?.25+(b-16)*.022:b<40?.12+(b-32)*.02:b<44?.3+(b-40)*.1:b<60?.68+(b-44)*.012:b<68?1:Math.max(.25,.8-(b-68)*.09);
const roll=(b,st,name,g,sp)=>{const c=CH[name];[c[0]+12,...c[2]].forEach((m,i)=>put(harp(m,3.5,.42),T(b,st)+i*sp,g*(.85+rnd()*.2),(i-2.5)*.22,'pluck',.5,.15))};
// reversed chord that swells into bar b
const bloom=(b,name,d,g)=>CH[name][2].forEach((m,i)=>{const s=harp(m,3.5,.5),n=Math.round(d*SR),o=new Float32Array(n);for(let k=0;k<n;k++){const x=k/n;o[k]=(s[n-1-k]||0)*x*x*Math.min(1,(n-k)/500)}put(o,T(b,0)-d,g,(i-2)*.35,'pluck',.5,0)});
// one slot per percussion voice: [step, sound, level, pan, reverb]
const SLOTS=[[[3,bone,.3,.6,.3],[7,udu,.62,-.35,.15],[10,water(640,1.5),.52,.75,.4],[15,slap,.46,-.6,.2]],
             [[3,bone,.3,.6,.3],[7,udu,.62,-.35,.15],[11,low,.5,.35,.18],[13,water(820,1.1),.34,-.75,.4]]];
const ORDER=[8,12,16,20]; // each voice arrives alone
const M1=[[[2,74],[6,77]],[[2,72],[9,69]],[[2,74],[6,79],[9,77]],[[5,72],[9,69]]];
const M2=[[[2,77],[6,81],[9,79]],[[2,79],[6,76]],[[2,77],[6,74],[9,69]],[[5,76],[9,74]]];
const HITS={},PH=[];const hit=(b,s,sig,g,pan,rv,nm)=>{put(sig,T(b,s),g,pan,'drum',rv);if(nm.startsWith('perc'))PH.push(T(b,s));if(b>=52&&b<60)(HITS[s]=HITS[s]||new Set()).add(nm)};
for(let b=0;b<BARS-1;b++){
 const o=open(b),beat=inn(b,8,32)||inn(b,44,74),full=inn(b,16,32)||inn(b,44,72),main=inn(b,44,68),peak=inn(b,60,68),name=prog(b),c=CH[name];
 if(beat)for(let k=0;k<4;k++){if(b==31&&k>1)continue;put(kick,T(b,k*4),b<12?.7:.86,0,'kick');kicks.push(T(b,k*4));if(b==52)HITS[k*4]=new Set(['kick'])}
 if(full)hit(b,12,clap,.2,.05,.4,'clap');
 if(inn(b,12,32)||inn(b,44,72))for(const s of[2,6,14])hit(b,s,tin,.11,-.2,.08,'tin');
 if(beat||inn(b,40,44))SLOTS[b%2].forEach(([s,sig,g,pan,rv],i)=>{if(b<32?b>=ORDER[i]:b>=40&&b<44?b>=40+i:b<72||i<2)hit(b,s,sig,g*(.92+rnd()*.12),pan,rv,'perc'+i)});
 if(main||inn(b,24,32))for(const s of[1,5,9])hit(b,s,SH[(s+b)%4],.2,.3,.1,'shaker');
 // bass answers the kick, never lands on it
 if(full){for(const[s,l]of b%2?[[2,1.7],[6,1.7],[14,1.6]]:[[2,1.8],[10,1.8]])put(bassN(c[0],l*S16,120+420*o),T(b,s),.46,0,'bass')}
 else if(inn(b,34,43))put(bassN(c[0],BAR*.95,30),T(b,0),.27,0,'bass');
 // ringing chord from the ending
 if(!full&&b<74||b%2==0)roll(b,0,name,full?.24:b<8?.36:.42,full?.02:.036);
 // plucks, thin: only free steps
 if(b>=4&&b<74){const pt=b%2?[[5,1],[8,3],[14,4]]:[[4,1],[8,2],[11,4]];for(const[s,i]of pt)put(harp(c[2][i],1.7,.2+.3*o),T(b,s),.2*(.88+rnd()*.2),i%2?.5:-.5,'pluck',.3,.2)}
 // handpan melody
 if(inn(b,20,32)||inn(b,36,42)||inn(b,48,74)){for(const[s,m]of(inn(b,36,40)||peak?M2:M1)[b%4])put(hpan(m-(inn(b,20,32)?12:0),.7+.4*o),T(b,s),.27,.1,'pluck',.4,.32)}
 // singing bowl and gong mark the phrases
 if(b%4==0&&b<72)put(bowl(b%8?69:62,5),T(b,0),main?.09:.13,b%8?.5:-.5,'pluck',.7,.1);
 if(b%8==0&&b>=16&&b<72)put(gong(38,4),T(b,0),.12,.2,'pluck',.5,0);
 if(peak)put(bowl(c[1][3]+12,2.2),T(b,0),.06,-.6,'pluck',.8,.2);
 // pad opens like a flower
 c[1].forEach(m=>pad(m,T(b,0),BAR,.05+.028*o,320+1900*o,320+1900*open(Math.min(74,b+1)),b?.3:1.5));
 if(o>.6)pad(c[1][3]+12,T(b,0),BAR,.03*o,900,1900,.5);
}
for(const b of[8,16,24,32,48,52,56,64,68])bloom(b,prog(b),1.6,.2);bloom(44,'Dm',3.2,.3);bloom(60,prog(60),3,.28);bloom(75,'Dm',1.7,.22);
{const cs=Object.entries(HITS).map(([s,v])=>s+':'+[...v].join('+'));console.log('beats per step (main)',cs.join('  '))}
{const c0=CH.Dm;[38,50,...c0[2]].forEach((m,i)=>put(harp(m,3.5,.5),T(75,0)+i*.035,.42,(i-3)*.2,'pluck',.5,.2));put(bowl(62,4),T(75,0),.16,0,'pluck',.6,0);c0[1].forEach(m=>pad(m,T(75,0),1.6,.06,900,300,.1));put(kick,T(75,0),.5,0,'kick',.2)}
// risers, crashes
function noise(t0,d,f0,f1,g,up){for(let ch=0;ch<2;ch++){const s=new SVF(),i0=Math.round(t0*SR);for(let i=0;i<d*SR&&i0+i<N;i++){const x=i/(d*SR);s.run(nz(),f0*(f1/f0)**x,1.2);const y=s.bp*g*(up?x*x:Math.exp(-x*5));B.fx[ch][i0+i]+=y;B.rev[ch][i0+i]+=y*.3}}}
noise(T(41,0),BAR*2.9,400,5000,.07,1);
for(const b of[16,44,60])noise(T(b,0),3,9000,3500,b==44?.08:.05,0);
// vinyl/air texture in the sparse sections
{const s=new SVF();for(let i=0;i<N;i++){const t=i/SR,b=t/BAR,g=b<8?1:b<9?9-b:b>32&&b<43?.9:b>72&&b<75?.7:0;if(!g)continue;s.run(nz(),2600,.7);const c=rnd()<.00006?nz()*.12:0;const x=(s.bp*.006+c)*g;B.fx[0][i]+=x;B.fx[1][i]+=x*.8+c*.1*g}}

// ---------- effects ----------
{ // ping-pong delay, dotted 8th, filtered
 const L=Math.round(3*S16*SR),dl=new Float32Array(L),dr=new Float32Array(L),[iL,iR]=B.dly,a=new SVF(),b=new SVF(),a2=new SVF(),b2=new SVF();let k=0;for(let i=0;i<N;i++){const x=dl[k],y=dr[k];a.run(x,3200,.7);b.run(y,3200,.7);a2.run(a.lp,280,.7);b2.run(b.lp,280,.7);dl[k]=(iL[i]+iR[i])*.5+b2.hp*.5;dr[k]=a2.hp*.72;k=(k+1)%L;B.pluck[0][i]+=x*.8;B.pluck[1][i]+=y*.8;B.rev[0][i]+=x*.2;B.rev[1][i]+=y*.2}}
const REV=bus();{ // 8-line FDN reverb
 const Ls=[1423,1777,2137,2503,2887,3313,3691,4153],D=Ls.map(l=>new Float32Array(l)),K=Ls.map(()=>0),Z=Ls.map(()=>0),G=Ls.map(l=>10**(-3*l/SR/2.3)),hl=new SVF(),hr=new SVF(),pre=Math.round(.018*SR),o=new Float64Array(8);
 for(let i=pre;i<N;i++){hl.run(B.rev[0][i-pre],260,.7);hr.run(B.rev[1][i-pre],260,.7);let s=0;for(let j=0;j<8;j++){const x=D[j][K[j]];Z[j]+=.42*(x-Z[j]);o[j]=Z[j]*G[j];s+=o[j]}s*=.25;
  for(let j=0;j<8;j++){D[j][K[j]]=(j%2?hr.hp:hl.hp)*.5+o[j]-s;K[j]=(K[j]+1)%Ls[j]}REV[0][i]=o[0]-o[2]+o[4]-o[6];REV[1][i]=o[1]-o[3]+o[5]-o[7]}}
// sidechain
const duck=new Float32Array(N).fill(1);for(const t of kicks){const i0=Math.round(t*SR);for(let i=0;i<.3*SR&&i0+i<N;i++){const x=i/SR;duck[i0+i]=Math.min(duck[i0+i],x<.004?1-x/.004:1-Math.exp(-1.2*((x-.004)/.095)**1.6))}}
const room=new Float32Array(N).fill(1);for(const t of PH){const i0=Math.round((t-.006)*SR);for(let i=0;i<.13*SR&&i0+i<N;i++){const x=i/SR,e=x<.006?x/.006:x<.045?1:Math.max(0,1-(x-.045)/.085);room[i0+i]=Math.min(room[i0+i],1-.5*e*e*(3-2*e))}}
// ---------- mix ----------
const V={kick:.72,drum:1.6,bass:.85,pluck:1.5,pad:1.7,vox:1.8,fx:1.2},DK={kick:0,drum:.08,bass:.95,pluck:.4,pad:.75,vox:.35,fx:.4};
const M=bus();const hp={};for(const k in V)hp[k]=[new SVF(),new SVF()];const HPF={pluck:150,pad:190,vox:200,drum:110,fx:150};
for(let ch=0;ch<2;ch++)for(let i=0;i<N;i++){let x=REV[ch][i]*.9*room[i]*(1-.55*(1-duck[i]));for(const k in V){let s=B[k][ch][i];if(HPF[k]){hp[k][ch].run(s,HPF[k],.7);s=hp[k][ch].hp}x+=s*V[k]*(k=="pluck"||k=="pad"||k=="bass"?room[i]:1)*(1-DK[k]*(1-duck[i]))}M[ch][i]=x}
{const A=[],st=[];for(let s=0;s<16;s++){let d=0,r=0;for(let b=52;b<60;b++){const i0=Math.round(T(b,s)*SR);let h=0,q=0,pd=0,pm=0;for(let i=i0;i<i0+.06*SR;i++){const x=(B.drum[0][i]+B.drum[1][i])*V.drum+(B.kick[0][i]+B.kick[1][i])*V.kick,m=M[0][i]+M[1][i]-x;h+=(x-pd)**2;q+=(m-pm)**2;pd=x;pm=m}d+=h;r+=q}st.push(s+":"+(10*Math.log10(d/r)).toFixed(0))}console.log("beat-over-music dB (bars 52-60)",st.join(" "))}
// master: gentle saturation, lookahead limiter
const DRIVE=+process.argv[2]||1.0;for(let ch=0;ch<2;ch++)for(let i=0;i<N;i++){const x=M[ch][i]*DRIVE;M[ch][i]=Math.tanh(x*.8)/.8}
const CE=.88,LA=240,need=new Float32Array(N);for(let i=0;i<N;i++){const p=Math.max(Math.abs(M[0][i]),Math.abs(M[1][i]));need[i]=p>CE?CE/p:1}
{const mn=new Float32Array(N),q=[];let h=0;for(let i=N-1;i>=0;i--){while(q.length>h&&need[q[q.length-1]]>=need[i])q.pop();q.push(i);while(q[h]>i+LA)h++;mn[i]=need[q[h]]}
 let g=1;const F=new Float32Array(N);for(let i=0;i<N;i++){g=mn[i]<g?g+(mn[i]-g)*.03:g+(mn[i]-g)*.0003;F[i]=g}
 for(let i=0;i<N;i++){const t=i/SR,fo=t>DUR-1.6?Math.cos((t-DUR+1.6)/1.6*Math.PI/2):1;for(let ch=0;ch<2;ch++)M[ch][i]=clamp(M[ch][i]*F[i],-CE,CE)*Math.max(0,fo)}}
// ---------- write 24-bit wav ----------
const buf=Buffer.alloc(44+N*6);buf.write('RIFF',0);buf.writeUInt32LE(36+N*6,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(SR,24);buf.writeUInt32LE(SR*6,28);buf.writeUInt16LE(6,32);buf.writeUInt16LE(24,34);buf.write('data',36);buf.writeUInt32LE(N*6,40);
let bad=0;for(let i=0,o=44;i<N;i++)for(let ch=0;ch<2;ch++,o+=3){let v=M[ch][i];if(!isFinite(v)){bad++;v=0}buf.writeIntLE(Math.round(v*8388607),o,3)}
fs.writeFileSync(process.argv[3]||'organic-house-bloom.wav',buf);
// ---------- report ----------
const db=x=>(10*Math.log10(x+1e-12)).toFixed(1),secs=[[0,8,'seed'],[8,16,'kick'],[16,32,'groove'],[32,40,'bud'],[40,44,'opening'],[44,60,'bloom'],[60,68,'full'],[68,75,'outro'],[75,76,'end'],[76,77.3,'tail']];
const E=[60,150,500,2000,6000];console.log('sec',DUR,'nonfinite',bad);
for(const[a,b,n]of secs){const i0=Math.round(a*BAR*SR),i1=Math.round(b*BAR*SR),bn=new Float64Array(6);let tot=0,pk=0,lr=0,l2=0,r2=0;const f=E.map(()=>[new SVF(),new SVF()]);for(let i=i0;i<i1;i++){const L=M[0][i],R=M[1][i];lr+=L*R;l2+=L*L;r2+=R*R;pk=Math.max(pk,Math.abs(L),Math.abs(R));let x=(L+R)/2;for(let k=0;k<5;k++){f[k][0].run(x,E[k],.7);bn[k]+=f[k][0].lp**2;x=f[k][0].hp}bn[5]+=x*x}tot=bn.reduce((p,c)=>p+c);console.log(n.padEnd(8),'rms',db((l2+r2)/2/(i1-i0)),'pk',pk.toFixed(2),'corr',(lr/Math.sqrt(l2*r2)).toFixed(2),'bands',[...bn].map(x=>db(x/tot)).join(' '))}
for(const k in V){const f=(a,b)=>{let e=0;for(let i=Math.round(a*BAR*SR);i<b*BAR*SR;i++)e+=B[k][0][i]**2;return db(e/((b-a)*BAR*SR))};console.log('bus',k,'drop',f(52,60),'break',f(36,40))}
