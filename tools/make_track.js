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
class SVF{constructor(){this.a=0;this.b=0}run(x,f,q){if(f!==this.f||q!==this.q){this.f=f;this.q=q;this.g=Math.tan(Math.PI*clamp(f,20,SR*.45)/SR);this.k=1/q;this.h=1/(1+this.g*(this.g+this.k))}const g=this.g,k=this.k,h=this.h;const v3=x-this.b,v1=h*this.a+g*h*v3,v2=this.b+g*v1;this.a=2*v1-this.a;this.b=2*v2-this.b;this.lp=v2;this.bp=v1*k;this.hp=x-k*v1-v2;return v2}}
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

// ---------- arrangement ----------
// 0 intro | 8 kick | 16 groove | 24 +strings/voice | 32 breakdown | 40 build | 44 drop | 60 lift | 68 outro | 75 end
const kicks=[];const inn=(b,a,c)=>b>=a&&b<c;
const cg=[conga(196,.13),conga(262,.09),conga(294,.05,1),conga(147,.17)],wd=[wood(920),wood(1240)],oh=hat(.085,7000);
for(let b=0;b<BARS-1;b++){
 const full=inn(b,16,32)||inn(b,44,68),drop=inn(b,44,68),fill=(b+1)%8==0,c=CH[prog(b)];
 // kick
 if(inn(b,8,32)||inn(b,44,74))for(let k=0;k<4;k++){if((b==31||b==59)&&k>1)continue;put(kick,T(b,k*4),.92,0,'kick');kicks.push(T(b,k*4))}
 if(full&&b%4==3&&!fill)put(kick,T(b,14.5),.35,0,'kick');
 // clap
 if(full||inn(b,12,16)||inn(b,68,72))for(const k of[4,12])put(clap,T(b,k)+.004,.3,.05,'drum',.28);
 // shaker
 if(b<32||b>=40&&b<75){const g=b<8?.5+b/16:1;for(let s=0;s<16;s++)put(shk(),T(b,s)+nz()*.003,g*(s%4==2?.42:s%2?.17:.26)*(.88+rnd()*.24)*(b>=40&&b<44?.4+.15*(b-40):1),.35,'drum',.06)}
 // hats
 if(full||inn(b,68,72))for(const s of[2,6,10,14])put(oh,T(b,s),.2,-.18,'drum',.05);
 if(full)for(const s of[3,7,8,11,15])if(rnd()<.85)put(hat(.018,8500),T(b,s),.12+rnd()*.06,-.35,'drum');
 if(drop&&b>=52)for(let s=0;s<16;s+=2)put(ride,T(b,s),s%4?.075:.045,.3,'drum',.08);
 // hand percussion
 if(inn(b,4,32)||inn(b,44,75)){const pt=b%2?[[0,3,.5],[3,0,.5],[6,1,.6],[7,1,.3],[10,0,.6],[12,2,.4],[14,1,.5],[15,1,.35]]:[[2,1,.4],[3,0,.6],[6,2,.45],[8,3,.4],[10,0,.5],[11,1,.55],[14,0,.6]];
  for(const[s,i,g]of pt)if(rnd()<.94)put(cg[i],T(b,s)+nz()*.004,g*.34*(.8+rnd()*.35)*(b<8?.6:1),i%2?-.4:.42,'drum',.16)}
 if(full||inn(b,8,16))for(const[s,i]of[[5,0],[8,1],[13,0]])put(wd[i],T(b,s),.12,i?.6:-.6,'drum',.3,.25);
 if(fill&&b>8&&b<74&&b!=39)for(const[s,i]of[[8,1],[9,1],[10,0],[12,1],[13,0],[14,3],[15,3]])put(cg[i],T(b,s),.3,(s-12)/6,'drum',.3);
 // build roll
 if(inn(b,40,44)){const st=b<42?4:b<43?2:1;for(let s=0;s<(b==43?12:16);s+=st)put(clap,T(b,s),.07+.05*(b-40)+s*.003,0,'drum',.4)}
 // bass
 if(full||inn(b,68,72)){const r=c[0]<29?c[0]:c[0],pt=b%2?[[2,2,0],[5,1,0],[6,2,12],[10,2,0],[13,1,7],[14,1.6,0]]:[[2,2.4,0],[6,1,0],[7,1.6,0],[10,2,12],[14,1.6,0]];
  for(const[s,l,o]of pt)put(bassN(r+(r<30||o==0?o:0),l*S16*.92,drop?900:520),T(b,s),.4,0,'bass')
  put(bassN(r,1.7*S16,300),T(b,0)+.05,.24,0,'bass')}
 else if(inn(b,36,43))put(bassN(c[0],BAR*.95,60),T(b,0),.26,0,'bass');
 // harp ostinato
 {const g=b<8?.55+.03*b:inn(b,32,36)?.75:b>=72?.55:.62,pt=b%2?[[0,0],[3,2],[5,1],[8,3],[10,2],[13,4]]:[[0,0],[3,1],[6,3],[8,2],[11,4],[14,2]],br=b<8?.2+.045*b:inn(b,32,40)?.4:.62;
  for(const[s,i]of pt)put(harp(c[2][i],1.6,br),T(b,s)+nz()*.003,g*.42*(.85+rnd()*.25),i%2?.45:-.45,'pluck',.24,.16);
  if(drop||inn(b,24,32))for(const[s,i]of[[2,4],[7,3],[12,4],[15,2]])put(harp(c[2][i]+12,.8,.5),T(b,s)+nz()*.003,.13,i%2?-.7:.7,'pluck',.35,.3)}
 // kalimba hook
 if(inn(b,20,32)||inn(b,36,40)||inn(b,44,72)){const h=(inn(b,36,40)||inn(b,60,68)?H2:H1)[b%4];for(const[s,m]of h){const v=.8+rnd()*.3;put(kal(m,v),T(b,s)+nz()*.003,.25*v,.12,'pluck',.3,.3);if(b>=52&&b<68)put(kal(m+12,.6),T(b,s),.07,-.3,'pluck',.5,.3)}}
 // electric keys stabs
 if(full)for(const[s,l]of b%2?[[3,2],[10,3]]:[[6,2],[11,2]])c[1].forEach((m,i)=>put(keys(m,l*S16),T(b,s)+i*.004,.062,(i-1.5)*.3,'pluck',.2,.12));
 // strings / pad
 if(inn(b,4,8)||inn(b,24,75)){const g=inn(b,4,8)?.035:inn(b,32,44)?.1:drop?.07:.055,k=inn(b,40,44)?(b-40):0;c[1].forEach(m=>pad(m,T(b,0),BAR,g,650+k*650,(b<32?900:1300)+k*750,inn(b,32,40)?.35:.12));if(inn(b,32,44)||inn(b,60,68))pad(c[1][3]+12,T(b,0),BAR,g*.5,1200,2400,.4)}
 // voice
 const vp=inn(b,28,32)||inn(b,48,60)||inn(b,72,74)?[V1,V2,V3,V4][b%4]:inn(b,36,40)||inn(b,60,68)?[U1,U2,U3,U4][b%4]:inn(b,32,36)&&b%2==0?[V1,0,V3][b%4]:null;
 if(vp)for(const[s,a,z,l,x,y]of vp){const d=l*S16*.95,g=inn(b,60,68)?.3:.27;put(vox(a,z,d,x,y),T(b,s),g,-.12,'vox',.5,.35);put(vox(a-12+.06,z-12+.06,d,'u','o'),T(b,s)+.012,g*.45,.25,'vox',.5,.1)}
}
// ending chord
const c0=CH.Dm;[38,50,...c0[2]].forEach((m,i)=>put(harp(m,3.5,.55),T(75,0)+i*.035,.42,(i-3)*.2,'pluck',.5,.2));c0[1].forEach(m=>pad(m,T(75,0),1.6,.06,900,300,.1));put(kick,T(75,0),.6,0,'kick',.2);
// risers, crashes
function noise(t0,d,f0,f1,g,up){for(let ch=0;ch<2;ch++){const s=new SVF(),i0=Math.round(t0*SR);for(let i=0;i<d*SR&&i0+i<N;i++){const x=i/(d*SR);s.run(nz(),f0*(f1/f0)**x,1.2);const y=s.bp*g*(up?x*x:Math.exp(-x*5));B.fx[ch][i0+i]+=y;B.rev[ch][i0+i]+=y*.3}}}
noise(T(40,0),BAR*3.75,400,9000,.2,1);noise(T(14,0),BAR*2,500,6000,.07,1);noise(T(30,0),BAR*1.9,500,7000,.09,1);noise(T(58,0),BAR*1.9,500,8000,.1,1);
for(const b of[16,32,44,52,60,68])noise(T(b,0),3,9000,3500,b==44?.2:.13,0);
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
// ---------- mix ----------
const V={kick:.7,drum:1.75,bass:.78,pluck:1.4,pad:1.7,vox:2,fx:1.3},DK={kick:0,drum:.08,bass:.95,pluck:.4,pad:.75,vox:.35,fx:.4};
const M=bus();const hp={};for(const k in V)hp[k]=[new SVF(),new SVF()];const HPF={pluck:150,pad:190,vox:200,drum:110,fx:150};
for(let ch=0;ch<2;ch++)for(let i=0;i<N;i++){let x=REV[ch][i]*.9*(1-.55*(1-duck[i]));for(const k in V){let s=B[k][ch][i];if(HPF[k]){hp[k][ch].run(s,HPF[k],.7);s=hp[k][ch].hp}x+=s*V[k]*(1-DK[k]*(1-duck[i]))}M[ch][i]=x}
// master: gentle saturation, lookahead limiter
const DRIVE=+process.argv[2]||1.0;for(let ch=0;ch<2;ch++)for(let i=0;i<N;i++){const x=M[ch][i]*DRIVE;M[ch][i]=Math.tanh(x*.8)/.8}
const CE=.88,LA=240,need=new Float32Array(N);for(let i=0;i<N;i++){const p=Math.max(Math.abs(M[0][i]),Math.abs(M[1][i]));need[i]=p>CE?CE/p:1}
{const mn=new Float32Array(N),q=[];let h=0;for(let i=N-1;i>=0;i--){while(q.length>h&&need[q[q.length-1]]>=need[i])q.pop();q.push(i);while(q[h]>i+LA)h++;mn[i]=need[q[h]]}
 let g=1;const F=new Float32Array(N);for(let i=0;i<N;i++){g=mn[i]<g?g+(mn[i]-g)*.03:g+(mn[i]-g)*.0003;F[i]=g}
 for(let i=0;i<N;i++){const t=i/SR,fo=t>DUR-1.6?Math.cos((t-DUR+1.6)/1.6*Math.PI/2):1;for(let ch=0;ch<2;ch++)M[ch][i]=clamp(M[ch][i]*F[i],-CE,CE)*Math.max(0,fo)}}
// ---------- write 24-bit wav ----------
const buf=Buffer.alloc(44+N*6);buf.write('RIFF',0);buf.writeUInt32LE(36+N*6,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(SR,24);buf.writeUInt32LE(SR*6,28);buf.writeUInt16LE(6,32);buf.writeUInt16LE(24,34);buf.write('data',36);buf.writeUInt32LE(N*6,40);
let bad=0;for(let i=0,o=44;i<N;i++)for(let ch=0;ch<2;ch++,o+=3){let v=M[ch][i];if(!isFinite(v)){bad++;v=0}buf.writeIntLE(Math.round(v*8388607),o,3)}
fs.writeFileSync(process.argv[3]||'organic-house-v1.wav',buf);
// ---------- report ----------
const db=x=>(10*Math.log10(x+1e-12)).toFixed(1),secs=[[0,8,'intro'],[8,16,'kick'],[16,24,'groove'],[24,32,'groove+'],[32,40,'break'],[40,44,'build'],[44,52,'drop'],[52,60,'drop+'],[60,68,'lift'],[68,75,'outro'],[75,76,'end'],[76,77.3,'tail']];
const E=[60,150,500,2000,6000];console.log('sec',DUR,'nonfinite',bad);
for(const[a,b,n]of secs){const i0=Math.round(a*BAR*SR),i1=Math.round(b*BAR*SR),bn=new Float64Array(6);let tot=0,pk=0,lr=0,l2=0,r2=0;const f=E.map(()=>[new SVF(),new SVF()]);for(let i=i0;i<i1;i++){const L=M[0][i],R=M[1][i];lr+=L*R;l2+=L*L;r2+=R*R;pk=Math.max(pk,Math.abs(L),Math.abs(R));let x=(L+R)/2;for(let k=0;k<5;k++){f[k][0].run(x,E[k],.7);bn[k]+=f[k][0].lp**2;x=f[k][0].hp}bn[5]+=x*x}tot=bn.reduce((p,c)=>p+c);console.log(n.padEnd(8),'rms',db((l2+r2)/2/(i1-i0)),'pk',pk.toFixed(2),'corr',(lr/Math.sqrt(l2*r2)).toFixed(2),'bands',[...bn].map(x=>db(x/tot)).join(' '))}
for(const k in V){const f=(a,b)=>{let e=0;for(let i=Math.round(a*BAR*SR);i<b*BAR*SR;i++)e+=B[k][0][i]**2;return db(e/((b-a)*BAR*SR))};console.log('bus',k,'drop',f(52,60),'break',f(36,40))}
