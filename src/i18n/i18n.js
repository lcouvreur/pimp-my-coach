// Build-time i18n: the French source stays the master; this script swaps each French UI text
// for a lookup (_t / _f) and prepends the translation table.
// node i18n.js extract <app.js> <cat.json>
// node i18n.js build <app.js> <tr.json> <out.js> [extra.json]
const fs=require('fs'),acorn=require('acorn'),walk=require('acorn-walk'),crypto=require('crypto');
const [,,cmd,src,arg2,arg3,arg4]=process.argv;
const code=fs.readFileSync(src,'utf8');
const ast=acorn.parse(code,{ecmaVersion:'latest',sourceType:'script',allowAwaitOutsideFunction:true,allowReturnOutsideFunction:true});
const hid=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,7);
const SKIPVARS=new Set(['W','CLUBS','CLUB_THEME','SAMPLE','DEF_FMT','langPick','KEY']);
const SKIP=new Set(['Pimp-my-coach','Indoor','Outdoor','Start 2 Coach','.stack td:not([data-l])','nav button','Coach-Lio','Admin','Briefing','Login','OneDrive','Cry','Hockey']);
const FORCE=new Set(fs.existsSync(__dirname+'/force.json')?JSON.parse(fs.readFileSync(__dirname+'/force.json','utf8')):[]);
const WORD=/[A-Za-zÀ-ÿŒœ]{2,}/;
function isText(s){const t=s.replace(/\{\d+\}/g,'').trim();if(!t||!WORD.test(t))return false;
 if(/^https?:|^docs\//.test(t))return false;
 if(/[àâçéèêëîïôûùüÿœÉÈÀÇÊÎÔ’«»…]/.test(t))return true;
 if(/[{};=<>]|=>|\(\)/.test(t))return false;
 if(!/ /.test(t))return /^[A-Z][a-z]{2,}$/.test(t);
 return /[a-zA-Z]{2,} [a-zA-Z]/.test(t)}
const units=[],edits=[];
const norm=s=>s.replace(/\s+/g,' ').trim();
const isTextC=(s,ctx)=>ctx=='lit'||ctx=='attr'?isText(s):(()=>{const t=s.replace(/\{\d+\}/g,'').trim();return WORD.test(t)&&!/\.json$|[\[\]]|=\"|^[#.]|^https?:/.test(t)})();
function unit(fr,ctx){fr=norm(fr);if(process.env.REJ&&!isTextC(fr,ctx)&&/[a-zà-ÿ]{3,}/i.test(fr))console.log('REJ',ctx,JSON.stringify(fr));if((!isTextC(fr,ctx)&&!FORCE.has(fr))||SKIP.has(fr))return null;const id=hid(fr);units.push({id,fr,ctx});return id}
const unesc=s=>s.replace(/\\n/g,'\n').replace(/\\`/g,'`').replace(/\\\$/g,'$').replace(/\\'/g,"'").replace(/\\"/g,'"').replace(/\\\\/g,'\\');
function lex(stream,isTpl,ctx){
 let inTag=false,quote=null,run=[];
 const done=()=>{handleRun(run,isTpl,ctx);run=[]};
 for(const p of stream){
  if(p.t=='e'){if(inTag)continue;const s=code.slice(p.node.start,p.node.end);
   if(s.includes('`')||s.includes('<')||s.length>90){done();continue}run.push(p);continue}
  const r=p.raw;let i=0,seg=0;
  const push=(a,b)=>{if(b>a)run.push({t:'s',raw:r.slice(a,b),start:p.start+a,end:p.start+b})};
  while(i<r.length){const c=r[i];
   if(!inTag){if(c=='<'&&/[a-zA-Z\/!]/.test(r[i+1]||'')){push(seg,i);done();inTag=true;quote=null}i++;continue}
   if(quote){if(c==quote)quote=null;i++;continue}
   if(c=='"'||c=="'"){const m=r.slice(0,i).match(/(placeholder|aria-label|title|alt)=$/),j=r.indexOf(c,i+1);
    if(m&&j>0&&!r.slice(i+1,j).includes('${')){const id=unit(unesc(r.slice(i+1,j)),'attr');if(id)edits.push({start:p.start+i+1,end:p.start+j,rep:`\${_t('${id}')}`});i=j+1;continue}
    quote=c;i++;continue}
   if(c=='>'){inTag=false;seg=i+1}
   i++}
  if(!inTag)push(seg,r.length);else done();
 }
 done()}
function handleRun(run,isTpl,ctx){
 while(run.length&&run[0].t=='e')run.shift();while(run.length&&run[run.length-1].t=='e')run.pop();if(!run.length)return;
 const args=[];let fr='';for(const p of run){if(p.t=='s')fr+=unesc(p.raw);else{fr+='{'+args.length+'}';args.push(code.slice(p.node.start,p.node.end))}}
 const id=unit(fr,ctx);if(!id)return;
 const start=run[0].start,end=run[run.length-1].end,raw=code.slice(start,end),lead=raw.match(/^\s*/)[0],trail=raw.match(/\s*$/)[0];
 const argR=run.filter(p=>p.t=='e').map(p=>({start:p.node.start,end:p.node.end}));
 edits.push({start,end,id,lead,trail,argR})}
walk.fullAncestor(ast,(node,anc)=>{
 if(anc.some(a=>a.type=='VariableDeclarator'&&a.id.type=='Identifier'&&SKIPVARS.has(a.id.name)))return;
 const parent=anc[anc.length-2];
 if(node.type=='TemplateLiteral'){if(parent&&parent.type=='TaggedTemplateExpression')return;
  const st=[];node.quasis.forEach((q,i)=>{st.push({t:'s',raw:q.value.raw,start:q.start,end:q.end});if(node.expressions[i])st.push({t:'e',node:node.expressions[i]})});
  lex(st,true,'tpl')}
 else if(node.type=='Literal'&&typeof node.value=='string'){
  if(parent&&((parent.type=='BinaryExpression'&&/[=!]=/.test(parent.operator))||(parent.type=='Property'&&parent.key===node)||parent.type=='SwitchCase'||parent.type=='ImportExpression'))return;
  if(parent&&parent.type=='CallExpression'&&parent.callee.type=='Identifier'&&/^(\$|\$\$|byId|_t|_f|_tx|setLang|cid)$/.test(parent.callee.name))return;
  if(parent&&parent.type=='CallExpression'&&parent.callee.type=='MemberExpression'&&/^(querySelector|querySelectorAll|getItem|setItem|removeItem|closest|matches|getElementById|addEventListener)$/.test(parent.callee.property.name||''))return;
  const v=node.value;
  if(v.includes('<')){const n0=edits.length;lex([{t:'s',raw:code.slice(node.start+1,node.end-1),start:node.start+1,end:node.end-1}],false,'lithtml');
   if(edits.length>n0){edits.push({start:node.start,end:node.start+1,rep:'`'});edits.push({start:node.end-1,end:node.end,rep:'`'})}return}
  const fr=norm(v),id=unit(v,'lit');if(!id)return;
  const lead=/^\s/.test(v)?' ':'',trail=/\s$/.test(v)?' ':'';
  edits.push({start:node.start,end:node.end,rep:(lead||trail)?`(${lead?"' '+":''}_t('${id}')${trail?"+' '":''})`:`_t('${id}')`})}
});
const byId={};for(const u of units)byId[u.id]=u.fr;
if(cmd=='extract'){const m={};for(const u of units)m[u.id]=m[u.id]||{fr:u.fr,ctx:u.ctx};fs.writeFileSync(arg2,JSON.stringify(m,null,1));console.log(Object.keys(m).length,'units');process.exit(0)}
// build
const tr=JSON.parse(fs.readFileSync(arg2,'utf8')); // { fr text: [en, nl] }
const extra=arg4?JSON.parse(fs.readFileSync(arg4,'utf8')):[];
const table={},missing=[];
const addT=fr=>{const id=hid(fr);const t=tr[fr];if(!t)missing.push(fr);table[id]=[fr,t?t[0]:'',t?t[1]:'']};
for(const id in byId)addT(byId[id]);for(const fr of extra)addT(norm(fr));
// edits inside a placeholder expression are applied to that expression's text
const applyIn=(st,en,list)=>{let t=code.slice(st,en);for(const e of list.filter(e=>e.start>=st&&e.end<=en).sort((a,b)=>b.start-a.start))t=t.slice(0,e.start-st)+e.rep+t.slice(e.end-st);return t};
const inner=new Set();
for(const e of edits)if(e.argR){const args=e.argR.map(r=>{const ins=edits.filter(x=>x!==e&&!x.argR&&x.start>=r.start&&x.end<=r.end);ins.forEach(x=>inner.add(x));return applyIn(r.start,r.end,ins)});
 const call=args.length?`_f('${e.id}',${args.join(',')})`:`_t('${e.id}')`;e.rep=e.lead+'${'+call+'}'+e.trail}
for(let i=edits.length-1;i>=0;i--)if(inner.has(edits[i]))edits.splice(i,1);
edits.sort((a,b)=>b.start-a.start||b.end-a.end);
for(let k=1;k<edits.length;k++)if(edits[k].end>edits[k-1].start&&!(edits[k].start==edits[k-1].start))throw new Error('overlap at '+edits[k].start);
let out=code;for(const e of edits)out=out.slice(0,e.start)+e.rep+out.slice(e.end);
const prelude=fs.readFileSync(__dirname+'/prelude.js','utf8').replace('/*TABLE*/{}',JSON.stringify(table));
fs.writeFileSync(arg3,prelude+'\n'+out);
if(missing.length)fs.writeFileSync(arg3+'.missing.json',JSON.stringify(missing,null,1));
console.log('edits',edits.length,'texts',Object.keys(table).length,'missing',missing.length);
