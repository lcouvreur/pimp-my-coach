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

/* ---------- langues (fr, en, nl) : table générée au build ---------- */
const I18N={"1516310":["Une consigne par ligne","One instruction per line","Eén instructie per regel"],"2038432":["Ce fichier n’est pas un fichier Pimp-my-coach.","This file is not a Pimp-my-coach file.","Dit bestand is geen Pimp-my-coach-bestand."],"2894212":["Mon équipe","My team","Mijn team"],"3083279":["Les couleurs suivent votre club. Couleur et cri de club se changent ensuite dans « Mon profil » (ou « Confidentialité », en bas de page).","The colours follow your club. You can change the colour and club chant later in “My profile” (or “Privacy”, at the bottom of the page).","De kleuren volgen je club. Kleur en clubkreet kun je later wijzigen in ‘Mijn profiel’ (of ‘Privacy’, onderaan de pagina)."],"3414873":["Message envoyé","Message sent","Bericht verzonden"],"4014019":["Club","Club","Club"],"4424551":["Ce mode de connexion n’est pas activé dans Firebase.","This sign-in method is not enabled in Firebase.","Deze aanmeldmethode is niet geactiveerd in Firebase."],"4434446":["Couleur dominante","Main colour","Hoofdkleur"],"5194557":["· {0} sur","· {0} of","· {0} van"],"5730063":["Postes préférés pour","Preferred positions for","Voorkeursposities voor"],"6289715":["Refuser","Decline","Weigeren"],"8111803":["Des outils et des liens utiles, séparés pour l’indoor et l’outdoor. Le tableau noir s’ouvre en plein écran : maintenez le doigt (ou le clic) sur un pion pour le déplacer ; « Dessiner » permet de tracer des flèches.","Useful tools and links, separate for indoor and outdoor. The tactics board opens full screen: hold your finger (or the mouse button) on a token to move it; “Draw” lets you draw arrows.","Handige hulpmiddelen en links, apart voor indoor en outdoor. Het tactiekbord opent op volledig scherm: houd je vinger (of de muisknop) op een pion om hem te verplaatsen; met ‘Tekenen’ trek je pijlen."],"8761213":["Plan recalculé après une sortie.","Plan recalculated after a player left.","Plan herberekend na een vertrek."],"8881347":["Aucun changement prévu pendant cette période.","No substitution planned in this period.","Geen wissel gepland in deze periode."],"8931467":["Confidentialité","Privacy","Privacy"],"9495864":["Faites-le hors match : vos données sont conservées.","Do it outside a match: your data is kept.","Doe het buiten een wedstrijd: je gegevens blijven bewaard."],"48f9932":["Défense","Defence","Verdediging"],"1f9a47c":["Milieu","Midfield","Middenveld"],"ea143ec":["Attaque","Attack","Aanval"],"86abf0c":["Poste","Position","Positie"],"1a7daff":["Équipe","Team","Team"],"b8bcc51":["Quart-temps","Quarter","Kwart"],"4903d25":["Mi-temps","Half","Helft"],"de2110b":["Période","Period","Periode"],"f785cf9":["Cette équipe a été enregistrée par une version plus récente de l’application. Elle est en lecture seule ici : rechargez l’application pour la mettre à jour.","This team was saved by a newer version of the app. It is read-only here: reload the app to update it.","Dit team werd opgeslagen door een nieuwere versie van de app. Het is hier alleen-lezen: herlaad de app om ze bij te werken."],"645da93":["Sans nom","No name","Zonder naam"],"a6fbe8f":["Nouvelle équipe","New team","Nieuw team"],"e07a06a":["La durée est trop courte pour ce nombre de périodes.","The duration is too short for this number of periods.","De duur is te kort voor dit aantal periodes."],"cfad560":["Choisissez un{0} {1} parmi les {2} {3}.","Choose a {1} among the players present.","Kies een {1} uit de aanwezige {2}."],"d65e01e":["Il faut au moins {0} {1} de champ en plus du {2} ({3} : {4}).","You need at least {0} field {1} as well as the {2} (present: {4}).","Je hebt minstens {0} veld{1} nodig naast de {2} (aanwezig: {4})."],"1a5fecd":["Il faut au moins {0} {1} ({2} : {3}).","You need at least {0} {1} (present: {3}).","Je hebt minstens {0} {1} nodig (aanwezig: {3})."],"0721ac0":["Calcul en cours…","Calculating…","Bezig met berekenen…"],"54ec24a":["Retirer","Remove","Verwijderen"],"02b0b86":["Nom du poste","Position name","Naam van de positie"],"5f02383":["Ligne","Line","Linie"],"e68491e":["Nombre","Number","Aantal"],"f934afa":["· {0} sur le terrain","· {0} on the field","· {0} op het veld"],"444a468":["Avec {0} ({1} {2} reste sur le terrain tout le match, hors calcul du temps de jeu)","With {0} (the {2} stays on the field the whole match and is left out of the playing-time calculation)","Met {0} (de {2} blijft de hele wedstrijd op het veld en telt niet mee voor de speeltijd)"],"1eaa5ff":["Ajouter un poste","Add a position","Positie toevoegen"],"d5f10c9":["ou","or","of"],"bfab14f":["Nombre de mi-temps","Number of halves","Aantal helften"],"4ba6789":["Quarts-temps / périodes","Quarters / periods","Kwarten / periodes"],"718f6d2":["— choisir —","— choose —","— kies —"],"4cca3f0":["Peu de changements","Few substitutions","Weinig wissels"],"45e118d":["Normal","Normal","Normaal"],"aed4fb1":["Rotations courtes","Short rotations","Korte rotaties"],"168133d":["{0} de champ + 1 {1}.","field {0} + 1 {1}.","veld{0} + 1 {1}."],"da5c18d":["{0}, sans {1}.","{0}, without a {1}.","{0}, zonder {1}."],"c527f42":["{0} de champ {1} : environ","field {0} {1}: about","aanwezige veld{0}: ongeveer"],"b6c935d":["min","min","min"],"26e027a":["chacun{0}.","each.","elk."],"9e41102":["Aucun remplaçant : tout le monde joue tout le match.","No substitutes: everyone plays the whole match.","Geen wissels: iedereen speelt de hele wedstrijd."],"ea261e7":["niv.","lvl","niv."],"bf19374":["Aucun {0} dans l’équipe. Ajoutez-les dans l’onglet « Mes équipes ».","No {0} in the team. Add them in the “My teams” tab.","Geen {0} in het team. Voeg ze toe in het tabblad ‘Mijn teams’."],"acfe295":["Le match","The match","De wedstrijd"],"61c12f4":["Type de match","Match type","Soort wedstrijd"],"8e4e806":["Indoor · {0} sur le terrain","Indoor · {0} on the field","Indoor · {0} op het veld"],"85fd922":["Outdoor · {0} sur le terrain","Outdoor · {0} on the field","Outdoor · {0} op het veld"],"615d460":["Date du match","Match date","Datum van de wedstrijd"],"faab968":["Adversaire","Opponent","Tegenstander"],"80c9997":["Nom de l’équipe","Team name","Naam van het team"],"2f18a77":["Durée totale (min)","Total duration (min)","Totale duur (min)"],"942a808":["Écart min. entre deux changements","Min. gap between two substitutions","Min. tijd tussen twee wissels"],"694da16":["Pas de changement dans les premières","No substitution in the first","Geen wissel in de eerste"],"23b4614":["Pas de changement dans les dernières","No substitution in the last","Geen wissel in de laatste"],"d4f84f4":["Rythme","Pace","Ritme"],"3dd425b":["{0} × {1} min.","{0} × {1} min.","{0} × {1} min."],"a327254":["Calculer le plan","Calculate the plan","Plan berekenen"],"b97ae3b":["Tous","All","Iedereen"],"b2ed82f":["Aucun","None","Niemand"],"4fcf21c":["Le nom, le niveau et les postes préférés se modifient dans","Name, level and preferred positions are edited in","Naam, niveau en voorkeursposities pas je aan in"],"835fb3b":["Mes équipes","My teams","Mijn teams"],"7ff2037":["Nom","Name","Naam"],"058818f":["Niveau","Level","Niveau"],"abef1d0":["Aucun {0} pour l’instant.","No {0} yet.","Nog geen {0}."],"8948dc1":["filles","girls","meisjes"],"64147fc":["garçons","boys","jongens"],"e27b49d":["Quitter cette équipe","Leave this team","Dit team verlaten"],"245807a":["Supprimer cette équipe","Delete this team","Dit team verwijderen"],"b467c8e":["Postes indoor","Indoor positions","Indoorposities"],"a22b4ea":["Postes outdoor","Outdoor positions","Outdoorposities"],"75fc11e":["Poste 1","Position 1","Positie 1"],"973482d":["Poste 2","Position 2","Positie 2"],"291dca4":["Poste 3","Position 3","Positie 3"],"307d13f":["Ajouter un{0}","Add a","Nieuwe"],"006bed1":["Niveau : 1 = débute, 4 = très à l’aise. Les postes préférés sont réglés séparément pour l’indoor et l’outdoor.","Level: 1 = beginner, 4 = very confident. Preferred positions are set separately for indoor and outdoor.","Niveau: 1 = beginner, 4 = heel vaardig. De voorkeursposities stel je apart in voor indoor en outdoor."],"4ab6a12":["Une consigne par ligne, par exemple : On se replace vite après la perte de balle On crie le prénom pour demander la balle","One instruction per line, for example:\nGet back into position quickly after losing the ball\nCall out a name to ask for the ball","Eén instructie per regel, bijvoorbeeld:\nSnel terug op positie na balverlies\nRoep de naam om de bal te vragen"],"05df912":["Chaque ligne devient un point numéroté dans l’onglet Plan, selon le type de match.","Each line becomes a numbered point in the Plan tab, depending on the match type.","Elke regel wordt een genummerd punt in het tabblad Plan, volgens het soort wedstrijd."],"611023c":["Réglages de l’équipe","Team settings","Teaminstellingen"],"9092a4b":["Équipe de","Team of","Team van"],"694bf29":["La ligne donne la couleur et la place sur le terrain (attaque en haut). Les postes sont affichés de gauche à droite dans l’ordre de la liste.","The line sets the colour and the place on the field (attack at the top). Positions are shown from left to right in the order of the list.","De linie bepaalt de kleur en de plaats op het veld (aanval bovenaan). De posities staan van links naar rechts in de volgorde van de lijst."],"80a664c":["Confirmer","Confirm","Bevestigen"],"03005c4":["Nouveau poste","New position","Nieuwe positie"],"f177d0b":["Confirmer : supprimer l’équipe et son historique dans ce navigateur","Confirm: delete the team and its history in this browser","Bevestigen: het team en zijn geschiedenis in deze browser verwijderen"],"a7caf77":["′ joué","′ played","′ gespeeld"],"d310167":["personne","nobody","niemand"],"2bc39c3":["Banc","Bench","Bank"],"8e96d9f":["Sortie :","Off:","Eruit:"],"ed7ad1f":["entre","on","erin"],"094b0fe":["en","at","als"],"d6c69cc":["en {0} ·","at {0} ·","als {0} ·"],"98c4b8f":["sort","off","eruit"],"89bf934":["· {0} min","· {0} min","· {0} min"],"2fb998a":["Départ","Start","Start"],"523f218":["Pas de changement","No substitution","Geen wissel"],"781961b":["Pause","Break","Pauze"],"b25928c":["Total","Total","Totaal"],"bf8a693":["Pas encore de plan","No plan yet","Nog geen plan"],"9884c60":["Cochez les {0} {1} et réglez le match dans « Préparer », puis cliquez sur « Calculer le plan ».","Tick the {0} who are {1} and set up the match in “Prepare”, then click “Calculate the plan”.","Vink de aanwezige {0} aan en stel de wedstrijd in bij ‘Voorbereiden’; klik daarna op ‘Plan berekenen’."],"245d6d4":[", {0} tout le match",", {0} for the whole match",", {0} de hele wedstrijd"],"15c738b":["sur le terrain, sans","on the field, without","op het veld, zonder"],"8c2552c":["· contre","· vs","· tegen"],"2f37037":["Temps de jeu identique pour tous.","Same playing time for everyone.","Gelijke speeltijd voor iedereen."],"6dea3a1":["Écart d’une minute au plus : {0} minutes de champ ne se partagent pas exactement entre {1} {2}.","At most one minute apart: {0} field minutes cannot be split exactly between {1} {2}.","Hooguit één minuut verschil: {0} veldminuten zijn niet exact te verdelen over {1} {2}."],"9ffb8a5":["Écart de plus d’une minute : avec ces règles, l’égalité parfaite est très difficile. Essayez « Autre proposition », ou réduisez l’écart minimum entre deux changements.","More than one minute apart: with these rules, perfect equality is very hard. Try “Another proposal”, or reduce the minimum gap between two substitutions.","Meer dan één minuut verschil: met deze regels is perfecte gelijkheid erg moeilijk. Probeer ‘Ander voorstel’ of verklein de minimumtijd tussen twee wissels."],"47fb57f":["temps de jeu par {0} de champ","playing time per field {0}","speeltijd per veld{0}"],"b6d6f66":["changements, dont {0} aux pauses","substitutions, including {0} at breaks","wissels, waarvan {0} in de pauzes"],"611e676":["· {0} × {1} min · {2} {3} de champ{4}.","· {0} × {1} min · {2} field {3}{4}.","· {0} × {1} min · {2} veld{3}{4}."],"4e95c73":["Tableau noir","Tactics board","Tactiekbord"],"c48a6b9":["Autre proposition","Another proposal","Ander voorstel"],"a8dc18b":["Copier le plan (texte)","Copy the plan (text)","Plan kopiëren (tekst)"],"98d74a3":["Effacer la préparation","Clear the preparation","Voorbereiding wissen"],"78841e6":["Sur le terrain","On the field","Op het veld"],"f88c7cb":["Les changements, dans l’ordre","Substitutions, in order","De wissels, in volgorde"],"36ca0aa":["Temps de jeu minute par minute","Playing time minute by minute","Speeltijd minuut per minuut"],"a758bba":["Pas encore de briefing {0} pour cette équipe.","No {0} briefing for this team yet.","Nog geen {0}-briefing voor dit team."],"50a1dfa":["L’écrire dans Mes équipes","Write it in My teams","Schrijf hem in Mijn teams"],"c9cdf6e":["Briefing ·","Briefing ·","Briefing ·"],"ffcc336":["Minute {0} · {1} · {2}′","Minute {0} · {1} · {2}′","Minuut {0} · {1} · {2}′"],"e5d0173":["Confirmer : effacer la préparation","Confirm: clear the preparation","Bevestigen: voorbereiding wissen"],"79dc974":["La feuille de match en cours ne sera plus modifiable ici ; sa dernière version enregistrée reste dans l’historique.","The current match sheet can no longer be edited here; its last saved version stays in the history.","Het huidige wedstrijdblad kan hier niet meer gewijzigd worden; de laatst opgeslagen versie blijft in de geschiedenis."],"50fe949":["Attention : la feuille de match en cours (score, buts, commentaires) n’est pas enregistrée et sera perdue.","Warning: the current match sheet (score, goals, comments) is not saved and will be lost.","Let op: het huidige wedstrijdblad (score, doelpunten, opmerkingen) is niet opgeslagen en gaat verloren."],"7a5b386":["Le plan, le chronomètre et la feuille en cours seront effacés. L’historique des matchs est conservé.","The plan, the stopwatch and the current sheet will be cleared. The match history is kept.","Het plan, de stopwatch en het huidige blad worden gewist. De wedstrijdgeschiedenis blijft bewaard."],"0883815":["Copié.","Copied.","Gekopieerd."],"e5abdc4":["Copie refusée par le navigateur.","Copy blocked by the browser.","Kopiëren geweigerd door de browser."],"67bb860":["Plan des changements · {0} · {1} · {2} min","Substitution plan · {0} · {1} · {2} min","Wisselplan · {0} · {1} · {2} min"],"c1ccf83":["Sans","Without","Zonder"],"ba58cc0":["Départ :","Start:","Start:"],"0af9d2e":["entre, {0} sort","on, {0} off","erin, {0} eruit"],"8e58d6c":["pas de changement","no substitution","geen wissel"],"6ee7d25":["Temps de jeu :","Playing time:","Speeltijd:"],"a5afe2b":["Calculez d’abord le plan dans « Préparer ».","First calculate the plan in “Prepare”.","Bereken eerst het plan bij ‘Voorbereiden’."],"f40d164":["Démarrer","Start","Starten"],"35ec542":["À la pause avant","At the break before","In de pauze voor"],"ebf66e2":["Remettre à 0","Reset to 0","Terug naar 0"],"753ba2f":["Changement fait","Substitution done","Wissel gedaan"],"dfb3a04":["Blessure ou départ d’un{0}","Injury or departure of a","Blessure of vertrek van een"],"701ef78":["Sortie définitive à la minute affichée. Un remplaçant entre tout de suite et le reste du plan est recalculé pour garder l’égalité.","Leaves for good at the minute shown. A substitute comes on straight away and the rest of the plan is recalculated to keep things equal.","Gaat definitief van het veld op de getoonde minuut. Een wisselspeler komt meteen in en de rest van het plan wordt herberekend om de gelijkheid te bewaren."],"9ee76a8":["Qui sort","Who goes off","Wie gaat eruit"],"0ab6ed0":["Sortir et recalculer","Take off and recalculate","Eruit halen en herberekenen"],"9ff029d":["· reste {0} · minute","· {0} left · minute","· nog {0} · minuut"],"aa470dd":["Maintenant","Now","Nu"],"21f65e9":["Prochain changement dans","Next substitution in","Volgende wissel over"],"b18ef55":["en {0} · sort","at {0} · off","als {0} · eruit"],"ff2f190":["Fin de","End of","Einde van"],"07d49cc":["ce quart-temps","this quarter","dit kwart"],"0675e5c":["cette mi-temps","this half","deze helft"],"6fe221a":["cette période","this period","deze periode"],"b2d6c52":["Plus de changement","No more substitutions","Geen wissels meer"],"3c120dc":["Faites les changements de la pause, puis passez à la suite.","Make the break substitutions, then move on.","Doe de wissels van de pauze en ga dan verder."],"5cf4bf4":["Match terminé. Complétez la feuille de match dans l’onglet Saison.","Match over. Complete the match sheet in the Season tab.","Wedstrijd voorbij. Vul het wedstrijdblad aan in het tabblad Seizoen."],"b42d39c":["Rien à faire jusqu’à la fin de la période.","Nothing to do until the end of the period.","Niets te doen tot het einde van de periode."],"96ed708":["Passer à","Go to","Naar"],"e782b9c":["· fait","· done","· gedaan"],"7fc147c":["Le poste de","The","De"],"31dbe1a":["ne peut pas être remplacé ici.","cannot be replaced here.","kan hier niet vervangen worden."],"d8de348":["Aucun remplaçant disponible.","No substitute available.","Geen wisselspeler beschikbaar."],"9d5fe82":["sur PC","from a PC","uit strafcorner"],"f542841":["en jeu","in open play","in het spel"],"165d577":["But de {0} !","Goal for {0}!","Doelpunt voor {0}!"],"fbe58a1":["But adverse","Opponent goal","Doelpunt tegen"],"f5c21d0":["Retirer un but adverse","Remove an opponent goal","Doelpunt tegen verwijderen"],"ee4e4b5":["Ajouter un but adverse","Add an opponent goal","Doelpunt tegen toevoegen"],"36f780f":["PC","PC","SC"],"772dd32":["Retirer un PC pour nous","Remove one of our PCs","Strafcorner voor ons verwijderen"],"7d32f5d":["Ajouter un PC pour nous","Add a PC for us","Strafcorner voor ons toevoegen"],"239fe21":["PC adverses","Opponent PCs","SC tegen"],"fb6c61b":["Retirer un PC adverse","Remove an opponent PC","Strafcorner tegen verwijderen"],"f35936c":["Ajouter un PC adverse","Add an opponent PC","Strafcorner tegen toevoegen"],"082c751":["Sauvegarde dans un fichier","Backup to a file","Back-up in een bestand"],"8bc7733":["Une copie de l’équipe ({0}, postes) et de tous ses matchs. Utile comme sauvegarde ou pour transmettre une équipe sans compte.","A copy of the team ({0}, positions) and all its matches. Useful as a backup or to hand over a team without an account.","Een kopie van het team ({0}, posities) en al zijn wedstrijden. Handig als back-up of om een team door te geven zonder account."],"46860c1":["Exporter (télécharger)","Export (download)","Exporteren (downloaden)"],"d592cd7":["Importer un fichier","Import a file","Bestand importeren"],"180eede":["Équipe importée","Imported team","Geïmporteerd team"],"cb6751d":["Équipe ajoutée depuis le fichier.","Team added from the file.","Team toegevoegd uit het bestand."],"8747b4e":["Fichier importé et fusionné.","File imported and merged.","Bestand geïmporteerd en samengevoegd."],"f6a5afe":["Ce fichier vient d’une version plus récente : mettez d’abord l’application à jour.","This file comes from a newer version: update the app first.","Dit bestand komt van een nieuwere versie: werk eerst de app bij."],"42078a2":["Fichier téléchargé.","File downloaded.","Bestand gedownload."],"3c99538":["Le service de synchronisation n’a pas pu être chargé (pas de connexion ?). Les données restent sur cet appareil.","The sync service could not be loaded (no connection?). Your data stays on this device.","De synchronisatiedienst kon niet geladen worden (geen verbinding?). De gegevens blijven op dit toestel."],"98b91c3":["Synchronisation interrompue. Rechargez la page.","Sync interrupted. Reload the page.","Synchronisatie onderbroken. Herlaad de pagina."],"1fce3f6":["Envoi impossible pour l’équipe","Could not upload the team","Verzenden mislukt voor het team"],"573917f":["Une modification n’a pas pu être synchronisée.","A change could not be synced.","Een wijziging kon niet gesynchroniseerd worden."],"5174e53":["E-mail ou mot de passe incorrect.","Wrong e-mail or password.","Onjuist e-mailadres of wachtwoord."],"47c0c2e":["Un compte existe déjà avec cet e-mail : connectez-vous.","An account already exists with this e-mail: sign in.","Er bestaat al een account met dit e-mailadres: meld je aan."],"5c877c0":["Mot de passe trop faible : au moins 10 caractères.","Password too weak: at least 10 characters.","Wachtwoord te zwak: minstens 10 tekens."],"a869fdc":["Mot de passe trop faible : au moins 10 caractères, avec lettres et chiffres.","Password too weak: at least 10 characters, with letters and numbers.","Wachtwoord te zwak: minstens 10 tekens, met letters en cijfers."],"1df3c14":["Adresse e-mail non valide.","Invalid e-mail address.","Ongeldig e-mailadres."],"70757bf":["Pas de connexion Internet.","No Internet connection.","Geen internetverbinding."],"93acf9a":["Trop d’essais. Réessayez dans quelques minutes.","Too many attempts. Try again in a few minutes.","Te veel pogingen. Probeer het over enkele minuten opnieuw."],"34c8c61":["Hors ligne · synchro au retour du réseau","Offline · will sync when back online","Offline · synchroniseert zodra er weer netwerk is"],"cc8ad3a":["Synchronisation…","Syncing…","Synchroniseren…"],"ee19305":["Synchronisé","Synced","Gesynchroniseerd"],"c0f3fe0":["Non synchronisé · se connecter","Not synced · sign in","Niet gesynchroniseerd · aanmelden"],"6ad153e":["Synchro indisponible","Sync unavailable","Synchronisatie niet beschikbaar"],"fda0742":["Mode local","Local mode","Lokale modus"],"6f9e6fb":["Partage : chargement du compte…","Sharing: loading the account…","Delen: account laden…"],"cda06a8":["Partage : connectez-vous (bouton Login en haut à droite) pour partager cette équipe avec un autre coach.","Sharing: sign in (Login button, top right) to share this team with another coach.","Delen: meld je aan (knop Login rechtsboven) om dit team met een andere coach te delen."],"66f1336":["Partage : envoi de l’équipe vers votre compte en cours… Modifiez un élément de l’équipe si ce message reste affiché.","Sharing: uploading the team to your account… Change something in the team if this message stays.","Delen: het team wordt naar je account verzonden… Wijzig iets aan het team als dit bericht blijft staan."],"8939b56":["coachs sur cette équipe.","coaches on this team.","coaches in dit team."],"5f299b4":["coach sur cette équipe.","coach on this team.","coach in dit team."],"f803411":["Partager avec un autre coach","Share with another coach","Delen met een andere coach"],"08ce3d6":["Seul le propriétaire de l’équipe peut inviter un coach.","Only the team owner can invite a coach.","Alleen de eigenaar van het team kan een coach uitnodigen."],"3c543a7":["Donnez ce code d’invitation : la personne le saisit dans « Rejoindre une équipe ». Elle pourra voir et modifier l’équipe et ses matchs. Révoquez le code dès que le coach a rejoint l’équipe.","Give this invitation code: the other person enters it in “Join a team”. They will be able to see and edit the team and its matches. Revoke the code as soon as the coach has joined.","Geef deze uitnodigingscode: de persoon vult hem in bij ‘Een team vervoegen’. Die kan dan het team en zijn wedstrijden bekijken en wijzigen. Trek de code in zodra de coach het team vervoegd heeft."],"cdd28e1":["Copier","Copy","Kopiëren"],"cb2c68f":["Nouveau code","New code","Nieuwe code"],"9c67aaa":["Révoquer","Revoke","Intrekken"],"8d14e45":["Créez un code d’invitation à usage temporaire. Il ne donne accès qu’à cette équipe et peut être révoqué à tout moment.","Create a temporary invitation code. It only gives access to this team and can be revoked at any time.","Maak een tijdelijke uitnodigingscode. Die geeft alleen toegang tot dit team en kan op elk moment ingetrokken worden."],"19a0d12":["Créer un code d’invitation","Create an invitation code","Uitnodigingscode maken"],"f221e2b":["Rejoindre une équipe","Join a team","Een team vervoegen"],"082e761":["Code d’invitation reçu","Invitation code received","Ontvangen uitnodigingscode"],"3d7313d":["Code d’invitation","Invitation code","Uitnodigingscode"],"3bf6499":["Rejoindre","Join","Vervoegen"],"d5753b2":["Action impossible (connexion ou droits).","Action not possible (connection or rights).","Actie niet mogelijk (verbinding of rechten)."],"6346bdf":["Sélectionnez le code et copiez-le.","Select the code and copy it.","Selecteer de code en kopieer hem."],"fb37acb":["Code non valide : il compte 24 caractères.","Invalid code: it has 24 characters.","Ongeldige code: hij telt 24 tekens."],"7ab7bc5":["Connexion à l’équipe…","Joining the team…","Verbinden met het team…"],"dd559d1":["Équipe rejointe.","Team joined.","Team vervoegd."],"3bac9e1":["Code inconnu, révoqué ou accès refusé.","Unknown or revoked code, or access denied.","Onbekende of ingetrokken code, of toegang geweigerd."],"5ab4ec6":["Fermer","Close","Sluiten"],"5f31f55":["Bleu","Blue","Blauw"],"3c5c52d":["Vert","Green","Groen"],"612cfdb":["Rouge","Red","Rood"],"c5638e2":["Jaune","Yellow","Geel"],"c34fc17":["Noir","Black","Zwart"],"edce100":["On va tout gagner !","We’re going to win it all!","We gaan alles winnen!"],"a2fd644":["notre équipe","our team","ons team"],"0bb6847":["! {0}! {1}! On va tout gagner!","! {0}! {1}! We’re going to win it all!","! {0}! {1}! We gaan alles winnen!"],"e74842a":["On va tout gagner!","We’re going to win it all!","We gaan alles winnen!"],"924a2e9":["Votre club","Your club","Je club"],"ec0d1ac":["Mon cri de club (affiché sous le titre)","My club chant (shown under the title)","Mijn clubkreet (onder de titel)"],"492844b":["Autre…","Other…","Andere…"],"60a1494":["Étape {0} sur 3","Step {0} of 3","Stap {0} van 3"],"3aee657":["Quitter l’assistant","Leave the wizard","Assistent verlaten"],"0b2b39a":["Bienvenue sur Pimp-my-coach","Welcome to Pimp-my-coach","Welkom bij Pimp-my-coach"],"2da427c":["Bienvenue","Welcome","Welkom"],"95449f5":["Statistiques d’usage anonymes ?","Anonymous usage statistics?","Anonieme gebruiksstatistieken?"],"cae22db":["Elles comptent l’utilisation de l’application, sans aucun nom d’enfant. Vous pourrez changer d’avis dans « Confidentialité ».","They count how the app is used, without any child’s name. You can change your mind in “Privacy”.","Ze tellen het gebruik van de app, zonder enige kindernaam. Je kunt van gedachten veranderen bij ‘Privacy’."],"f8b9b80":["Accepter","Accept","Aanvaarden"],"c6e001c":["Un compte ? (facultatif)","An account? (optional)","Een account? (optioneel)"],"c45740b":["Compte","Account","Account"],"d7b5709":["Avec un compte, vos équipes et vos matchs sont sauvegardés en ligne, sur tous vos appareils, et vous pouvez les partager avec d’autres coachs. Sans compte, tout reste sur cet appareil.","With an account, your teams and matches are saved online, on all your devices, and you can share them with other coaches. Without an account, everything stays on this device.","Met een account worden je teams en wedstrijden online bewaard, op al je toestellen, en kun je ze delen met andere coaches. Zonder account blijft alles op dit toestel."],"dd9f915":["Créer un compte","Create an account","Account aanmaken"],"fedf243":["Se connecter","Sign in","Aanmelden"],"ef07c6d":["Continuer sans compte","Continue without an account","Doorgaan zonder account"],"57fbc59":["Chargement de vos équipes…","Loading your teams…","Je teams worden geladen…"],"5fb0c7a":["Votre équipe","Your team","Je team"],"baf384c":["par exemple U11G-2","for example U11G-2","bijvoorbeeld U11G-2"],"7dfea03":["Prénom à ajouter","First name to add","Voornaam toevoegen"],"87c57ed":["Ajouter","Add","Toevoegen"],"c285145":["Le niveau et les postes préférés se règlent ensuite dans « Mes équipes ».","Level and preferred positions are set later in “My teams”.","Niveau en voorkeursposities stel je later in bij ‘Mijn teams’."],"6bf1bd7":["Terminer","Finish","Klaar"],"7fb913b":["Dans l’équipe ({0}) :","In the team ({0}):","In het team ({0}):"],"13e47ac":["Aucun prénom pour l’instant.","No names yet.","Nog geen namen."],"b7e6b20":["Confidentialité et statistiques","Privacy and statistics","Privacy en statistieken"],"e4747b7":["acceptées","accepted","aanvaard"],"d747492":["refusées","declined","geweigerd"],"994299b":["Enregistrer club, cri et couleur","Save club, chant and colour","Club, kreet en kleur opslaan"],"9942b2c":["Les équipes et les matchs restent sur cet appareil, ou dans votre compte si vous êtes connecté. Le gestionnaire de l’application voit le nom, l’e-mail et le club des comptes inscrits, et des compteurs d’utilisation (ouvertures, équipes, préparations, matchs), jamais le contenu des équipes.","Teams and matches stay on this device, or in your account if you are signed in. The app manager sees the name, e-mail and club of registered accounts, and usage counters (opens, teams, preparations, matches), never the content of the teams.","Teams en wedstrijden blijven op dit toestel, of in je account als je aangemeld bent. De beheerder van de app ziet de naam, het e-mailadres en de club van geregistreerde accounts, en gebruikstellers (openingen, teams, voorbereidingen, wedstrijden), nooit de inhoud van de teams."],"66f5b09":["Statistiques anonymes sans compte :","Anonymous statistics without an account:","Anonieme statistieken zonder account:"],"d44eacb":["Accepter les statistiques","Accept statistics","Statistieken aanvaarden"],"b12c556":["Mon compte","My account","Mijn account"],"c38014f":["Vérifier mon adresse e-mail","Verify my e-mail address","Mijn e-mailadres bevestigen"],"e96290f":["Mon profil (nom, club, couleur)","My profile (name, club, colour)","Mijn profiel (naam, club, kleur)"],"4ad8d63":["Changer le mot de passe","Change password","Wachtwoord wijzigen"],"e8d01d7":["Contacter le gestionnaire","Contact the manager","Contact met de beheerder"],"ea36fa1":["Se déconnecter","Sign out","Afmelden"],"e894aea":["Supprimer mon compte","Delete my account","Mijn account verwijderen"],"f3541cc":["La déconnexion efface les équipes de cet appareil ; elles restent dans votre compte.","Signing out removes the teams from this device; they stay in your account.","Afmelden wist de teams van dit toestel; ze blijven in je account."],"a33c58f":["Connexion","Sign in","Aanmelden"],"0ddb820":["Nom ou surnom (affiché en haut de l’écran)","Name or nickname (shown at the top of the screen)","Naam of bijnaam (bovenaan het scherm)"],"0d01e2e":["E-mail","E-mail","E-mail"],"91ed9f8":["Mot de passe (10 caractères minimum)","Password (at least 10 characters)","Wachtwoord (minstens 10 tekens)"],"93fc9df":["Votre nom, votre e-mail, votre club et des compteurs d’utilisation (équipes, préparations, matchs) sont visibles par le gestionnaire de l’application, jamais le contenu de vos équipes.","Your name, e-mail, club and usage counters (teams, preparations, matches) are visible to the app manager, never the content of your teams.","Je naam, e-mailadres, club en gebruikstellers (teams, voorbereidingen, wedstrijden) zijn zichtbaar voor de beheerder van de app, nooit de inhoud van je teams."],"2412bd1":["Créer mon compte","Create my account","Mijn account aanmaken"],"9b1d893":["J’ai déjà un compte","I already have an account","Ik heb al een account"],"94e2f3e":["Mot de passe","Password","Wachtwoord"],"806ef9d":["Mot de passe oublié","Forgot password","Wachtwoord vergeten"],"91e00b1":["Pas encore de compte ?","No account yet?","Nog geen account?"],"3cf33d3":["Utilisez le même compte sur le téléphone et le PC pour retrouver partout vos équipes et vos matchs.","Use the same account on your phone and computer to find your teams and matches everywhere.","Gebruik dezelfde account op je telefoon en computer om je teams en wedstrijden overal terug te vinden."],"313bcf5":["Complétez votre profil","Complete your profile","Vervolledig je profiel"],"faa6d32":["Mon profil","My profile","Mijn profiel"],"cb18c99":["Nom ou surnom","Name or nickname","Naam of bijnaam"],"f7c8bcd":["Enregistrer","Save","Opslaan"],"f924297":["Mot de passe actuel","Current password","Huidig wachtwoord"],"3a71382":["Nouveau mot de passe","New password","Nieuw wachtwoord"],"165e58d":["Confirmer le nouveau mot de passe","Confirm the new password","Bevestig het nieuwe wachtwoord"],"1983ee9":["Équipes supprimées pour tous leurs coachs, avec leurs matchs :","Teams deleted for all their coaches, with their matches:","Teams die voor al hun coaches verwijderd worden, met hun wedstrijden:"],"dd53071":["Vous quitterez les équipes : {0} (elles restent à leur propriétaire).","You will leave the teams: {0} (they stay with their owner).","Je verlaat de teams: {0} (ze blijven bij hun eigenaar)."],"3b99285":["Cette action est définitive.","This action is permanent.","Deze actie is definitief."],"014f74f":["Elle ne peut pas être annulée.","It cannot be undone.","Ze kan niet ongedaan gemaakt worden."],"6dbe1db":["Votre profil, votre e-mail et vos statistiques d’utilisation sont effacés.","Your profile, e-mail and usage statistics are erased.","Je profiel, e-mailadres en gebruiksstatistieken worden gewist."],"718b4a2":["Pour garder une copie, exportez d’abord chaque équipe (onglet Saison › Exporter).","To keep a copy, first export each team (Season tab › Export).","Om een kopie te bewaren, exporteer je eerst elk team (tabblad Seizoen › Exporteren)."],"9d175b7":["Pour confirmer, tapez SUPPRIMER","To confirm, type SUPPRIMER","Typ SUPPRIMER om te bevestigen"],"e0aee10":["Supprimer définitivement mon compte","Permanently delete my account","Mijn account definitief verwijderen"],"49ba329":["Annuler","Cancel","Annuleren"],"d774228":["Sujet","Subject","Onderwerp"],"8ca8449":["Signaler un bug","Report a bug","Een bug melden"],"5cf7bcc":["Demander une amélioration","Suggest an improvement","Een verbetering vragen"],"43dacf9":["Autre","Other","Andere"],"68f4145":["Message","Message","Bericht"],"0a8142d":["Décrivez le problème ou l’idée. Pour un bug : ce que vous faisiez, ce qui s’est passé, sur quel appareil.","Describe the problem or the idea. For a bug: what you were doing, what happened, on which device.","Beschrijf het probleem of het idee. Voor een bug: wat je deed, wat er gebeurde, op welk toestel."],"e7bdc8f":["Votre e-mail pour la réponse (facultatif)","Your e-mail for the reply (optional)","Je e-mailadres voor het antwoord (optioneel)"],"46eaded":["La version de l’application ({0}) et le type d’appareil sont ajoutés automatiquement. N’indiquez pas de données sur les enfants.","The app version ({0}) and device type are added automatically. Do not include any data about the children.","De versie van de app ({0}) en het soort toestel worden automatisch toegevoegd. Vermeld geen gegevens over de kinderen."],"e9ce243":["Envoyer","Send","Verzenden"],"9efd827":["le document config/admin est introuvable dans ce projet","the config/admin document cannot be found in this project","het document config/admin is niet te vinden in dit project"],"2e31924":["votre identifiant n’est pas dans le champ uids","your ID is not in the uids field","je ID staat niet in het veld uids"],"0899aee":["accès refusé : votre identifiant n’est pas dans config/admin de ce projet, ou les nouvelles règles ne sont pas publiées","access denied: your ID is not in config/admin of this project, or the new rules are not published","toegang geweigerd: je ID staat niet in config/admin van dit project, of de nieuwe regels zijn niet gepubliceerd"],"593ebe5":["Envoi impossible : synchronisation non configurée.","Cannot send: sync is not configured.","Verzenden onmogelijk: synchronisatie niet ingesteld."],"1b0d7c7":["E-mail de vérification envoyé","Verification e-mail sent","Bevestigingsmail verzonden"],"60f3618":["Envoi impossible, réessayez","Could not send, try again","Verzenden mislukt, probeer opnieuw"],"6a7e3f1":["Des modifications ne sont pas encore envoyées. Se déconnecter quand même ?","Some changes have not been sent yet. Sign out anyway?","Sommige wijzigingen zijn nog niet verzonden. Toch afmelden?"],"d0f47ab":["Indiquez un nom ou un surnom.","Enter a name or nickname.","Vul een naam of bijnaam in."],"cd01c1d":["Enregistrement impossible. Vérifiez la connexion.","Could not save. Check your connection.","Opslaan mislukt. Controleer de verbinding."],"9c7578f":["Indiquez d’abord votre e-mail.","Enter your e-mail first.","Vul eerst je e-mailadres in."],"772eb75":["Si un compte existe pour cette adresse, un e-mail de réinitialisation a été envoyé.","If an account exists for this address, a reset e-mail has been sent.","Als er een account bestaat voor dit adres, is er een e-mail verzonden om het wachtwoord opnieuw in te stellen."],"36e9352":["Indiquez votre e-mail et votre mot de passe.","Enter your e-mail and password.","Vul je e-mailadres en wachtwoord in."],"807c202":["Connexion…","Signing in…","Aanmelden…"],"ad8beb5":["Connexion impossible. Réessayez.","Could not sign in. Try again.","Aanmelden mislukt. Probeer opnieuw."],"67c8058":["Indiquez votre e-mail.","Enter your e-mail.","Vul je e-mailadres in."],"adfdf97":["Choisissez un mot de passe d’au moins 10 caractères.","Choose a password of at least 10 characters.","Kies een wachtwoord van minstens 10 tekens."],"0b3738a":["Création du compte…","Creating the account…","Account wordt aangemaakt…"],"6707c4e":["Création impossible. Réessayez.","Could not create the account. Try again.","Aanmaken mislukt. Probeer opnieuw."],"55322e3":["Indiquez le mot de passe actuel.","Enter the current password.","Vul het huidige wachtwoord in."],"a13b770":["Le nouveau mot de passe doit avoir au moins 10 caractères.","The new password must have at least 10 characters.","Het nieuwe wachtwoord moet minstens 10 tekens hebben."],"5a0e638":["Les deux nouveaux mots de passe ne sont pas identiques.","The two new passwords do not match.","De twee nieuwe wachtwoorden zijn niet gelijk."],"e7d5f23":["Enregistrement…","Saving…","Opslaan…"],"bbc897b":["Mot de passe modifié","Password changed","Wachtwoord gewijzigd"],"f348d5d":["Utilisez le nouveau mot de passe sur vos autres appareils.","Use the new password on your other devices.","Gebruik het nieuwe wachtwoord op je andere toestellen."],"6667da5":["Mot de passe actuel incorrect.","Current password is wrong.","Huidig wachtwoord onjuist."],"4be6861":["Modification impossible. Réessayez.","Could not change it. Try again.","Wijzigen mislukt. Probeer opnieuw."],"d840556":["Tapez SUPPRIMER en majuscules pour confirmer.","Type SUPPRIMER in capitals to confirm.","Typ SUPPRIMER in hoofdletters om te bevestigen."],"e4a9153":["Indiquez votre mot de passe.","Enter your password.","Vul je wachtwoord in."],"949a5b1":["Suppression en cours… ne fermez pas l’application.","Deleting… do not close the app.","Bezig met verwijderen… sluit de app niet."],"cf44cee":["Compte supprimé","Account deleted","Account verwijderd"],"33fd9d4":["Votre compte et ses données ont été supprimés.","Your account and its data have been deleted.","Je account en de gegevens ervan zijn verwijderd."],"c4b8638":["Mot de passe incorrect.","Wrong password.","Onjuist wachtwoord."],"0ea7d73":["Suppression impossible. Vérifiez la connexion et réessayez.","Could not delete. Check your connection and try again.","Verwijderen mislukt. Controleer de verbinding en probeer opnieuw."],"6f3d64d":["Écrivez votre message.","Write your message.","Schrijf je bericht."],"a625611":["Envoi…","Sending…","Verzenden…"],"11edd75":["Merci ! Le gestionnaire de l’application a bien reçu votre message.","Thank you! The app manager has received your message.","Bedankt! De beheerder van de app heeft je bericht ontvangen."],"f98d214":["Envoi impossible. Vérifiez la connexion et réessayez.","Could not send. Check your connection and try again.","Verzenden mislukt. Controleer de verbinding en probeer opnieuw."],"5f7f1e1":["Terrain en plein écran : déplacez les joueurs, la balle et les adversaires, dessinez des flèches.","Full-screen field: move the players, the ball and the opponents, draw arrows.","Veld op volledig scherm: verplaats spelers, bal en tegenstanders, teken pijlen."],"7d96ad7":["Règles de la fédération","Rules of the game","Spelregels van de bond"],"456fb37":["Règles de jeu du hockey indoor (ARBH, PDF).","FIH Rules of Indoor Hockey (official page).","Spelregels voor indoorhockey (KBHB, pdf)."],"962d259":["Les règles indoor en vidéo","Indoor rules on video","De indoorregels op video"],"3be5760":["Expliquées par un papa (YouTube).","Explained by a dad (YouTube).","Uitgelegd door een papa (YouTube)."],"4da3c43":["Le positionnement indoor en vidéo","Indoor positioning on video","Indoorposities op video"],"5d6f9e1":["Expliqué par un papa (YouTube).","Explained by a dad (YouTube).","Uitgelegd door een papa (YouTube)."],"86f71b5":["La boîte à outils du coach-parent débutant (LFH, PDF).","The toolbox for beginner parent coaches (LFH, PDF).","De gereedschapskist voor beginnende oudercoaches (LFH, pdf)."],"e8eec86":["Règlement sportif de la LFH 2025-2026 (PDF).","FIH Rules of Hockey (official page).","Sportief reglement Hockey Vlaanderen 2025-2026 (pdf)."],"aa1b007":["Les règles outdoor en vidéo","Outdoor rules on video","De outdoorregels op video"],"926ac9d":["Ressources","Resources","Hulpmiddelen"],"2ee8a62":["Type de hockey","Type of hockey","Soort hockey"],"2f78346":["Les liens s’ouvrent dans un nouvel onglet. Les vidéos et les règles demandent une connexion Internet.","Links open in a new tab. Videos and rules need an Internet connection.","Links openen in een nieuw tabblad. Video’s en regels vragen een internetverbinding."],"ec64786":["Tableau noir ·","Tactics board ·","Tactiekbord ·"],"dc2bfd0":["Outil","Tool","Gereedschap"],"0c0bf59":["Déplacer","Move","Verplaatsen"],"b899438":["Dessiner","Draw","Tekenen"],"97bcf36":["Effacer les traits","Clear lines","Lijnen wissen"],"f2d003f":["Adversaires","Opponents","Tegenstanders"],"25b07c8":["Remettre en place","Reset","Terugzetten"],"854d0e2":["Pion","Token","Pion"],"f0b7f59":["Balle","Ball","Bal"],"4e8389b":["Lecture impossible : vérifiez que les nouvelles règles sont publiées et que votre identifiant est dans config/admin.","Cannot read: check that the new rules are published and that your ID is in config/admin.","Lezen onmogelijk: controleer of de nieuwe regels gepubliceerd zijn en of je ID in config/admin staat."],"659499f":["Statut","Status","Status"],"f20026f":["Première visite","First visit","Eerste bezoek"],"0ecc5bc":["Dernière visite","Last visit","Laatste bezoek"],"aebbbb4":["Ouvertures","Opens","Openingen"],"39ba91a":["Équipes","Teams","Teams"],"44b92da":["Équipes indoor","Indoor teams","Indoorteams"],"b5d0ae6":["Équipes outdoor","Outdoor teams","Outdoorteams"],"812f85f":["Préparations indoor","Indoor preparations","Indoorvoorbereidingen"],"4c3a461":["Préparations outdoor","Outdoor preparations","Outdoorvoorbereidingen"],"43a534e":["Matchs indoor","Indoor matches","Indoorwedstrijden"],"e92b171":["Matchs outdoor","Outdoor matches","Outdoorwedstrijden"],"2da600b":["Version","Version","Versie"],"8215b72":["Appareil","Device","Toestel"],"df536ab":["inscrit","registered","geregistreerd"],"cd3e94c":["anonyme","anonymous","anoniem"],"644ed4e":["Accès réservé","Restricted access","Beperkte toegang"],"9293b59":["Cette page est réservée au gestionnaire de l’application.","This page is reserved for the app manager.","Deze pagina is voorbehouden aan de beheerder van de app."],"160bf41":["Chargement des données…","Loading data…","Gegevens laden…"],"895d416":["Réessayer","Try again","Opnieuw proberen"],"0b15b24":["messages à traiter","messages to handle","te behandelen berichten"],"8dc5bcc":["message à traiter","message to handle","te behandelen bericht"],"dc33364":["Aucun utilisateur.","No users.","Geen gebruikers."],"d50940a":["pas d’e-mail","no e-mail","geen e-mail"],"271befc":["Bug","Bug","Bug"],"2bad69c":["Amélioration","Improvement","Verbetering"],"5538ec7":["traité","handled","behandeld"],"cafe5f1":["nouveau","new","nieuw"],"da32a16":["Traité","Handled","Behandeld"],"1acfc1c":["Supprimer","Delete","Verwijderen"],"eb9a4bc":["Date","Date","Datum"],"6b98c9b":["De","From","Van"],"16a69f9":["Aucun message.","No messages.","Geen berichten."],"c979bcc":["comptes inscrits","registered accounts","geregistreerde accounts"],"b8c750a":["utilisateurs anonymes (avec accord)","anonymous users (with consent)","anonieme gebruikers (met toestemming)"],"dc2dc80":["préparations ({0} indoor, {1} outdoor)","preparations ({0} indoor, {1} outdoor)","voorbereidingen ({0} indoor, {1} outdoor)"],"9d3b2a7":["Actualiser","Refresh","Vernieuwen"],"2364d6d":["Copier les utilisateurs (CSV pour Excel)","Copy users (CSV for Excel)","Gebruikers kopiëren (CSV voor Excel)"],"c661b3b":["Utilisateurs","Users","Gebruikers"],"20556b4":["Équipes (I/O)","Teams (I/O)","Teams (I/O)"],"3d79095":["Prépa. indoor","Prep. indoor","Voorb. indoor"],"a802341":["Prépa. outdoor","Prep. outdoor","Voorb. outdoor"],"d6f0f2f":["Les identifiants anonymes convertis lors d’une inscription sont regroupés avec le compte. « Équipes (I/O) » : équipes réglées en indoor / outdoor.","Anonymous IDs converted at sign-up are grouped with the account. “Teams (I/O)”: teams set to indoor / outdoor.","Anonieme ID’s die bij registratie omgezet zijn, worden bij de account gevoegd. ‘Teams (I/O)’: teams ingesteld op indoor / outdoor."],"f1702b4":["Messages","Messages","Berichten"],"8116f8c":["Copié : collez dans Excel.","Copied: paste into Excel.","Gekopieerd: plak in Excel."],"3d39967":["But de {0} · {1}′","Goal for {0} · {1}′","Doelpunt voor {0} · {1}′"],"7e0645c":["Sur le banc","On the bench","Op de bank"],"01f6c75":["le buteur","the scorer","de doelpuntenmaker"],"561736a":["la buteuse","the scorer","de doelpuntenmaakster"],"02571ad":["Qui a marqué ?","Who scored?","Wie scoorde?"],"a69dbef":["Choisissez {0}, puis le type de but.","Choose {0}, then the type of goal.","Kies {0} en daarna het soort doelpunt."],"9f38fac":["But sur PC","Goal from a PC","Doelpunt uit strafcorner"],"5ffae63":["But en jeu","Goal in open play","Doelpunt in het spel"],"51fe6dc":[": but sur PC ou en jeu ?",": goal from a PC or in open play?",": doelpunt uit strafcorner of in het spel?"],"0eb5ed5":["Information","Information","Informatie"],"7985fe5":["Les","The","De"],"a982364":["La liste fixe de l’équipe. Le niveau (1 = débute, 4 = très à l’aise) sert à équilibrer le terrain : le programme évite d’aligner en même temps tous les plus forts ou tous les débutants. Les 3 postes préférés, réglés séparément pour l’indoor et l’outdoor, servent à placer chacun au mieux.","The team’s fixed list. The level (1 = beginner, 4 = very confident) helps balance the field: the app avoids putting all the strongest or all the beginners on at the same time. The 3 preferred positions, set separately for indoor and outdoor, help place everyone as well as possible.","De vaste lijst van het team. Het niveau (1 = beginner, 4 = heel vaardig) helpt het veld in evenwicht te houden: de app vermijdt dat alle sterksten of alle beginners tegelijk spelen. De 3 voorkeursposities, apart ingesteld voor indoor en outdoor, helpen om iedereen zo goed mogelijk te plaatsen."],"ef452d8":["Les consignes à donner avant le match, une par ligne. Écrivez un briefing pour l’indoor et un pour l’outdoor : celui qui correspond au type de match s’affiche dans l’onglet Plan.","The instructions to give before the match, one per line. Write one briefing for indoor and one for outdoor: the one matching the match type is shown in the Plan tab.","De instructies voor de wedstrijd, één per regel. Schrijf een briefing voor indoor en een voor outdoor: die van het soort wedstrijd verschijnt in het tabblad Plan."],"76c5dab":["Le nom de l’équipe, filles ou garçons (pour les textes), avec ou sans {0} en indoor et en outdoor, et les postes sur le terrain. Le nombre de {1} sur le terrain se calcule à partir des postes. Le propriétaire peut créer un code d’invitation, à révoquer dès que l’autre coach a rejoint l’équipe.","The team name, girls or boys (for the texts), with or without a {0} in indoor and outdoor, and the positions on the field. The number of {1} on the field is worked out from the positions. The owner can create an invitation code, to be revoked as soon as the other coach has joined the team.","De naam van het team, meisjes of jongens (voor de teksten), met of zonder {0} in indoor en outdoor, en de posities op het veld. Het aantal {1} op het veld volgt uit de posities. De eigenaar kan een uitnodigingscode maken, die je intrekt zodra de andere coach het team vervoegd heeft."],"b0b424d":["Les réglages de ce match : type, durée, nombre de périodes et {0}. Le programme répartit le temps de jeu à égalité entre les {1} de champ, sans changement dans les premières et dernières minutes de chaque période, avec un écart minimum entre deux changements. Le rythme règle le nombre de passages sur le banc.","The settings for this match: type, duration, number of periods and {0}. The app shares playing time equally between the field {1}, with no substitution in the first and last minutes of each period, and a minimum gap between two substitutions. The pace sets how often players go to the bench.","De instellingen van deze wedstrijd: soort, duur, aantal periodes en {0}. De app verdeelt de speeltijd gelijk over de veld{1}, zonder wissels in de eerste en laatste minuten van elke periode en met een minimumtijd tussen twee wissels. Het ritme bepaalt hoe vaak iemand naar de bank gaat."],"7854c80":["Cochez les {0} {1} à ce match. Seul{2}s les {3} coché{4}s reçoivent du temps de jeu. Le nom, le niveau et les postes se modifient dans « Mes équipes ».","Tick the {0} present at this match. Only ticked {3} get playing time. Name, level and positions are edited in “My teams”.","Vink de {0} aan die er zijn voor deze wedstrijd. Alleen aangevinkte {3} krijgen speeltijd. Naam, niveau en posities pas je aan in ‘Mijn teams’."],"26981d1":["Les consignes de l’équipe pour ce type de match, écrites dans « Mes équipes ». À lire aux {0} avant le match.","The team’s instructions for this match type, written in “My teams”. To read to the {0} before the match.","De instructies van het team voor dit soort wedstrijd, geschreven in ‘Mijn teams’. Voor te lezen aan de {0} voor de wedstrijd."],"2d94513":["Qui joue à quel poste à une minute donnée. Déplacez le curseur pour voir l’évolution du match. Le banc indique les minutes déjà jouées par chacun.","Who plays in which position at a given minute. Move the slider to follow the match. The bench shows the minutes each one has already played.","Wie op welke positie speelt op een bepaalde minuut. Verschuif de schuifregelaar om het verloop te zien. De bank toont de minuten die iedereen al gespeeld heeft."],"d5b46ed":["Les changements","Substitutions","De wissels"],"fb30790":["Tous les changements, dans l’ordre, avec la minute dans la période. Pendant le jeu, il y a un seul changement à la fois : {0} {1} qui entre prend le poste de {2} qui sort. Aux pauses, plusieurs changements sont possibles et les postes sont redistribués.","All substitutions, in order, with the minute within the period. During play there is one substitution at a time: the {1} coming on takes the position of the one going off. At breaks, several substitutions are possible and positions are reshuffled.","Alle wissels, in volgorde, met de minuut in de periode. Tijdens het spel is er één wissel tegelijk: wie erin komt, neemt de positie over van wie eruit gaat. In de pauzes zijn meerdere wissels mogelijk en worden de posities herverdeeld."],"26421f7":["Une ligne par {0}, une case par minute. La couleur indique la ligne (défense, milieu, attaque) ; une case vide signifie le banc. Les zones grises en haut sont les minutes sans changement possible. Le total à droite montre l’égalité du temps de jeu.","One row per {0}, one box per minute. The colour shows the line (defence, midfield, attack); an empty box means the bench. The grey areas at the top are minutes when no substitution is possible. The total on the right shows how equal the playing time is.","Eén rij per {0}, één vakje per minuut. De kleur toont de linie (verdediging, middenveld, aanval); een leeg vakje betekent de bank. De grijze zones bovenaan zijn minuten zonder mogelijke wissel. Het totaal rechts toont of de speeltijd gelijk is."],"6d0d576":["Feuille du match en cours","Current match sheet","Huidig wedstrijdblad"],"39d8219":["Le score, les PC, les buts et vos commentaires pour le match en cours. « Enregistrer » garde la feuille ouverte ; « Clôturer le match » la range dans l’historique, où elle reste modifiable.","The score, PCs, goals and your comments for the current match. “Save” keeps the sheet open; “Close the match” files it in the history, where it can still be edited.","De score, strafcorners, doelpunten en je opmerkingen voor de huidige wedstrijd. ‘Opslaan’ houdt het blad open; ‘Wedstrijd afsluiten’ zet het in de geschiedenis, waar het nog aanpasbaar blijft."],"74dba0d":["Exporte l’équipe ({0}, postes, briefing) et tous ses matchs dans un fichier, par exemple pour OneDrive. Importer recharge ce fichier, ou ajoute une équipe reçue d’un autre coach.","Exports the team ({0}, positions, briefing) and all its matches to a file, for example for OneDrive. Import reloads this file, or adds a team received from another coach.","Exporteert het team ({0}, posities, briefing) en al zijn wedstrijden naar een bestand, bijvoorbeeld voor OneDrive. Importeren laadt dit bestand opnieuw of voegt een team toe dat je van een andere coach kreeg."],"32ee037":["La saison","The season","Het seizoen"],"7c308f8":["Le bilan des matchs enregistrés : victoires, nuls, défaites, buts et penalty-corners (PC). Le pourcentage indique la part des PC obtenus transformés en but. Le filtre limite les chiffres à l’indoor ou à l’outdoor.","The record of saved matches: wins, draws, losses, goals and penalty corners (PC). The percentage shows the share of our PCs turned into goals. The filter limits the figures to indoor or outdoor.","Het overzicht van de opgeslagen wedstrijden: overwinningen, gelijke spelen, nederlagen, doelpunten en strafcorners (SC). Het percentage toont welk deel van onze strafcorners een doelpunt opleverde. De filter beperkt de cijfers tot indoor of outdoor."],"38b6483":["Le nombre de buts de chaque {0} sur la saison, avec le détail : buts sur penalty-corner (PC) et buts en jeu. « Buts / match » divise les buts par le nombre de matchs joués sur le terrain : les matchs où {1} {2} était {3} ne comptent pas.","Goals per {0} over the season, split into goals from penalty corners (PC) and goals in open play. “Goals / match” divides goals by the number of matches played on the field: matches where the {2} was {3} do not count.","Het aantal doelpunten per {0} over het seizoen, met de opdeling: doelpunten uit strafcorner (SC) en in het spel. ‘Doelp. / wedstr.’ deelt de doelpunten door het aantal wedstrijden op het veld: wedstrijden waarin de {2} {3} was, tellen niet mee."],"b90b7d2":["Temps de jeu cumulé","Total playing time","Totale speeltijd"],"58dce53":["Temps de jeu des {0} de champ (hors {1}), additionné sur tous les matchs. Est indiqué ensuite le nombre de matchs joués et le nombre de fois où {2} {3} a été {4}.","Playing time of field {0} (not as {1}), added up over all matches. Then the number of matches played and the number of times the {3} was {4}.","Speeltijd van de veld{0} (niet als {1}), opgeteld over alle wedstrijden. Daarna het aantal gespeelde wedstrijden en hoe vaak de {3} {4} was."],"004efe4":["Par adversaire","By opponent","Per tegenstander"],"81b3062":["Les résultats contre chaque équipe : J = matchs joués, V = victoires, N = nuls, D = défaites, puis buts marqués et encaissés.","Results against each team: P = played, W = wins, D = draws, L = losses, then goals scored and conceded.","Resultaten tegen elk team: G = gespeeld, W = winst, Gl = gelijk, V = verlies, daarna doelpunten voor en tegen."],"85116ed":["Les matchs","Matches","De wedstrijden"],"8864bea":["Tous les matchs clôturés ou enregistrés, du plus récent au plus ancien. « Ouvrir » permet de relire et de modifier la feuille de match, ou de la supprimer.","All closed or saved matches, newest first. “Open” lets you read and edit the match sheet, or delete it.","Alle afgesloten of opgeslagen wedstrijden, van nieuw naar oud. Met ‘Openen’ kun je het wedstrijdblad nalezen, aanpassen of verwijderen."],"2cf4d86":["Compris","Got it","Begrepen"],"6bc1c8e":["Match du","Match of","Wedstrijd van"],"4ac3edc":["En jeu","Open play","In het spel"],"da823dc":["Sur PC","From PC","Uit SC"],"c1335d3":["Minute","Minute","Minuut"],"c323ac4":["Qui a marqué","Who scored","Wie scoorde"],"3deb745":["Type","Type","Soort"],"dea54a7":["Qui","Who","Wie"],"b87feec":["Aucun but.","No goals.","Geen doelpunten."],"9318f1e":["Ce match est aussi la feuille en cours : vos modifications y seront reportées.","This match is also the current sheet: your changes will be copied to it.","Deze wedstrijd is ook het huidige blad: je wijzigingen worden erin overgenomen."],"dfa6e1c":["Supprimer ce match","Delete this match","Deze wedstrijd verwijderen"],"59ba3c0":["Seul le propriétaire de l’équipe peut supprimer un match.","Only the team owner can delete a match.","Alleen de eigenaar van het team kan een wedstrijd verwijderen."],"a25ef92":["Buts","Goals","Doelpunten"],"af6a9a3":["Calculé à partir de la liste des buts","Worked out from the list of goals","Berekend uit de lijst van doelpunten"],"ba37152":["Buts adverses","Opponent goals","Doelpunten tegen"],"0ad1434":["Buts de","Goals for","Doelpunten van"],"12a3e70":["Ajouter un but","Add a goal","Doelpunt toevoegen"],"ee01f9e":["Commentaires sur le match","Comments on the match","Opmerkingen over de wedstrijd"],"2a94592":["Enregistrer les modifications","Save changes","Wijzigingen opslaan"],"c4d5fad":["Confirmer la suppression","Confirm deletion","Verwijderen bevestigen"],"331ec5b":["Le match sera retiré de l’historique et des statistiques.","The match will be removed from the history and statistics.","De wedstrijd wordt uit de geschiedenis en de statistieken gehaald."],"9a9c7aa":["Le dernier match est clôturé.","The last match is closed.","De laatste wedstrijd is afgesloten."],"5f3bd1c":["Aucun match en cours : calculez un plan dans « Préparer » pour ouvrir une nouvelle feuille de match. Les matchs clôturés se rouvrent depuis la liste « Les matchs » ci-dessous.","No match in progress: calculate a plan in “Prepare” to open a new match sheet. Closed matches can be reopened from the “Matches” list below.","Geen lopende wedstrijd: bereken een plan bij ‘Voorbereiden’ om een nieuw wedstrijdblad te openen. Afgesloten wedstrijden open je opnieuw vanuit de lijst ‘De wedstrijden’ hieronder."],"2b5cd45":["Aucun but noté.","No goals recorded.","Geen doelpunten genoteerd."],"e97e6c6":["Mettre à jour","Update","Bijwerken"],"339c424":["Déjà enregistrée. « Clôturer » enregistre la feuille, la range dans l’historique et libère la place pour le prochain match.","Already saved. “Close” saves the sheet, files it in the history and makes room for the next match.","Al opgeslagen. ‘Afsluiten’ slaat het blad op, zet het in de geschiedenis en maakt plaats voor de volgende wedstrijd."],"5c3e988":["« Enregistrer » garde la feuille en cours. « Clôturer » l’enregistre et la range dans l’historique.","“Save” keeps the current sheet. “Close” saves it and files it in the history.","‘Opslaan’ bewaart het huidige blad. ‘Afsluiten’ slaat het op en zet het in de geschiedenis."],"9a68a1c":["Points forts, points à travailler, faits marquants…","Strengths, things to work on, highlights…","Sterke punten, werkpunten, opvallende momenten…"],"e9d9101":["Clôturer le match","Close the match","Wedstrijd afsluiten"],"c9ee568":["V","W","W"],"b51a607":["N","D","Gl"],"50c9e8d":["D","L","V"],"6b0b09b":["Tout","All","Alles"],"435dee8":["victoires, nuls, défaites sur {0} matchs","wins, draws, losses in {0} matches","winst, gelijk, verlies in {0} wedstrijden"],"5efb676":["victoires, nuls, défaites sur {0} match","wins, draws, losses in {0} match","winst, gelijk, verlies in {0} wedstrijd"],"2abf5a7":["buts marqués et encaissés ({0}{1})","goals scored and conceded ({0}{1})","doelpunten voor en tegen ({0}{1})"],"e24f262":["obtenus, {0} transformés ({1} %) · {2} PC concédés","won, {0} scored ({1} %) · {2} PCs conceded","gekregen, {0} benut ({1} %) · {2} SC tegen"],"9c115ee":["Aucun match enregistré pour l’instant. Les matchs apparaissent ici après « Enregistrer la feuille de match ».","No matches saved yet. Matches appear here after “Save the match sheet”.","Nog geen opgeslagen wedstrijden. Wedstrijden verschijnen hier na ‘Wedstrijdblad opslaan’."],"1dd6421":["Matchs joués","Matches played","Gespeelde wedstrijden"],"91da063":["Buts / match","Goals / match","Doelp. / wedstr."],"b2301cb":["Buts / match : buts marqués divisés par les matchs joués sur le terrain. Les matchs où {0} {1} était {2} ne comptent pas.","Goals / match: goals scored divided by matches played on the field. Matches where the {1} was {2} do not count.","Doelp. / wedstr.: gescoorde doelpunten gedeeld door de wedstrijden op het veld. Wedstrijden waarin de {1} {2} was, tellen niet mee."],"6fe50ee":["Pas encore de but.","No goals yet.","Nog geen doelpunten."],"b365c31":["· en cours","· in progress","· bezig"],"42c0774":["Ouvrir","Open","Openen"],"58668e7":["J","P","G"],"c004be8":["La saison ·","Season ·","Seizoen ·"],"9b759d6":["Filtre","Filter","Filter"],"dd2c161":["Feuille de match enregistrée et synchronisée.","Match sheet saved and synced.","Wedstrijdblad opgeslagen en gesynchroniseerd."],"d09c938":["Feuille de match enregistrée sur cet appareil.","Match sheet saved on this device.","Wedstrijdblad opgeslagen op dit toestel."],"c336623":["Environnement de test","Test environment","Testomgeving"],"56ead7c":["Version locale","Local version","Lokale versie"],"94d4f7f":["· données séparées de la production","· data kept separate from production","· gegevens gescheiden van productie"],"5e8fb74":["Installer l’application","Install the app","App installeren"],"adabc0e":["Étapes","Steps","Stappen"],"5c97f4f":["Préparer","Prepare","Voorbereiden"],"ae2f98a":["Plan","Plan","Plan"],"2a05e31":["En direct","Live","Live"],"93b1cac":["Saison","Season","Seizoen"],"97e1bb2":["Une nouvelle version de l’application est prête.","A new version of the app is ready.","Een nieuwe versie van de app is klaar."],"b10ee51":["Recharger","Reload","Herladen"],"b37456c":["Contact","Contact","Contact"],"b900e9c":["Éléphant","Elephant","Olifant"],"24a21c0":["Étoile","Star","Ster"],"9f19d4d":["Lion","Lion","Leeuw"],"846eab9":["Back gauche","Left back","Linksachter"],"5de4b87":["Libéro","Sweeper","Libero"],"74475d4":["Back droit","Right back","Rechtsachter"],"638b2bd":["Milieu gauche","Left midfield","Linkermiddenveld"],"07ce5a1":["Milieu-milieu","Centre midfield","Centraal middenveld"],"85aaaed":["Milieu droit","Right midfield","Rechtermiddenveld"],"fb90fb1":["Attaquant","Forward","Aanvaller"],"ad5f445":["Attaquante","Forward","Aanvalster"]};
const LANG=(()=>{let l='';try{l=localStorage.getItem('pmc-lang')||''}catch(e){}
 if(!/^(fr|en|nl)$/.test(l)){const n=String((navigator.languages&&navigator.languages[0])||navigator.language||'fr').toLowerCase();l=n.startsWith('nl')?'nl':n.startsWith('fr')?'fr':'en'}return l})();
const LI={fr:0,en:1,nl:2}[LANG],LOC={fr:'fr-BE',en:'en-GB',nl:'nl-BE'}[LANG];
const _t=id=>{const e=I18N[id];return e?(e[LI]||e[0]):''};
const _f=(id,...a)=>_t(id).replace(/\{(\d+)\}/g,(m,k)=>a[k]==null?'':a[k]);
const I18N_FR={};for(const k in I18N)I18N_FR[I18N[k][0]]=k;
const _tx=s=>{if(LANG=='fr'||s==null)return s;const k=I18N_FR[String(s).trim()];return k?_t(k):s};
function setLang(l){try{localStorage.setItem('pmc-lang',l)}catch(e){}location.reload()}
document.documentElement.lang=LANG;
(function i18nStatic(){if(LANG=='fr')return;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const ns=[];while(w.nextNode())ns.push(w.currentNode);
 for(const n of ns){const t=n.nodeValue.trim();if(t&&I18N_FR[t])n.nodeValue=n.nodeValue.replace(t,_tx(t))}
 for(const el of document.body.querySelectorAll('[aria-label],[placeholder],[title]'))for(const a of ['aria-label','placeholder','title']){const v=el.getAttribute(a);if(v&&I18N_FR[v.trim()])el.setAttribute(a,_tx(v.trim()))}})();
for(const b of document.querySelectorAll('.flang [data-lang]'))b.setAttribute('aria-current',String(b.dataset.lang==LANG));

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
const LN=[_t('48f9932'),_t('1f9a47c'),_t('ea143ec')];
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
function cleanPos(list){const out=[],seen=new Set();for(const p of arr(list).slice(0,12)){if(!p)continue;const id=cid(p.id);if(!id||seen.has(id))continue;seen.add(id);out.push({id,n:cstr(p.n||_t('86abf0c'),40),l:cint(p.l,0,2,1),c:cint(p.c,1,3,1)})}return out}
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
if(!ST||!Array.isArray(ST.teams)||!ST.teams.length){const t=newTeam(_t('2894212'),'f',[]);t.sample=true;ST={cur:t.id,teams:[t],tab:'teams'}}
for(const t of ST.teams){if(!(num(t.schema)>SCHEMA)){migrate(t,TEAM_MIG);t.matches=arr(t.matches).map(m=>migrate(m,MATCH_MIG))}t.id=cid(t.id)||uid('t');t.name=cstr(t.name||_t('1a7daff'),60);t.set=cleanSet(t.set);t.plan=cleanPlan(t.plan);t.live=Object.assign(newLive(),t.live||{},{run:false,beeped:{}});t.live.sheet=cleanSheet(t.live.sheet);t.live.savedId=cid(t.live.savedId)||null;t.live.k=cint(t.live.k,0,5,0);t.live.acc=Math.max(0,num(t.live.acc));t.matches=arr(t.matches);t.del=arr(t.del);t.fmt=cleanFmt(t.fmt)||DEF_FMT(t.g);t.players=cleanPlayers(t.players);t.brief=cleanBrief(t.brief);t.keeper=cleanKeeper(t.keeper);t.g=t.g=='m'?'m':'f';t.upd=num(t.upd)}
let TAB=ST.tab||'prep',pmv=0,AC=null,S,PLAN,LIVE,FILTER='all';
const T=()=>ST.teams.find(t=>t.id==ST.cur)||ST.teams[0];
function bind(){const t=T();ST.cur=t.id;S=t.set;PLAN=t.plan;LIVE=t.live}
bind();
const W=()=>{const m=T().g=='m';if(LANG=='en')return m?{j:'player',js:'players',gk:'Goalkeeper',gkm:'goalkeeper',pr:'Present',prs:'present',bu:'Scorers',un:'Unknown',ch:'Each player',le:'the',cel:'the one',e:''}:{j:'player',js:'players',gk:'Goalkeeper',gkm:'goalkeeper',pr:'Present',prs:'present',bu:'Scorers',un:'Unknown',ch:'Each player',le:'the',cel:'the one',e:''};
 if(LANG=='nl')return m?{j:'speler',js:'spelers',gk:'Keeper',gkm:'keeper',pr:'Aanwezig',prs:'aanwezig',bu:'Doelpuntenmakers',un:'Onbekend',ch:'Elke speler',le:'de',cel:'degene',e:''}:{j:'speelster',js:'speelsters',gk:'Keeper',gkm:'keeper',pr:'Aanwezig',prs:'aanwezig',bu:'Doelpuntenmaaksters',un:'Onbekend',ch:'Elke speelster',le:'de',cel:'degene',e:''};
 return m?{j:'joueur',js:'joueurs',gk:'Gardien',gkm:'gardien',pr:'Présent',prs:'présents',bu:'Buteurs',un:'Inconnu',ch:'Chaque joueur',le:'le',cel:'celui',e:''}:{j:'joueuse',js:'joueuses',gk:'Gardienne',gkm:'gardienne',pr:'Présente',prs:'présentes',bu:'Buteuses',un:'Inconnue',ch:'Chaque joueuse',le:'la',cel:'celle',e:'e'}};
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
const plab=(n,k)=>(n==4?(_t('b8bcc51')+' '):n==2?(_t('4903d25')+' '):(_t('de2110b')+' '))+(k+1);
const nm=i=>PLAN&&PLAN.names[i]||byId(i)?.name||'?';
const pName=i=>i?nm(i):W().un;
const perOf=(P,t)=>{for(let k=0;k<P.per.length;k++)if(t>=P.per[k].s&&t<P.per[k].e)return k;return P.per.length-1};
const played=(i,upto)=>{const g=PLAN.grid[i];if(!g)return PLAN.D;let n=0;for(let m=0;m<(upto??PLAN.D);m++)if(g[m]>=0)n++;return n};
const pinfo=(P,id)=>id=='gk'?{n:W().gk,l:'g'}:(P.pos.find(p=>p.id==id)||{n:'?',l:0});
const lineup=(P,f)=>P.pos.map(p=>`${esc(_tx(p.n))} : `+f.filter((_,k)=>P.slots[k]==p.id).map(i=>esc(nm(i))).join(', ')).join(' · ');
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const slots=pos=>{const r=[];for(const p of pos)for(let j=0;j<p.c;j++)r.push(p.id);return r};

/* ---------- barre des équipes ---------- */
function renderTeamBar(){const t=T();const ro=t.ro?`<p class="rob">${_t('f785cf9')}</p>`:'';
 $('#teambar').innerHTML=`<label class="tsel"><span>${_t('1a7daff')}</span><select id="tsel">${ST.teams.map(x=>`<option value="${esc(x.id)}"${x.id==t.id?' selected':''}>${esc(x.name||_t('645da93'))}</option>`).join('')}</select></label>
 <button class="btn sm" id="tnew">${_t('a6fbe8f')}</button><span id="syncb">${syncBadge()}</span><div id="join"></div>${ro}`;renderJoin()}
$('#teambar').addEventListener('change',e=>{if(e.target.id=='tsel'){ST.cur=e.target.value;bind();save();renderTeamBar();setTab(TAB)}});
$('#teambar').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.id=='tnew'){const t=newTeam(_t('a6fbe8f'),'m',[]);ST.teams.push(t);ST.cur=t.id;bind();save();renderTeamBar();setTab('teams');setTimeout(()=>{$('#tname')?.focus();$('#tname')?.select()},0)}});

/* ---------- préparation ---------- */
function buildCfg(){
 const m=S.mode,pos=posOf(m),F=slots(pos).length,n=Math.max(1,Math.round(+S.np[m]||1)),D=Math.round(+S.Dm[m]||0),w=W();
 if(D<n*(+S.lock+(+S.first)+1))return _t('e07a06a');
 const pres=T().players.filter(p=>p.pres&&p.name.trim());
 const kp=hasKeeper(m);
 if(kp&&!pres.some(p=>p.id==S.gk))return `${_f('cfad560',T().g=='m'?'':'e',w.gkm,w.js,w.prs)}`;
 const ids=pres.filter(p=>!kp||p.id!=S.gk).map(p=>p.id);
 if(ids.length<F)return kp?`${_f('d65e01e',F,w.js,w.gkm,w.prs,ids.length)}`:`${_f('1a5fecd',F,w.js,w.prs,ids.length)}`;
 return mkCfg({mode:m,pos,D,per:periods(D,n),ids,lvlOf,prefOf:i=>prefOf(i,m),gk:kp?S.gk:'',t0:0,init:null,gap:+S.gap,lock:+S.lock,first:+S.first,ry:+S.ry});
}
function compute(){
 const c=buildCfg(),msg=$('#msg');
 if(typeof c=='string'){msg.textContent=c;return}
 msg.textContent=_t('0721ac0');$('#go').disabled=true;
 setTimeout(()=>{
  const t=T(),r=runPlan(c,S.seed),names={},grid={};t.sample=false;usage({['preps_'+c.mode]:1});t.players.forEach(p=>names[p.id]=p.name);
  for(const i of c.ids)grid[i]=Array.from({length:c.D},(_,m)=>r.grid[i][m]??-1);
  t.plan={pid:uid('g'),mode:c.mode,pos:c.pos.map(p=>Object.assign({},p)),D:c.D,per:c.per,slots:c.slots,F:c.F,gk:c.gk,ids:c.ids.slice(),names,ev:r.ev,grid,out:{},date:S.date||today(),opp:S.opp||'',seed:S.seed,gap:c.gap,lock:c.lock,first:c.first,ry:c.ry};
  t.live=newLive();bind();pmv=0;save();setTab('plan');
 },30);
}
function fmtEditor(m){const w=W(),pos=posOf(m);
 return `<div class="fmt"><h4>${m=='indoor'?'Indoor':'Outdoor'} ${_f('f934afa',onField(m))}</h4>
 <label class="kchk"><input type="checkbox" data-keeper="${m}"${hasKeeper(m)?' checked':''}> ${_f('444a468',w.gkm,w.le,w.gkm)}</label>
 <div class="scroll"><table class="stack"><thead><tr><th>${_t('86abf0c')}</th><th>${_t('5f02383')}</th><th>${_t('e68491e')}</th><th></th></tr></thead><tbody>
 ${pos.map((p,j)=>`<tr data-fm="${m}" data-pi="${j}"><td><input type="text" data-ff="n" value="${esc(_tx(p.n))}" aria-label="${_t('02b0b86')}"></td>
  <td><select data-ff="l" aria-label="${_t('5f02383')}">${LN.map((x,l)=>`<option value="${l}"${p.l==l?' selected':''}>${x}</option>`).join('')}</select></td>
  <td><select data-ff="c" aria-label="${_t('e68491e')}">${[1,2,3].map(v=>`<option${p.c==v?' selected':''}>${v}</option>`).join('')}</select></td>
  <td>${pos.length>1?`<button class="btn sm" data-fdel>${_t('54ec24a')}</button>`:''}</td></tr>`).join('')}
 </tbody></table></div><p><button class="btn sm" data-fadd="${m}">${_t('1eaa5ff')}</button></p></div>`}
let TMODE=null;
function renderPrep(){
 const t=T(),m=S.mode,pr=posOf(m),F=slots(pr).length,n=+S.np[m]||1,D=+S.Dm[m]||0,w=W();
 const pres=t.players.filter(p=>p.pres&&p.name.trim()),named=t.players.filter(p=>p.name.trim());
 const per=D>0?periods(D,n):[];const lens=[...new Set(per.map(p=>p.e-p.s))].join((' '+_t('d5f10c9')+' '));
 const kp=hasKeeper(m),field=pres.filter(p=>!kp||p.id!=S.gk).length,Tm=field>F?(F*D/field):D;
 const opt=(v,cur,x)=>`<option value="${esc(v)}"${String(v)==String(cur)?' selected':''}>${esc(x)}</option>`;
 $('#prep').innerHTML=`<div class="prepg">
 <div class="card"><h2>${_t('acfe295')}${info('match')}</h2>
  <div class="seg" role="group" aria-label="${_t('61c12f4')}"><button data-mode="indoor" aria-pressed="${m=='indoor'}">${_f('8e4e806',onField('indoor'))}</button><button data-mode="outdoor" aria-pressed="${m=='outdoor'}">${_f('85fd922',onField('outdoor'))}</button></div>
  <div class="form">
   <label class="f">${_t('615d460')}<input type="date" id="fDate" value="${esc(S.date||today())}"></label>
   <label class="f">${_t('faab968')}<input type="text" id="fOpp" value="${esc(S.opp||'')}" placeholder="${_t('80c9997')}"></label>
   <label class="f">${_t('2f18a77')}<input type="number" id="fD" inputmode="numeric" min="8" max="120" value="${esc(S.Dm[m])}"></label>
   <label class="f">${n==2?_t('bfab14f'):_t('4ba6789')}<input type="number" id="fN" inputmode="numeric" min="1" max="6" value="${esc(S.np[m])}"></label>
   ${kp?`<label class="f">${w.gk}<select id="fGK">${opt('',S.gk,_t('718f6d2'))}${pres.map(p=>opt(p.id,S.gk,p.name)).join('')}</select></label>`:''}
   <label class="f">${_t('942a808')}<select id="fGap">${[1,2,3,4,5].map(v=>opt(v,S.gap,v+' min')).join('')}</select></label>
   <label class="f">${_t('694da16')}<select id="fFirst">${[1,2,3,4,5].map(v=>opt(v,S.first,v+' min')).join('')}</select></label>
   <label class="f">${_t('23b4614')}<select id="fLock">${[2,3,4,5].map(v=>opt(v,S.lock,v+' min')).join('')}</select></label>
   <label class="f">${_t('d4f84f4')}<select id="fRy">${opt(1,S.ry,_t('4cca3f0'))}${opt(2,S.ry,_t('45e118d'))}${opt(3,S.ry,_t('aed4fb1'))}</select></label>
  </div>
  <p class="note">${kp?`${F} ${_f('168133d',w.js,w.gkm)}`:`${F} ${_f('da5c18d',w.js,w.gkm)}`} ${_f('3dd425b',n,esc(lens))} ${field>F?`${field} ${_f('c527f42',w.js,w.prs)} <b>${Tm.toFixed(1).replace('.',',')} ${_t('b6c935d')}</b> ${_f('26e027a',t.g=='m'?'':'e')}`:field==F?_t('9e41102'):''}</p>
  <button class="btn pri" id="go">${_t('a327254')}</button>
  <p class="msg" id="msg" role="status"></p>
 </div>
 <div class="card"><div class="row between"><h2>${w.prs.charAt(0).toUpperCase()+w.prs.slice(1)} <span class="note">${_f('5194557',pres.length)} ${named.length}</span>${info('presence')}</h2><span class="row"><button class="btn sm" id="pAll">${_t('b97ae3b')}</button><button class="btn sm" id="pNone">${_t('b2ed82f')}</button></span></div>
  ${named.length?`<div class="pres">${named.map(p=>`<label class="pchip${p.pres?' on':''}"><input type="checkbox" data-pres="${esc(p.id)}"${p.pres?' checked':''}><span>${esc(p.name)}</span><small>${_t('ea261e7')} ${p.lvl}</small></label>`).join('')}</div>`:`<p class="note">${_f('bf19374',w.j)}</p>`}
  <p class="note">${_t('4fcf21c')} <button class="lnk" data-go="teams">${_t('835fb3b')}</button>.</p>
 </div></div>`;
}
function renderTeams(){
 const t=T(),w=W(),m=TMODE||S.mode,pr=posOf(m);
 const opt=(v,cur,x)=>`<option value="${esc(v)}"${String(v)==String(cur)?' selected':''}>${esc(x)}</option>`;
 const posSel=(p,j)=>{const key=m=='indoor'?'pin':'pout',cur=(p[key]||[])[j]||'';return `<select data-f="p${j}" aria-label="Poste ${j+1}">${opt('',cur,'—')}${pr.map(x=>opt(x.id,cur,_tx(x.n))).join('')}</select>`};
 $('#teams').innerHTML=`<div class="prepg">
 <div class="card"><div class="row between"><h2>${esc(t.name)} <span class="note">· ${t.players.length} ${w.js}</span>${info('players')}</h2>
  <div class="seg sm" role="group" aria-label="${_t('5730063')}"><button data-tmode="indoor" aria-pressed="${m=='indoor'}">${_t('b467c8e')}</button><button data-tmode="outdoor" aria-pressed="${m=='outdoor'}">${_t('a22b4ea')}</button></div></div>
  <div class="scroll"><table class="stack team"><thead><tr><th>${_t('7ff2037')}</th><th>${_t('058818f')}</th><th>${_t('75fc11e')}</th><th>${_t('973482d')}</th><th>${_t('291dca4')}</th><th></th></tr></thead><tbody>
  ${t.players.map(p=>`<tr data-id="${esc(p.id)}">
   <td><input type="text" data-f="name" value="${esc(p.name)}" aria-label="${_t('7ff2037')}"></td>
   <td><select data-f="lvl" aria-label="${_t('058818f')}">${[1,2,3,4].map(v=>opt(v,p.lvl,v)).join('')}</select></td>
   <td>${posSel(p,0)}</td><td>${posSel(p,1)}</td><td>${posSel(p,2)}</td>
   <td><button class="btn sm" data-del>${_t('54ec24a')}</button></td></tr>`).join('')}
  </tbody></table></div>
  ${t.players.length?'':`<p class="note">${_f('abef1d0',w.j)}</p>`}
  <p><button class="btn" id="add">${_f('307d13f',t.g=='m'?'':'e')} ${w.j}</button></p>
  <p class="note">${_t('006bed1')}</p>
 </div>
<div class="card"><h2>Briefing${info('briefEdit')}</h2>
  <div class="grid2 bf"><label class="f">Indoor<textarea data-brief="indoor" rows="7" placeholder="${_t('4ab6a12')}">${esc(t.brief.indoor)}</textarea></label>
  <label class="f">Outdoor<textarea data-brief="outdoor" rows="7" placeholder="${_t('1516310')}">${esc(t.brief.outdoor)}</textarea></label></div>
  <p class="note">${_t('05df912')}</p></div>
 <div class="card" id="tset"><h2>${_t('611023c')}${info('settings')}</h2>
  <div class="form">
   <label class="f">${_t('80c9997')}<input type="text" id="tname" value="${esc(t.name)}"></label>
   <label class="f">${_t('9092a4b')}<select id="tg">${opt('f',t.g,_t('8948dc1'))}${opt('m',t.g,_t('64147fc'))}</select></label>
  </div>
  <div class="eq">${fmtEditor('indoor')}${fmtEditor('outdoor')}</div>
  <p class="note">${_t('694bf29')}</p>
  ${shareHTML(t)}
  ${ST.teams.length>1?`<p><button class="btn sm" id="tdel">${t.cloud&&SYNC.user&&t.owner!=SYNC.user.uid?_t('e27b49d'):_t('245807a')}</button></p>`:''}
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
 if(tr&&tr.dataset.fm&&t.dataset.ff){const q=posOf(tr.dataset.fm)[+tr.dataset.pi];q[t.dataset.ff]=t.dataset.ff=='n'?(t.value.trim()||_t('86abf0c')):+t.value;touchTeam();rer();return}
 if(t.id=='tname'){team.name=t.value.trim()||_t('645da93');touchTeam();renderTeamBar();rer();return}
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
 else if(t.hasAttribute('data-del')){if(t.dataset.armed){const id=t.closest('tr').dataset.id;team.players=team.players.filter(p=>p.id!=id);if(S.gk==id)S.gk='';touchTeam();rer()}else{t.dataset.armed=1;t.textContent=_t('80a664c')}}
 else if(t.dataset.fadd){posOf(t.dataset.fadd).push({id:uid('q'),n:_t('03005c4'),l:1,c:1});touchTeam();rer()}
 else if(t.hasAttribute('data-fdel')){const tr=t.closest('tr');if(t.dataset.armed){posOf(tr.dataset.fm).splice(+tr.dataset.pi,1);touchTeam();rer()}else{t.dataset.armed=1;t.textContent=_t('80a664c')}}
 else if(t.id=='tdel'){if(t.dataset.armed){cloudRemoveTeam(team);ST.teams=ST.teams.filter(x=>x.id!=team.id);ST.cur=ST.teams[0].id;bind();save();renderTeamBar();setTab('teams')}else{t.dataset.armed=1;t.textContent=_t('f177d0b')}}
});
}

/* ---------- plan ---------- */
function rowsOf(P){const r=[[],[],[]];P.slots.forEach((id,k)=>r[pinfo(P,id).l].push(k));return [r[2],r[1],r[0]].filter(x=>x.length)}
const TOPS={1:[45],2:[30,62],3:[20,44,68]};
function mag(P,id,pos){const pi=pinfo(P,pos);return `<div class="mag"><i class="d${pi.l}"></i><span><b>${esc(nm(id))}</b><small>${esc(_tx(pi.n))}</small></span></div>`}
function pitchHTML(P,m){
 const f=Array(P.F).fill(null);for(const i of P.ids){const k=P.grid[i][m];if(k>=0)f[k]=i}
 const rows=rowsOf(P),tops=TOPS[rows.length];
 let h='<div class="pitch"><span class="arc t"></span><span class="arc b"></span>';
 rows.forEach((r,j)=>{h+=`<div class="prow" style="top:${tops[j]}%">`+r.map(k=>mag(P,f[k],P.slots[k])).join('')+'</div>'});
 h+=(P.gk?`<div class="prow" style="top:88%">${mag(P,P.gk,'gk')}</div>`:'')+'</div>';
 const bench=P.ids.filter(i=>!f.includes(i)&&(P.out[i]==null||m<P.out[i]));
 return h+`<div class="bench"><b>${_t('2bc39c3')}</b> ${bench.length?bench.map(i=>`<span class="chip">${esc(nm(i))} <small>${played(i,m)}${_t('a7caf77')}</small></span>`).join(''):`<span class="note">${_t('d310167')}</span>`}</div>`;
}
function swText(P,e){const pn=esc(_tx(pinfo(P,e.pos).n));return e.ty=='inj'
 ?`<span class="out">${_t('8e96d9f')} ${esc(nm(e.o))}</span> · <span class="in">${esc(nm(e.i))} ${_t('ed7ad1f')}</span> ${_t('094b0fe')} ${pn}`
 :`<span class="in">${esc(nm(e.i))} ${_t('ed7ad1f')}</span> ${_f('d6c69cc',pn)} <span class="out">${_t('98c4b8f')} ${esc(nm(e.o))}</span>`}
function tlHTML(P){
 const n=P.per.length;let h='<ol class="tl">';
 P.per.forEach((p,k)=>{h+=`<li class="ph">${plab(n,k)} <span class="note">${_f('89bf934',p.e-p.s)}</span></li>`;
  for(const e of P.ev){
   if(e.ty=='start'&&k==0)h+=`<li><span class="tm">0′</span><div><b>${_t('2fb998a')}</b><div class="note">${lineup(P,e.f)}</div></div></li>`;
   else if(e.ty=='break'&&e.t==p.s)h+=`<li><span class="tm">${_t('781961b')}</span><div>${e.sw.length?e.sw.map(w=>`<div><span class="in">${esc(nm(w.i))} ${_t('ed7ad1f')}</span> · <span class="out">${_t('98c4b8f')} ${esc(nm(w.o))}</span></div>`).join(''):`<div>${_t('523f218')}</div>`}<div class="note">${lineup(P,e.f)}</div></div></li>`;
   else if((e.ty=='sw'||e.ty=='inj')&&e.t>=p.s&&e.t<p.e)h+=`<li${e.ty=='inj'?' class="inj"':''}><span class="tm">${e.t-p.s}′<small>${_t('b6c935d')} ${e.t}</small></span><div>${swText(P,e)}</div></li>`;
  }});
 return h+'</ol>';
}
function rotHTML(P){
 const D=P.D,st=new Set(P.per.map(p=>p.s)),lk=new Set();P.per.forEach(p=>{for(let t=p.e-P.lock+1;t<p.e;t++)lk.add(t);for(let t=p.s;t<p.s+(P.first||1);t++)lk.add(t)});
 const n=P.per.length;
 let h=`<div class="rot" style="grid-template-columns:7.5em repeat(${D},minmax(6px,1fr)) 3.2em;min-width:${120+D*8+52}px"><div class="hd"></div>`;
 for(let m=0;m<D;m++){const k=P.per.findIndex(p=>p.s==m);h+=`<div class="hd${st.has(m)?' ps':''}${lk.has(m)?' lk':''}">${k>=0?lab(n,k):''}</div>`}
 h+=`<div class="hd tot">${_t('b25928c')}</div>`;
 const row=(i,gk)=>{let r=`<div class="nm">${esc(nm(i))}</div>`;
  for(let m=0;m<D;m++){const k=gk?-2:P.grid[i][m],pi=k>=0?pinfo(P,P.slots[k]):null,cl=k==-2?'lg':pi?'l'+pi.l:'';
   r+=`<div class="c ${cl}${st.has(m)?' ps':''}" title="${esc(nm(i))} · min ${m} · ${k==-2?W().gk:pi?esc(_tx(pi.n)):'banc'}"></div>`}
  return r+`<div class="tot">${gk?D:played(i)}′</div>`};
 if(P.gk)h+=row(P.gk,true);for(const i of P.ids)h+=row(i,false);
 return h+'</div>';
}
function renderPlan(){
 const box=$('#plan'),w=W();
 if(!PLAN){box.innerHTML=`<div class="card empty"><h2>${_t('bf8a693')}</h2><p>${_f('9884c60',w.js,w.prs)}</p></div>`;return}
 const P=PLAN,act=P.ids.filter(i=>P.out[i]==null),v=act.map(i=>played(i)),mn=Math.min(...v),mx=Math.max(...v),n=P.per.length;
 const nsw=P.ev.reduce((a,e)=>a+(e.ty=='sw'||e.ty=='inj'?1:e.ty=='break'?e.sw.length:0),0),nbr=P.ev.reduce((a,e)=>a+(e.ty=='break'?e.sw.length:0),0);
 const tot=v.reduce((a,b)=>a+b,0),exact=tot%act.length==0;
 const lines=[0,1,2].filter(l=>P.pos.some(p=>p.l==l)).map(l=>`<span><i class="d${l}"></i>${LN[l]} (${P.pos.filter(p=>p.l==l).map(p=>esc(_tx(p.n))).join(', ')})</span>`).join('');
 box.innerHTML=`
 <div class="stats">
  <div class="stat"><div class="big">${mn==mx?mn:mn+'–'+mx}′</div><div>${_f('47fb57f',w.j)}</div></div>
  <div class="stat"><div class="big">${nsw}</div><div>${_f('b6d6f66',nbr)}</div></div>
  ${P.gk?`<div class="stat"><div class="big">${P.D}′</div><div>${esc(nm(P.gk))}${_f('245d6d4',w.gkm)}</div></div>`:`<div class="stat"><div class="big">${P.F}</div><div>${w.js} ${_t('15c738b')} ${w.gkm}</div></div>`}
 </div>
 <p class="note">${P.mode=='indoor'?'Indoor':'Outdoor'} ${_f('611e676',n,[...new Set(P.per.map(p=>p.e-p.s))].join((' '+_t('d5f10c9')+' ')),act.length,w.js,P.opp?(' '+_t('8c2552c')+' ')+esc(P.opp):'')} ${mx-mn==0?_t('2f37037'):mx-mn==1&&!exact?`${_f('6dea3a1',tot,act.length,w.js)}`:`<b class="bad">${_t('9ffb8a5')}</b>`}${Object.keys(P.out).length?(' '+_t('8761213')):''}</p>
 <p class="row"><button class="btn" data-board="${P.mode}">${_t('4e95c73')}</button> <button class="btn" id="again">${_t('c48a6b9')}</button> <button class="btn" id="cpt">${_t('a8dc18b')}</button> <button class="btn" id="clr">${_t('98d74a3')}</button> <span class="note" id="cpm"></span></p>
 ${briefHTML(P)}
 <div class="grid2">
  <div class="card"><h3>${_t('78841e6')}${info('pitch')}</h3>
   <label class="f" for="pm" id="pml"></label><input type="range" id="pm" min="0" max="${P.D-1}" value="${Math.min(pmv,P.D-1)}">
   <div id="ppitch"></div></div>
  <div class="card"><h3>${_t('f88c7cb')}${info('changes')}</h3>${tlHTML(P)}</div>
 </div>
 <div class="card"><h3>${_t('36ca0aa')}${info('grid')}</h3>
  <div class="scroll">${rotHTML(P)}</div>
  <p class="legend">${lines}${P.gk?`<span><i class="dg"></i>${w.gk}</span>`:''}<span><i class="dn"></i>${_t('2bc39c3')}</span><span><i class="dl"></i>${_t('523f218')}</span></p>
 </div>`;
 drawPm();
}
function briefHTML(P){const lines=String(T().brief[P.mode]||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/,'').trim()).filter(Boolean);
 return `<div class="card brief"><h3>${_t('c9cdf6e')} ${P.mode=='indoor'?'Indoor':'Outdoor'}${info('brief')}</h3>${lines.length?`<ol class="bl">${lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:`<p class="note">${_f('a758bba',P.mode=='indoor'?'indoor':'outdoor')} <button class="lnk" data-go="teams">${_t('50a1dfa')}</button></p>`}</div>`}
function drawPm(){const P=PLAN,m=pmv,k=perOf(P,m);$('#pml').textContent=`${_f('ffcc336',m,lab(P.per.length,k),m-P.per[k].s)}`;$('#ppitch').innerHTML=pitchHTML(P,m)}
$('#plan').addEventListener('input',e=>{if(e.target.id=='pm'){pmv=+e.target.value;drawPm()}});
$('#plan').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.go){setTab(t.dataset.go);return}
 if(t.dataset.board){openBoard(t.dataset.board);return}
 if(t.id=='clr'){const s=LIVE.sheet,open=s&&!LIVE.closed&&(s.goals.length||s.them||s.pcFor||s.pcAg||s.comment);
  if(!t.dataset.armed){t.dataset.armed=1;t.classList.add('danger');t.textContent=_t('e5d0173');$('#cpm').textContent=open?(LIVE.savedId?_t('79dc974'):_t('50fe949')):_t('7a5b386');return}
  const team=T();team.plan=null;team.live=newLive();bind();pmv=0;save();setTab('prep');return}
 if(t.id=='again'){S.seed=(S.seed||1)+1;save();setTab('prep');compute()}
 if(t.id=='cpt'){const txt=planText(PLAN);try{navigator.clipboard.writeText(txt).then(()=>$('#cpm').textContent=_t('0883815'),()=>$('#cpm').textContent=_t('e5abdc4'))}catch(err){$('#cpm').textContent=_t('e5abdc4')}}
});
function planText(P){
 const n=P.per.length,clean=s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const out=[`${_f('67bb860',T().name,P.mode=='indoor'?'Indoor':'Outdoor',P.D)}${P.opp?(' '+_t('8c2552c')+' ')+P.opp:''}`,P.gk?`${W().gk} : ${nm(P.gk)}`:`${_t('c1ccf83')} ${W().gkm}`];
 P.per.forEach((p,k)=>{out.push('',plab(n,k));for(const e of P.ev){
  if(e.ty=='start'&&k==0)out.push((_t('ba58cc0')+' ')+clean(lineup(P,e.f)));
  else if(e.ty=='break'&&e.t==p.s)out.push('Pause : '+(e.sw.length?e.sw.map(w=>`${nm(w.i)} ${_f('0af9d2e',nm(w.o))}`).join(' ; '):_t('8e58d6c'))+' — '+clean(lineup(P,e.f)));
  else if((e.ty=='sw'||e.ty=='inj')&&e.t>=p.s&&e.t<p.e)out.push(`${e.t-p.s}′ : `+clean(swText(P,e)))}});
 out.push('',(_t('6ee7d25')+' ')+P.ids.map(i=>`${nm(i)} ${played(i)}′`).join(', '));
 return out.join('\n');
}

/* ---------- en direct ---------- */
const keyOf=e=>e.t+'-'+e.i;
function liveEvents(P,k){const p=P.per[k];return P.ev.filter(e=>(e.ty=='sw'||e.ty=='inj')&&e.t>p.s&&e.t<p.e)}
function renderLive(){
 const box=$('#live'),w=W();
 if(!PLAN){box.innerHTML=`<div class="card empty"><h2>${_t('bf8a693')}</h2><p>${_t('a5afe2b')}</p></div>`;return}
 const P=PLAN,n=P.per.length,k=Math.min(LIVE.k,n-1),p=P.per[k];LIVE.k=k;
 const brk=P.ev.find(e=>e.ty=='break'&&e.t==p.s);
 const opts=P.ids.filter(i=>P.out[i]==null).map(i=>`<option value="${esc(i)}">${esc(nm(i))}</option>`).join('');
 box.innerHTML=`<div class="grid2">
  <div>
   <div class="chips" role="group" aria-label="${_t('de2110b')}">${P.per.map((_,j)=>`<button class="btn sm" data-k="${j}" aria-pressed="${j==k}">${lab(n,j)}</button>`).join('')}</div>
   <div class="clock" id="lclock">00:00</div><div class="note ctr" id="lsub"></div>
   <div class="row ctr"><button class="btn pri" id="lgo">${LIVE.run?_t('781961b'):_t('f40d164')}</button><button class="btn" id="lm">−10 s</button><button class="btn" id="lp">+10 s</button><button class="btn" id="lr">${_t('ebf66e2')}</button></div>
   ${brk?`<div class="card brk"><b>${_t('35ec542')} ${lab(n,k)}</b>${brk.sw.length?brk.sw.map(x=>`<div><span class="in">${esc(nm(x.i))} ${_t('ed7ad1f')}</span> · <span class="out">${_t('98c4b8f')} ${esc(nm(x.o))}</span></div>`).join(''):`<div>${_t('523f218')}</div>`}<div class="note">${lineup(P,brk.f)}</div></div>`:''}
   <div class="next" id="lnext"><div id="lnt"></div><p class="row"><button class="btn pri" id="ldone">${_t('753ba2f')}</button><button class="btn pri" id="lnp" hidden></button></p></div>
   <div id="llist"></div>
  </div>
  <div><div id="lscore">${scoreHTML()}</div><div id="lpitch"></div>
   <details class="card"><summary>${_f('dfb3a04',T().g=='m'?'':'e')} ${w.j}</summary>
    <p class="note">${_t('701ef78')}</p>
    <p class="row"><select id="lx" aria-label="${_t('9ee76a8')}">${opts}</select><button class="btn" id="linj">${_t('0ab6ed0')}</button></p><p class="msg" id="lim"></p>
   </details></div></div>`;
 tick();
}
const set=(id,h)=>{const n=$('#'+id);if(n&&n.innerHTML!==h)n.innerHTML=h};
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function beep(){try{if(!AC)return;const t=AC.currentTime;for(const d of[0,.35]){const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.4,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.25);o.connect(g).connect(AC.destination);o.start(t+d);o.stop(t+d+.3)}}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function tick(){
 if(TAB!='live'||!PLAN||!$('#lclock'))return;
 const P=PLAN,n=P.per.length,k=LIVE.k,p=P.per[k],L=p.e-p.s;
 if(LIVE.run&&el()>=L*60){LIVE.acc=L*60;LIVE.run=false;save();$('#lgo').textContent=_t('f40d164')}
 const e=Math.min(el(),L*60),m=p.s+Math.min(L-1,Math.floor(e/60)),ended=e>=L*60;
 set('lclock',mmss(e));set('lsub',`${plab(n,k)} ${_f('9ff029d',mmss(L*60-e))} ${m-p.s+1}`);
 const evs=liveEvents(P,k),nx=evs.find(x=>!LIVE.done[keyOf(x)]);
 const card=$('#lnext');let cls='next';
 if(nx){const due=(nx.t-p.s)*60-e;
  set('lnt',`<div class="note">${due<=0?_t('aa470dd'):(_t('21f65e9')+' ')+mmss(due)} · ${nx.t-p.s}′</div><div class="who">${esc(nm(nx.i))} ${_t('ed7ad1f')}</div><div>${_f('b18ef55',esc(_tx(pinfo(P,nx.pos).n)))} ${esc(nm(nx.o))}</div>`);
  if(due<=0){cls+=' due';if(!LIVE.beeped[keyOf(nx)]){LIVE.beeped[keyOf(nx)]=1;beep()}}else if(due<=45)cls+=' soon';
  $('#ldone').hidden=false;
 }else{set('lnt',`<div class="who">${ended?(_t('ff2f190')+' ')+(n==4?_t('07d49cc'):n==2?_t('0675e5c'):_t('6fe221a')):_t('b2d6c52')}</div><div class="note">${ended?(k<n-1?_t('3c120dc'):_t('5cf4bf4')):_t('b42d39c')}</div>`);$('#ldone').hidden=true}
 if(card.className!==cls)card.className=cls;
 const np=$('#lnp');np.hidden=!(ended&&k<n-1);np.textContent=(_t('96ed708')+' ')+lab(n,k+1);
 set('llist',evs.length?`<ol class="tl">${evs.map(x=>`<li class="${LIVE.done[keyOf(x)]?'dn':x===nx?'cur':''}"><span class="tm">${x.t-p.s}′</span><div>${swText(P,x)}${LIVE.done[keyOf(x)]?` <span class="note">${_t('e782b9c')}</span>`:''}</div></li>`).join('')}</ol>`:`<p class="note">${_t('8881347')}</p>`);
 set('lpitch',pitchHTML(P,m));
}
$('#live').addEventListener('click',ev=>{const t=ev.target.closest('button');if(!t||!PLAN)return;
 if(t.dataset.goal!=null||t.dataset.x||t.dataset.gdel!=null){scoreAct(t);return}
 const P=PLAN,p=P.per[LIVE.k],L=p.e-p.s;
 if(t.dataset.k!=null){LIVE.k=+t.dataset.k;LIVE.acc=0;LIVE.run=false;save();renderLive();return}
 if(t.id=='lgo'){if(LIVE.run){LIVE.acc=el();LIVE.run=false;t.textContent=_t('f40d164')}else if(el()<L*60){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}LIVE.ts=Date.now();LIVE.run=true;t.textContent=_t('781961b')}save()}
 if(t.id=='lm'||t.id=='lp'){const v=Math.max(0,Math.min(L*60,el()+(t.id=='lp'?10:-10)));LIVE.acc=v;LIVE.ts=Date.now();save()}
 if(t.id=='lr'){LIVE.acc=0;LIVE.run=false;$('#lgo').textContent=_t('f40d164');save()}
 if(t.id=='ldone'){const nx=liveEvents(P,LIVE.k).find(x=>!LIVE.done[keyOf(x)]);if(nx){LIVE.done[keyOf(nx)]=1;save()}}
 if(t.id=='lnp'){LIVE.k++;LIVE.acc=0;LIVE.run=false;save();renderLive();return}
 if(t.id=='linj'){const x=$('#lx').value,X=p.s+Math.min(L-1,Math.floor(Math.min(el(),L*60)/60));const r=injure(x,X);if(r){$('#lim').textContent=r;return}renderLive();return}
 tick();
});
function injure(x,X){
 const P=PLAN;if(P.gk&&x==P.gk)return (_t('7fc147c')+' ')+W().gkm+(' '+_t('31dbe1a'));
 const act=P.ids.filter(i=>P.out[i]==null&&i!==x),field=Array(P.F).fill(null),pl={},bs={};
 for(const i of P.ids){let n=0,lo=-1;for(let m=0;m<X;m++)if(P.grid[i][m]>=0){n++;lo=m}pl[i]=n;bs[i]=lo>=0?lo+1:0;const k=P.grid[i][X];if(k>=0)field[k]=i}
 const kx=field.indexOf(x);let inj=null;
 if(kx>=0){const bench=act.filter(i=>!field.includes(i)).sort((a,b)=>pl[a]-pl[b]);
  if(!bench.length)return _t('d8de348');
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
 return `<div class="card score"><div class="sb"><div><span class="note">${esc(ourName())}</span><b class="sc">${s.goals.length}</b></div><span class="dash">–</span><div><span class="note">${esc(P.opp||_t('faab968'))}</span><b class="sc">${s.them}</b></div></div>
 <p><button class="btn pri big" data-goal>${_f('165d577',esc(ourName()))}</button></p>
 <div class="cnt"><span>${_t('fbe58a1')}</span><button class="btn sm" data-x="them-" aria-label="${_t('f5c21d0')}">−</button><b>${s.them}</b><button class="btn sm" data-x="them+" aria-label="${_t('ee4e4b5')}">+</button></div>
 <div class="cnt"><span>${_t('36f780f')} ${esc(ourName())}</span><button class="btn sm" data-x="pcFor-" aria-label="${_t('772dd32')}">−</button><b>${s.pcFor}</b><button class="btn sm" data-x="pcFor+" aria-label="${_t('7d32f5d')}">+</button></div>
 <div class="cnt"><span>${_t('239fe21')}</span><button class="btn sm" data-x="pcAg-" aria-label="${_t('fb6c61b')}">−</button><b>${s.pcAg}</b><button class="btn sm" data-x="pcAg+" aria-label="${_t('f35936c')}">+</button></div>
 ${s.goals.length?`<ol class="goals">${s.goals.map((g,j)=>`<li><span>${g.tm}′ · ${esc(pName(g.pid))} · ${g.type=='pc'?_t('9d5fe82'):_t('f542841')}</span><button class="btn sm" data-gdel="${j}">${_t('54ec24a')}</button></li>`).join('')}</ol>`:''}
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
function fileCardHTML(){return `<h3>${_t('082c751')}${info('file')}</h3>
 <p class="note">${_f('8bc7733',W().js)}</p>
 <p class="row"><button class="btn" id="fExp">${_t('46860c1')}</button><label class="btn file">${_t('d592cd7')}<input type="file" id="fImp" accept=".json,application/json" hidden></label><span class="note" id="fMsg"></span></p>`}
$('#season').addEventListener('change',async e=>{if(e.target.id!='fImp')return;const file=e.target.files[0];if(!file)return;
 try{const d=JSON.parse(await file.text());if(!d||d.app!='pimp-my-coach')throw 0;
  let t=ST.teams.find(x=>x.id==cid(d.team&&d.team.id));const created=!t;
  if(!t){t=newTeam(cstr(d.team&&d.team.name||_t('180eede'),60),d.team&&d.team.g,[]);t.id=cid(d.team&&d.team.id)||t.id;t.upd=0;ST.teams.push(t)}
  const added=mergeIn(t,d);ST.cur=t.id;bind();save();if(t.cloud)for(const m of added)cloudSaveMatch(t,m);
  renderTeamBar();setTab('season');$('#fMsg').textContent=created?_t('cb6751d'):_t('8747b4e')}
 catch(err){$('#fMsg').textContent=err&&err.message=='newer'?_t('f6a5afe'):_t('2038432')}});
function exportFile(){const team=T(),b=new Blob([JSON.stringify(fileData(team),null,1)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download=`pimp-my-coach-${slug(team.name)}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);$('#fMsg').textContent=_t('42078a2')}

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
 }catch(e){SYNC.status='err';SYNC.err=_t('3c99538');renderSyncUI()}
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
   if(!ST.teams.length){const t=newTeam(_t('2894212'),'f',[]);t.sample=true;ST.teams.push(t);changed=true}
  }
  if(changed){bind();try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}softRender()}
  renderSyncUI();
 },err=>{SYNC.status='err';SYNC.err=_t('98b91c3');renderSyncUI()});
}
function applyRemote(id,d){
 let t=ST.teams.find(x=>x.id==id),isNew=!t;
 if(!t){t=newTeam(String(d.name||_t('1a7daff')),d.g,[]);t.id=id;ST.teams=ST.teams.filter(x=>!(x.sample&&!x.cloud));ST.teams.push(t)}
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
  subMatches(t.id);renderSyncUI()}catch(e){t.cloud=false;SYNC.err=(_t('1fce3f6')+' ')+t.name+'.';renderSyncUI()}}
function schedPush(){if(!FB||!SYNC.user)return;const t=T();if(!t.cloud){if(firstSnap&&!t.sample&&!t.uploading){t.uploading=true;uploadTeam(t).finally(()=>{t.uploading=false})}return}clearTimeout(pushT[t.id]);pushT[t.id]=setTimeout(()=>pushTeam(t),900)}
function pushTeam(t){if(!FB||!SYNC.user||!t.cloud||t.ro||!ST.teams.includes(t))return;const f=syncFields(t),j=JSON.stringify(f);if(j===lastPush[t.id])return;
 lastPush[t.id]=j;t.upd=Date.now();const{F,db}=FB;F.updateDoc(F.doc(db,'teams',t.id),Object.assign({},f,{upd:t.upd,schema:SCHEMA,appVersion:APP_VERSION})).catch(()=>{SYNC.err=_t('573917f');renderSyncUI()})}
function cloudSaveMatch(t,m){if(!FB||!SYNC.user||!t.cloud||t.ro)return;m=Object.assign({},m,{schema:SCHEMA});const{F,db}=FB;const b=Object.assign({},m);delete b.id;F.setDoc(F.doc(db,'teams',t.id,'matches',m.id),b).catch(()=>{})}
function cloudDelMatch(t,id){if(!FB||!SYNC.user||!t.cloud||t.ro)return;if(t.owner&&t.owner!=SYNC.user.uid)return;const{F,db}=FB;F.deleteDoc(F.doc(db,'teams',t.id,'matches',id)).catch(()=>{})}
async function cloudRemoveTeam(t){if(!FB||!SYNC.user||!t.cloud)return;const{F,db}=FB,u=SYNC.user.uid;
 if(mSubs[t.id]){mSubs[t.id]();delete mSubs[t.id]}
 try{if(t.owner==u){if(t.invite)await F.deleteDoc(F.doc(db,'invites',t.invite)).catch(()=>{});for(const m of t.matches)await F.deleteDoc(F.doc(db,'teams',t.id,'matches',m.id));await F.deleteDoc(F.doc(db,'teams',t.id))}
  else await F.updateDoc(F.doc(db,'teams',t.id),{members:F.arrayRemove(u)})}catch(e){}}
function softRender(){const a=document.activeElement;if(a&&a.closest&&a.closest('main')&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;renderTeamBar();if(TAB!='live')setTab(TAB)}
const AUTHMSG={'auth/invalid-credential':_t('5174e53'),'auth/wrong-password':_t('5174e53'),'auth/user-not-found':_t('5174e53'),'auth/email-already-in-use':_t('47c0c2e'),'auth/weak-password':_t('5c877c0'),'auth/password-does-not-meet-requirements':_t('a869fdc'),'auth/invalid-email':_t('1df3c14'),'auth/network-request-failed':_t('70757bf'),'auth/too-many-requests':_t('93acf9a'),'auth/credential-already-in-use':_t('47c0c2e'),'auth/operation-not-allowed':_t('4424551'),'auth/admin-restricted-operation':_t('4424551')};
function syncBadge(){const s=SYNC.status;
 if(s=='on')return SYNC.cache?`<span class="badge off">${_t('34c8c61')}</span>`:SYNC.pending?`<span class="badge wait">${_t('cc8ad3a')}</span>`:`<span class="badge ok">${_t('ee19305')}</span>`;
 if(s=='out')return `<button class="badge btnb" data-login>${_t('c0f3fe0')}</button>`;
 if(s=='err')return `<span class="badge off">${_t('6ad153e')}</span>`;
 if(s=='nocfg')return `<span class="badge off">${_t('fda0742')}</span>`;return ''}
function shareHTML(t){return `<div id="sharebox">${shareInner(t)}</div>`}
function shareInner(t){
 if(SYNC.status=='init')return `<p class="note">${_t('6f9e6fb')}</p>`;
 if(!SYNC.user)return `<p class="note">${_t('cda06a8')}</p>`;
 if(!t.cloud)return `<p class="note">${_t('66f1336')}</p>`;
 const n=arr(t.members).length,cnt=`<p class="note">${n>1?`${n} ${_t('8939b56')}`:`${n} ${_t('5f299b4')}`}</p>`;
 if(t.owner!=SYNC.user.uid)return `<div class="share"><h4>${_t('f803411')}</h4><p class="note">${_t('08ce3d6')}</p>${cnt}</div>`;
 return `<div class="share"><h4>${_t('f803411')}</h4>
 ${t.invite?`<p class="note">${_t('3c543a7')}</p>
 <p class="row"><code class="code">${esc(t.invite)}</code><button class="btn sm" id="cpCode">${_t('cdd28e1')}</button><button class="btn sm" id="invNew">${_t('cb2c68f')}</button><button class="btn sm" id="invDel">${_t('9c67aaa')}</button><span class="note" id="cpMsg"></span></p>`
 :`<p class="note">${_t('8d14e45')}</p><p class="row"><button class="btn sm" id="invNew">${_t('19a0d12')}</button><span class="note" id="cpMsg"></span></p>`}
 ${cnt}</div>`}
function newCode(){const A='abcdefghijkmnpqrstuvwxyz23456789',b=new Uint8Array(24);crypto.getRandomValues(b);return Array.from(b,x=>A[x&31]).join('')}
async function setInvite(t,make){const{F,db}=FB;const old=t.invite;
 if(make){const code=newCode();await F.setDoc(F.doc(db,'invites',code),{team:t.id,by:SYNC.user.uid,at:Date.now()});await F.updateDoc(F.doc(db,'teams',t.id),{invite:code});t.invite=code}
 else{await F.updateDoc(F.doc(db,'teams',t.id),{invite:''});t.invite=''}
 if(old)await F.deleteDoc(F.doc(db,'invites',old)).catch(()=>{});save()}
function renderSyncUI(){const b=$('#syncb');if(b)b.innerHTML=syncBadge();renderAcct();renderJoin();const sb=$('#sharebox');if(sb){const h=shareInner(T());if(sb.dataset.h!==h){sb.dataset.h=h;sb.innerHTML=h}}}
function renderJoin(){const j=$('#join');if(!j)return;const show=SYNC.status=='on';if(j.dataset.on==String(show))return;j.dataset.on=String(show);
 j.innerHTML=show?`<details><summary>${_t('f221e2b')}</summary><p class="row"><input type="text" id="jCode" placeholder="${_t('082e761')}" aria-label="${_t('3d7313d')}" autocomplete="off" spellcheck="false"><button class="btn sm" id="jGo">${_t('3bf6499')}</button></p><p class="msg" id="jMsg"></p></details>`:''}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.login!=null){loginDialog();return}
 if(b.id=='fExp'){exportFile();return}
 if(b.id=='invNew'||b.id=='invDel'){if(!FB||!SYNC.user)return;b.disabled=true;try{await setInvite(T(),b.id=='invNew');rer()}catch(err){b.disabled=false;$('#cpMsg').textContent=_t('d5753b2')}return}
 if(b.id=='cpCode'){try{await navigator.clipboard.writeText(T().invite||'');$('#cpMsg').textContent=_t('0883815')}catch(err){$('#cpMsg').textContent=_t('6346bdf')}return}
 if(b.id=='jGo'){const code=($('#jCode').value||'').trim().toLowerCase(),m=$('#jMsg');if(!/^[a-z0-9]{20,40}$/.test(code)){m.textContent=_t('fb37acb');return}
  const{F,db}=FB;m.textContent=_t('7ab7bc5');
  try{const inv=await F.getDoc(F.doc(db,'invites',code));const tid=inv.exists()?cid((inv.data()||{}).team):'';if(!tid)throw 0;
   await F.updateDoc(F.doc(db,'teams',tid),{members:F.arrayUnion(SYNC.user.uid),join:code});ST.cur=tid;m.textContent=_t('dd559d1')}catch(err){m.textContent=_t('3bac9e1')}return}

});

/* ---------- fenêtres (modales) ---------- */
let MODAL=null;
function openModal(kind,title,body){MODAL=kind;const m=$('#modal');m.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mTitle"><div class="row between"><h3 id="mTitle">${title}</h3><button class="btn sm" data-close aria-label="${_t('5ab4ec6')}">${_t('5ab4ec6')}</button></div>${body}</div>`;m.hidden=false;document.body.classList.add('noscroll');setTimeout(()=>{const f=m.querySelector('input,.pick');f&&f.focus()},30)}
function closeModal(){const was=MODAL;MODAL=null;if(was=='login'&&WIZ==2)setTimeout(()=>wizAfterLogin(0),0);$('#modal').hidden=true;$('#modal').innerHTML='';document.body.classList.remove('noscroll')}
$('#modal').addEventListener('click',e=>{if(e.target.id=='modal'||e.target.closest('[data-close]'))closeModal()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&MODAL)closeModal()});

/* ---------- clubs, couleurs et profil ---------- */
const CLUBS=['Aalst','Amicale Anderlecht','Andenne','Anhée','Antwerp','Arcus','Argos','Arlon','Artemis','Ascalon','Baudouin','Bayard','Beerschot','Beveren','Black Bears','Blackbirds','Blue Lions','Blue Sox','Braxgata','Brugge','BUHC','Chessy','Ciney','Constantia','Daring','Deers Team','Dender','Dendermonde','Diksmuide','Dragons','Eclair','Embourg','Gantoise','Genk','Green Devils','Grez','Hannut','Herakles','Hermes','Hoegaarden','Hoekies','Huy','Indiana','Isca','Ixelles','Jaguar','Keerbergen','Knokke','Koksijde','La Louvière','Langeveld','LARA','Léopard','Léopold','Leuven','Linkebeek','Lokeren','Louvain-la-Neuve','Luxembourg','Lynx','Maasmechelen','Marche','Mechelse','Meetjesland','Merode','Mol','Namur','Neupré','Noorderkempen','Old Club','Olympia','Ombrage','Orée','Parc','Phoenix','Pingouin','Polo','Primerose','Racing','Rapid','Rasante','Red Wings','Relax','Rix','Roeselare','Rotselaar','Saint-Georges','Sapinière','Sint-Truiden','Stix','Sukkelweg','Taxandria','Tongeren','Tournai','Uccle Sport','Verviers','Victory','Vivier d’Oie','Vrijbroek','Waterloo Ducks','Wellington','Wetthra Giants','White Star','Wildcats','Woluwé','Wolvendael','Yellow Sticks','Zaid'];
const THEMES={blue:{n:_t('5f31f55'),c:'#002e56'},green:{n:_t('3c5c52d'),c:'#0b6b3a'},red:{n:_t('612cfdb'),c:'#b3121f'},yellow:{n:_t('c5638e2'),c:'#f2c200'},black:{n:_t('c34fc17'),c:'#141414'}};
ST.pref=Object.assign({club:'',theme:'blue',consent:null,welcomed:false},ST.pref||{});
let PROFILE=null,ADMIN=false;
const cleanProfile=p=>p&&typeof p=='object'?{name:cstr(p.name,60),club:cstr(p.club,60),cry:cstr(p.cry,80),theme:THEMES[p.theme]?p.theme:'blue',email:cstr(p.email,120)}:null;
const curClub=()=>((PROFILE&&PROFILE.club)||ST.pref.club||'').trim();
const CLUB_THEME={'Orée':'blue','Rasante':'green','White Star':'red','Ombrage':'yellow','Racing':'black'};
const defCry=c=>(c?c+'! ':'')+_t('edce100');
const curCry=()=>((PROFILE&&PROFILE.cry)||ST.pref.cry||'').trim();
const curTheme=()=>(PROFILE&&PROFILE.theme)||ST.pref.theme||'blue';
const ourName=()=>curClub()||_t('a2fd644');
function applyTheme(){const th=THEMES[curTheme()]?curTheme():'blue',c=curClub();
 document.documentElement.dataset.club=th;const mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.content=THEMES[th].c;
 const isOree=/^(royal\s+)?or[ée]e$/i.test(c);document.documentElement.dataset.oree=isOree?'1':'0';$('#logo').hidden=!isOree;const cb=$('#clubb');cb.hidden=isOree||!c;cb.textContent=c;
 $('#tag').textContent=curCry()||(c?`${c}${_f('0bb6847',c,c)}`:_t('e74842a'));$('#footclub').textContent=(c||'Hockey')+' · hockey'}
const clubSelect=(id,cur,cry,noCry)=>{const inList=CLUBS.includes(cur),cv=cry||defCry(cur);return `<label class="f">${noCry?_t('924a2e9'):_t('4014019')}<select id="${id}" data-cur="${esc(cur||'')}">${['',...CLUBS].map(c=>`<option value="${esc(c)}"${c==(inList?cur:'')&&(inList||!cur)?' selected':''}>${c?esc(c):_t('718f6d2')}</option>`).join('')}<option value="__other"${cur&&!inList?' selected':''}>${_t('492844b')}</option></select></label>${noCry?'':`
 <label class="f">${_t('ec0d1ac')}<input type="text" id="${id}Cry" maxlength="80" value="${esc(cv)}" data-auto="${cv==defCry(cur)?1:0}"></label>`}`};
const readClub=id=>{const s=$('#'+id),v=s.value;return v=='__other'?(CLUBS.includes(s.dataset.cur)?'':s.dataset.cur||''):v};
const readCry=id=>{const i=$('#'+id+'Cry'),v=(i&&i.value||'').trim().slice(0,80);return v||defCry(readClub(id))};
const themePick=(name,cur)=>`<fieldset class="f"><legend>${_t('4434446')}</legend><div class="swatches">${Object.entries(THEMES).map(([k,t])=>`<label class="sw"><input type="radio" name="${name}" value="${k}"${k==cur?' checked':''}><i style="background:${t.c}"></i>${esc(t.n)}</label>`).join('')}</div></fieldset>`;
const readTheme=name=>(document.querySelector(`input[name="${name}"]:checked`)||{}).value||'blue';
document.addEventListener('input',e=>{const t=e.target;if(t.id&&/Cry$/.test(t.id))t.dataset.auto='0'});
document.addEventListener('change',e=>{const t=e.target;if(t.tagName=='SELECT'&&/Club$/.test(t.id)){const c=readClub(t.id),th=CLUB_THEME[c],r=th&&document.querySelector(`input[name="${t.id.replace(/Club$/,'Th')}"][value="${th}"]`);if(r)r.checked=true;
  if(t.id=='wClub'){ST.pref.club=c;ST.pref.cry=defCry(c);if(th)ST.pref.theme=th;applyTheme()}}
 const ci=t.tagName=='SELECT'&&$('#'+t.id+'Cry');if(ci&&ci.dataset.auto=='1')ci.value=defCry(readClub(t.id))
 if(t.type=='radio'&&/^(wTh|sTh|prTh)$/.test(t.name)){document.documentElement.dataset.club=t.value}});

/* ---------- bienvenue et consentement ---------- */
/* ---------- assistant de première ouverture ---------- */
let WIZ=0,WIZP=[];
const wzHead=(n,title)=>`<p class="wzstep">${_f('60a1494',n)}</p><h3>${title}</h3>`;
const wzQuit=`<button class="btn ghost" id="wzQuit">${_t('3aee657')}</button>`;
const langPick=()=>`<div class="seg sm langs" role="group" aria-label="Langue · Language · Taal">${[['fr','FR'],['en','EN'],['nl','NL']].map(([k,l])=>`<button data-lang="${k}" aria-pressed="${LANG==k}" lang="${k}">${l}</button>`).join('')}</div>`;
function welcome(){if(ST.pref.welcomed)return;WIZ=1;
 $('#consent').innerHTML=`<div class="consent" role="dialog" aria-label="${_t('2da427c')}"><div class="row between"><div>${wzHead(1,_t('0b2b39a'))}</div>${langPick()}</div>
 <div class="form one">${clubSelect('wClub',ST.pref.club,'',true)}</div>
 <p class="note">${_t('3083279')}</p>
 <p class="note"><b>${_t('95449f5')}</b> ${_t('cae22db')}</p>
 <p class="row"><button class="btn pri" id="wYes">${_t('f8b9b80')}</button><button class="btn" id="wNo">${_t('6289715')}</button>${wzQuit}</p></div>`}
function wizAccount(){if(!FB||SYNC.user)return wizTeam();WIZ=2;
 $('#consent').innerHTML=`<div class="consent" role="dialog" aria-label="${_t('c45740b')}">${wzHead(2,_t('c6e001c'))}
 <p class="note">${_t('d7b5709')}</p>
 <p class="row"><button class="btn pri" id="wzNew">${_t('dd9f915')}</button><button class="btn" id="wzLog">${_t('fedf243')}</button><button class="btn" id="wzSkip">${_t('ef07c6d')}</button>${wzQuit}</p></div>`}
// après la connexion : attendre les équipes du compte ; s'il y en a déjà, l'assistant s'arrête
function wizAfterLogin(n){if(WIZ!=2)return;
 if(SYNC.user&&!firstSnap&&(n||0)<25){$('#consent').innerHTML=`<div class="consent"><p class="note">${_t('57fbc59')}</p></div>`;return setTimeout(()=>wizAfterLogin((n||0)+1),300)}
 if(SYNC.user&&ST.teams.some(t=>!t.sample)){wizEnd();setTab('teams');return}
 wizTeam()}
function wizTeam(){WIZ=3;const t=T(),g=t.sample?t.g:'f';
 $('#consent').innerHTML=`<div class="consent" role="dialog" aria-label="${_t('5fb0c7a')}">${wzHead(3,_t('5fb0c7a'))}
 <div class="form one"><label class="f">${_t('80c9997')}<input type="text" id="wzName" maxlength="60" placeholder="${_t('baf384c')}" value=""></label>
 <label class="f">${_t('9092a4b')}<select id="wzG"><option value="f"${g=='f'?' selected':''}>${_t('8948dc1')}</option><option value="m"${g=='m'?' selected':''}>${_t('64147fc')}</option></select></label>
 <label class="f">${_t('7dfea03')}<span class="row wzadd"><input type="text" id="wzP" maxlength="60" autocomplete="off" enterkeyhint="done"><button class="btn" id="wzAdd">${_t('87c57ed')}</button></span></label></div>
 <div id="wzList"></div>
 <p class="note">${_t('c285145')}</p>
 <p class="row"><button class="btn pri" id="wzDone">${_t('6bf1bd7')}</button>${wzQuit}</p></div>`;wizList()}
function wizList(){const l=$('#wzList');if(!l)return;
 l.innerHTML=WIZP.length?`<p class="note">${_f('7fb913b',WIZP.length)}</p><div class="wzchips">${WIZP.map((n,i)=>`<span class="wzchip">${esc(n)}<button class="wzx" data-wzdel="${i}" aria-label="Retirer ${esc(n)}">×</button></span>`).join('')}</div>`:`<p class="note">${_t('13e47ac')}</p>`}
function wizAdd(){const i=$('#wzP');if(!i)return;for(const n of i.value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean))if(WIZP.length<60&&!WIZP.includes(n))WIZP.push(n.slice(0,60));i.value='';wizList();i.focus()}
function wizSaveTeam(){wizAdd();const name=($('#wzName').value||'').trim().slice(0,60)||_t('2894212'),g=$('#wzG').value=='m'?'m':'f';
 let t=ST.teams.find(x=>x.sample&&!x.cloud&&!x.players.length);if(!t){t=newTeam(name,g,[]);ST.teams.push(t)}
 t.name=name;t.g=g;t.fmt=DEF_FMT(g);t.sample=false;t.upd=Date.now();
 t.players=WIZP.map(n=>({id:uid('p'),name:n,pres:true,lvl:2,pin:[],pout:[]}));
 ST.cur=t.id;bind();save();if(SYNC.user)uploadTeam(t);usage({})}
function wizEnd(){WIZ=0;WIZP=[];$('#consent').innerHTML='';ST.pref.welcomed=true;save();renderTeamBar();setTab(TAB)}
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='wzP'){e.preventDefault();wizAdd()}});
function privacyDialog(){openModal('priv',_t('b7e6b20'),`
 <p>${_t('9942b2c')}</p>
 <p>${_t('66f5b09')} <b>${ST.pref.consent=='yes'?_t('e4747b7'):_t('d747492')}</b>.</p>
 ${SYNC.user?'':`<div class="form">${clubSelect('sClub',ST.pref.club,ST.pref.cry)}</div>${themePick('sTh',ST.pref.theme)}`}
 <p class="row"><button class="btn pri" id="pvYes">${_t('d44eacb')}</button><button class="btn" id="pvNo">${_t('6289715')}</button>${SYNC.user?'':`<button class="btn" id="pvSave">${_t('994299b')}</button>`}</p>`)}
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
const dispName=()=>(PROFILE&&PROFILE.name)||(SYNC.user&&SYNC.user.email)||_t('b12c556');
function renderAcct(){const b=$('#acctb');if(!b)return;const s=SYNC.status;
 const h=s=='on'?`<button class="acct" id="acctBtn" aria-haspopup="menu" aria-expanded="false"><span class="av">${esc(dispName()[0].toUpperCase())}</span><span class="am">${esc(dispName())}</span></button>
  <div class="menu" id="acctMenu" role="menu" hidden><p class="note">${esc(SYNC.user.email||'')}</p>${SYNC.user.emailVerified?'':`<button role="menuitem" id="mVer">${_t('c38014f')}</button>`}<button role="menuitem" id="mProf">${_t('e96290f')}</button><button role="menuitem" id="mPw">${_t('4ad8d63')}</button><button role="menuitem" id="mContact">${_t('e8d01d7')}</button><button role="menuitem" id="mOut">${_t('ea36fa1')}</button><button role="menuitem" id="mDel">${_t('e894aea')}</button><p class="note">${_t('f3541cc')}</p></div>`
  :s=='out'?'<button class="btn sm login" data-login>Login</button>':'';
 if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}
 if(s=='on'&&MODAL=='login')closeModal();
}
async function saveUser(uid,d,merge){const{F,db}=FB,ref=F.doc(db,'users',uid);try{await F.setDoc(ref,d,merge?{merge:true}:undefined)}
 catch(e){if(!('cry' in d)||!/permission/i.test(String(e&&(e.code||e.message))))throw e;const x={...d};delete x.cry;await F.setDoc(ref,x,merge?{merge:true}:undefined)}}
function loginDialog(mode){if(!FB)return;const sign=mode=='new';
 openModal('login',sign?_t('dd9f915'):_t('a33c58f'),sign?`<form class="mform">
  <label class="f">${_t('0ddb820')}<input type="text" id="aName" maxlength="40" autocomplete="nickname"></label>
  ${clubSelect('aClub',ST.pref.club,ST.pref.cry)}${themePick('aTh',ST.pref.theme)}
  <label class="f">${_t('0d01e2e')}<input type="email" id="aMail" autocomplete="username"></label>
  <label class="f">${_t('91ed9f8')}<input type="password" id="aPw" autocomplete="new-password" minlength="10"></label></form>
  <p class="note">${_t('93fc9df')}</p>
  <p class="row"><button class="btn pri" id="aNew">${_t('2412bd1')}</button><button class="lnk" id="aToIn">${_t('9b1d893')}</button></p><p class="msg" id="aMsg" role="status"></p>`
 :`<form class="mform"><label class="f">${_t('0d01e2e')}<input type="email" id="aMail" autocomplete="username"></label><label class="f">${_t('94e2f3e')}<input type="password" id="aPw" autocomplete="current-password"></label></form>
  <p class="row"><button class="btn pri" id="aIn">${_t('fedf243')}</button><button class="lnk" id="aReset">${_t('806ef9d')}</button></p>
  <p>${_t('91e00b1')} <button class="lnk" id="aToNew">${_t('dd9f915')}</button></p><p class="msg" id="aMsg" role="status"></p>
  <p class="note">${_t('3cf33d3')}</p>`)}
function profileDialog(first){const p=PROFILE||{};openModal('prof',first?_t('313bcf5'):_t('faa6d32'),`<form class="mform">
 <label class="f">${_t('cb18c99')}<input type="text" id="prName" maxlength="40" value="${esc(p.name||'')}"></label>${clubSelect('prClub',p.club||ST.pref.club,p.cry||ST.pref.cry)}${themePick('prTh',p.theme||ST.pref.theme)}</form>
 <p class="row"><button class="btn pri" id="prSave">${_t('f7c8bcd')}</button></p><p class="msg" id="prMsg" role="status"></p>
`)}
function pwDialog(){openModal('pw',_t('4ad8d63'),`<form class="mform"><label class="f">${_t('f924297')}<input type="password" id="pCur" autocomplete="current-password"></label><label class="f">${_t('3a71382')}<input type="password" id="pNew" autocomplete="new-password" minlength="10"></label><label class="f">${_t('165e58d')}<input type="password" id="pNew2" autocomplete="new-password" minlength="10"></label></form>
 <p class="row"><button class="btn pri" id="pGo">${_t('f7c8bcd')}</button></p><p class="msg" id="pMsg" role="status"></p>`)}
function deleteDialog(){const u=SYNC.user,own=ST.teams.filter(t=>t.cloud&&t.owner==u.uid),joined=ST.teams.filter(t=>t.cloud&&t.owner!=u.uid);
 openModal('del',_t('e894aea'),`<p><b>${_t('3b99285')}</b> ${_t('014f74f')}</p>
 <ul>${own.length?`<li>${_t('1983ee9')} ${own.map(t=>'<b>'+esc(t.name)+'</b>').join(', ')}.</li>`:''}
 ${joined.length?`<li>${_f('dd53071',joined.map(t=>esc(t.name)).join(', '))}</li>`:''}
 <li>${_t('6dbe1db')}</li></ul>
 <p class="note">${_t('718b4a2')}</p>
 <form class="mform"><label class="f">${_t('94e2f3e')}<input type="password" id="dPw" autocomplete="current-password"></label>
 <label class="f">${_t('9d175b7')}<input type="text" id="dTxt" autocomplete="off"></label></form>
 <p class="row"><button class="btn danger" id="dGo">${_t('e0aee10')}</button><button class="btn" data-close>${_t('49ba329')}</button></p><p class="msg" id="dMsg" role="status"></p>`)}
function contactDialog(){const p=PROFILE||{};openModal('contact',_t('e8d01d7'),`<form class="mform">
 <label class="f">${_t('d774228')}<select id="cType"><option value="bug">${_t('8ca8449')}</option><option value="upgrade">${_t('5cf7bcc')}</option><option value="other">${_t('43dacf9')}</option></select></label>
 <label class="f">${_t('68f4145')}<textarea id="cText" rows="6" maxlength="4000" placeholder="${_t('0a8142d')}"></textarea></label>
 <label class="f">${_t('e7bdc8f')}<input type="email" id="cMail" value="${esc((SYNC.user&&SYNC.user.email)||'')}"></label></form>
 <p class="note">${_f('46eaded',esc(APP_VERSION))}</p>
 <p class="row"><button class="btn pri" id="cGo">${_t('e9ce243')}</button></p><p class="msg" id="cMsg" role="status"></p>`)}
async function purgeAndReload(){stopSubs();ST.teams=ST.teams.filter(t=>!t.cloud);if(!ST.teams.length){const t=newTeam(_t('2894212'),'f',[]);t.sample=true;ST.teams.push(t)}ST.cur=ST.teams[0].id;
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
 try{const a=await F.getDoc(F.doc(db,'config','admin'));if(!a.exists())ADMIN_WHY=_t('9efd827');else{const ids=arr((a.data()||{}).uids).map(x=>String(x).trim());ADMIN=ids.includes(u.uid);if(!ADMIN)ADMIN_WHY=_t('2e31924')}}
 catch(e){ADMIN_WHY=_t('0899aee')}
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
 if(b.dataset.lang){if(b.dataset.lang!=LANG)setLang(b.dataset.lang);return}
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
 if(!FB){if(b.id=='cGo')$('#cMsg').textContent=_t('593ebe5');return}
 const{Au,auth,F,db}=FB;
 if(b.id=='acctBtn'){const open=menu.hidden;menu.hidden=!open;b.setAttribute('aria-expanded',String(open));return}
 if(b.id=='aToNew'){loginDialog('new');return}
 if(b.id=='aToIn'){loginDialog('in');return}
 if(b.id=='mVer'){try{await Au.sendEmailVerification(auth.currentUser);b.textContent=_t('1b0d7c7')}catch(err){b.textContent=_t('60f3618')}return}
 if(b.id=='mOut'){if(SYNC.pending&&!b.dataset.armed){b.dataset.armed=1;b.textContent=_t('6a7e3f1');return}menu.hidden=true;await purgeAndReload();return}
 if(b.id=='mPw'){menu.hidden=true;pwDialog();return}
 if(b.id=='mProf'){menu.hidden=true;profileDialog(false);return}
 if(b.id=='mDel'){menu.hidden=true;deleteDialog();return}
 if(b.id=='prSave'){const name=($('#prName').value||'').trim(),club=readClub('prClub'),cry=readCry('prClub'),theme=readTheme('prTh'),m=$('#prMsg');
  if(!name){m.textContent=_t('d0f47ab');return}
  try{const u=SYNC.user;await saveUser(u.uid,{name,club,cry,theme,email:u.email||'',updated:Date.now()},true);PROFILE={name,club,cry,theme,email:u.email||''};ST.pref.club=club;ST.pref.cry=cry;ST.pref.theme=theme;save();applyTheme();renderAcct();closeModal()}
  catch(err){m.textContent=_t('cd01c1d')}return}
 if(b.id=='aIn'||b.id=='aReset'){const mail=($('#aMail').value||'').trim(),pw=$('#aPw').value||'',m=$('#aMsg');
  try{if(b.id=='aReset'){if(!mail){m.textContent=_t('9c7578f');return}await Au.sendPasswordResetEmail(auth,mail);m.textContent=_t('772eb75');return}
   if(!mail||!pw){m.textContent=_t('36e9352');return}
   m.textContent=_t('807c202');const prev=auth.currentUser&&auth.currentUser.isAnonymous?auth.currentUser.uid:null;
   const r=await Au.signInWithEmailAndPassword(auth,mail,pw);
   if(prev&&r.user.uid!=prev)F.setDoc(F.doc(db,'usage',r.user.uid),{anonIds:F.arrayUnion(prev)},{merge:true}).catch(()=>{})}
  catch(err){m.textContent=AUTHMSG[err&&err.code]||_t('ad8beb5')}return}
 if(b.id=='aNew'){const name=($('#aName').value||'').trim(),club=readClub('aClub'),cry=readCry('aClub'),theme=readTheme('aTh'),mail=($('#aMail').value||'').trim(),pw=$('#aPw').value||'',m=$('#aMsg');
  if(!name){m.textContent=_t('d0f47ab');return}if(!mail){m.textContent=_t('67c8058');return}if(pw.length<10){m.textContent=_t('adfdf97');return}
  try{m.textContent=_t('0b3738a');let user;const cur=auth.currentUser,wasAnon=!!(cur&&cur.isAnonymous);
   if(wasAnon){const r=await Au.linkWithCredential(cur,Au.EmailAuthProvider.credential(mail,pw));user=r.user}
   else{const r=await Au.createUserWithEmailAndPassword(auth,mail,pw);user=r.user}
   await saveUser(user.uid,{name,club,cry,theme,email:mail,created:Date.now(),updated:Date.now()});
   PROFILE={name,club,cry,theme,email:mail};ST.pref.club=club;ST.pref.cry=cry;ST.pref.theme=theme;save();
   try{await Au.sendEmailVerification(user)}catch(e){}
   if(wasAnon)onUser(auth.currentUser||user);else{applyTheme();renderAcct()}
   usage({});closeModal()}
  catch(err){m.textContent=AUTHMSG[err&&err.code]||(err&&err.code=='auth/credential-already-in-use'?_t('47c0c2e'):_t('6707c4e'))}return}
 if(b.id=='pGo'){const cur=$('#pCur').value,n1=$('#pNew').value,n2=$('#pNew2').value,m=$('#pMsg');
  if(!cur){m.textContent=_t('55322e3');return}if(n1.length<10){m.textContent=_t('a13b770');return}if(n1!==n2){m.textContent=_t('5a0e638');return}
  try{m.textContent=_t('e7d5f23');const u=auth.currentUser;await Au.reauthenticateWithCredential(u,Au.EmailAuthProvider.credential(u.email,cur));await Au.updatePassword(u,n1);
   $('.mbox').innerHTML=`<h3>${_t('bbc897b')}</h3><p>${_t('f348d5d')}</p><p><button class="btn pri" data-close>${_t('5ab4ec6')}</button></p>`}
  catch(err){m.textContent=err&&(err.code=='auth/invalid-credential'||err.code=='auth/wrong-password')?_t('6667da5'):AUTHMSG[err&&err.code]||_t('4be6861')}return}
 if(b.id=='dGo'){const pw=$('#dPw').value,txt=($('#dTxt').value||'').trim(),m=$('#dMsg');
  if(txt!=='SUPPRIMER'){m.textContent=_t('d840556');return}if(!pw){m.textContent=_t('e4a9153');return}
  b.disabled=true;m.textContent=_t('949a5b1');
  try{const u=auth.currentUser;await Au.reauthenticateWithCredential(u,Au.EmailAuthProvider.credential(u.email,pw));
   for(const t of ST.teams.filter(t=>t.cloud))await cloudRemoveTeam(t);
   await F.deleteDoc(F.doc(db,'usage',u.uid)).catch(()=>{});await F.deleteDoc(F.doc(db,'users',u.uid)).catch(()=>{});
   await Au.deleteUser(u);$('.mbox').innerHTML=`<h3>${_t('cf44cee')}</h3><p>${_t('33fd9d4')}</p>`;setTimeout(purgeAndReload,1500)}
  catch(err){b.disabled=false;m.textContent=err&&(err.code=='auth/invalid-credential'||err.code=='auth/wrong-password')?_t('c4b8638'):_t('0ea7d73')}return}
 if(b.id=='cGo'){const text=($('#cText').value||'').trim(),type=$('#cType').value,mail=($('#cMail').value||'').trim().slice(0,120),m=$('#cMsg');
  if(text.length<5){m.textContent=_t('6f3d64d');return}
  b.disabled=true;m.textContent=_t('a625611');
  try{if(!auth.currentUser)await Au.signInAnonymously(auth);const u=auth.currentUser;
   await F.addDoc(F.collection(db,'messages'),{uid:u.uid,name:cstr(PROFILE&&PROFILE.name,60),email:mail,club:cstr(curClub(),60),type:['bug','upgrade','other'].includes(type)?type:'other',text:text.slice(0,4000),version:APP_VERSION,device:devType(),at:Date.now(),status:'new'});
   $('.mbox').innerHTML=`<h3>${_t('3414873')}</h3><p>${_t('11edd75')}</p><p><button class="btn pri" data-close>${_t('5ab4ec6')}</button></p>`}
  catch(err){b.disabled=false;m.textContent=_t('f98d214')}return}
});

/* ---------- ressources ---------- */
let RMODE=null;
const RES={
 indoor:[
  {k:'board',t:_t('4e95c73'),d:_t('5f7f1e1')},
  {u:{fr:'https://hockey.be/wp-content/uploads/2024/11/BEL-Indoor-Rules-FR.pdf',nl:'https://hockey.be/wp-content/uploads/2025/01/BEL-Indoor-Rules-NL.pdf',en:'https://www.fih.hockey/about-fih/official-documents/rules-of-hockey'},t:_t('7d96ad7'),d:_t('456fb37')},
  {fro:1,u:'https://www.youtube.com/watch?v=l7SNb1FD3BA',t:_t('962d259'),d:_t('3be5760')},
  {fro:1,u:'https://www.youtube.com/watch?v=F3xw1UN-pLM&t=127s',t:_t('4da3c43'),d:_t('5d6f9e1')},
  {fro:1,u:'docs/start-2-coach-lfh.pdf',t:'Start 2 Coach',d:_t('86f71b5')}],
 outdoor:[
  {k:'board',t:_t('4e95c73'),d:_t('5f7f1e1')},
  {u:{fr:'https://hockey.be/wp-content/uploads/2025/12/RS-LFH-2025-2026.pdf',nl:'https://hockey.be/wp-content/uploads/2025/09/SR-HV-25-26.pdf',en:'https://www.fih.hockey/about-fih/official-documents/rules-of-hockey'},t:_t('7d96ad7'),d:_t('e8eec86')},
  {fro:1,u:'https://www.youtube.com/watch?v=RXssykP8wOY&t=13s',t:_t('aa1b007'),d:_t('3be5760')},
  {fro:1,u:'docs/start-2-coach-lfh.pdf',t:'Start 2 Coach',d:_t('86f71b5')}]};
function renderResources(){const m=RMODE||S.mode;
 $('#resources').innerHTML=`<div class="card"><div class="row between"><h2>${_t('926ac9d')}${info('resources')}</h2>
 <div class="seg sm" role="group" aria-label="${_t('2ee8a62')}"><button data-rmode="indoor" aria-pressed="${m=='indoor'}">Indoor</button><button data-rmode="outdoor" aria-pressed="${m=='outdoor'}">Outdoor</button></div></div>
 <div class="rgrid">${RES[m].map(r=>r.k?`<button class="rcard" data-board="${m}"><b>${esc(r.t)}</b><span>${esc(r.d)}</span></button>`
  :`<a class="rcard" href="${esc(typeof r.u=='string'?r.u:r.u[LANG]||r.u.fr)}" target="_blank" rel="noopener"${r.fro&&LANG!='fr'?' hreflang="fr"':''}><b>${esc(r.t)}${r.fro&&LANG!='fr'?' (FR)':''} <span aria-hidden="true">↗</span></b><span>${esc(r.d)}</span></a>`).join('')}</div>
 <p class="note">${_t('2f78346')}</p></div>`}
$('#resources').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.rmode){RMODE=b.dataset.rmode;renderResources()}
 else if(b.dataset.board)openBoard(b.dataset.board)});

/* ---------- tableau noir ---------- */
const BOARD={};let BD=null;
function boardInit(m){const pos=posOf(m),sl=slots(pos),rows=[[],[],[]];sl.forEach((id,k)=>rows[(pos.find(p=>p.id==id)||{l:1}).l].push(k));
 const ys={2:.58,1:.71,0:.84},ab=n=>{const s=String(n||'?').replace(/[^A-Za-zÀ-ÿ]/g,'');return s.length<=4?s:s.slice(0,3)};const us=[];
 [2,1,0].forEach(l=>rows[l].forEach((k,j,a)=>{const p=pos.find(q=>q.id==sl[k]);us.push({x:(j+1)/(a.length+1),y:ys[l],lab:ab(p&&_tx(p.n)),full:p?p.n:''})}));
 if(hasKeeper(m))us.push({x:.5,y:.95,lab:'G',full:W().gk});
 const them=us.map(p=>({x:1-p.x,y:1-p.y,lab:'',gk:p.lab=='G',full:p.full?'Adversaire · '+p.full:_t('faab968')}));
 return{us,them,ball:{x:.5,y:.5},strokes:[],showThem:true}}
function pitchSVG(m,hz){const L='rgba(255,255,255,.85)';const ind=m=='indoor';
 return `<svg viewBox="${hz?'0 0 160 100':'0 0 100 160'}" preserveAspectRatio="none" aria-hidden="true"><g${hz?' transform="matrix(0 1 -1 0 160 0)"':''}><rect x="2" y="2" width="96" height="156" fill="none" stroke="${L}" stroke-width=".6"/>
 <line x1="2" y1="80" x2="98" y2="80" stroke="${L}" stroke-width=".5"/>${ind?'':`<line x1="2" y1="42" x2="98" y2="42" stroke="${L}" stroke-width=".4" stroke-dasharray="2 1.5"/><line x1="2" y1="118" x2="98" y2="118" stroke="${L}" stroke-width=".4" stroke-dasharray="2 1.5"/>`}
 <path d="M${ind?22:18} 2 A ${ind?28:32} ${ind?28:32} 0 0 0 ${ind?78:82} 2" fill="none" stroke="${L}" stroke-width=".6"/><path d="M${ind?22:18} 158 A ${ind?28:32} ${ind?28:32} 0 0 1 ${ind?78:82} 158" fill="none" stroke="${L}" stroke-width=".6"/>
 <rect x="44" y="0" width="12" height="2" fill="${L}"/><rect x="44" y="158" width="12" height="2" fill="${L}"/><circle cx="50" cy="${ind?14:20}" r=".7" fill="${L}"/><circle cx="50" cy="${ind?146:140}" r=".7" fill="${L}"/></g></svg>`}
const bkey=m=>m+'|'+T().id+'|'+JSON.stringify(posOf(m))+hasKeeper(m);
function openBoard(m){const k=bkey(m);if(!BOARD[k])BOARD[k]=boardInit(m);BD={m,k,st:BOARD[k],mode:'move'};
 const ov=$('#board');ov.innerHTML=`<div class="bbar"><b>${_t('ec64786')} ${m=='indoor'?'Indoor':'Outdoor'}</b>
 <div class="seg sm" role="group" aria-label="${_t('dc2bfd0')}"><button data-bt="move" aria-pressed="true">${_t('0c0bf59')}</button><button data-bt="draw" aria-pressed="false">${_t('b899438')}</button></div>
 <button class="btn sm" id="bClr">${_t('97bcf36')}</button><button class="btn sm" id="bThem" aria-pressed="${BD.st.showThem}">${_t('f2d003f')}</button><button class="btn sm" id="bReset">${_t('25b07c8')}</button><button class="btn sm pri" id="bClose">${_t('5ab4ec6')}</button></div>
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
function tkIcon(p){const n=String(p.full||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),k=p.gk||p.lab=='G'?'gk':/elephant|olifant/.test(n)?'ele':/lion|leeuw/.test(n)?'lion':/etoile|\bstar|\bster\b/.test(n)?'star':'';return k?`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${TKI[k]}</svg>`:''}
function drawTokens(){const st=BD.st,tok=(p,cls,i,grp)=>{const s=toScr(p),ic=tkIcon(p);if(ic)cls+=' ic';if(p.gk||p.lab=='G')cls+=' gk';return `<div class="tok ${cls}" role="button" tabindex="0" aria-label="${esc(_tx(p.full)||_t('854d0e2'))}" data-g="${grp}" data-i="${i}" style="left:${s.x*100}%;top:${s.y*100}%">${ic||esc(p.lab)}</div>`};
 $('#btok').innerHTML=st.us.map((p,i)=>tok(p,'us',i,'us')).join('')+(st.showThem?st.them.map((p,i)=>tok(p,'them',i,'them')).join(''):'')+
  (b=>`<div class="tok ball" role="button" tabindex="0" aria-label="${_t('f0b7f59')}" data-g="ball" data-i="0" style="left:${b.x*100}%;top:${b.y*100}%"></div>`)(toScr(st.ball))}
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
const fdt=ts=>{const n=Number(ts);if(!n)return '—';const d=new Date(n);return d.toLocaleDateString(LOC)+' '+d.toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'})};
async function loadAdmin(){const{F,db}=FB;ADM={loading:true};renderAdmin();
 try{const[us,pr,ms]=await Promise.all([F.getDocs(F.collection(db,'usage')),F.getDocs(F.collection(db,'users')),F.getDocs(F.collection(db,'messages'))]);
  const prof={};pr.docs.forEach(d=>prof[d.id]=cleanProfile(d.data())||{});
  const rows={},merged=new Set();
  us.docs.forEach(d=>{const x=d.data()||{};rows[d.id]=Object.assign({uid:d.id},x);arr(x.anonIds).forEach(a=>merged.add(String(a)))});
  for(const a of merged)if(rows[a]){const from=rows[a];for(const id in rows){const r=rows[id];if(arr(r.anonIds).includes(a)){for(const k of['opens','preps_indoor','preps_outdoor','matches_indoor','matches_outdoor'])r[k]=num(r[k])+num(from[k]);r.firstSeen=Math.min(num(r.firstSeen)||Infinity,num(from.firstSeen)||Infinity)}}delete rows[a]}
  for(const id in prof)if(!rows[id])rows[id]={uid:id,registered:true};
  ADM={users:Object.values(rows).map(r=>Object.assign(r,{p:prof[r.uid]||null})).sort((a,b)=>num(b.lastSeen)-num(a.lastSeen)),
   msgs:ms.docs.map(d=>Object.assign({id:d.id},d.data()||{})).sort((a,b)=>num(b.at)-num(a.at))}}
 catch(e){ADM={err:_t('4e8389b')}}
 renderAdmin()}
function adminCSV(){const h=[_t('7ff2037'),'E-mail',_t('4014019'),_t('659499f'),_t('f20026f'),_t('0ecc5bc'),_t('aebbbb4'),_t('39ba91a'),_t('44b92da'),_t('b5d0ae6'),_t('812f85f'),_t('4c3a461'),_t('43a534e'),_t('e92b171'),_t('2da600b'),_t('8215b72')];
 const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 return [h.map(q).join(';'),...ADM.users.map(u=>[u.p&&u.p.name,u.p&&u.p.email,u.p&&u.p.club,u.registered?_t('df536ab'):_t('cd3e94c'),fdt(u.firstSeen),fdt(u.lastSeen),num(u.opens),num(u.teams),num(u.teamsIndoor),num(u.teamsOutdoor),num(u.preps_indoor),num(u.preps_outdoor),num(u.matches_indoor),num(u.matches_outdoor),u.version,u.device].map(q).join(';'))].join('\n')}
function renderAdmin(){const box=$('#admin');if(!ADMIN){box.innerHTML=`<div class="card empty"><h2>${_t('644ed4e')}</h2><p>${_t('9293b59')}</p></div>`;return}
 if(!ADM||ADM.loading){box.innerHTML=`<div class="card"><p class="note">${_t('160bf41')}</p></div>`;return}
 if(ADM.err){box.innerHTML=`<div class="card"><p class="msg">${esc(ADM.err)}</p><p><button class="btn" id="admRe">${_t('895d416')}</button></p></div>`;return}
 const U=ADM.users,reg=U.filter(u=>u.registered),anon=U.filter(u=>!u.registered),S=k=>U.reduce((a,u)=>a+num(u[k]),0),newMsg=ADM.msgs.filter(m=>m.status!='done').length;
 const c=(v)=>`<td class="r">${num(v)}</td>`;
 box.innerHTML=`<div class="stats"><div class="stat"><div class="big">${reg.length}</div><div>${_t('c979bcc')}</div></div><div class="stat"><div class="big">${anon.length}</div><div>${_t('b8c750a')}</div></div>
 <div class="stat"><div class="big">${S('preps_indoor')+S('preps_outdoor')}</div><div>${_f('dc2dc80',S('preps_indoor'),S('preps_outdoor'))}</div></div><div class="stat"><div class="big">${newMsg}</div><div>${newMsg>1?_t('0b15b24'):_t('8dc5bcc')}</div></div></div>
 <p class="row"><button class="btn" id="admRe">${_t('9d3b2a7')}</button><button class="btn" id="admCsv">${_t('2364d6d')}</button><span class="note" id="admMsg"></span></p>
 <div class="card adm"><h3>${_t('c661b3b')}</h3><div class="scroll"><table><thead><tr><th>${_t('7ff2037')}</th><th>${_t('0d01e2e')}</th><th>${_t('4014019')}</th><th>${_t('659499f')}</th><th>${_t('0ecc5bc')}</th><th>${_t('f20026f')}</th><th class="r">${_t('aebbbb4')}</th><th class="r">${_t('20556b4')}</th><th class="r">${_t('3d79095')}</th><th class="r">${_t('a802341')}</th><th class="r">${_t('43a534e')}</th><th class="r">${_t('e92b171')}</th><th>${_t('2da600b')}</th><th>${_t('8215b72')}</th></tr></thead><tbody>
 ${U.map(u=>`<tr><td>${esc(u.p&&u.p.name||'—')}</td><td>${esc(u.p&&u.p.email||'—')}</td><td>${esc(u.p&&u.p.club||'—')}</td><td>${u.registered?_t('df536ab'):_t('cd3e94c')}</td><td>${fdt(u.lastSeen)}</td><td>${fdt(u.firstSeen)}</td>${c(u.opens)}<td class="r">${num(u.teams)} (${num(u.teamsIndoor)}/${num(u.teamsOutdoor)})</td>${c(u.preps_indoor)}${c(u.preps_outdoor)}${c(u.matches_indoor)}${c(u.matches_outdoor)}<td>${esc(cstr(u.version,30))}</td><td>${esc(cstr(u.device,20))}</td></tr>`).join('')||`<tr><td colspan="14">${_t('dc33364')}</td></tr>`}
 </tbody></table></div><p class="note">${_t('d6f0f2f')}</p></div>
 <div class="card adm"><h3>${_t('f1702b4')}</h3>${ADM.msgs.length?`<div class="scroll"><table><thead><tr><th>${_t('eb9a4bc')}</th><th>${_t('6b98c9b')}</th><th>${_t('d774228')}</th><th>${_t('68f4145')}</th><th>${_t('2da600b')}</th><th>${_t('659499f')}</th><th></th></tr></thead><tbody>
 ${ADM.msgs.map(m=>`<tr><td>${fdt(m.at)}</td><td>${esc(cstr(m.name,60)||'—')}<br><span class="note">${esc(cstr(m.email,120)||_t('d50940a'))}${m.club?' · '+esc(cstr(m.club,60)):''}</span></td><td>${({bug:_t('271befc'),upgrade:_t('2bad69c')})[m.type]||_t('43dacf9')}</td><td class="msgt">${esc(cstr(m.text,4000))}</td><td>${esc(cstr(m.version,30))}<br><span class="note">${esc(cstr(m.device,20))}</span></td><td>${m.status=='done'?_t('5538ec7'):_t('cafe5f1')}</td>
  <td>${m.status=='done'?'':`<button class="btn sm" data-mdone="${esc(m.id)}">${_t('da32a16')}</button>`} <button class="btn sm" data-mrm="${esc(m.id)}">${_t('1acfc1c')}</button></td></tr>`).join('')}</tbody></table></div>`:`<p class="note">${_t('16a69f9')}</p>`}</div>`}
$('#admin').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!FB||!ADMIN)return;const{F,db}=FB;
 if(b.id=='admRe'){loadAdmin();return}
 if(b.id=='admCsv'){try{await navigator.clipboard.writeText(adminCSV());$('#admMsg').textContent=_t('8116f8c')}catch(err){$('#admMsg').textContent=_t('e5abdc4')}return}
 if(b.dataset.mdone){try{await F.updateDoc(F.doc(db,'messages',b.dataset.mdone),{status:'done'});const m=ADM.msgs.find(x=>x.id==b.dataset.mdone);if(m)m.status='done';renderAdmin()}catch(err){}return}
 if(b.dataset.mrm){if(!b.dataset.armed){b.dataset.armed=1;b.textContent=_t('80a664c');return}try{await F.deleteDoc(F.doc(db,'messages',b.dataset.mrm));ADM.msgs=ADM.msgs.filter(x=>x.id!=b.dataset.mrm);renderAdmin()}catch(err){}}});

/* ---------- fenêtre « But » ---------- */
let GPICK=null;
function goalDialog(){const P=PLAN,w=W(),m=Math.max(0,curMin()-1),on=new Set();for(const i of P.ids)if(P.grid[i][m]>=0)on.add(i);
 const field=P.ids.filter(i=>on.has(i)),bench=P.ids.filter(i=>!on.has(i)&&(P.out[i]==null||m<P.out[i]));
 GPICK=null;const btn=i=>`<button class="pick" data-pick="${esc(i)}" aria-pressed="false">${esc(pName(i))}</button>`;
 openModal('goal',`${_f('3d39967',esc(ourName()),curMin())}`,`<p>${_t('02571ad')}</p>
 <h4>${_t('78841e6')}</h4><div class="picks">${field.map(btn).join('')}${P.gk?btn(P.gk):''}</div>
 ${bench.length?`<h4>${_t('7e0645c')}</h4><div class="picks">${bench.map(btn).join('')}</div>`:''}
 <div class="picks"><button class="pick" data-pick="" aria-pressed="false">${w.un}</button></div>
 <p class="note" id="gSel">${_f('a69dbef',T().g=='m'?_t('01f6c75'):_t('561736a'))}</p>
 <div class="gok"><button class="btn pri" data-gtype="pc" disabled>${_t('9f38fac')}</button><button class="btn pri" data-gtype="jeu" disabled>${_t('5ffae63')}</button></div>`)}
$('#modal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||MODAL!='goal')return;
 if(b.dataset.pick!=null){GPICK=b.dataset.pick;for(const x of document.querySelectorAll('#modal .pick'))x.setAttribute('aria-pressed',String(x===b));
  for(const x of document.querySelectorAll('#modal [data-gtype]'))x.disabled=false;$('#gSel').textContent=pName(GPICK)+(' '+_t('51fe6dc'));return}
 if(b.dataset.gtype&&GPICK!=null){const s=sheet();s.goals.push({pid:GPICK,type:b.dataset.gtype,tm:curMin()});s.goals.sort((x,y)=>x.tm-y.tm);LIVE.lastScorer=GPICK;save();closeModal();$('#lscore').innerHTML=scoreHTML()}
});

/* ---------- bulles d'information ---------- */
const info=k=>`<button class="ib" data-info="${k}" aria-label="${_t('0eb5ed5')}">i</button>`;
function infoText(k){const w=W(),j=w.js,gk=w.gkm;return({
 players:[(_t('7985fe5')+' ')+j,`${_t('a982364')}`],
 briefEdit:['Briefing',`${_t('ef452d8')}`],
 settings:[_t('611023c'),`${_f('76c5dab',gk,j)}`],
 match:[_t('acfe295'),`${_f('b0b424d',gk,j)}`],
 presence:[`${w.prs.charAt(0).toUpperCase()+w.prs.slice(1)}`,`${_f('7854c80',j,w.prs,w.e,j,w.e)}`],
 brief:['Briefing',`${_f('26981d1',j)}`],
 pitch:[_t('78841e6'),`${_t('2d94513')}`],
 changes:[_t('d5b46ed'),`${_f('fb30790',w.le,w.j,w.cel)}`],
 grid:[_t('36ca0aa'),`${_f('26421f7',w.j)}`],
 sheet:[_t('6d0d576'),`${_t('39d8219')}`],
 file:[_t('082c751'),`${_f('74dba0d',j)}`],
 season:[_t('32ee037'),`${_t('7c308f8')}`],
 scorers:[w.bu,`${_f('38b6483',w.j,w.le,w.j,gk)}`],
 minutes:[_t('b90b7d2'),`${_f('58dce53',j,gk,w.le,w.j,gk)}`],
 opp:[_t('004efe4'),`${_t('81b3062')}`],
 resources:[_t('926ac9d'),`${_t('8111803')}`],
 matches:[_t('85116ed'),`${_t('8864bea')}`]
 })[k]||[_t('0eb5ed5'),'']}
document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b)return;e.preventDefault();const[t,x]=infoText(b.dataset.info);openModal('info',esc(t),`<p class="itext">${esc(x)}</p><p><button class="btn pri" data-close>${_t('2cf4d86')}</button></p>`)});

/* ---------- historique : rouvrir et modifier un match ---------- */
let EDIT=null;
const canDel=()=>{const t=T();return !(t.cloud&&SYNC.user&&t.owner&&t.owner!=SYNC.user.uid)};
function editMatch(id){const m=T().matches.find(x=>x.id==id);if(!m)return;EDIT=JSON.parse(JSON.stringify(m));EDIT.goals=arr(EDIT.goals);renderEdit()}
function renderEdit(){const m=EDIT,w=W(),pl=arr(m.players),nmP=p=>byId(p.pid)?.name||p.name||'?',o=(v,c,t)=>`<option value="${esc(v)}"${String(v)==String(c)?' selected':''}>${esc(t)}</option>`;
 const inProg=m.id==LIVE.savedId&&!LIVE.closed;
 openModal('edit',`${_t('6bc1c8e')} ${fmtD(m.date)}`,`
 <div class="form">
  <label class="f">${_t('eb9a4bc')}<input type="date" data-e="date" value="${esc(m.date)}"></label>
  <label class="f">${_t('faab968')}<input type="text" data-e="opp" value="${esc(m.opp)}"></label>
  <label class="f">${_t('3deb745')}<select data-e="mode">${o('indoor',m.mode,'Indoor')}${o('outdoor',m.mode,'Outdoor')}</select></label>
  <label class="f">${_t('a25ef92')} ${esc(ourName())}<input type="number" value="${m.goals.length}" disabled title="${_t('af6a9a3')}"></label>
  <label class="f">${_t('ba37152')}<input type="number" min="0" data-e="them" value="${num(m.them)}"></label>
  <label class="f">${_t('36f780f')} ${esc(ourName())}<input type="number" min="0" data-e="pcFor" value="${num(m.pcFor)}"></label>
  <label class="f">${_t('239fe21')}<input type="number" min="0" data-e="pcAg" value="${num(m.pcAg)}"></label>
 </div>
 <h4>${_t('0ad1434')} ${esc(ourName())}</h4>
 ${m.goals.length?`<table class="stack"><thead><tr><th>${_t('c1335d3')}</th><th>${_t('dea54a7')}</th><th>${_t('3deb745')}</th><th></th></tr></thead><tbody>${m.goals.map((g,j)=>`<tr data-eg="${j}"><td><input type="number" min="1" data-g="tm" value="${num(g.tm)}" aria-label="${_t('c1335d3')}"></td><td><select data-g="pid" aria-label="${_t('c323ac4')}">${pl.map(p=>o(p.pid,g.pid,nmP(p))).join('')}${o('',g.pid,w.un)}</select></td><td><select data-g="type" aria-label="${_t('3deb745')}">${o('jeu',g.type,_t('4ac3edc'))}${o('pc',g.type,_t('da823dc'))}</select></td><td><button class="btn sm" data-egdel="${j}">${_t('54ec24a')}</button></td></tr>`).join('')}</tbody></table>`:`<p class="note">${_t('b87feec')}</p>`}
 <p><button class="btn sm" id="eAdd">${_t('12a3e70')}</button></p>
 <label class="f">${_t('ee01f9e')}<textarea data-e="comment" rows="4">${esc(m.comment||'')}</textarea></label>
 <p class="note">${_t('6ee7d25')} ${pl.map(p=>`${esc(nmP(p))} ${p.gk?w.gkm:num(p.min)+'′'}`).join(', ')}</p>
 ${inProg?`<p class="note">${_t('9318f1e')}</p>`:''}
 <div class="gok"><button class="btn pri" id="eSave">${_t('2a94592')}</button>${canDel()?`<button class="btn" id="eDel">${_t('dfa6e1c')}</button>`:`<span class="note">${_t('59ba3c0')}</span>`}</div>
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
 if(b.id=='eDel'){if(!b.dataset.armed){b.dataset.armed=1;b.textContent=_t('c4d5fad');$('#eMsg').textContent=_t('331ec5b');return}
  const id=EDIT.id;team.matches=team.matches.filter(m=>m.id!=id);team.del.push(id);if(LIVE.savedId==id)LIVE.savedId=null;save();cloudDelMatch(team,id);EDIT=null;closeModal();renderSeason()}});

/* ---------- saison ---------- */
const fmtD=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d||''));return m?`${m[3]}/${m[2]}/${m[1]}`:'—'};
function sheetBody(){const P=PLAN,s=sheet();
 return{date:P.date||today(),opp:(P.opp||'').trim(),mode:P.mode,D:P.D,periods:P.per.length,us:s.goals.length,them:num(s.them),pcFor:num(s.pcFor),pcAg:num(s.pcAg),
  comment:String(s.comment||''),goals:s.goals.map(g=>({pid:g.pid||'',name:pName(g.pid),type:g.type=='pc'?'pc':'jeu',tm:num(g.tm)})),
  players:[...(P.gk?[{pid:P.gk,name:pName(P.gk),min:P.D,gk:true}]:[]),...P.ids.map(i=>({pid:i,name:pName(i),min:played(i),gk:false}))],savedAt:new Date().toISOString()}}
function sheetHTML(){const w=W();
 if(!PLAN||LIVE.closed)return `<div class="card"><h3>${_t('6d0d576')}${info('sheet')}</h3><p class="note">${PLAN?(_t('9a9c7aa')+' '):''}${_t('5f3bd1c')}</p></div>`;
 const P=PLAN,s=sheet(),pl=[...P.ids,P.gk].filter(Boolean),o=(v,c,t)=>`<option value="${esc(v)}"${v==c?' selected':''}>${esc(t)}</option>`;
 return `<div class="card"><h3>${_t('6d0d576')}${info('sheet')}</h3>
 <div class="form">
  <label class="f">${_t('eb9a4bc')}<input type="date" id="sDate" value="${esc(P.date||today())}"></label>
  <label class="f">${_t('faab968')}<input type="text" id="sOpp" value="${esc(P.opp||'')}" placeholder="${_t('80c9997')}"></label>
  <label class="f">${_t('a25ef92')} ${esc(ourName())}<input type="number" value="${s.goals.length}" disabled title="${_t('af6a9a3')}"></label>
  <label class="f">${_t('ba37152')}<input type="number" id="sThem" min="0" value="${num(s.them)}"></label>
  <label class="f">${_t('36f780f')} ${esc(ourName())}<input type="number" id="sPcF" min="0" value="${num(s.pcFor)}"></label>
  <label class="f">${_t('239fe21')}<input type="number" id="sPcA" min="0" value="${num(s.pcAg)}"></label>
 </div>
 <h4>${_t('0ad1434')} ${esc(ourName())}</h4>
 ${s.goals.length?`<table class="stack"><thead><tr><th>${_t('c1335d3')}</th><th>${_t('dea54a7')}</th><th>${_t('3deb745')}</th><th></th></tr></thead><tbody>${s.goals.map((g,j)=>`<tr data-g="${j}"><td><input type="number" data-gf="tm" min="1" max="${P.D}" value="${num(g.tm)}" aria-label="${_t('c1335d3')}"></td><td><select data-gf="pid" aria-label="${_t('c323ac4')}">${pl.map(i=>o(i,g.pid,pName(i))).join('')}${o('',g.pid,w.un)}</select></td><td><select data-gf="type" aria-label="${_t('3deb745')}">${o('jeu',g.type,_t('4ac3edc'))}${o('pc',g.type,_t('da823dc'))}</select></td><td><button class="btn sm" data-sdel="${j}">${_t('54ec24a')}</button></td></tr>`).join('')}</tbody></table>`:`<p class="note">${_t('2b5cd45')}</p>`}
 <p class="row"><button class="btn" id="sAdd">${_t('12a3e70')}</button></p>
 <label class="f">${_t('ee01f9e')}<textarea id="sCom" rows="4" placeholder="${_t('9a68a1c')}">${esc(s.comment||'')}</textarea></label>
 <p class="row"><button class="btn" id="sSave">${LIVE.savedId?_t('e97e6c6'):_t('f7c8bcd')}</button><button class="btn pri" id="sClose">${_t('e9d9101')}</button></p>
 <p class="note" id="sMsg">${LIVE.savedId?_t('339c424'):_t('5c3e988')}</p>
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
  const on=String(m.opp||'').trim()||_t('645da93'),ok=on.toLowerCase(),x=op[ok]||(op[ok]={name:on,n:0,v:0,nul:0,d:0,bp:0,bc:0});x.n++;x[r]++;x.bp+=us;x.bc+=th}
 for(const k in sc){const x=tp[k];sc[k].fm=x?x.m-x.gk:0;sc[k].rate=sc[k].fm?sc[k].fg/sc[k].fm:null}
 return{b,sc:Object.values(sc).sort((a,c)=>c.n-a.n||a.name.localeCompare(c.name)),tp:Object.values(tp).sort((a,c)=>c.min-a.min||a.name.localeCompare(c.name)),op:Object.values(op).sort((a,c)=>c.n-a.n||a.name.localeCompare(c.name))};
}
function renderSeason(){
 const t=T(),w=W(),box=$('#season'),all=t.matches.slice().sort((x,y)=>String(y.date).localeCompare(String(x.date))),ms=all.filter(m=>FILTER=='all'||m.mode==FILTER);
 const st=stats(ms),b=st.b,conv=Math.max(b.pcf,b.pcg)?Math.round(100*b.pcg/Math.max(b.pcf,b.pcg)):0,maxMin=Math.max(1,...st.tp.map(x=>x.min));
 const res=m=>{const u=num(m.us),x=num(m.them);return u>x?`<span class="res v">${_t('c9ee568')}</span>`:u==x?`<span class="res n">${_t('b51a607')}</span>`:`<span class="res d">${_t('50c9e8d')}</span>`};
 box.innerHTML=`${sheetHTML()}
 <div class="card" id="filecard">${fileCardHTML()}</div>
 <div class="card"><div class="row between"><h2>${_t('c004be8')} ${esc(t.name)}${info('season')}</h2><div class="seg sm" role="group" aria-label="${_t('9b759d6')}">${[['all',_t('6b0b09b')],['indoor','Indoor'],['outdoor','Outdoor']].map(([v,x])=>`<button data-f="${v}" aria-pressed="${FILTER==v}">${x}</button>`).join('')}</div></div>
 ${ms.length?`<div class="stats">
  <div class="stat"><div class="big">${b.v}-${b.nul}-${b.d}</div><div>${b.n>1?`${_f('435dee8',b.n)}`:`${_f('5efb676',b.n)}`}</div></div>
  <div class="stat"><div class="big">${b.bp}–${b.bc}</div><div>${_f('2abf5a7',b.bp-b.bc>=0?'+':'',b.bp-b.bc)}</div></div>
  <div class="stat"><div class="big">${b.pcf} ${_t('36f780f')}</div><div>${_f('e24f262',b.pcg,conv,b.pca)}</div></div>
 </div>`:`<p class="note">${_t('9c115ee')}</p>`}
 </div>
 ${ms.length?`<div class="grid2">
  <div class="card"><h3>${w.bu}${info('scorers')}</h3>${st.sc.length?`<div class="scroll"><table><thead><tr><th>${_t('7ff2037')}</th><th class="r">${_t('a25ef92')}</th><th class="r">${_t('da823dc')}</th><th class="r">${_t('4ac3edc')}</th><th class="r">${_t('1dd6421')}</th><th class="r">${_t('91da063')}</th></tr></thead><tbody>${st.sc.map(x=>`<tr><td>${esc(x.name)}</td><td class="r"><b>${x.n}</b></td><td class="r">${x.pc}</td><td class="r">${x.jeu}</td><td class="r">${x.rate==null?'—':x.fm}</td><td class="r">${x.rate==null?'—':x.rate.toFixed(2).replace('.',',')}</td></tr>`).join('')}</tbody></table></div><p class="note">${_f('b2301cb',w.le,w.j,w.gkm)}</p>`:`<p class="note">${_t('6fe50ee')}</p>`}</div>
  <div class="card"><h3>${_t('b90b7d2')}${info('minutes')}</h3><div class="bars">${st.tp.map(x=>`<div class="bar"><span class="bn">${esc(x.name)}</span><span class="bt"><i style="width:${(100*x.min/maxMin).toFixed(1)}%"></i></span><span class="bv">${x.min}′ · ${x.m} m.${x.gk?` · ${x.gk}× ${w.gkm}`:''}</span></div>`).join('')}</div></div>
 </div>
 <div class="card"><h3>${_t('004efe4')}${info('opp')}</h3><div class="scroll"><table><thead><tr><th>${_t('1a7daff')}</th><th class="r">${_t('58668e7')}</th><th class="r">${_t('c9ee568')}</th><th class="r">${_t('b51a607')}</th><th class="r">${_t('50c9e8d')}</th><th class="r">${_t('a25ef92')}</th></tr></thead><tbody>${st.op.map(x=>`<tr><td>${esc(x.name)}</td><td class="r">${x.n}</td><td class="r">${x.v}</td><td class="r">${x.nul}</td><td class="r">${x.d}</td><td class="r nw">${x.bp}–${x.bc}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="card"><h3>${_t('85116ed')} <span class="note">· ${ms.length}</span>${info('matches')}</h3><ol class="mlist">${ms.map(m=>`<li><span class="nw">${fmtD(m.date)}</span><span class="mo">${esc(m.opp||_t('645da93'))}${m.id==LIVE.savedId&&!LIVE.closed?` <span class="note">${_t('b365c31')}</span>`:''}</span><span class="nw"><b>${num(m.us)}–${num(m.them)}</b> ${res(m)}</span><span class="note mm">${m.mode=='outdoor'?'Outdoor':'Indoor'}</span><button class="btn sm" data-mopen="${esc(m.id)}">${_t('42c0774')}</button></li>`).join('')}</ol></div></div>`:''}`;
}
$('#season').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const team=T();
 if(t.dataset.f){FILTER=t.dataset.f;renderSeason();return}
 if(t.id=='sAdd'){sheet().goals.push({pid:PLAN.ids[0],type:'jeu',tm:1});save();renderSeason();return}
 if(t.dataset.sdel!=null){sheet().goals.splice(+t.dataset.sdel,1);save();renderSeason();return}
 if(t.id=='sSave'){if(!LIVE.savedId)usage({['matches_'+PLAN.mode]:1});const id=LIVE.savedId||('m'+Date.now().toString(36));const body=Object.assign({id},sheetBody());
  team.matches=team.matches.filter(m=>m.id!=id).concat([body]);LIVE.savedId=id;save();cloudSaveMatch(team,body);renderSeason();
  $('#sMsg').textContent=team.cloud&&SYNC.user?_t('dd2c161'):_t('d09c938');return}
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
if(APP_ENV!='prod'){$('#envb').hidden=false;$('#envb').textContent=(APP_ENV=='dev'?_t('c336623'):_t('56ead7c'))+' · v'+APP_VERSION+(' '+_t('94d4f7f'))}
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('#inst').hidden=false});
$('#inst').addEventListener('click',async()=>{if(!instEv)return;instEv.prompt();try{await instEv.userChoice}catch(e){}instEv=null;$('#inst').hidden=true});

}
