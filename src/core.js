function periods(D,n){const b=Math.floor(D/n),x=D%n,r=[];let s=0;for(let k=0;k<n;k++){const L=b+(k<x?1:0);r.push({s,e:s+L});s+=L}return r}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function popc(m){let c=0;while(m){m&=m-1;c++}return c}

function mkCfg(o){
 const slots=[];for(const p of o.pos)for(let j=0;j<(p.c||1);j++)slots.push(p.id);
 const F=slots.length,ids=o.ids,P=ids.length,lvl={},pt={};let sum=0;
 for(const i of ids){lvl[i]=o.lvlOf(i);sum+=lvl[i];const pr=o.prefOf(i);pt[i]={};
  for(const p of o.pos){const j=pr.indexOf(p.id);pt[i][p.id]=j==0?0:j==1?1.5:j==2?3:pr.length?6:2}}
 let T=F*o.D/P;
 if(o.init){let s=0;for(const i of ids)s+=o.init.played[i]||0;T=(s+F*(o.D-o.t0))/P}
 return{mode:o.mode,pos:o.pos,D:o.D,per:o.per,slots,F,ids,P,lvl,pt,avg:sum/P,T,gap:o.gap,lock:o.lock,first:o.first||1,ry:o.ry,t0:o.t0||0,init:o.init||null,gk:o.gk,
  Lb:Math.ceil((o.D-(o.t0||0))*(1-F/P)/o.ry)+1};
}

// meilleure répartition des postes (programmation dynamique sur les sous-ensembles)
function assign(pl,c,last){
 const F=c.F,N=1<<F,dp=new Float64Array(N).fill(1e12),ch=new Int8Array(N).fill(-1);dp[0]=0;
 for(let m=0;m<N;m++){if(dp[m]>=1e12)continue;const i=popc(m);if(i>=pl.length)continue;const p=pl[i];
  for(let k=0;k<F;k++)if(!(m>>k&1)){const pos=c.slots[k],v=dp[m]+c.pt[p][pos]+(last[p]&&last[p]!==pos?0.4:0),nm=m|1<<k;if(v<dp[nm]){dp[nm]=v;ch[nm]=k}}}
 const f=Array(F);let m=N-1;for(let i=F-1;i>=0;i--){const k=ch[m];f[k]=pl[i];m^=1<<k}
 return f;
}

function sim(c,d,log){
 const F=c.F,ids=c.ids,played={},bs={},grid={},ev=[];
 for(const i of ids){played[i]=0;bs[i]=c.t0;if(log)grid[i]=[]}
 let field;
 if(c.init){field=c.init.field.slice();for(const i of ids){played[i]=c.init.played[i]||0;bs[i]=c.init.bs[i]??c.t0}}
 else{field=assign(d.st,c,{});if(log)ev.push({t:0,ty:'start',f:field.slice()})}
 const inF=new Set(field),eq={},bq={};let seq=0;
 field.forEach((p,k)=>eq[p]=k-F);{let n=0;for(const i of ids)if(!inF.has(i))bq[i]=n++-ids.length;}
 if(c.init&&c.init.eq){Object.assign(eq,c.init.eq);Object.assign(bq,c.init.bq)}
 let t=c.t0,pen=0,lev=0,longB=0,nch=0,bad=0;
 const pts=d.times.map(x=>({t:x,b:0}));
 for(let k=1;k<c.per.length;k++)if(c.per[k].s>c.t0)pts.push({t:c.per[k].s,b:1});
 pts.sort((a,b)=>a.t-b.t);pts.push({t:c.D,e:1});
 let sj=0;
 const swap=br=>{
  const bench=ids.filter(i=>!inF.has(i));if(!bench.length)return null;
  if(d.fx){const f=d.fx[sj++];if(!f||!inF.has(f.o)||inF.has(f.i)){bad=1;return null}
   const k=field.indexOf(f.o),o=f.o,i=f.i;field[k]=i;inF.delete(o);inF.add(i);longB=Math.max(longB,t-bs[i]);bs[o]=t;nch++;seq++;eq[i]=seq;bq[o]=seq;return{k,o,i,pos:c.slots[k]}}
  const r=c.T*t/c.D,ov=d.ov&&d.ov[sj++];
  if(ov){const fo=field.map((p,k)=>k).sort((a,b)=>played[field[b]]-played[field[a]]),bo=bench.slice().sort((a,b)=>played[a]-played[b]);
   const k=fo[Math.min(ov[0],fo.length-1)],o=field[k],i=bo[Math.min(ov[1],bo.length-1)];
   field[k]=i;inF.delete(o);inF.add(i);longB=Math.max(longB,t-bs[i]);bs[o]=t;nch++;seq++;eq[i]=seq;bq[o]=seq;return{k,o,i,pos:c.slots[k]}}
  if(d.fifo){let k=0;for(let j=1;j<F;j++)if(eq[field[j]]<eq[field[k]])k=j;let i=bench[0];for(const b of bench)if(bq[b]<bq[i])i=b;
   const o=field[k];field[k]=i;inF.delete(o);inF.add(i);longB=Math.max(longB,t-bs[i]);bs[o]=t;nch++;seq++;eq[i]=seq;bq[o]=seq;return{k,o,i,pos:c.slots[k]}}
  let mx=-1e9,mn=1e9,sum=0;
  for(const p of field){mx=Math.max(mx,played[p]-r);sum+=c.lvl[p]}
  for(const p of bench)mn=Math.min(mn,played[p]-r);
  let best=null,bv=1e18;
  for(let k=0;k<F;k++){const o=field[k],ao=played[o]-r;if(ao<mx-d.tol-1e-9)continue;
   for(const i of bench){const ai=played[i]-r;if(ai>mn+d.tol+1e-9)continue;
    const ns=(sum-c.lvl[o]+c.lvl[i])/F;
    const v=(br?0:c.pt[i][c.slots[k]])+(mx-ao)+(ai-mn)+4*(ns-c.avg)**2-0.01*(t-bs[i]);
    if(v<bv){bv=v;best={k,o,i}}}}
  const{k,o,i}=best;field[k]=i;inF.delete(o);inF.add(i);longB=Math.max(longB,t-bs[i]);bs[o]=t;nch++;seq++;eq[i]=seq;bq[o]=seq;
  return{k,o,i,pos:c.slots[k]};
 };
 for(const e of pts){
  const dt=e.t-t;
  if(dt>0){let s=0;for(let k=0;k<F;k++){const p=field[k];played[p]+=dt;s+=c.lvl[p];pen+=dt*c.pt[p][c.slots[k]];if(log)for(let m=t;m<e.t;m++)grid[p][m]=k}
   lev+=dt*(s/F-c.avg)**2;t=e.t}
  if(e.e)break;
  if(e.b){const lp={};field.forEach((p,k)=>lp[p]=c.slots[k]);const before=field.slice(),sw=[];
   for(let j=0;j<(d.brk[e.t]||0);j++){const r=swap(true);if(r)sw.push(r)}
   field=assign(field.slice(),c,lp);
   if(log)ev.push({t:e.t,ty:'break',sw,f:field.slice(),before});
  }else{const r=swap(false);if(r&&log)ev.push(Object.assign({t:e.t,ty:'sw'},r))}
 }
 for(const i of ids)if(!inF.has(i))longB=Math.max(longB,c.D-bs[i]);
 let mx=-1e9,mn=1e9,dev=0;for(const i of ids){const v=played[i];if(v>mx)mx=v;if(v<mn)mn=v;dev+=(v-c.T)**2}
 const cost=(bad?1e9:0)+1e5*(mx-mn)+2000*dev+pen+60*lev+3*nch+25*Math.max(0,longB-c.Lb)**2;
 return log?{cost,ev,grid,played,mx,mn,longB}:cost;
}

function search(c,seed){
 const R=rng(seed*7919+13),B=c.ids.length-c.F;
 const perOf=t=>{for(let k=0;k<c.per.length;k++)if(t>=c.per[k].s&&t<c.per[k].e)return k;return -1};
 const A=[];for(const p of c.per)for(let t=p.s+Math.max(1,c.first||1);t<=p.e-c.lock;t++)if(t>c.t0)A.push(t);
 const As=new Set(A);
 const G=[];{let l=-99,lp=-1;for(const t of A){const k=perOf(t);if(k!=lp||t-l>=c.gap){G.push(t);l=t;lp=k}}}
 const brks=c.per.slice(1).map(p=>p.s).filter(s=>s>c.t0);
 const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
 const mkSt=()=>c.init?null:shuf(c.ids).slice(0,c.F);
 if(B<=0)return{times:[],brk:{},tol:0,st:c.init?null:c.ids.slice(0,c.F)};
 const valid=ts=>{for(let j=0;j<ts.length;j++){if(!As.has(ts[j]))return false;
  if(j&&(ts[j]==ts[j-1]||(perOf(ts[j])==perOf(ts[j-1])&&ts[j]-ts[j-1]<c.gap)))return false}return true};
 const pick=N=>Array.from({length:N},(_,i)=>G[Math.floor((i+.5)*G.length/N)]);
 const mut=d=>{const n={times:d.times.slice(),brk:Object.assign({},d.brk),tol:d.tol,st:d.st&&d.st.slice(),ov:Object.assign({},d.ov),fifo:d.fifo},x=R();
  if(R()<.3){const j=R()*(n.times.length+brks.length*2+1)|0;if(R()<.25)delete n.ov[j];else n.ov[j]=[R()*3|0,R()*3|0];return n}
  if(x<.4&&n.times.length){const j=R()*n.times.length|0;n.times[j]+=(R()<.5?-1:1)*(1+(R()*3|0))}
  else if(x<.5&&n.times.length){n.times[R()*n.times.length|0]=A[R()*A.length|0]}
  else if(x<.56){n.times.push(A[R()*A.length|0])}
  else if(x<.62&&n.times.length){n.times.splice(R()*n.times.length|0,1)}
  else if(x<.74&&brks.length){const b=brks[R()*brks.length|0];n.brk[b]=Math.max(0,Math.min(B,(n.brk[b]||0)+(R()<.5?-1:1)))}
  else if(x<.82){n.tol=R()*3|0}
  else if(n.st){const bench=c.ids.filter(i=>!n.st.includes(i));n.st[R()*n.st.length|0]=bench[R()*bench.length|0]}
  else return null;
  n.times.sort((a,b)=>a-b);return valid(n.times)?n:null};
 const N0=Math.round(c.P*c.ry*(c.D-c.t0)/c.D);
 const hi=Math.min(G.length,N0+2),lo=Math.min(hi,Math.max(0,Math.round(N0*.6)));
 let best=null,bc=1e18;const RS=8,IT=900;
 for(let r=0;r<RS;r++){
  const N=lo+Math.round((hi-lo)*r/(RS-1));
  let d={times:pick(N),brk:{},tol:r%3,st:mkSt(),ov:{},fifo:r%2==0};for(const b of brks)d.brk[b]=r%2;
  let cc=sim(c,d);
  for(let it=0;it<IT;it++){const n=mut(d);if(!n)continue;const v=sim(c,n);const T=300*(1-it/IT);
   if(v<=cc||R()<Math.exp((cc-v)/(T+1e-9))){d=n;cc=v;if(cc<bc){bc=cc;best=d}}}
  if(cc<bc){bc=cc;best=d}
 }
 // finition : uniquement les choix de joueuses
 let cc=bc;for(let it=0;it<500;it++){const n=Object.assign({},best,{ov:Object.assign({},best.ov)});const j=R()*(best.times.length+brks.length*2+1)|0;n.ov[j]=[R()*3|0,R()*3|0];const v=sim(c,n);if(v<cc){cc=v;best=n}}
 return best;
}
function helpers(c){
 const perOf=t=>{for(let k=0;k<c.per.length;k++)if(t>=c.per[k].s&&t<c.per[k].e)return k;return -1};
 const As=new Set();for(const p of c.per)for(let t=p.s+Math.max(1,c.first||1);t<=p.e-c.lock;t++)if(t>c.t0)As.add(t);
 const valid=ts=>{for(let j=0;j<ts.length;j++){if(!As.has(ts[j]))return false;
  if(j&&(ts[j]<=ts[j-1]||(perOf(ts[j])==perOf(ts[j-1])&&ts[j]-ts[j-1]<c.gap)))return false}return true};
 return{perOf,As,valid};
}
// réparation : décaler un bloc de changements d'une minute transfère des minutes entre joueuses (identités figées)
function repair(c,d0){
 const{valid,perOf}=helpers(c);let r=sim(c,d0,true);
 const fx=[];for(const e of r.ev){if(e.ty=='sw')fx.push({o:e.o,i:e.i});else if(e.ty=='break')for(const w of e.sw)fx.push({o:w.o,i:w.i})}
 let d={times:d0.times.slice(),brk:d0.brk,st:d0.st,tol:0,fx};r=sim(c,d,true);
 const moves=()=>{const ts=d.times,m=[];for(let a=0;a<ts.length;a++)for(let b=a;b<ts.length&&perOf(ts[b])==perOf(ts[a]);b++)for(const dt of[1,-1]){const n=ts.slice();for(let j=a;j<=b;j++)n[j]+=dt;if(valid(n))m.push(n)}return m};
 for(let it=0;it<40;it++){
  const v=c.ids.map(i=>r.played[i]),mx=Math.max(...v),mn=Math.min(...v),tot=v.reduce((a,b)=>a+b,0);
  if(mx-mn<=(tot%c.P?1:0))break;
  let bestR=null,bestT=null;
  const ms=moves();
  for(const n of ms){const nr=sim(c,Object.assign({},d,{times:n}),true);if(nr.cost<(bestR?bestR.cost:r.cost)){bestR=nr;bestT=n}}
  if(!bestR){ // paires de décalages
   const saved=d.times;
   outer:for(const n1 of ms){d.times=n1;const m2=moves();for(const n2 of m2){const nr=sim(c,Object.assign({},d,{times:n2}),true);if(nr.cost<r.cost&&(!bestR||nr.cost<bestR.cost)){bestR=nr;bestT=n2;if(nr.mx-nr.mn<mx-mn)break outer}}}
   d.times=saved;
  }
  if(!bestR){ // échanger qui entre / qui sort entre deux changements
   const fx=d.fx;let bf=null;
   for(let j=0;j<fx.length;j++)for(let q=j+1;q<fx.length;q++)for(const f of['i','o']){
    if(fx[j][f]==fx[q][f])continue;const n=fx.map(x=>Object.assign({},x));[n[j][f],n[q][f]]=[n[q][f],n[j][f]];
    const nr=sim(c,Object.assign({},d,{fx:n}),true);if(nr.cost<(bestR?bestR.cost:r.cost)){bestR=nr;bf=n}}
   if(bestR){d=Object.assign({},d,{fx:bf});r=bestR;continue}
  }
  if(!bestR)break;d=Object.assign({},d,{times:bestT});r=bestR;
 }
 return r;
}
function runPlan(c,seed,ms){ms=ms||6000;
 let best=null;const t0=Date.now();
 for(let k=0;k<20&&(k<2||Date.now()-t0<ms);k++){const r=repair(c,search(c,seed+k*1009));
  if(!best||r.cost<best.cost)best=r;
  const v=c.ids.map(i=>best.played[i]),tot=v.reduce((a,b)=>a+b,0);
  if(best.mx-best.mn<=(tot%c.P?1:0))break}
 return best;
}
if(typeof module!='undefined')module.exports={periods,mkCfg,runPlan,sim,search,repair};
