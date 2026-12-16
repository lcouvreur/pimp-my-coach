// Pimp-my-coach — code de l'application
{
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

/* ---------- version et environnement (remplis au déploiement) ---------- */
const metaV=n=>(document.querySelector(`meta[name="${n}"]`)||{}).content||'';
const APP_VERSION=/^[0-9][0-9A-Za-z.\-]{0,40}$/.test(metaV('pmc-version'))?metaV('pmc-version'):'local',APP_ENV=['prod','dev'].includes(metaV('pmc-env'))?metaV('pmc-env'):'local';
const KEY='pimp-my-coach-v1'+(APP_ENV=='prod'?'':'-'+APP_ENV);
/* ---------- format des données ----------
   SCHEMA = version du format des données. À chaque changement de format :
   1) augmenter SCHEMA de 1 ;  2) ajouter une fonction dans TEAM_MIG / MATCH_MIG qui convertit
   l'ancien format vers le nouveau, en ajoutant des champs, sans jamais en supprimer. */
const SCHEMA=1;
const TEAM_MIG=[ /* index 0 : du format 1 vers le format 2, ex. t=>{t.saison=t.saison||'2026-2027'} */ ];
const MATCH_MIG=[ /* index 0 : du format 1 vers le format 2 */ ];
function migrate(o,list){let s=Math.max(1,Number(o&&o.schema)||1);while(s<SCHEMA){const f=list[s-1];if(f)f(o);s++}o.schema=SCHEMA;return o}
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const num=v=>Number.isFinite(+v)?+v:0,arr=v=>Array.isArray(v)?v:[];
const uid=p=>(p||'x')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const LN=['Défense','Milieu','Attaque'];
const DEF_FMT=g=>({indoor:[{id:'el',n:'Éléphant',l:0,c:2},{id:'et',n:'Étoile',l:1,c:1},{id:'li',n:'Lion',l:2,c:2}],
 outdoor:[{id:'bg',n:'Back gauche',l:0,c:1},{id:'lib',n:'Libéro',l:0,c:1},{id:'bd',n:'Back droit',l:0,c:1},{id:'mg',n:'Milieu gauche',l:1,c:1},{id:'mm',n:'Milieu-milieu',l:1,c:1},{id:'md',n:'Milieu droit',l:1,c:1},{id:'at',n:g=='m'?'Attaquant':'Attaquante',l:2,c:1}]});
const DEF_SET=()=>({mode:'indoor',Dm:{indoor:40,outdoor:50},np:{indoor:4,outdoor:2},gk:'',gap:2,lock:3,first:3,ry:2,seed:1,date:'',opp:''});
const newLive=()=>({k:0,acc:0,ts:0,run:false,done:{},beeped:{},sheet:null,savedId:null,lastScorer:null,closed:false});
const newTeam=(name,g,players)=>({sample:false,id:uid('t'),name,g:g||'f',fmt:DEF_FMT(g),players:players||[],brief:{indoor:'',outdoor:''},keeper:{indoor:true,outdoor:true},set:DEF_SET(),plan:null,live:newLive(),matches:[],del:[],upd:Date.now()});
const SAMPLE=[['Alice',3,['li','et'],['at','md','mg']],['Bérénice',2,['el'],['bg','lib']],['Chloé',4,['et','li'],['mm','at']],['Daphné',2,['el','et'],['bd','md']],['Elsa',3,['li'],['mg','at']],['Fanny',1,['el'],['lib','bd']],['Gabrielle',4,['el','et'],['lib','mm']],['Inès',2,['li','et'],['md','mg']],['Julia',3,['et'],['mm','md']],['Lou',2,[],[]]]
 .map((a,i)=>({id:'p'+(i+1),name:a[0],pres:true,lvl:a[1],pin:a[2],pout:a[3]}));
function cleanPlayers(pl){return arr(pl).slice(0,60).filter(x=>x&&typeof x.name=='string').map(x=>({id:cid(x.id)||uid('p'),name:cstr(x.name,60),pres:x.pres!==false,lvl:cint(x.lvl,1,4,2),pin:arr(x.pin).slice(0,3).map(v=>cid(v)),pout:arr(x.pout).slice(0,3).map(v=>cid(v))}))}
/* ---------- contrôle strict des données reçues (sécurité) ---------- */
const ID_RE=/^[A-Za-z0-9_-]{1,64}$/;
const cid=v=>ID_RE.test(String(v??''))?String(v):'';
const cint=(v,lo,hi,d)=>{const n=Math.round(Number(v));return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):d};
const cstr=(v,max)=>String(v??'').slice(0,max);
const cdate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v):'';
function cleanPos(list){const out=[],seen=new Set();for(const p of arr(list).slice(0,12)){if(!p)continue;const id=cid(p.id);if(!id||seen.has(id))continue;seen.add(id);out.push({id,n:cstr(p.n||'Poste',40),l:cint(p.l,0,2,1),c:cint(p.c,1,3,1)})}return out}
function cleanSet(o){o=o||{};const d=DEF_SET();return{mode:o.mode=='outdoor'?'outdoor':'indoor',
 Dm:{indoor:cint(o.Dm&&o.Dm.indoor,8,180,d.Dm.indoor),outdoor:cint(o.Dm&&o.Dm.outdoor,8,180,d.Dm.outdoor)},
 np:{indoor:cint(o.np&&o.np.indoor,1,6,d.np.indoor),outdoor:cint(o.np&&o.np.outdoor,1,6,d.np.outdoor)},
 gk:cid(o.gk),gap:cint(o.gap,1,5,d.gap),lock:cint(o.lock,2,5,d.lock),first:cint(o.first,1,5,d.first),ry:cint(o.ry,1,3,d.ry),seed:cint(o.seed,1,1e9,1),date:cdate(o.date),opp:cstr(o.opp,80)}}
function cleanSheet(s){if(!s||typeof s!='object')return null;
 return{goals:arr(s.goals).slice(0,60).filter(g=>g&&typeof g=='object').map(g=>({pid:cid(g.pid),type:g.type=='pc'?'pc':'jeu',tm:cint(g.tm,1,300,1)})),
  them:cint(s.them,0,99,0),pcFor:cint(s.pcFor,0,99,0),pcAg:cint(s.pcAg,0,99,0),comment:cstr(s.comment,4000)}}
function cleanPlan(p){try{
 if(!p||typeof p!='object')return null;
 const pos=cleanPos(p.pos),pids=new Set(pos.map(x=>x.id)),D=cint(p.D,1,200,0);if(!pos.length||!D)return null;
 const slots=arr(p.slots).map(cid);if(!slots.length||slots.length>12||slots.some(s=>!pids.has(s)))return null;const F=slots.length;
 const per=arr(p.per).slice(0,6).map(x=>({s:cint(x&&x.s,0,D,-1),e:cint(x&&x.e,0,D,-1)}));
 if(!per.length||per.some((x,k)=>x.s<0||x.e<=x.s||(k&&x.s!==per[k-1].e))||per[0].s!==0||per[per.length-1].e!==D)return null;
 const ids=[...new Set(arr(p.ids).map(cid).filter(Boolean))].slice(0,40),gk=cid(p.gk);if(ids.length<F)return null;
 const idset=new Set([...ids,gk].filter(Boolean)),names={};for(const i of idset)names[i]=cstr(p.names&&p.names[i],60);
 const grid={};for(const i of ids){const g=arr(p.grid&&p.grid[i]);grid[i]=Array.from({length:D},(_,m)=>cint(g[m],-1,F-1,-1))}
 const pid_=x=>{const v=cid(x);return idset.has(v)?v:''};
 const fld=f=>{const a=arr(f).slice(0,F).map(x=>x==null?null:pid_(x)||null);while(a.length<F)a.push(null);return a};
 const ev=[];for(const e of arr(p.ev).slice(0,600)){if(!e||typeof e!='object')continue;const t=cint(e.t,0,D,-1);if(t<0)continue;
  if(e.ty=='start')ev.push({t,ty:'start',f:fld(e.f)});
  else if(e.ty=='break')ev.push({t,ty:'break',f:fld(e.f),before:fld(e.before),sw:arr(e.sw).slice(0,20).map(w=>({o:pid_(w&&w.o),i:pid_(w&&w.i),k:cint(w&&w.k,0,F-1,0),pos:slots[cint(w&&w.k,0,F-1,0)]}))});
  else if(e.ty=='sw'||e.ty=='inj'){const k=cint(e.k,0,F-1,0);ev.push({t,ty:e.ty,o:pid_(e.o),i:pid_(e.i),k,pos:slots[k]})}}
 const out={};if(p.out&&typeof p.out=='object')for(const i of ids)if(p.out[i]!=null)out[i]=cint(p.out[i],0,D,0);
 return{pid:cid(p.pid)||'g0',mode:p.mode=='outdoor'?'outdoor':'indoor',pos,D,per,slots,F,gk,ids,names,ev,grid,out,date:cdate(p.date),opp:cstr(p.opp,80),
  seed:cint(p.seed,1,1e9,1),gap:cint(p.gap,1,5,2),lock:cint(p.lock,0,5,3),first:cint(p.first,1,5,1),ry:cint(p.ry,1,3,2)};
}catch(e){return null}}
function cleanKeeper(k){k=k||{};return{indoor:k.indoor!==false,outdoor:k.outdoor!==false}}
function cleanBrief(b){b=b||{};return{indoor:String(b.indoor||'').slice(0,4000),outdoor:String(b.outdoor||'').slice(0,4000)}}
function cleanFmt(f){if(!f)return null;const o={};for(const m of['indoor','outdoor']){const a=cleanPos(f[m]);if(!a.length)return null;o[m]=a}return o}
let ST=null;
try{ST=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){ST=null}
if(!ST||!Array.isArray(ST.teams)||!ST.teams.length){const t=newTeam('Mon équipe','f',[]);t.sample=true;ST={cur:t.id,teams:[t],tab:'teams'}}
for(const t of ST.teams){if(!(num(t.schema)>SCHEMA)){migrate(t,TEAM_MIG);t.matches=arr(t.matches).map(m=>migrate(m,MATCH_MIG))}t.id=cid(t.id)||uid('t');t.name=cstr(t.name||'Équipe',60);t.set=cleanSet(t.set);t.plan=cleanPlan(t.plan);t.live=Object.assign(newLive(),t.live||{},{run:false,beeped:{}});t.live.sheet=cleanSheet(t.live.sheet);t.live.savedId=cid(t.live.savedId)||null;t.live.k=cint(t.live.k,0,5,0);t.live.acc=Math.max(0,num(t.live.acc));t.matches=arr(t.matches);t.del=arr(t.del);t.fmt=cleanFmt(t.fmt)||DEF_FMT(t.g);t.players=cleanPlayers(t.players);t.brief=cleanBrief(t.brief);t.keeper=cleanKeeper(t.keeper);t.g=t.g=='m'?'m':'f';t.upd=num(t.upd)}
let TAB=ST.tab||'prep',pmv=0,AC=null,S,PLAN,LIVE,FILTER='all';
const T=()=>ST.teams.find(t=>t.id==ST.cur)||ST.teams[0];
function bind(){const t=T();ST.cur=t.id;S=t.set;PLAN=t.plan;LIVE=t.live}
bind();
const W=()=>T().g=='m'?{j:'joueur',js:'joueurs',gk:'Gardien',gkm:'gardien',pr:'Présent',prs:'présents',bu:'Buteurs',un:'Inconnu',ch:'Chaque joueur',le:'le',cel:'celui',e:''}:{j:'joueuse',js:'joueuses',gk:'Gardienne',gkm:'gardienne',pr:'Présente',prs:'présentes',bu:'Buteuses',un:'Inconnue',ch:'Chaque joueuse',le:'la',cel:'celle',e:'e'};
const el=()=>LIVE.acc+(LIVE.run?(Date.now()-LIVE.ts)/1000:0);
function save(){ST.tab=TAB;if(LIVE.run){LIVE.acc=el();LIVE.ts=Date.now()}try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}schedPush()}
function touchTeam(){T().sample=false;save()}
const byId=id=>T().players.find(p=>p.id==id);
const lvlOf=i=>+(byId(i)?.lvl)||2;
const posOf=m=>T().fmt[m];
const hasKeeper=m=>T().keeper[m]!==false;
const onField=m=>slots(posOf(m)).length+(hasKeeper(m)?1:0);
const prefOf=(i,m)=>{const ok=new Set(posOf(m).map(p=>p.id));return (byId(i)?.[m=='indoor'?'pin':'pout']||[]).filter(x=>x&&ok.has(x))};
const lab=(n,k)=>(n==4?'Q':n==2?'MT':'P')+(k+1);
const plab=(n,k)=>(n==4?'Quart-temps ':n==2?'Mi-temps ':'Période ')+(k+1);
const nm=i=>PLAN&&PLAN.names[i]||byId(i)?.name||'?';
const pName=i=>i?nm(i):W().un;
const perOf=(P,t)=>{for(let k=0;k<P.per.length;k++)if(t>=P.per[k].s&&t<P.per[k].e)return k;return P.per.length-1};
const played=(i,upto)=>{const g=PLAN.grid[i];if(!g)return PLAN.D;let n=0;for(let m=0;m<(upto??PLAN.D);m++)if(g[m]>=0)n++;return n};
const pinfo=(P,id)=>id=='gk'?{n:W().gk,l:'g'}:(P.pos.find(p=>p.id==id)||{n:'?',l:0});
const lineup=(P,f)=>P.pos.map(p=>`${esc(p.n)} : `+f.filter((_,k)=>P.slots[k]==p.id).map(i=>esc(nm(i))).join(', ')).join(' · ');
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const slots=pos=>{const r=[];for(const p of pos)for(let j=0;j<p.c;j++)r.push(p.id);return r};

/* ---------- barre des équipes ---------- */
function renderTeamBar(){const t=T();const ro=t.ro?`<p class="rob">Cette équipe a été enregistrée par une version plus récente de l’application. Elle est en lecture seule ici : rechargez l’application pour la mettre à jour.</p>`:'';
 $('#teambar').innerHTML=`<label class="tsel"><span>Équipe</span><select id="tsel">${ST.teams.map(x=>`<option value="${esc(x.id)}"${x.id==t.id?' selected':''}>${esc(x.name||'Sans nom')}</option>`).join('')}</select></label>
 <button class="btn sm" id="tnew">Nouvelle équipe</button><span id="syncb">${syncBadge()}</span><div id="join"></div>${ro}`;renderJoin()}
$('#teambar').addEventListener('change',e=>{if(e.target.id=='tsel'){ST.cur=e.target.value;bind();save();renderTeamBar();setTab(TAB)}});
$('#teambar').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.id=='tnew'){const t=newTeam('Nouvelle équipe','m',[]);ST.teams.push(t);ST.cur=t.id;bind();save();renderTeamBar();setTab('teams');setTimeout(()=>{$('#tname')?.focus();$('#tname')?.select()},0)}});

/* ---------- préparation ---------- */
function buildCfg(){
 const m=S.mode,pos=posOf(m),F=slots(pos).length,n=Math.max(1,Math.round(+S.np[m]||1)),D=Math.round(+S.Dm[m]||0),w=W();
 if(D<n*(+S.lock+(+S.first)+1))return 'La durée est trop courte pour ce nombre de périodes.';
 const pres=T().players.filter(p=>p.pres&&p.name.trim());
 const kp=hasKeeper(m);
 if(kp&&!pres.some(p=>p.id==S.gk))return `Choisissez un${T().g=='m'?'':'e'} ${w.gkm} parmi les ${w.js} ${w.prs}.`;
 const ids=pres.filter(p=>!kp||p.id!=S.gk).map(p=>p.id);
 if(ids.length<F)return kp?`Il faut au moins ${F} ${w.js} de champ en plus du ${w.gkm} (${w.prs} : ${ids.length}).`:`Il faut au moins ${F} ${w.js} (${w.prs} : ${ids.length}).`;
 return mkCfg({mode:m,pos,D,per:periods(D,n),ids,lvlOf,prefOf:i=>prefOf(i,m),gk:kp?S.gk:'',t0:0,init:null,gap:+S.gap,lock:+S.lock,first:+S.first,ry:+S.ry});
}
function compute(){
 const c=buildCfg(),msg=$('#msg');
 if(typeof c=='string'){msg.textContent=c;return}
 msg.textContent='Calcul en cours…';$('#go').disabled=true;
 setTimeout(()=>{
  const t=T(),r=runPlan(c,S.seed),names={},grid={};t.sample=false;usage({['preps_'+c.mode]:1});t.players.forEach(p=>names[p.id]=p.name);
  for(const i of c.ids)grid[i]=Array.from({length:c.D},(_,m)=>r.grid[i][m]??-1);
  t.plan={pid:uid('g'),mode:c.mode,pos:c.pos.map(p=>Object.assign({},p)),D:c.D,per:c.per,slots:c.slots,F:c.F,gk:c.gk,ids:c.ids.slice(),names,ev:r.ev,grid,out:{},date:S.date||today(),opp:S.opp||'',seed:S.seed,gap:c.gap,lock:c.lock,first:c.first,ry:c.ry};
  t.live=newLive();bind();pmv=0;save();setTab('plan');
 },30);
}
function fmtEditor(m){const w=W(),pos=posOf(m);
 return `<div class="fmt"><h4>${m=='indoor'?'Indoor':'Outdoor'} · ${onField(m)} sur le terrain</h4>
 <label class="kchk"><input type="checkbox" data-keeper="${m}"${hasKeeper(m)?' checked':''}> Avec ${w.gkm} (${w.le} ${w.gkm} reste sur le terrain tout le match, hors calcul du temps de jeu)</label>
 <div class="scroll"><table class="stack"><thead><tr><th>Poste</th><th>Ligne</th><th>Nombre</th><th></th></tr></thead><tbody>
 ${pos.map((p,j)=>`<tr data-fm="${m}" data-pi="${j}"><td><input type="text" data-ff="n" value="${esc(p.n)}" aria-label="Nom du poste"></td>
  <td><select data-ff="l" aria-label="Ligne">${LN.map((x,l)=>`<option value="${l}"${p.l==l?' selected':''}>${x}</option>`).join('')}</select></td>
  <td><select data-ff="c" aria-label="Nombre">${[1,2,3].map(v=>`<option${p.c==v?' selected':''}>${v}</option>`).join('')}</select></td>
  <td>${pos.length>1?`<button class="btn sm" data-fdel>Retirer</button>`:''}</td></tr>`).join('')}
 </tbody></table></div><p><button class="btn sm" data-fadd="${m}">Ajouter un poste</button></p></div>`}
let TMODE=null;
function renderPrep(){
 const t=T(),m=S.mode,pr=posOf(m),F=slots(pr).length,n=+S.np[m]||1,D=+S.Dm[m]||0,w=W();
 const pres=t.players.filter(p=>p.pres&&p.name.trim()),named=t.players.filter(p=>p.name.trim());
 const per=D>0?periods(D,n):[];const lens=[...new Set(per.map(p=>p.e-p.s))].join(' ou ');
 const kp=hasKeeper(m),field=pres.filter(p=>!kp||p.id!=S.gk).length,Tm=field>F?(F*D/field):D;
 const opt=(v,cur,x)=>`<option value="${esc(v)}"${String(v)==String(cur)?' selected':''}>${esc(x)}</option>`;
 $('#prep').innerHTML=`<div class="prepg">
 <div class="card"><h2>Le match${info('match')}</h2>
  <div class="seg" role="group" aria-label="Type de match"><button data-mode="indoor" aria-pressed="${m=='indoor'}">Indoor · ${onField('indoor')} sur le terrain</button><button data-mode="outdoor" aria-pressed="${m=='outdoor'}">Outdoor · ${onField('outdoor')} sur le terrain</button></div>
  <div class="form">
   <label class="f">Date du match<input type="date" id="fDate" value="${esc(S.date||today())}"></label>
   <label class="f">Adversaire<input type="text" id="fOpp" value="${esc(S.opp||'')}" placeholder="Nom de l’équipe"></label>
   <label class="f">Durée totale (min)<input type="number" id="fD" inputmode="numeric" min="8" max="120" value="${esc(S.Dm[m])}"></label>
   <label class="f">${n==2?'Mi-temps':'Quarts-temps / périodes'}<input type="number" id="fN" inputmode="numeric" min="1" max="6" value="${esc(S.np[m])}"></label>
   ${kp?`<label class="f">${w.gk}<select id="fGK">${opt('',S.gk,'— choisir —')}${pres.map(p=>opt(p.id,S.gk,p.name)).join('')}</select></label>`:''}
   <label class="f">Écart min. entre deux changements<select id="fGap">${[1,2,3,4,5].map(v=>opt(v,S.gap,v+' min')).join('')}</select></label>
   <label class="f">Pas de changement dans les premières<select id="fFirst">${[1,2,3,4,5].map(v=>opt(v,S.first,v+' min')).join('')}</select></label>
   <label class="f">Pas de changement dans les dernières<select id="fLock">${[2,3,4,5].map(v=>opt(v,S.lock,v+' min')).join('')}</select></label>
   <label class="f">Rythme<select id="fRy">${opt(1,S.ry,'Peu de changements')}${opt(2,S.ry,'Normal')}${opt(3,S.ry,'Rotations courtes')}</select></label>
  </div>
  <p class="note">${kp?`${F} ${w.js} de champ + 1 ${w.gkm}.`:`${F} ${w.js}, sans ${w.gkm}.`} ${n} × ${esc(lens)} min. ${field>F?`${field} ${w.js} de champ ${w.prs} : environ <b>${Tm.toFixed(1).replace('.',',')} min</b> chacun${t.g=='m'?'':'e'}.`:field==F?'Aucun remplaçant : tout le monde joue tout le match.':''}</p>
  <button class="btn pri" id="go">Calculer le plan</button>
  <p class="msg" id="msg" role="status"></p>
 </div>
 <div class="card"><div class="row between"><h2>${w.pr}s <span class="note">· ${pres.length} sur ${named.length}</span>${info('presence')}</h2><span class="row"><button class="btn sm" id="pAll">Tous</button><button class="btn sm" id="pNone">Aucun</button></span></div>
  ${named.length?`<div class="pres">${named.map(p=>`<label class="pchip${p.pres?' on':''}"><input type="checkbox" data-pres="${esc(p.id)}"${p.pres?' checked':''}><span>${esc(p.name)}</span><small>niv. ${p.lvl}</small></label>`).join('')}</div>`:`<p class="note">Aucun ${w.j} dans l’équipe. Ajoutez-les dans l’onglet « Mes équipes ».</p>`}
  <p class="note">Le nom, le niveau et les postes préférés se modifient dans <button class="lnk" data-go="teams">Mes équipes</button>.</p>
 </div></div>`;
}
function renderTeams(){
 const t=T(),w=W(),m=TMODE||S.mode,pr=posOf(m);
 const opt=(v,cur,x)=>`<option value="${esc(v)}"${String(v)==String(cur)?' selected':''}>${esc(x)}</option>`;
 const posSel=(p,j)=>{const key=m=='indoor'?'pin':'pout',cur=(p[key]||[])[j]||'';return `<select data-f="p${j}" aria-label="Poste ${j+1}">${opt('',cur,'—')}${pr.map(x=>opt(x.id,cur,x.n)).join('')}</select>`};
 $('#teams').innerHTML=`<div class="prepg">
 <div class="card"><div class="row between"><h2>${esc(t.name)} <span class="note">· ${t.players.length} ${w.js}</span>${info('players')}</h2>
  <div class="seg sm" role="group" aria-label="Postes préférés pour"><button data-tmode="indoor" aria-pressed="${m=='indoor'}">Postes indoor</button><button data-tmode="outdoor" aria-pressed="${m=='outdoor'}">Postes outdoor</button></div></div>
  <div class="scroll"><table class="stack team"><thead><tr><th>Nom</th><th>Niveau</th><th>Poste 1</th><th>Poste 2</th><th>Poste 3</th><th></th></tr></thead><tbody>
  ${t.players.map(p=>`<tr data-id="${esc(p.id)}">
   <td><input type="text" data-f="name" value="${esc(p.name)}" aria-label="Nom"></td>
   <td><select data-f="lvl" aria-label="Niveau">${[1,2,3,4].map(v=>opt(v,p.lvl,v)).join('')}</select></td>
   <td>${posSel(p,0)}</td><td>${posSel(p,1)}</td><td>${posSel(p,2)}</td>
   <td><button class="btn sm" data-del>Retirer</button></td></tr>`).join('')}
  </tbody></table></div>
  ${t.players.length?'':`<p class="note">Aucun ${w.j} pour l’instant.</p>`}
  <p><button class="btn" id="add">Ajouter un${t.g=='m'?'':'e'} ${w.j}</button></p>
  <p class="note">Niveau : 1 = débute, 4 = très à l’aise. Les postes préférés sont réglés séparément pour l’indoor et l’outdoor.</p>
 </div>
<div class="card"><h2>Briefing${info('briefEdit')}</h2>
  <div class="grid2 bf"><label class="f">Indoor<textarea data-brief="indoor" rows="7" placeholder="Une consigne par ligne, par exemple :
On se replace vite après la perte de balle
On crie le prénom pour demander la balle">${esc(t.brief.indoor)}</textarea></label>
  <label class="f">Outdoor<textarea data-brief="outdoor" rows="7" placeholder="Une consigne par ligne">${esc(t.brief.outdoor)}</textarea></label></div>
  <p class="note">Chaque ligne devient un point numéroté dans l’onglet Plan, selon le type de match.</p></div>
 <div class="card" id="tset"><h2>Réglages de l’équipe${info('settings')}</h2>
  <div class="form">
   <label class="f">Nom de l’équipe<input type="text" id="tname" value="${esc(t.name)}"></label>
   <label class="f">Équipe de<select id="tg">${opt('f',t.g,'filles')}${opt('m',t.g,'garçons')}</select></label>
  </div>
  <div class="eq">${fmtEditor('indoor')}${fmtEditor('outdoor')}</div>
  <p class="note">La ligne donne la couleur et la place sur le terrain (attaque en haut). Les postes sont affichés de gauche à droite dans l’ordre de la liste.</p>
  ${shareHTML(t)}
  ${ST.teams.length>1?`<p><button class="btn sm" id="tdel">${t.cloud&&SYNC.user&&t.owner!=SYNC.user.uid?'Quitter cette équipe':'Supprimer cette équipe'}</button></p>`:''}
 </div></div>`;
}
const rer=()=>TAB=='teams'?renderTeams():renderPrep();
for(const box of ['#prep','#teams']){
$(box).addEventListener('input',e=>{const t=e.target,tr=t.closest('tr');
 if(tr&&tr.dataset.id&&t.dataset.f=='name'){byId(tr.dataset.id).name=t.value;save()}
 if(tr&&tr.dataset.fm&&t.dataset.ff=='n'){posOf(tr.dataset.fm)[+tr.dataset.pi].n=t.value;save()}
 if(t.dataset.brief){T().brief[t.dataset.brief]=t.value.slice(0,4000);T().sample=false;save()}});
$(box).addEventListener('change',e=>{const t=e.target,tr=t.closest('tr'),team=T();
 if(t.dataset.keeper){team.keeper[t.dataset.keeper]=t.checked;touchTeam();rer();return}
 if(t.dataset.pres){const p=byId(t.dataset.pres);if(p){p.pres=t.checked;if(!p.pres&&S.gk==p.id)S.gk=''}touchTeam();rer();return}
 if(tr&&tr.dataset.id&&t.dataset.f){const p=byId(tr.dataset.id),f=t.dataset.f;
  if(f=='lvl')p.lvl=+t.value;else if(f=='name')p.name=t.value;
  else{const key=(TMODE||S.mode)=='indoor'?'pin':'pout';p[key]=(p[key]||[]).slice();while(p[key].length<3)p[key].push('');p[key][+f.slice(1)]=t.value}
  touchTeam();rer();return}
 if(tr&&tr.dataset.fm&&t.dataset.ff){const q=posOf(tr.dataset.fm)[+tr.dataset.pi];q[t.dataset.ff]=t.dataset.ff=='n'?(t.value.trim()||'Poste'):+t.value;touchTeam();rer();return}
 if(t.id=='tname'){team.name=t.value.trim()||'Sans nom';touchTeam();renderTeamBar();rer();return}
 if(t.id=='tg'){team.g=t.value;touchTeam();rer();return}
 const map={fDate:v=>S.date=v,fOpp:v=>S.opp=v,fD:v=>S.Dm[S.mode]=+v,fN:v=>S.np[S.mode]=+v,fGK:v=>S.gk=v,fGap:v=>S.gap=+v,fLock:v=>S.lock=+v,fFirst:v=>S.first=+v,fRy:v=>S.ry=+v};
 if(map[t.id]){map[t.id](t.value);save();rer()}
});
$(box).addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const team=T();
 if(t.dataset.mode){S.mode=t.dataset.mode;save();rer()}
 else if(t.dataset.tmode){TMODE=t.dataset.tmode;rer()}
 else if(t.dataset.go){setTab(t.dataset.go)}
 else if(t.id=='pAll'||t.id=='pNone'){for(const p of team.players)p.pres=t.id=='pAll';if(t.id=='pNone')S.gk='';touchTeam();rer()}
 else if(t.id=='go')compute();
 else if(t.id=='add'){const id=uid('p');team.players.push({id,name:'',pres:true,lvl:2,pin:[],pout:[]});touchTeam();rer();$(`tr[data-id="${id}"] input[type=text]`)?.focus()}
 else if(t.hasAttribute('data-del')){if(t.dataset.armed){const id=t.closest('tr').dataset.id;team.players=team.players.filter(p=>p.id!=id);if(S.gk==id)S.gk='';touchTeam();rer()}else{t.dataset.armed=1;t.textContent='Confirmer'}}
 else if(t.dataset.fadd){posOf(t.dataset.fadd).push({id:uid('q'),n:'Nouveau poste',l:1,c:1});touchTeam();rer()}
 else if(t.hasAttribute('data-fdel')){const tr=t.closest('tr');if(t.dataset.armed){posOf(tr.dataset.fm).splice(+tr.dataset.pi,1);touchTeam();rer()}else{t.dataset.armed=1;t.textContent='Confirmer'}}
 else if(t.id=='tdel'){if(t.dataset.armed){cloudRemoveTeam(team);ST.teams=ST.teams.filter(x=>x.id!=team.id);ST.cur=ST.teams[0].id;bind();save();renderTeamBar();setTab('teams')}else{t.dataset.armed=1;t.textContent='Confirmer : supprimer l’équipe et son historique dans ce navigateur'}}
});
}

/* ---------- plan ---------- */
function rowsOf(P){const r=[[],[],[]];P.slots.forEach((id,k)=>r[pinfo(P,id).l].push(k));return [r[2],r[1],r[0]].filter(x=>x.length)}
const TOPS={1:[45],2:[30,62],3:[20,44,68]};
function mag(P,id,pos){const pi=pinfo(P,pos);return `<div class="mag"><i class="d${pi.l}"></i><span><b>${esc(nm(id))}</b><small>${esc(pi.n)}</small></span></div>`}
function pitchHTML(P,m){
 const f=Array(P.F).fill(null);for(const i of P.ids){const k=P.grid[i][m];if(k>=0)f[k]=i}
 const rows=rowsOf(P),tops=TOPS[rows.length];
 let h='<div class="pitch"><span class="arc t"></span><span class="arc b"></span>';
 rows.forEach((r,j)=>{h+=`<div class="prow" style="top:${tops[j]}%">`+r.map(k=>mag(P,f[k],P.slots[k])).join('')+'</div>'});
 h+=(P.gk?`<div class="prow" style="top:88%">${mag(P,P.gk,'gk')}</div>`:'')+'</div>';
 const bench=P.ids.filter(i=>!f.includes(i)&&(P.out[i]==null||m<P.out[i]));
 return h+`<div class="bench"><b>Banc</b> ${bench.length?bench.map(i=>`<span class="chip">${esc(nm(i))} <small>${played(i,m)}′ joué</small></span>`).join(''):'<span class="note">personne</span>'}</div>`;
}
function swText(P,e){const pn=esc(pinfo(P,e.pos).n);return e.ty=='inj'
 ?`<span class="out">Sortie : ${esc(nm(e.o))}</span> · <span class="in">${esc(nm(e.i))} entre</span> en ${pn}`
 :`<span class="in">${esc(nm(e.i))} entre</span> en ${pn} · <span class="out">sort ${esc(nm(e.o))}</span>`}
function tlHTML(P){
 const n=P.per.length;let h='<ol class="tl">';
 P.per.forEach((p,k)=>{h+=`<li class="ph">${plab(n,k)} <span class="note">· ${p.e-p.s} min</span></li>`;
  for(const e of P.ev){
   if(e.ty=='start'&&k==0)h+=`<li><span class="tm">0′</span><div><b>Départ</b><div class="note">${lineup(P,e.f)}</div></div></li>`;
   else if(e.ty=='break'&&e.t==p.s)h+=`<li><span class="tm">Pause</span><div>${e.sw.length?e.sw.map(w=>`<div><span class="in">${esc(nm(w.i))} entre</span> · <span class="out">sort ${esc(nm(w.o))}</span></div>`).join(''):'<div>Pas de changement</div>'}<div class="note">${lineup(P,e.f)}</div></div></li>`;
   else if((e.ty=='sw'||e.ty=='inj')&&e.t>=p.s&&e.t<p.e)h+=`<li${e.ty=='inj'?' class="inj"':''}><span class="tm">${e.t-p.s}′<small>min ${e.t}</small></span><div>${swText(P,e)}</div></li>`;
  }});
 return h+'</ol>';
}
function rotHTML(P){
 const D=P.D,st=new Set(P.per.map(p=>p.s)),lk=new Set();P.per.forEach(p=>{for(let t=p.e-P.lock+1;t<p.e;t++)lk.add(t);for(let t=p.s;t<p.s+(P.first||1);t++)lk.add(t)});
 const n=P.per.length;
 let h=`<div class="rot" style="grid-template-columns:7.5em repeat(${D},minmax(6px,1fr)) 3.2em;min-width:${120+D*8+52}px"><div class="hd"></div>`;
 for(let m=0;m<D;m++){const k=P.per.findIndex(p=>p.s==m);h+=`<div class="hd${st.has(m)?' ps':''}${lk.has(m)?' lk':''}">${k>=0?lab(n,k):''}</div>`}
 h+='<div class="hd tot">Total</div>';
 const row=(i,gk)=>{let r=`<div class="nm">${esc(nm(i))}</div>`;
  for(let m=0;m<D;m++){const k=gk?-2:P.grid[i][m],pi=k>=0?pinfo(P,P.slots[k]):null,cl=k==-2?'lg':pi?'l'+pi.l:'';
   r+=`<div class="c ${cl}${st.has(m)?' ps':''}" title="${esc(nm(i))} · min ${m} · ${k==-2?W().gk:pi?esc(pi.n):'banc'}"></div>`}
  return r+`<div class="tot">${gk?D:played(i)}′</div>`};
 if(P.gk)h+=row(P.gk,true);for(const i of P.ids)h+=row(i,false);
 return h+'</div>';
}
function renderPlan(){
 const box=$('#plan'),w=W();
 if(!PLAN){box.innerHTML=`<div class="card empty"><h2>Pas encore de plan</h2><p>Cochez les ${w.js} ${w.prs} et réglez le match dans « Préparer », puis cliquez sur « Calculer le plan ».</p></div>`;return}
 const P=PLAN,act=P.ids.filter(i=>P.out[i]==null),v=act.map(i=>played(i)),mn=Math.min(...v),mx=Math.max(...v),n=P.per.length;
 const nsw=P.ev.reduce((a,e)=>a+(e.ty=='sw'||e.ty=='inj'?1:e.ty=='break'?e.sw.length:0),0),nbr=P.ev.reduce((a,e)=>a+(e.ty=='break'?e.sw.length:0),0);
 const tot=v.reduce((a,b)=>a+b,0),exact=tot%act.length==0;
 const lines=[0,1,2].filter(l=>P.pos.some(p=>p.l==l)).map(l=>`<span><i class="d${l}"></i>${LN[l]} (${P.pos.filter(p=>p.l==l).map(p=>esc(p.n)).join(', ')})</span>`).join('');
 box.innerHTML=`
 <div class="stats">
  <div class="stat"><div class="big">${mn==mx?mn:mn+'–'+mx}′</div><div>temps de jeu par ${w.j} de champ</div></div>
  <div class="stat"><div class="big">${nsw}</div><div>changements, dont ${nbr} aux pauses</div></div>
  ${P.gk?`<div class="stat"><div class="big">${P.D}′</div><div>${esc(nm(P.gk))}, ${w.gkm} tout le match</div></div>`:`<div class="stat"><div class="big">${P.F}</div><div>${w.js} sur le terrain, sans ${w.gkm}</div></div>`}
 </div>
 <p class="note">${P.mode=='indoor'?'Indoor':'Outdoor'} · ${n} × ${[...new Set(P.per.map(p=>p.e-p.s))].join(' ou ')} min · ${act.length} ${w.js} de champ${P.opp?' · contre '+esc(P.opp):''}. ${mx-mn==0?'Temps de jeu identique pour tous.':mx-mn==1&&!exact?`Écart d’une minute au plus : ${tot} minutes de champ ne se partagent pas exactement entre ${act.length} ${w.js}.`:'<b class="bad">Écart de plus d’une minute : avec ces règles, l’égalité parfaite est très difficile. Essayez « Autre proposition », ou réduisez l’écart minimum entre deux changements.</b>'}${Object.keys(P.out).length?' Plan recalculé après une sortie.':''}</p>
 <p class="row"><button class="btn" data-board="${P.mode}">Tableau noir</button> <button class="btn" id="again">Autre proposition</button> <button class="btn" id="cpt">Copier le plan (texte)</button> <button class="btn" id="clr">Effacer la préparation</button> <span class="note" id="cpm"></span></p>
 ${briefHTML(P)}
 <div class="grid2">
  <div class="card"><h3>Sur le terrain${info('pitch')}</h3>
   <label class="f" for="pm" id="pml"></label><input type="range" id="pm" min="0" max="${P.D-1}" value="${Math.min(pmv,P.D-1)}">
   <div id="ppitch"></div></div>
  <div class="card"><h3>Les changements, dans l’ordre${info('changes')}</h3>${tlHTML(P)}</div>
 </div>
 <div class="card"><h3>Temps de jeu minute par minute${info('grid')}</h3>
  <div class="scroll">${rotHTML(P)}</div>
  <p class="legend">${lines}${P.gk?`<span><i class="dg"></i>${w.gk}</span>`:''}<span><i class="dn"></i>Banc</span><span><i class="dl"></i>Pas de changement</span></p>
 </div>`;
 drawPm();
}
function briefHTML(P){const lines=String(T().brief[P.mode]||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/,'').trim()).filter(Boolean);
 return `<div class="card brief"><h3>Briefing · ${P.mode=='indoor'?'Indoor':'Outdoor'}${info('brief')}</h3>${lines.length?`<ol class="bl">${lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:`<p class="note">Pas encore de briefing ${P.mode=='indoor'?'indoor':'outdoor'} pour cette équipe. <button class="lnk" data-go="teams">L’écrire dans Mes équipes</button></p>`}</div>`}
function drawPm(){const P=PLAN,m=pmv,k=perOf(P,m);$('#pml').textContent=`Minute ${m} · ${lab(P.per.length,k)} · ${m-P.per[k].s}′`;$('#ppitch').innerHTML=pitchHTML(P,m)}
$('#plan').addEventListener('input',e=>{if(e.target.id=='pm'){pmv=+e.target.value;drawPm()}});
$('#plan').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.go){setTab(t.dataset.go);return}
 if(t.dataset.board){openBoard(t.dataset.board);return}
 if(t.id=='clr'){const s=LIVE.sheet,open=s&&!LIVE.closed&&(s.goals.length||s.them||s.pcFor||s.pcAg||s.comment);
  if(!t.dataset.armed){t.dataset.armed=1;t.classList.add('danger');t.textContent='Confirmer : effacer la préparation';$('#cpm').textContent=open?(LIVE.savedId?'La feuille de match en cours ne sera plus modifiable ici ; sa dernière version enregistrée reste dans l’historique.':'Attention : la feuille de match en cours (score, buts, commentaires) n’est pas enregistrée et sera perdue.'):'Le plan, le chronomètre et la feuille en cours seront effacés. L’historique des matchs est conservé.';return}
  const team=T();team.plan=null;team.live=newLive();bind();pmv=0;save();setTab('prep');return}
 if(t.id=='again'){S.seed=(S.seed||1)+1;save();setTab('prep');compute()}
 if(t.id=='cpt'){const txt=planText(PLAN);try{navigator.clipboard.writeText(txt).then(()=>$('#cpm').textContent='Copié.',()=>$('#cpm').textContent='Copie refusée par le navigateur.')}catch(err){$('#cpm').textContent='Copie refusée par le navigateur.'}}
});
function planText(P){
 const n=P.per.length,clean=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const out=[`Plan des changements · ${T().name} · ${P.mode=='indoor'?'Indoor':'Outdoor'} · ${P.D} min${P.opp?' · contre '+P.opp:''}`,P.gk?`${W().gk} : ${nm(P.gk)}`:`Sans ${W().gkm}`];
 P.per.forEach((p,k)=>{out.push('',plab(n,k));for(const e of P.ev){
  if(e.ty=='start'&&k==0)out.push('Départ : '+clean(lineup(P,e.f)));
  else if(e.ty=='break'&&e.t==p.s)out.push('Pause : '+(e.sw.length?e.sw.map(w=>`${nm(w.i)} entre, ${nm(w.o)} sort`).join(' ; '):'pas de changement')+' — '+clean(lineup(P,e.f)));
  else if((e.ty=='sw'||e.ty=='inj')&&e.t>=p.s&&e.t<p.e)out.push(`${e.t-p.s}′ : `+clean(swText(P,e)))}});
 out.push('','Temps de jeu : '+P.ids.map(i=>`${nm(i)} ${played(i)}′`).join(', '));
 return out.join('\n');
}

/* ---------- en direct ---------- */
const keyOf=e=>e.t+'-'+e.i;
function liveEvents(P,k){const p=P.per[k];return P.ev.filter(e=>(e.ty=='sw'||e.ty=='inj')&&e.t>p.s&&e.t<p.e)}
function renderLive(){
 const box=$('#live'),w=W();
 if(!PLAN){box.innerHTML='<div class="card empty"><h2>Pas encore de plan</h2><p>Calculez d’abord le plan dans « Préparer ».</p></div>';return}
 const P=PLAN,n=P.per.length,k=Math.min(LIVE.k,n-1),p=P.per[k];LIVE.k=k;
 const brk=P.ev.find(e=>e.ty=='break'&&e.t==p.s);
 const opts=P.ids.filter(i=>P.out[i]==null).map(i=>`<option value="${esc(i)}">${esc(nm(i))}</option>`).join('');
 box.innerHTML=`<div class="grid2">
  <div>
   <div class="chips" role="group" aria-label="Période">${P.per.map((_,j)=>`<button class="btn sm" data-k="${j}" aria-pressed="${j==k}">${lab(n,j)}</button>`).join('')}</div>
   <div class="clock" id="lclock">00:00</div><div class="note ctr" id="lsub"></div>
   <div class="row ctr"><button class="btn pri" id="lgo">${LIVE.run?'Pause':'Démarrer'}</button><button class="btn" id="lm">−10 s</button><button class="btn" id="lp">+10 s</button><button class="btn" id="lr">Remettre à 0</button></div>
   ${brk?`<div class="card brk"><b>À la pause avant ${lab(n,k)}</b>${brk.sw.length?brk.sw.map(x=>`<div><span class="in">${esc(nm(x.i))} entre</span> · <span class="out">sort ${esc(nm(x.o))}</span></div>`).join(''):'<div>Pas de changement</div>'}<div class="note">${lineup(P,brk.f)}</div></div>`:''}
   <div class="next" id="lnext"><div id="lnt"></div><p class="row"><button class="btn pri" id="ldone">Changement fait</button><button class="btn pri" id="lnp" hidden></button></p></div>
   <div id="llist"></div>
  </div>
  <div><div id="lscore">${scoreHTML()}</div><div id="lpitch"></div>
   <details class="card"><summary>Blessure ou départ d’un${T().g=='m'?'':'e'} ${w.j}</summary>
    <p class="note">Sortie définitive à la minute affichée. Un remplaçant entre tout de suite et le reste du plan est recalculé pour garder l’égalité.</p>
    <p class="row"><select id="lx" aria-label="Qui sort">${opts}</select><button class="btn" id="linj">Sortir et recalculer</button></p><p class="msg" id="lim"></p>
   </details></div></div>`;
 tick();
}
const set=(id,h)=>{const n=$('#'+id);if(n&&n.innerHTML!==h)n.innerHTML=h};
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function beep(){try{if(!AC)return;const t=AC.currentTime;for(const d of[0,.35]){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.4,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.25);o.connect(g).connect(AC.destination);o.start(t+d);o.stop(t+d+.3)}}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function tick(){
 if(TAB!='live'||!PLAN||!$('#lclock'))return;
 const P=PLAN,n=P.per.length,k=LIVE.k,p=P.per[k],L=p.e-p.s;
 if(LIVE.run&&el()>=L*60){LIVE.acc=L*60;LIVE.run=false;save();$('#lgo').textContent='Démarrer'}
 const e=Math.min(el(),L*60),m=p.s+Math.min(L-1,Math.floor(e/60)),ended=e>=L*60;
 set('lclock',mmss(e));set('lsub',`${plab(n,k)} · reste ${mmss(L*60-e)} · minute ${m-p.s+1}`);
 const evs=liveEvents(P,k),nx=evs.find(x=>!LIVE.done[keyOf(x)]);
 const card=$('#lnext');let cls='next';
 if(nx){const due=(nx.t-p.s)*60-e;
  set('lnt',`<div class="note">${due<=0?'Maintenant':'Prochain changement dans '+mmss(due)} · ${nx.t-p.s}′</div><div class="who">${esc(nm(nx.i))} entre</div><div>en ${esc(pinfo(P,nx.pos).n)} · sort ${esc(nm(nx.o))}</div>`);
  if(due<=0){cls+=' due';if(!LIVE.beeped[keyOf(nx)]){LIVE.beeped[keyOf(nx)]=1;beep()}}else if(due<=45)cls+=' soon';
  $('#ldone').hidden=false;
 }else{set('lnt',`<div class="who">${ended?'Fin de '+(n==4?'ce quart-temps':n==2?'cette mi-temps':'cette période'):'Plus de changement'}</div><div class="note">${ended?(k<n-1?'Faites les changements de la pause, puis passez à la suite.':'Match terminé. Complétez la feuille de match dans l’onglet Saison.'):'Rien à faire jusqu’à la fin de la période.'}</div>`);$('#ldone').hidden=true}
 if(card.className!==cls)card.className=cls;
 const np=$('#lnp');np.hidden=!(ended&&k<n-1);np.textContent='Passer à '+lab(n,k+1);
 set('llist',evs.length?`<ol class="tl">${evs.map(x=>`<li class="${LIVE.done[keyOf(x)]?'dn':x===nx?'cur':''}"><span class="tm">${x.t-p.s}′</span><div>${swText(P,x)}${LIVE.done[keyOf(x)]?' <span class="note">· fait</span>':''}</div></li>`).join('')}</ol>`:'<p class="note">Aucun changement prévu pendant cette période.</p>');
 set('lpitch',pitchHTML(P,m));
}
$('#live').addEventListener('click',ev=>{const t=ev.target.closest('button');if(!t||!PLAN)return;
 if(t.dataset.goal!=null||t.dataset.x||t.dataset.gdel!=null){scoreAct(t);return}
 const P=PLAN,p=P.per[LIVE.k],L=p.e-p.s;
 if(t.dataset.k!=null){LIVE.k=+t.dataset.k;LIVE.acc=0;LIVE.run=false;save();renderLive();return}
 if(t.id=='lgo'){if(LIVE.run){LIVE.acc=el();LIVE.run=false;t.textContent='Démarrer'}else if(el()<L*60){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}LIVE.ts=Date.now();LIVE.run=true;t.textContent='Pause'}save()}
 if(t.id=='lm'||t.id=='lp'){const v=Math.max(0,Math.min(L*60,el()+(t.id=='lp'?10:-10)));LIVE.acc=v;LIVE.ts=Date.now();save()}
 if(t.id=='lr'){LIVE.acc=0;LIVE.run=false;$('#lgo').textContent='Démarrer';save()}
 if(t.id=='ldone'){const nx=liveEvents(P,LIVE.k).find(x=>!LIVE.done[keyOf(x)]);if(nx){LIVE.done[keyOf(nx)]=1;save()}}
 if(t.id=='lnp'){LIVE.k++;LIVE.acc=0;LIVE.run=false;save();renderLive();return}
 if(t.id=='linj'){const x=$('#lx').value,X=p.s+Math.min(L-1,Math.floor(Math.min(el(),L*60)/60));const r=injure(x,X);if(r){$('#lim').textContent=r;return}renderLive();return}
 tick();
});
function injure(x,X){
 const P=PLAN;if(P.gk&&x==P.gk)return 'Le poste de '+W().gkm+' ne peut pas être remplacé ici.';
 const act=P.ids.filter(i=>P.out[i]==null&&i!==x),field=Array(P.F).fill(null),pl={},bs={};
 for(const i of P.ids){let n=0,lo=-1;for(let m=0;m<X;m++)if(P.grid[i][m]>=0){n++;lo=m}pl[i]=n;bs[i]=lo>=0?lo+1:0;const k=P.grid[i][X];if(k>=0)field[k]=i}
 const kx=field.indexOf(x);let inj=null;
 if(kx>=0){const bench=act.filter(i=>!field.includes(i)).sort((a,b)=>pl[a]-pl[b]);
  if(!bench.length)return 'Aucun remplaçant disponible.';
  field[kx]=bench[0];inj={t:X,ty:'inj',o:x,i:bench[0],k:kx,pos:P.slots[kx]}}
 const prefP=i=>{const ok=new Set(P.pos.map(q=>q.id));return (byId(i)?.[P.mode=='indoor'?'pin':'pout']||[]).filter(q=>q&&ok.has(q))};
 const c=mkCfg({mode:P.mode,pos:P.pos,D:P.D,per:P.per,ids:act,lvlOf,prefOf:prefP,gk:P.gk,t0:X,init:{field,played:pl,bs},gap:P.gap,lock:P.lock,first:P.first||1,ry:P.ry});
 const r=runPlan(c,P.seed,1500);
 const ev=P.ev.filter(e=>e.t<=X);if(inj)ev.push(inj);ev.push(...r.ev);ev.sort((a,b)=>a.t-b.t);
 for(const i of P.ids)for(let m=X;m<P.D;m++)P.grid[i][m]=(r.grid[i]&&r.grid[i][m]!=null)?r.grid[i][m]:-1;
 P.ev=ev;P.out[x]=X;for(const q in LIVE.done)if(+q.split('-')[0]>X)delete LIVE.done[q];
 save();return null;
}

/* ---------- score en direct ---------- */
const sheet=()=>{if(!LIVE.sheet)LIVE.sheet={goals:[],them:0,pcFor:0,pcAg:0,comment:''};return LIVE.sheet};
function scoreHTML(){if(!PLAN)return'';const s=sheet(),P=PLAN,pl=[...P.ids,P.gk].filter(Boolean),w=W();
 return `<div class="card score"><div class="sb"><div><span class="note">${esc(ourName())}</span><b class="sc">${s.goals.length}</b></div><span class="dash">–</span><div><span class="note">${esc(P.opp||'Adversaire')}</span><b class="sc">${s.them}</b></div></div>
 <p><button class="btn pri big" data-goal>But de ${esc(ourName())} !</button></p>
 <div class="cnt"><span>But adverse</span><button class="btn sm" data-x="them-" aria-label="Retirer un but adverse">−</button><b>${s.them}</b><button class="btn sm" data-x="them+" aria-label="Ajouter un but adverse">+</button></div>
 <div class="cnt"><span>PC ${esc(ourName())}</span><button class="btn sm" data-x="pcFor-" aria-label="Retirer un PC pour nous">−</button><b>${s.pcFor}</b><button class="btn sm" data-x="pcFor+" aria-label="Ajouter un PC pour nous">+</button></div>
 <div class="cnt"><span>PC adverses</span><button class="btn sm" data-x="pcAg-" aria-label="Retirer un PC adverse">−</button><b>${s.pcAg}</b><button class="btn sm" data-x="pcAg+" aria-label="Ajouter un PC adverse">+</button></div>
 ${s.goals.length?`<ol class="goals">${s.goals.map((g,j)=>`<li><span>${g.tm}′ · ${esc(pName(g.pid))} · ${g.type=='pc'?'sur PC':'en jeu'}</span><button class="btn sm" data-gdel="${j}">Retirer</button></li>`).join('')}</ol>`:''}
 </div>`}
function curMin(){const P=PLAN,p=P.per[LIVE.k],L=p.e-p.s;return p.s+Math.min(L-1,Math.floor(Math.min(el(),L*60)/60))+1}
function scoreAct(t){const s=sheet();
 if(t.dataset.goal!=null){goalDialog();return}
 else if(t.dataset.x){const f=t.dataset.x.slice(0,-1),d=t.dataset.x.endsWith('+')?1:-1;s[f]=Math.max(0,(+s[f]||0)+d)}
 else s.goals.splice(+t.dataset.gdel,1);
 save();$('#lscore').innerHTML=scoreHTML();}

/* ---------- fichier de sauvegarde (export / import) ---------- */
const slug=s=>String(s||'equipe').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'equipe';
function fileData(t){return{app:'pimp-my-coach',v:1,version:APP_VERSION,schema:SCHEMA,savedAt:new Date().toISOString(),team:{id:t.id,name:t.name,g:t.g,fmt:t.fmt,players:t.players,brief:t.brief,keeper:t.keeper,upd:t.upd},matches:t.matches,del:t.del}}
function cleanMatch(m){m=migrate(Object.assign({},m),MATCH_MIG);return{schema:SCHEMA,id:cid(m.id)||uid('m'),date:cdate(m.date),opp:cstr(m.opp,80),mode:m.mode=='outdoor'?'outdoor':'indoor',D:cint(m.D,0,300,0),periods:cint(m.periods,0,6,0),us:cint(m.us,0,99,0),them:cint(m.them,0,99,0),pcFor:cint(m.pcFor,0,99,0),pcAg:cint(m.pcAg,0,99,0),comment:cstr(m.comment,4000),
 goals:arr(m.goals).slice(0,60).filter(g=>g&&typeof g=='object').map(g=>({pid:cid(g.pid),name:cstr(g.name,60),type:g.type=='pc'?'pc':'jeu',tm:cint(g.tm,0,300,0)})),
 players:arr(m.players).slice(0,60).filter(p=>p&&cid(p.pid)).map(p=>({pid:cid(p.pid),name:cstr(p.name,60),min:cint(p.min,0,300,0),gk:!!p.gk})),savedAt:cstr(m.savedAt,40)}}
function mergeIn(t,d){
 if(!d||d.app!='pimp-my-coach')throw new Error('format');
 if(num(d.schema)>SCHEMA)throw new Error('newer');
 if(d.team)migrate(d.team,TEAM_MIG);
 const dt=d.team||{};
 if(num(dt.upd)>num(t.upd)){t.name=cstr(dt.name||t.name,60);t.g=dt.g=='m'?'m':'f';t.fmt=cleanFmt(dt.fmt)||t.fmt;t.players=cleanPlayers(dt.players);if(dt.brief)t.brief=cleanBrief(dt.brief);if(dt.keeper)t.keeper=cleanKeeper(dt.keeper);t.upd=num(dt.upd)}
 const del=new Set([...t.del,...arr(d.del).map(String)]),map={},added=[];
 for(const m of t.matches)map[m.id]=m;
 for(const m of arr(d.matches)){if(!m||!m.id)continue;const c=cleanMatch(m),o=map[c.id];if(!o||c.savedAt>String(o.savedAt||'')){map[c.id]=c;added.push(c)}}
 t.del=[...del];t.matches=Object.values(map).filter(m=>!del.has(m.id));
 return added.filter(m=>!del.has(m.id));
}
function fileCardHTML(){return `<h3>Sauvegarde dans un fichier${info('file')}</h3>
 <p class="note">Une copie de l’équipe (${W().js}, postes) et de tous ses matchs. Utile comme sauvegarde ou pour transmettre une équipe sans compte.</p>
 <p class="row"><button class="btn" id="fExp">Exporter (télécharger)</button><label class="btn file">Importer un fichier<input type="file" id="fImp" accept=".json,application/json" hidden></label><span class="note" id="fMsg"></span></p>`}
$('#season').addEventListener('change',async e=>{if(e.target.id!='fImp')return;const file=e.target.files[0];if(!file)return;
 try{const d=JSON.parse(await file.text());if(!d||d.app!='pimp-my-coach')throw 0;
  let t=ST.teams.find(x=>x.id==cid(d.team&&d.team.id));const created=!t;
  if(!t){t=newTeam(cstr(d.team&&d.team.name||'Équipe importée',60),d.team&&d.team.g,[]);t.id=cid(d.team&&d.team.id)||t.id;t.upd=0;ST.teams.push(t)}
  const added=mergeIn(t,d);ST.cur=t.id;bind();save();if(t.cloud)for(const m of added)cloudSaveMatch(t,m);
  renderTeamBar();setTab('season');$('#fMsg').textContent=created?'Équipe ajoutée depuis le fichier.':'Fichier importé et fusionné.'}
 catch(err){$('#fMsg').textContent=err&&err.message=='newer'?'Ce fichier vient d’une version plus récente : mettez d’abord l’application à jour.':'Ce fichier n’est pas un fichier Pimp-my-coach.'}});
function exportFile(){const team=T(),b=new Blob([JSON.stringify(fileData(team),null,1)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download=`pimp-my-coach-${slug(team.name)}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);$('#fMsg').textContent='Fichier téléchargé.'}

/* ---------- synchronisation (Firebase) ---------- */
const FBV='https://www.gstatic.com/firebasejs/10.14.1/';
const SYNC={status:'init',user:null,anon:null,err:'',pending:false,cache:false};let FB=null,unsubTeams=null,firstSnap=false;
const mSubs={},lastPush={},pushT={};
const syncFields=t=>({name:t.name,g:t.g,fmt:t.fmt,players:t.players,brief:t.brief,keeper:t.keeper,set:t.set,plan:t.plan||null,sheet:t.live.sheet||null,savedId:t.live.savedId||null,closed:!!t.live.closed});
async function initSync(){
 const cfg=window.PMC_FIREBASE;
 if(!cfg||!cfg.apiKey||!cfg.projectId){SYNC.status='nocfg';renderSyncUI();return}
 try{
  const[A,Au,F]=await Promise.all([import(FBV+'firebase-app.js'),import(FBV+'firebase-auth.js'),import(FBV+'firebase-firestore.js')]);
  const app=A.initializeApp(cfg),auth=Au.getAuth(app);let db;
  try{db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()}),ignoreUndefinedProperties:true})}catch(e){db=F.getFirestore(app)}
  FB={Au,F,auth,db};
  Au.onAuthStateChanged(auth,onUser);
 }catch(e){SYNC.status='err';SYNC.err='Le service de synchronisation n’a pas pu être chargé (pas de connexion ?). Les données restent sur cet appareil.';renderSyncUI()}
}
function stopSubs(){if(unsubTeams)unsubTeams();unsubTeams=null;for(const k in mSubs){mSubs[k]();delete mSubs[k]}firstSnap=false}
function startSubs(){const{F,db}=FB,uidv=SYNC.user.uid;
 unsubTeams=F.onSnapshot(F.query(F.collection(db,'teams'),F.where('members','array-contains',uidv)),{includeMetadataChanges:true},snap=>{
  SYNC.pending=snap.metadata.hasPendingWrites;SYNC.cache=snap.metadata.fromCache;
  const seen=new Set();let changed=false;
  for(const d of snap.docs){seen.add(d.id);if(d.metadata.hasPendingWrites)continue;if(applyRemote(d.id,d.data()))changed=true;subMatches(d.id)}
  if(!snap.metadata.fromCache){
   for(const t of ST.teams.slice())if(t.cloud&&!seen.has(t.id)){ST.teams=ST.teams.filter(x=>x!==t);changed=true}
   if(!firstSnap){firstSnap=true;for(const t of ST.teams.slice())if(!t.cloud){if(t.sample){if(seen.size){ST.teams=ST.teams.filter(x=>x!==t);changed=true}}else uploadTeam(t)}}
   if(!ST.teams.length){const t=newTeam('Mon équipe','f',[]);t.sample=true;ST.teams.push(t);changed=true}
  }
  if(changed){bind();try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}softRender()}
  renderSyncUI();
 },err=>{SYNC.status='err';SYNC.err='Synchronisation interrompue. Rechargez la page.';renderSyncUI()});
}
function applyRemote(id,d){
 let t=ST.teams.find(x=>x.id==id),isNew=!t;
 if(!t){t=newTeam(String(d.name||'Équipe'),d.g,[]);t.id=id;ST.teams=ST.teams.filter(x=>!(x.sample&&!x.cloud));ST.teams.push(t)}
 // données écrites par une version plus récente : lecture seule, rien n'est réécrit
 const wasRo=!!t.ro;t.ro=num(d.schema)>SCHEMA;if(t.ro){t.cloud=true;t.name=cstr(d.name||t.name,60);return isNew||!wasRo}
 const old=num(d.schema)<SCHEMA;d=migrate(JSON.parse(JSON.stringify(d)),TEAM_MIG);
 const before=JSON.stringify(syncFields(t));
 t.cloud=true;t.owner=cstr(d.owner,128);t.members=arr(d.members).slice(0,50).map(x=>cstr(x,128));
 t.name=cstr(d.name||t.name,60);t.g=d.g=='m'?'m':'f';t.fmt=cleanFmt(d.fmt)||t.fmt;t.players=cleanPlayers(d.players);t.brief=cleanBrief(d.brief);t.keeper=cleanKeeper(d.keeper);t.invite=cid(d.invite);
 t.set=cleanSet(d.set);
 const np=cleanPlan(d.plan);
 if((np&&np.pid)!==(t.plan&&t.plan.pid))t.live=newLive();
 t.plan=np;t.live.sheet=cleanSheet(d.sheet);t.live.savedId=cid(d.savedId)||null;t.live.closed=!!d.closed;t.upd=num(d.upd);
 const after=JSON.stringify(syncFields(t));lastPush[id]=old?'':after;if(old)setTimeout(()=>pushTeam(t),500);
 return isNew||wasRo||before!==after;
}
function subMatches(tid){if(mSubs[tid])return;const{F,db}=FB;
 mSubs[tid]=F.onSnapshot(F.collection(db,'teams',tid,'matches'),snap=>{const t=ST.teams.find(x=>x.id==tid);if(!t)return;
  t.matches=snap.docs.map(d=>cleanMatch(Object.assign({},d.data(),{id:d.id})));try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}
  if(TAB=='season'&&T().id==tid)renderSeason()},()=>{});}
async function uploadTeam(t){if(!FB||!SYNC.user)return;const{F,db}=FB,u=SYNC.user.uid;
 try{t.cloud=true;t.owner=u;t.members=[u];t.upd=Date.now();const f=syncFields(t);lastPush[t.id]=JSON.stringify(f);
  await F.setDoc(F.doc(db,'teams',t.id),Object.assign({},f,{owner:u,members:[u],upd:t.upd,schema:SCHEMA,appVersion:APP_VERSION}));
  for(const m of t.matches)await F.setDoc(F.doc(db,'teams',t.id,'matches',m.id),m);
  subMatches(t.id);renderSyncUI()}catch(e){t.cloud=false;SYNC.err='Envoi impossible pour l’équipe '+t.name+'.';renderSyncUI()}}
function schedPush(){if(!FB||!SYNC.user)return;const t=T();if(!t.cloud){if(firstSnap&&!t.sample&&!t.uploading){t.uploading=true;uploadTeam(t).finally(()=>{t.uploading=false})}return}clearTimeout(pushT[t.id]);pushT[t.id]=setTimeout(()=>pushTeam(t),900)}
function pushTeam(t){if(!FB||!SYNC.user||!t.cloud||t.ro||!ST.teams.includes(t))return;const f=syncFields(t),j=JSON.stringify(f);if(j===lastPush[t.id])return;
 lastPush[t.id]=j;t.upd=Date.now();const{F,db}=FB;F.updateDoc(F.doc(db,'teams',t.id),Object.assign({},f,{upd:t.upd,schema:SCHEMA,appVersion:APP_VERSION})).catch(()=>{SYNC.err='Une modification n’a pas pu être synchronisée.';renderSyncUI()})}
function cloudSaveMatch(t,m){if(!FB||!SYNC.user||!t.cloud||t.ro)return;m=Object.assign({},m,{schema:SCHEMA});const{F,db}=FB;const b=Object.assign({},m);delete b.id;F.setDoc(F.doc(db,'teams',t.id,'matches',m.id),b).catch(()=>{})}
function cloudDelMatch(t,id){if(!FB||!SYNC.user||!t.cloud||t.ro)return;if(t.owner&&t.owner!=SYNC.user.uid)return;const{F,db}=FB;F.deleteDoc(F.doc(db,'teams',t.id,'matches',id)).catch(()=>{})}
async function cloudRemoveTeam(t){if(!FB||!SYNC.user||!t.cloud)return;const{F,db}=FB,u=SYNC.user.uid;
 if(mSubs[t.id]){mSubs[t.id]();delete mSubs[t.id]}
 try{if(t.owner==u){if(t.invite)await F.deleteDoc(F.doc(db,'invites',t.invite)).catch(()=>{});for(const m of t.matches)await F.deleteDoc(F.doc(db,'teams',t.id,'matches',m.id));await F.deleteDoc(F.doc(db,'teams',t.id))}
  else await F.updateDoc(F.doc(db,'teams',t.id),{members:F.arrayRemove(u)})}catch(e){}}
function softRender(){const a=document.activeElement;if(a&&a.closest&&a.closest('main')&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;renderTeamBar();if(TAB!='live')setTab(TAB)}
const AUTHMSG={'auth/invalid-credential':'E-mail ou mot de passe incorrect.','auth/wrong-password':'E-mail ou mot de passe incorrect.','auth/user-not-found':'E-mail ou mot de passe incorrect.','auth/email-already-in-use':'Un compte existe déjà avec cet e-mail : connectez-vous.','auth/weak-password':'Mot de passe trop faible : au moins 10 caractères.','auth/password-does-not-meet-requirements':'Mot de passe trop faible : au moins 10 caractères, avec lettres et chiffres.','auth/invalid-email':'Adresse e-mail non valide.','auth/network-request-failed':'Pas de connexion Internet.','auth/too-many-requests':'Trop d’essais. Réessayez dans quelques minutes.','auth/credential-already-in-use':'Un compte existe déjà avec cet e-mail : connectez-vous.','auth/operation-not-allowed':'Ce mode de connexion n’est pas activé dans Firebase.','auth/admin-restricted-operation':'Ce mode de connexion n’est pas activé dans Firebase.'};
function syncBadge(){const s=SYNC.status;
 if(s=='on')return SYNC.cache?'<span class="badge off">Hors ligne · synchro au retour du réseau</span>':SYNC.pending?'<span class="badge wait">Synchronisation…</span>':'<span class="badge ok">Synchronisé</span>';
 if(s=='out')return '<button class="badge btnb" data-login>Non synchronisé · se connecter</button>';
 if(s=='err')return '<span class="badge off">Synchro indisponible</span>';
 if(s=='nocfg')return '<span class="badge off">Mode local</span>';return ''}
function shareHTML(t){return `<div id="sharebox">${shareInner(t)}</div>`}
function shareInner(t){
 if(SYNC.status=='init')return `<p class="note">Partage : chargement du compte…</p>`;
 if(!SYNC.user)return `<p class="note">Partage : connectez-vous (bouton Login en haut à droite) pour partager cette équipe avec un autre coach.</p>`;
 if(!t.cloud)return `<p class="note">Partage : envoi de l’équipe vers votre compte en cours… Modifiez un élément de l’équipe si ce message reste affiché.</p>`;
 const n=arr(t.members).length,cnt=`<p class="note">${n} coach${n>1?'s':''} sur cette équipe.</p>`;
 if(t.owner!=SYNC.user.uid)return `<div class="share"><h4>Partager avec un autre coach</h4><p class="note">Seul le propriétaire de l’équipe peut inviter un coach.</p>${cnt}</div>`;
 return `<div class="share"><h4>Partager avec un autre coach</h4>
 ${t.invite?`<p class="note">Donnez ce code d’invitation : la personne le saisit dans « Rejoindre une équipe ». Elle pourra voir et modifier l’équipe et ses matchs. Révoquez le code dès que le coach a rejoint l’équipe.</p>
 <p class="row"><code class="code">${esc(t.invite)}</code><button class="btn sm" id="cpCode">Copier</button><button class="btn sm" id="invNew">Nouveau code</button><button class="btn sm" id="invDel">Révoquer</button><span class="note" id="cpMsg"></span></p>`
 :`<p class="note">Créez un code d’invitation à usage temporaire. Il ne donne accès qu’à cette équipe et peut être révoqué à tout moment.</p><p class="row"><button class="btn sm" id="invNew">Créer un code d’invitation</button><span class="note" id="cpMsg"></span></p>`}
 ${cnt}</div>`}
function newCode(){const A='abcdefghijkmnpqrstuvwxyz23456789',b=new Uint8Array(24);crypto.getRandomValues(b);return Array.from(b,x=>A[x&31]).join('')}
async function setInvite(t,make){const{F,db}=FB;const old=t.invite;
 if(make){const code=newCode();await F.setDoc(F.doc(db,'invites',code),{team:t.id,by:SYNC.user.uid,at:Date.now()});await F.updateDoc(F.doc(db,'teams',t.id),{invite:code});t.invite=code}
 else{await F.updateDoc(F.doc(db,'teams',t.id),{invite:''});t.invite=''}
 if(old)await F.deleteDoc(F.doc(db,'invites',old)).catch(()=>{});save()}
function renderSyncUI(){const b=$('#syncb');if(b)b.innerHTML=syncBadge();renderAcct();renderJoin();const sb=$('#sharebox');if(sb){const h=shareInner(T());if(sb.dataset.h!==h){sb.dataset.h=h;sb.innerHTML=h}}}
function renderJoin(){const j=$('#join');if(!j)return;const show=SYNC.status=='on';if(j.dataset.on==String(show))return;j.dataset.on=String(show);
 j.innerHTML=show?`<details><summary>Rejoindre une équipe</summary><p class="row"><input type="text" id="jCode" placeholder="Code d’invitation reçu" aria-label="Code d’invitation" autocomplete="off" spellcheck="false"><button class="btn sm" id="jGo">Rejoindre</button></p><p class="msg" id="jMsg"></p></details>`:''}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.login!=null){loginDialog();return}
 if(b.id=='fExp'){exportFile();return}
 if(b.id=='invNew'||b.id=='invDel'){if(!FB||!SYNC.user)return;b.disabled=true;try{await setInvite(T(),b.id=='invNew');rer()}catch(err){b.disabled=false;$('#cpMsg').textContent='Action impossible (connexion ou droits).'}return}
 if(b.id=='cpCode'){try{await navigator.clipboard.writeText(T().invite||'');$('#cpMsg').textContent='Copié.'}catch(err){$('#cpMsg').textContent='Sélectionnez le code et copiez-le.'}return}
 if(b.id=='jGo'){const code=($('#jCode').value||'').trim().toLowerCase(),m=$('#jMsg');if(!/^[a-z0-9]{20,40}$/.test(code)){m.textContent='Code non valide : il compte 24 caractères.';return}
  const{F,db}=FB;m.textContent='Connexion à l’équipe…';
  try{const inv=await F.getDoc(F.doc(db,'invites',code));const tid=inv.exists()?cid((inv.data()||{}).team):'';if(!tid)throw 0;
   await F.updateDoc(F.doc(db,'teams',tid),{members:F.arrayUnion(SYNC.user.uid),join:code});ST.cur=tid;m.textContent='Équipe rejointe.'}catch(err){m.textContent='Code inconnu, révoqué ou accès refusé.'}return}

});

/* ---------- fenêtres (modales) ---------- */
let MODAL=null;
function openModal(kind,title,body){MODAL=kind;const m=$('#modal');m.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mTitle"><div class="row between"><h3 id="mTitle">${title}</h3><button class="btn sm" data-close aria-label="Fermer">Fermer</button></div>${body}</div>`;m.hidden=false;document.body.classList.add('noscroll');setTimeout(()=>{const f=m.querySelector('input,.pick');f&&f.focus()},30)}
function closeModal(){const was=MODAL;MODAL=null;if(was=='login'&&WIZ==2)setTimeout(()=>wizAfterLogin(0),0);$('#modal').hidden=true;$('#modal').innerHTML='';document.body.classList.remove('noscroll')}
$('#modal').addEventListener('click',e=>{if(e.target.id=='modal'||e.target.closest('[data-close]'))closeModal()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&MODAL)closeModal()});

/* ---------- clubs, couleurs et profil ---------- */
const CLUBS=['Aalst','Amicale Anderlecht','Andenne','Anhée','Antwerp','Arcus','Argos','Arlon','Artemis','Ascalon','Baudouin','Bayard','Beerschot','Beveren','Black Bears','Blackbirds','Blue Lions','Blue Sox','Braxgata','Brugge','BUHC','Chessy','Ciney','Constantia','Daring','Deers Team','Dender','Dendermonde','Diksmuide','Dragons','Eclair','Embourg','Gantoise','Genk','Green Devils','Grez','Hannut','Herakles','Hermes','Hoegaarden','Hoekies','Huy','Indiana','Isca','Ixelles','Jaguar','Keerbergen','Knokke','Koksijde','La Louvière','Langeveld','LARA','Léopard','Léopold','Leuven','Linkebeek','Lokeren','Louvain-la-Neuve','Luxembourg','Lynx','Maasmechelen','Marche','Mechelse','Meetjesland','Merode','Mol','Namur','Neupré','Noorderkempen','Old Club','Olympia','Ombrage','Orée','Parc','Phoenix','Pingouin','Polo','Primerose','Racing','Rapid','Rasante','Red Wings','Relax','Rix','Roeselare','Rotselaar','Saint-Georges','Sapinière','Sint-Truiden','Stix','Sukkelweg','Taxandria','Tongeren','Tournai','Uccle Sport','Verviers','Victory','Vivier d’Oie','Vrijbroek','Waterloo Ducks','Wellington','Wetthra Giants','White Star','Wildcats','Woluwé','Wolvendael','Yellow Sticks','Zaid'];
const THEMES={blue:{n:'Bleu',c:'#002e56'},green:{n:'Vert',c:'#0b6b3a'},red:{n:'Rouge',c:'#b3121f'},yellow:{n:'Jaune',c:'#f2c200'},black:{n:'Noir',c:'#141414'}};
ST.pref=Object.assign({club:'',theme:'blue',consent:null,welcomed:false},ST.pref||{});
let PROFILE=null,ADMIN=false;
const cleanProfile=p=>p&&typeof p=='object'?{name:cstr(p.name,60),club:cstr(p.club,60),cry:cstr(p.cry,80),theme:THEMES[p.theme]?p.theme:'blue',email:cstr(p.email,120)}:null;
const curClub=()=>((PROFILE&&PROFILE.club)||ST.pref.club||'').trim();
const CLUB_THEME={'Orée':'blue','Rasante':'green','White Star':'red','Ombrage':'yellow','Racing':'black'};
const defCry=c=>(c?c+'! ':'')+'On va tout gagner !';
const curCry=()=>((PROFILE&&PROFILE.cry)||ST.pref.cry||'').trim();
const curTheme=()=>(PROFILE&&PROFILE.theme)||ST.pref.theme||'blue';
const ourName=()=>curClub()||'notre équipe';
function applyTheme(){const th=THEMES[curTheme()]?curTheme():'blue',c=curClub();
 document.documentElement.dataset.club=th;const mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.content=THEMES[th].c;
 const isOree=/^(royal\s+)?or[ée]e$/i.test(c);document.documentElement.dataset.oree=isOree?'1':'0';$('#logo').hidden=!isOree;const cb=$('#clubb');cb.hidden=isOree||!c;cb.textContent=c;
 $('#tag').textContent=curCry()||(c?`${c}! ${c}! ${c}! On va tout gagner!`:'On va tout gagner!');$('#footclub').textContent=(c||'Hockey')+' · hockey'}
const clubSelect=(id,cur,cry,noCry)=>{const inList=CLUBS.includes(cur),cv=cry||defCry(cur);return `<label class="f">${noCry?'Votre club':'Club'}<select id="${id}" data-cur="${esc(cur||'')}">${['',...CLUBS].map(c=>`<option value="${esc(c)}"${c==(inList?cur:'')&&(inList||!cur)?' selected':''}>${c?esc(c):'— choisir —'}</option>`).join('')}<option value="__other"${cur&&!inList?' selected':''}>Autre…</option></select></label>${noCry?'':`
 <label class="f">Mon cri de club (affiché sous le titre)<input type="text" id="${id}Cry" maxlength="80" value="${esc(cv)}" data-auto="${cv==defCry(cur)?1:0}"></label>`}`};
const readClub=id=>{const s=$('#'+id),v=s.value;return v=='__other'?(CLUBS.includes(s.dataset.cur)?'':s.dataset.cur||''):v};
const readCry=id=>{const i=$('#'+id+'Cry'),v=(i&&i.value||'').trim().slice(0,80);return v||defCry(readClub(id))};
const themePick=(name,cur)=>`<fieldset class="f"><legend>Couleur dominante</legend><div class="swatches">${Object.entries(THEMES).map(([k,t])=>`<label class="sw"><input type="radio" name="${name}" value="${k}"${k==cur?' checked':''}><i style="background:${t.c}"></i>${esc(t.n)}</label>`).join('')}</div></fieldset>`;
const readTheme=name=>(document.querySelector(`input[name="${name}"]:checked`)||{}).value||'blue';
document.addEventListener('input',e=>{const t=e.target;if(t.id&&/Cry$/.test(t.id))t.dataset.auto='0'});
document.addEventListener('change',e=>{const t=e.target;if(t.tagName=='SELECT'&&/Club$/.test(t.id)){const c=readClub(t.id),th=CLUB_THEME[c],r=th&&document.querySelector(`input[name="${t.id.replace(/Club$/,'Th')}"][value="${th}"]`);if(r)r.checked=true;
  if(t.id=='wClub'){ST.pref.club=c;ST.pref.cry=defCry(c);if(th)ST.pref.theme=th;applyTheme()}}
 const ci=t.tagName=='SELECT'&&$('#'+t.id+'Cry');if(ci&&ci.dataset.auto=='1')ci.value=defCry(readClub(t.id))
 if(t.type=='radio'&&/^(wTh|sTh|prTh)$/.test(t.name)){document.documentElement.dataset.club=t.value}});

/* ---------- bienvenue et consentement ---------- */
/* ---------- assistant de première ouverture ---------- */
let WIZ=0,WIZP=[];
const wzHead=(n,title)=>`<p class="wzstep">Étape ${n} sur 3</p><h3>${title}</h3>`;
const wzQuit='<button class="btn ghost" id="wzQuit">Quitter l’assistant</button>';
function welcome(){if(ST.pref.welcomed)return;WIZ=1;
 $('#consent').innerHTML=`<div class="consent" role="dialog" aria-label="Bienvenue">${wzHead(1,'Bienvenue sur Pimp-my-coach')}
 <div class="form one">${clubSelect('wClub',ST.pref.club,'',true)}</div>
 <p class="note">Les couleurs suivent votre club. Couleur et cri de club se changent ensuite dans « Mon profil » (ou « Confidentialité », en bas de page).</p>
 <p class="note"><b>Statistiques d’usage anonymes ?</b> Elles comptent l’utilisation de l’application, sans aucun nom d’enfant. Vous pourrez changer d’avis dans « Confidentialité ».</p>
 <p class="row"><button class="btn pri" id="wYes">Accepter</button><button class="btn" id="wNo">Refuser</button>${wzQuit}</p></div>`}
function wizAccount(){if(!FB||SYNC.user)return wizTeam();WIZ=2;
 $('#consent').innerHTML=`<div class="consent" role="dialog" aria-label="Compte">${wzHead(2,'Un compte ? (facultatif)')}
 <p class="note">Avec un compte, vos équipes et vos matchs sont sauvegardés en ligne, sur tous vos appareils, et vous pouvez les partager avec d’autres coachs. Sans compte, tout reste sur cet appareil.</p>
 <p class="row"><button class="btn pri" id="wzNew">Créer un compte</button><button class="btn" id="wzLog">Se connecter</button><button class="btn" id="wzSkip">Continuer sans compte</button>${wzQuit}</p></div>`}
// après la connexion : attendre les équipes du compte ; s'il y en a déjà, l'assistant s'arrête
function wizAfterLogin(n){if(WIZ!=2)return;
 if(SYNC.user&&!firstSnap&&(n||0)<25){$('#consent').innerHTML='<div class="consent"><p class="note">Chargement de vos équipes…</p></div>';return setTimeout(()=>wizAfterLogin((n||0)+1),300)}
 if(SYNC.user&&ST.teams.some(t=>!t.sample)){wizEnd();setTab('teams');return}
 wizTeam()}
function wizTeam(){WIZ=3;const t=T(),g=t.sample?t.g:'f';
 $('#consent').innerHTML=`<div class="consent" role="dialog" aria-label="Votre équipe">${wzHead(3,'Votre équipe')}
 <div class="form one"><label class="f">Nom de l’équipe<input type="text" id="wzName" maxlength="60" placeholder="par exemple U11G-2" value="${t.sample&&t.name!='Mon équipe'?esc(t.name):''}"></label>
 <label class="f">Équipe de<select id="wzG"><option value="f"${g=='f'?' selected':''}>filles</option><option value="m"${g=='m'?' selected':''}>garçons</option></select></label>
 <label class="f">Prénom à ajouter<span class="row wzadd"><input type="text" id="wzP" maxlength="60" autocomplete="off" enterkeyhint="done"><button class="btn" id="wzAdd">Ajouter</button></span></label></div>
 <div id="wzList"></div>
 <p class="note">Le niveau et les postes préférés se règlent ensuite dans « Mes équipes ».</p>
 <p class="row"><button class="btn pri" id="wzDone">Terminer</button>${wzQuit}</p></div>`;wizList()}
function wizList(){const l=$('#wzList');if(!l)return;
 l.innerHTML=WIZP.length?`<p class="note">Dans l’équipe (${WIZP.length}) :</p><div class="wzchips">${WIZP.map((n,i)=>`<span class="wzchip">${esc(n)}<button class="wzx" data-wzdel="${i}" aria-label="Retirer ${esc(n)}">×</button></span>`).join('')}</div>`:'<p class="note">Aucun prénom pour l’instant.</p>'}
function wizAdd(){const i=$('#wzP');if(!i)return;for(const n of i.value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean))if(WIZP.length<60&&!WIZP.includes(n))WIZP.push(n.slice(0,60));i.value='';wizList();i.focus()}
function wizSaveTeam(){wizAdd();const name=($('#wzName').value||'').trim().slice(0,60)||'Mon équipe',g=$('#wzG').value=='m'?'m':'f';
 let t=ST.teams.find(x=>x.sample&&!x.cloud&&!x.players.length);if(!t){t=newTeam(name,g,[]);ST.teams.push(t)}
 t.name=name;t.g=g;t.fmt=DEF_FMT(g);t.sample=false;t.upd=Date.now();
 t.players=WIZP.map(n=>({id:uid('p'),name:n,pres:true,lvl:2,pin:[],pout:[]}));
 ST.cur=t.id;bind();save();if(SYNC.user)uploadTeam(t);usage({})}
function wizEnd(){WIZ=0;WIZP=[];$('#consent').innerHTML='';ST.pref.welcomed=true;save();renderTeamBar();setTab(TAB)}
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='wzP'){e.preventDefault();wizAdd()}});
function privacyDialog(){openModal('priv','Confidentialité et statistiques',`
 <p>Les équipes et les matchs restent sur cet appareil, ou dans votre compte si vous êtes connecté. Le gestionnaire de l’application voit le nom, l’e-mail et le club des comptes inscrits, et des compteurs d’utilisation (ouvertures, équipes, préparations, matchs), jamais le contenu des équipes.</p>
 <p>Statistiques anonymes sans compte : <b>${ST.pref.consent=='yes'?'acceptées':'refusées'}</b>.</p>
 ${SYNC.user?'':`<div class="form">${clubSelect('sClub',ST.pref.club,ST.pref.cry)}</div>${themePick('sTh',ST.pref.theme)}`}
 <p class="row"><button class="btn pri" id="pvYes">Accepter les statistiques</button><button class="btn" id="pvNo">Refuser</button>${SYNC.user?'':'<button class="btn" id="pvSave">Enregistrer club, cri et couleur</button>'}</p>`)}
async function setConsent(v){ST.pref.consent=v;ST.pref.welcomed=true;save();
 if(v=='yes'&&FB&&!FB.auth.currentUser){try{await FB.Au.signInAnonymously(FB.auth)}catch(e){}}
 if(v=='no'&&SYNC.anon&&FB){try{await FB.F.deleteDoc(FB.F.doc(FB.db,'usage',SYNC.anon.uid))}catch(e){}try{await FB.Au.signOut(FB.auth)}catch(e){}}}

/* ---------- statistiques d'usage ---------- */
const devType=()=>((window.matchMedia&&matchMedia('(display-mode: standalone)').matches)?'app':'web')+(/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'-mobile':'-desktop');
function usage(inc){if(!FB)return;const u=SYNC.user||SYNC.anon;if(!u)return;if(u.isAnonymous&&ST.pref.consent!='yes')return;
 const{F,db}=FB,d={lastSeen:Date.now(),version:APP_VERSION,env:APP_ENV,registered:!u.isAnonymous,device:devType(),teams:ST.teams.length,
  teamsIndoor:ST.teams.filter(t=>t.set.mode=='indoor').length,teamsOutdoor:ST.teams.filter(t=>t.set.mode!='indoor').length};
 ST.pref.seen=ST.pref.seen||{};if(!ST.pref.seen[u.uid]){d.firstSeen=Date.now();ST.pref.seen[u.uid]=1;save()}
 for(const k in inc||{})d[k]=F.increment(inc[k]);
 F.setDoc(F.doc(db,'usage',u.uid),d,{merge:true}).catch(()=>{})}

/* ---------- compte (coin supérieur droit) ---------- */
const dispName=()=>(PROFILE&&PROFILE.name)||(SYNC.user&&SYNC.user.email)||'Mon compte';
function renderAcct(){const b=$('#acctb');if(!b)return;const s=SYNC.status;
 const h=s=='on'?`<button class="acct" id="acctBtn" aria-haspopup="menu" aria-expanded="false"><span class="av">${esc(dispName()[0].toUpperCase())}</span><span class="am">${esc(dispName())}</span></button>
  <div class="menu" id="acctMenu" role="menu" hidden><p class="note">${esc(SYNC.user.email||'')}</p>${SYNC.user.emailVerified?'':'<button role="menuitem" id="mVer">Vérifier mon adresse e-mail</button>'}<button role="menuitem" id="mProf">Mon profil (nom, club, couleur)</button><button role="menuitem" id="mPw">Changer le mot de passe</button><button role="menuitem" id="mContact">Contacter le gestionnaire</button><button role="menuitem" id="mOut">Se déconnecter</button><button role="menuitem" id="mDel">Supprimer mon compte</button><p class="note">La déconnexion efface les équipes de cet appareil ; elles restent dans votre compte.</p></div>`
  :s=='out'?'<button class="btn sm login" data-login>Login</button>':'';
 if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}
 if(s=='on'&&MODAL=='login')closeModal();
}
async function saveUser(uid,d,merge){const{F,db}=FB,ref=F.doc(db,'users',uid);try{await F.setDoc(ref,d,merge?{merge:true}:undefined)}
 catch(e){if(!('cry' in d)||!/permission/i.test(String(e&&(e.code||e.message))))throw e;const x={...d};delete x.cry;await F.setDoc(ref,x,merge?{merge:true}:undefined)}}
function loginDialog(mode){if(!FB)return;const sign=mode=='new';
 openModal('login',sign?'Créer un compte':'Connexion',sign?`<form class="mform">
  <label class="f">Nom ou surnom (affiché en haut de l’écran)<input type="text" id="aName" maxlength="40" autocomplete="nickname"></label>
  ${clubSelect('aClub',ST.pref.club,ST.pref.cry)}${themePick('aTh',ST.pref.theme)}
  <label class="f">E-mail<input type="email" id="aMail" autocomplete="username"></label>
  <label class="f">Mot de passe (10 caractères minimum)<input type="password" id="aPw" autocomplete="new-password" minlength="10"></label></form>
  <p class="note">Votre nom, votre e-mail, votre club et des compteurs d’utilisation (équipes, préparations, matchs) sont visibles par le gestionnaire de l’application, jamais le contenu de vos équipes.</p>
  <p class="row"><button class="btn pri" id="aNew">Créer mon compte</button><button class="lnk" id="aToIn">J’ai déjà un compte</button></p><p class="msg" id="aMsg" role="status"></p>`
 :`<form class="mform"><label class="f">E-mail<input type="email" id="aMail" autocomplete="username"></label><label class="f">Mot de passe<input type="password" id="aPw" autocomplete="current-password"></label></form>
  <p class="row"><button class="btn pri" id="aIn">Se connecter</button><button class="lnk" id="aReset">Mot de passe oublié</button></p>
  <p>Pas encore de compte ? <button class="lnk" id="aToNew">Créer un compte</button></p><p class="msg" id="aMsg" role="status"></p>
  <p class="note">Utilisez le même compte sur le téléphone et le PC pour retrouver partout vos équipes et vos matchs.</p>`)}
function profileDialog(first){const p=PROFILE||{};openModal('prof',first?'Complétez votre profil':'Mon profil',`<form class="mform">
 <label class="f">Nom ou surnom<input type="text" id="prName" maxlength="40" value="${esc(p.name||'')}"></label>${clubSelect('prClub',p.club||ST.pref.club,p.cry||ST.pref.cry)}${themePick('prTh',p.theme||ST.pref.theme)}</form>
 <p class="row"><button class="btn pri" id="prSave">Enregistrer</button></p><p class="msg" id="prMsg" role="status"></p>
`)}
function pwDialog(){openModal('pw','Changer le mot de passe',`<form class="mform"><label class="f">Mot de passe actuel<input type="password" id="pCur" autocomplete="current-password"></label><label class="f">Nouveau mot de passe<input type="password" id="pNew" autocomplete="new-password" minlength="10"></label><label class="f">Confirmer le nouveau mot de passe<input type="password" id="pNew2" autocomplete="new-password" minlength="10"></label></form>
 <p class="row"><button class="btn pri" id="pGo">Enregistrer</button></p><p class="msg" id="pMsg" role="status"></p>`)}
function deleteDialog(){const u=SYNC.user,own=ST.teams.filter(t=>t.cloud&&t.owner==u.uid),joined=ST.teams.filter(t=>t.cloud&&t.owner!=u.uid);
 openModal('del','Supprimer mon compte',`<p><b>Cette action est définitive.</b> Elle ne peut pas être annulée.</p>
 <ul>${own.length?`<li>Équipes supprimées pour tous leurs coachs, avec leurs matchs : ${own.map(t=>'<b>'+esc(t.name)+'</b>').join(', ')}.</li>`:''}
 ${joined.length?`<li>Vous quitterez les équipes : ${joined.map(t=>esc(t.name)).join(', ')} (elles restent à leur propriétaire).</li>`:''}
 <li>Votre profil, votre e-mail et vos statistiques d’utilisation sont effacés.</li></ul>
 <p class="note">Pour garder une copie, exportez d’abord chaque équipe (onglet Saison › Exporter).</p>
 <form class="mform"><label class="f">Mot de passe<input type="password" id="dPw" autocomplete="current-password"></label>
 <label class="f">Pour confirmer, tapez SUPPRIMER<input type="text" id="dTxt" autocomplete="off"></label></form>
 <p class="row"><button class="btn danger" id="dGo">Supprimer définitivement mon compte</button><button class="btn" data-close>Annuler</button></p><p class="msg" id="dMsg" role="status"></p>`)}
function contactDialog(){const p=PROFILE||{};openModal('contact','Contacter le gestionnaire',`<form class="mform">
 <label class="f">Sujet<select id="cType"><option value="bug">Signaler un bug</option><option value="upgrade">Demander une amélioration</option><option value="other">Autre</option></select></label>
 <label class="f">Message<textarea id="cText" rows="6" maxlength="4000" placeholder="Décrivez le problème ou l’idée. Pour un bug : ce que vous faisiez, ce qui s’est passé, sur quel appareil."></textarea></label>
 <label class="f">Votre e-mail pour la réponse (facultatif)<input type="email" id="cMail" value="${esc((SYNC.user&&SYNC.user.email)||'')}"></label></form>
 <p class="note">La version de l’application (${esc(APP_VERSION)}) et le type d’appareil sont ajoutés automatiquement. N’indiquez pas de données sur les enfants.</p>
 <p class="row"><button class="btn pri" id="cGo">Envoyer</button></p><p class="msg" id="cMsg" role="status"></p>`)}
async function purgeAndReload(){stopSubs();ST.teams=ST.teams.filter(t=>!t.cloud);if(!ST.teams.length){const t=newTeam('Mon équipe','f',[]);t.sample=true;ST.teams.push(t)}ST.cur=ST.teams[0].id;
 try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}
 try{await FB.Au.signOut(FB.auth)}catch(e){}try{await FB.F.terminate(FB.db);await FB.F.clearIndexedDbPersistence(FB.db)}catch(e){}location.reload()}
async function loadProfile(){const{F,db}=FB,u=SYNC.user;if(!u)return;
 try{const s=await F.getDoc(F.doc(db,'users',u.uid));PROFILE=s.exists()?cleanProfile(s.data()):PROFILE}catch(e){}
 if(PROFILE){if(PROFILE.cry)ST.pref.cry=PROFILE.cry;ST.pref.club=PROFILE.club;ST.pref.theme=PROFILE.theme;save()}
 applyTheme();renderAcct();if(!PROFILE&&SYNC.user&&MODAL!='login')profileDialog(true);
 await checkAdmin()
 $('#navAdmin').hidden=!ADMIN;if(!ADMIN&&TAB=='admin')setTab('teams')}
let ADMIN_WHY='';
async function checkAdmin(){const{F,db}=FB,u=SYNC.user;ADMIN=false;ADMIN_WHY='';if(!u)return;
 try{const a=await F.getDoc(F.doc(db,'config','admin'));if(!a.exists())ADMIN_WHY='le document config/admin est introuvable dans ce projet';else{const ids=arr((a.data()||{}).uids).map(x=>String(x).trim());ADMIN=ids.includes(u.uid);if(!ADMIN)ADMIN_WHY='votre identifiant n’est pas dans le champ uids'}}
 catch(e){ADMIN_WHY='accès refusé : votre identifiant n’est pas dans config/admin de ce projet, ou les nouvelles règles ne sont pas publiées'}
 $('#navAdmin').hidden=!ADMIN;if(!ADMIN&&TAB=='admin')setTab('teams')}
function onUser(u){stopSubs();PROFILE=null;ADMIN=false;$('#navAdmin').hidden=true;
 if(u&&u.isAnonymous){SYNC.anon=u;SYNC.user=null;SYNC.status='out'}
 else if(u){SYNC.user=u;SYNC.anon=null;SYNC.status='on';startSubs();loadProfile()}
 else{SYNC.user=null;SYNC.anon=null;SYNC.status='out';if(ST.pref.consent=='yes')FB.Au.signInAnonymously(FB.auth).catch(()=>{})}
 if(u)usage({opens:1});applyTheme();renderSyncUI()}
document.addEventListener('click',async e=>{const b=e.target.closest('button'),menu=$('#acctMenu');
 if(menu&&!menu.hidden&&!(e.target.closest('#acctMenu')||e.target.closest('#acctBtn'))){menu.hidden=true;$('#acctBtn')?.setAttribute('aria-expanded','false')}
 if(!b)return;
 // bienvenue / confidentialité (sans Firebase aussi)
 if(b.id=='wYes'||b.id=='wNo'){const c=readClub('wClub');ST.pref.club=c;ST.pref.cry=defCry(c);ST.pref.theme=CLUB_THEME[c]||ST.pref.theme||'blue';$('#consent').innerHTML='';applyTheme();await setConsent(b.id=='wYes'?'yes':'no');wizAccount();return}
 if(b.id=='wzQuit'){if(WIZ==1){const c=readClub('wClub');ST.pref.club=c;ST.pref.cry=defCry(c);ST.pref.theme=CLUB_THEME[c]||ST.pref.theme||'blue';applyTheme();await setConsent('no')}wizEnd();return}
 if(b.id=='wzNew'||b.id=='wzLog'){$('#consent').innerHTML='';loginDialog(b.id=='wzNew'?'new':'login');return}
 if(b.id=='wzSkip'){wizTeam();return}
 if(b.id=='wzAdd'){wizAdd();return}
 if(b.dataset.wzdel!==undefined){WIZP.splice(+b.dataset.wzdel,1);wizList();return}
 if(b.id=='wzDone'){wizSaveTeam();wizEnd();setTab('teams');return}
 if(b.id=='fPriv'){privacyDialog();return}
 if(b.id=='pvYes'||b.id=='pvNo'){await setConsent(b.id=='pvYes'?'yes':'no');closeModal();return}
 if(b.id=='pvSave'){ST.pref.club=readClub('sClub');ST.pref.cry=readCry('sClub');ST.pref.theme=readTheme('sTh');save();applyTheme();closeModal();return}
 if(b.id=='fContact'||b.id=='mContact'){if(menu)menu.hidden=true;contactDialog();return}
 if(!FB){if(b.id=='cGo')$('#cMsg').textContent='Envoi impossible : synchronisation non configurée.';return}
 const{Au,auth,F,db}=FB;
 if(b.id=='acctBtn'){const open=menu.hidden;menu.hidden=!open;b.setAttribute('aria-expanded',String(open));return}
 if(b.id=='aToNew'){loginDialog('new');return}
 if(b.id=='aToIn'){loginDialog('in');return}
 if(b.id=='mVer'){try{await Au.sendEmailVerification(auth.currentUser);b.textContent='E-mail de vérification envoyé'}catch(err){b.textContent='Envoi impossible, réessayez'}return}
 if(b.id=='mOut'){if(SYNC.pending&&!b.dataset.armed){b.dataset.armed=1;b.textContent='Des modifications ne sont pas encore envoyées. Se déconnecter quand même ?';return}menu.hidden=true;await purgeAndReload();return}
 if(b.id=='mPw'){menu.hidden=true;pwDialog();return}
 if(b.id=='mProf'){menu.hidden=true;profileDialog(false);return}
 if(b.id=='mDel'){menu.hidden=true;deleteDialog();return}
 if(b.id=='prSave'){const name=($('#prName').value||'').trim(),club=readClub('prClub'),cry=readCry('prClub'),theme=readTheme('prTh'),m=$('#prMsg');
  if(!name){m.textContent='Indiquez un nom ou un surnom.';return}
  try{const u=SYNC.user;await saveUser(u.uid,{name,club,cry,theme,email:u.email||'',updated:Date.now()},true);PROFILE={name,club,cry,theme,email:u.email||''};ST.pref.club=club;ST.pref.cry=cry;ST.pref.theme=theme;save();applyTheme();renderAcct();closeModal()}
  catch(err){m.textContent='Enregistrement impossible. Vérifiez la connexion.'}return}
 if(b.id=='aIn'||b.id=='aReset'){const mail=($('#aMail').value||'').trim(),pw=$('#aPw').value||'',m=$('#aMsg');
  try{if(b.id=='aReset'){if(!mail){m.textContent='Indiquez d’abord votre e-mail.';return}await Au.sendPasswordResetEmail(auth,mail);m.textContent='Si un compte existe pour cette adresse, un e-mail de réinitialisation a été envoyé.';return}
   if(!mail||!pw){m.textContent='Indiquez votre e-mail et votre mot de passe.';return}
   m.textContent='Connexion…';const prev=auth.currentUser&&auth.currentUser.isAnonymous?auth.currentUser.uid:null;
   const r=await Au.signInWithEmailAndPassword(auth,mail,pw);
   if(prev&&r.user.uid!=prev)F.setDoc(F.doc(db,'usage',r.user.uid),{anonIds:F.arrayUnion(prev)},{merge:true}).catch(()=>{})}
  catch(err){m.textContent=AUTHMSG[err&&err.code]||'Connexion impossible. Réessayez.'}return}
 if(b.id=='aNew'){const name=($('#aName').value||'').trim(),club=readClub('aClub'),cry=readCry('aClub'),theme=readTheme('aTh'),mail=($('#aMail').value||'').trim(),pw=$('#aPw').value||'',m=$('#aMsg');
  if(!name){m.textContent='Indiquez un nom ou un surnom.';return}if(!mail){m.textContent='Indiquez votre e-mail.';return}if(pw.length<10){m.textContent='Choisissez un mot de passe d’au moins 10 caractères.';return}
  try{m.textContent='Création du compte…';let user;const cur=auth.currentUser,wasAnon=!!(cur&&cur.isAnonymous);
   if(wasAnon){const r=await Au.linkWithCredential(cur,Au.EmailAuthProvider.credential(mail,pw));user=r.user}
   else{const r=await Au.createUserWithEmailAndPassword(auth,mail,pw);user=r.user}
   await saveUser(user.uid,{name,club,cry,theme,email:mail,created:Date.now(),updated:Date.now()});
   PROFILE={name,club,cry,theme,email:mail};ST.pref.club=club;ST.pref.cry=cry;ST.pref.theme=theme;save();
   try{await Au.sendEmailVerification(user)}catch(e){}
   if(wasAnon)onUser(auth.currentUser||user);else{applyTheme();renderAcct()}
   usage({});closeModal()}
  catch(err){m.textContent=AUTHMSG[err&&err.code]||(err&&err.code=='auth/credential-already-in-use'?'Un compte existe déjà avec cet e-mail : connectez-vous.':'Création impossible. Réessayez.')}return}
 if(b.id=='pGo'){const cur=$('#pCur').value,n1=$('#pNew').value,n2=$('#pNew2').value,m=$('#pMsg');
  if(!cur){m.textContent='Indiquez le mot de passe actuel.';return}if(n1.length<10){m.textContent='Le nouveau mot de passe doit avoir au moins 10 caractères.';return}if(n1!==n2){m.textContent='Les deux nouveaux mots de passe ne sont pas identiques.';return}
  try{m.textContent='Enregistrement…';const u=auth.currentUser;await Au.reauthenticateWithCredential(u,Au.EmailAuthProvider.credential(u.email,cur));await Au.updatePassword(u,n1);
   $('.mbox').innerHTML='<h3>Mot de passe modifié</h3><p>Utilisez le nouveau mot de passe sur vos autres appareils.</p><p><button class="btn pri" data-close>Fermer</button></p>'}
  catch(err){m.textContent=err&&(err.code=='auth/invalid-credential'||err.code=='auth/wrong-password')?'Mot de passe actuel incorrect.':AUTHMSG[err&&err.code]||'Modification impossible. Réessayez.'}return}
 if(b.id=='dGo'){const pw=$('#dPw').value,txt=($('#dTxt').value||'').trim(),m=$('#dMsg');
  if(txt!=='SUPPRIMER'){m.textContent='Tapez SUPPRIMER en majuscules pour confirmer.';return}if(!pw){m.textContent='Indiquez votre mot de passe.';return}
  b.disabled=true;m.textContent='Suppression en cours… ne fermez pas l’application.';
  try{const u=auth.currentUser;await Au.reauthenticateWithCredential(u,Au.EmailAuthProvider.credential(u.email,pw));
   for(const t of ST.teams.filter(t=>t.cloud))await cloudRemoveTeam(t);
   await F.deleteDoc(F.doc(db,'usage',u.uid)).catch(()=>{});await F.deleteDoc(F.doc(db,'users',u.uid)).catch(()=>{});
   await Au.deleteUser(u);$('.mbox').innerHTML='<h3>Compte supprimé</h3><p>Votre compte et ses données ont été supprimés.</p>';setTimeout(purgeAndReload,1500)}
  catch(err){b.disabled=false;m.textContent=err&&(err.code=='auth/invalid-credential'||err.code=='auth/wrong-password')?'Mot de passe incorrect.':'Suppression impossible. Vérifiez la connexion et réessayez.'}return}
 if(b.id=='cGo'){const text=($('#cText').value||'').trim(),type=$('#cType').value,mail=($('#cMail').value||'').trim().slice(0,120),m=$('#cMsg');
  if(text.length<5){m.textContent='Écrivez votre message.';return}
  b.disabled=true;m.textContent='Envoi…';
  try{if(!auth.currentUser)await Au.signInAnonymously(auth);const u=auth.currentUser;
   await F.addDoc(F.collection(db,'messages'),{uid:u.uid,name:cstr(PROFILE&&PROFILE.name,60),email:mail,club:cstr(curClub(),60),type:['bug','upgrade','other'].includes(type)?type:'other',text:text.slice(0,4000),version:APP_VERSION,device:devType(),at:Date.now(),status:'new'});
   $('.mbox').innerHTML='<h3>Message envoyé</h3><p>Merci ! Le gestionnaire de l’application a bien reçu votre message.</p><p><button class="btn pri" data-close>Fermer</button></p>'}
  catch(err){b.disabled=false;m.textContent='Envoi impossible. Vérifiez la connexion et réessayez.'}return}
});

/* ---------- ressources ---------- */
let RMODE=null;
const RES={
 indoor:[
  {k:'board',t:'Tableau noir',d:'Terrain en plein écran : déplacez les joueurs, la balle et les adversaires, dessinez des flèches.'},
  {u:'https://hockey.be/wp-content/uploads/2024/11/BEL-Indoor-Rules-FR.pdf',t:'Règles de la fédération',d:'Règles de jeu du hockey indoor (ARBH, PDF).'},
  {u:'https://www.youtube.com/watch?v=l7SNb1FD3BA',t:'Les règles indoor en vidéo',d:'Expliquées par un papa (YouTube).'},
  {u:'https://www.youtube.com/watch?v=F3xw1UN-pLM&t=127s',t:'Le positionnement indoor en vidéo',d:'Expliqué par un papa (YouTube).'},
  {u:'docs/start-2-coach-lfh.pdf',t:'Start 2 Coach',d:'La boîte à outils du coach-parent débutant (LFH, PDF).'}],
 outdoor:[
  {k:'board',t:'Tableau noir',d:'Terrain en plein écran : déplacez les joueurs, la balle et les adversaires, dessinez des flèches.'},
  {u:'https://hockey.be/wp-content/uploads/2025/12/RS-LFH-2025-2026.pdf',t:'Règles de la fédération',d:'Règlement sportif de la LFH 2025-2026 (PDF).'},
  {u:'https://www.youtube.com/watch?v=RXssykP8wOY&t=13s',t:'Les règles outdoor en vidéo',d:'Expliquées par un papa (YouTube).'},
  {u:'docs/start-2-coach-lfh.pdf',t:'Start 2 Coach',d:'La boîte à outils du coach-parent débutant (LFH, PDF).'}]};
function renderResources(){const m=RMODE||S.mode;
 $('#resources').innerHTML=`<div class="card"><div class="row between"><h2>Ressources${info('resources')}</h2>
 <div class="seg sm" role="group" aria-label="Type de hockey"><button data-rmode="indoor" aria-pressed="${m=='indoor'}">Indoor</button><button data-rmode="outdoor" aria-pressed="${m=='outdoor'}">Outdoor</button></div></div>
 <div class="rgrid">${RES[m].map(r=>r.k?`<button class="rcard" data-board="${m}"><b>${esc(r.t)}</b><span>${esc(r.d)}</span></button>`
  :`<a class="rcard" href="${esc(r.u)}" target="_blank" rel="noopener"><b>${esc(r.t)} <span aria-hidden="true">↗</span></b><span>${esc(r.d)}</span></a>`).join('')}</div>
 <p class="note">Les liens s’ouvrent dans un nouvel onglet. Les vidéos et les règles demandent une connexion Internet.</p></div>`}
$('#resources').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.rmode){RMODE=b.dataset.rmode;renderResources()}
 else if(b.dataset.board)openBoard(b.dataset.board)});

/* ---------- tableau noir ---------- */
const BOARD={};let BD=null;
function boardInit(m){const pos=posOf(m),sl=slots(pos),rows=[[],[],[]];sl.forEach((id,k)=>rows[(pos.find(p=>p.id==id)||{l:1}).l].push(k));
 const ys={2:.58,1:.71,0:.84},ab=n=>{const s=String(n||'?').replace(/[^A-Za-zÀ-ÿ]/g,'');return s.length<=4?s:s.slice(0,3)};const us=[];
 [2,1,0].forEach(l=>rows[l].forEach((k,j,a)=>{const p=pos.find(q=>q.id==sl[k]);us.push({x:(j+1)/(a.length+1),y:ys[l],lab:ab(p&&p.n),full:p?p.n:''})}));
 if(hasKeeper(m))us.push({x:.5,y:.95,lab:'G',full:W().gk});
 const them=us.map(p=>({x:1-p.x,y:1-p.y,lab:'',gk:p.lab=='G',full:p.full?'Adversaire · '+p.full:'Adversaire'}));
 return{us,them,ball:{x:.5,y:.5},strokes:[],showThem:true}}
function pitchSVG(m,hz){const L='rgba(255,255,255,.85)';const ind=m=='indoor';
 return `<svg viewBox="${hz?'0 0 160 100':'0 0 100 160'}" preserveAspectRatio="none" aria-hidden="true"><g${hz?' transform="matrix(0 1 -1 0 160 0)"':''}><rect x="2" y="2" width="96" height="156" fill="none" stroke="${L}" stroke-width=".6"/>
 <line x1="2" y1="80" x2="98" y2="80" stroke="${L}" stroke-width=".5"/>${ind?'':`<line x1="2" y1="42" x2="98" y2="42" stroke="${L}" stroke-width=".4" stroke-dasharray="2 1.5"/><line x1="2" y1="118" x2="98" y2="118" stroke="${L}" stroke-width=".4" stroke-dasharray="2 1.5"/>`}
 <path d="M${ind?22:18} 2 A ${ind?28:32} ${ind?28:32} 0 0 0 ${ind?78:82} 2" fill="none" stroke="${L}" stroke-width=".6"/><path d="M${ind?22:18} 158 A ${ind?28:32} ${ind?28:32} 0 0 1 ${ind?78:82} 158" fill="none" stroke="${L}" stroke-width=".6"/>
 <rect x="44" y="0" width="12" height="2" fill="${L}"/><rect x="44" y="158" width="12" height="2" fill="${L}"/><circle cx="50" cy="${ind?14:20}" r=".7" fill="${L}"/><circle cx="50" cy="${ind?146:140}" r=".7" fill="${L}"/></g></svg>`}
const bkey=m=>m+'|'+T().id+'|'+JSON.stringify(posOf(m))+hasKeeper(m);
function openBoard(m){const k=bkey(m);if(!BOARD[k])BOARD[k]=boardInit(m);BD={m,k,st:BOARD[k],mode:'move'};
 const ov=$('#board');ov.innerHTML=`<div class="bbar"><b>Tableau noir · ${m=='indoor'?'Indoor':'Outdoor'}</b>
 <div class="seg sm" role="group" aria-label="Outil"><button data-bt="move" aria-pressed="true">Déplacer</button><button data-bt="draw" aria-pressed="false">Dessiner</button></div>
 <button class="btn sm" id="bClr">Effacer les traits</button><button class="btn sm" id="bThem" aria-pressed="${BD.st.showThem}">Adversaires</button><button class="btn sm" id="bReset">Remettre en place</button><button class="btn sm pri" id="bClose">Fermer</button></div>
 <div class="bwrap"><div class="pitchb" id="pitchb"></div></div>`;
 ov.hidden=false;document.body.classList.add('noscroll');
 try{if(ov.requestFullscreen&&!document.fullscreenElement)ov.requestFullscreen().catch(()=>{})}catch(e){}
 setTimeout(sizeBoard,30)}
function closeBoard(){const ov=$('#board');ov.hidden=true;ov.innerHTML='';BD=null;document.body.classList.remove('noscroll');try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}}
const toScr=p=>BD.hz?{x:1-p.y,y:p.x}:{x:p.x,y:p.y};
const fromScr=s=>BD.hz?{x:s.y,y:1-s.x}:{x:s.x,y:s.y};
function sizeBoard(){if(!BD)return;const w=$('.bwrap'),pb=$('#pitchb');if(!w||!pb)return;const W_=w.clientWidth-16,H_=w.clientHeight-16,hz=W_>H_*1.15;
 if(BD.hz!==hz||!pb.firstChild){BD.hz=hz;$('#board').classList.toggle('hz',hz);pb.innerHTML=pitchSVG(BD.m,hz)+'<canvas id="bcv"></canvas><div id="btok"></div>';pb.classList.toggle('drawing',BD.mode=='draw');drawTokens()}
 const r=hz?160/100:100/160;
 let h=H_,wd=h*r;if(wd>W_){wd=W_;h=wd/r}pb.style.width=wd+'px';pb.style.height=h+'px';
 const cv=$('#bcv'),dpr=window.devicePixelRatio||1;cv.width=Math.round(wd*dpr);cv.height=Math.round(h*dpr);redrawStrokes()}
const TKI={ele:'<circle cx="5" cy="9.5" r="4.6"/><circle cx="19" cy="9.5" r="4.6"/><ellipse cx="12" cy="10" rx="5.6" ry="6.2"/><path d="M12 13.5v4.8q0 2.6 2.8 2.6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="9.7" cy="9" r="1.1" fill="var(--tkd)"/><circle cx="14.3" cy="9" r="1.1" fill="var(--tkd)"/>',lion:'<circle cx="12.0" cy="4.4" r="3.3"/><circle cx="16.3" cy="5.7" r="3.3"/><circle cx="19.3" cy="9.1" r="3.3"/><circle cx="19.9" cy="13.5" r="3.3"/><circle cx="18.0" cy="17.6" r="3.3"/><circle cx="14.3" cy="20.1" r="3.3"/><circle cx="9.7" cy="20.1" r="3.3"/><circle cx="6.0" cy="17.6" r="3.3"/><circle cx="4.1" cy="13.5" r="3.3"/><circle cx="4.7" cy="9.1" r="3.3"/><circle cx="7.7" cy="5.7" r="3.3"/><circle cx="12" cy="12.4" r="8.4"/><circle cx="12" cy="12.8" r="6.2" fill="var(--tkl)"/><circle cx="9.7" cy="11.4" r="1.1"/><circle cx="14.3" cy="11.4" r="1.1"/><path d="M10.5 14h3L12 15.8z"/><path d="M12 15.8v1.2M10.3 17.4q1.7 1.1 3.4 0" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>',star:'<path d="M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1-5.4-4.9 7.2-.8z"/>',gk:'<path d="M3.8 12.6C3.8 7 7.4 3 12 3s8.2 4 8.2 9.6V13H3.8z"/><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5.6 13v3.6c0 3.3 2.9 5.4 6.4 5.9 3.5-.5 6.4-2.6 6.4-5.9V13"/><path d="M9 13v8.6M12 13v9.4M15 13v8.6M5.8 17.2h12.4"/></g><path d="M6 6.8q6-3.2 12 0" fill="none" stroke="var(--tkd)" stroke-width="1" stroke-linecap="round" opacity=".7"/>'};
function tkIcon(p){const n=String(p.full||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),k=p.gk||p.lab=='G'?'gk':/elephant/.test(n)?'ele':/lion/.test(n)?'lion':/etoile/.test(n)?'star':'';return k?`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${TKI[k]}</svg>`:''}
function drawTokens(){const st=BD.st,tok=(p,cls,i,grp)=>{const s=toScr(p),ic=tkIcon(p);if(ic)cls+=' ic';if(p.gk||p.lab=='G')cls+=' gk';return `<div class="tok ${cls}" role="button" tabindex="0" aria-label="${esc(p.full||'Pion')}" data-g="${grp}" data-i="${i}" style="left:${s.x*100}%;top:${s.y*100}%">${ic||esc(p.lab)}</div>`};
 $('#btok').innerHTML=st.us.map((p,i)=>tok(p,'us',i,'us')).join('')+(st.showThem?st.them.map((p,i)=>tok(p,'them',i,'them')).join(''):'')+
  (b=>`<div class="tok ball" role="button" tabindex="0" aria-label="Balle" data-g="ball" data-i="0" style="left:${b.x*100}%;top:${b.y*100}%"></div>`)(toScr(st.ball))}
function redrawStrokes(){const cv=$('#bcv');if(!cv)return;const c=cv.getContext('2d'),W_=cv.width,H_=cv.height;c.clearRect(0,0,W_,H_);
 c.lineCap='round';c.lineJoin='round';c.strokeStyle='#ffcf33';c.fillStyle='#ffcf33';c.lineWidth=Math.max(3,W_/110);
 for(const s0 of BD.st.strokes){if(s0.length<2)continue;const s=s0.map(toScr);c.beginPath();c.moveTo(s[0].x*W_,s[0].y*H_);for(const p of s)c.lineTo(p.x*W_,p.y*H_);c.stroke();
  const a=s[s.length-1];let b=s[Math.max(0,s.length-6)];const ang=Math.atan2((a.y-b.y)*H_,(a.x-b.x)*W_),L=c.lineWidth*4;
  if(Math.hypot((a.x-b.x)*W_,(a.y-b.y)*H_)>2){c.beginPath();c.moveTo(a.x*W_,a.y*H_);c.lineTo(a.x*W_-L*Math.cos(ang-.45),a.y*H_-L*Math.sin(ang-.45));c.lineTo(a.x*W_-L*Math.cos(ang+.45),a.y*H_-L*Math.sin(ang+.45));c.closePath();c.fill()}}}
const relPos=e=>{const r=$('#pitchb').getBoundingClientRect();return fromScr({x:Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),y:Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))})};
let DRAG=null;
$('#board').addEventListener('pointerdown',e=>{if(!BD)return;const t=e.target.closest('.tok');
 if(t&&BD.mode=='move'){e.preventDefault();DRAG={el:t,g:t.dataset.g,i:+t.dataset.i};t.setPointerCapture(e.pointerId);t.classList.add('drag');return}
 if(BD.mode=='draw'&&e.target.closest('#pitchb')){e.preventDefault();const s=[relPos(e)];BD.st.strokes.push(s);DRAG={draw:s};$('#pitchb').setPointerCapture(e.pointerId)}});
$('#board').addEventListener('pointermove',e=>{if(!BD||!DRAG)return;const p=relPos(e);
 if(DRAG.draw){DRAG.draw.push(p);redrawStrokes();return}
 const o=DRAG.g=='ball'?BD.st.ball:BD.st[DRAG.g][DRAG.i];o.x=p.x;o.y=p.y;const s=toScr(p);DRAG.el.style.left=s.x*100+'%';DRAG.el.style.top=s.y*100+'%'});
const endDrag=()=>{if(DRAG&&DRAG.el)DRAG.el.classList.remove('drag');DRAG=null};
$('#board').addEventListener('pointerup',endDrag);$('#board').addEventListener('pointercancel',endDrag);
$('#board').addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('.tok');if(e.key=='Escape'){closeBoard();return}if(!t||!BD)return;
 const d={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key];if(!d)return;e.preventDefault();
 const o=t.dataset.g=='ball'?BD.st.ball:BD.st[t.dataset.g][+t.dataset.i],s=toScr(o),n=fromScr({x:Math.min(1,Math.max(0,s.x+d[0])),y:Math.min(1,Math.max(0,s.y+d[1]))});o.x=n.x;o.y=n.y;t.style.left=(s.x+d[0])*100+'%';t.style.top=(s.y+d[1])*100+'%'});
$('#board').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!BD)return;
 if(b.dataset.bt){BD.mode=b.dataset.bt;for(const x of document.querySelectorAll('#board [data-bt]'))x.setAttribute('aria-pressed',String(x===b));$('#pitchb').classList.toggle('drawing',BD.mode=='draw')}
 else if(b.id=='bClr'){BD.st.strokes.length=0;redrawStrokes()}
 else if(b.id=='bThem'){BD.st.showThem=!BD.st.showThem;b.setAttribute('aria-pressed',String(BD.st.showThem));drawTokens()}
 else if(b.id=='bReset'){const keep=BD.st.strokes;BOARD[BD.k]=boardInit(BD.m);BD.st=BOARD[BD.k];BD.st.strokes=keep;$('#bThem').setAttribute('aria-pressed','true');drawTokens()}
 else if(b.id=='bClose')closeBoard()});
window.addEventListener('resize',()=>{if(BD)sizeBoard()});
document.addEventListener('fullscreenchange',()=>{if(BD)setTimeout(sizeBoard,50)});

/* ---------- page d'administration ---------- */
let ADM=null;
const fdt=ts=>{const n=Number(ts);if(!n)return '—';const d=new Date(n);return d.toLocaleDateString('fr-BE')+' '+d.toLocaleTimeString('fr-BE',{hour:'2-digit',minute:'2-digit'})};
async function loadAdmin(){const{F,db}=FB;ADM={loading:true};renderAdmin();
 try{const[us,pr,ms]=await Promise.all([F.getDocs(F.collection(db,'usage')),F.getDocs(F.collection(db,'users')),F.getDocs(F.collection(db,'messages'))]);
  const prof={};pr.docs.forEach(d=>prof[d.id]=cleanProfile(d.data())||{});
  const rows={},merged=new Set();
  us.docs.forEach(d=>{const x=d.data()||{};rows[d.id]=Object.assign({uid:d.id},x);arr(x.anonIds).forEach(a=>merged.add(String(a)))});
  for(const a of merged)if(rows[a]){const from=rows[a];for(const id in rows){const r=rows[id];if(arr(r.anonIds).includes(a)){for(const k of['opens','preps_indoor','preps_outdoor','matches_indoor','matches_outdoor'])r[k]=num(r[k])+num(from[k]);r.firstSeen=Math.min(num(r.firstSeen)||Infinity,num(from.firstSeen)||Infinity)}}delete rows[a]}
  for(const id in prof)if(!rows[id])rows[id]={uid:id,registered:true};
  ADM={users:Object.values(rows).map(r=>Object.assign(r,{p:prof[r.uid]||null})).sort((a,b)=>num(b.lastSeen)-num(a.lastSeen)),
   msgs:ms.docs.map(d=>Object.assign({id:d.id},d.data()||{})).sort((a,b)=>num(b.at)-num(a.at))}}
 catch(e){ADM={err:'Lecture impossible : vérifiez que les nouvelles règles sont publiées et que votre identifiant est dans config/admin.'}}
 renderAdmin()}
function adminCSV(){const h=['Nom','E-mail','Club','Statut','Première visite','Dernière visite','Ouvertures','Équipes','Équipes indoor','Équipes outdoor','Préparations indoor','Préparations outdoor','Matchs indoor','Matchs outdoor','Version','Appareil'];
 const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 return [h.map(q).join(';'),...ADM.users.map(u=>[u.p&&u.p.name,u.p&&u.p.email,u.p&&u.p.club,u.registered?'inscrit':'anonyme',fdt(u.firstSeen),fdt(u.lastSeen),num(u.opens),num(u.teams),num(u.teamsIndoor),num(u.teamsOutdoor),num(u.preps_indoor),num(u.preps_outdoor),num(u.matches_indoor),num(u.matches_outdoor),u.version,u.device].map(q).join(';'))].join('\n')}
function renderAdmin(){const box=$('#admin');if(!ADMIN){box.innerHTML='<div class="card empty"><h2>Accès réservé</h2><p>Cette page est réservée au gestionnaire de l’application.</p></div>';return}
 if(!ADM||ADM.loading){box.innerHTML='<div class="card"><p class="note">Chargement des données…</p></div>';return}
 if(ADM.err){box.innerHTML=`<div class="card"><p class="msg">${esc(ADM.err)}</p><p><button class="btn" id="admRe">Réessayer</button></p></div>`;return}
 const U=ADM.users,reg=U.filter(u=>u.registered),anon=U.filter(u=>!u.registered),S=k=>U.reduce((a,u)=>a+num(u[k]),0),newMsg=ADM.msgs.filter(m=>m.status!='done').length;
 const c=(v)=>`<td class="r">${num(v)}</td>`;
 box.innerHTML=`<div class="stats"><div class="stat"><div class="big">${reg.length}</div><div>comptes inscrits</div></div><div class="stat"><div class="big">${anon.length}</div><div>utilisateurs anonymes (avec accord)</div></div>
 <div class="stat"><div class="big">${S('preps_indoor')+S('preps_outdoor')}</div><div>préparations (${S('preps_indoor')} indoor, ${S('preps_outdoor')} outdoor)</div></div><div class="stat"><div class="big">${newMsg}</div><div>message${newMsg>1?'s':''} à traiter</div></div></div>
 <p class="row"><button class="btn" id="admRe">Actualiser</button><button class="btn" id="admCsv">Copier les utilisateurs (CSV pour Excel)</button><span class="note" id="admMsg"></span></p>
 <div class="card adm"><h3>Utilisateurs</h3><div class="scroll"><table><thead><tr><th>Nom</th><th>E-mail</th><th>Club</th><th>Statut</th><th>Dernière visite</th><th>Première visite</th><th class="r">Ouvertures</th><th class="r">Équipes (I/O)</th><th class="r">Prépa. indoor</th><th class="r">Prépa. outdoor</th><th class="r">Matchs indoor</th><th class="r">Matchs outdoor</th><th>Version</th><th>Appareil</th></tr></thead><tbody>
 ${U.map(u=>`<tr><td>${esc(u.p&&u.p.name||'—')}</td><td>${esc(u.p&&u.p.email||'—')}</td><td>${esc(u.p&&u.p.club||'—')}</td><td>${u.registered?'inscrit':'anonyme'}</td><td>${fdt(u.lastSeen)}</td><td>${fdt(u.firstSeen)}</td>${c(u.opens)}<td class="r">${num(u.teams)} (${num(u.teamsIndoor)}/${num(u.teamsOutdoor)})</td>${c(u.preps_indoor)}${c(u.preps_outdoor)}${c(u.matches_indoor)}${c(u.matches_outdoor)}<td>${esc(cstr(u.version,30))}</td><td>${esc(cstr(u.device,20))}</td></tr>`).join('')||'<tr><td colspan="14">Aucun utilisateur.</td></tr>'}
 </tbody></table></div><p class="note">Les identifiants anonymes convertis lors d’une inscription sont regroupés avec le compte. « Équipes (I/O) » : équipes réglées en indoor / outdoor.</p></div>
 <div class="card adm"><h3>Messages</h3>${ADM.msgs.length?`<div class="scroll"><table><thead><tr><th>Date</th><th>De</th><th>Sujet</th><th>Message</th><th>Version</th><th>Statut</th><th></th></tr></thead><tbody>
 ${ADM.msgs.map(m=>`<tr><td>${fdt(m.at)}</td><td>${esc(cstr(m.name,60)||'—')}<br><span class="note">${esc(cstr(m.email,120)||'pas d’e-mail')}${m.club?' · '+esc(cstr(m.club,60)):''}</span></td><td>${({bug:'Bug',upgrade:'Amélioration'})[m.type]||'Autre'}</td><td class="msgt">${esc(cstr(m.text,4000))}</td><td>${esc(cstr(m.version,30))}<br><span class="note">${esc(cstr(m.device,20))}</span></td><td>${m.status=='done'?'traité':'nouveau'}</td>
  <td>${m.status=='done'?'':`<button class="btn sm" data-mdone="${esc(m.id)}">Traité</button>`} <button class="btn sm" data-mrm="${esc(m.id)}">Supprimer</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="note">Aucun message.</p>'}</div>`}
$('#admin').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!FB||!ADMIN)return;const{F,db}=FB;
 if(b.id=='admRe'){loadAdmin();return}
 if(b.id=='admCsv'){try{await navigator.clipboard.writeText(adminCSV());$('#admMsg').textContent='Copié : collez dans Excel.'}catch(err){$('#admMsg').textContent='Copie refusée par le navigateur.'}return}
 if(b.dataset.mdone){try{await F.updateDoc(F.doc(db,'messages',b.dataset.mdone),{status:'done'});const m=ADM.msgs.find(x=>x.id==b.dataset.mdone);if(m)m.status='done';renderAdmin()}catch(err){}return}
 if(b.dataset.mrm){if(!b.dataset.armed){b.dataset.armed=1;b.textContent='Confirmer';return}try{await F.deleteDoc(F.doc(db,'messages',b.dataset.mrm));ADM.msgs=ADM.msgs.filter(x=>x.id!=b.dataset.mrm);renderAdmin()}catch(err){}}});

/* ---------- fenêtre « But » ---------- */
let GPICK=null;
function goalDialog(){const P=PLAN,w=W(),m=Math.max(0,curMin()-1),on=new Set();for(const i of P.ids)if(P.grid[i][m]>=0)on.add(i);
 const field=P.ids.filter(i=>on.has(i)),bench=P.ids.filter(i=>!on.has(i)&&(P.out[i]==null||m<P.out[i]));
 GPICK=null;const btn=i=>`<button class="pick" data-pick="${esc(i)}" aria-pressed="false">${esc(pName(i))}</button>`;
 openModal('goal',`But de ${esc(ourName())} · ${curMin()}′`,`<p>Qui a marqué ?</p>
 <h4>Sur le terrain</h4><div class="picks">${field.map(btn).join('')}${P.gk?btn(P.gk):''}</div>
 ${bench.length?`<h4>Sur le banc</h4><div class="picks">${bench.map(btn).join('')}</div>`:''}
 <div class="picks"><button class="pick" data-pick="" aria-pressed="false">${w.un}</button></div>
 <p class="note" id="gSel">Choisissez ${T().g=='m'?'le buteur':'la buteuse'}, puis le type de but.</p>
 <div class="gok"><button class="btn pri" data-gtype="pc" disabled>But sur PC</button><button class="btn pri" data-gtype="jeu" disabled>But en jeu</button></div>`)}
$('#modal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||MODAL!='goal')return;
 if(b.dataset.pick!=null){GPICK=b.dataset.pick;for(const x of document.querySelectorAll('#modal .pick'))x.setAttribute('aria-pressed',String(x===b));
  for(const x of document.querySelectorAll('#modal [data-gtype]'))x.disabled=false;$('#gSel').textContent=pName(GPICK)+' : but sur PC ou en jeu ?';return}
 if(b.dataset.gtype&&GPICK!=null){const s=sheet();s.goals.push({pid:GPICK,type:b.dataset.gtype,tm:curMin()});s.goals.sort((x,y)=>x.tm-y.tm);LIVE.lastScorer=GPICK;save();closeModal();$('#lscore').innerHTML=scoreHTML()}
});

/* ---------- bulles d'information ---------- */
const info=k=>`<button class="ib" data-info="${k}" aria-label="Information">i</button>`;
function infoText(k){const w=W(),j=w.js,gk=w.gkm;return({
 players:['Les '+j,`La liste fixe de l’équipe. Le niveau (1 = débute, 4 = très à l’aise) sert à équilibrer le terrain : le programme évite d’aligner en même temps tous les plus forts ou tous les débutants. Les 3 postes préférés, réglés séparément pour l’indoor et l’outdoor, servent à placer chacun au mieux.`],
 briefEdit:['Briefing',`Les consignes à donner avant le match, une par ligne. Écrivez un briefing pour l’indoor et un pour l’outdoor : celui qui correspond au type de match s’affiche dans l’onglet Plan.`],
 settings:['Réglages de l’équipe',`Le nom de l’équipe, filles ou garçons (pour les textes), avec ou sans ${gk} en indoor et en outdoor, et les postes sur le terrain. Le nombre de ${j} sur le terrain se calcule à partir des postes. Le propriétaire peut créer un code d’invitation, à révoquer dès que l’autre coach a rejoint l’équipe.`],
 match:['Le match',`Les réglages de ce match : type, durée, nombre de périodes et ${gk}. Le programme répartit le temps de jeu à égalité entre les ${j} de champ, sans changement dans les premières et dernières minutes de chaque période, avec un écart minimum entre deux changements. Le rythme règle le nombre de passages sur le banc.`],
 presence:[`${w.pr}s`,`Cochez les ${j} ${w.prs} à ce match. Seul${w.e}s les ${j} coché${w.e}s reçoivent du temps de jeu. Le nom, le niveau et les postes se modifient dans « Mes équipes ».`],
 brief:['Briefing',`Les consignes de l’équipe pour ce type de match, écrites dans « Mes équipes ». À lire aux ${j} avant le match.`],
 pitch:['Sur le terrain',`Qui joue à quel poste à une minute donnée. Déplacez le curseur pour voir l’évolution du match. Le banc indique les minutes déjà jouées par chacun.`],
 changes:['Les changements',`Tous les changements, dans l’ordre, avec la minute dans la période. Pendant le jeu, il y a un seul changement à la fois : ${w.le} ${w.j} qui entre prend le poste de ${w.cel} qui sort. Aux pauses, plusieurs changements sont possibles et les postes sont redistribués.`],
 grid:['Temps de jeu minute par minute',`Une ligne par ${w.j}, une case par minute. La couleur indique la ligne (défense, milieu, attaque) ; une case vide signifie le banc. Les zones grises en haut sont les minutes sans changement possible. Le total à droite montre l’égalité du temps de jeu.`],
 sheet:['Feuille du match en cours',`Le score, les PC, les buts et vos commentaires pour le match en cours. « Enregistrer » garde la feuille ouverte ; « Clôturer le match » la range dans l’historique, où elle reste modifiable.`],
 file:['Sauvegarde dans un fichier',`Exporte l’équipe (${j}, postes, briefing) et tous ses matchs dans un fichier, par exemple pour OneDrive. Importer recharge ce fichier, ou ajoute une équipe reçue d’un autre coach.`],
 season:['La saison',`Le bilan des matchs enregistrés : victoires, nuls, défaites, buts et penalty-corners (PC). Le pourcentage indique la part des PC obtenus transformés en but. Le filtre limite les chiffres à l’indoor ou à l’outdoor.`],
 scorers:[w.bu,`Le nombre de buts de chaque ${w.j} sur la saison, avec le détail : buts sur penalty-corner (PC) et buts en jeu. « Buts / match » divise les buts par le nombre de matchs joués sur le terrain : les matchs où ${w.le} ${w.j} était ${gk} ne comptent pas.`],
 minutes:['Temps de jeu cumulé',`Temps de jeu des ${j} de champ (hors ${gk}), additionné sur tous les matchs. Est indiqué ensuite le nombre de matchs joués et le nombre de fois où ${w.le} ${w.j} a été ${gk}.`],
 opp:['Par adversaire',`Les résultats contre chaque équipe : J = matchs joués, V = victoires, N = nuls, D = défaites, puis buts marqués et encaissés.`],
 resources:['Ressources',`Des outils et des liens utiles, séparés pour l’indoor et l’outdoor. Le tableau noir s’ouvre en plein écran : maintenez le doigt (ou le clic) sur un pion pour le déplacer ; « Dessiner » permet de tracer des flèches.`],
 matches:['Les matchs',`Tous les matchs clôturés ou enregistrés, du plus récent au plus ancien. « Ouvrir » permet de relire et de modifier la feuille de match, ou de la supprimer.`]
 })[k]||['Information','']}
document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b)return;e.preventDefault();const[t,x]=infoText(b.dataset.info);openModal('info',esc(t),`<p class="itext">${esc(x)}</p><p><button class="btn pri" data-close>Compris</button></p>`)});

/* ---------- historique : rouvrir et modifier un match ---------- */
let EDIT=null;
const canDel=()=>{const t=T();return !(t.cloud&&SYNC.user&&t.owner&&t.owner!=SYNC.user.uid)};
function editMatch(id){const m=T().matches.find(x=>x.id==id);if(!m)return;EDIT=JSON.parse(JSON.stringify(m));EDIT.goals=arr(EDIT.goals);renderEdit()}
function renderEdit(){const m=EDIT,w=W(),pl=arr(m.players),nmP=p=>byId(p.pid)?.name||p.name||'?',o=(v,c,t)=>`<option value="${esc(v)}"${String(v)==String(c)?' selected':''}>${esc(t)}</option>`;
 const inProg=m.id==LIVE.savedId&&!LIVE.closed;
 openModal('edit',`Match du ${fmtD(m.date)}`,`
 <div class="form">
  <label class="f">Date<input type="date" data-e="date" value="${esc(m.date)}"></label>
  <label class="f">Adversaire<input type="text" data-e="opp" value="${esc(m.opp)}"></label>
  <label class="f">Type<select data-e="mode">${o('indoor',m.mode,'Indoor')}${o('outdoor',m.mode,'Outdoor')}</select></label>
  <label class="f">Buts ${esc(ourName())}<input type="number" value="${m.goals.length}" disabled title="Calculé à partir de la liste des buts"></label>
  <label class="f">Buts adverses<input type="number" min="0" data-e="them" value="${num(m.them)}"></label>
  <label class="f">PC ${esc(ourName())}<input type="number" min="0" data-e="pcFor" value="${num(m.pcFor)}"></label>
  <label class="f">PC adverses<input type="number" min="0" data-e="pcAg" value="${num(m.pcAg)}"></label>
 </div>
 <h4>Buts de ${esc(ourName())}</h4>
 ${m.goals.length?`<table class="stack"><thead><tr><th>Minute</th><th>Qui</th><th>Type</th><th></th></tr></thead><tbody>${m.goals.map((g,j)=>`<tr data-eg="${j}"><td><input type="number" min="1" data-g="tm" value="${num(g.tm)}" aria-label="Minute"></td><td><select data-g="pid" aria-label="Qui a marqué">${pl.map(p=>o(p.pid,g.pid,nmP(p))).join('')}${o('',g.pid,w.un)}</select></td><td><select data-g="type" aria-label="Type">${o('jeu',g.type,'En jeu')}${o('pc',g.type,'Sur PC')}</select></td><td><button class="btn sm" data-egdel="${j}">Retirer</button></td></tr>`).join('')}</tbody></table>`:'<p class="note">Aucun but.</p>'}
 <p><button class="btn sm" id="eAdd">Ajouter un but</button></p>
 <label class="f">Commentaires sur le match<textarea data-e="comment" rows="4">${esc(m.comment||'')}</textarea></label>
 <p class="note">Temps de jeu : ${pl.map(p=>`${esc(nmP(p))} ${p.gk?w.gkm:num(p.min)+'′'}`).join(', ')}</p>
 ${inProg?'<p class="note">Ce match est aussi la feuille en cours : vos modifications y seront reportées.</p>':''}
 <div class="gok"><button class="btn pri" id="eSave">Enregistrer les modifications</button>${canDel()?'<button class="btn" id="eDel">Supprimer ce match</button>':'<span class="note">Seul le propriétaire de l’équipe peut supprimer un match.</span>'}</div>
 <p class="msg" id="eMsg" role="status"></p>`)}
$('#modal').addEventListener('change',e=>{if(MODAL!='edit'||!EDIT)return;const t=e.target;
 if(t.dataset.e){const k=t.dataset.e;EDIT[k]=['them','pcFor','pcAg'].includes(k)?Math.max(0,num(t.value)):t.value}
 else if(t.dataset.g){const g=EDIT.goals[+t.closest('tr').dataset.eg];if(g){const k=t.dataset.g;g[k]=k=='tm'?Math.max(1,num(t.value)):t.value;if(k=='pid'){const p=arr(EDIT.players).find(x=>x.pid==t.value);g.name=p?p.name:''}}}});
$('#modal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||MODAL!='edit'||!EDIT)return;const team=T();
 if(b.id=='eAdd'){const p=arr(EDIT.players).find(x=>!x.gk)||arr(EDIT.players)[0]||{pid:'',name:''};EDIT.goals.push({pid:p.pid,name:p.name,type:'jeu',tm:1});renderEdit();return}
 if(b.dataset.egdel!=null){EDIT.goals.splice(+b.dataset.egdel,1);renderEdit();return}
 if(b.id=='eSave'){const m=EDIT;m.goals.sort((x,y)=>num(x.tm)-num(y.tm));m.us=m.goals.length;m.savedAt=new Date().toISOString();
  team.matches=team.matches.filter(x=>x.id!=m.id).concat([m]);
  if(m.id==LIVE.savedId&&!LIVE.closed&&PLAN){LIVE.sheet={goals:m.goals.map(g=>({pid:g.pid,type:g.type,tm:g.tm})),them:m.them,pcFor:m.pcFor,pcAg:m.pcAg,comment:m.comment||''};PLAN.date=m.date;PLAN.opp=m.opp}
  save();cloudSaveMatch(team,m);EDIT=null;closeModal();renderSeason();return}
 if(b.id=='eDel'){if(!b.dataset.armed){b.dataset.armed=1;b.textContent='Confirmer la suppression';$('#eMsg').textContent='Le match sera retiré de l’historique et des statistiques.';return}
  const id=EDIT.id;team.matches=team.matches.filter(m=>m.id!=id);team.del.push(id);if(LIVE.savedId==id)LIVE.savedId=null;save();cloudDelMatch(team,id);EDIT=null;closeModal();renderSeason()}});

/* ---------- saison ---------- */
const fmtD=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d||''));return m?`${m[3]}/${m[2]}/${m[1]}`:'—'};
function sheetBody(){const P=PLAN,s=sheet();
 return{date:P.date||today(),opp:(P.opp||'').trim(),mode:P.mode,D:P.D,periods:P.per.length,us:s.goals.length,them:num(s.them),pcFor:num(s.pcFor),pcAg:num(s.pcAg),
  comment:String(s.comment||''),goals:s.goals.map(g=>({pid:g.pid||'',name:pName(g.pid),type:g.type=='pc'?'pc':'jeu',tm:num(g.tm)})),
  players:[...(P.gk?[{pid:P.gk,name:pName(P.gk),min:P.D,gk:true}]:[]),...P.ids.map(i=>({pid:i,name:pName(i),min:played(i),gk:false}))],savedAt:new Date().toISOString()}}
function sheetHTML(){const w=W();
 if(!PLAN||LIVE.closed)return `<div class="card"><h3>Feuille du match en cours${info('sheet')}</h3><p class="note">${PLAN?'Le dernier match est clôturé. ':''}Aucun match en cours : calculez un plan dans « Préparer » pour ouvrir une nouvelle feuille de match. Les matchs clôturés se rouvrent depuis la liste « Les matchs » ci-dessous.</p></div>`;
 const P=PLAN,s=sheet(),pl=[...P.ids,P.gk].filter(Boolean),o=(v,c,t)=>`<option value="${esc(v)}"${v==c?' selected':''}>${esc(t)}</option>`;
 return `<div class="card"><h3>Feuille du match en cours${info('sheet')}</h3>
 <div class="form">
  <label class="f">Date<input type="date" id="sDate" value="${esc(P.date||today())}"></label>
  <label class="f">Adversaire<input type="text" id="sOpp" value="${esc(P.opp||'')}" placeholder="Nom de l’équipe"></label>
  <label class="f">Buts ${esc(ourName())}<input type="number" value="${s.goals.length}" disabled title="Calculé à partir de la liste des buts"></label>
  <label class="f">Buts adverses<input type="number" id="sThem" min="0" value="${num(s.them)}"></label>
  <label class="f">PC ${esc(ourName())}<input type="number" id="sPcF" min="0" value="${num(s.pcFor)}"></label>
  <label class="f">PC adverses<input type="number" id="sPcA" min="0" value="${num(s.pcAg)}"></label>
 </div>
 <h4>Buts de ${esc(ourName())}</h4>
 ${s.goals.length?`<table class="stack"><thead><tr><th>Minute</th><th>Qui</th><th>Type</th><th></th></tr></thead><tbody>${s.goals.map((g,j)=>`<tr data-g="${j}"><td><input type="number" data-gf="tm" min="1" max="${P.D}" value="${num(g.tm)}" aria-label="Minute"></td><td><select data-gf="pid" aria-label="Qui a marqué">${pl.map(i=>o(i,g.pid,pName(i))).join('')}${o('',g.pid,w.un)}</select></td><td><select data-gf="type" aria-label="Type">${o('jeu',g.type,'En jeu')}${o('pc',g.type,'Sur PC')}</select></td><td><button class="btn sm" data-sdel="${j}">Retirer</button></td></tr>`).join('')}</tbody></table>`:'<p class="note">Aucun but noté.</p>'}
 <p class="row"><button class="btn" id="sAdd">Ajouter un but</button></p>
 <label class="f">Commentaires sur le match<textarea id="sCom" rows="4" placeholder="Points forts, points à travailler, faits marquants…">${esc(s.comment||'')}</textarea></label>
 <p class="row"><button class="btn" id="sSave">${LIVE.savedId?'Mettre à jour':'Enregistrer'}</button><button class="btn pri" id="sClose">Clôturer le match</button></p>
 <p class="note" id="sMsg">${LIVE.savedId?'Déjà enregistrée. « Clôturer » enregistre la feuille, la range dans l’historique et libère la place pour le prochain match.':'« Enregistrer » garde la feuille en cours. « Clôturer » l’enregistre et la range dans l’historique.'}</p>
 </div>`}
function stats(ms){
 const b={n:0,v:0,nul:0,d:0,bp:0,bc:0,pcf:0,pca:0,pcg:0},sc={},tp={},op={},w=W();
 const nameOf=(pid,fb)=>byId(pid)?.name||fb||'?';
 for(const m of ms){const us=num(m.us),th=num(m.them),r=us>th?'v':us==th?'nul':'d';
  b.n++;b[r]++;b.bp+=us;b.bc+=th;b.pcf+=num(m.pcFor);b.pca+=num(m.pcAg);
  const gkIn=new Set(arr(m.players).filter(p=>p.gk).map(p=>String(p.pid)));
  for(const g of arr(m.goals)){const pc=g.type=='pc';if(pc)b.pcg++;const k=g.pid?String(g.pid):'?';
   const x=sc[k]||(sc[k]={name:k=='?'?w.un:nameOf(k,g.name),n:0,pc:0,jeu:0,fg:0});x.n++;pc?x.pc++:x.jeu++;if(!gkIn.has(k))x.fg++}
  for(const p of arr(m.players)){const k=String(p.pid),x=tp[k]||(tp[k]={name:nameOf(k,p.name),m:0,min:0,gk:0});x.m++;if(p.gk)x.gk++;else x.min+=num(p.min)}
  const on=String(m.opp||'').trim()||'Sans nom',ok=on.toLowerCase(),x=op[ok]||(op[ok]={name:on,n:0,v:0,nul:0,d:0,bp:0,bc:0});x.n++;x[r]++;x.bp+=us;x.bc+=th}
 for(const k in sc){const x=tp[k];sc[k].fm=x?x.m-x.gk:0;sc[k].rate=sc[k].fm?sc[k].fg/sc[k].fm:null}
 return{b,sc:Object.values(sc).sort((a,c)=>c.n-a.n||a.name.localeCompare(c.name)),tp:Object.values(tp).sort((a,c)=>c.min-a.min||a.name.localeCompare(c.name)),op:Object.values(op).sort((a,c)=>c.n-a.n||a.name.localeCompare(c.name))};
}
function renderSeason(){
 const t=T(),w=W(),box=$('#season'),all=t.matches.slice().sort((x,y)=>String(y.date).localeCompare(String(x.date))),ms=all.filter(m=>FILTER=='all'||m.mode==FILTER);
 const st=stats(ms),b=st.b,conv=Math.max(b.pcf,b.pcg)?Math.round(100*b.pcg/Math.max(b.pcf,b.pcg)):0,maxMin=Math.max(1,...st.tp.map(x=>x.min));
 const res=m=>{const u=num(m.us),x=num(m.them);return u>x?'<span class="res v">V</span>':u==x?'<span class="res n">N</span>':'<span class="res d">D</span>'};
 box.innerHTML=`${sheetHTML()}
 <div class="card" id="filecard">${fileCardHTML()}</div>
 <div class="card"><div class="row between"><h2>La saison · ${esc(t.name)}${info('season')}</h2><div class="seg sm" role="group" aria-label="Filtre">${[['all','Tout'],['indoor','Indoor'],['outdoor','Outdoor']].map(([v,x])=>`<button data-f="${v}" aria-pressed="${FILTER==v}">${x}</button>`).join('')}</div></div>
 ${ms.length?`<div class="stats">
  <div class="stat"><div class="big">${b.v}-${b.nul}-${b.d}</div><div>victoires, nuls, défaites sur ${b.n} match${b.n>1?'s':''}</div></div>
  <div class="stat"><div class="big">${b.bp}–${b.bc}</div><div>buts marqués et encaissés (${b.bp-b.bc>=0?'+':''}${b.bp-b.bc})</div></div>
  <div class="stat"><div class="big">${b.pcf} PC</div><div>obtenus, ${b.pcg} transformés (${conv} %) · ${b.pca} PC concédés</div></div>
 </div>`:'<p class="note">Aucun match enregistré pour l’instant. Les matchs apparaissent ici après « Enregistrer la feuille de match ».</p>'}
 </div>
 ${ms.length?`<div class="grid2">
  <div class="card"><h3>${w.bu}${info('scorers')}</h3>${st.sc.length?`<div class="scroll"><table><thead><tr><th>Nom</th><th class="r">Buts</th><th class="r">Sur PC</th><th class="r">En jeu</th><th class="r">Matchs joués</th><th class="r">Buts / match</th></tr></thead><tbody>${st.sc.map(x=>`<tr><td>${esc(x.name)}</td><td class="r"><b>${x.n}</b></td><td class="r">${x.pc}</td><td class="r">${x.jeu}</td><td class="r">${x.rate==null?'—':x.fm}</td><td class="r">${x.rate==null?'—':x.rate.toFixed(2).replace('.',',')}</td></tr>`).join('')}</tbody></table></div><p class="note">Buts / match : buts marqués divisés par les matchs joués sur le terrain. Les matchs où ${w.le} ${w.j} était ${w.gkm} ne comptent pas.</p>`:'<p class="note">Pas encore de but.</p>'}</div>
  <div class="card"><h3>Temps de jeu cumulé${info('minutes')}</h3><div class="bars">${st.tp.map(x=>`<div class="bar"><span class="bn">${esc(x.name)}</span><span class="bt"><i style="width:${(100*x.min/maxMin).toFixed(1)}%"></i></span><span class="bv">${x.min}′ · ${x.m} m.${x.gk?` · ${x.gk}× ${w.gkm}`:''}</span></div>`).join('')}</div></div>
 </div>
 <div class="card"><h3>Par adversaire${info('opp')}</h3><div class="scroll"><table><thead><tr><th>Équipe</th><th class="r">J</th><th class="r">V</th><th class="r">N</th><th class="r">D</th><th class="r">Buts</th></tr></thead><tbody>${st.op.map(x=>`<tr><td>${esc(x.name)}</td><td class="r">${x.n}</td><td class="r">${x.v}</td><td class="r">${x.nul}</td><td class="r">${x.d}</td><td class="r nw">${x.bp}–${x.bc}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="card"><h3>Les matchs <span class="note">· ${ms.length}</span>${info('matches')}</h3><ol class="mlist">${ms.map(m=>`<li><span class="nw">${fmtD(m.date)}</span><span class="mo">${esc(m.opp||'Sans nom')}${m.id==LIVE.savedId&&!LIVE.closed?' <span class="note">· en cours</span>':''}</span><span class="nw"><b>${num(m.us)}–${num(m.them)}</b> ${res(m)}</span><span class="note mm">${m.mode=='outdoor'?'Outdoor':'Indoor'}</span><button class="btn sm" data-mopen="${esc(m.id)}">Ouvrir</button></li>`).join('')}</ol></div></div>`:''}`;
}
$('#season').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const team=T();
 if(t.dataset.f){FILTER=t.dataset.f;renderSeason();return}
 if(t.id=='sAdd'){sheet().goals.push({pid:PLAN.ids[0],type:'jeu',tm:1});save();renderSeason();return}
 if(t.dataset.sdel!=null){sheet().goals.splice(+t.dataset.sdel,1);save();renderSeason();return}
 if(t.id=='sSave'){if(!LIVE.savedId)usage({['matches_'+PLAN.mode]:1});const id=LIVE.savedId||('m'+Date.now().toString(36));const body=Object.assign({id},sheetBody());
  team.matches=team.matches.filter(m=>m.id!=id).concat([body]);LIVE.savedId=id;save();cloudSaveMatch(team,body);renderSeason();
  $('#sMsg').textContent=team.cloud&&SYNC.user?'Feuille de match enregistrée et synchronisée.':'Feuille de match enregistrée sur cet appareil.';return}
 if(t.id=='sClose'){if(!LIVE.savedId)usage({['matches_'+PLAN.mode]:1});const id=LIVE.savedId||('m'+Date.now().toString(36));const body=Object.assign({id},sheetBody());
  team.matches=team.matches.filter(m=>m.id!=id).concat([body]);LIVE.savedId=id;LIVE.closed=true;LIVE.run=false;save();cloudSaveMatch(team,body);renderSeason();return}
 if(t.dataset.mopen){editMatch(t.dataset.mopen);return}
});
$('#season').addEventListener('change',e=>{const t=e.target;if(!PLAN||t.id=='fImp')return;const s=sheet();
 if(t.id=='sDate')PLAN.date=t.value;else if(t.id=='sOpp')PLAN.opp=t.value;else if(t.id=='sThem')s.them=Math.max(0,num(t.value));else if(t.id=='sPcF')s.pcFor=Math.max(0,num(t.value));else if(t.id=='sPcA')s.pcAg=Math.max(0,num(t.value));
 else if(t.id=='sCom')s.comment=t.value;
 else if(t.dataset.gf){const g=s.goals[+t.closest('tr').dataset.g];if(g){if(t.dataset.gf=='tm')g.tm=Math.max(1,num(t.value));else g[t.dataset.gf]=t.value}}
 save();});

document.addEventListener('submit',e=>e.preventDefault());
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;const tb=c.closest('table');c.dataset.l=(tb&&tb.rows[0].cells[i]&&tb.rows[0].cells[i].textContent)||''}}).observe(document.body,{childList:true,subtree:true});
/* ---------- onglets ---------- */
function setTab(t){TAB=t;save();for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-selected',b.dataset.tab==t);
 for(const s of ['teams','prep','plan','live','season','resources','admin'])$('#'+s).hidden=s!=t;
 if(t=='teams')renderTeams();if(t=='prep')renderPrep();if(t=='plan')renderPlan();if(t=='live')renderLive();if(t=='season')renderSeason();if(t=='resources')renderResources();if(t=='admin'){renderAdmin();if(ADMIN&&FB)loadAdmin()}}
document.querySelector('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTab(b.dataset.tab)});
setInterval(tick,250);
if(TAB=='admin')TAB='teams';applyTheme();renderTeamBar();setTab(TAB);welcome();initSync();
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 let had=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)$('#upd').hidden=false;had=true});
 navigator.serviceWorker.register('./sw.js').then(reg=>{const chk=()=>reg.update().catch(()=>{});setInterval(chk,30*60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()})}).catch(()=>{});
}
$('#updGo').addEventListener('click',()=>{save();location.reload()});
$('#ver').textContent='v'+APP_VERSION+(APP_ENV=='prod'?'':' · '+APP_ENV);
if(APP_ENV!='prod'){$('#envb').hidden=false;$('#envb').textContent=(APP_ENV=='dev'?'Environnement de test':'Version locale')+' · v'+APP_VERSION+' · données séparées de la production'}
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('#inst').hidden=false});
$('#inst').addEventListener('click',async()=>{if(!instEv)return;instEv.prompt();try{await instEv.userChoice}catch(e){}instEv=null;$('#inst').hidden=true});

}
