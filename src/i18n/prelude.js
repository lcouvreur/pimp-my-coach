/* ---------- langues (fr, en, nl) : table générée au build ---------- */
const I18N=/*TABLE*/{};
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
