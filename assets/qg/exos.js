/* QG du Comptoir · Révisions : exercices interactifs (CC2 blanc de compta, cas pratiques de droit).
   Les énoncés et corrigés sont dans Firestore (collection revisions, type "exercice", champ data = JSON) :
   ce fichier ne contient que le moteur. Monté par app.js dans #exoRoot. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=(s,r)=>r.querySelector(s), $$=(s,r)=>[...r.querySelectorAll(s)];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(_){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
/* Contenu des corrigés (HTML écrit par le bureau) : liste blanche de balises, sans attribut */
function propre(html){
  const ok=new Set(["b","strong","i","em","u","br","p","ul","ol","li","small","mark","span"]);
  const src=new DOMParser().parseFromString("<body>"+String(html||"")+"</body>","text/html").body;
  const doc=document.implementation.createHTMLDocument(""), out=doc.body;
  (function cp(f,t){for(const n of [...f.childNodes]){if(n.nodeType===3){t.appendChild(doc.createTextNode(n.nodeValue));continue}
    if(n.nodeType!==1)continue;const tag=n.tagName.toLowerCase();if(!ok.has(tag)){cp(n,t);continue}const el=doc.createElement(tag);t.appendChild(el);cp(n,el)}})(src,out);
  return out.innerHTML;
}
function timer(root,box){
  let left=0,run=false,tk=null;
  const paint=()=>{if(!root.isConnected){clearInterval(tk);return}const m=Math.floor(left/60),s=left%60;$(".x-clock",box).textContent=m+":"+String(s).padStart(2,"0");$(".x-go",box).textContent=run?"Pause":"Chrono";box.classList.toggle("end",left===0)};
  const api={set(min){clearInterval(tk);run=false;left=min*60;paint()},toggle(){run=!run;clearInterval(tk);if(run)tk=setInterval(()=>{left=Math.max(0,left-1);if(!left){run=false;clearInterval(tk)}paint()},1000);paint()}};
  return api;
}
/* Bouton « Effacer toutes mes réponses » : 2 appuis (le 2e dans les 4 s) pour éviter un effacement par erreur */
function resetAll(b,key,after){
  if(b.dataset.arm){ delete b.dataset.arm; clearTimeout(b._t); try{localStorage.removeItem(key)}catch(_){} b.textContent="Réponses effacées"; setTimeout(()=>{ b.textContent=b.dataset.lbl||"Effacer toutes mes réponses"; },2500); after(); return; }
  b.dataset.arm="1"; const old=b.dataset.lbl||(b.dataset.lbl=b.textContent); b.textContent="Appuie encore pour confirmer";
  clearTimeout(b._t); b._t=setTimeout(()=>{ delete b.dataset.arm; b.textContent=old; },4000);
}
const TIMER='<div class="x-timer"><span class="x-clock">0:00</span><button type="button" class="btn small gold x-go">Chrono</button><button type="button" class="btn small x-rz">Remettre</button></div>';

/* =================== COMPTABILITÉ : CC2 blanc =================== */
function compta(root,D,docId){
  const PCG=D.PCG, SUJETS=D.SUJETS, KEY="qg-exo-"+docId;
  let store=LS.get(KEY,{}); const save=()=>LS.set(KEY,store);
  const val=(id,v)=>{if(v===undefined)return store[id];store[id]=v;save()};
  const fmt=n=>{const r=Math.round(n*100)/100;return r.toLocaleString("fr-FR",{minimumFractionDigits:Number.isInteger(r)?0:2,maximumFractionDigits:2})};
  const num=v=>{if(v==null)return null;let s=String(v).trim().replace(/[\s  ]/g,"").replace(",",".");if(!s)return null;let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}const n=parseFloat(s);return isNaN(n)?NaN:(neg?-n:n)};
  const near=(a,b)=>Math.abs(a-b)<=0.021;
  let cur=null;
  root.innerHTML='<div class="x-head">'+TIMER+'<button type="button" class="btn small x-pcgb" aria-expanded="false">Extrait du PCG</button><button type="button" class="btn small ghost x-wipe">Effacer toutes mes réponses</button></div>'+
    '<div class="x-pcg" hidden>'+Object.entries(PCG).map(([k,v])=>'<div><b>'+esc(k)+'</b> '+esc(v)+'</div>').join("")+'</div>'+
    '<nav class="x-tabs" aria-label="Sujets">'+SUJETS.map(s=>'<button type="button" data-s="'+esc(s.id)+'"><b>'+esc(s.tab)+'</b><span>'+esc(s.sub)+'</span></button>').join("")+'</nav><div class="x-body"></div>';
  const T=timer(root,$(".x-timer",root)), body=$(".x-body",root);
  const jrow=r=>'<tr><td><input class="x-in acc" inputmode="numeric" value="'+esc(r[0])+'" aria-label="Compte"></td><td class="lib nm">'+esc(PCG[(r[0]||"").trim()]||"")+'</td><td><input class="x-in" inputmode="decimal" value="'+esc(r[1])+'" aria-label="Débit"></td><td><input class="x-in" inputmode="decimal" value="'+esc(r[2])+'" aria-label="Crédit"></td></tr>';
  function part(s,p,pi){
    const pid=s.id+"-"+pi;
    let h='<section class="x-part" data-pi="'+pi+'"><h3>'+esc(p.titre)+'</h3>'+(p.consigne?'<p class="help">'+esc(p.consigne)+'</p>':"");
    if(p.t==="balance"){
      h+='<div class="x-scroll"><table class="x-led"><thead><tr><th>N°</th><th class="lib">Intitulé</th><th>Mvt débit</th><th>Mvt crédit</th><th>Solde débiteur</th><th>Solde créditeur</th></tr></thead><tbody>'+
      p.rows.map((r,i)=>'<tr><td class="acc">'+esc(r[0])+'</td><td class="lib">'+esc(r[1])+'</td><td class="n">'+(r[2]?fmt(r[2]):"")+'</td><td class="n">'+(r[3]?fmt(r[3]):"")+'</td>'+
        [4,5].map(k=>{const id=pid+"-r"+i+"-"+k;return '<td><input class="x-in" inputmode="decimal" data-id="'+id+'" data-ans="'+esc(JSON.stringify(r[k]))+'" value="'+esc(val(id)||"")+'" aria-label="Solde"></td>'}).join("")+'</tr>').join("")+
      '</tbody><tfoot><tr><td></td><td class="lib">Totaux</td><td class="n">'+fmt(p.tot[0])+'</td><td class="n">'+fmt(p.tot[1])+'</td><td class="n x-sd"></td><td class="n x-sc"></td></tr></tfoot></table></div>';
    }
    if(p.t==="etat"){
      const side=(sd,key)=>'<div><h4>'+esc(sd.h)+'</h4><div class="x-scroll"><table class="x-led st"><thead><tr><th class="lib"></th>'+sd.cols.map(c=>'<th>'+esc(c)+'</th>').join("")+'</tr></thead><tbody>'+
        sd.rows.map((r,i)=>{if(!r[1])return '<tr class="hd"><td class="lib" colspan="'+(sd.cols.length+1)+'">'+esc(r[0])+'</td></tr>';
          return '<tr class="'+(r[2]==="t"?"tt":"")+'"><td class="lib">'+esc(r[0])+'</td>'+r[1].map((v,k)=>{const id=pid+"-"+key+i+"-"+k;return '<td><input class="x-in" inputmode="decimal" data-id="'+id+'" data-ans="'+esc(JSON.stringify(v))+'" value="'+esc(val(id)||"")+'" aria-label="'+esc(r[0])+'"></td>'}).join("")+'</tr>'}).join("")+'</tbody></table></div></div>';
      h+='<div class="x-etat">'+side(p.st.left,"L")+side(p.st.right,"R")+'</div>';
    }
    if(p.t==="qcm"){
      h+='<ol class="x-qcm">'+p.items.map((q,i)=>{const id=pid+"-q"+i;
        const b=q.o?'<div class="x-opts">'+q.o.map((o,k)=>'<label><input type="radio" name="'+id+'" value="'+k+'"'+(val(id)==String(k)?" checked":"")+'> '+esc(o)+'</label>').join("")+'</div>'
          :'<div class="x-numq"><input class="x-in" inputmode="decimal" data-id="'+id+'" data-ans="'+esc(JSON.stringify(q.num))+'" value="'+esc(val(id)||"")+'" aria-label="Réponse"> <span>'+esc(q.u||"")+'</span></div>';
        return '<li'+(q.o?' data-a="'+q.a+'"':"")+'><p>'+esc(q.q)+'</p>'+b+'<div class="x-ex" hidden>'+propre(q.ex)+'</div></li>'}).join("")+'</ol>';
    }
    if(p.t==="journal"){
      h+=p.ops.map((op,oi)=>{const id=pid+"-o"+oi, rows=val(id)||[["","",""],["","",""],["","",""],["","",""]];
        return '<div class="x-op" data-id="'+id+'" data-oi="'+oi+'"><div class="x-ophd"><span class="x-date">'+esc(op.d)+'</span><span class="x-oplib">'+esc(op.lib)+'</span><span class="x-mark"></span></div>'+
        '<div class="x-scroll"><table class="x-led jr"><thead><tr><th>N° compte</th><th class="lib">Intitulé</th><th>Débit</th><th>Crédit</th></tr></thead><tbody>'+rows.map(jrow).join("")+'</tbody></table></div>'+
        '<div class="x-bar"><button type="button" class="btn small" data-x="add">+ Ligne</button><button type="button" class="btn small" data-x="chk">Vérifier</button><button type="button" class="btn small" data-x="corr">Voir le corrigé</button><span class="x-fb"></span></div><div class="x-corr" hidden></div></div>'}).join("");
    }
    if(p.t==="texte"){const id=pid+"-t";h+='<p class="x-q">'+esc(p.q)+'</p><textarea class="x-ta" data-id="'+id+'" rows="6" placeholder="Ta réponse…">'+esc(val(id)||"")+'</textarea><div class="x-bar"><button type="button" class="btn small" data-x="showt">Voir le corrigé</button></div><div class="x-corr" hidden>'+propre(p.corr)+'</div>'}
    if(p.t==="donnees")h+='<div class="x-data">'+propre(p.html)+'</div>';
    if(["balance","etat","qcm"].includes(p.t))h+='<div class="x-bar x-pbar"><button type="button" class="btn small gold" data-x="chkpart">Corriger cette partie</button><button type="button" class="btn small" data-x="showpart">Afficher les réponses</button><span class="x-fb"></span></div>';
    return h+'</section>';
  }
  function show(id){
    const s=SUJETS.find(x=>x.id===id)||SUJETS[0]; cur=s; store._s=s.id; save();
    $$(".x-tabs button",root).forEach(b=>b.classList.toggle("on",b.dataset.s===s.id));
    body.innerHTML='<div class="x-sh"><div><h3 class="x-h">'+esc(s.tab)+'</h3><p class="help">'+esc(s.sub)+' · '+s.duree+' min</p></div><div class="x-score"></div></div>'+
      '<div class="x-enonce">'+propre(s.enonce)+'</div>'+s.parts.map((p,i)=>part(s,p,i)).join("")+
      '<div class="x-bar x-foot"><button type="button" class="btn gold" data-x="all">Tout corriger</button><button type="button" class="btn" data-x="reset">Effacer mes réponses</button></div><p class="help">'+propre(s.note)+'</p>';
    T.set(s.duree); sums();
  }
  const acc=a=>{const v=JSON.parse(a);return Array.isArray(v)?v:[v]};
  function chkIn(i){const n=num(i.value),ac=acc(i.dataset.ans);const ok=n===null?ac.some(v=>v===0):(!isNaN(n)&&ac.some(v=>near(n,v)));i.classList.toggle("ok",ok);i.classList.toggle("ko",!ok);return ok}
  function chkPart(sec,reveal){let t=0,g=0;
    $$("input.x-in[data-ans]",sec).forEach(i=>{if(reveal){const a=acc(i.dataset.ans)[0];i.value=a===0?"":fmt(a);val(i.dataset.id,i.value)}t++;if(chkIn(i))g++});
    $$("li[data-a]",sec).forEach(li=>{t++;const c=$("input:checked",li),ok=!!c&&c.value===li.dataset.a;if(ok)g++;$$("label",li).forEach((l,k)=>{l.classList.toggle("good",String(k)===li.dataset.a);l.classList.toggle("bad",!!c&&c.value==k&&!ok)});$(".x-ex",li).hidden=false});
    $$(".x-numq",sec).forEach(n=>$(".x-ex",n.closest("li")).hidden=false);
    const fb=$(".x-pbar .x-fb",sec);if(fb)fb.textContent=reveal?"Réponses affichées":g+" / "+t+" justes";return [g,t]}
  const canon=(a,al)=>{a=(a||"").replace(/\s/g,"");for(const gp of al)if(gp.includes(a))return gp[0];return a};
  const nets=(L,al)=>{const m={};for(const [a,s,v] of L){const k=canon(a,al);m[k]=(m[k]||0)+(s==="D"?v:-v)}for(const k in m)if(Math.abs(m[k])<0.005)delete m[k];return m};
  const ulines=op=>$$("tbody tr",op).map(tr=>$$("input",tr).map(i=>i.value)).filter(v=>v[0].trim()&&(num(v[1])||num(v[2]))).flatMap(v=>{const o=[],d=num(v[1]),c=num(v[2]);if(d)o.push([v[0],"D",d]);if(c)o.push([v[0],"C",c]);return o});
  const opOf=op=>{const p=cur.parts[+op.closest(".x-part").dataset.pi];return [p,p.ops[+op.dataset.oi]]};
  function chkOp(op){const [p,e]=opOf(op),ul=ulines(op),un=nets(ul,p.alias);
    const td=ul.filter(l=>l[1]==="D").reduce((a,l)=>a+l[2],0),tc=ul.filter(l=>l[1]==="C").reduce((a,l)=>a+l[2],0);let best=null;
    for(const vr of [e.l].concat(e.alt||[])){const en=nets(vr,p.alias),miss=[],bad=[],extra=[];for(const k in en){if(!(k in un))miss.push(k);else if(!near(un[k],en[k]))bad.push(k)}for(const k in un)if(!(k in en))extra.push(k);const sc=miss.length+bad.length+extra.length;if(!best||sc<best.sc)best={sc,miss,bad,extra}}
    const fb=$(".x-fb",op),mk=$(".x-mark",op);if(!ul.length){fb.textContent="Écriture vide";mk.className="x-mark";return false}
    const ok=best.sc===0&&near(td,tc);mk.className="x-mark "+(ok?"ok":"ko");mk.textContent=ok?"Juste":"À revoir";
    const m=[];if(!near(td,tc))m.push("Débit "+fmt(td)+" ≠ crédit "+fmt(tc));if(best.miss.length)m.push("Compte manquant : "+best.miss.join(", "));if(best.bad.length)m.push("Montant faux : "+best.bad.join(", "));if(best.extra.length)m.push("Compte en trop : "+best.extra.join(", "));
    fb.textContent=ok?"Conforme au corrigé":m.join(" · ");return ok}
  function corrOp(op){const [,e]=opOf(op),c=$(".x-corr",op);
    c.innerHTML='<table class="x-led jr"><tbody>'+e.l.map(([a,s,v])=>'<tr><td class="acc">'+esc(a)+'</td><td class="lib">'+esc(PCG[a]||"")+'</td><td class="n">'+(s==="D"?fmt(v):"")+'</td><td class="n">'+(s==="C"?fmt(v):"")+'</td></tr>').join("")+'</tbody></table>'+(e.ex?'<p>'+propre(e.ex)+'</p>':"");c.hidden=!c.hidden}
  const storeOp=op=>val(op.dataset.id,$$("tbody tr",op).map(tr=>$$("input",tr).map(i=>i.value)));
  function sums(){$$(".x-part",root).forEach(sec=>{const sd=$(".x-sd",sec);if(!sd)return;let a=0,b=0;$$("tbody tr",sec).forEach(tr=>{const i=$$("input",tr);a+=num(i[0].value)||0;b+=num(i[1].value)||0});sd.textContent=a?fmt(a):"";$(".x-sc",sec).textContent=b?fmt(b):""})}
  root.addEventListener("input",e=>{const i=e.target,op=i.closest(".x-op");
    if(op){if(i.classList.contains("acc"))i.closest("tr").querySelector(".nm").textContent=PCG[i.value.trim()]||"";storeOp(op);return}
    if(i.type==="radio"){val(i.name,i.value);return}if(i.dataset.id)val(i.dataset.id,i.value);i.classList.remove("ok","ko");sums()});
  root.addEventListener("change",e=>{if(e.target.type==="radio")val(e.target.name,e.target.value)});
  root.addEventListener("click",e=>{
    const tb=e.target.closest(".x-tabs button");if(tb){show(tb.dataset.s);return}
    const b=e.target.closest("button");if(!b)return;
    if(b.classList.contains("x-go"))return T.toggle();if(b.classList.contains("x-rz"))return T.set(cur.duree);
    if(b.classList.contains("x-wipe")){ resetAll(b,KEY,()=>{ store={}; show(cur.id); }); return; }
    if(b.classList.contains("x-pcgb")){const d=$(".x-pcg",root);d.hidden=!d.hidden;b.setAttribute("aria-expanded",String(!d.hidden));return}
    const x=b.dataset.x,op=b.closest(".x-op"),sec=b.closest(".x-part");
    if(x==="add"){$("tbody",op).insertAdjacentHTML("beforeend",jrow(["","",""]));storeOp(op)}
    else if(x==="chk")chkOp(op);else if(x==="corr")corrOp(op);
    else if(x==="showt"){const c=$(".x-corr",sec);c.hidden=!c.hidden}
    else if(x==="chkpart")chkPart(sec,false);else if(x==="showpart"){chkPart(sec,true);sums()}
    else if(x==="all"){let g=0,t=0;$$(".x-part",root).forEach(s=>{if($(".x-pbar",s)){const [a,c]=chkPart(s,false);g+=a;t+=c}});$$(".x-op",root).forEach(o=>{t++;if(chkOp(o))g++});
      $(".x-score",root).innerHTML='<b>'+(t?Math.round(g/t*200)/10:0)+'</b><span>/ 20 · '+g+' justes sur '+t+'</span>'}
    else if(x==="reset"){Object.keys(store).filter(k=>k.startsWith(cur.id+"-")).forEach(k=>delete store[k]);save();show(cur.id)}
  });
  show(store._s);
}

/* =================== DROIT : cas pratiques =================== */
function droit(root,D,docId){
  const KEY="qg-exo-"+docId; let store=LS.get(KEY,{}); const save=()=>LS.set(KEY,store);
  const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[’']/g,"'").replace(/\s+/g,"");
  const STEPS=[["faits","Rappel des faits","Les faits utiles seulement, qualifiés juridiquement."],["probleme","Problématique","Une question générale et abstraite, détachée des faits, en vocabulaire juridique."],["regles","Règles de droit","Du général au particulier : principe, exceptions, sanctions."],["application","Application aux faits","Chaque règle, dans le même ordre, confrontée aux faits."],["solution","Solution","Répondre à la question posée, avec les chances de succès et les recours."]];
  const GRILLE=[["Sélection des faits",2],["Problème juridique",2],["Compréhension des règles",6],["Argumentation",6],["Solution pratique",2],["Forme",2]];
  const GROUPS=[["seances","Cas des séances"],["cc1","CC1 2026-2027"],["annales","Annales d'examen"]];
  const mins=c=>c.groupe==="annales"?35:c.groupe==="cc1"?30:(c.methode?20:10);
  root.innerHTML='<div class="x-head">'+TIMER+'<label class="x-pick">Cas <select class="x-sel" aria-label="Choisir un cas">'+
    GROUPS.map(([g,h])=>'<optgroup label="'+esc(h)+'">'+D.cases.filter(c=>c.groupe===g).map(c=>'<option value="'+esc(c.id)+'">'+esc((g==="seances"?"n° "+c.n+" · ":"")+c.titre)+'</option>').join("")+'</optgroup>').join("")+
    '<optgroup label="QCM"><option value="qcm">QCM du CC1 (24 questions)</option></optgroup></select></label><button type="button" class="btn small ghost x-wipe">Effacer toutes mes réponses</button></div>'+
    '<ol class="x-method"><li>Faits</li><li>Problématique</li><li>Règles de droit</li><li>Application</li><li>Solution</li></ol><div class="x-body"></div>';
  const T=timer(root,$(".x-timer",root)), body=$(".x-body",root), sel=$(".x-sel",root);
  let cur=null;
  function view(id){
    store._c=id; save(); sel.value=id;
    if(id==="qcm")return qcm();
    const c=D.cases.find(x=>x.id===id)||D.cases[0]; cur=c; sel.value=c.id; T.set(mins(c));
    const k=f=>c.id+":"+f, co=c.correction||{};
    const w=c.methode?STEPS.map(([f,l,h])=>'<div class="x-step"><label><b>'+l+'</b><span>'+h+'</span><textarea class="x-ta" data-k="'+k(f)+'" rows="'+(f==="regles"||f==="application"?6:3)+'">'+esc(store[k(f)]||"")+'</textarea></label><div class="x-corr" hidden><b>Corrigé</b><div>'+propre(co[f])+'</div></div></div>').join("")
      :'<div class="x-step"><label><b>Ta réponse</b><span>Sans la méthode du cas pratique : réponds question par question.</span><textarea class="x-ta" data-k="'+k("libre")+'" rows="10">'+esc(store[k("libre")]||"")+'</textarea></label><div class="x-corr" hidden><b>Corrigé</b><div>'+propre(String(co.libre||"").replace(/\n/g,"<br>"))+'</div></div></div>';
    body.innerHTML='<div class="x-meta"><span class="chip">'+esc(c.seance)+'</span><span class="chip">'+esc(c.theme)+'</span>'+(c.examen?'<span class="chip gold">'+esc(c.examen)+'</span>':"")+
      (c.officiel?'<span class="chip gold">Corrigé officiel Blackboard</span>':'<span class="chip">Pas de corrigé officiel : corrigé proposé d\'après le cours</span>')+'</div>'+
      '<h3 class="x-h">'+esc(c.titre)+'</h3><div class="x-enonce">'+String(c.enonce).split("\n\n").map(p=>'<p>'+esc(p)+'</p>').join("")+'<ul>'+c.questions.map(q=>'<li><b>'+esc(q)+'</b></li>').join("")+'</ul></div>'+
      '<div class="x-write">'+w+'</div><div class="x-bar"><button type="button" class="btn gold" data-x="cmp">Comparer avec le corrigé</button><button type="button" class="btn" data-x="clr">Effacer ma copie</button><button type="button" class="btn" data-x="next">Cas suivant →</button></div>'+
      '<div class="x-after" hidden>'+(c.analyse?'<div class="x-box"><b>Application à ce sujet</b><p>'+propre(c.analyse)+'</p></div>':"")+(c.bonus?'<div class="x-box"><p>'+propre(c.bonus)+'</p></div>':"")+
      '<div class="x-box"><b>Notions attendues</b><p class="help">Repérées automatiquement dans ta copie.</p><div class="x-kw"></div></div>'+
      (c.methode?'<div class="x-box"><b>Auto-évaluation (grille officielle)</b><div class="x-grille">'+GRILLE.map(([g,m],i)=>'<label><span>'+g+'</span><output>'+(store[k("g"+i)]||0)+' / '+m+'</output><input type="range" min="0" max="'+m+'" step="'+(m>2?0.5:0.1)+'" value="'+(store[k("g"+i)]||0)+'" data-k="'+k("g"+i)+'"></label>').join("")+'</div><p class="x-tot">Total : <b>0</b> / 20</p></div>':"")+'</div>';
    if(store[k("vu")])cmp(false); sumG();
  }
  function cmp(scroll){$$(".x-corr",body).forEach(e=>e.hidden=false);$(".x-after",body).hidden=false;
    const txt=norm($$(".x-ta",body).map(t=>t.value).join(" "));
    $(".x-kw",body).innerHTML=cur.cles.map(wd=>{const n=norm(wd),st=n.length>6?n.slice(0,-2):n,ok=txt.includes(st);return '<span class="'+(ok?"y":"no")+'">'+(ok?"✓ ":"✗ ")+esc(wd)+'</span>'}).join("");
    if(scroll){const f=$(".x-corr",body);if(f)f.scrollIntoView({block:"center"})}}
  function sumG(){const t=$$(".x-grille input",body).reduce((a,i)=>a+ +i.value,0),g=$(".x-tot b",body);if(g)g.textContent=(Math.round(t*10)/10).toLocaleString("fr-FR")}
  function qcm(){T.set(10);cur=null;
    const sh=(o,i)=>{const r=o.map((x,j)=>[x,j]);let s=i*7919+13;for(let a=r.length-1;a>0;a--){s=s*16807%2147483647;const b=s%(a+1);[r[a],r[b]]=[r[b],r[a]]}return r};
    body.innerHTML='<div class="x-meta"><span class="chip">CC1 2026-2027</span><span class="chip gold">Réponses officielles</span></div><h3 class="x-h">QCM du CC1 : 24 questions</h3>'+
      '<ol class="x-qcm">'+D.qcm.map(([q,o],i)=>'<li data-a="0"><p>'+esc(q)+'</p><div class="x-opts">'+sh(o,i).map(([x,j])=>'<label><input type="radio" name="dq'+i+'" value="'+j+'"'+(store["q"+i]==j?" checked":"")+'> '+esc(x)+'</label>').join("")+'</div></li>').join("")+'</ol>'+
      '<div class="x-bar"><button type="button" class="btn gold" data-x="qok">Corriger</button><button type="button" class="btn" data-x="qclr">Recommencer</button><span class="x-score"></span></div>'}
  root.addEventListener("input",e=>{const t=e.target;if(t.dataset.k){store[t.dataset.k]=t.type==="range"?+t.value:t.value;save()}
    if(t.type==="range"){t.previousElementSibling.textContent=(+t.value).toLocaleString("fr-FR")+" / "+t.max;sumG()}});
  root.addEventListener("change",e=>{const t=e.target;if(t===sel){view(sel.value);return}if(t.type==="radio"&&t.name.startsWith("dq")){store["q"+t.name.slice(2)]=t.value;save()}});
  root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
    if(b.classList.contains("x-go"))return T.toggle();if(b.classList.contains("x-rz"))return T.set(cur?mins(cur):10);
    if(b.classList.contains("x-wipe")){ resetAll(b,KEY,()=>{ const keep=store._c; store={}; view(keep||D.cases[0].id); }); return; }
    const x=b.dataset.x;
    if(x==="cmp"){cmp(true);store[cur.id+":vu"]=1;save()}
    else if(x==="clr"){Object.keys(store).filter(k=>k.startsWith(cur.id+":")).forEach(k=>delete store[k]);save();view(cur.id)}
    else if(x==="next"){const i=D.cases.indexOf(cur);view(i+1<D.cases.length?D.cases[i+1].id:"qcm");root.scrollIntoView({block:"start"})}
    else if(x==="qok"){let g=0;$$(".x-qcm li",body).forEach(li=>{const c=$("input:checked",li),ok=!!c&&c.value==="0";if(ok)g++;$$("label",li).forEach(l=>{const v=$("input",l).value;l.classList.toggle("good",v==="0");l.classList.toggle("bad",!!c&&c.value===v&&!ok)})});$(".x-score",body).textContent=g+" / 24"}
    else if(x==="qclr"){Object.keys(store).filter(k=>/^q\d+$/.test(k)).forEach(k=>delete store[k]);save();qcm()}
  });
  view(store._c||D.cases[0].id);
}

window.QGExo={mount(revisions){
  const root=document.getElementById("exoRoot"); if(!root||root.dataset.on) return;
  const it=(revisions||[]).find(r=>r.id===root.dataset.id); if(!it) return;
  root.dataset.on="1";
  let D; try{ D=typeof it.data==="string"?JSON.parse(it.data):it.data; }catch(_){ root.innerHTML='<div class="empty"><b>Exercice illisible</b></div>'; return; }
  if(it.kind==="compta") compta(root,D,it.id); else if(it.kind==="droit") droit(root,D,it.id);
}};
})();
