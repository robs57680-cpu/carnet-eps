// Carnet d'entraînement EPS : application (élève, prof, développeur)
import * as fb from "./fb.js?v=2026.12.07-13";
import { DEV_EMAIL, STUDENT_DOMAIN } from "./config.js?v=2026.12.07-13";
import { qrSvg } from "./qr.js?v=2026.12.07-13";
const APP_VERSION="2026.12.07-13";
/* 2026.12.07-9 : déclarées ici car render() les utilise dès le démarrage (sinon plantage → chargement sans fin) */
let OBS_W=null,OBS_WK="",OBS_L=[];let WL=null,WL_REQ=false;

/* ---------- Référentiel (paramètres par défaut, modifiables dans l'onglet Prof) ---------- */
const DEF_SETTINGS={tol:5,themes:{
  technique:{label:"Technique",desc:"Tonification et amélioration des mouvements",reps:[8,15],pct:[40,60]},
  cardio:{label:"Cardiovasculaire",desc:"Capacités cardio et endurance de force",reps:[15,30],pct:[30,50]},
  force:{label:"Puissance / Force",desc:"Force et VO2max",reps:[3,6],pct:[70,90]}}};
const RX={1:1,2:2,3:3,4:5};
const FACE={1:"🙁",2:"😐",3:"🙂",4:"😄"};
const REPART={"2-6":[2,6],"4-4":[4,4],"6-2":[6,2]};
const AFL3_LABELS={1:"Le spectateur",2:"L'animateur sportif",3:"Le coach sportif",4:"Le prof"};
const AFL2_LABELS={1:"Insuffisant",2:"Partiel",3:"Adapté",4:"Optimal"};
const CRITERES={
 afl2:{titre:"AFL2 · S'entraîner : échauffement et analyse",items:{
  1:["Échauffement inexistant ou inadapté à la pratique.","Carnet d'entraînement absent ou avec trop peu d'informations pour permettre une progression."],
  2:["Échauffement partiellement adapté : il ne permet pas d'être prêt pour la suite de l'entraînement.","Carnet partiellement rempli : informations inexactes ou trop peu précises pour une bonne utilisation."],
  3:["Échauffement adapté et cohérent pour la pratique.","Carnet complet mais analyse manquant de précision, ce qui pénalise la conception des séances suivantes."],
  4:["Échauffement adapté et cohérent pour la pratique.","Carnet complet permettant une conception optimale et une progression au fil des séances."]}},
 afl3:{titre:"AFL3 · Coopérer : partenaire, juge et coach",items:{
  1:["J'agis seul et pour moi-même, ou j'interagis dangereusement avec mes partenaires.","Je suis placé loin de mon partenaire, pas concerné, je manque parfois de respect (je discute, je reste assis). La sécurité n'est pas assurée.","Je ne sais pas dire le nombre de répétitions ou de séries, le placement de la respiration, les trajets moteurs.","Mon évaluation est aléatoire ou absente, je ne repère pas les freins à la réussite.","Pas de conseils ou des conseils inadaptés, quelques encouragements sans penser à la sécurité (« vas-y tu vas battre mon record »). Non fiable."],
  2:["Je collabore avec mon partenaire sur l'organisation, ponctuellement ou de manière inadaptée.","Je suis placé près de mon partenaire mais inactif, je reste souvent à la même place.","Je perds parfois des informations (répétitions, respiration…) faute d'attention continue. Des erreurs, des vérifications nécessaires.","Mon évaluation de mon camarade est erronée, sans lien avec les thèmes. Je repère peu les freins à la réussite.","Impliqué mais conseils génériques, plutôt des encouragements (« c'est bien », « allez, encore deux répétitions »). Hésitant."],
  3:["Je suis disponible et réactif pour observer et aider mon partenaire à partir d'indicateurs simples.","Je suis placé près de mon partenaire et actif la plupart du temps.","J'indique le nombre de séries, de répétitions, le temps de récupération. Je repère un trajet moteur, une respiration, un placement non conforme ou dangereux.","Mon évaluation se rapproche de celle de l'enseignant mais n'est pas assez reliée aux thèmes d'entraînement. Je repère certains problèmes.","Conseils globalement justes selon l'analyse de la prestation (ressentis) et de quelques paramètres. Assez fiable."],
  4:["Je conseille mon partenaire à partir d'indicateurs précis et pertinents (je relie les données et ce que j'observe).","Je suis placé près de mon partenaire, actif, et je me déplace pour relever les indicateurs et vérifier qu'il n'y a pas de danger. Recueil de données fiable.","Attentif et impliqué : j'évalue mon camarade et je remarque les mêmes éléments que l'enseignant.","J'explique et j'exploite cette évaluation pour guider mon camarade.","Sûr, conseils adaptés, j'anticipe la sécurité, je suis réactif."]}}};
const WU_CATS={cardio:"Mise en route cardio",mobilite:"Mobilité articulaire",activation:"Activation / gainage",specifique:"Spécifique au WOD"};
const TYPES={haltero:"Haltérophilie",gym:"Gymnique / PDC",cardio:"Cardio (rameur…)"};
const PARAMS={charge:"Charge",reps:"Répétitions",exercice:"Exercice",repos:"Repos / rythme"};

/* ---------- Utilitaires ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>Math.random().toString(36).slice(2,9);
function load(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
/* Temps : « 4:30 », « 4'30 », « 4'30" », « 4’30’’ », « 4 min 30 », « 4' » = 4 min 30 s / 4 min ; un nombre seul = secondes (2026.11.21-16) */
function parseT(v){if(v===undefined||v===null)return NaN;v=String(v).trim().toLowerCase().replace(/\s+/g,"");if(!v)return NaN;
  v=v.replace(/(''|’’|′′|"|″|”|“|s|sec)$/,"").replace(/(mn|min|m|'|’|′|‘|´)/,":").replace(",",".");if(v.endsWith(":"))v+="0";
  if(v.includes(":")){const[a,b]=v.split(":");const m=+a,s=+b;return a===""||b===""||isNaN(m)||isNaN(s)||s>=60?NaN:m*60+s}
  if(/^\d+([.]\d+)?$/.test(v))return +v;return NaN}
function fmtT(s){if(s===null||s===undefined||isNaN(s))return"–";s=Math.round(s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function fmtP(s){if(s===null||s===undefined||isNaN(s))return"–";const t=Math.round(s*10)/10,m=Math.floor(t/60),r=t-m*60;return m+":"+(r<10?"0":"")+r.toFixed(1).replace(".",",")}
const num=v=>v===""||v===null||v===undefined?NaN:+String(v).replace(",",".");
const fmtN=n=>(Math.round(n*10)/10).toString().replace(".",",");
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ").trim();
function setPath(o,p,v){const ks=p.split(".");let a=o;for(let i=0;i<ks.length-1;i++){if(a[ks[i]]==null)a[ks[i]]={};a=a[ks[i]]}a[ks[ks.length-1]]=v}
function toast(msg){const t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,2600)}
const today=()=>new Date().toISOString().slice(0,10);
const fmtDate=d=>{if(!d)return"Sans date";const[y,m,j]=d.split("-");return`${j}/${m}/${y}`};
const MOUTH={1:'<path d="M40 83 Q60 66 80 83" fill="none" stroke="url(#sm-e1)" stroke-width="6" stroke-linecap="round"/>',
  2:'<path d="M38 77 Q60 72 82 77" fill="none" stroke="url(#sm-e2)" stroke-width="6" stroke-linecap="round"/>',
  3:'<path d="M40 72 Q60 86 80 72" fill="none" stroke="url(#sm-e3)" stroke-width="6" stroke-linecap="round"/>',
  4:'<path d="M35 67 Q60 101 85 67 Q60 75 35 67 Z" fill="url(#sm-e4)" stroke="url(#sm-e4)" stroke-width="3" stroke-linejoin="round"/>'};
const smRing=g=>`<circle cx="60" cy="60" r="56" fill="#fff"/><circle cx="60" cy="60" r="44" fill="none" stroke="${g}" stroke-width="10.5" stroke-dasharray="11 6.3" transform="rotate(-96 60 60)"/>`;
const stamp=(d,sm)=>d?`<span class="stamp d${d}${sm?" sm":""}" role="img" title="Degré ${d}" aria-label="Degré ${d}"><svg viewBox="0 0 120 120" aria-hidden="true">${smRing(`url(#sm-r${d})`)}<ellipse cx="46" cy="50" rx="6.5" ry="8" fill="url(#sm-e${d})"/><ellipse cx="74" cy="50" rx="6.5" ry="8" fill="url(#sm-e${d})"/>${MOUTH[d]}</svg></span>`
  :`<span class="stamp d0${sm?" sm":""}" role="img" title="À compléter" aria-label="À compléter"><svg viewBox="0 0 120 120" aria-hidden="true">${smRing("#a7adb3")}<text x="60" y="76" text-anchor="middle" font-size="46" font-weight="800" fill="#8a9097" font-family="system-ui,sans-serif">?</text></svg></span>`;

/* ---------- Modèle ---------- */
function blankTour(){return{passage:null,noRep:0,adapt:null}}
function blankSeance(theme){return{id:uid(),ordre:Date.now(),date:today(),theme:theme||"cardio",epreuve:false,valide:false,
  echauffement:{exos:[{nom:"",duree:"",cat:"cardio"}],pret:""},
  wod:{nbTours:4,tempsTour:"",exos:[{nom:"",type:"haltero",reps:"",charge:""},{nom:"",type:"gym",reps:"",charge:"",niveau:""},{nom:"",type:"cardio",reps:"",charge:"",niveau:""}]},
  real:{tours:[],ressentiCharge:"",rpe:""},analyse:{reussite:"",difficulte:"",regulation:""},autoeval:{afl2:null,afl3:null}}}
function blankProfil(){return{projet:"",repartition:"4-4",rms:[{nom:"",kg:""}]}}

/* ---------- Chrono ---------- */
const chrono={run:false,start:0,acc:0,t:0,key:null,real:false,cid:null,sid:null};
const elapsed=()=>(chrono.acc+(chrono.run?Date.now()-chrono.start:0))/1000;
function fmtC(s){const t=Math.floor(s*10)/10,m=Math.floor(t/60),r=t-m*60;return String(m).padStart(2,"0")+":"+(r<10?"0":"")+r.toFixed(1).replace(".",",")}
// Chrono « en direct » vu par le prof (.chrono-lv : data-run / data-start / data-acc)
const lvSec=o=>o?((+o.acc||0)+(o.run?Date.now()-(+o.start||0):0))/1000:0;
setInterval(()=>{const t=fmtC(elapsed());document.querySelectorAll("#chrono-v,.chrono-v").forEach(el=>{if(el.textContent!==t)el.textContent=t});
  document.querySelectorAll(".chrono-lv").forEach(el=>{const x=fmtC(lvSec({run:el.dataset.run==="1",start:el.dataset.start,acc:el.dataset.acc}));if(el.textContent!==x)el.textContent=x})},100);
/* 2026.11.29-1 : chrono de l'observateur (feuille d'observation) : ±1 s pour se caler sur le chrono général
   2026.11.29-2 : le chrono appartient à la page (carnetId__sid) : rangé dans valeurs.obsChrono {run,start,acc,t} (Firestore + appareil),
   il continue de tourner si l'observateur quitte la page ou l'appli (temps calculé à partir de l'heure de départ) et se retrouve
   au retour, même sur un autre téléphone ; publié aussi dans chronos/{carnetId__sid} pour que le prof voie les fiches en cours. */
function chBind(key,s,real,cid,sid){const r=s&&s.valeurs&&s.valeurs.obsChrono;chrono.real=!!real;chrono.cid=cid||null;chrono.sid=sid||null;
  if(chrono.key!==key){chrono.key=key;chrono.run=false;chrono.start=0;chrono.acc=0;chrono.t=0;let o=null;
    if(real){try{o=JSON.parse(localStorage.getItem("obsChrono:"+key)||"null")}catch(e){}}
    if(r&&(!o||(+r.t||0)>(+o.t||0)))o=r;
    if(o&&Date.now()-(+o.t||+o.start||0)<6*3600e3){chrono.run=!!o.run;chrono.start=+o.start||0;chrono.acc=+o.acc||0;chrono.t=+o.t||0}return}
  // Mise à jour venue d'un autre appareil (même page) : la plus récente l'emporte
  if(r&&(+r.t||0)>chrono.t){chrono.run=!!r.run;chrono.start=+r.start||0;chrono.acc=+r.acc||0;chrono.t=+r.t||0}}
let chPubT=null;
function chPersist(){chrono.t=Date.now();const st={run:chrono.run,start:chrono.start,acc:chrono.acc,t:chrono.t};if(!chrono.real||!chrono.key)return;
  try{localStorage.setItem("obsChrono:"+chrono.key,JSON.stringify(st))}catch(e){}
  const s=data&&data.seances?data.seances.find(x=>x.id===chrono.sid):null;
  if(s&&MOD&&s.valeurs&&!s.valide&&carnetId===chrono.cid){s.valeurs.obsChrono=st;save()}
  clearTimeout(chPubT);chPubT=setTimeout(()=>chPub(st),300)}
async function chPub(st){const cid=chrono.cid,sid=chrono.sid;if(!cid||!sid||!me||!fb.setChrono)return;let d;
  if(COACH&&coachCtx)d={eleveUids:[coachCtx.eleveUid].filter(Boolean),eleveLogin:coachCtx.eleveLogin||"",classeId:coachCtx.classeId||me.classeId||"",activite:coachCtx.activite||"",coachUid:me.uid,coachLogin:me.login||""};
  else if(carnetDoc&&carnetDoc.id===cid)d={eleveUids:(carnetDoc.membres||[carnetDoc.eleveUid]).filter(Boolean),eleveLogin:(carnetDoc.logins||[]).join(", ")||me.login||"",classeId:carnetDoc.classeId||me.classeId||"",activite:carnetDoc.activite||activite||"",coachUid:"",coachLogin:""};
  else return;
  const s=data&&data.seances?data.seances.find(x=>x.id===sid):null,i=s?data.seances.indexOf(s):-1;
  try{await fb.setChrono(cid+"__"+sid,{...d,carnetId:cid,sid,profId:me.profId||(carnetDoc&&carnetDoc.profId)||"",titre:(MOD&&MOD.titre)||"",date:(s&&s.date)||"",page:COACH?0:i+1,run:!!st.run,start:+st.start||0,acc:+st.acc||0,t:+st.t||Date.now()})}catch(e){console.warn("chrono",e)}}
/* 2026.11.30-2 : toute page enregistrée par l'élève (même sans observateur ni chrono) apparaît dans « Fiches en cours » du prof. */
const FLT={};
function ficheLive(ids){if(!fb.majChrono||!me||me.role!=="eleve"||!MOD||!carnetDoc||carnetDoc.id!==carnetId||!data||!data.seances)return;
  (ids||[]).forEach(sid=>{const s=data.seances.find(x=>x.id===sid);if(!s)return;const k=carnetId+"__"+sid;if(Date.now()-(FLT[k]||0)<20000)return;FLT[k]=Date.now();
    fb.majChrono(k,{carnetId,sid,profId:carnetDoc.profId||me.profId||"",classeId:carnetDoc.classeId||me.classeId||"",eleveUids:(carnetDoc.membres||[carnetDoc.eleveUid]).filter(Boolean),
      eleveLogin:(carnetDoc.logins||[]).join(", ")||me.login||"",activite:carnetDoc.activite||activite||"",titre:MOD.titre||"",date:s.date||"",page:data.seances.indexOf(s)+1,fiche:true,valide:!!s.valide,maj:Date.now()}).catch(e=>console.warn("fiche en cours",e))})}
function chAdj(d){const e=elapsed();if(e+d<0)d=-e;chrono.acc+=d*1000;chPersist()}
// Chrono en lecture seule (vue « en direct » du prof)
function chronoLive(o){o=o||{};return`<div class="chrono obs live" aria-label="Chronomètre de l'observateur"><span class="v chrono-lv" data-run="${o.run?1:0}" data-start="${+o.start||0}" data-acc="${+o.acc||0}">${fmtC(lvSec(o))}</span><span class="live-st">${o.run?"● En cours":lvSec(o)>0?"⏸ Arrêté":"Pas lancé"}</span></div>`}
let OBSBAR=false;
// Champs « temps » remplis par l'observateur (cases temps, colonnes temps d'un tableau)
const obsTimeField=f=>f.coach&&(f.type==="temps"||(f.type==="tableau"&&(f.colonnes||[]).some(c=>c.type==="temps")));
const obsHasTime=M=>!!(M&&M.sections&&M.sections.some(S=>S.champs.some(obsTimeField)));
const obsPasOn=(f,L)=>!L&&!!f.coach&&(COACH||SBXOBS||OBSBAR)&&(chrono.run||elapsed()>0);
const obsFinal=f=>/final|arriv|total|fin\b/i.test((f.id||"")+" "+(f.label||""));
/* 2026.12.07-1 : « 🏁 Arrivée » oublié : la case de temps final vide reçoit le dernier temps noté (dernier « Passage », case de temps ou tour). */
function gAutoFin(M,s){if(!M||!M.sections||!s||!s.valeurs)return false;let ch=false;const fins=[],T=[],rowFin=[];
  /* 2026.12.07-4 : aussi les colonnes « Arrivée » d'un tableau (rempli ligne par ligne) et les lignes nommées « Arrivée » ; la case n'a plus besoin d'être cochée « observateur » */
  const isFinTxt=x=>/arriv|temps final|\bfinal\b/i.test(String(x??""));
  M.sections.forEach(S=>{const o=s.valeurs[S.id]||{};S.champs.forEach(f=>{const v=o[f.id];
    if(f.type==="temps"){if(obsFinal(f)){if(!String(v??"").trim())fins.push([o,f.id])}else T.push(parseT(v))}
    else if(f.type==="tableau"&&Array.isArray(v)){const tc=(f.colonnes||[]).filter(c=>c.type==="temps"),fc=tc.filter(obsFinal),oc=tc.filter(c=>!obsFinal(c)),lc=(f.colonnes||[]).filter(c=>c.type!=="temps");
      v.forEach(r=>{if(!r)return;const rt=oc.map(c=>parseT(r[c.id])).filter(x=>x>0);T.push(...rt);
        const lab=lc.some(c=>isFinTxt(r[c.id]));
        if(lab)oc.forEach(c=>{if(!String(r[c.id]??"").trim())rowFin.push([r,c.id,null])});
        fc.forEach(c=>{if(!String(r[c.id]??"").trim())rowFin.push([r,c.id,rt.length&&v.length>1?Math.max(...rt):null])})})}
    else if(f.type==="passages"&&Array.isArray(v))v.forEach(x=>T.push(num(x&&x.passage)))})});
  const m=Math.max(-1,...T.filter(x=>x>0));
  fins.forEach(([o,id])=>{if(m>0){o[id]=fmtT(Math.floor(m));ch=true}});
  rowFin.forEach(([r,id,own])=>{const x=own>0?own:m;if(x>0){r[id]=fmtT(Math.floor(x));ch=true}});if(gAutoCap(M,s))ch=true;return ch}
/* 2026.12.07-8 : time cap : temps d'arrivée < time cap (ex. 11:03 < 15') → la case « 0 — parcours terminé » se coche toute seule. */
function gAutoCap(M,s){if(!M||!M.sections||!s||!s.valeurs)return false;let fin=-1,ch=false;
  M.sections.forEach(S=>{const o=s.valeurs[S.id]||{};S.champs.forEach(f=>{const v=o[f.id];
    if(f.type==="temps"&&obsFinal(f)){const t=parseT(v);if(t>0)fin=Math.max(fin,t)}
    else if(f.type==="tableau"&&Array.isArray(v))(f.colonnes||[]).filter(c=>c.type==="temps"&&obsFinal(c)).forEach(c=>v.forEach(r=>{const t=r?parseT(r[c.id]):NaN;if(t>0)fin=Math.max(fin,t)}))})});
  if(!(fin>0))return false;
  M.sections.forEach(S=>{const o=s.valeurs[S.id]=s.valeurs[S.id]||{};S.champs.forEach(f=>{if(f.type!=="choix")return;const op=f.options||[];if(op.length<2)return;
    const txt=[f.label,f.aide,f.desc,op[0]].filter(Boolean).join(" ");
    if(!(/time\s*-?\s*cap/i.test(txt)||(/termin|fini/i.test(op[0])&&op.slice(1).some(x=>/exo|atelier/i.test(x)))))return;
    const mm=txt.match(/(\d+(?:[.,]\d+)?)\s*(?:'|’|′|min)/i);if(!mm)return;const cap=parseFloat(mm[1].replace(",","."))*60;
    if(cap>0&&fin<cap&&!String(o[f.id]??"").trim()){o[f.id]=op[0];ch=true}})});return ch}
function chronoBar(obs){const runBtn=chrono.run?`<button class="btn stop" data-act="chStop">Arrêt</button>`:`<button class="btn go" data-act="chGo">${elapsed()>0?"Reprendre":"Départ"}</button>`;
  return`<div class="chrono${obs?" obs":""}" aria-label="Chronomètre"><span class="v chrono-v">${fmtC(elapsed())}</span>${obs?`<button class="btn adj" data-act="chAdj" data-d="-1" aria-label="Reculer d'une seconde">−1</button><button class="btn adj" data-act="chAdj" data-d="1" aria-label="Avancer d'une seconde">+1</button>`:""}${runBtn}<button class="btn rz" data-act="chReset" ${chrono.run?"disabled":""}>${obs?"↺":"Réinit."}</button></div>`}

/* ---------- Correction automatique ---------- */
function rmFor(p,name){const r=(p.rms||[]).find(r=>r.nom&&norm(r.nom)===norm(name));return r&&num(r.kg)>0?num(r.kg):NaN}
function nT(s){return Math.max(0,Math.min(12,parseInt(s.wod.nbTours)||0))}
function syncTours(s){const n=nT(s);s.real.tours=s.real.tours||[];while(s.real.tours.length<n)s.real.tours.push(blankTour())}
function durations(s){const n=nT(s),T=(s.real.tours||[]).slice(0,n);return T.map((t,i)=>{const p=num(t.passage),q=i?num(T[i-1].passage):0;return p>0&&(i===0||q>0)?p-q:NaN})}
function tourDeg(d,prev,tol){if(isNaN(d)||isNaN(prev))return null;const e=Math.abs(d-prev);return e<=tol?4:e<=2*tol?3:e<=3*tol?2:1}
const adCount=a=>!a?0:(a.params&&a.params.length)||(a.texte&&a.texte.trim()?1:0);
function exoCheck(e,th,p){
  if(e.type==="cardio")return{ok:true,why:"Cardio : volume libre"};
  const r=num(e.reps);if(!(r>0))return{ok:null,why:"Répétitions manquantes"};
  let pct=null;
  if(e.type==="haltero"){const c=num(e.charge),rm=rmFor(p,e.nom);
    if(!(c>0))return{ok:null,why:"Charge manquante"};
    if(!(rm>0))return{ok:null,why:`1RM de « ${e.nom} » absent du profil`};pct=Math.round(c/rm*100)}
  if(r<th.reps[0]||r>th.reps[1])return{ok:false,pct,why:`${r} rép. hors repère ${th.reps[0]}–${th.reps[1]}`};
  if(pct!==null&&(pct<th.pct[0]||pct>th.pct[1]))return{ok:false,pct,why:`${pct} % du 1RM hors repère ${th.pct[0]}–${th.pct[1]} %`};
  return{ok:true,pct,why:pct!==null?`${r} rép. à ${pct} % du 1RM`:`${r} rép.`}}
function correct(s,p,st){
  const th=st.themes[s.theme]||st.themes.cardio,tol=num(st.tol)||5;
  const n=nT(s),prev=parseT(s.wod.tempsTour),T=(s.real.tours||[]).slice(0,n),D=durations(s);
  const done=T.filter(t=>num(t.passage)>0).length,term=n>0&&done===n;
  const C=[];const add=(dom,key,label,deg,msg,tip)=>C.push({dom,key,label,deg,rx:deg?RX[deg]:0,msg,tip:deg?tip:""});
  const filled=D.filter(d=>!isNaN(d)),inTime=D.filter(d=>!isNaN(d)&&Math.abs(d-prev)<=tol).length;
  const late=filled.filter(d=>d-prev>tol).length,early=filled.filter(d=>prev-d>tol).length;
  const repTip=late>=early?"Tu dépasses le temps prévu : enlève 1 à 3 répétitions sur l'exercice le plus long.":"Tu finis en avance : ajoute 1 à 3 répétitions pour utiliser tout le temps prévu.";
  // Charge
  const halt=s.wod.exos.find(e=>e.type==="haltero"&&e.nom);
  if(!halt)add("Concevoir","charge","Charge d'entraînement",null,"Ajoute un exercice d'haltérophilie à ton WOD.");
  else if(!done)add("Concevoir","charge","Charge d'entraînement",null,"Enregistre tes temps de passage.");
  else if(!term)add("Concevoir","charge","Charge d'entraînement",1,`WOD non terminé (${done}/${n} tours) : la charge ne t'a pas permis d'aller au bout.`,"Baisse la charge de l'haltéro d'environ 10 %.");
  else if(s.real.ressentiCharge==="legere")add("Concevoir","charge","Charge d'entraînement",1,"Charge jugée trop légère pour ton thème.","Augmente la charge de 2,5 à 5 kg.");
  else{const f=D.findIndex(d=>!isNaN(d)&&d-prev>tol);
    if(f<0)add("Concevoir","charge","Charge d'entraînement",4,"Charge adaptée : rythme tenu jusqu'au dernier tour.","Garde cette charge, ou teste +2,5 kg si l'effort te paraît facile.");
    else if(f>=n-2)add("Concevoir","charge","Charge d'entraînement",3,`Tu perds le rythme sur les 2 derniers tours (dès le tour ${f+1}).`,"Baisse légèrement la charge de l'haltéro (−2,5 kg).");
    else if(f>=Math.floor(n/2))add("Concevoir","charge","Charge d'entraînement",2,`Rythme perdu à partir de la moitié du WOD (tour ${f+1}).`,"Baisse la charge de l'haltéro d'environ 10 %.");
    else add("Concevoir","charge","Charge d'entraînement",1,`Rythme perdu dès le début (tour ${f+1}) : charge inadaptée.`,"Baisse nettement la charge (−15 à −20 %).")}
  // Répétitions
  if(!n||isNaN(prev))add("Concevoir","reps","Nombre de répétitions",null,"Renseigne le nombre de tours et le temps prévu par tour.");
  else if(!filled.length)add("Concevoir","reps","Nombre de répétitions",null,"Enregistre tes temps de passage.");
  else{const fr=inTime/n,d=fr>=1&&term?4:fr>=2/3?3:fr>=1/2?2:1;
    add("Concevoir","reps","Nombre de répétitions",d,`${inTime} tour${inTime>1?"s":""} sur ${n} dans le temps prévu (± ${tol} s).`,d===4?"Répétitions bien dosées : garde ce volume.":repTip)}
  // Thème
  const named=s.wod.exos.filter(e=>e.nom),checks=named.slice(0,3).map(e=>({e,r:exoCheck(e,th,p)}));
  if(named.length<3)add("Concevoir","theme","Thème d'entraînement",null,"Conçois 3 exercices.");
  else if(checks.some(x=>x.r.ok===null))add("Concevoir","theme","Thème d'entraînement",null,checks.find(x=>x.r.ok===null).r.why+".");
  else{const bad=checks.filter(x=>!x.r.ok),d=[4,3,2,1][bad.length];
    add("Concevoir","theme","Thème d'entraînement",d,bad.length?`Inadapté au thème ${th.label} : `+bad.map(x=>`${x.e.nom} (${x.r.why})`).join(" ; ")+".":`Les 3 exercices respectent les repères du thème ${th.label}.`,
      bad.length?`Repères ${th.label} : ${th.reps[0]} à ${th.reps[1]} répétitions, haltéro à ${th.pct[0]}–${th.pct[1]} % du 1RM.`:"")}
  // Adaptation
  const pa=T.reduce((a,t)=>a+adCount(t.adapt),0);
  if(!done)add("Concevoir","adapt","Adaptation",null,"Réalise ton WOD.");
  else{const d=pa<=0?4:pa===1?3:pa===2?2:1;add("Concevoir","adapt","Adaptation",d,pa<=0?"Aucune adaptation nécessaire pendant le WOD.":`${pa} paramètre${pa>1?"s":""} modifié${pa>1?"s":""} pendant le WOD.`,pa>0?"Intègre ces changements dans la conception de ta prochaine séance.":"")}
  // Gestuelle
  const nr=T.reduce((a,t)=>a+(num(t.noRep)||0),0);
  if(!done)add("Réaliser","gest","Gestuelle technique",null,"Réalise ton WOD avec un juge qui compte les NO REP.");
  else{const d=nr<=2?4:nr<=4?3:nr<=6?2:1;add("Réaliser","gest","Gestuelle technique",d,`${nr} NO REP sur l'ensemble du WOD.`,d<4?"Ralentis sur l'exercice qui cause les NO REP et demande à ton juge pourquoi.":"")}
  // Décalage
  if(!n||isNaN(prev)||!filled.length)add("Réaliser","decal","Décalage avec le temps prévu",null,"Enregistre tes temps de passage.");
  else{const off=n-inTime,d=off===0?4:off===1?3:off<=3?2:1;
    add("Réaliser","decal","Décalage avec le temps prévu",d,off===0?`Tous les tours à ± ${tol} s du temps prévu.`:`${off} tour${off>1?"s":""} décalé${off>1?"s":""} de plus de ${tol} s.`,off?repTip:"")}
  const rx=C.reduce((a,c)=>a+c.rx,0);
  return{C,rx,note:rx<6?0:Math.min(12,(rx-5)*0.5),complete:C.every(c=>c.deg),checks,nr,pa,inTime,n,done,D,prev,tol,th}}
const crit=(r,k)=>r.C.find(c=>c.key===k);

/* AFL2 : échauffement + qualité du carnet */
function wuEval(s){const ex=(s.echauffement.exos||[]).filter(e=>e.nom);const dur=ex.reduce((a,e)=>a+(num(e.duree)||0),0);
  const cats=new Set(ex.map(e=>e.cat)),spe=cats.has("specifique");let d,msg;
  if(!ex.length||dur<4){d=1;msg="Échauffement absent ou trop court."}
  else if(!spe||cats.size<2||dur<8){d=2;msg=!spe?"Il manque une partie spécifique (mouvements du WOD à vide ou en charge légère).":dur<8?`Échauffement trop court (${fmtN(dur)} min, vise 8 min ou plus).`:"Varie les contenus : cardio, mobilité, activation, spécifique."}
  else if(cats.size===4&&dur>=10&&s.echauffement.pret==="oui"){d=4;msg=`Rituel complet (${fmtN(dur)} min, 4 contenus) et tu te sens prêt·e.`}
  else{d=3;msg=`Échauffement adapté (${fmtN(dur)} min).`+(cats.size<4?" Ajoute : "+Object.keys(WU_CATS).filter(k=>!cats.has(k)).map(k=>WU_CATS[k].toLowerCase()).join(", ")+".":dur<10?" Vise 10 min.":" Indique si tu te sens prêt·e.")}
  return{d,dur,msg}}
function analyseEval(s){const a=s.analyse,hints=[];let sc=0;
  if((a.reussite||"").trim().length>=15)sc++;else hints.push("décris ce qui a fonctionné");
  if((a.difficulte||"").trim().length>=15)sc++;else hints.push("explique ta difficulté principale");
  const r=(a.regulation||"").toLowerCase();
  if(/\d/.test(r)&&/(kg|charge|r[ée]p|temps|tour|sec|\bs\b|r[ée]cup|repos|exercice|calorie)/.test(r))sc++;else hints.push("chiffre ta régulation (ex. : passer de 20 à 25 kg)");
  return{score:sc/3,d:sc===3?4:sc===2?3:sc===1?2:1,hints}}
function completeness(s,p){const w=s.wod,n=nT(s),T=(s.real.tours||[]).slice(0,n);
  const checks=[(s.echauffement.exos||[]).some(e=>e.nom&&e.duree),!!s.echauffement.pret,n>0,!isNaN(parseT(w.tempsTour)),
    w.exos.filter(e=>e.nom&&e.reps).length>=3,w.exos.filter(e=>e.type==="haltero"&&e.nom).every(e=>e.charge&&rmFor(p,e.nom)>0),
    T.some(t=>num(t.passage)>0),!!s.real.ressentiCharge,!!s.real.rpe,!!(s.analyse.reussite||"").trim(),!!(s.analyse.difficulte||"").trim(),!!(s.analyse.regulation||"").trim()];
  return checks.filter(Boolean).length/checks.length}
function afl2(c){const ss=c.seances.filter(s=>s.valide);const max=REPART[c.profil.repartition||"4-4"][0];
  if(!ss.length)return{deg:0,pts:0,max,wu:0,carnet:0,comp:0,ana:0,n:0};
  const wu=Math.round(ss.reduce((a,s)=>a+wuEval(s).d,0)/ss.length);
  const comp=ss.reduce((a,s)=>a+completeness(s,c.profil),0)/ss.length,ana=ss.reduce((a,s)=>a+analyseEval(s).score,0)/ss.length;
  const carnet=comp>=.95&&ana>=.8&&ss.length>=3?4:comp>=.85?3:comp>=.5?2:1;
  const deg=Math.floor((wu+carnet)/2);return{deg,pts:max*deg/4,max,wu,carnet,comp,ana,n:ss.length}}
function lvlPts(c,afl,d){const m=REPART[c.profil.repartition||"4-4"][afl==="afl2"?0:1];return d?m*d/4:0}
function afl2Estime(s,p){const w=wuEval(s).d,comp=completeness(s,p),an=analyseEval(s).score;const c=comp>=.95&&an>=.99?4:comp>=.85?3:comp>=.5?2:1;return Math.floor((w+c)/2)}
function note20(s,c,st){const r=correct(s,c.profil,st),ae=s.autoeval||{};return{r,a2:lvlPts(c,"afl2",ae.afl2),a3:lvlPts(c,"afl3",ae.afl3),tot:r.note+lvlPts(c,"afl2",ae.afl2)+lvlPts(c,"afl3",ae.afl3),ok:!!(ae.afl2&&ae.afl3)}}
function afl1Final(c,st){const ex=me&&me.role!=="eleve"?examPage(c.seances):undefined;if(ex!==undefined){if(!ex)return null;return{...correct(ex,c.profil,st),epreuve:true,seance:ex}}
  const v=c.seances.filter(s=>s.valide),ep=v.filter(s=>s.epreuve);const s=ep.length?ep[ep.length-1]:v[v.length-1];
  if(!s)return null;return{...correct(s,c.profil,st),epreuve:!!ep.length,seance:s}}
function missing(s,p){const m=[],n=nT(s),T=(s.real.tours||[]).slice(0,n),done=T.filter(t=>num(t.passage)>0).length;
  if(!(s.echauffement.exos||[]).some(e=>e.nom&&e.duree))m.push("Ton échauffement");
  if(!n||isNaN(parseT(s.wod.tempsTour)))m.push("Le nombre de tours et le temps prévu par tour");
  if(s.wod.exos.filter(e=>e.nom&&e.reps).length<3)m.push("Les 3 exercices du WOD avec leurs répétitions");
  s.wod.exos.filter(e=>e.type==="haltero"&&e.nom).forEach(e=>{if(!num(e.charge))m.push(`La charge de « ${e.nom} »`);if(!(rmFor(p,e.nom)>0))m.push(`Le 1RM de « ${e.nom} » dans ton profil`)});
  if(done<n)m.push(`Les temps de passage (${done}/${n} tours) : si tu n'as pas terminé le WOD, valide quand même`);
  if(!s.real.ressentiCharge)m.push("Ton ressenti sur la charge");
  if(!(s.analyse.reussite||"").trim()||!(s.analyse.difficulte||"").trim()||!(s.analyse.regulation||"").trim())m.push("Ton analyse de séance");
  const ae=s.autoeval||{};if(!ae.afl2||!ae.afl3)m.push("Ton autoévaluation AFL2 et AFL3");
  return m}


/* ---------- Rendu ---------- */
const fld=(label,k,val,attrs="")=>`<label class="f">${label}<input id="f-${k.replace(/\./g,"-")}" data-k="${k}" value="${esc(val)}" ${attrs}></label>`;
function exBanner(){return""}
function vProfil(){const p=data.profil;
  const rms=p.rms.map((r,i)=>`<div class="rm">${fld(i?"":"Exercice",`profil.rms.${i}.nom`,r.nom,'placeholder="ex. Back squat" list="dl-ex"')}${fld(i?"":"1RM (kg)",`profil.rms.${i}.kg`,r.kg,'inputmode="decimal"')}${RO?"<span></span>":`<button class="btn ghost small" data-act="delRm" data-i="${i}" aria-label="Retirer ce 1RM">Retirer</button>`}</div>`).join("");
  return`<div class="stack"><fieldset class="lock" ${RO?"disabled":""}><legend class="sr">Profil</legend><div class="stack">
  <section class="card"><div class="sec-h"><h2>${RO?"Profil de l'élève":"Mon profil"}</h2><span class="spacer"></span><span class="chip">${esc(RO?(carnetDoc&&carnetDoc._login)||"":me.login||"")}</span></div>
    <label class="f">Mon projet personnel : ce que je veux développer<textarea id="f-projet" data-k="profil.projet">${esc(p.projet)}</textarea></label></section>
  <section class="card"><div class="sec-h"><h2>Mes 1RM</h2><span class="hint">Charge maximale sur 1 répétition</span></div>
    <div class="stack" style="gap:8px">${rms}</div>
    ${RO?"":`<div class="row" style="margin-top:10px"><button class="btn small" data-act="addRm">+ Ajouter un 1RM</button></div>`}
    <p class="hint" style="margin:8px 0 0">L'appli s'en sert pour calculer le % de charge de tes exercices d'haltérophilie. Écris le nom de l'exercice comme dans ton WOD.</p></section>
  <section class="card"><div class="sec-h"><h2>Répartition AFL2 / AFL3</h2><span class="hint">8 points à répartir</span></div>
    <div class="rep-opts">${Object.entries(REPART).map(([k,[a,b]])=>`<label class="rep-opt"><input type="radio" name="rep" data-k="profil.repartition" data-rerender value="${k}" ${p.repartition===k?"checked":""}><span>${a} / ${b}</span>AFL2 / AFL3</label>`).join("")}</div>
    <p class="hint" style="margin:8px 0 0">AFL2 : échauffement et analyse dans ce carnet. AFL3 : rôles de partenaire, juge et coach, évalués par ton enseignant.</p></section>
  </div></fieldset>${datalist()}</div>`}
function datalist(){const names=new Set();data.profil.rms.forEach(r=>r.nom&&names.add(r.nom));data.seances.forEach(s=>s.wod.exos.forEach(e=>e.nom&&names.add(e.nom)));
  ["Thrusters","Back squat","Front squat","Deadlift","Power clean","Push press","Overhead squat","Snatch"].forEach(n=>names.add(n));
  return`<datalist id="dl-ex">${[...names].map(n=>`<option value="${esc(n)}">`).join("")}</datalist>`}
function vListe(){const st=settings;
  const items=data.seances.map((s,i)=>{const th=st.themes[s.theme]||st.themes.cardio;let right,col="var(--line)";
    if(s.valide){const r=correct(s,data.profil,st);const d=r.note>=9?4:r.note>=6?3:r.note>=3?2:1;col=`var(--d${d})`;const N=note20(s,data,st);right=`<div class="big">${N.ok?fmtN(N.tot):fmtN(r.note)}<small>${N.ok?"/ 20":"/ 12 (AFL1)"} · ${r.rx} RX</small></div>`}
    else right=`<span class="chip">En cours</span>`;
    return`<button class="s-item" data-open="${s.id}" style="border-left-color:${col}"><div><div class="row"><strong>Séance ${i+1}</strong>${s.valide?' <span title="Validée">🔒</span>':""}<span class="chip">${esc(th.label)}</span>${s.epreuve?'<span class="chip" style="border-color:var(--accent);color:var(--accent)">Épreuve</span>':""}</div>
      <div class="hint">${fmtDate(s.date)} · ${esc(s.wod.exos.filter(e=>e.nom).map(e=>e.nom).join(", ")||"WOD non conçu")}</div></div>${right}</button>`}).reverse().join("");
  return`<div class="stack">${exBanner()}<div class="row"><h2>${RO?"Séances":"Mes séances"}</h2><span class="spacer"></span>${RO?"":`<button class="btn primary" data-act="newSeance">+ Nouvelle séance</button>`}</div>
  ${items?`<div class="list-s">${items}</div>`:RO?`<div class="card"><p style="margin:0">Aucune séance pour l'instant.</p></div>`:`<div class="card"><p style="margin:0">Aucune séance pour l'instant. Crée ta première séance : échauffement, conception du WOD, réalisation, puis analyse.</p></div>`}</div>`}

function vSeance(s){if(!s){cur=null;return vListe()}syncTours(s);
  const st=settings,p=data.profil,th=st.themes[s.theme]||st.themes.cardio,V=s.valide,L=V||RO;
  const r=correct(s,p,st),i0=data.seances.indexOf(s),k=path=>`seances.${i0}.${path}`;
  const n=nT(s),prev=r.prev,wuE=wuEval(s),anE=analyseEval(s);
  const sel=(label,path,val,opts,id)=>`<label class="f">${label}<select id="${id}" data-k="${k(path)}"><option value="">—</option>${opts.map(([v,l])=>`<option value="${v}" ${val===v?"selected":""}>${l}</option>`).join("")}</select></label>`;
  const S=(d)=>V?stamp(d):"";
  // Échauffement
  const wu=s.echauffement.exos.map((e,i)=>`<div class="wu"><div class="nm">${fld("Exercice",k(`echauffement.exos.${i}.nom`),e.nom,'placeholder="ex. Rameur progressif"')}</div>
    ${fld("Min",k(`echauffement.exos.${i}.duree`),e.duree,'inputmode="decimal"')}
    <label class="f">Contenu<select id="f-wu-cat-${i}" data-k="${k(`echauffement.exos.${i}.cat`)}">${Object.entries(WU_CATS).map(([v,l])=>`<option value="${v}" ${e.cat===v?"selected":""}>${l}</option>`).join("")}</select></label>
    ${L?"<span></span>":`<button class="btn ghost small" data-act="delWu" data-i="${i}" aria-label="Retirer cet exercice">✕</button>`}</div>`).join("");
  // Exercices du WOD
  const thD=crit(r,"theme").deg,chD=crit(r,"charge").deg;
  const ex=s.wod.exos.map((e,i)=>{const c=r.checks.find(x=>x.e===e)||{r:exoCheck(e,th,p)};const rm=rmFor(p,e.nom);
    const exStamp=V&&e.nom?stamp(c.r.ok===null?null:c.r.ok?4:1):"";
    let meta="";if(e.type==="haltero"&&e.nom)meta=rm>0?`1RM ${fmtN(rm)} kg${num(e.charge)>0?` · <strong>${Math.round(num(e.charge)/rm*100)} %</strong> du 1RM`:""}`:`<span class="ko">1RM absent du profil</span> <button class="btn ghost small" data-act="goProfil">Ajouter</button>`;
    if(V&&e.nom&&c.r.ok===false)meta+=`${meta?" · ":""}<span class="ko">${esc(c.r.why)}</span>`;
    return`<div class="ex"><div class="nm st">${fld(`Exercice ${i+1}`,k(`wod.exos.${i}.nom`),e.nom,'placeholder="ex. Thrusters" list="dl-ex"')}${exStamp}</div>
    <label class="f">Type<select id="f-ex-type-${i}" data-k="${k(`wod.exos.${i}.type`)}" data-rerender>${Object.entries(TYPES).map(([v,l])=>`<option value="${v}" ${e.type===v?"selected":""}>${l}</option>`).join("")}</select></label>
    ${fld(e.type==="cardio"?"Cal / m":"Répét.",k(`wod.exos.${i}.reps`),e.reps,'inputmode="numeric" data-rerender')}
    ${e.type==="haltero"?`<div class="st">${fld("Charge kg",k(`wod.exos.${i}.charge`),e.charge,'inputmode="decimal" data-rerender')}${V?stamp(chD):""}</div>`:fld("Niveau",k(`wod.exos.${i}.niveau`),e.niveau||"",`placeholder="${e.type==="cardio"?"ex. damper 5":"ex. genoux au sol"}" data-rerender`)}
    ${meta?`<div class="ex-meta">${meta}</div>`:""}</div>`}).join("");
  const TE=!L&&!s.coachUid;
  const steps=stepsOf(s,p),nDone=steps.filter(x=>x.ok).length;
  const head=(no,title,deg,extra="")=>`<div class="sec-h"><span class="num">${no}</span><h3>${title}</h3><span class="spacer"></span>${extra}${V?stamp(deg):(steps[no-1].ok?'<span class="st-ok">✓ Complet</span>':'<span class="st-todo">À remplir</span>')}</div>`;
  return`<div class="stack seance" style="--th:var(--t-${s.theme in st.themes?s.theme:"cardio"})">
  <div class="row"><button class="btn ghost small" data-act="back">← Mes séances</button><span class="spacer"></span>${L?"":`<button class="btn danger small" data-act="delSeance">Supprimer</button>`}</div>
  <section class="hero">
    <div class="hero-top"><span class="eyebrow">Séance ${i0+1}${s.epreuve?" · Épreuve CCF":""}</span><span class="spacer"></span>${L?`<span class="lock-chip">${V?"🔒 Validée":"En cours"}</span>`:`<label class="hero-date"><span class="sr">Date</span><input type="date" id="f-date" data-k="${k("date")}" value="${esc(s.date)}"></label>`}</div>
    <div class="hero-main"><div><h2 class="hero-t">${esc({technique:"Technique",cardio:"Cardio",force:"Force"}[s.theme]||th.label)}</h2><div class="hero-sub">${esc(th.desc)}<br>${L?fmtDate(s.date)+" · ":""}${th.reps[0]}–${th.reps[1]} répétitions · haltéro ${th.pct[0]}–${th.pct[1]} % du 1RM</div></div>${V?ring(s):""}</div>
    ${L?"":`<div class="pills" role="radiogroup" aria-label="Thème de la séance">${Object.entries(st.themes).map(([key,t])=>`<label><input type="radio" name="th" data-k="${k("theme")}" data-rerender value="${key}" ${s.theme===key?"checked":""}>${esc({technique:"Technique",cardio:"Cardio",force:"Force"}[key]||t.label)}</label>`).join("")}</div>
    <label class="hero-ep"><input type="checkbox" id="f-ep" data-k="${k("epreuve")}" data-t="bool" data-rerender ${s.epreuve?"checked":""}> Séance d'épreuve (CCF)</label>`}
    <nav class="steps" aria-label="Étapes de la séance">${steps.map((x,i)=>`<button class="step${x.ok?" ok":""}" data-act="goto" data-to="sec-${i+1}"><span class="dot">${x.ok?"✓":i+1}</span><span class="lb">${x.lb}</span></button>`).join("")}</nav>
    <div class="prog"><span style="width:${nDone*20}%"></span></div>
  </section>
  <fieldset class="lock" ${L?"disabled":""}><legend class="sr">Contenu de la séance</legend><div class="stack">
  <section class="card sec" id="sec-1">${head(1,"Rituel d'échauffement",wuE.d)}
    <div class="stack" style="gap:8px">${wu}</div>
    <div class="row" style="margin-top:10px;align-items:end">${L?"":`<button class="btn small" data-act="addWu">+ Exercice</button>`}<span class="spacer"></span>
    <div style="min-width:170px">${sel("Je me sens prêt·e","echauffement.pret",s.echauffement.pret,[["oui","Oui"],["moyen","Moyennement"],["non","Non"]],"f-pret")}</div></div>
    ${V?`<p class="hint" style="margin:10px 0 0">${esc(wuE.msg)}</p>`:""}</section>

  <section class="card sec" id="sec-2">${head(2,"Je conçois mon WOD",thD)}
    <div class="grid2"><div class="st">${fld("Nombre de tours",k("wod.nbTours"),s.wod.nbTours,'inputmode="numeric" data-rerender')}</div>
      <div class="st">${fld("Temps prévu / tour",k("wod.tempsTour"),s.wod.tempsTour,'inputmode="numeric" placeholder="1:30" data-rerender')}${S(crit(r,"reps").deg)}</div></div>
    <div style="margin-top:4px">${ex}</div>
    ${V&&thD&&thD<4?`<p class="hint" style="margin:6px 0 0">${esc(crit(r,"theme").tip)}</p>`:""}</section>

  ${vResume(s,th)}
  <section class="card sec" id="sec-3">${head(3,"Je réalise",crit(r,"decal").deg)}
    ${vCoachBox(s,L)}
    ${vTours(s,r,TE,V)}
    <div class="grid2" style="margin-top:12px">
      ${sel("Charge de l'haltéro ressentie","real.ressentiCharge",s.real.ressentiCharge,[["legere","Trop légère"],["adaptee","Adaptée"],["lourde","Lourde"]],"f-res")}
      ${sel("Effort perçu (RPE)","real.rpe",s.real.rpe,Array.from({length:10},(_,i)=>[String(i+1),`${i+1}${i===0?" · très facile":i===9?" · maximal":""}`]),"f-rpe")}</div></section>

  <section class="card sec" id="sec-4">${head(4,"J'analyse ma séance",anE.d)}
    <div class="stack" style="gap:10px">
    <label class="f">Ce qui a fonctionné (rythme, technique…)<textarea id="f-a1" data-k="${k("analyse.reussite")}">${esc(s.analyse.reussite)}</textarea></label>
    <label class="f">Ma principale difficulté et sa cause<textarea id="f-a2" data-k="${k("analyse.difficulte")}">${esc(s.analyse.difficulte)}</textarea></label>
    <label class="f">Ce que je change à la prochaine séance (avec des chiffres)<textarea id="f-a3" data-k="${k("analyse.regulation")}" placeholder="ex. passer les thrusters de 25 à 20 kg et de 20 à 15 répétitions">${esc(s.analyse.regulation)}</textarea></label></div>
    ${V&&anE.hints.length?`<p class="hint" style="margin:10px 0 0">À améliorer : ${esc(anE.hints.join(" ; "))}.</p>`:""}</section>

  ${vAuto(s,steps[4].ok)}
  </div></fieldset>
  ${V?vCorr(r,s)+(RO&&!LOCK?`<div class="valid-bar"><button class="btn big" data-act="unlock">🔓 Déverrouiller la séance pour l'élève</button></div>`:""):LOCK?vLockMsg():RO?`<p class="hint" style="text-align:center">Séance pas encore validée par l'élève.</p>`:`<div class="valid-bar"><button class="btn big go-valid" data-act="validate"><span>🏁 Valider ma séance</span><small>${nDone}/5 étapes complètes · la séance ne pourra plus être modifiée</small></button></div>`}
  ${datalist()}</div>`}

function vTours(s,r,TE,V){const n=nT(s),prev=r.prev,S=d=>V?stamp(d):"",dis=TE?"":"disabled";
  const nextI=s.real.tours.slice(0,n).findIndex(t=>!(num(t.passage)>0));
  const tours=s.real.tours.slice(0,n).map((t,i)=>{const pv=num(t.passage)>0,d=r.D[i];let inner,cls="pas";
    if(pv){const ec=isNaN(d)||isNaN(prev)?"":` · ${d-prev>0?"+":""}${Math.round(d-prev)} s`;
      inner=`<b>${fmtP(num(t.passage))}</b><small>${isNaN(d)?"tour –":`tour ${fmtT(d)}${V?ec:""}`}</small>${!isNaN(d)&&d<=0?'<span class="warn">Temps incohérent</span>':""}`}
    else if(i===nextI&&TE){cls+=" next";inner="Passage"}else{cls+=" empty";inner="—"}
    const ad=adCount(t.adapt);
    return`<div class="tr"><div class="tn">${i+1}</div>
      <div class="st"><button class="${cls}" data-act="pas" data-i="${i}" ${dis} aria-label="Temps de passage tour ${i+1}">${inner}</button>${V&&pv?stamp(tourDeg(d,prev,r.tol),true):""}</div>
      <div class="cnt" role="group" aria-label="NO REP tour ${i+1}"><button data-act="nr" data-i="${i}" data-d="-1" ${dis} aria-label="Moins">−</button><span id="nr-${i}">${num(t.noRep)||0}</span><button data-act="nr" data-i="${i}" data-d="1" ${dis} aria-label="Plus">+</button></div>
      <button class="adp${ad?" on":""}" data-act="adapt" data-i="${i}" ${dis} aria-label="Adaptation tour ${i+1}">✎${ad?`<span class="badge">${ad}</span>`:""}</button></div>`}).join("");
  const runBtn=chrono.run?`<button class="btn stop" data-act="chStop">Arrêt</button>`:`<button class="btn go" data-act="chGo">${elapsed()>0?"Reprendre":"Départ"}</button>`;
  return`${TE?`<div class="chrono" aria-label="Chronomètre"><span class="v" id="chrono-v">${fmtC(elapsed())}</span>${runBtn}<button class="btn rz" data-act="chReset" ${chrono.run?"disabled":""}>Réinit.</button></div>`:""}
    ${n?`<div class="tours${TE?"":" ro"}"><div class="tr h"><span>N°</span><span>Temps de passage</span><span style="text-align:center">NO REP</span><span>Adapt.</span></div>${tours}</div>`:`<p class="hint">Le nombre de tours n'est pas encore indiqué dans la conception.</p>`}
    <div class="sum">
      <div class="tile st"><div class="k">Dans le temps</div><div class="v">${V?r.inTime:"–"}<small> / ${n}</small></div>${S(crit(r,"decal").deg)}</div>
      <div class="tile st"><div class="k">NO REP</div><div class="v" id="nr-tot">${r.nr}</div>${S(crit(r,"gest").deg)}</div>
      <div class="tile st"><div class="k">Adaptations</div><div class="v">${r.pa}</div>${S(crit(r,"adapt").deg)}</div></div>`}
function vCoachBox(s,L){
  if(s.coachLogin)return`<div class="coach-box on"><span class="cb-ic">📣</span><div><strong>Coach : <code>${esc(nomL(s.coachLogin))}</code></strong><div class="hint">${s.valide?"A coaché cette séance.":"Il relève les temps de passage, les NO REP et les adaptations depuis son téléphone. Ils s'affichent ici en direct."}</div></div>${L?"":`<button class="btn ghost small" data-act="delCoach">Retirer</button>`}</div>`;
  if(L)return"";
  return`<div class="coach-box"><span class="cb-ic">📣</span><div style="flex:1;min-width:0"><strong>Mon coach</strong><div class="hint">Choisis l'élève qui te coache : il remplira cette partie depuis son téléphone. Sinon, ton coach utilise ton téléphone.</div>
    <div class="row" style="margin-top:8px;flex-wrap:nowrap">${rosterSelect("coach-id",[],"Choisir mon coach…")}<button class="btn primary small" data-act="setCoach">Ajouter</button></div><div class="err" id="coach-err"></div></div></div>`}
function vCoach(s){const th=settings.themes[s.theme]||settings.themes.cardio,r=correct(s,data.profil,settings);
  return`<div class="stack seance" style="--th:var(--t-${s.theme in settings.themes?s.theme:"cardio"})">
  <div class="row"><button class="btn ghost small" data-act="coachBack">← Mes activités</button><span class="spacer"></span><span id="sync" class="sync dark"></span></div>
  <section class="hero"><div class="hero-top"><span class="eyebrow">📣 Je coache</span><span class="spacer"></span>${s.valide?'<span class="lock-chip">🔒 Validée</span>':'<span class="lock-chip">En direct</span>'}</div>
    <div class="hero-main"><div><h2 class="hero-t" style="font-size:2rem">${esc(nomL(coachCtx.eleveLogin))}</h2><div class="hero-sub">Séance du ${fmtDate(s.date)} · ${esc(th.label)}</div></div></div></section>
  ${s.valide?`<div class="card"><p style="margin:0">Cette séance a été validée par l'élève : elle n'est plus modifiable.</p></div>`:""}
  ${vResume(s,th)}
  <section class="card sec"><div class="sec-h"><span class="num">3</span><h3>Je relève</h3></div>
    <p class="hint" style="margin:-4px 0 10px">Lance le chrono au départ du WOD, appuie sur « Passage » à chaque fin de tour, compte les NO REP et note les adaptations.</p>
    ${vTours(s,r,!s.valide,false)}</section></div>`}
function stepsOf(s,p){const n=nT(s),T=(s.real.tours||[]).slice(0,n),A=s.analyse,ae=s.autoeval||{};
  return[{lb:"Échauff.",ok:(s.echauffement.exos||[]).some(e=>e.nom&&e.duree)&&!!s.echauffement.pret},
    {lb:"WOD",ok:n>0&&!isNaN(parseT(s.wod.tempsTour))&&s.wod.exos.filter(e=>e.nom&&e.reps).length>=3&&s.wod.exos.filter(e=>e.type==="haltero"&&e.nom).every(e=>num(e.charge)>0&&rmFor(p,e.nom)>0)},
    {lb:"Réalisation",ok:T.some(t=>num(t.passage)>0)&&!!s.real.ressentiCharge},
    {lb:"Analyse",ok:!!((A.reussite||"").trim()&&(A.difficulte||"").trim()&&(A.regulation||"").trim())},
    {lb:"Autoéval.",ok:!!(ae.afl2&&ae.afl3)}]}
function ring(s){const N=note20(s,data,settings),v=N.ok?N.tot:N.r.note,max=N.ok?20:12,f=Math.max(0,Math.min(1,v/max)),R=34,L=2*Math.PI*R;
  const msg=f>=.8?"Séance au top !":f>=.6?"Belle séance":f>=.4?"Ça progresse":"On ajuste et on repart";
  return`<div class="ring"><svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true"><circle cx="42" cy="42" r="${R}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="8"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(L*f).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 42 42)"/></svg>
  <div class="ring-v"><b>${fmtN(v)}</b><small>/ ${max}</small></div><div class="ring-m">${msg}</div></div>`}
function vResume(s,th){const p=data.profil,n=nT(s),prev=parseT(s.wod.tempsTour),ex=s.wod.exos.filter(e=>e.nom);
  const lines=ex.map(e=>{let det;if(e.type==="haltero"){const c=num(e.charge),rm=rmFor(p,e.nom);det=c>0?`${fmtN(c)} kg${rm>0?` <span class="hint">· ${Math.round(c/rm*100)} %</span>`:""}`:'<span class="ko">charge ?</span>'}
    else det=e.niveau?esc(e.niveau):'<span class="hint">niveau non précisé</span>';
    return`<li><span class="rq">${e.reps?esc(e.reps):"?"}</span><span class="mv">${esc(e.nom)}</span><span class="dt">${det}</span></li>`}).join("");
  return`<section class="card resume" aria-label="Résumé du WOD"><div class="sec-h"><h3>Mon WOD</h3><span class="spacer"></span><span class="chip">${esc(th.label)}</span></div>
  <div class="rs-head">${n||"?"} tour${n>1?"s":""} <span>·</span> ${isNaN(prev)?"? ":fmtT(prev)} par tour</div>
  ${lines?`<ol class="rs">${lines}</ol>`:'<p class="hint" style="margin:0">Conçois tes exercices ci-dessus.</p>'}</section>`}
function vAuto(s,okStep){const c=data,ae=s.autoeval||(s.autoeval={afl2:null,afl3:null}),est=afl2Estime(s,c.profil);
  const blk=(afl,labels)=>{const max=REPART[c.profil.repartition||"4-4"][afl==="afl2"?0:1];
    return`<div class="ae"><div class="row"><strong>${afl==="afl2"?"AFL2 · S'entraîner":"AFL3 · Coopérer"}</strong><span class="spacer"></span><span class="ae-pts">${ae[afl]?fmtN(lvlPts(c,afl,ae[afl])):"–"}<small> / ${max}</small></span></div>
    <div class="lvls">${[1,2,3,4].map(d=>`<button class="lvl d${d}${ae[afl]===d?" on":""}" data-act="lvl" data-afl="${afl}" data-d="${d}"><b>D${d}</b><span>${esc(labels[d])}</span></button>`).join("")}</div>
    ${afl==="afl2"&&s.valide?`<p class="hint" style="margin:6px 0 0">D'après ton carnet, l'appli estime ce niveau à <strong>D${est}</strong>${ae.afl2&&ae.afl2!==est?" : relis les critères.":"."}</p>`:""}</div>`};
  return`<section class="card sec" id="sec-5"><div class="sec-h"><span class="num">5</span><h3>Je m'autoévalue</h3><span class="spacer"></span>${s.valide?"":(okStep?'<span class="st-ok">✓ Complet</span>':'<span class="st-todo">À remplir</span>')}</div>
  <p class="hint" style="margin:-4px 0 10px">Touche un niveau pour lire ses critères.</p>
  <div class="stack" style="gap:14px">${blk("afl2",AFL2_LABELS)}${blk("afl3",AFL3_LABELS)}</div>
  <p class="hint" style="margin:8px 0 0">Répartition choisie : ${esc(c.profil.repartition||"4-4").replace("-"," / ")} (modifiable dans ton profil).</p></section>`}
function vCorr(r,s){const N=note20(s,data,settings);let dom="";const rows=r.C.map(c=>{const h=c.dom!==dom?`<div class="dom">${c.dom}</div>`:"";dom=c.dom;
    return h+`<div class="crit">${stamp(c.deg)}<div><div class="t">${c.label}</div><div class="m">${esc(c.msg)}</div>${c.tip?`<div class="tip">→ ${esc(c.tip)}</div>`:""}</div><div class="rx">${c.deg?c.rx+" RX":"–"}</div></div>`}).join("");
  return`<section class="card corr" id="corr"><div class="sec-h"><h2>Ma correction</h2><span class="hint">Référentiel CA5</span></div>
  <div class="score"><div class="tile"><div class="k">Points RX</div><div class="v">${r.rx}<small> / 30</small></div></div>
    <div class="tile"><div class="k">AFL1</div><div class="v">${fmtN(r.note)}<small> / 12</small></div></div>
    <div class="tile tot"><div class="k">Note</div><div class="v">${N.ok?fmtN(N.tot):"–"}<small> / 20</small></div></div></div>
  <p class="hint" style="margin:8px 0 0">AFL1 ${fmtN(r.note)} (calculé) + AFL2 ${fmtN(N.a2)} + AFL3 ${fmtN(N.a3)} (autoévalués)${N.ok?"":" · complète ton autoévaluation pour obtenir ta note"}.</p>
  ${r.complete?"":`<p class="hint" style="margin:8px 0 0">Les critères marqués « ? » ne rapportent aucun point tant qu'ils ne sont pas complétés.</p>`}
  <div style="margin-top:4px">${rows}</div>
  <div class="legend" style="margin-top:10px">${[1,2,3,4].map(d=>`<span>${stamp(d,true)} D${d} · ${RX[d]} RX</span>`).join("")}</div></section>`}

function chartRX(res){if(!res.length)return"";const W=600,H=200,pl=34,pr=10,pt=12,pb=28,iw=W-pl-pr,ih=H-pt-pb,max=30;
  const bw=Math.min(54,iw/res.length*0.6),y=v=>pt+ih-v/max*ih;let g="";
  [0,10,20,29].forEach(v=>{g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="${v===29?"var(--d4)":"var(--line)"}" ${v===29?'stroke-dasharray="4 4"':""}/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`});
  g+=`<text x="${W-pr}" y="${y(29)-5}" text-anchor="end" style="fill:var(--d4);font-weight:700">29 RX = 12/12</text>`;
  res.forEach((r,i)=>{const cx=pl+iw*(i+.5)/res.length;
    g+=`<rect x="${cx-bw/2}" y="${y(r.rx)}" width="${bw}" height="${Math.max(0,ih-(y(r.rx)-pt))}" rx="3" fill="var(--accent)"/><text x="${cx}" y="${y(r.rx)-5}" text-anchor="middle" style="fill:var(--ink);font-weight:700">${r.rx}</text><text x="${cx}" y="${H-10}" text-anchor="middle">S${r.idx}${r.ep?" ★":""}</text>`});
  return`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Points RX par séance validée">${g}</svg>`}
function vBilan(){const st=settings,c=data;
  const res=c.seances.map((s,i)=>s.valide?{...correct(s,c.profil,st),ep:s.epreuve,idx:i+1}:null).filter(Boolean);
  const f=afl1Final(c,st),a2=afl2(c),a3max=REPART[c.profil.repartition||"4-4"][1];
  const keys=res[0]?res[0].C.map(x=>[x.key,x.label]):[];
  const heat=res.length?`<div class="scroll"><table class="heat"><thead><tr><th>Critère</th>${res.map(r=>`<th>S${r.idx}</th>`).join("")}</tr></thead><tbody>${keys.map(([k,l])=>`<tr><td>${l}</td>${res.map(r=>`<td>${stamp(crit(r,k).deg,true)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:"";
  const a3p=carnetDoc&&carnetDoc.afl3Prof;
  return`<div class="stack"><h2>${RO&&!LOCK?"Bilan de l'élève":"Mon bilan"}</h2>
  <section class="card"><div class="score">
    <div class="tile"><div class="k">AFL1 ${f&&f.epreuve?"· épreuve":"· projection"}</div><div class="v">${f?fmtN(f.note):"–"}<small> / 12</small></div></div>
    <div class="tile"><div class="k">AFL2 · carnet</div><div class="v">${fmtN(a2.pts)}<small> / ${a2.max}</small></div></div>
    <div class="tile"><div class="k">Note ${f&&f.epreuve?"d'épreuve":"dernière séance"}</div><div class="v">${f&&note20(f.seance,c,st).ok?fmtN(note20(f.seance,c,st).tot):"–"}<small> / 20</small></div></div></div>
    <p class="hint" style="margin:8px 0 0">La note sur 20 additionne l'AFL1 calculé et l'autoévaluation AFL2 et AFL3. ${a3p?`AFL3 fixé par l'enseignant : <strong>D${a3p} · ${AFL3_LABELS[a3p]}</strong> (${fmtN(lvlPts(c,"afl3",a3p))} / ${a3max}).`:"L'AFL3 définitif est fixé par l'enseignant."}</p>
    <p class="hint" style="margin:8px 0 0">${f?(f.epreuve?`AFL1 calculé sur ta séance d'épreuve du ${fmtDate(f.seance.date)}.`:"Projection sur ta dernière séance validée. Coche « Séance d'épreuve » le jour du CCF."):"Valide une séance pour voir ta note."}</p></section>
  <section class="card"><div class="sec-h"><h3>Progression des points RX</h3></div>${chartRX(res)||'<p class="hint" style="margin:0">Aucune séance validée.</p>'}</section>
  ${heat?`<section class="card"><div class="sec-h"><h3>Mes degrés séance par séance</h3></div>${heat}</section>`:""}
  <section class="card"><div class="sec-h"><h3>AFL2 · Détail</h3><span class="spacer"></span>${a2.n?stamp(a2.deg):""}</div>
    <div class="crit">${stamp(a2.wu||null)}<div><div class="t">Rituel d'échauffement</div><div class="m">Degré moyen sur ${a2.n} séance${a2.n>1?"s":""} validée${a2.n>1?"s":""}.</div></div><div></div></div>
    <div class="crit">${stamp(a2.carnet||null)}<div><div class="t">Carnet d'entraînement</div><div class="m">Rempli à ${Math.round(a2.comp*100)} %, analyses précises à ${Math.round(a2.ana*100)} %.${a2.carnet<4?` <span class="hint">→ Le degré 4 demande un carnet complet, des analyses chiffrées et au moins 3 séances.</span>`:""}</div></div><div></div></div></section>
</div>`}
/* ---------- Fenêtres ---------- */
function openModal(html,ctx){modalCtx=ctx||null;$("#sheet").innerHTML=html;$("#modal").hidden=false;const f=$("#sheet").querySelector("input,textarea,button");if(f)setTimeout(()=>f.focus(),30)}
function closeModal(){if(modalCtx&&modalCtx.type==="qrscan")qrScanStop();$("#modal").hidden=true;modalCtx=null}
function curS(){return data.seances.find(x=>x.id===cur)}
function modalPassage(i){const s=curS(),t=s.real.tours[i],el=elapsed();
  openModal(`<h3>Tour ${i+1} · temps de passage</h3><p class="hint" style="margin:0">Temps total affiché au chrono quand le tour se termine (min:s).</p>
  <input id="m-pas" class="big-in" inputmode="decimal" value="${num(t.passage)>0?esc(fmtP(num(t.passage))):""}" placeholder="1:30,0">
  <div class="err" id="m-err"></div>
  <div class="grid2"><button class="btn primary" data-mact="savePas">Enregistrer</button>${el>0?`<button class="btn" data-mact="takePas">Prendre le chrono (${fmtC(el)})</button>`:`<button class="btn" data-mact="close">Annuler</button>`}</div>
  <div class="row">${num(t.passage)>0?`<button class="btn danger small" data-mact="clearPas">Effacer ce temps</button>`:""}<span class="spacer"></span>${el>0?`<button class="btn ghost small" data-mact="close">Annuler</button>`:""}</div>`,{type:"pas",i})}
function modalLvl(afl,d){const C=CRITERES[afl],ae=curS().autoeval||{},labels=afl==="afl2"?AFL2_LABELS:AFL3_LABELS;
  openModal(`<h3>${esc(C.titre)}</h3>
  <div class="lvls">${[1,2,3,4].map(x=>`<button class="lvl d${x}${x===d?" on":""}" data-mact="lvlTab" data-afl="${afl}" data-d="${x}"><b>D${x}</b><span>${esc(labels[x])}</span></button>`).join("")}</div>
  <ul class="crits">${C.items[d].map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
  <div class="grid2"><button class="btn primary" data-mact="pickLvl" data-afl="${afl}" data-d="${d}">${ae[afl]===d?"Niveau choisi ✓":"Je choisis D"+d}</button><button class="btn" data-mact="close">Fermer</button></div>`,{type:"lvl",afl,d})}
function modalAdapt(i){const t=curS().real.tours[i],a=t.adapt||{params:[],texte:""};
  openModal(`<h3>Tour ${i+1} · adaptation</h3><p class="hint" style="margin:0">Quel paramètre as-tu modifié pendant ce tour ?</p>
  <div class="checks">${Object.entries(PARAMS).map(([k,l])=>`<label><input type="checkbox" id="m-p-${k}" value="${k}" ${a.params.includes(k)?"checked":""}> ${l}</label>`).join("")}</div>
  <label class="f">Ce que j'ai changé<textarea id="m-txt" placeholder="ex. charge passée de 25 à 20 kg">${esc(a.texte)}</textarea></label>
  <div class="grid2"><button class="btn primary" data-mact="saveAd">Enregistrer</button><button class="btn" data-mact="close">Annuler</button></div>
  ${adCount(t.adapt)?`<button class="btn danger small" data-mact="clearAd">Supprimer l'adaptation</button>`:""}`,{type:"ad",i})}

/* ====================================================================
   Partie en ligne : comptes, classes, carnets synchronisés
   ==================================================================== */
const ACTIVITES={"ca5-crosstraining":{ca:"CA5",titre:"Cross training",desc:"Réaliser et orienter son activité physique pour développer ses ressources et s'entretenir."}};
const ROLE_LABEL={dev:"Développeur",prof:"Professeur",eleve:"Élève"};
let me=null,route={name:"loading"},RO=false,LOCK=false,carnetId=null,carnetDoc=null,activite=null;
let data=null,settings=clone(DEF_SETTINGS),view="seances",cur=null,modalCtx=null;
let classeActs=[],classes=[],classe=null,eleves=[],classeTab="activites",suivi=null,demandes=[],profs=[];
let dirty=new Set(),dirtyProfil=false,savedValide=new Set(),saveTimer=null,syncState="ok";
let COACH=false,coachCtx=null,coachings=[],watchKey=null,watchUnsub=null,LIVEP=null;
let CORR=null,CVIEW=null,CORRS={},DIFF=null,SBX=null,CX=null;

const SAFE_ALPHA="abcdefghjkmnpqrstuvwxyz23456789";
const rnd=(n,al=SAFE_ALPHA)=>{const a=new Uint32Array(n);crypto.getRandomValues(a);return[...a].map(x=>al[x%al.length]).join("")};
/* 2026.12.05-5 : ni « l » ni « 1 » (confondus sur les fiches) dans les nouveaux mots de passe ; les anciens restent valables */
const ANIMAUX=["puma","zebre","tigre","orque","bison","panda","ours","renard","gecko","cobra","jaguar","yack","fennec","morse","otarie","castor","condor","hibou","mouton","tapir","vison","zebu","gnou","varan"];
const genPwdEleve=()=>ANIMAUX[Math.floor(Math.random()*ANIMAUX.length)]+"-"+rnd(4,"23456789");
const genPwdProf=()=>rnd(4)+"-"+rnd(4)+"-"+rnd(2,"23456789");
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,"").slice(0,8)||"classe";
/* Deux mots de passe pour un élève : le mot de passe Firebase reste le mot de passe initial (celui de la fiche du prof).
   Le mot de passe choisi par l'élève chiffre le mot de passe initial (pwalias/{login}) : à la connexion, s'il est refusé par Firebase,
   on déchiffre le mot de passe initial avec lui et on se connecte. */
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function pwKey(pw,salt){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:150000,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
async function aliasSeal(init,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},await pwKey(pw,salt),new TextEncoder().encode(init));return{salt:b64(salt),iv:b64(iv),ct:b64(ct)}}
async function aliasOpen(a,pw){try{const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(a.iv)},await pwKey(pw,unb64(a.salt)),unb64(a.ct));return new TextDecoder().decode(pt)}catch(e){return null}}
async function eleveInitPwd(u){try{const e=u&&u.classeId?await fb.getEleveSelf(u.classeId,u.uid||fb.currentUid()):null;return e&&e.password||""}catch(e){return""}}
/* Connexion élève : mot de passe initial OU personnalisé. Les comptes dont le mot de passe Firebase avait déjà été changé sont remis
   sur le mot de passe initial (le mot de passe choisi reste valable). */
/* 2026.12.05-5 : « l » tapé à la place de « 1 » (ou « o » à la place de « 0 ») dans les parties chiffrées de l'identifiant et du mot de passe */
const chif=t=>String(t).replace(/[lLiI|]/g,"1").replace(/[oO]/g,"0");
function loginTol(l){l=String(l||"").trim().toLowerCase();if(l.includes("@"))return l;const m=l.match(/^(.+)-([0-9lio]{2,3})-([a-z0-9]{3})$/);return m?`${m[1]}-${chif(m[2])}-${m[3]}`:l}
function pwTol(p){const m=String(p).match(/^([A-Za-z]+-)([0-9lLiIoO]{4})$/);return m&&(m[2].match(/[0-9]/g)||[]).length>=2?m[1]+chif(m[2]):p}
async function signInEleveTol(login,pw){login=loginTol(login);pw=pwTol(pw);
  try{await signInEleve(login,pw)}catch(x){const alt=login.includes("@")?login:login.replace(/^([^-]+)/,a=>a.replace(/l/g,"1"));
    if(alt===login||!/invalid|wrong|credential|not-found/i.test(String(x&&x.code)))throw x;try{await signInEleve(alt,pw)}catch(y){throw x}}}
async function signInEleve(login,pw){const email=loginToEmail(login);
  // 2026.11.28-4 : tablette qui met une majuscule ou une espace au mot de passe de la fiche (ex. « Chat-1234 ») : on réessaie en minuscules
  const pw2=String(pw).trim().toLowerCase();if(!login.includes("@")&&pw2!==pw){try{await fb.signIn(email,pw);}catch(x){if(!/invalid|wrong|credential/i.test(String(x&&x.code)))throw x;try{await fb.signIn(email,pw2);pw=pw2}catch(y){}}if(fb.currentUid())return}
  try{await fb.signIn(email,pw)}catch(x){if(login.includes("@")||!/invalid|wrong|credential|user-not-found/i.test(String(x&&x.code)))throw x;
    let a=null;try{a=await fb.getAlias(login)}catch(e){}const init=a?await aliasOpen(a,pw):null;if(!init)throw x;await fb.signIn(email,init);return}
  if(login.includes("@"))return;
  try{const u=await fb.getUser(fb.currentUid());if(!u||u.role!=="eleve")return;const init=await eleveInitPwd({...u,uid:fb.currentUid()});
    if(init&&init!==pw){await fb.setAlias(u.login,{uid:fb.currentUid(),...await aliasSeal(init,pw),t:Date.now()});await fb.changePassword(init)}}catch(e){console.warn("mdp initial",e)}}
const loginToEmail=l=>{l=String(l||"").trim().toLowerCase();return l.includes("@")?l:`${l}@${STUDENT_DOMAIN}`};
/* ---------- Connexion par QR code (2026.11.26-1) ----------
   Jeton aléatoire de 16 caractères (≈79 bits) rangé dans classes/{cid}/eleves/{uid}.qr (lisible par le prof seul).
   qrlogin/{SHA-256(jeton)} contient l'identifiant et le mot de passe initial chiffré (AES-GCM, clé tirée du jeton) :
   sans le jeton, on ne peut ni trouver le document ni le déchiffrer. Régénérer = nouveau jeton + suppression de l'ancien document. */
const hexOf=u=>[...new Uint8Array(u)].map(b=>b.toString(16).padStart(2,"0")).join("");
const qrId=async tok=>hexOf(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("carnet-qr-id|"+tok)));
const qrKey=async tok=>crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",new TextEncoder().encode("carnet-qr-cle|"+tok)),"AES-GCM",false,["encrypt","decrypt"]);
const qrUrl=tok=>location.origin+location.pathname+"?t="+tok;
async function qrCreer(e){const tok=rnd(16),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},await qrKey(tok),new TextEncoder().encode(e.password));
  await fb.setQrLogin(await qrId(tok),{login:e.login,uid:e.id,profId:me.uid,iv:b64(iv),ct:b64(ct),t:Date.now()});
  await fb.updateEleve(classe.id,e.id,{qr:tok});
  const old=e.qr;e.qr=tok;if(old){try{await fb.deleteQrLogin(await qrId(old))}catch(x){console.warn("ancien QR",x)}}return tok}
async function qrConnexion(tok){const d=await fb.getQrLogin(await qrId(tok));if(!d)throw{code:"qr"};let pw;
  try{pw=new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(d.iv)},await qrKey(tok),unb64(d.ct)))}catch(e){throw{code:"qr"}}
  await fb.authReady();if(fb.currentUid()===d.uid)return;if(fb.currentUid())await fb.signOut();await signInEleve(d.login,pw)}
let QR_BUSY=false;
const QR_OK=t=>/^(?=.*[a-z])[a-z0-9]{12,64}$/.test(String(t||""));
const qrDe=txt=>{txt=String(txt||"").trim();try{const u=new URL(txt);const t=u.searchParams.get("t");if(t)return t.toLowerCase()}catch(e){}const m=txt.match(/[?&]t=([a-z0-9]{12,64})/i);return m?m[1].toLowerCase():QR_OK(txt.toLowerCase())?txt.toLowerCase():""};
async function qrLogin(tok){QR_BUSY=true;try{sessionStorage.setItem("qrTok",JSON.stringify({tok,t:Date.now()}))}catch(e){}
  try{for(let i=0;;i++){try{await qrConnexion(tok);break}catch(e){const reseau=/network|unavailable|timeout|internal|deadline/i.test(String(e&&(e.code||e.message)));if(e&&e.code==="qr"||!reseau||i>=2)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}}
  finally{QR_BUSY=false;try{sessionStorage.removeItem("qrTok")}catch(e){}}}
/* --- 2026.12.05-5 : scanner le QR code depuis la page de connexion (caméra de la tablette ou du téléphone) --- */
let QRS=null;
async function qrScanOpen(){qrScanStop();openModal(`<h3>📷 Scanner mon QR code</h3><p class="hint" style="margin:0">Place le QR code de ta fiche dans le cadre.</p><div class="qrs-v"><video id="qrs-video" playsinline muted autoplay></video><i aria-hidden="true"></i></div><p class="hint" id="qrs-msg" style="margin:0" role="status"></p>
  <label class="btn" style="cursor:pointer">🖼️ Prendre une photo du QR code<input type="file" id="qrs-file" accept="image/*" capture="environment" hidden></label><div class="grid2"><button class="btn" data-act="qrScanClose">Fermer</button></div>`,{type:"qrscan"});
  const S=QRS={on:true,stream:null,det:null,t:null},msg=t=>{const m=$("#qrs-msg");if(m)m.textContent=t};
  const f=$("#qrs-file");if(f)f.onchange=async()=>{const file=f.files&&f.files[0];if(!file)return;msg("Lecture de la photo…");try{const bmp=await createImageBitmap(file);const r=await qrDecode(bmp,bmp.width,bmp.height);if(r)qrScanFound(r);else msg("QR code non trouvé sur la photo : recommence plus près, bien à plat.")}catch(e){msg("Photo illisible.")}};
  try{S.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false})}catch(e){msg("La caméra n'est pas accessible : autorise-la dans les réglages, ou prends une photo du QR code.");return}
  if(QRS!==S){S.stream.getTracks().forEach(t=>t.stop());return}
  const v=$("#qrs-video");if(!v){qrScanStop();return}v.srcObject=S.stream;try{await v.play()}catch(e){}
  const tick=async()=>{if(QRS!==S||!S.on)return;try{if(v.readyState>=2){const r=await qrDecode(v,v.videoWidth,v.videoHeight);if(r){qrScanFound(r);return}}}catch(e){console.warn(e)}S.t=setTimeout(tick,220)};tick()}
function qrScanStop(){if(!QRS)return;QRS.on=false;clearTimeout(QRS.t);try{QRS.stream&&QRS.stream.getTracks().forEach(t=>t.stop())}catch(e){}QRS=null}
let QR_DET=null,QR_JS=null;
async function qrDecode(src,w,h){
  if(QR_DET===null){try{QR_DET="BarcodeDetector" in window&&(await BarcodeDetector.getSupportedFormats()).includes("qr_code")?new BarcodeDetector({formats:["qr_code"]}):false}catch(e){QR_DET=false}}
  if(QR_DET){try{const r=await QR_DET.detect(src);if(r&&r[0])return r[0].rawValue}catch(e){}}
  if(!QR_JS)QR_JS=new Promise((ok,ko)=>{const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";sc.onload=()=>ok(window.jsQR);sc.onerror=()=>{QR_JS=null;ko(new Error("lecteur QR indisponible"))};document.head.appendChild(sc)});
  const jsQR=await QR_JS;if(!jsQR||!w||!h)return"";const k=Math.min(1,800/Math.max(w,h)),cw=Math.round(w*k),ch=Math.round(h*k);
  const c=document.createElement("canvas");c.width=cw;c.height=ch;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(src,0,0,cw,ch);const im=x.getImageData(0,0,cw,ch);const r=jsQR(im.data,cw,ch,{inversionAttempts:"attemptBoth"});return r?r.data:""}
async function qrScanFound(txt){const tok=qrDe(txt);if(!tok){const m=$("#qrs-msg");if(m)m.textContent="Ce QR code n'est pas une fiche de connexion du carnet.";if(QRS)QRS.t=setTimeout(()=>{if(QRS){QRS.on=true}},1500);return}
  qrScanStop();closeModal();go("loading",{msg:"Connexion avec le QR code…"});
  try{await qrLogin(tok)}catch(e){console.warn("QR",e);go("login");setTimeout(()=>openModal(`<h3>Connexion par QR code impossible</h3><p style="margin:0">${e&&e.code==="qr"?"Ce QR code n'est plus valable (il a peut-être été régénéré). Connecte-toi avec ton pseudo et ton mot de passe, ou demande une nouvelle fiche à ton enseignant.":esc(authMsg(e))}</p><div class="grid2"><button class="btn" data-mact="close">OK</button><button class="btn primary" data-act="qrScan">📷 Scanner à nouveau</button></div>`),60)}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('[data-act="qrScan"],[data-act="qrScanClose"]');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.act==="qrScanClose"){qrScanStop();closeModal()}else qrScanOpen()},true);
/* Fiches de connexion : 8 par feuille A4 (2 × 4), pointillés de découpe, noir et blanc */
async function printQr(ids,dejaVu){const L=ids?eleves.filter(e=>ids.includes(e.id)):eleves;if(!L.length)return;
  // 2026.11.28-4 : avant d'imprimer, on essaie chaque compte avec les identifiants de sa fiche
  if(!dejaVu){const av=L.filter(e=>!VC[e.id]||!["ok","repare"].includes(VC[e.id].etat));if(av.length){toast(`Vérification des comptes avant l'impression…`);const r=await vcRun(av,true);if(!r)return;
    if(r.stop){toast("Vérification impossible pour l'instant (connexion ou trop d'essais) : réessayez dans quelques minutes");return}
    if(r.ko.length){const bons=L.filter(e=>!r.ko.includes(e));openModal(`<h3>⚠️ ${r.ko.length} compte${r.ko.length>1?"s":""} ne s'ouvre${r.ko.length>1?"nt":""} pas</h3><p style="margin:0">${r.ko.map(e=>`N°${e.numero} <code>${esc(e.login)}</code> : ${esc(VC[e.id].msg)}`).join("<br>")}<br><br>Touchez « Recréer le compte » sur sa ligne, puis imprimez sa nouvelle fiche.</p><div class="grid2"><button class="btn" data-mact="close">Fermer</button>${bons.length?`<button class="btn primary" id="vc-goprint">Imprimer les ${bons.length} autres</button>`:""}</div>`);
      const g=$("#vc-goprint");if(g)g.onclick=()=>{closeModal();printQr(bons.map(e=>e.id),true)};return}}}
  const manque=L.filter(e=>!e.qr);
  if(manque.length){try{let i=0;for(const e of manque){i++;toast(`Préparation des QR codes… ${i} / ${manque.length}`);await qrCreer(e)}}catch(x){console.error(x);toast(authMsg(x));return}
    const n=L.length;confirmBox("Fiches prêtes",`${n} fiche${n>1?"s":""} de connexion prête${n>1?"s":""} à imprimer.`,"Continuer",()=>{closeModal();qrPrintNow(L)});return}
  qrPrintNow(L)}
/* 2026.11.27-3 : PDF généré dans l'appli (window.print() est ignoré sur beaucoup de téléphones, surtout appli sur l'écran d'accueil) */
let qrPdfUrl=null;
async function qrPrintNow(L){const rep=getReperes(classe.id);let blob;
  try{const m=await import("./qrpdf.js?v=2026.12.07-13");blob=m.fichesPdf(L.map(e=>({nom:rep[e.id]||"",classe:classe.nom,pseudo:e.login,mdp:e.password,url:qrUrl(e.qr)})))}
  catch(x){console.error(x);toast("Impossible de créer le PDF : "+((x&&x.message)||x));return}
  const n=L.length,nom=`fiches-connexion-${slug(classe.nom)||"classe"}${n===1?"-"+L[0].numero:""}.pdf`,file=new File([blob],nom,{type:"application/pdf"});
  if(qrPdfUrl)URL.revokeObjectURL(qrPdfUrl);qrPdfUrl=URL.createObjectURL(blob);
  const share=!!(navigator.canShare&&(()=>{try{return navigator.canShare({files:[file]})}catch(e){return false}})());
  openModal(`<h3>🖨 Fiches de connexion</h3><p style="margin:0">${n} fiche${n>1?"s":""} prête${n>1?"s":""} (PDF A4, 8 par page, à découper).</p>
    <div class="stack">${share?`<button class="btn primary" id="qrp-share">📤 Partager / Imprimer</button>`:""}
    <a class="btn ${share?"":"primary"}" href="${qrPdfUrl}" target="_blank" rel="noopener">📄 Ouvrir le PDF</a>
    <a class="btn" href="${qrPdfUrl}" download="${esc(nom)}">⬇ Télécharger le PDF</a>
    <p class="hint" style="margin:0">${share?"Sur téléphone ou tablette : « Partager / Imprimer » puis choisissez Imprimer (ou enregistrez le fichier).":"Ouvrez le PDF puis imprimez-le (Ctrl + P) en taille réelle (100 %)."}</p>
    <button class="btn ghost" data-mact="close">Fermer</button></div>`);
  const sb=$("#qrp-share");if(sb)sb.onclick=async()=>{try{await navigator.share({files:[file],title:"Fiches de connexion"})}catch(x){if(x&&x.name!=="AbortError")toast("Partage impossible : utilisez « Ouvrir le PDF ».")}}}
function mergeSettings(r){const s=clone(DEF_SETTINGS);if(!r)return s;if(r.tol)s.tol=r.tol;Object.keys(s.themes).forEach(k=>{if(r.themes&&r.themes[k]){["reps","pct"].forEach(p=>{if(Array.isArray(r.themes[k][p]))s.themes[k][p]=r.themes[k][p]})}});return s}
function authMsg(e){if(fb.estPanneCache(e)){fb.reparerCache();return"Réparation de la mémoire du carnet sur ce téléphone… la page va se recharger."}const c=(e&&e.code)||"";return({"auth/invalid-credential":"Identifiant ou mot de passe incorrect.","auth/wrong-password":"Identifiant ou mot de passe incorrect.","auth/user-not-found":"Identifiant ou mot de passe incorrect.","auth/invalid-email":"Identifiant invalide.","auth/too-many-requests":"Trop de tentatives. Réessaie dans quelques minutes.","auth/network-request-failed":"Pas de connexion internet.","auth/email-already-in-use":"Ce compte existe déjà.","auth/weak-password":"Mot de passe trop court (6 caractères minimum).","auth/requires-recent-login":"Par sécurité, déconnectez-vous puis reconnectez-vous avant de changer le mot de passe.","permission-denied":"Action refusée par les règles de sécurité.","lent":"La connexion est trop lente ou figée. Réessaie (la connexion sera relancée).","unavailable":"Serveur injoignable (connexion coupée). Réessaie dans un instant.","not-found":"Document introuvable (il a peut-être été supprimé)."})[c]||("Erreur : "+((e&&e.message)||c))}
/* 2026.11.30-2 : cache Firestore abîmé sur l'appareil (« INTERNAL ASSERTION FAILED ») : réparation automatique. */
window.addEventListener("unhandledrejection",ev=>{if(fb.estPanneCache(ev.reason))fb.reparerCache()});
window.addEventListener("error",ev=>{if(fb.estPanneCache(ev.error||ev.message))fb.reparerCache()});
const reperesKey=cid=>"reperes_"+cid;
const getReperes=cid=>load(reperesKey(cid))||{};
/* 2026.12.05-5 : côté prof, jamais le pseudo : le nom (repère de la classe), sinon « N° x » */
function repAny(uid){if(!me||me.role==="eleve"||!uid)return"";try{for(const c of (typeof classes!=="undefined"&&classes)||[]){const r=getReperes(c.id)[uid];if(r)return r}}catch(e){}return""}
function profNom(uid,login){const r=repAny(uid);if(r)return r;const L=[...((typeof eleves!=="undefined"&&eleves)||[]),...((typeof OP!=="undefined"&&OP&&OP.eleves)||[])],e=L.find(x=>x.id===uid||(login&&x.login===login));return e?`N°${e.numero}${e.login?" · "+e.login:""}`:(login||"")}

/* ---------- Sauvegarde du carnet (élève) ---------- */
function save(){if(CORR){clearTimeout(saveTimer);setSync("pending");saveTimer=setTimeout(corrFlush,700);return}if(COACH){const s=curS();if(!s||s.valide)return;clearTimeout(saveTimer);setSync("pending");saveTimer=setTimeout(flushCoach,500);return}
  if(RO||!carnetId)return;dirtyProfil=true;if(cur)dirty.add(cur);clearTimeout(saveTimer);setSync("pending");saveTimer=setTimeout(flush,700)}
async function flushCoach(){clearTimeout(saveTimer);saveTimer=null;const s=curS();if(!COACH||!s)return;setSync(navigator.onLine===false?"offline":"saving");
  try{if(MOD){const up={};coachPaths(MOD).forEach(p=>{up["valeurs."+p]=gVal(s,p)??null});if(MOD.versions&&s.valeurs._version)up["valeurs._version"]=s.valeurs._version;if(s.valeurs.obsChrono)up["valeurs.obsChrono"]=s.valeurs.obsChrono;await fb.updateSeance(carnetId,s.id,up)}else await fb.coachSaveTours(carnetId,s.id,s.real.tours);setSync("ok")}catch(e){console.error(e);setSync("error");toast(e&&e.code==="permission-denied"?"Tu n'es plus le coach de cette séance.":authMsg(e))}}
async function flush(){if(CORR)return corrFlush();clearTimeout(saveTimer);saveTimer=null;if(VUE){dirty.clear();dirtyProfil=false;return}if(COACH)return flushCoach();if(RO||!carnetId)return;const jobs=[];
  if(dirtyProfil){dirtyProfil=false;jobs.push(fb.updateCarnet(carnetId,{profil:data.profil}))}
  const pubIds=[...dirty];for(const id of [...dirty]){dirty.delete(id);const s=data.seances.find(x=>x.id===id);if(!s||savedValide.has(id))continue;const v=!!s.valide;
    if(isGroupe()&&SYNCED[id]){const p=groupPatch(s);if(p&&Object.keys(p).length){const snap=flatVals(s);jobs.push(fb.updateSeance(carnetId,id,p).then(()=>{SYNCED[id]=snap;if(v)savedValide.add(id)}))}continue}
    let docData=s,merge=false;if(s.coachUid){docData=clone(s);if(MOD){coachPaths(MOD).forEach(p=>{const[a,b]=p.split(".");if(docData.valeurs&&docData.valeurs[a])delete docData.valeurs[a][b]});if(docData.valeurs)delete docData.valeurs.obsChrono}else delete docData.real.tours;merge=true}
    jobs.push(fb.saveSeance(carnetId,id,docData,merge).then(()=>{if(v)savedValide.add(id);if(isGroupe())markSynced(s)}))}
  if(!jobs.length){setSync("ok");return}
  setSync(navigator.onLine===false?"offline":"saving");
  try{await Promise.all(jobs);setSync("ok");ficheLive(pubIds)}catch(e){console.error(e);setSync("error");toast(e&&e.code==="permission-denied"?"Enregistrement refusé : ton prof a fermé ce carnet pour l'instant, ou la page est déjà validée.":authMsg(e))}}
function setSync(st){syncState=st;const el=$("#sync");if(el){el.textContent={ok:"✓ Enregistré",pending:"…",saving:"Enregistrement…",offline:"Hors ligne · gardé sur l'appareil",error:"⚠ Non enregistré"}[st]||"";el.className="sync "+st}}
window.addEventListener("online",()=>{if(syncState==="offline")setSync("saving")});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flush()});
window.addEventListener("pagehide",()=>{if(saveTimer)flush()});

/* ---------- Navigation ---------- */
let RETRY=null,LOADT=null,SILENT=false,SILENTY=0;
function go(name,params){if(SILENT){if(name==="loading")return;if(name==="error")return}clearTimeout(LOADT);const avant=route&&route.name;route={name,...(params||{})};
  if(avant==="qcm"&&name!=="qcm"&&typeof QX!=="undefined"&&QX&&QX.actif)qxSortie("a quitté la page du QCM");
  if(avant==="evalDirect"&&name!=="evalDirect")evStop();
  if(name==="loading"){const r0=route;LOADT=setTimeout(()=>{if(route===r0){try{fb.relancerReseau()}catch(e){}go("error",{msg:"Le chargement prend trop de temps (connexion lente ou figée). Touche « Réessayer » : la connexion est relancée.",retry:true})}},20000)}
  render();if(SILENT)window.scrollTo(0,SILENTY);else window.scrollTo(0,0)}
/* 2026.11.28-9 : la page s'est affichée avec la copie locale ; le serveur apporte du nouveau → on la redessine en silence
   (seulement sur les pages de consultation, et jamais pendant une saisie). */
const FRAIS_OK=new Set(["classes","home","enclasse","dossier","dossiers","classe","actus","progres","stock","dev","modeles","profAccueil","conseils","profilEl"]);
let fraisEnCours=false;
fb.onFrais(async()=>{const r=route&&route.name,f=RETRY;if(fraisEnCours||!f||!FRAIS_OK.has(r))return;
  const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;const md=$("#modal");if(md&&!md.hidden)return;
  if([...document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea")].some(x=>x.value!==x.defaultValue))return;
  fraisEnCours=true;SILENT=true;SILENTY=window.scrollY;try{await f()}catch(e){console.warn("rafraîchissement",e)}finally{SILENT=false;fraisEnCours=false}});
async function retryNow(){go("loading",{msg:"Relance de la connexion…"});try{await fb.relancerReseau()}catch(e){}const f=RETRY;if(f){try{await f()}catch(e){go("error",{msg:authMsg(e),retry:true})}}else go("home")}
function setView(v){view=v;if(v!=="seances")cur=null;render();window.scrollTo(0,0)}
/* Demande à l'IA de l'éditeur : gardée d'un affichage à l'autre (2026.11.21-16) */
document.addEventListener("input",e=>{if(e.target&&e.target.id==="ia-req")iaDraft=e.target.value});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="ia-file"){const f=e.target.files&&e.target.files[0];if(f){iaFile=f;iaOpen=true;rerenderKeep()}}});
document.addEventListener("toggle",e=>{if(e.target&&e.target.classList&&e.target.classList.contains("ia-box"))iaOpen=e.target.open},true);
/* Case remplie par l'observateur : l'élève qui la touche est prévenu (2026.11.21-16) */
document.addEventListener("click",e=>{const c=e.target.closest&&e.target.closest(".coach-lock");if(c)toast("📣 Cette case est remplie par ton observateur (coach), depuis son téléphone")});
function rerenderKeep(){const y=window.scrollY;render();window.scrollTo(0,y)}
function renderHeader(){
  const who=$("#who");
  if(!me){who.innerHTML="";}
  else who.innerHTML=`<span class="role">${ROLE_LABEL[me.role]||""}</span> ${esc(me.role==="eleve"?me.login:me.email||"")}${route.name==="carnet"&&!RO?' <span id="sync" class="sync"></span>':""}`;
  if((route.name==="carnet"&&!RO)||route.name==="coach")setSync(syncState);
  const t=$("#tabs");let h="";
  if(route.name==="carnet"&&CORR){h=`<button class="back" data-nav="corrExit" aria-label="Retour">←</button><button aria-current="true">✏️ Correction · ${esc(carnetDoc&&carnetDoc._login||"")}</button>`}
  else if(route.name==="carnet"){const w=PW(MOD);h=`<button class="back" data-nav="${RO?"suivi":dossierCtx?"dossier":"acts"}" aria-label="Retour">←</button>`+[["seances",MOD&&MOD.pages==="cycle"?"Ma page":w.many[0].toUpperCase()+w.many.slice(1)],["bilan","Bilan"],["profil",isGroupe()?"Groupe":"Profil"]].map(([v,l])=>`<button data-view="${v}" aria-current="${view===v}">${l}</button>`).join("")}
  else if(me&&me.role!=="eleve"&&!["loading","login"].includes(route.name)){const cur2=["classes","classe","suivi"].includes(route.name)?"classes":["modele","dossiers","dossierEd"].includes(route.name)?"modeles":route.name==="profAccueil"?"accueilEl":route.name;
    h=[["classes","Classes"],["modeles","Activités"],["accueilEl","Élèves"],["stock","Stock"],...(me.role==="dev"?[["dev","Dév."]]:[]),["compte","Compte"]].map(([v,l])=>`<button data-nav="${v}" aria-current="${cur2===v}">${l}</button>`).join("")}
  t.querySelector(".wrap").innerHTML=h;t.hidden=!h}
function render(){DIFF=null;document.body.classList.toggle("vue",!!VUE);document.body.classList.toggle("wide",route.name==="modele"&&!!modeleEdit&&SB());document.body.classList.toggle("shell",isShell());document.body.classList.toggle("dwiz",route.name==="dossierEd");document.body.classList.toggle("ue",ueOn());document.body.classList.toggle("carnet",["carnet","coach"].includes(route.name)||(route.name==="modele"&&!!modeleEdit&&modeleEdit.tab==="apercu"));renderHeader();const m=$("#main");let h="";
  try{switch(route.name){
    case"loading":h=`<div class="center-msg"><div class="spinner"></div><p>${esc(route.msg||"Chargement…")}</p></div>`;break;
    case"setup":h=vSetup();break;
    case"login":h=vLogin();break;
    case"noaccount":h=`<div class="card center-card"><h2>Compte non activé</h2><p>Ce compte n'a pas (ou plus) accès au carnet. Demande à ton enseignant de vérifier tes identifiants.</p><button class="btn primary" data-nav="logout">Retour à la connexion</button></div>`;break;
    case"error":h=`<div class="card center-card"><h2>Oups</h2><p>${esc(route.msg)}</p>${RETRY?`<button class="btn primary" data-act="retryNow">↻ Réessayer</button> <button class="btn" data-nav="home">Retour à l'accueil</button>`:`<button class="btn primary" data-nav="home">Réessayer</button>`}</div>`;break;
    case"acts":h=vActs();break;
    case"coach":h=curS()?(MOD?gCoach(curS()):vCoach(curS())):`<div class="card center-card"><p>Séance introuvable.</p></div>`;break;
    case"carnet":h=MOD&&carnetDoc&&carnetDoc.sansGroupe?vSansGroupe():MOD?(view==="profil"?gProfil():view==="bilan"?gBilan()+(RO&&!LOCK?vAfl3Prof():""):(cur?gSeance(curS()):gListe())):(view==="profil"?vProfil():view==="bilan"?vBilan()+(RO&&!LOCK?vAfl3Prof():""):(cur?vSeance(curS()):vListe()));if(LOCK&&route.name==="carnet")h=vLockBand()+h;break;
    case"modeles":h=vModeles();break;
    case"dossiers":h=vDossiers();break;
    case"dossierEd":h=vDossierEd();break;
    case"qcmEd":h=QE?vQcmEd():"";break;
    case"qcm":h=QV?vQcm():"";break;
    case"dossier":h=vDossierEleve()+(me&&me.role==="eleve"?vBottomNav():"");break;
    case"progres":h=vProgres()+vBottomNav();break;
    case"stock":h=vStock();break;
    case"home":h=vHome()+vBottomNav();break;
    case"enclasse":h=vEnClasse()+vBottomNav();break;
    case"profilEl":h=vProfilEl()+vBottomNav();break;
    case"conseils":h=vConseilsPage()+vBottomNav();break;
    case"actus":h=vActusPage()+vBottomNav();break;
    case"profAccueil":h=PA?vProfAccueil():"";break;
    case"feuille":h=FE?(ueOn()?vUnEcran():vFeuillePage()):"";break;
    case"feuilleLocale":h=FL?vFeuilleLocale():"";break;
    case"outilProf":h=OP?(ueOn()?vUnEcran():vOutilProf()):"";break;
    case"co":h=CO?vCo():"";break;
    case"coProf":h=CP?vCoProf():"";break;
    case"coCfg":h=CC?vCoCfg():"";break;
    case"modele":h=vModele();break;
    case"classes":h=vClasses();break;
    case"classe":h=vClasse();break;
    case"suivi":h=MOD?gSuivi():vSuivi();break;
    case"evalDirect":h=gEvalDirect();break;
    case"dev":h=vDev();break;
    case"compte":h=vCompte();break;
  }}catch(e){console.error(e);h=(isShell()&&["dossier","enclasse","progres"].includes(route.name)?vVueBanner():"")+`<div class="card center-card"><h2>Erreur d'affichage</h2><p>${esc(e.message)}</p>${isShell()?`<button class="btn primary" data-act="shTab" data-t="home">← Retour à l'accueil</button>`:""}</div>`+(isShell()?vBottomNav():"")}
  m.innerHTML=(isShell()&&["dossier","enclasse","progres"].includes(route.name)?"":vVueBanner())+h;syncWatch();tutoInject();obsBand();wlSync()}
function syncWatch(){const s=curS&&data?curS():null;
  const lv=!!(s&&route.name==="carnet"&&RO&&!CORR&&LIVEP&&LIVEP===carnetId+"__"+s.id);
  const want=s&&(lv||(route.name==="coach"&&COACH)||(route.name==="carnet"&&!RO&&!COACH&&!CORR&&(s.coachUid||isGroupe())&&!s.valide))?`${carnetId}/${s.id}`:null;
  if(want===watchKey)return;if(watchUnsub){watchUnsub();watchUnsub=null}watchKey=want;if(!want)return;
  const sid=s.id;watchUnsub=fb.watchSeance(carnetId,sid,(d,err)=>{if(err){if(COACH){toast("Tu n'es plus le coach de cette séance.");}return}
    const loc=data&&data.seances.find(x=>x.id===sid);if(!d||!loc)return;
    const busy=!$("#modal").hidden||(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
    if(lv){if(!RO||CORR)return;const before=JSON.stringify(loc);Object.keys(d).forEach(k=>{if(k!=="id")loc[k]=d[k]});if(MOD)gEnsure(MOD,loc);if(JSON.stringify(loc)!==before&&!busy)rerenderKeep();return}
    if(COACH){if(saveTimer)return;const before=JSON.stringify(loc);Object.keys(d).forEach(k=>{if(k!=="id")loc[k]=d[k]});if(MOD)gEnsure(MOD,loc);else syncTours(loc);if(JSON.stringify(loc)!==before&&!busy)rerenderKeep()}
    else if(MOD&&isGroupe()){if(mergeRemote(loc,d)){gEnsure(MOD,loc);if(!busy)rerenderKeep()}}
    else if(MOD){let ch=false;if(MOD.versions&&d.valeurs&&d.valeurs._version&&JSON.stringify(d.valeurs._version)!==JSON.stringify(loc.valeurs._version)&&(+d.valeurs._version.t||0)>=(+(loc.valeurs._version||{}).t||0)){loc.valeurs._version=d.valeurs._version;ch=true}coachPaths(MOD).forEach(p=>{const[a,b]=p.split("."),nt=gVal(d,p);if(nt===undefined)return;if(JSON.stringify(nt)!==JSON.stringify(gVal(loc,p))){loc.valeurs[a]=loc.valeurs[a]||{};loc.valeurs[a][b]=nt;ch=true}});if(ch){gEnsure(MOD,loc);if(!busy)rerenderKeep();else toast("Ton coach a mis à jour ta page")}}
    else{const nt=d.real&&d.real.tours;if(!nt)return;if(JSON.stringify(nt)!==JSON.stringify(loc.real.tours)){loc.real.tours=nt;syncTours(loc);if(!busy)rerenderKeep();else toast("Ton coach a mis à jour les temps")}}})}

/* ---------- Écrans : connexion ---------- */
function vSetup(){return`<div class="card center-card"><h2>Configuration requise</h2><p>Complétez <code>js/config.js</code> avec la configuration de votre projet Firebase, puis rechargez la page. Le guide est dans le fichier README.md.</p></div>`}
function vLogin(){return`<div class="login">
  <div class="login-hero"><div class="lh-badge">EPS</div><h1>Carnet<br>d'entraînement</h1><p>Conçois, réalise et analyse tes séances. Ta correction arrive à la fin de chaque séance.</p></div>
  <form class="card stack" id="login-form" autocomplete="on">
    <h2>Connexion</h2>
    <label class="f">Identifiant (élève) ou e-mail (prof)<input id="l-id" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required placeholder="ex. 1g2-07-k4m" class="ident"></label>
    <label class="f">Mot de passe<input id="l-pw" name="password" type="password" autocomplete="current-password" required class="ident"></label>
    <div class="err" id="l-err" role="alert"></div>
    <button class="btn primary big" type="submit">Se connecter</button>
    <button class="btn ghost small" type="button" data-act="forgot">Mot de passe oublié ? (profs)</button>
  </form>
  <button class="btn big qrs-btn" type="button" data-act="qrScan">📷 Scanner mon QR code</button>
  <section class="card"><div class="row"><div><strong>Vous êtes professeur d'EPS ?</strong><div class="hint">Demandez un accès pour créer vos classes.</div></div><span class="spacer"></span><button class="btn" data-act="askAccess">Demander un accès</button></div></section>
  <p class="hint center">Aucun nom d'élève n'est enregistré : chaque élève se connecte avec un identifiant anonyme.</p>
  ${DEV_EMAIL&&!DEV_EMAIL.includes("A_REMPLACER")&&new URLSearchParams(location.search).has("init")?`<p class="center"><button class="btn ghost small" data-act="devInit">Initialiser le compte développeur</button></p>`:""}
</div>`}

/* ---------- Écrans : élève ---------- */
function vActs(){const cl=coachings.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const coachH=`<section class="card"><div class="sec-h"><h3>📣 Séances à coacher</h3><span class="spacer"></span><button class="btn ghost small" data-act="refreshCoach">Actualiser</button></div>
    ${cl.length?`<div class="list-s">${cl.map(c=>`<button class="s-item" data-act="openCoach" data-id="${c.id}" style="border-left-color:var(--accent)"><div><strong><code>${esc(nomL(c.eleveLogin))}</code></strong><div class="hint">${esc((ACTIVITES[c.activite]||{}).titre||"")} · séance du ${fmtDate(c.date)}</div></div><span class="chip">Coacher →</span></button>`).join("")}</div>`:`<p class="hint" style="margin:0">Quand un camarade te choisit comme coach, sa séance apparaît ici.</p>`}</section>`;
  if(actsDossiers)return`<div class="stack">${coachH}${vOutilsGeneraux()}<h2>Mes activités</h2><p class="hint" style="margin:-6px 0 0">Choisis une activité : tu y trouves ton carnet d'entraînement et les fiches de ton enseignant.</p>
  ${actsDossiers.length?`<div class="acts">${actsDossiers.map(d=>`<button class="act-card" data-act="openDossier" data-id="${d.id}"><span class="act-ca">${esc(d.ca||"")}</span><span class="act-t">${esc(d.titre)}</span><span class="act-d">${esc(d.desc||"")}</span><span class="act-go">Ouvrir →</span></button>`).join("")}</div>`:`<div class="card"><p style="margin:0">Ton enseignant n'a pas encore ouvert d'activité pour ta classe.</p></div>`}</div>`;
  return`<div class="stack">${coachH}${vOutilsGeneraux()}<h2>Mes activités</h2><p class="hint" style="margin:-6px 0 0">Choisis l'activité pour ouvrir ton carnet d'entraînement.</p>
  <div class="acts">${[...Object.entries(ACTIVITES).map(([k,a])=>({id:k,...a})),...actsList].map(a=>`<button class="act-card" data-act="openAct" data-a="${a.id}"><span class="act-ca">${esc(a.ca||"")}</span><span class="act-t">${esc(a.titre)}</span><span class="act-d">${esc(a.desc||"")}</span><span class="act-go">Ouvrir mon carnet →</span></button>`).join("")}</div></div>`}
async function openActs(){RETRY=()=>openActs();dossierCtx=null;COACH=false;coachCtx=null;carnetId=null;data=null;cur=null;MOD=null;PREVIEW=false;go("loading");
  try{coachings=await fb.listCoachings(me.uid)}catch(e){console.error(e);coachings=[]}
  try{const cl=await fb.getClasse(me.classeId);eleveClasse=cl;actsDossiers=await loadClasseDossiers(cl);actsList=actsDossiers?[]:await loadActs(cl)}catch(e){console.error(e);actsList=[];actsDossiers=null}
  try{eleveSessions=sessEleve(await fb.listSessionsActives(me.classeId,me.profId))}catch(e){eleveSessions=[]}
  ecReset();try{await ecExamLoad(eleveClasse)}catch(e){console.warn(e)}go(actsDossiers?"enclasse":"acts")}
let actsDossiers=null;
const OC_RETRY={};
async function openCoach(id){RETRY=()=>openCoach(id);const c=coachings.find(x=>x.id===id);if(!c)return;go("loading",{msg:"Ouverture de la séance…"});
  try{const sd=await fb.getSeance(c.carnetId,c.sid);if(!sd)throw{code:"not-found"};
    if(c.activite===CA5_ID){MOD=(await ca5Modele(me.profId)).M;ca5Convert(sd)}else{const d=await fb.getModele(c.activite);if(!d)throw{code:"not-found"};MOD=normModele(d.modele||d.brouillon)}gEnsure(MOD,sd);
    COACH=true;RO=false;coachCtx=c;carnetId=c.carnetId;data={profil:blankProfil(),seances:[sd]};cur=sd.id;syncState="ok";chrono.key=null;go("coach")}
  catch(e){console.error(e);if(e&&(e.code==="permission-denied"||e.code==="not-found")&&!OC_RETRY[id]){OC_RETRY[id]=1;setTimeout(()=>openCoach(id),1500);return}toast(e&&e.code==="permission-denied"||e.code==="not-found"?"Cette séance n'est plus disponible : l'élève t'a retiré ou l'a supprimée.":authMsg(e));
    openActs()}}
/* 2026.11.30-2 : un carnet tout juste créé peut ne pas être encore connu du serveur → refus passager : on réessaie. */
async function seancesSur(cid){for(let i=0;;i++){try{return await fb.listSeances(cid)}catch(e){if(!(e&&e.code==="permission-denied")||i>=2)throw e;await new Promise(r=>setTimeout(r,1200*(i+1)))}}}
async function openCarnetEleve(act){RETRY=()=>openCarnetEleve(act);return openCarnetModele(act);go("loading",{msg:"Ouverture du carnet…"});
  try{MOD=null;PREVIEW=false;activite=act;RO=false;carnetId=`${me.uid}_${act}`;
    let c=await fb.getCarnet(carnetId);
    if(!c){const base={eleveUid:me.uid,profId:me.profId,classeId:me.classeId,activite:act,profil:blankProfil()};await fb.createCarnet(carnetId,base);c={id:carnetId,...base}}
    const [ss,cl]=await Promise.all([fb.listSeances(carnetId),fb.getClasse(me.classeId).catch(()=>null)]);
    settings=mergeSettings(cl&&cl.reglages&&cl.reglages[act]);setCarnetData(c,ss);view="seances";cur=null;syncState="ok";go("carnet")}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
function setCarnetData(c,ss){carnetDoc=c;carnetId=c.id;
  data={profil:{...blankProfil(),...(c.profil||{})},seances:ss.slice().sort((a,b)=>(a.ordre||0)-(b.ordre||0))};
  if(!data.profil.rms||!data.profil.rms.length)data.profil.rms=[{nom:"",kg:""}];
  if(MOD)data.seances.forEach(s=>{if(c.activite===CA5_ID||activite===CA5_ID)ca5Convert(s);gEnsure(MOD,s)});
  else data.seances.forEach(s=>{s.autoeval=s.autoeval||{afl2:null,afl3:null};s.real=s.real||{tours:[]};s.real.tours=s.real.tours||[];s.echauffement=s.echauffement||{exos:[],pret:""};s.analyse=s.analyse||{}});
  savedValide=new Set(data.seances.filter(s=>s.valide).map(s=>s.id));dirty.clear();dirtyProfil=false;if(c.groupe)data.seances.forEach(markSynced)}

async function setCoach(s){if(apercuBloque())return;const inp=$("#coach-id"),err=$("#coach-err"),login=String(inp.value||"").trim().toLowerCase();err.textContent="";
  if(!login){err.textContent="Entre l'identifiant de ton coach.";return}
  if(login===String(me.login).toLowerCase()){err.textContent="Tu ne peux pas être ton propre coach.";return}
  try{const l=await fb.getLogin(login);if(!l){err.textContent="Identifiant introuvable dans ta classe.";return}
    s.coachLogin=login;s.coachUid=l.uid;if(MOD)s.coachChamp=gCoachField(MOD,s);dirty.add(s.id);await flush();
    await fb.setCoaching(`${carnetId}__${s.id}`,{coachUid:l.uid,eleveUid:me.uid,eleveLogin:me.login,carnetId,sid:s.id,classeId:me.classeId,activite,date:s.date});
    toast("Coach ajouté : il retrouve ta séance dans « Séances à coacher »");rerenderKeep()}
  catch(e){console.error(e);err.textContent=e&&e.code==="permission-denied"?"Identifiant introuvable dans ta classe.":authMsg(e)}}
async function delCoach(s){const id=`${carnetId}__${s.id}`;s.coachLogin=null;s.coachUid=null;dirty.add(s.id);
  try{await fb.saveSeance(carnetId,s.id,s,false);await fb.deleteCoaching(id)}catch(e){toast(authMsg(e))}rerenderKeep()}

/* ---------- Écrans : prof ---------- */
async function loadClasses(){classes=(await fb.listClasses(me.uid)).sort((a,b)=>String(a.nom).localeCompare(String(b.nom),"fr",{numeric:true}))}
function vClasses(){const year=(()=>{const d=new Date(),y=d.getFullYear();return d.getMonth()>=7?`${y}-${y+1}`:`${y-1}-${y}`})();
  return`<div class="stack"><div class="row"><h2>Mes classes</h2></div>${vLecBanner()}${vEtabNudge()}
  ${classes.length?`<div class="grid-cards">${classes.map(c=>`<button class="class-card" data-act="openClasse" data-id="${c.id}"><span class="cc-n">${esc(c.nom)}</span><span class="hint">${esc(c.annee||"")}</span><span class="chip">${c.nbEleves||0} élève${(c.nbEleves||0)>1?"s":""}</span></button>`).join("")}</div>`:`<div class="card"><p style="margin:0">Aucune classe pour l'instant. Créez votre première classe ci-dessous.</p></div>`}
  <form class="card" id="new-classe"><div class="sec-h"><h3>Nouvelle classe</h3></div>
    <div class="grid2"><label class="f">Nom de la classe<input id="nc-nom" required maxlength="20" placeholder="ex. 1G2"></label><label class="f">Année scolaire<input id="nc-annee" value="${year}" maxlength="12"></label></div>
    <button class="btn primary" type="submit" style="margin-top:10px">Créer la classe</button></form></div>`}
let classeDossiers=null;
async function openClasse(id,tab){RETRY=()=>openClasse(id,tab);go("loading");try{await migrerDossiers();const pDos=fb.listDossiers(me.uid),pEl=fb.listEleves(id);pDos.catch(()=>{});pEl.catch(()=>{});
    classe=await fb.getClasse(id)||classes.find(c=>c.id===id);const[cd,ds,el]=await Promise.all([loadClasseActs(classe),pDos,pEl]);classeDossiers=cd;classeActs=classeDossiers?[]:await loadActs(classe);dossiers=ds.sort((a,b)=>String(a.titre).localeCompare(String(b.titre),"fr"));eleves=el.sort((a,b)=>(a.numero||0)-(b.numero||0));if(classe.profId===me.uid)nvAuto(classe).catch(x=>console.warn("noms visibles",x));classeTab=(SILENT&&classeTab)||tab||(lecOn(classe)?"seance":(classeTab==="correction"?"correction":"activites"));if(classeTab==="vigie")classeTab="seance";if(classeTab==="correction"){await openCorrTab();return}if(classeTab==="seance")await cxfLoad();go("classe")}catch(e){go("error",{msg:authMsg(e)})}}
function vClasse(){const c=classe,rep=getReperes(c.id);
  const tabs=`<div class="seg2 cl-tabs">${[["activites","🗂 Préparer"],["seance",lecOn(c)?'<span class="live-dot" aria-hidden="true"></span> En séance':"▶️ En séance"],["correction","✏️ Corriger"]].map(([k,l])=>`<button data-act="classeTab" data-t="${k}" aria-current="${classeTab===k||(k==="activites"&&classeTab==="eleves")}">${l}</button>`).join("")}</div>`;
  let body="";
  if(classeTab==="activites"&&classeDossiers)body=vSeanceJourProf()+(classeDossiers.length?classeDossiers.map(({d,carnets,outils})=>`<section class="card"><div class="sec-h"><span class="act-ca">${esc(d.ca||"")}</span><h3>${esc(d.titre)}</h3><span class="spacer"></span><button class="btn ghost small" data-act="openDossierEd" data-id="${d.id}">Modifier</button></div>
      ${carnets.length?`<div class="list-s">${carnets.map(x=>`<button class="s-item" data-act="openSuivi" data-a="${x.id}" style="border-left-color:var(--accent)"><div><strong>📒 ${esc(x.titre)}</strong><div class="hint">${x.pub?"Carnets des élèves et notes":"Pas encore publié"}</div></div><span class="chip">Voir →</span></button>${vCxAcces(x.id,true)}`).join("")}</div>`:""}${(outils||[]).length?`<div class="list-s" style="margin-top:8px">${outils.map(x=>`<button class="s-item" data-act="openOutilProf" data-d="${d.id}" data-o="${x.id}" style="border-left-color:var(--d2)"><div><strong>${OUTILS[x.kind].ic} ${esc(x.titre)}</strong><div class="hint">Réglages, ${x.kind==="feuille"?"poules et séances":"séances"}</div></div><span class="chip">Ouvrir →</span></button>`).join("")}</div>`:""}${!carnets.length&&!(outils||[]).length?'<p class="hint" style="margin:0">Rien dans cette activité.</p>':""}</section>`).join(""):`<div class="card"><p style="margin:0">Aucune activité ouverte pour cette classe.</p></div>`)
    +`<section class="card"><div class="sec-h"><h3>Activités de la classe</h3></div>${dossiers.map(d=>`<label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-clsdos="${d.id}" ${(classe.dossiers||[]).includes(d.id)?"checked":""} style="width:20px;height:20px"> ${esc(d.titre)}</label>`).join("")||'<p class="hint">Aucune activité.</p>'}
      <div class="row" style="margin-top:8px"><button class="btn small" data-nav="modeles">Gérer mes activités</button></div></section>`+vPrepPlus();
  else if(classeTab==="activites")body=`<div class="acts">${[...Object.entries(ACTIVITES).map(([k,a])=>({id:k,...a})),...classeActs].map(a=>`<button class="act-card" data-act="openSuivi" data-a="${a.id}"><span class="act-ca">${esc(a.ca||"")}</span><span class="act-t">${esc(a.titre)}</span><span class="act-d">Carnets d'entraînement des élèves et notes.</span><span class="act-go">Voir les carnets →</span></button>`).join("")}</div>
    <section class="card"><div class="row"><div><strong>Une autre activité ?</strong><div class="hint">Créez un carnet avec l'IA à partir de son référentiel, puis activez-le pour cette classe.</div></div><span class="spacer"></span><button class="btn" data-nav="modeles">Mes carnets</button></div></section>`+vPrepPlus();
  else if(classeTab==="vigie"||classeTab==="seance")body=vSeanceTab();
  else if(classeTab==="correction")body=vCorrTab();
  else body=`<div class="row"><button class="btn ghost small" data-act="classeTab" data-t="activites">← Préparer</button></div><section class="card"><div class="sec-h"><h3>Comptes élèves</h3><span class="spacer"></span>${eleves.length?`<button class="btn small" data-act="copyIds">Copier</button><button class="btn small" data-act="printIds">Imprimer les fiches</button><button class="btn small" data-act="vcAll" ${VC.busy?"disabled":""}>🔎 Vérifier les comptes</button><button class="btn small primary" data-act="printQr">🖨 Imprimer les fiches de connexion</button>`:""}</div>
    <p class="hint" style="margin:-4px 0 10px">Chaque compte est essayé avec ses identifiants à sa création et avant l'impression des fiches (« 🔎 Vérifier les comptes » pour tout revérifier). Distribuez les identifiants aux élèves. La colonne « Nom » reste sur cet appareil : elle n'est jamais envoyée en clair (voir « Noms des élèves » ci-dessous).</p>
    ${eleves.length?`<div class="scroll"><table class="ids"><thead><tr><th>N°</th><th>Identifiant</th><th>Mot de passe</th><th>Nom (cet appareil)</th><th>Fiche de connexion</th><th>Connexion</th><th></th></tr></thead><tbody>${eleves.map(e=>`<tr><td>${e.numero}</td><td><code>${esc(e.login)}</code></td><td><code>${esc(e.password)}</code></td><td><input id="rep-${e.id}" data-repere="${e.id}" value="${esc(rep[e.id]||"")}" maxlength="40" style="min-width:140px"></td><td style="white-space:nowrap"><button class="btn ghost small" data-act="printQr1" data-id="${e.id}">🖨 Fiche</button> <button class="btn ghost small" data-act="regenQr" data-id="${e.id}">Régénérer le QR code</button></td><td id="vc-${e.id}" class="vc-td">${vcChip(e)}</td><td><button class="btn ghost small" data-act="delEleve" data-id="${e.id}" aria-label="Supprimer le compte">✕</button></td></tr>`).join("")}</tbody></table></div>`:`<p class="hint">Aucun élève dans cette classe.</p>`}
    <form id="add-eleves" class="row" style="margin-top:12px;align-items:end"><label class="f" style="width:150px">Nombre de comptes<input id="ae-n" type="number" min="1" max="40" value="${eleves.length?1:30}"></label><button class="btn primary" type="submit">Créer les comptes</button></form>
    <div id="ae-prog" class="hint" style="margin-top:8px"></div></section>
    ${eleves.length?vNomsCard():""}
    ${eleves.length?"":`<button class="btn danger small" data-act="delClasse">Supprimer la classe</button>`}`;
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-nav="classes">← Mes classes</button><span class="spacer"></span><button class="btn small" data-act="vueEleve">👁 Vue élève</button></div>
  <div class="class-hero"><span class="eyebrow">${esc(c.annee||"")}</span><h2>${esc(c.nom)}</h2></div>${tabs}${body}</div>`}
async function addEleves(n){const prog=$("#ae-prog"),c=classe;let maxN=eleves.reduce((m,e)=>Math.max(m,e.numero||0),0),ok=0;
  const btn=$("#add-eleves button");if(btn)btn.disabled=true;
  for(let i=0;i<n;i++){const numero=maxN+1,login=`${slug(c.nom)}-${String(numero).padStart(2,"0")}-${rnd(3)}`,password=genPwdEleve();
    if(prog)prog.textContent=`Création du compte ${i+1} / ${n}…`;
    try{const uid=await fb.createAccount(loginToEmail(login),password);
      await fb.setUser(uid,{role:"eleve",login,profId:me.uid,classeId:c.id,numero});
      await fb.addEleve(c.id,uid,{login,password,numero});
      await fb.setLogin(login,{uid,classeId:c.id,profId:me.uid});
      eleves.push({id:uid,login,password,numero});maxN=numero;ok++}
    catch(e){console.error(e);toast(authMsg(e));break}}
  c.nbEleves=eleves.length;try{await fb.updateClasse(c.id,{nbEleves:eleves.length})}catch(e){}
  toast(`${ok} compte${ok>1?"s":""} créé${ok>1?"s":""} : vérification de la connexion…`);render();
  // 2026.11.28-4 : chaque compte créé est essayé avec ses identifiants (comme l'élève le fera)
  if(ok)await vcRun(eleves.slice(-ok))}
async function supprimerCompteEleve(el){const cs=await fb.listCarnetsEleve(me.uid,el.id);for(const c of cs){const ss=await fb.listSeances(c.id);for(const s of ss)await fb.deleteSeance(c.id,s.id);await fb.deleteCarnet(c.id)}
  await fb.deleteUser(el.id).catch(x=>{if(x&&x.code!=="not-found")throw x});await fb.deleteEleve(classe.id,el.id);await fb.deleteAlias(el.login).catch(()=>{});if(el.qr)await qrId(el.qr).then(fb.deleteQrLogin).catch(()=>{});await fb.deleteLogin(el.login).catch(()=>{});
  eleves=eleves.filter(x=>x.id!==el.id);delete VC[el.id];classe.nbEleves=eleves.length;await fb.updateClasse(classe.id,{nbEleves:eleves.length})}
/* ---------- Vérification des comptes élèves (2026.11.28-4) ----------
   Pour chaque compte : connexion avec l'identifiant et le mot de passe de la fiche (application secondaire, le prof reste connecté),
   lecture de la fiche du compte et de la classe avec les droits de l'élève, identifiant (logins) et QR code.
   Ce qui manque est réparé tout seul ; un compte qui refuse ses identifiants peut être recréé (même numéro, même nom). */
let VC={};
const VC_IC={ok:"✅",repare:"🛠️",ko:"⚠️",att:"⏳",en:"…"};
const vcChip=e=>{const v=VC[e.id];return v?`<span class="vc vc-${v.etat}" title="${esc(v.msg)}">${VC_IC[v.etat]} ${esc(v.msg)}</span>${v.etat==="ko"?` <button class="btn small primary" data-act="vcRecreer" data-id="${e.id}">Recréer le compte</button>`:""}`:""};
async function vcUn(e){const c=classe,r=await fb.verifierCompte(loginToEmail(e.login),e.password);
  if(!r.auth){if(/too-many|network/.test(r.err))return{etat:"att",msg:/network/.test(r.err)?"Pas de connexion internet":"Trop d'essais : réessayez dans quelques minutes",stop:true};
    return{etat:"ko",msg:/user-not-found/.test(r.err)?"Ce compte n'existe pas":"Le mot de passe de la fiche est refusé"}}
  if(r.uid!==e.id)return{etat:"ko",msg:"Ces identifiants ouvrent un autre compte"};
  const fix=[];let u=r.user;if(!u&&r.err){try{u=await fb.getUser(e.id)}catch(x){}}
  if(!u){await fb.setUser(e.id,{role:"eleve",login:e.login,profId:me.uid,classeId:c.id,numero:e.numero});fix.push("fiche du compte refaite")}
  else if(u.role!=="eleve"||u.classeId!==c.id||u.login!==e.login)return{etat:"ko",msg:"Ce compte est rattaché à une autre classe"};
  else if(!r.err&&!r.classe)return{etat:"ko",msg:"La classe ne s'ouvre pas pour cet élève"};
  let l=null,lok=true;try{l=await fb.getLogin(e.login)}catch(x){lok=false}
  if(!lok)return{etat:"ko",msg:"Identifiant déjà pris par un autre compte"};
  if(!l||l.uid!==e.id||l.classeId!==c.id||l.profId!==me.uid){if(l)await fb.deleteLogin(e.login).catch(()=>{});await fb.setLogin(e.login,{uid:e.id,classeId:c.id,profId:me.uid,...(l&&l.pseudo?{pseudo:l.pseudo}:{}),...(l&&l.avatar?{avatar:l.avatar}:{})});fix.push("identifiant réparé")}
  if(e.qr){let ok=false;try{const d=await fb.getQrLogin(await qrId(e.qr));if(d&&d.uid===e.id&&d.login===e.login){const pw=new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(d.iv)},await qrKey(e.qr),unb64(d.ct)));ok=pw===e.password}}catch(x){}
    if(!ok){await qrCreer(e);fix.push("QR code refait : réimprimez sa fiche")}}
  return fix.length?{etat:"repare",msg:"Réparé ("+fix.join(", ")+")"}:{etat:"ok",msg:"Connexion vérifiée"}}
async function vcRun(L,silence){if(VC.busy)return null;VC.busy=true;const cid=classe.id;let n=0,ko=[],stop=false;
  try{for(const e of L){if(!classe||classe.id!==cid)break;n++;VC[e.id]={etat:"en",msg:`Vérification ${n} / ${L.length}…`};vcPaint();
      let r;try{r=await vcUn(e)}catch(x){console.warn(x);r={etat:"att",msg:authMsg(x)}}VC[e.id]=r;vcPaint();if(r.etat==="ko")ko.push(e);if(r.stop){stop=true;break}
      await new Promise(ok=>setTimeout(ok,200))}}
  finally{VC.busy=false}
  if(!silence)toast(stop?"Vérification interrompue : réessayez dans quelques minutes":ko.length?`⚠️ ${ko.length} compte${ko.length>1?"s":""} ne s'ouvre${ko.length>1?"nt":""} pas : touchez « Recréer le compte »`:`✅ ${n} compte${n>1?"s":""} vérifié${n>1?"s":""} : tout fonctionne`);
  if(route.name==="classe")rerenderKeep();return{ko,stop}}
function vcPaint(){if(route.name!=="classe")return;eleves.forEach(e=>{const el=document.getElementById("vc-"+e.id);if(el)el.innerHTML=vcChip(e)})}
// Recrée un compte qui ne s'ouvre pas : nouvel identifiant et nouveau mot de passe, même numéro, même nom (sur cet appareil)
function vcRecreer(id){const el=eleves.find(x=>x.id===id);if(!el)return;
  confirmBox("Recréer ce compte ?",`Le compte N°${el.numero} <code>${esc(el.login)}</code> ne s'ouvre pas avec les identifiants de sa fiche. Un nouveau compte le remplace (nouvel identifiant, nouveau mot de passe, même numéro et même nom) ; l'ancien et ses carnets sont supprimés. Il faudra donner sa nouvelle fiche à l'élève.`,"Recréer",async()=>{
    closeModal();const c=classe;toast("Création du nouveau compte…");
    try{const login=`${slug(c.nom)}-${String(el.numero).padStart(2,"0")}-${rnd(3)}`,password=genPwdEleve(),uid=await fb.createAccount(loginToEmail(login),password);
      await fb.setUser(uid,{role:"eleve",login,profId:me.uid,classeId:c.id,numero:el.numero});await fb.addEleve(c.id,uid,{login,password,numero:el.numero});await fb.setLogin(login,{uid,classeId:c.id,profId:me.uid});
      const r=getReperes(c.id);if(r[el.id]){r[uid]=r[el.id];delete r[el.id];store(reperesKey(c.id),r);etPushSoon(c.id)}
      await supprimerCompteEleve(el).catch(x=>console.warn("ancien compte",x));const ne={id:uid,login,password,numero:el.numero};eleves.push(ne);eleves.sort((a,b)=>(a.numero||0)-(b.numero||0));
      classe.nbEleves=eleves.length;fb.updateClasse(c.id,{nbEleves:eleves.length}).catch(()=>{});render();await vcRun([ne],true);
      const ok=VC[uid]&&VC[uid].etat!=="ko";openModal(`<h3>${ok?"✅ Nouveau compte prêt":"⚠️ Nouveau compte créé"}</h3><p style="margin:0">N°${ne.numero} · identifiant <code>${esc(login)}</code> · mot de passe <code>${esc(password)}</code><br>${esc((VC[uid]||{}).msg||"")}</p><div class="grid2"><button class="btn" data-mact="close">Fermer</button><button class="btn primary" id="vc-print">🖨 Imprimer sa fiche</button></div>`);
      const pb=$("#vc-print");if(pb)pb.onclick=()=>{closeModal();printQr([uid])}}
    catch(x){console.error(x);toast(authMsg(x))}})}
function idsText(){return`Carnet d'entraînement EPS · ${classe.nom}\nAdresse : ${location.origin+location.pathname}\n\n`+eleves.map(e=>`N°${e.numero}  identifiant : ${e.login}   mot de passe : ${e.password}`).join("\n")}
function printIds(){const url=location.origin+location.pathname,rep=getReperes(classe.id);
  $("#print").innerHTML=`<div class="pgrid">${eleves.map(e=>`<div class="pcard"><div class="pc-h">Carnet d'entraînement EPS · ${esc(classe.nom)}</div><div class="pc-r">${esc(rep[e.id]||"")}</div><div>N°${e.numero}</div><div>Identifiant : <b>${esc(e.login)}</b></div><div>Mot de passe : <b>${esc(e.password)}</b></div><div class="pc-u">${esc(url)}</div></div>`).join("")}</div>`;
  window.print()}

async function openSuivi(act){RETRY=()=>openSuivi(act);dossierCtx=null;go("loading",{msg:"Chargement des carnets…"});
  try{activite=act;PREVIEW=false;MOD=null;
    EXAMD=null;const pDeg=fb.getAflNotes(classe.id+"__"+act).then(an=>{DEG=(an&&an.degres)||{};EXAMD=(an&&an.examDate)||null}).catch(()=>{DEG={}});
    const pCs=fb.listCarnets(me.uid,classe.id,act).then(cs=>Promise.all(cs.map(async c=>({c,ss:await fb.listSeances(c.id)})))),pCo=fb.listCorrections(me.uid,classe.id,act).catch(e=>{console.warn(e);return[]}),pQs=qsLoad(act);pCs.catch(()=>{});
    if(act===CA5_ID){const r=await ca5Modele(me.uid);MODDOC=r.doc;MOD=r.M}else{const d=await fb.getModele(act);if(!d)throw{code:"not-found"};MODDOC=d;MOD=normModele(d.modele||d.brouillon)}MODBASE=MOD;
    const[withS0,cos]=await Promise.all([pCs,pCo,pQs,pDeg]);const withS=withS0.map(({c,ss})=>({c,ss:ss.map(x=>{if(act===CA5_ID)ca5Convert(x);gEnsure(MOD,x);return x})}));
    CORRS={};CORR=null;cos.forEach(c=>CORRS[c.id]=c);
    suivi={act,rows:eleves.map(e=>{const f=withS.find(x=>x.c.eleveUid===e.id||(x.c.membres||[]).includes(e.id));return{e,c:f&&f.c,ss:f&&f.ss}})};
    settings=mergeSettings(classe.reglages&&classe.reglages[act]);go("suivi")}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
function rowStats(r){if(!r.c)return null;const d={profil:{...blankProfil(),...(r.c.profil||{})},seances:r.ss.slice().sort((a,b)=>(a.ordre||0)-(b.ordre||0))};
  const f=afl1Final(d,settings),a2=afl2(d),m3=REPART[d.profil.repartition||"4-4"][1],a3=r.c.afl3Prof?m3*r.c.afl3Prof/4:null;
  const nv=d.seances.filter(s=>s.valide).length,last=f?note20(f.seance,d,settings):null;
  return{d,f,a2,m3,a3,nv,n:d.seances.length,last,tot:a3===null?null:(f?f.note:0)+a2.pts+a3}}
function vSuivi(){const a=ACTIVITES[suivi.act],rep=getReperes(classe.id),st=settings;
  const rows=suivi.rows.map((r,i)=>{const S=rowStats(r);const name=`<strong>N°${r.e.numero}</strong>${rep[r.e.id]?` · ${esc(rep[r.e.id])}`:""}<div class="hint"><code>${esc(r.e.login)}</code></div>`;
    if(!S)return`<tr><td>${name}</td><td colspan="6" class="hint">Carnet pas encore ouvert</td></tr>`;
    const ae3=S.f&&S.f.seance.autoeval&&S.f.seance.autoeval.afl3;
    return`<tr class="clk" data-act="openEleve" data-i="${i}"><td>${name}</td><td class="n">${S.nv}<span class="hint"> / ${S.n}</span></td>
    <td class="n">${S.last&&S.last.ok?fmtN(S.last.tot):"–"}</td><td class="n">${S.f?fmtN(S.f.note):"–"}${S.f&&S.f.epreuve?" ★":""}</td><td class="n">${fmtN(S.a2.pts)}<span class="hint"> / ${S.a2.max}</span></td>
    <td class="noclk"><select id="a3-${i}" data-a3="${i}" aria-label="AFL3"><option value="">—</option>${[1,2,3,4].map(d=>`<option value="${d}" ${r.c.afl3Prof==d?"selected":""}>D${d}</option>`).join("")}</select><div class="hint">/ ${S.m3}${ae3?` · auto D${ae3}`:""}</div></td>
    <td class="n"><strong>${S.tot===null?"–":fmtN(S.tot)}</strong></td></tr>`}).join("");
  const thRows=Object.entries(st.themes).map(([k,t])=>`<tr><td><strong>${esc(t.label)}</strong></td>
    ${["reps","pct"].map(p=>`<td><div class="row" style="flex-wrap:nowrap;gap:4px"><input id="s-${k}-${p}-0" data-set="${k}.${p}.0" value="${t[p][0]}" inputmode="numeric" style="width:60px"><span>–</span><input id="s-${k}-${p}-1" data-set="${k}.${p}.1" value="${t[p][1]}" inputmode="numeric" style="width:60px"></div></td>`).join("")}</tr>`).join("");
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="backClasse">← ${esc(classe.nom)}</button><span class="spacer"></span><button class="btn small" data-act="exportCSV">Exporter (.csv)</button></div>
  <div class="class-hero"><span class="eyebrow">${a.ca} · ${esc(classe.nom)}</span><h2>${esc(a.titre)}</h2></div>
  <section class="card"><div class="sec-h"><h3>Carnets des élèves</h3><span class="hint">Touchez une ligne pour ouvrir le carnet</span></div>
    ${rows?`<div class="scroll"><table class="suivi"><thead><tr><th>Élève</th><th class="n">Séances validées</th><th class="n">Dernière note /20</th><th class="n">AFL1 /12</th><th class="n">AFL2</th><th>AFL3 prof</th><th class="n">Total /20</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<p class="hint">Aucun élève dans cette classe : créez des comptes dans l'onglet Élèves.</p>`}
    <p class="hint" style="margin:8px 0 0">AFL1 : séance d'épreuve (★) ou, à défaut, dernière séance validée. AFL2 : estimé sur l'ensemble du carnet. Total = AFL1 + AFL2 + AFL3 fixé par vous. « Dernière note » = note de l'élève avec son autoévaluation.</p></section>
  <section class="card"><div class="sec-h"><h3>Réglages du référentiel</h3><span class="hint">Pour cette classe</span></div>
    <div class="scroll"><table><thead><tr><th>Thème</th><th>Répétitions</th><th>% 1RM haltéro</th></tr></thead><tbody>${thRows}</tbody></table></div>
    <div class="row" style="margin-top:10px;align-items:end"><label class="f" style="width:210px">Tolérance par tour (s)<input id="s-tol" data-set="tol" value="${st.tol}" inputmode="numeric"></label><span class="spacer"></span><button class="btn small" data-act="resetSettings">Valeurs par défaut</button></div></section></div>`}
async function saveReglages(){const r={tol:settings.tol,themes:{}};Object.entries(settings.themes).forEach(([k,t])=>r.themes[k]={reps:t.reps,pct:t.pct});
  classe.reglages={...(classe.reglages||{}),[suivi.act]:r};try{await fb.updateClasse(classe.id,{reglages:classe.reglages});toast("Réglages enregistrés")}catch(e){toast(authMsg(e))}}
function openEleve(i){const r=suivi.rows[i];if(!r||!r.c)return;RO=true;LOCK=false;MOD=modFor(MODBASE,r.e.id);setCarnetData({...r.c,_login:`N°${r.e.numero} · ${r.e.login}`},r.ss);r.ss=data.seances;suivi.cur=i;view="seances";cur=null;go("carnet")}
function vAfl3Prof(){const a3=suivi&&suivi.rows[suivi.cur]?degOf(suivi.rows[suivi.cur].e.id,"AFL3",carnetDoc):a3Of(carnetDoc,null),m3=REPART[data.profil.repartition||"4-4"][1];
  return`<section class="card" style="margin-top:14px"><div class="sec-h"><h3>AFL3 · votre évaluation</h3><span class="spacer"></span>${a3?stamp(a3):""}</div>
  <div class="lvls">${[1,2,3,4].map(d=>`<button class="lvl d${d}${a3===d?" on":""}" data-act="setA3" data-d="${d}"><b>D${d}</b><span>${esc(AFL3_LABELS[d])}</span></button>`).join("")}</div>
  <p class="hint" style="margin:8px 0 0">${a3?`${fmtN(m3*a3/4)} / ${m3} points.`:`Sur ${m3} points selon la répartition de l'élève.`}</p></section>`}
const a3Of=(c,uid)=>c?(c.groupe?(c.afl3Profs||{})[uid]||null:c.afl3Prof||null):null;
async function setAfl3(d,idx){const r=idx!==undefined?suivi.rows[idx]:suivi.rows[suivi.cur];if(!r)return;return setDeg(r,"AFL3",d)}
/* 2026.11.30-2 : degrés AFL2 / AFL3 fixés par le prof. Rangés dans aflnotes/{classe__activite}.degres[uid] (même sans carnet ouvert)
   et recopiés dans le carnet (afl2Prof/afl3Prof, ou afl2Profs/afl3Profs pour un carnet de groupe) pour le bilan de l'élève. 0 = effacé. */
let DEG={};
/* 2026.12.07-3 : date d'examen choisie par le prof (aflnotes/{classe__activite}.examDate) : l'AFL1 de chaque élève vient de sa page de ce jour-là
   (corrections du prof comprises) ; AFL2/AFL3 = degrés de l'évaluation en direct, sinon ceux du carnet. */
let EXAMD=null;
const examJour=d=>{const x=new Date(d+"T12:00:00");return isNaN(x)?fmtDate(d):x.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})};
/* 2026.12.07-5 : plusieurs pages le même jour → on garde la plus complète (corrigée > validée > le plus de cases remplies > la plus récente) */
function pageLeaves(o){if(o===null||o===undefined||o===""||o===false||o===0)return 0;if(Array.isArray(o))return o.reduce((a,x)=>a+pageLeaves(x),0);if(typeof o==="object")return Object.entries(o).reduce((a,[k,x])=>a+(/^(_version|obsChrono|pseudo)$/.test(k)?0:pageLeaves(x)),0);return 1}
function pageScore(s,corr){const{id,ordre,date,theme,epreuve,valide,coachUid,coachLogin,...rest}=s||{};return(corr?1e7:0)+(valide?1e6:0)+pageLeaves(rest)*10+((ordre||0)/1e13)}
function bestPage(L,corrOf){let b=null,bs=-1;L.forEach(x=>{const sc=pageScore(x,corrOf&&corrOf(x));if(sc>bs){bs=sc;b=x}});return b}
function examPage(ss){if(!EXAMD)return undefined;const L=ss.filter(s=>(s.date||"")===EXAMD);const s=bestPage(L);if(!s)return null;if(s.valide)return s;const c=clone(s);c.valide=true;return c}
async function setExam(d){const avant=EXAMD;EXAMD=d||null;rerenderKeep();
  try{await fb.setAflExam(classe.id+"__"+suivi.act,{profId:me.uid,classeId:classe.id,activite:suivi.act,examDate:EXAMD});toast(EXAMD?`🎓 Examen : ${examJour(EXAMD)}`:"Date d'examen retirée : dernière page validée")}
  catch(e){EXAMD=avant;rerenderKeep();toast(authMsg(e))}}
function degOf(uid,afl,c){const v=(DEG[uid]||{})[afl];if(v>=1&&v<=4)return v;if(v===0)return null;
  if(!c)return null;const k=afl==="AFL2"?"afl2":"afl3";return(c.groupe?(c[k+"Profs"]||{})[uid]:c[k+"Prof"])||null}
async function setDeg(r,afl,d){d=d>=1&&d<=4?d:null;const uid=r.e.id,k=afl==="AFL2"?"afl2":"afl3";
  const avant=JSON.parse(JSON.stringify(DEG));DEG={...DEG,[uid]:{...(DEG[uid]||{}),[afl]:d||0}};rerenderKeep();
  try{await fb.setAflDegres(classe.id+"__"+suivi.act,{profId:me.uid,classeId:classe.id,activite:suivi.act,degres:DEG});
    if(r.c){if(r.c.groupe){const m={...(r.c[k+"Profs"]||{}),[uid]:d};await fb.updateCarnet(r.c.id,{[k+"Profs"]:m});r.c[k+"Profs"]=m;if(carnetDoc&&carnetDoc.id===r.c.id)carnetDoc[k+"Profs"]=m}
      else{await fb.updateCarnet(r.c.id,{[k+"Prof"]:d});r.c[k+"Prof"]=d;if(carnetDoc&&carnetDoc.id===r.c.id)carnetDoc[k+"Prof"]=d}}
    toast(`${afl} ${d?"D"+d:"effacé"} · N°${r.e.numero}`)}
  catch(e){DEG=avant;rerenderKeep();toast(authMsg(e))}}
function exportCSV(){const L=[["N°","Identifiant","Séances validées","AFL1 /12","AFL2","AFL2 max","AFL3 degré","AFL3","AFL3 max","Total /20"]];
  suivi.rows.forEach(r=>{const S=rowStats(r);L.push([r.e.numero,r.e.login,S?S.nv:0,S&&S.f?S.f.note:"",S?S.a2.pts:"",S?S.a2.max:"",r.c&&r.c.afl3Prof||"",S&&S.a3!==null?S.a3:"",S?S.m3:"",S&&S.tot!==null?S.tot:""])});
  const csv="﻿"+L.map(r=>r.map(v=>`"${typeof v==="number"?String(v).replace(".",","):String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`Notes_${slug(classe.nom)}_${suivi.act}.csv`;document.body.appendChild(a);a.click();a.remove()}

/* ---------- Écrans : développeur et compte ---------- */
async function openDev(){RETRY=()=>openDev();go("loading");try{[demandes,profs,ET.tous]=await Promise.all([fb.listDemandes(),fb.listProfs(),fb.listEtabs().catch(()=>[])]);go("dev")}catch(e){go("error",{msg:authMsg(e)})}}
const tsDate=t=>{try{const d=t&&t.toDate?t.toDate():t?new Date(t):null;return d?d.toLocaleDateString("fr-FR"):""}catch(e){return""}};
function vDev(){const nv=demandes.filter(d=>d.statut==="nouvelle");
  return`<div class="stack"><h2>Espace développeur</h2>
  <section class="card"><div class="sec-h"><h3>Demandes d'accès</h3><span class="chip">${nv.length} nouvelle${nv.length>1?"s":""}</span></div>
    ${demandes.length?demandes.sort((a,b)=>(a.statut==="nouvelle"?0:1)-(b.statut==="nouvelle"?0:1)).map(d=>`<div class="dem${d.statut==="nouvelle"?"":" done"}"><div><strong>${esc(d.email)}</strong> <span class="hint">· ${esc(tsDate(d.createdAt))}</span><div>${esc(d.etablissement)}</div>${d.message?`<div class="hint">${esc(d.message)}</div>`:""}</div>
      <div class="row">${d.statut==="nouvelle"?`<button class="btn primary small" data-act="createProf" data-id="${d.id}">Créer le compte</button><button class="btn ghost small" data-act="refuseDem" data-id="${d.id}">Refuser</button>`:`<span class="chip">${d.statut==="traitee"?"Compte créé":"Refusée"}</span><button class="btn ghost small" data-act="delDem" data-id="${d.id}" aria-label="Supprimer">✕</button>`}</div></div>`).join(""):`<p class="hint" style="margin:0">Aucune demande.</p>`}</section>
  <form class="card" id="new-prof"><div class="sec-h"><h3>Créer un compte prof</h3></div>
    <div class="row" style="align-items:end"><label class="f" style="flex:1;min-width:200px">E-mail du professeur<input id="np-email" type="email" required></label><button class="btn primary" type="submit">Créer</button></div></form>
  <section class="card"><div class="sec-h"><h3>Professeurs</h3><span class="chip">${profs.length}</span></div>
    ${profs.map(p=>`<div class="dem"><div><strong>${esc(p.email||"")}</strong> <span class="hint">· ${ROLE_LABEL[p.role]} · ${esc(tsDate(p.createdAt))}</span></div></div>`).join("")}</section>
  <section class="card"><div class="sec-h"><h3>🏫 Établissements</h3><span class="chip">${(ET.tous||[]).length}</span></div>
    ${(ET.tous||[]).map(x=>`<div class="dem"><div><strong>${esc(x.nom)}</strong> <span class="hint">· ${esc(x.commune||"")} · ${(x.profs||[]).length} prof${(x.profs||[]).length>1?"s":""} · admin : ${esc((x.admins||[]).map(u=>(x.emails||{})[u]).filter(Boolean).join(", "))}</span></div></div>`).join("")||'<p class="hint" style="margin:0">Aucun établissement.</p>'}</section></div>`}
async function createProf(email,demId){email=String(email||"").trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast("E-mail invalide");return}
  const pwd=genPwdProf();go("loading",{msg:"Création du compte…"});
  try{const uid=await fb.createAccount(email,pwd);await fb.setUser(uid,{role:"prof",email});if(demId)await fb.updateDemande(demId,{statut:"traitee"});
    await openDev();const url=location.origin+location.pathname;
    const msg=`Bonjour,\n\nVotre accès au Carnet d'entraînement EPS est prêt.\nAdresse : ${url}\nIdentifiant : ${email}\nMot de passe provisoire : ${pwd}\n\nPensez à le changer dans « Mon compte » après votre première connexion.`;
    openModal(`<h3>Compte prof créé</h3><p style="margin:0">Envoyez ces identifiants au professeur :</p><textarea id="m-msg" readonly style="min-height:190px">${esc(msg)}</textarea><div class="grid2"><button class="btn primary" data-mact="copyMsg">Copier le message</button><button class="btn" data-mact="close">Fermer</button></div>`,{type:"msg"})}
  catch(e){console.error(e);await openDev();toast(authMsg(e))}}
function vCompte(){return`<div class="stack"><h2>Mon compte</h2>
  <section class="card"><div class="row"><span class="chip">${ROLE_LABEL[me.role]}</span><strong>${esc(me.email||"")}</strong><span class="spacer"></span><button class="btn small" data-nav="logout">Déconnexion</button></div></section>
  ${vEtabCard()}
  <form class="card stack" id="chg-pwd" style="gap:10px"><h3>Changer mon mot de passe</h3>
    <label class="f">Nouveau mot de passe<input id="cp-1" type="password" minlength="8" autocomplete="new-password" required></label>
    <label class="f">Confirmer<input id="cp-2" type="password" minlength="8" autocomplete="new-password" required></label>
    <div class="err" id="cp-err"></div><button class="btn primary" type="submit">Enregistrer</button></form>
  <form class="card stack" id="ia-key" style="gap:10px"><div class="row"><h3>Mon quota IA personnel</h3><span class="spacer"></span><span class="chip" style="${IAKEY?"border-color:var(--d4);color:var(--d4)":""}">${IAKEY?"✓ Clé personnelle active":"Quota partagé"}</span></div>
    <p class="hint" style="margin:0">Par défaut, l'IA utilise un quota gratuit partagé entre tous les profs de l'appli. Avec votre propre clé Gemini (gratuite, sans carte bancaire), vous avez votre quota rien qu'à vous.</p>
    <ol class="hint" style="margin:0;padding-left:20px"><li>Ouvrez <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> avec votre compte Google.</li><li>Cliquez sur « Create API key » et copiez la clé.</li><li>Collez-la ci-dessous. Elle est enregistrée dans votre compte, visible de vous seul.</li></ol>
    <label class="f">Clé Gemini<input id="ik-val" type="password" autocomplete="off" placeholder="${IAKEY?"•••••••• (clé enregistrée)":"AIza…"}"></label>
    <div class="err" id="ik-err"></div>
    <div class="row"><button class="btn primary" type="submit">Vérifier et enregistrer</button>${IAKEY?`<button class="btn danger" type="button" data-act="delIaKey">Retirer ma clé</button>`:""}</div></form></div>`}

/* ---------- Fenêtres ---------- */
$("#modal").addEventListener("click",async e=>{if(e.target.id==="modal"){closeModal();return}
  const b=e.target.closest("[data-mact]");if(!b)return;const a=b.dataset.mact,c=modalCtx;
  if(a==="close"){closeModal();return}
  if(a==="cxM"){closeModal();const k=b.dataset.k;if(k==="cxVis"){const x=CX&&CX.list.find(y=>y.id===b.dataset.id);if(x)cxPatch(x,{partage:x.partage===false}).then(ok=>{if(ok){toast(x.partage===false?"Masquée pour l'élève":"L'élève pourra la voir");rerenderKeep()}})}else corrClick(k,b);return}
  if(a==="sjEnd"){const locks=[...$("#sheet").querySelectorAll("input[data-sjlock]:checked")].map(x=>x.dataset.sjlock);closeModal();sjEnd(locks);return}
  if(a==="vgVu"){closeModal();vgVu(b.dataset.id);return}
  if(a==="copyMsg"){try{await navigator.clipboard.writeText($("#m-msg").value);toast("Message copié")}catch(err){$("#m-msg").select()}return}
  if(a==="sendDem"){const email=$("#d-email").value.trim(),eta=$("#d-eta").value.trim(),msg=$("#d-msg").value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||!eta){$("#m-err").textContent="Indiquez votre e-mail et votre établissement.";return}
    try{await fb.createDemande({email,etablissement:eta.slice(0,190),message:msg.slice(0,990)});closeModal();toast("Demande envoyée. Vous recevrez vos identifiants par e-mail.")}catch(err){$("#m-err").textContent=authMsg(err)}return}
  if(a==="sendReset"){const email=$("#r-email").value.trim();try{await fb.resetPassword(email);closeModal();toast("Si ce compte existe, un e-mail de réinitialisation a été envoyé.")}catch(err){$("#m-err").textContent=authMsg(err)}return}
  if(a==="devCreate"){const p1=$("#dv-1").value,p2=$("#dv-2").value;if(p1.length<8||p1!==p2){$("#m-err").textContent="Mot de passe de 8 caractères minimum, identique dans les deux champs.";return}
    try{await fb.signUpSelf(DEV_EMAIL,p1);closeModal()}catch(err){$("#m-err").textContent=authMsg(err)}return}
  if(a==="confirm"&&c&&c.run){b.disabled=true;await c.run();return}
  const s=curS();
  if(gModalAction(a,b,c,s))return;
  if(a==="lvlTab"){modalLvl(b.dataset.afl,+b.dataset.d);return}
  if(a==="pickLvl"){if(s&&!s.valide&&!RO&&!COACH){s.autoeval=s.autoeval||{};s.autoeval[b.dataset.afl]=+b.dataset.d;save();rerenderKeep()}closeModal();return}
  if(!s||!c||RO||s.valide)return closeModal();
  if(a==="forceValid"){if(MOD&&MOD.sections)gAutoFin(MOD,s);s.valide=true;dirty.add(s.id);closeModal();setSync("saving");flush().then(()=>{if(s.coachUid)fb.deleteCoaching(`${carnetId}__${s.id}`).catch(()=>{})});render();goCorr();toast("Séance validée !");return}
  const t=s.real.tours[c.i];if(!t)return closeModal();
  if(a==="takePas"){t.passage=Math.round(elapsed()*10)/10}
  else if(a==="savePas"){const v=parseT($("#m-pas").value);if(isNaN(v)||v<=0){$("#m-err").textContent="Écris le temps au format min:s, par exemple 3:05 ou 3:05,4.";return}t.passage=Math.round(v*10)/10}
  else if(a==="clearPas"){t.passage=null}
  else if(a==="saveAd"){const params=[...$("#sheet").querySelectorAll(".checks input:checked")].map(x=>x.value),texte=$("#m-txt").value.trim();t.adapt=params.length||texte?{params,texte}:null}
  else if(a==="clearAd"){t.adapt=null}
  save();closeModal();rerenderKeep()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#modal").hidden)closeModal()});
function confirmBox(title,text,label,run,danger){openModal(`<h3>${esc(title)}</h3><p style="margin:0">${text}</p><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn ${danger?"danger":"primary"}" data-mact="confirm">${esc(label)}</button></div>`,{type:"confirm",run})}

/* ---------- Événements ---------- */
document.addEventListener("click",async e=>{const n=e.target.closest("[data-nav]");if(!n)return;const v=n.dataset.nav;
  if(v==="logout"&&VUE){quitterVueEleve();return}
  if(v==="logout"){await flush();if(watchUnsub){watchUnsub();watchUnsub=null;watchKey=null}RO=false;COACH=false;MOD=null;PREVIEW=false;carnetId=null;data=null;await fb.signOut();return}
  if(v==="home"){location.replace(location.pathname+"?r="+Date.now());return}
  if(v==="acts"){await flush();dossierCtx=null;openActs();return}
  if(v==="corrExit"){corrExit();return}
  if(v==="suivi"){RO=false;carnetId=null;cur=null;go("suivi");return}
  if(v==="modeles"){PREVIEW=false;openDossiers();return}
  if(v==="dossier"){await flush();if(watchUnsub){watchUnsub();watchUnsub=null;watchKey=null}if(dossierCtx)openDossier(dossierCtx.id);else openActs();return}
  if(v==="classes"){PREVIEW=false;MOD=null;go("loading");try{await loadClasses();go("classes")}catch(err){go("error",{msg:authMsg(err)})}return}
  if(v==="dev"){openDev();return}
  if(v==="compte"){go("compte");return}
  if(v==="stock"){openStock();return}
  if(v==="accueilEl"){openProfAccueil();return}});
$("#tabs").addEventListener("click",e=>{const b=e.target.closest("button[data-view]");if(!b)return;if(b.dataset.view==="fiches")openFiches();else setView(b.dataset.view)});
const main=$("#main");
function onField(e){const el=e.target;
  if(el.dataset.co!==undefined||el.dataset.cc!==undefined){coField(el,e);return}
  if(el.dataset.vg!==undefined){vgField(el,e);return}
  if(corrField(el,e)||sbxField(el,e)||mbField(el,e))return;
  if(el.dataset.repere!==undefined){const r=getReperes(classe.id);r[el.dataset.repere]=el.value.slice(0,40);store(reperesKey(classe.id),r);etPushSoon(classe.id);return}
  if(el.dataset.a3!==undefined){if(e.type==="change")setAfl3(el.value?+el.value:null,+el.dataset.a3);return}
  if(el.dataset.set){if(route.name!=="suivi")return;const st=settings;if(el.dataset.set==="tol")st.tol=num(el.value)||5;else{const[t,p,i]=el.dataset.set.split(".");const v=num(el.value);if(!isNaN(v))st.themes[t][p][+i]=v}
    if(e.type==="change"){saveReglages();rerenderKeep()}return}
  if(el.dataset.dos!==undefined){if(e.type==="input"){if(el.dataset.dos==="desc"){const c=document.getElementById("dw-cnt");if(c)c.textContent=el.value.length+" / 500"}return}
    if(e.type==="change"){const v=el.value.trim();if(el.dataset.dos==="titre"&&!v)return;saveDossier({[el.dataset.dos]:v}).then(()=>{const a=document.getElementById("dw-apercu");if(a)a.innerHTML=dwApercuHTML()})}return}
  if(el.dataset.pa!==undefined){if(e.type==="change"&&PA){paField(el.dataset.pa,el.type==="color"?el.value:el.value);if(el.type!=="color")rerenderKeep()}return}
  if(el.id==="sj-d"){if(e.type==="change"){SJ.d=el.value;rerenderKeep()}return}
  if(el.id==="sj-date"){if(e.type==="change"){const v=el.value&&el.value>=today()?el.value:today();SJ.date=v;const P=v!==today()&&(classe.seancesProg||{})[v];if(P)SJ.d=P.dossierId;rerenderKeep()}return}
  if(el.dataset.flj!==undefined){FL.joueurs[+el.dataset.flj]=el.value.slice(0,20);lsSet("feuilleLocale",FL);return}
  if(el.dataset.flt!==undefined){if(e.type==="change"){FL.cfg.terrains=parseInt(el.value)||2;delete FL.M.cfg_0;lsSet("feuilleLocale",FL)}return}
  if(el.dataset.flc!==undefined){if(e.type==="change")flCfg(el.dataset.flc,el.value);return}
  if(el.dataset.ms!==undefined){if(e.type==="change")saveScore(el);return}
  if(el.dataset.ter!==undefined){if(e.type==="change"&&FE)matchSet(FE.S.id,"cfg_"+el.dataset.ter,{terrains:parseInt(el.value)||1}).catch(x=>toast(authMsg(x)));return}
  if(el.dataset.cfg!==undefined){if(e.type==="change")feuilleCfgChange(el.dataset.cfg,el.dataset.k2,el.value);return}
  if(el.dataset.aff!==undefined){if(e.type==="change"&&OP&&OP.draft){OP.draft.aff[el.dataset.aff]=parseInt(el.value)||0;rerenderKeep()}return}
  if(el.id==="sess-nbp"){if(e.type==="change")fmSetNbP(parseInt(el.value)||1);return}
  if(el.id==="op-nbp"){if(e.type==="change"&&OP&&OP.draft){OP.draft.nbP=Math.max(1,Math.min(10,parseInt(el.value)||1));rerenderKeep()}return}
  if(el.id==="op-date"){if(OP&&OP.draft)OP.draft.date=el.value;return}
  if(el.dataset.outilTitre!==undefined){if(e.type==="change"){const t=el.value.trim().slice(0,40);if(!t)return;const it=(dossier.items||[]).map(x=>x.id===el.dataset.outilTitre?{...x,titre:t}:x);const di=dossierItems.find(x=>x.id===el.dataset.outilTitre);if(di)di.titre=t;dosItems(it).then(()=>toast("Nom enregistré"))}return}
  if(el.dataset.clsdos!==undefined){if(e.type==="change"){const ds=new Set(classe.dossiers||[]);el.checked?ds.add(el.dataset.clsdos):ds.delete(el.dataset.clsdos);fb.updateClasse(classe.id,{dossiers:[...ds]}).then(()=>{classe.dossiers=[...ds];const c=classes.find(x=>x.id===classe.id);if(c)c.dossiers=classe.dossiers;openClasse(classe.id,"activites")}).catch(x=>toast(authMsg(x)))}return}
  if(el.dataset.doscls!==undefined){if(e.type==="change")toggleDossierClasse(el.dataset.doscls,el.checked);return}
  if(el.dataset.ficheTitre!==undefined){if(e.type==="change"){const t=el.value.trim().slice(0,80);const f=fiches.find(x=>x.id===el.dataset.ficheTitre);if(f&&t){f.titre=t;const di=dossierItems.find(x=>x.id===f.id);if(di)di.titre=t;fb.updateFiche(f.id,{titre:t}).then(()=>toast("Titre enregistré")).catch(x=>toast(authMsg(x)))}}return}
  if(crField(el,e))return;
  if(mField(el,e)){liveSoon();return}
  if(el.dataset.actcls!==undefined){if(e.type==="change")toggleActivite(el.dataset.actcls,el.checked);return}
  if(!el.dataset.k||RO||(route.name!=="carnet"&&route.name!=="modele"&&!(route.name==="coach"&&COACH)))return;
  if(/^seances\.\d+\./.test(el.dataset.k)){const si=+el.dataset.k.split(".")[1];if(data.seances[si]&&data.seances[si].valide)return}
  const v=el.dataset.t==="bool"?el.checked:el.value;setPath(data,el.dataset.k,v);
  if(e.type==="change"&&MOD&&MOD.sections&&/^seances\.\d+\./.test(el.dataset.k)){const sx=data.seances[+el.dataset.k.split(".")[1]];if(sx&&gAutoCap(MOD,sx)){save();rerenderKeep();return}}
  save();
  if(e.type==="change"&&(el.dataset.rerender!==undefined||el.dataset.k.startsWith("profil.repartition")))rerenderKeep()}
main.addEventListener("input",onField);main.addEventListener("change",onField);
main.addEventListener("submit",async e=>{e.preventDefault();const f=e.target;
  if(f.id==="login-form"){const err=$("#l-err"),btn=f.querySelector("button[type=submit]");err.textContent="";btn.disabled=true;btn.textContent="Connexion…";
    try{await signInEleveTol(String($("#l-id").value||"").trim().toLowerCase(),$("#l-pw").value)}catch(x){err.textContent=authMsg(x);btn.disabled=false;btn.textContent="Se connecter"}return}
  if(f.id==="new-classe"){const nom=$("#nc-nom").value.trim(),annee=$("#nc-annee").value.trim();if(!nom)return;
    try{const id=await fb.createClasse({profId:me.uid,nom,annee,nbEleves:0,reglages:{}});await loadClasses();await openClasse(id,"eleves");toast("Classe créée : ajoutez les comptes élèves")}catch(x){toast(authMsg(x))}return}
  if(f.id==="add-eleves"){const n=Math.max(1,Math.min(40,parseInt($("#ae-n").value)||0));addEleves(n);return}
  if(f.id==="fiche-form"){if(!ficheBusy)deposerFiches();return}
  if(f.id==="actu-form"){const d={profId:me.uid,type:$("#au-type").value,titre:$("#au-t").value.trim().slice(0,60),date:$("#au-date").value,lieu:$("#au-lieu").value.trim().slice(0,60),lien:$("#au-lien").value.trim().slice(0,300),classes:[...document.querySelectorAll(".au-cls:checked")].map(x=>x.value),inscription:!!($("#au-ins")||{}).checked,portee:($("#au-portee")||{}).value==="etab"&&ET.etab?"etab":"classes",etabId:ET.etab?ET.etab.id:""};if(d.portee==="etab")d.classes=[];
    if(!d.titre||!d.date)return;if(d.lien&&!/^https?:\/\//.test(d.lien)){toast("Le lien doit commencer par https://");return}
    try{if(PA.edit){await fb.updateActu(PA.edit,d);d.id=PA.edit;PA.actus=PA.actus.map(x=>x.id===d.id?d:x);PA.edit=null;toast("Actualité modifiée")}
      else{d.id=await fb.createActu(d);PA.actus.push(d);toast("Actualité publiée — vous pouvez en ajouter une autre")}
      PA.actus.sort((a,b)=>String(a.date).localeCompare(String(b.date)));rerenderKeep()}catch(x){toast(authMsg(x))}return}
  if(f.id==="new-dossier"){const t=$("#nd-t").value.trim();if(!t)return;try{const id=await fb.createDossier({profId:me.uid,titre:t,ca:$("#nd-ca").value,desc:"",items:[]});openDossierEd(id)}catch(x){toast(authMsg(x))}return}
  if(f.id==="gen-form"){if(!iaBusy)iaGenerer();return}
  if(f.id==="ia-key"){const v=$("#ik-val").value.trim(),err=$("#ik-err"),btn=f.querySelector("button[type=submit]");err.textContent="";if(!v){err.textContent="Collez votre clé.";return}
    btn.disabled=true;btn.textContent="Vérification…";
    try{const ia=await import("./ia.js?v=2026.12.07-13");await ia.testerCle(v);await fb.setPrefs(me.uid,{geminiKey:v});IAKEY=v;toast("Clé personnelle enregistrée");render()}
    catch(x){btn.disabled=false;btn.textContent="Vérifier et enregistrer";err.textContent=/40[013]|API key|API_KEY/i.test(String(x&&x.message))?"Cette clé est refusée par Google. Vérifiez qu'elle est complète.":/429|quota/i.test(String(x&&x.message))?"Clé valide mais quota déjà atteint aujourd'hui.":authMsg(x)}return}
  if(f.id==="new-prof"){createProf($("#np-email").value);return}
  if(f.id==="chg-pwd"){const a=$("#cp-1").value,b=$("#cp-2").value,err=$("#cp-err");if(a!==b){err.textContent="Les deux mots de passe sont différents.";return}
    if(me.role==="eleve"){if(String(a).length<4){err.textContent="4 caractères minimum.";return}
      try{const init=await eleveInitPwd(me);if(!init)throw{code:"no-init"};if(a===init)await fb.deleteAlias(me.login).catch(()=>{});else await fb.setAlias(me.login,{uid:me.uid,...await aliasSeal(init,a),t:Date.now()});
        f.reset();err.textContent="";toast("Mot de passe modifié. Ton mot de passe de départ marche toujours.")}catch(x){err.textContent=x&&x.code==="no-init"?"Impossible de lire ton mot de passe de départ : demande à ton professeur.":authMsg(x)}return}
    try{await fb.changePassword(a);f.reset();err.textContent="";toast("Mot de passe modifié")}catch(x){err.textContent=authMsg(x)}return}});
main.addEventListener("click",e=>{const o=e.target.closest("[data-open]");if(o){cur=o.dataset.open;render();window.scrollTo(0,0);return}
  const b=e.target.closest("[data-act]");if(!b)return;if(b.dataset.act==="openEleve"&&e.target.closest(".noclk"))return;
  const a=b.dataset.act,i=+b.dataset.i;
  if(a==="retryNow"){retryNow();return}
  if(a==="iaStop"){import("./ia.js?v=2026.12.07-13").then(ia=>ia.annulerIA()).catch(()=>{});return}
  if(/^(cr|mAddBloc|mPaste)/.test(a)&&crClick(a,b))return;
  if(/^(co|cc)[A-Z]/.test(a)&&coClick(a,b))return;
  if(/^cp[A-Z]/.test(a)&&cpClick(a,b))return;
  if(/^vg[A-Z]/.test(a)&&vgClick(a,b))return;
  if((/^qe[A-Z]/.test(a)||a==="qxOk")&&qeClick(a,b))return;
  if(/^q[vx][A-Z]/.test(a)&&qvClick(a,b))return;
  if(/^ff[A-Z]/.test(a)&&ffClick(a,b))return;
  if(a==="mCalcAbove"&&modeleEdit){mCalcAbove(+b.dataset.si,+b.dataset.fi);return}
  if(a==="qOpenEd"){openQcmEd(b.dataset.id||null);return}
  if(a==="qOpenBq"){openQcmEd(b.dataset.id,{banque:true});return}
  if(a==="qCompose"){openQcmEd(null,{compose:true});return}
  if(a==="qOpen"){openQcmEleve(b.dataset.id);return}
  if(/^(corr|cx|cView)/.test(a)&&corrClick(a,b))return;
  if(/^sbx[A-Z]/.test(a)&&sbxClick(a,b))return;
  // Connexion
  if(a==="askAccess"){openModal(`<h3>Demander un accès prof</h3><label class="f">E-mail professionnel<input id="d-email" type="email" autocomplete="email"></label><label class="f">Établissement<input id="d-eta" maxlength="190"></label><label class="f">Message (facultatif)<textarea id="d-msg" maxlength="990"></textarea></label><div class="err" id="m-err"></div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-mact="sendDem">Envoyer</button></div>`);return}
  if(a==="forgot"){openModal(`<h3>Mot de passe oublié</h3><p class="hint" style="margin:0">Réservé aux professeurs. Élèves : demandez votre mot de passe à votre enseignant.</p><label class="f">E-mail<input id="r-email" type="email" value="${esc(($("#l-id")||{}).value||"")}"></label><div class="err" id="m-err"></div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-mact="sendReset">Envoyer le lien</button></div>`);return}
  if(a==="devInit"){openModal(`<h3>Compte développeur</h3><p class="hint" style="margin:0">À faire une seule fois. Adresse : <strong>${esc(DEV_EMAIL)}</strong></p><label class="f">Mot de passe<input id="dv-1" type="password" autocomplete="new-password"></label><label class="f">Confirmer<input id="dv-2" type="password" autocomplete="new-password"></label><div class="err" id="m-err"></div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-mact="devCreate">Créer</button></div>`);return}
  // Élève
  if(a==="openAct"){openCarnetEleve(b.dataset.a);return}
  if(a==="openCoach"){openCoach(b.dataset.id);return}
  if(a==="refreshCoach"){openActs();return}
  if(a==="coachBack"){flushCoach().finally(openActs);return}
  // Prof
  if(a==="openClasse"){openClasse(b.dataset.id);return}
  if(a==="classeTab"){if(b.dataset.t==="correction"){openCorrTab();return}if(b.dataset.t==="seance"){classeTab="seance";(CXF&&CXF.cid===classe.id?Promise.resolve():cxfLoad()).then(()=>{if(classeTab==="seance")render()});render();return}classeTab=b.dataset.t;render();return}
  if(a==="sjEndAsk"){sjEndAsk();return}
  if(a==="evalGo"){openSuivi(b.dataset.a).then(()=>{if(route.name==="suivi")openEval()});return}
  if(a==="sjReopen"){sjReopen();return}
  if(a==="backClasse"){go("classe");if(classeTab==="seance")cxfLoad().then(()=>{if(route.name==="classe")rerenderKeep()});return}
  if(a==="openSuivi"){openSuivi(b.dataset.a);return}
  if(a==="openEval"){openEval();return}
  if(a==="evBack"){go("suivi");return}
  if(a==="evD"){const r=suivi&&suivi.rows[+b.dataset.i];if(!r)return;const d=+b.dataset.d,afl=b.dataset.afl;setDeg(r,afl,degOf(r.e.id,afl,r.c)===d?null:d);return}
  if(a==="gCorrPage"){gCorrPage(+b.dataset.i,b.dataset.sid);return}
  if(a==="examSet"){const d=b.dataset.d||null;if(d&&EXAMD&&EXAMD!==d)confirmBox("Changer la date d'examen ?",`L'examen passe du ${esc(examJour(EXAMD))} au ${esc(examJour(d))}.`,"Changer",()=>{closeModal();setExam(d)});else setExam(d);return}
  if(a==="openEleve"){if(e.target.closest("select"))return;openEleve(i);return}
  if(a==="copyIds"){navigator.clipboard.writeText(idsText()).then(()=>toast("Identifiants copiés")).catch(()=>toast("Copie impossible"));return}
  if(a==="printIds"){printIds();return}
  if(a==="printQr"){printQr();return}
  if(a==="vcAll"){if(!VC.busy)vcRun(eleves.slice());return}
  if(a==="vcRecreer"){vcRecreer(b.dataset.id);return}
  if(a==="nvToggle"){const on=!classe.nomsVisibles;b.disabled=true;nvPush(on).then(async n=>{await fb.updateClasse(classe.id,{nomsVisibles:on});classe.nomsVisibles=on;toast(on?`Noms visibles par les élèves (${n})`:"Noms masqués");rerenderKeep()}).catch(x=>{console.error(x);b.disabled=false;toast(authMsg(x))});return}
  if(a==="printQr1"){printQr([b.dataset.id]);return}
  if(a==="regenQr"){const el=eleves.find(x=>x.id===b.dataset.id);if(!el)return;confirmBox("Régénérer le QR code ?",`L'ancien QR code de <code>${esc(el.login)}</code> ne fonctionnera plus. Le pseudo et le mot de passe ne changent pas. Pense à imprimer sa nouvelle fiche.`,"Régénérer",async()=>{
      try{await qrCreer(el);confirmBox("Nouveau QR code créé","L'ancien QR code est désactivé.","🖨 Imprimer sa fiche",()=>{closeModal();qrPrintNow([el])})}catch(x){closeModal();toast(authMsg(x))}});return}
  if(a==="delEleve"){const el=eleves.find(x=>x.id===b.dataset.id);confirmBox("Supprimer ce compte élève ?",`Le compte <code>${esc(el.login)}</code> et tous ses carnets seront supprimés définitivement.`,"Supprimer",async()=>{
      try{await supprimerCompteEleve(el);closeModal();toast("Compte supprimé");render()}
      catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="delClasse"){confirmBox("Supprimer la classe ?",`La classe ${esc(classe.nom)} sera supprimée.`,"Supprimer",async()=>{try{await fb.deleteClasse(classe.id);closeModal();await loadClasses();go("classes")}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="exportCSV"){exportCSV();return}
  if(a==="gExport"){gExportCSV();return}
  if(a==="delIaKey"){fb.setPrefs(me.uid,{geminiKey:""}).then(()=>{IAKEY="";toast("Clé retirée : retour au quota partagé");render()}).catch(x=>toast(authMsg(x)));return}
  if(a==="resetSettings"){settings=clone(DEF_SETTINGS);saveReglages();render();return}
  if(a==="setA3"){setAfl3(+b.dataset.d);return}
  if(a==="unlock"){const s=curS();confirmBox("Déverrouiller la séance ?","L'élève pourra de nouveau la modifier, puis devra la valider à nouveau.","Déverrouiller",async()=>{
      try{await fb.setSeanceValide(carnetId,s.id,false);s.valide=false;savedValide.delete(s.id);closeModal();toast("Séance déverrouillée");render()}catch(x){closeModal();toast(authMsg(x))}});return}
  // Développeur
  if(a==="createProf"){const d=demandes.find(x=>x.id===b.dataset.id);if(d)createProf(d.email,d.id);return}
  if(a==="refuseDem"){fb.updateDemande(b.dataset.id,{statut:"refusee"}).then(openDev).catch(x=>toast(authMsg(x)));return}
  if(a==="delDem"){fb.deleteDemande(b.dataset.id).then(openDev).catch(x=>toast(authMsg(x)));return}
  // Carnet (élève)
  if(a==="showFiche"){showFiche(b.dataset.id);return}
  if(a==="ficheUp"||a==="ficheDown"){ficheMove(i,a==="ficheUp"?-1:1);return}
  if(a==="ficheDel"){const f=fiches.find(x=>x.id===b.dataset.id);if(!f)return;confirmBox("Supprimer cette fiche ?",`« ${esc(f.titre)} » ne sera plus visible par les élèves.`,"Supprimer",async()=>{try{await fb.deleteFiche(f.id,f.nb);closeModal();await loadFiches(true);toast("Fiche supprimée");rerenderKeep()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="openCa5"||(a==="openModele"&&b.dataset.id===CA5_ID)){openCa5();return}
  if(a==="openModele"){(async()=>{go("loading");try{await loadClasses();const d=await fb.getModele(b.dataset.id);if(!d)throw{code:"not-found"};startEditor(d)}catch(x){go("error",{msg:authMsg(x)})}})();return}
  if(a==="backModeles"){if(modeleEdit&&modeleEdit.dirty){confirmBox("Quitter sans enregistrer ?","Les modifications de ce carnet seront perdues.","Quitter",async()=>{closeModal();leaveEditor()},true);return}leaveEditor();return}
  if(a==="saveModele"){saveModele();return}
  // Dossiers d'activité
  if(a==="openDossier"){openDossier(b.dataset.id);return}
  if(a==="openDossierEd"){DW=null;openDossierEd(b.dataset.id);return}
  if(/^dw[A-Z]/.test(a)&&dwClick(a,b))return;
  if(a==="dosGen"){dosGen=dosGen?false:"ref";rerenderKeep();return}
  if(a==="dosAddCa5"){(async()=>{await dosAddCarnet(CA5_ID);openDossierEd(dossier.id)})();return}
  if(a==="dosUp"||a==="dosDown"){const it=[...(dossier.items||[])],j=i+(a==="dosUp"?-1:1);if(j<0||j>=it.length)return;[it[i],it[j]]=[it[j],it[i]];[dossierItems[i],dossierItems[j]]=[dossierItems[j],dossierItems[i]];dosItems(it);rerenderKeep();return}
  if(a==="dosDel"){const x=dossierItems[i];if(!x)return;if(x.t==="qcm"){openQcmEd(x.id);return}if(x.t==="banque"){openQcmEd(x.id,{banque:true});return}
    confirmBox(x.t==="fiche"?"Supprimer cette fiche ?":"Retirer ce carnet de l'activité ?",x.t==="fiche"?`« ${esc(x.titre)} » ne sera plus visible par les élèves.`:`« ${esc(x.titre)} » n'apparaîtra plus dans l'activité. Les carnets déjà remplis par les élèves sont conservés.`,x.t==="fiche"?"Supprimer":"Retirer",async()=>{
      try{if(x.t==="fiche")await fb.deleteFiche(x.id,x.f.nb);await dosItems((dossier.items||[]).filter(y=>y.id!==x.id));closeModal();openDossierEd(dossier.id)}catch(y){closeModal();toast(authMsg(y))}},true);return}
  if(a==="dosDelete"){confirmBox("Supprimer cette activité ?","Le dossier, ses fiches et ses carnets seront supprimés et retirés de vos classes. Les carnets déjà remplis par les élèves restent en base.","Supprimer",async()=>{
      try{for(const c of classes){if((c.dossiers||[]).includes(dossier.id)){const ds=c.dossiers.filter(x=>x!==dossier.id);await fb.updateClasse(c.id,{dossiers:ds});c.dossiers=ds}}
        for(const x of dossierItems){if(x.t==="fiche")await fb.deleteFiche(x.id,x.f.nb).catch(()=>{});else if(x.id!==CA5_ID)await fb.deleteModele(x.id).catch(()=>{})}
        await fb.deleteDossier(dossier.id);closeModal();dossierCtx=null;openDossiers()}catch(y){closeModal();toast(authMsg(y))}},true);return}
  // Espace élève
  if(a==="vueEleve"){entrerVueEleve();return}
  if(a==="vueQuit"){quitterVueEleve();return}
  if(a==="shTab"){shTab(b.dataset.t);return}
  if(a==="shConseils"){go("conseils");return}
  if(a==="shActus"){go("actus");return}
  if(a==="shDefi"){toggleDefi(b.dataset.id);return}
  if(a==="shDefiNav"){DI+=+b.dataset.d;rerenderKeep();return}
  if(a==="ecFold"){ecFold[b.dataset.k]=!ecFold[b.dataset.k];rerenderKeep();return}
  if(a==="ecTab"){ecTab=b.dataset.t;rerenderKeep();window.scrollTo(0,0);return}
  if(a==="ecExam"){delete EC.hide[b.dataset.id];rerenderKeep();return}
  if(a==="ecExamLater"){EC.hide[b.dataset.id]=true;rerenderKeep();return}
  if(a==="ecExamGo"){ecExamStart(b.dataset.id);return}
  if(a==="dosTab"){dosTab=b.dataset.t;rerenderKeep();return}
  if(a==="openBilan"){openCarnetEleve(b.dataset.a).then(()=>{if(route.name==="carnet"&&MOD){view="bilan";render()}});return}
  if(a==="paDefiAdd"||a==="paDefiDel"||a==="paDefiRel"){paDefi(a,b.dataset.id);return}
  if(a==="paEditActu"){PA.edit=b.dataset.id;rerenderKeep();setTimeout(()=>{const f=$("#actu-form");if(f)f.scrollIntoView({behavior:"smooth",block:"center"})},30);return}
  if(a==="paCancelActu"){PA.edit=null;rerenderKeep();return}
  if(a==="acSave"){saveActivite();return}
  if(a==="avPick"){savePseudoAvatar(b.dataset.v);return}
  if(a==="sjOpen"){sjOpen(b.dataset.d,b.dataset.id,b.dataset.t);return}
  if(a==="sjFeuille"){openFeuille(b.dataset.id);return}
  // Prof : accueil élèves et séance du jour
  if(a==="paSave"){(async()=>{try{await fb.setProfCfg(me.uid,PA.pc);toast("Barème enregistré");rerenderKeep()}catch(x){toast(authMsg(x))}})();return}
  if(a==="paDelActu"){confirmBox("Supprimer cette actualité ?","Elle ne sera plus affichée aux élèves.","Supprimer",async()=>{try{await fb.deleteActu(b.dataset.id);PA.actus=PA.actus.filter(x=>x.id!==b.dataset.id);closeModal();rerenderKeep()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="sjProgEdit"){const P=(classe.seancesProg||{})[b.dataset.date];SJ.date=b.dataset.date;if(P)SJ.d=P.dossierId;rerenderKeep();const c=$("#sj-card");if(c)c.scrollIntoView({behavior:"smooth",block:"start"});return}
  if(a==="sjProgDel"){const dt=b.dataset.date;confirmBox("Retirer cette séance programmée ?",`Elle ne s'affichera pas le ${fmtDate(dt)}.`,"Retirer",async()=>{closeModal();const pr=sjProgClean(classe.seancesProg);delete pr[dt];try{await fb.updateClasse(classe.id,{seancesProg:pr});classe.seancesProg=pr;if(SJ.date===dt)SJ.date=today();rerenderKeep()}catch(x){toast(authMsg(x))}},true);return}
  if(a==="sjSave"){(async()=>{const did=$("#sj-d").value,dd=(classeDossiers||[]).find(x=>x.d.id===did);if(!dd)return;const ids=[...document.querySelectorAll(".sj-it:checked")].map(x=>x.value);
      const DT=SJ.date&&SJ.date>today()?SJ.date:null;if(DT){await sjProgSave(DT,did,dd,ids);return}
      const items=dd.all.filter(x=>ids.includes(x.id)).map(x=>({id:x.id,t:x.t,titre:x.titre,...(x.kind?{kind:x.kind}:{})}));const old=classe.seanceJour&&classe.seanceJour.date===today()?classe.seanceJour:null,autres=old?(old.items||[]).filter(x=>x.d&&x.d!==did&&x.t==="qcm"):[];
      const sj={date:today(),dossierId:did,titre:dd.d.titre,items:[...items,...autres],qcms:[...items,...autres].filter(x=>x.t==="qcm").map(x=>x.id)};
      // 2026.11.28-8 : carnets de la leçon (accès « Pendant les leçons ») jusqu'à la fin de la journée
      sj.carnets=items.filter(x=>x.t==="carnet").map(x=>x.id);{const f=new Date();f.setHours(23,59,59,0);sj.fin=f.getTime()}
      if(old&&old.versions)sj.versions=old.versions;try{await verRepartir(sj,dd)}catch(x){console.warn(x)}
      // 2026.11.28-8 : un QCM d'entraînement mis dans la séance reste disponible tout le cycle (publié en continu)
      const trs=dd.all.filter(x=>x.t==="qcm"&&ids.includes(x.id)&&x.q&&qNorm(x.q).mode!=="examen").map(x=>x.id),pub0=classe.qcmsPub||[],pub=[...pub0,...trs.filter(x=>!pub0.includes(x))];
      const hist=sjHist(classe,sj),patch={seanceJour:sj,seancesPassees:hist};if(pub.length!==pub0.length)patch.qcmsPub=pub;
      if(classe.seancesProg){const pr=sjProgClean(classe.seancesProg);delete pr[today()];patch.seancesProg=pr}
      try{await fb.updateClasse(classe.id,patch);classe.seanceJour=sj;classe.seancesPassees=hist;if(patch.qcmsPub)classe.qcmsPub=pub;if(patch.seancesProg)classe.seancesProg=patch.seancesProg;toast("Séance d'aujourd'hui affichée aux élèves");rerenderKeep()}catch(x){toast(authMsg(x))}})();return}
  if(a==="sjClear"){(async()=>{const sjA=((classe.seanceJour&&classe.seanceJour.carnets)||[]).map(x=>typeof x==="string"?x:x&&x.id).filter(Boolean);if(sjA.length)fb.arreterChronos(me.uid,classe.id,sjA).catch(e=>console.warn(e));const hist=(classe.seancesPassees||[]).filter(x=>x.date!==today());try{await fb.updateClasse(classe.id,{seanceJour:null,seancesPassees:hist});classe.seanceJour=null;classe.seancesPassees=hist;rerenderKeep()}catch(x){toast(authMsg(x))}})();return}
  // Outils généraux
  if(a==="toolScoreur"){openScoreur({cfg:lsGet("scoreurCfg",CFG_DEF),reglable:true});return}
  if(a==="toolFeuille"){openFeuilleLocale();return}
  if(a==="flBack"){FE=null;openActs();return}
  if(a==="flAdd"){if(FL.joueurs.length<8){FL.joueurs.push("");lsSet("feuilleLocale",FL);rerenderKeep()}return}
  if(a==="flDel"){if(FL.joueurs.length>3){const n=FL.joueurs.length;FL.joueurs.splice(i,1);if(Array.isArray(FL.src))FL.src.splice(i,1);FL.M={};lsSet("feuilleLocale",FL);rerenderKeep();if(Object.keys(FL.M).length===0&&n)toast("Liste des joueurs modifiée")}return}
  if(a==="flStart"){FL.etape="feuille";lsSet("feuilleLocale",FL);render();window.scrollTo(0,0);return}
  if(a==="flEdit"){FL.etape="reglages";lsSet("feuilleLocale",FL);render();return}
  if(a==="flReset"){confirmBox("Nouveau tournoi ?","Les scores de cette feuille seront effacés.","Effacer",async()=>{closeModal();FL.M={};FL.etape="reglages";lsSet("feuilleLocale",FL);render()},true);return}
  // Outils
  if(a==="pwSave"){savePwdEleve();return}
  if(a==="openOutil"){const x=dossierItems.find(y=>y.id===b.dataset.id);if(x)ouvrirOutilEleve(x);return}
  if(a==="feuilleBack"){const bk=FE&&FE.back;if(matchUnsub){matchUnsub();matchUnsub=null}FE=null;if(bk){bk();return}if(dossierCtx)openDossier(dossierCtx.id);else openActs();return}
  if(a==="scoreLibre"){openScoreur({cfg:FE?cfgFor({},null,FE.S):OP?cfgFor(OP.item,OP.cls,null):CFG_DEF,reglable:!!(FE&&FE.local)});return}
  if(a==="arbitrer"){if(!FE)return;if(fmMaPoule(FE.S)>=0&&+b.dataset.pi!==fmMaPoule(FE.S)){toast("Tu ne peux arbitrer que dans ta poule");return}const pi=+b.dataset.pi,x=b.dataset.a,y=b.dataset.b,leg=+b.dataset.leg||0;openScoreur({a:fmNom(x),b:fmNom(y),cfg:cfgFor({},null,FE.S),ctx:{sid:FE.S.id,key:mKey(pi,x,y,leg),a:x,b:y,pi,leg}});return}
  if(a==="openOutilProf"){openOutilProf(classe.id,b.dataset.d,b.dataset.o);return}
  if(a==="opBack"){if(matchUnsub){matchUnsub();matchUnsub=null}FE=null;const c=OP.cls.id;OP=null;openClasse(c,"activites");return}
  if(a==="opAuto"||a==="opMix"){opAuto(a==="opMix");return}
  if(a==="opOpen"){opOpen();return}
  if(a==="opMode"){if(OP&&OP.draft){OP.draft.mode=b.dataset.v==="eleves"?"eleves":"prof";rerenderKeep()}return}
  if(a==="opNew"){if(matchUnsub){matchUnsub();matchUnsub=null}FE=null;OP.draft=newDraft();render();return}
  if(a==="opHist"){const s=[...OP.sessions,...(OP.libres||[])].find(z=>z.id===b.dataset.id);if(s)openFeuilleProf(s);return}
  if(a==="opClose"){confirmBox("Clôturer la séance ?","Les élèves ne pourront plus modifier les scores. Vous pourrez la rouvrir.","Clôturer",async()=>{try{await fb.updateSession(FE.S.id,{active:false});FE.S.active=false;for(const k of (OP&&OP.kids||[]).filter(k=>k.active&&k.parId===FE.S.id)){try{await fb.updateSession(k.id,{active:false})}catch(y){console.warn(y)}}closeModal();toast("Séance clôturée");render()}catch(x){closeModal();toast(authMsg(x))}});return}
  if(a==="opReopen"){(async()=>{try{for(const s of OP.sessions.filter(z=>z.active&&z.id!==FE.S.id)){await fb.updateSession(s.id,{active:false});s.active=false}await fb.updateSession(FE.S.id,{active:true,rouvertLe:today()});FE.S.active=true;FE.S.rouvertLe=today();toast("Séance rouverte");render()}catch(x){toast(authMsg(x))}})();return}
  if(a==="opSaveCls"){(async()=>{try{const m={...(OP.cls.outilsCfg||{}),[OP.item.id]:OP.cfgCls};await fb.updateClasse(OP.cls.id,{outilsCfg:m});OP.cls.outilsCfg=m;toast("Réglages enregistrés pour la classe")}catch(x){toast(authMsg(x))}})();return}
  if(a==="dosAddOutil"){const k=b.dataset.k;(async()=>{const id="o_"+Math.random().toString(36).slice(2,9);try{if(k==="co")await fb.setOrient(id,{profId:me.uid,...normCo(CO_DEF)});await dosItems([...(dossier.items||[]),{t:"outil",id,kind:k,titre:OUTILS[k].nom,...(k==="co"?{}:{cfg:CFG_DEF})}]);if(k==="co"){await openDossierEd(dossier.id);openCoCfg(id)}else openDossierEd(dossier.id)}catch(x){toast(authMsg(x))}})();return}
  // Stock
  if(a==="stockDos"){stockDos=b.dataset.k;stockOpen=null;ficheOpen=null;render();window.scrollTo(0,0);return}
  if(a==="stockBack"){stockDos=null;render();return}
  if(a==="stockFiche"){const e=stockList.find(x=>x.id===b.dataset.e);if(!e)return;if(stockOpen!==e.id){stockOpen=e.id;ficheOpen=null}fiches=e.fiches||[];showFiche(b.dataset.id);return}
  if(a==="stockImport"){const e=stockList.find(x=>x.id===b.dataset.id);if(e&&!stockBusy)importer(e);return}
  if(a==="stockDel"){const e=stockList.find(x=>x.id===b.dataset.id);if(!e)return;confirmBox("Retirer ce partage du stock ?","Vos collègues ne pourront plus l'importer. Les copies déjà importées restent chez eux.","Retirer",async()=>{try{await retirerStock(e);closeModal();openStock()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="shareToggle"){shareOpen=!shareOpen;rerenderKeep();return}
  if(a==="shareGo"){if(!stockBusy)partager();return}
  if(a==="shareDel"){confirmBox("Retirer cette activité du stock ?","Vos collègues ne pourront plus l'importer. Les copies déjà importées restent chez eux.","Retirer",async()=>{try{const e=await fb.getStock(dossier.stockId);if(e)await retirerStock(e);await saveDossier({stockId:null});closeModal();shareOpen=false;toast("Partage retiré");rerenderKeep()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  // Groupes d'élèves
  if(a==="grpCreate"){creerGroupe();return}
  if(a==="grpRefresh"){openCarnetModele(activite);return}
  if(a==="grpAdd"){ajouterMembre();return}
  if(a==="grpLeave"){confirmBox("Quitter le groupe ?","Tu n'auras plus accès aux pages du groupe. Tu pourras créer ou rejoindre un autre groupe.","Quitter",quitterGroupe,true);return}
  if(route.name==="modele"||a==="mBlank"){if(mClick(a,b))return}
  if(a==="iaEdit"){if(!iaBusy)iaModifier();return}
  if(a==="iaFileX"){iaFile=null;rerenderKeep();return}
  if(a==="iaUndo"){if(modeleHist.length){modeleEdit.draft=modeleHist.pop();modeleEdit.dirty=true;setPreview();rerenderKeep()}return}
  if(a==="delModele"&&modeleEdit&&modeleEdit.builtin){confirmBox("Revenir à la version d'origine ?","Vos modifications du carnet de cross training seront supprimées et vos élèves retrouveront la version d'origine. Leurs réponses sont conservées.","Revenir à l'origine",async()=>{
      try{await fb.deleteModele(modeleEdit.id);closeModal();toast("Version d'origine rétablie");openCa5()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="delModele"){confirmBox("Supprimer ce carnet ?","Le modèle sera supprimé et retiré de vos classes. Les carnets déjà remplis par les élèves restent en base mais ne seront plus accessibles.","Supprimer",async()=>{
      try{for(const c of classes){if((c.activites||[]).includes(modeleEdit.id)){const a2=c.activites.filter(x=>x!==modeleEdit.id);await fb.updateClasse(c.id,{activites:a2});c.activites=a2}}
        if(modeleEdit.dossier){const d=await fb.getDossier(modeleEdit.dossier);if(d)await fb.updateDossier(d.id,{items:(d.items||[]).filter(x=>x.id!==modeleEdit.id)})}
        await fb.deleteModele(modeleEdit.id);closeModal();leaveEditor()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(route.name!=="carnet"&&route.name!=="coach"&&route.name!=="modele")return;
  const s=curS();
  if(MOD&&a==="gNew"&&!RO){const rep2=newPage();render();window.scrollTo(0,0);if(rep2.length)toast(`Repris de ta ${PW(MOD).one} précédente : ${rep2.map(S=>S.titre.toLowerCase()).join(", ")}`);return}

  if(MOD&&gClick(a,b,s))return;
  const TOUR_ACTS=["pas","nr","adapt","chGo","chStop","chReset","chAdj"];
  if(COACH&&(!TOUR_ACTS.includes(a)||!s||s.valide))return;
  if(!COACH&&s&&s.coachUid&&TOUR_ACTS.includes(a))return;
  if(a==="goto"){const t=document.getElementById(b.dataset.to);if(t){const y=t.getBoundingClientRect().top+window.scrollY-58;window.scrollTo({top:y,behavior:"smooth"})}return}
  if(a==="back"){flush();cur=null;render();return}
  if(a==="lvl"){if(!RO)modalLvl(b.dataset.afl,+b.dataset.d);return}
  if(RO)return;
  if(a==="goProfil"){setView("profil");return}
  if(a==="addRm"){data.profil.rms.push({nom:"",kg:""});save();rerenderKeep();return}
  if(a==="delRm"){data.profil.rms.splice(i,1);if(!data.profil.rms.length)data.profil.rms.push({nom:"",kg:""});save();rerenderKeep();return}
  if(a==="newSeance"){const last=data.seances[data.seances.length-1];const n=blankSeance(last?last.theme:"cardio");
    if(last){n.echauffement=clone(last.echauffement);n.wod=clone(last.wod);n.wod.exos.forEach(x=>{if(x.niveau===undefined)x.niveau=""})}data.seances.push(n);cur=n.id;save();render();window.scrollTo(0,0);if(last)toast("Échauffement et WOD repris de ta séance précédente");return}
  if(!s||s.valide)return;
  if(a==="delSeance"){confirmBox("Supprimer cette séance ?","Toutes les données de la séance seront effacées.","Supprimer",async()=>{
      const id=s.id;dirty.delete(id);data.seances=data.seances.filter(x=>x.id!==id);cur=null;closeModal();render();
      try{await fb.deleteSeance(carnetId,id);toast("Séance supprimée")}catch(x){toast(authMsg(x))}},true);return}
  if(a==="setCoach"){setCoach(s);return}
  if(a==="delCoach"){delCoach(s);return}
  if(a==="addWu"){s.echauffement.exos.push({nom:"",duree:"",cat:"mobilite"});save();rerenderKeep();return}
  if(a==="delWu"){s.echauffement.exos.splice(i,1);save();rerenderKeep();return}
  if(a==="chGo"){chrono.run=true;chrono.start=Date.now();chPersist();wlSync(true);rerenderKeep();return}
  if(a==="chStop"){chrono.acc+=Date.now()-chrono.start;chrono.run=false;chPersist();rerenderKeep();return}
  if(a==="chReset"){const z=()=>{chrono.acc=0;chrono.run=false;chPersist();rerenderKeep()};if(elapsed()>30)confirmBox("Remettre le chrono à zéro ?","Les temps déjà notés restent sur la fiche.","Remettre à zéro",()=>{closeModal();z()},true);else z();return}
  if(a==="chAdj"){chAdj(+b.dataset.d||0);const t=fmtC(elapsed());document.querySelectorAll("#chrono-v,.chrono-v").forEach(el=>el.textContent=t);return}
  if(a==="pas"){const t=s.real.tours[i];
    if(!(num(t.passage)>0)&&b.classList.contains("next")&&elapsed()>0){t.passage=Math.round(elapsed()*10)/10;save();rerenderKeep();return}
    modalPassage(i);return}
  if(a==="nr"){const t=s.real.tours[i];t.noRep=Math.max(0,(num(t.noRep)||0)+(+b.dataset.d));save();
    $("#nr-"+i).textContent=t.noRep;$("#nr-tot").textContent=s.real.tours.slice(0,nT(s)).reduce((x,t)=>x+(num(t.noRep)||0),0);return}
  if(a==="adapt"){modalAdapt(i);return}
  if(a==="validate"){const m=missing(s,data.profil);
    if(!m.length){openModal(`<h3>Valider la séance ?</h3><p style="margin:0">Ta séance est complète. Une fois validée, elle ne pourra plus être modifiée ni supprimée.</p><div class="grid2"><button class="btn" data-mact="close">Relire</button><button class="btn primary" data-mact="forceValid">Valider</button></div>`,{type:"valid",i:0});return}
    openModal(`<h3>Il manque des éléments</h3><ul class="miss">${m.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><p class="hint" style="margin:0">Les critères incomplets ne rapporteront pas de points. Une fois validée, la séance ne peut plus être modifiée ni supprimée.</p>
      <div class="grid2"><button class="btn" data-mact="close">Compléter</button><button class="btn primary" data-mact="forceValid">Valider quand même</button></div>`,{type:"valid",i:0});return}
});

/* ---------- Démarrage ---------- */
if(!fb.configured){route={name:"setup"};render()}
else{render();
  /* 2026.12.07-10 : démarrage réussi → le garde-fou de index.html ne recharge pas ; on retire le paramètre « boot » de l'adresse */
  window.__APP_OK=true;try{sessionStorage.removeItem("bootTry")}catch(e){}if(new URLSearchParams(location.search).has("boot")){const u=new URL(location.href);u.searchParams.delete("boot");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}
  /* 2026.12.05-5 : le jeton du QR est gardé le temps de la connexion (si la page se recharge, on reprend), 3 essais en cas de réseau lent,
     et le paramètre « t » des mises à jour (un nombre) n'est plus pris pour un jeton */
  let qrTok=new URLSearchParams(location.search).get("t");let qrErr=false;
  if(qrTok!==null){const u=new URL(location.href);u.searchParams.delete("t");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}
  if(qrTok!==null&&!QR_OK(qrTok))qrTok=null;
  if(!qrTok){try{const g=JSON.parse(sessionStorage.getItem("qrTok")||"null");if(g&&Date.now()-g.t<120000&&QR_OK(g.tok))qrTok=g.tok}catch(e){}}
  (async()=>{if(qrTok){go("loading",{msg:"Connexion avec le QR code…"});try{await qrLogin(qrTok)}catch(e){console.warn("QR",e);qrErr=e&&e.code==="qr"?"qr":authMsg(e)}}
  fb.onAuth(async u=>{
    if(qrErr){const m=qrErr;qrErr=false;setTimeout(()=>openModal(`<h3>Connexion par QR code impossible</h3><p style="margin:0">${m==="qr"?"Ce QR code n'est plus valable (il a peut-être été régénéré). Connecte-toi avec ton pseudo et ton mot de passe, ou demande une nouvelle fiche à ton enseignant.":esc(m)}</p><div class="grid2"><button class="btn" data-mact="close">OK</button><button class="btn primary" data-act="qrScan">📷 Scanner à nouveau</button></div>`),80)}
    if(!u){qaStop();qxStop();ecUnwatch();me=null;RO=false;carnetId=null;data=null;ET={etab:null,dem:null,loaded:false,loading:null,demandes:[],sugg:null,form:{nom:"",commune:""}};go("login");return}
    go("loading");
    try{const lent=setTimeout(()=>{if(route.name==="loading")go("error",{msg:"Le chargement est bloqué, sans doute par un autre onglet resté ouvert sur une ancienne version de l'appli. Ferme les autres onglets du Carnet d'entraînement (ou redémarre le navigateur), puis touche « Réessayer »."})},15000);
      let d=await fb.getUser(u.uid);clearTimeout(lent);
      if(!d&&u.email&&u.email.toLowerCase()===String(DEV_EMAIL).toLowerCase()){await fb.setUser(u.uid,{role:"dev",email:u.email});d={role:"dev",email:u.email}}
      if(!d){me={uid:u.uid,role:""};go("noaccount");return}
      me={uid:u.uid,...d};
      if(me.role==="eleve"){try{const l=await fb.getLogin(me.login);me.pseudo=(l&&l.pseudo)||"";me.avatar=(l&&l.avatar)||""}catch(e){me.pseudo=""}openHome()}else{try{const pr=await fb.getPrefs(u.uid);IAKEY=(pr&&pr.geminiKey)||""}catch(e){IAKEY=""}await loadClasses();go("classes");etLoad().then(etRefresh);qaStart();qEntrSync()}}
    catch(e){console.error(e);go("error",{msg:authMsg(e)})}})})()}

/* ====================================================================
   Carnets génériques (modèles créés avec l'IA à partir d'un référentiel)
   ==================================================================== */
let MODBASE=null,IAKEY="",MOD=null,MODDOC=null,PREVIEW=false,modeles=[],modeleEdit=null,modeleHist=[],iaBusy=false,actsList=[],iaDraft="",iaFile=null,iaOpen=false;
const G_TYPES={texte:"Texte",texte_long:"Texte long",nombre:"Nombre",temps:"Temps",choix:"Choix",case:"Case à cocher",echelle:"Échelle",compteur:"Compteur",tableau:"Tableau",passages:"Temps de passage",exercices:"Exercices (WOD)",resume:"Résumé du WOD",grille:"Tableau à double entrée (note)",calcul:"Calcul automatique (total…)",pseudo:"Pseudo (rempli automatiquement)"};
const AGG_FR={moyenne:"moyenne",somme:"somme",max:"maximum",min:"minimum",nombre:"nombre de lignes",dernier:"dernière valeur",ecart_premier_dernier:"écart entre première et dernière valeur",compte:"nombre de fois une réponse",part:"pourcentage d'une réponse (%)"};
const MES_FR={proportion_dans_cible:"part des tours dans le temps visé",nb_hors_cible:"tours hors du temps visé",norep:"total des NO REP",adaptations:"paramètres adaptés",termine:"séance terminée",temps_total:"temps total"};
const idOk=s=>norm(s).replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"x";
/* --- Cross training CA5 : carnet de référence exprimé avec le moteur commun --- */
const CA5_ID="ca5-crosstraining";
const ca5DocId=profId=>"ca5_"+profId;
const C_TEMPS={champ:"wod.temps"},C_TOURS="realisation.tours";
const CA5_MODELE={titre:"Cross training",ca:"CA5",apsa:"Cross training",description:"Réaliser et orienter son activité physique pour développer ses ressources et s'entretenir.",rm:true,
  themes:Object.entries(DEF_SETTINGS.themes).map(([id,t])=>({id,label:t.label,desc:t.desc,reps:t.reps,pct:t.pct})),
  sections:[
    {id:"echauffement",titre:"Rituel d'échauffement",consigne:"Cardio, mobilité, activation et spécifique : vise 10 minutes.",reprise:true,champs:[
      {id:"exos",type:"tableau",label:"Exercices",colonnes:[{id:"nom",type:"texte",label:"Exercice"},{id:"duree",type:"nombre",label:"Min"},{id:"cat",type:"choix",label:"Contenu",options:Object.values(WU_CATS)}]},
      {id:"pret",type:"choix",label:"Je me sens prêt·e",options:["Oui","Moyennement","Non"]}]},
    {id:"wod",titre:"Je conçois mon WOD",consigne:"",reprise:true,champs:[
      {id:"tours",type:"nombre",label:"Nombre de tours"},{id:"temps",type:"temps",label:"Temps prévu / tour"},
      {id:"exos",type:"exercices",label:"Exercices du WOD",nb:3}]},
    {id:"resume",titre:"Mon WOD",consigne:"",champs:[{id:"recap",type:"resume",label:"Résumé",requis:false,src:{exos:"wod.exos",tours:"wod.tours",temps:"wod.temps"}}]},
    {id:"realisation",titre:"Je réalise",consigne:"",champs:[
      {id:"tours",type:"passages",label:"Temps de passage",nb:4,nbChamp:"wod.tours",noRep:true,adapt:true,coach:true},
      {id:"ressenti",type:"choix",label:"Charge de l'haltéro ressentie",options:["Trop légère","Adaptée","Lourde"]},
      {id:"rpe",type:"echelle",label:"Effort perçu (RPE)",min:1,max:10}]},
    {id:"analyse",titre:"J'analyse ma séance",consigne:"",champs:[
      {id:"reussite",type:"texte_long",label:"Ce qui a fonctionné (rythme, technique…)"},
      {id:"difficulte",type:"texte_long",label:"Ma principale difficulté et sa cause"},
      {id:"regulation",type:"texte_long",label:"Ce que je change à la prochaine séance (avec des chiffres)",aide:"ex. passer les thrusters de 25 à 20 kg et de 20 à 15 répétitions"}]}],
  criteres:[
    {id:"charge",afl:"AFL1",label:"Charge d'entraînement",points:[1,2,3,5],
      descripteurs:["Charge inadaptée : WOD non terminé, rythme perdu dès le début ou charge jugée trop légère.","Rythme perdu à partir de la moitié du WOD.","Rythme perdu sur les 2 derniers tours.","Charge adaptée : rythme tenu jusqu'au dernier tour."],
      conseils:["Baisse nettement la charge (−15 à −20 %), ou augmente-la de 2,5 à 5 kg si elle était trop légère.","Baisse la charge de l'haltéro d'environ 10 %.","Baisse légèrement la charge de l'haltéro (−2,5 kg).","Garde cette charge, ou teste +2,5 kg si l'effort te paraît facile."],
      calcul:{type:"rythme",source:{champ:C_TOURS,cible:C_TEMPS,tolerance:5},condition:{champ:"realisation.ressenti",valeur:"Trop légère"}}},
    {id:"reps",afl:"AFL1",label:"Nombre de répétitions",points:[1,2,3,5],
      descripteurs:["Moins de la moitié des tours dans le temps prévu.","Au moins la moitié des tours dans le temps prévu.","Au moins 2 tours sur 3 dans le temps prévu.","Tous les tours dans le temps prévu."],
      conseils:["Enlève 1 à 3 répétitions sur l'exercice le plus long si tu dépasses, ajoutes-en si tu finis en avance.","Ajuste de 1 à 3 répétitions l'exercice le plus long pour tenir le temps prévu.","Ajuste de 1 à 3 répétitions l'exercice le plus long pour tenir le temps prévu.","Répétitions bien dosées : garde ce volume."],
      calcul:{type:"seuils",source:{champ:C_TOURS,mesure:"proportion_dans_cible",cible:C_TEMPS,tolerance:5},sens:"haut",seuils:[1,0.66,0.5]}},
    {id:"theme",afl:"AFL1",label:"Thème d'entraînement",points:[1,2,3,5],
      descripteurs:["Les exercices sont hors des repères du thème.","2 exercices hors des repères du thème.","1 exercice hors des repères du thème.","Les 3 exercices respectent les repères du thème (répétitions, % du 1RM)."],
      conseils:["Relis les repères du thème : nombre de répétitions et % du 1RM pour l'haltéro.","Relis les repères du thème : nombre de répétitions et % du 1RM pour l'haltéro.","Ajuste l'exercice hors repère : nombre de répétitions ou charge.",""],
      calcul:{type:"reperes",source:{champ:"wod.exos"},min:3}},
    {id:"adapt",afl:"AFL1",label:"Adaptation",points:[1,2,3,5],
      descripteurs:["3 paramètres ou plus modifiés pendant le WOD.","2 paramètres modifiés pendant le WOD.","1 paramètre modifié pendant le WOD.","Aucune adaptation nécessaire pendant le WOD."],
      conseils:["Intègre ces changements dans la conception de ta prochaine séance.","Intègre ces changements dans la conception de ta prochaine séance.","Intègre ce changement dans la conception de ta prochaine séance.",""],
      calcul:{type:"seuils",source:{champ:C_TOURS,mesure:"adaptations"},sens:"bas",seuils:[0,1,2]}},
    {id:"gest",afl:"AFL1",label:"Gestuelle technique",points:[1,2,3,5],
      descripteurs:["Plus de 6 NO REP sur l'ensemble du WOD.","5 ou 6 NO REP.","3 ou 4 NO REP.","2 NO REP ou moins."],
      conseils:["Ralentis sur l'exercice qui cause les NO REP et demande à ton juge pourquoi.","Ralentis sur l'exercice qui cause les NO REP et demande à ton juge pourquoi.","Demande à ton juge quel mouvement a causé les NO REP.",""],
      calcul:{type:"seuils",source:{champ:C_TOURS,mesure:"norep"},sens:"bas",seuils:[2,4,6]}},
    {id:"decal",afl:"AFL1",label:"Décalage avec le temps prévu",points:[1,2,3,5],
      descripteurs:["Plus de 3 tours décalés de plus de la tolérance.","2 ou 3 tours décalés.","1 tour décalé.","Tous les tours dans la tolérance."],
      conseils:["Ajuste de 1 à 3 répétitions l'exercice le plus long pour tenir le temps prévu.","Ajuste de 1 à 3 répétitions l'exercice le plus long pour tenir le temps prévu.","Régule ton allure sur le tour qui a décroché.",""],
      calcul:{type:"seuils",source:{champ:C_TOURS,mesure:"nb_hors_cible",cible:C_TEMPS,tolerance:5},sens:"bas",seuils:[0,1,3]}},
    {id:"afl2",afl:"AFL2",label:"S'entraîner : échauffement et analyse",points:[1,2,3,4],descripteurs:[1,2,3,4].map(d=>CRITERES.afl2.items[d].join(" ")),calcul:{type:"autoeval"}},
    {id:"afl3",afl:"AFL3",label:"Coopérer : partenaire, juge et coach",points:[1,2,3,4],descripteurs:[1,2,3,4].map(d=>CRITERES.afl3.items[d].join(" ")),calcul:{type:"autoeval"}}],
  bareme:{afl1:{max:12,table:Array.from({length:24},(_,i)=>({pts:i+6,note:(i+1)*.5}))}}};
async function ca5Modele(profId){let d=null;try{d=await fb.getModele(ca5DocId(profId))}catch(e){console.warn(e)}return{doc:d,M:normModele(d&&d.modele||CA5_MODELE)}}
/** Convertit une séance enregistrée par l'ancien carnet CA5 vers les cases du moteur commun. */
function ca5Convert(s){if(s.valeurs&&s.valeurs.wod)return s;
  const P={oui:"Oui",moyen:"Moyennement",non:"Non"},R={legere:"Trop légère",adaptee:"Adaptée",lourde:"Lourde"};
  const e=s.echauffement||{},w=s.wod||{},r=s.real||{},a=s.analyse||{};
  s.valeurs={echauffement:{exos:(e.exos||[]).map(x=>({nom:x.nom||"",duree:x.duree??"",cat:WU_CATS[x.cat]||""})),pret:P[e.pret]||""},
    wod:{tours:w.nbTours??"",temps:w.tempsTour||"",exos:(w.exos||[]).map(x=>({nom:x.nom||"",type:x.type||"haltero",reps:x.reps??"",charge:x.charge??"",niveau:x.niveau||""}))},
    realisation:{tours:(r.tours||[]).map(t=>({passage:t.passage??null,noRep:t.noRep||0,adapt:t.adapt||null})),ressenti:R[r.ressentiCharge]||"",rpe:r.rpe??""},
    analyse:{reussite:a.reussite||"",difficulte:a.difficulte||"",regulation:a.regulation||""}};
  delete s.echauffement;delete s.wod;delete s.real;delete s.analyse;s.autoeval=s.autoeval||{};return s}
const gTheme=(M,s)=>{const t=M.themes.find(x=>x.id===s.theme);return t?{label:t.label,reps:t.reps||[0,9999],pct:t.pct||[0,1000],has:!!(t.reps||t.pct)}:null};
function gDatalist(M,s){if(!M.rm)return"";const names=new Set();(data.profil.rms||[]).forEach(r=>r.nom&&names.add(r.nom));
  data.seances.forEach(x=>M.sections.forEach(S=>S.champs.forEach(f=>{if(f.type==="exercices")((x.valeurs||{})[S.id]||{})[f.id]&&x.valeurs[S.id][f.id].forEach(e=>e&&e.nom&&names.add(e.nom))})));
  ["Thrusters","Back squat","Front squat","Deadlift","Power clean","Push press","Overhead squat","Snatch"].forEach(n=>names.add(n));
  return`<datalist id="dl-ex">${[...names].map(n=>`<option value="${esc(n)}">`).join("")}</datalist>`}
const blankExo=t=>({nom:"",type:t||"gym",reps:"",charge:"",niveau:""});
const coachPaths=M=>M.sections.flatMap(S=>S.champs.filter(f=>f.coach).map(f=>S.id+"."+f.id));
function gCoachField(M,s){return coachPaths(M)[0]||C_TOURS}
/* 2026.12.07-8 : chrono toujours proposé à l'observateur dès que la page a une case de temps (même si elle n'est pas cochée « coach ») */
const hasTimeAny=M=>!!(M&&M.sections&&M.sections.some(S=>S.champs.some(f=>f.type==="temps"||(f.type==="tableau"&&(f.colonnes||[]).some(c=>c.type==="temps")))));
function gCoach(s,prev){const M=MOD,ob=!s.valide&&(obsHasTime(M)||hasTimeAny(M));OBSBAR=ob;
  if(ob){if(COACH&&!SBXOBS&&carnetId)chBind(carnetId+"__"+s.id,s,true,carnetId,s.id);else chBind("sbx:"+s.id,s,false)}
  try{const h=gCoach0(s,prev);return ob?h.replace("<!--OBSBAR-->",chronoBar(true)+(chrono.run||elapsed()>0?"":`<p class="hint obs-tip" style="margin:-4px 0 0">⏱️ Lance ton chrono en même temps que le chrono général (−1 / +1 pour te recaler), puis touche « Passage » dans chaque case de temps. Si tu quittes la page, il continue de tourner.</p>`)):h}finally{OBSBAR=false}}
function gCoach0(s,prev){const M=MOD;gEnsure(M,s);if(!prev)gAutoPseudo(M,s);const base="seances.0.valeurs",th=M.themes.find(t=>t.id===s.theme),V=!!s.valide;
  const res=M.sections.flatMap(S2=>S2.champs.filter(x=>x.type==="resume").map(x=>`<section class="card resume">${gFieldHTML(M,s,S2,x,base,true,false)}</section>`)).join("");
  const mine=verSections(M,s).filter(S=>S.champs.some(f=>f.coach)),other=verSections(M,s).filter(S=>!S.champs.some(f=>f.coach)&&!S.champs.every(f=>f.type==="resume"));
  const sec=(S,only)=>`<section class="card sec"><div class="sec-h"><h3>${esc(S.titre)}</h3></div>${S.consigne?`<p class="hint" style="margin:-4px 0 10px">${esc(S.consigne)}</p>`:""}<div class="stack" style="gap:12px">${S.champs.filter(f=>!only||f.coach).map(f=>gFieldHTML(M,s,S,f,base,V||!f.coach,false)).join("")}</div></section>`;
  return`<div class="stack seance" style="--th:var(--accent)">
  ${prev?"":`<div class="row"><button class="btn ghost small" data-act="coachBack">← Mes activités</button><span class="spacer"></span><span id="sync" class="sync dark"></span></div>`}
  <section class="hero"><div class="hero-top"><span class="eyebrow">📣 Je coache</span><span class="spacer"></span><span class="lock-chip">${V?"🔒 Validée":"En direct"}</span></div>
    <div class="hero-main"><div><h2 class="hero-t" style="font-size:2rem">${esc(nomL(coachCtx.eleveLogin))}</h2><div class="hero-sub">${esc(M.titre)} · ${PW(M).one} du ${fmtDate(s.date)}${th?" · "+esc(th.label):""}</div></div></div></section>
  ${V?`<div class="card"><p style="margin:0">Cette page a été validée par l'élève : elle n'est plus modifiable.</p></div>`:""}${res}${M.versions?verBar(M,s,!V):""}
  ${M.gabarit?`<p class="hint" style="margin:0">Remplis la fiche : tes cases (📣) s'affichent en direct dans le carnet de ton camarade.</p><!--OBSBAR-->${ffHTML(M,s,base,f=>V||!f.coach,false,null)}`:mine.length?`<p class="hint" style="margin:0">Remplis les cases ci-dessous : elles s'affichent en direct dans le carnet de ton camarade.</p><!--OBSBAR--><div class="coach-sec stack">${mine.map(S=>sec(S,true)).join("")}</div>`:'<div class="card"><p style="margin:0">Aucune case n\'est à remplir par le coach.</p></div>'}
  ${other.length&&!M.gabarit?`<details class="card"><summary><strong>Voir toute la page de ${esc(nomL(coachCtx.eleveLogin))}</strong></summary><fieldset class="lock" disabled style="border:0;padding:0;margin:10px 0 0"><div class="stack">${other.map(S=>sec(S,false)).join("")}</div></fieldset></details>`:""}</div>`}
function gModalAdapt(sec,fid,i){const t=curS().valeurs[sec][fid][i],a=t.adapt||{params:[],texte:""};
  openModal(`<h3>Tour ${i+1} · adaptation</h3><p class="hint" style="margin:0">Quel paramètre as-tu modifié pendant ce tour ?</p>
  <div class="checks">${Object.entries(PARAMS).map(([k,l])=>`<label><input type="checkbox" id="m-p-${k}" value="${k}" ${(a.params||[]).includes(k)?"checked":""}> ${l}</label>`).join("")}</div>
  <label class="f">Ce que j'ai changé<textarea id="m-txt" placeholder="ex. charge passée de 25 à 20 kg">${esc(a.texte||"")}</textarea></label>
  <div class="grid2"><button class="btn primary" data-mact="gSaveAd">Enregistrer</button><button class="btn" data-mact="close">Annuler</button></div>
  ${adCount(t.adapt)?`<button class="btn danger small" data-mact="gClearAd">Supprimer l'adaptation</button>`:""}`,{type:"gad",sec,fid,i})}
function gExportCSV(){const QA=qsAfls(),L=[["N°","Identifiant","Séances validées","AFL1","AFL1 max","AFL2 auto","AFL3 degré","AFL3","AFL3 max",...QA.map(a=>a+" retenu (QCM)"),"Total /20"]];
  suivi.rows.forEach(r=>{const S=gRowStats(r);L.push([r.e.numero,r.e.login,S?S.nv:0,S&&S.res?S.res.n1:"",S&&S.res?S.res.max1:"",S&&S.res?S.res.a2.p:"",a3Of(r.c,r.e.id)||"",S&&S.a3!==null?S.a3:"",S?S.m3:"",...QA.map(a=>{const x=S&&S.q&&S.q[a];return x&&x.val!==null?x.val:""}),S&&S.tot!==null?S.tot:""])});
  const csv="﻿"+L.map(r=>r.map(v=>`"${typeof v==="number"?String(v).replace(".",","):String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`Notes_${slug(classe.nom)}_${slug(MOD.titre)}.csv`;document.body.appendChild(a);a.click();a.remove()}


/** Nettoie et sécurise un modèle produit par l'IA. */
function normModele(m){m=m&&typeof m==="object"?clone(m):{};
  const out={titre:String(m.titre||"Nouvelle activité").slice(0,60),ca:String(m.ca||"").slice(0,6),apsa:String(m.apsa||"").slice(0,60),description:String(m.description||"").slice(0,300),
    rm:!!m.rm,pages:["seance","plusieurs","cycle"].includes(m.pages)?m.pages:"seance",partage:["aucun","coach","groupe"].includes(m.partage)?m.partage:null,noteGroupe:m.noteGroupe!==false,groupeMin:Math.max(1,Math.min(30,parseInt(m.groupeMin)||2)),groupeMax:Math.max(1,Math.min(30,parseInt(m.groupeMax)||4)),
    themes:[],sections:[],criteres:[],bareme:{afl1:{max:12,table:[]}}};
  const pair=x=>{if(!x||typeof x!=="object")return null;const a=[x[0],x[1]].map(v=>v===""||v==null?NaN:+v);return a.every(Number.isFinite)?a:null};
  const seen=new Set(),uniq=(id,set)=>{let b=idOk(id),x=b,i=2;while(set.has(x))x=b+"_"+i++;set.add(x);return x};
  (Array.isArray(m.themes)?m.themes:[]).slice(0,8).forEach(t=>{if(t&&t.label){const th={id:uniq(t.id||t.label,seen),label:String(t.label).slice(0,40),desc:String(t.desc||"").slice(0,160)};const r=pair(t.reps),q=pair(t.pct);if(r)th.reps=r;if(q)th.pct=q;out.themes.push(th)}});
  const secIds=new Set();
  (Array.isArray(m.sections)?m.sections:[]).slice(0,12).forEach(S=>{if(!S)return;const sec={id:uniq(S.id||S.titre,secIds),titre:String(S.titre||"Section").slice(0,60),consigne:String(S.consigne||"").slice(0,300),reprise:!!S.reprise,portee:S.portee==="individuelle"?"individuelle":"collective",champs:[]};const cids=new Set();
    (Array.isArray(S.champs)?S.champs:[]).slice(0,20).forEach(C=>{if(!C)return;const type=G_TYPES[C.type]?C.type:"texte";
      const f={id:uniq(C.id||C.label,cids),type,label:String(C.label||"Champ").slice(0,80),aide:String(C.aide||"").slice(0,200),unite:String(C.unite||"").slice(0,12),requis:C.requis!==false};
      if(type==="choix")f.options=(Array.isArray(C.options)?C.options:[]).map(x=>String(x).slice(0,60)).slice(0,12);
      if(type==="echelle"){f.min=Number.isFinite(+C.min)?+C.min:1;f.max=Number.isFinite(+C.max)?+C.max:10;if(f.max<=f.min)f.max=f.min+9}
      if(type==="tableau"){const ccids=new Set();f.colonnes=(Array.isArray(C.colonnes)?C.colonnes:[]).slice(0,6).map(c=>{const o={id:uniq(c.id||c.label,ccids),type:["texte","nombre","temps","choix","membres"].includes(c.type)?c.type:"texte",label:String(c.label||"").slice(0,40),options:(Array.isArray(c.options)?c.options:[]).map(String).slice(0,12)};
        if(o.type==="nombre"){const mn=parseFloat(c.min),mx=parseFloat(c.max);if(Number.isFinite(mn))o.min=mn;if(Number.isFinite(mx))o.max=mx}if(o.type==="membres"&&c.nbCol)o.nbCol=String(c.nbCol);return o});
        f.colonnes.forEach(o=>{if(o.nbCol&&!f.colonnes.some(k=>k.id===o.nbCol&&k.type==="nombre"))delete o.nbCol});if(!f.colonnes.length)f.colonnes=[{id:"valeur",type:"texte",label:"Valeur",options:[]}]}
      if(type==="passages"){f.nb=Math.max(1,Math.min(30,parseInt(C.nb)||4));if(C.nbChamp)f.nbChamp=String(C.nbChamp);f.noRep=!!C.noRep;f.adapt=!!C.adapt}
      f.coach=!!C.coach;
      if(type==="exercices")f.nb=Math.max(1,Math.min(10,parseInt(C.nb)||3));
      if(type==="grille"){Object.assign(f,normGrille(C));f.requis=false;f.coach=false}
      if(type==="resume"){const r=C.src&&typeof C.src==="object"?C.src:{};f.src={exos:String(r.exos||""),tours:String(r.tours||""),temps:String(r.temps||"")};f.requis=false}
      if(type==="grille")f.coach=false;
      if(type==="calcul"){f.op=CALC_OPS[C.op]?C.op:"somme";if(f.op==="formule")f.expr=String(C.expr||"").slice(0,200);f.src=(Array.isArray(C.src)?C.src:[]).filter(x=>x&&x.champ).map(x=>x.colonne?{champ:String(x.champ),colonne:String(x.colonne)}:{champ:String(x.champ)}).slice(0,30);f.requis=false;f.coach=false}
      if(type==="texte"&&estNomEleve(f.label)){f.type="pseudo";f.qui=estNomJuge(f.label)||f.coach?"juge":"eleve"}
      if(f.type==="pseudo"){f.qui=C.qui==="juge"||f.qui==="juge"?"juge":"eleve";f.coach=f.qui==="juge";f.requis=false}
      sec.champs.push(f)});
    out.sections.push(sec)});
  if(!out.sections.length)out.sections.push({id:"seance",titre:"Ma séance",consigne:"",champs:[{id:"notes",type:"texte_long",label:"Ce que j'ai fait",aide:"",unite:"",requis:true}]});
  const exists=p=>{const[a,b]=String(p||"").split(".");const S=out.sections.find(x=>x.id===a);return!!(S&&S.champs.find(c=>c.id===b))};
  out.sections.forEach(S=>S.champs.forEach(f=>{if(f.type==="grille")["lignes","colonnes"].forEach(k=>f[k].src=f[k].src.filter(x=>exists(x.champ)));if(f.type==="calcul")f.src=f.src.filter(x=>exists(x.champ)&&x.champ!==S.id+"."+f.id)}));
  gCapSync(out);
  const fixSrc=src=>src&&typeof src==="object"&&exists(src.champ)?src:null;
  const crIds=new Set();
  (Array.isArray(m.criteres)?m.criteres:[]).slice(0,20).forEach(K=>{if(!K)return;const afl=["AFL1","AFL2","AFL3"].includes(K.afl)?K.afl:"AFL1";
    let d=(Array.isArray(K.descripteurs)?K.descripteurs:[]).map(x=>String(x).slice(0,1200));while(d.length<4)d.push("");d=d.slice(0,4);
    let pts=(Array.isArray(K.points)?K.points:[]).map(Number).filter(Number.isFinite);if(pts.length!==4)pts=[1,2,3,4];
    let cal=K.calcul&&typeof K.calcul==="object"?K.calcul:{type:"autoeval"};
    if(cal.type==="seuils"||cal.type==="ecart"){const src=fixSrc(cal.source);const sl=(Array.isArray(cal.seuils)?cal.seuils:[]).map(Number);
      if(!src||sl.length!==3||sl.some(x=>!Number.isFinite(x)))cal={type:"autoeval"};
      else cal={type:cal.type,source:src,seuils:sl,sens:cal.sens==="bas"?"bas":"haut",...(cal.type==="ecart"?{cible:typeof cal.cible==="number"?cal.cible:(fixSrc(cal.cible)||0)}:{})}}
    else if(cal.type==="complet"){const ch=(Array.isArray(cal.champs)?cal.champs:[]).filter(exists);const sl=(Array.isArray(cal.seuils)?cal.seuils:[1,.85,.5]).map(Number);cal=ch.length?{type:"complet",champs:ch,seuils:sl.length===3?sl:[1,.85,.5]}:{type:"autoeval"}}
    else if(cal.type==="rythme"){const src=fixSrc(cal.source);cal=src?{type:"rythme",source:src,...(cal.condition&&exists(cal.condition.champ)?{condition:{champ:cal.condition.champ,valeur:String(cal.condition.valeur||"")}}:{})}:{type:"autoeval"}}
    else if(cal.type==="grille"){const g=String(cal.champ||"");const[a,b]=g.split(".");const S=out.sections.find(x=>x.id===a),f=S&&S.champs.find(c=>c.id===b);const G1=out.sections.flatMap(S=>S.champs.filter(c=>c.type==="grille").map(c=>S.id+"."+c.id));cal=f&&f.type==="grille"?{type:"grille",champ:g}:G1.length===1?{type:"grille",champ:G1[0]}:{type:"autoeval"}}
    else if(cal.type==="reperes"){const src=fixSrc(cal.source);cal=src?{type:"reperes",source:{champ:src.champ},min:Math.max(1,Math.min(10,parseInt(cal.min)||3))}:{type:"autoeval"}}
    else cal={type:"autoeval"};
    const cr={id:uniq(K.id||K.label,crIds),afl,label:String(K.label||"Critère").slice(0,120),descripteurs:d,points:pts,calcul:cal};
    const KC=Array.isArray(K.conseils)?K.conseils:K.conseils&&typeof K.conseils==="object"?[0,1,2,3].map(i=>K.conseils[i]??K.conseils[String(i)]):null;if(KC&&KC.some(x=>x&&String(x).trim())){cr.conseils=[0,1,2,3].map(i=>String(KC[i]||"").slice(0,300))}
    out.criteres.push(cr)});
  ["AFL2","AFL3"].forEach(a=>{if(!out.criteres.some(c=>c.afl===a))out.criteres.push({id:uniq(a.toLowerCase(),crIds),afl:a,label:a==="AFL2"?"S'entraîner, s'échauffer, analyser":"Coopérer : partenaire, juge, coach",descripteurs:["Insuffisant","Partiel","Adapté","Optimal"],points:[1,2,3,4],calcul:{type:"autoeval"}})});
  const b=m.bareme&&m.bareme.afl1||{};out.bareme.afl1.max=Number.isFinite(+b.max)&&+b.max>0?+b.max:12;
  out.bareme.afl1.table=(Array.isArray(b.table)?b.table:[]).map(r=>Array.isArray(r)?{pts:+r[0],note:+r[1]}:{pts:+r.pts,note:+r.note}).filter(r=>Number.isFinite(r.pts)&&Number.isFinite(r.note)).slice(0,60);
  if(!out.partage)out.partage=out.sections.some(S=>S.champs.some(f=>f.coach))?"coach":"aucun";
  if(out.groupeMax<out.groupeMin)out.groupeMax=out.groupeMin;
  const gb=normGabarit(m.gabarit);if(gb){out.gabarit=gb;if(!m.partage)out.partage="coach"}
  const vs=normVersions(m.versions);if(vs)out.versions=vs;
  out.arrondi=["proche","frequent"].includes(m.arrondi)?m.arrondi:"bas";
  const jg=m.juge&&typeof m.juge==="object"?m.juge:{};out.juge={max:Number.isFinite(+jg.max)&&+jg.max>0?Math.min(100,+jg.max):4,perte:Number.isFinite(+jg.perte)&&+jg.perte>=0?Math.min(100,+jg.perte):1};
  return out}

/* ===== Case « Calcul automatique » (2026.11.20-12) et case « Pseudo » (2026.11.20-11) ===== */
const CALC_OPS={somme:"Somme (total)",moyenne:"Moyenne",max:"Plus grande valeur",min:"Plus petite valeur",nombre:"Nombre de cases remplies",formule:"Formule libre (A, B, C…)"};
/* 2026.11.30-8 : formule libre. Lettres A, B, C… = cases utilisées dans l'ordre de la page. + − × / ^ ( ), comparaisons < > <= >= = <>,
   fonctions MIN(…;…) MAX(…;…) ABS(x) ARRONDI(x;n) SI(condition;alors;sinon). Virgule décimale acceptée. Jamais d'eval. */
function fxEval(expr,vars){const s=String(expr||"").replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/,/g,".").replace(/\s+/g,"").toUpperCase();let i=0;if(!s)return NaN;
  const P=()=>{if(s[i]==="("){i++;const v=E();if(s[i]!==")")throw 0;i++;return v}if(s[i]==="-"){i++;return-Pw()}if(s[i]==="+"){i++;return Pw()}
    let m=/^\d+(\.\d+)?|^\.\d+/.exec(s.slice(i));if(m){i+=m[0].length;return+m[0]}
    m=/^[A-Z]+/.exec(s.slice(i));if(!m)throw 0;const w=m[0];i+=w.length;
    if(s[i]==="("){i++;const a=[E()];while(s[i]===";"){i++;a.push(E())}if(s[i]!==")")throw 0;i++;
      switch(w){case"MIN":return Math.min(...a);case"MAX":return Math.max(...a);case"ABS":return Math.abs(a[0]);case"ARRONDI":{const k=10**Math.round(a[1]||0);return Math.round(a[0]*k)/k}case"SI":return a[0]?a[1]:(a[2]??0);default:throw 0}}
    if(w.length!==1)throw 0;const v=vars[w.charCodeAt(0)-65];if(v===undefined)throw 0;return v};
  const Pw=()=>{let b=P();if(s[i]==="^"){i++;b=Math.pow(b,Pw())}return b};
  const T=()=>{let v=Pw();while(s[i]==="*"||s[i]==="/"){const o=s[i++],w=Pw();v=o==="*"?v*w:v/w}return v};
  const A=()=>{let v=T();while(s[i]==="+"||s[i]==="-"){const o=s[i++],w=T();v=o==="+"?v+w:v-w}return v};
  const E=()=>{const v=A(),m=/^(<=|>=|<>|<|>|=)/.exec(s.slice(i));if(!m)return v;i+=m[0].length;const w=A();return+({"<":v<w,">":v>w,"<=":v<=w,">=":v>=w,"=":v===w,"<>":v!==w}[m[0]])};
  try{const v=E();return i===s.length&&Number.isFinite(v)?v:NaN}catch(e){return NaN}}
const fxOk=(expr,n)=>Number.isFinite(fxEval(expr,Array.from({length:Math.max(n,1)},(_,k)=>1.37+k)))||Number.isFinite(fxEval(expr,Array.from({length:Math.max(n,1)},()=>0)));
const CALC_SYM={somme:" + ",moyenne:" , ",max:" , ",min:" , ",nombre:" , ",formule:" , "};
function gCalcVals(M,s,f,depth){const out=[];if((depth||0)>5)return out;
  for(const o of f.src||[]){const g=gField(M,o.champ);if(!g)continue;let v;const raw=gVal(s,o.champ);
    if(g.type==="calcul")v=gCalc(M,s,g,(depth||0)+1);
    else if(g.type==="choix"){if(raw===""||raw==null)continue;v=choixVal(g,raw)}
    else if(g.type==="case")v=raw?1:0;
    else if(g.type==="tableau"){if(!o.colonne)continue;v=gSource(M,s,{champ:o.champ,colonne:o.colonne,agg:"somme"})}
    else{if(raw===""||raw==null)continue;v=gSource(M,s,{champ:o.champ})}
    if(Number.isFinite(v))out.push(v)}
  return out}
function gCalcPos(M,s,f,depth){return(f.src||[]).map(o=>{const g=gField(M,o.champ);if(!g)return NaN;const raw=gVal(s,o.champ);
  if(g.type==="calcul")return gCalc(M,s,g,(depth||0)+1);if(g.type==="case")return raw?1:0;if(g.type==="choix")return raw===""||raw==null?NaN:choixVal(g,raw);
  if(g.type==="tableau")return o.colonne?gSource(M,s,{champ:o.champ,colonne:o.colonne,agg:"somme"}):NaN;return raw===""||raw==null?NaN:gSource(M,s,{champ:o.champ})})}
function gCalc(M,s,f,depth){if(f.op==="formule"){if((depth||0)>5)return NaN;const v=fxEval(f.expr,gCalcPos(M,s,f,depth));return Number.isFinite(v)?Math.round(v*100)/100:NaN}
  const v=gCalcVals(M,s,f,depth);if(f.op==="nombre")return v.filter(x=>x).length;if(!v.length)return NaN;
  switch(f.op){case"moyenne":return Math.round(v.reduce((a,b)=>a+b,0)/v.length*100)/100;case"max":return Math.max(...v);case"min":return Math.min(...v);default:return Math.round(v.reduce((a,b)=>a+b,0)*100)/100}}
function gCalcHTML(M,s,f,lab){const v=gCalc(M,s,f),names=(f.src||[]).map(o=>{const g=gField(M,o.champ);if(!g)return"";const c=o.colonne&&g.colonnes?(g.colonnes.find(k=>k.id===o.colonne)||{}).label:"";return c?`${g.label} (${c})`:g.label}).filter(Boolean);
  return`<div class="f"><span class="mlab">${lab}</span><div class="calc-v">${Number.isFinite(v)?`<b>${fmtN(v)}</b>${f.unite?` <span class="hint">${esc(f.unite)}</span>`:""}`:"<span class=\"hint\">–</span>"}</div>
    <div class="hint">🧮 Calculé automatiquement${f.op==="formule"?` : ${esc(f.expr||"")}${names.length?" ("+esc(names.map((n,k)=>String.fromCharCode(65+k)+" = "+n).join(", "))+")":""}`:`${f.op!=="somme"?` (${esc(CALC_OPS[f.op].toLowerCase())})`:""}${names.length?" : "+esc(names.join(CALC_SYM[f.op]||" + ")):" — aucune case choisie"}`}</div></div>`}
function mCalcEd(M,p,si,fi,f){const self=M.sections[si].id+"."+f.id,on=new Set((f.src||[]).map(o=>o.champ+(o.colonne?"#"+o.colonne:"")));
  const opts=[];M.sections.forEach(S=>S.champs.forEach(c=>{const q=S.id+"."+c.id;if(q===self)return;
    if(["nombre","compteur","echelle","choix","case","temps","calcul","grille"].includes(c.type))opts.push([q,`${S.titre} › ${c.label}`]);
    if(c.type==="tableau")(c.colonnes||[]).filter(k=>k.type==="nombre"||k.type==="temps").forEach(k=>opts.push([q+"#"+k.id,`${S.titre} › ${c.label} › colonne « ${k.label} »`]))}));
  return`${mSel(p+".op",f.op||"somme",Object.entries(CALC_OPS),"Calcul","data-rerender")}
  <div class="f"><span class="mlab">Cases utilisées</span><div class="mchecks">${opts.map(([v,l])=>`<label><input type="checkbox" data-mgsrc="${p}" value="${esc(v)}" ${on.has(v)?"checked":""}> ${esc(l)}</label>`).join("")||'<span class="hint">Ajoutez d\'abord des cases nombre, compteur, échelle ou liste déroulante.</span>'}</div></div>
  ${f.op==="formule"?`<div class="f">${mIn(p+".expr",f.expr||"",'placeholder="ex. (A + B) / 2   ·   SI(A >= 10; 4; 2)" autocomplete="off" spellcheck="false"',"Formule")}
    <div class="hint">${(f.src||[]).length?(f.src||[]).map((o,k)=>{const g=gField(M,o.champ);const c=o.colonne&&g&&g.colonnes?(g.colonnes.find(x=>x.id===o.colonne)||{}).label:"";return`<b>${String.fromCharCode(65+k)}</b> = ${esc(g?g.label+(c?" ("+c+")":""):"?")}`}).join(" · "):"Cochez d'abord les cases utilisées : elles deviennent A, B, C… dans l'ordre de la page."}</div>
    ${f.expr&&!fxOk(f.expr,(f.src||[]).length)?'<div class="err" style="display:block">⚠️ Formule incorrecte : vérifiez les lettres, les parenthèses et les « ; » entre les nombres d\'une fonction.</div>':""}
    <div class="hint">Opérations + − * / ^ ( ) · comparaisons &lt; &gt; &lt;= &gt;= = &lt;&gt; (vrai = 1) · MIN(A;B) MAX(A;B) ABS(A) ARRONDI(A;1) SI(A&gt;=10;4;2)</div></div>`:""}
  <button class="btn small" data-act="mCalcAbove" data-si="${si}" data-fi="${fi}" style="justify-self:start">↑ Toutes les cases au-dessus dans cette partie</button>
  <p class="hint" style="margin:0">Une liste déroulante vaut le dernier nombre de son texte (« ★★★ (3 étoiles) » → 3), sinon son rang ; une case cochée vaut 1. Jamais saisie par l'élève.</p>`}
function mCalcAbove(si,fi){mutDraft(M=>{const S=M.sections[si],f=S.champs[fi];f.src=S.champs.slice(0,fi).filter(c=>["nombre","compteur","echelle","choix","case","calcul"].includes(c.type)).map(c=>({champ:S.id+"."+c.id}))})}
const estNomEleve=l=>{const n=norm(l).replace(/[:*.]+$/,"").trim();
  return/\bpre ?noms?\b|\bidentite\b/.test(n)||/^noms?( et| ?\/| de l'| de la| du| des|$)/.test(n)&&!/figure|exercice|activite|equipe|groupe|enchainement|atelier|epreuve|mouvement|element/.test(n)
    ||/^(eleve|juge|observateur|observatrice|coach|arbitre|pratiquant|pratiquante|evaluateur|partenaire|gymnaste|nageur|coureur|athlete)s?( observe| evalue)?$/.test(n)};
const estNomJuge=l=>/juge|observ|coach|arbitre|evaluat|correct/.test(norm(l));
// Remplit les cases pseudo : l'élève propriétaire de la page, ou le coach quand il ouvre la page
function gAutoPseudo(M,s){if(!s||PREVIEW||RO||CORR||VUE||s.valide||!me)return;const moi=me.pseudo||me.login||"";if(!moi)return;let ch=false;
  M.sections.forEach(S=>S.champs.forEach(f=>{if(f.type!=="pseudo")return;const o=s.valeurs[S.id]=s.valeurs[S.id]||{};
    if(COACH){if(f.qui==="juge"&&o[f.id]!==moi){o[f.id]=moi;ch=true}}
    else if(f.qui==="eleve"&&!o[f.id]){o[f.id]=moi;ch=true}}));
  if(ch)setTimeout(save,0)}
/* --- Lecture des valeurs et correction --- */
const gSec=(M,id)=>M.sections.find(x=>x.id===id);
function gField(M,path){const[a,b]=String(path||"").split(".");const S=gSec(M,a);return S&&S.champs.find(c=>c.id===b)}
function gVal(s,path){const[a,b]=String(path||"").split(".");return((s.valeurs||{})[a]||{})[b]}
function gNb(M,s,f){if(f.nbChamp){const n=parseInt(num(gVal(s,f.nbChamp)));if(n>0)return Math.min(30,n)}return f.nb||4}
function passDur(tours){return tours.map((t,i)=>{const p=num(t&&t.passage),q=i?num(tours[i-1]&&tours[i-1].passage):0;return p>0&&(i===0||q>0)?p-q:NaN})}
function gRef(M,s,ref){return typeof ref==="number"?ref:ref&&ref.champ?gSource(M,s,ref):NaN}
function gSource(M,s,src){const f=gField(M,src.champ);if(!f)return NaN;if(f.type==="calcul")return gCalc(M,s,f);const v=gVal(s,src.champ);
  if(f.type==="passages"){const n=gNb(M,s,f),T=(Array.isArray(v)?v:[]).slice(0,n),D=passDur(T),tol=num(src.tolerance)||5,c=src.cible!==undefined?gRef(M,s,src.cible):NaN;
    const inT=D.filter(d=>!isNaN(d)&&!isNaN(c)&&Math.abs(d-c)<=tol).length;
    switch(src.mesure){case"adaptations":return T.some(t=>num(t&&t.passage)>0)?T.reduce((a,t)=>a+adCount(t&&t.adapt),0):NaN;case"norep":return T.reduce((a,t)=>a+(num(t&&t.noRep)||0),0);case"termine":return T.length===n&&T.every(t=>num(t&&t.passage)>0)?1:0;
      case"temps_total":{const l=[...T].reverse().find(t=>num(t&&t.passage)>0);return l?num(l.passage):NaN}
      case"nb_hors_cible":return isNaN(c)||!T.some(t=>num(t&&t.passage)>0)?NaN:n-inT;
      default:return isNaN(c)||!T.some(t=>num(t&&t.passage)>0)?NaN:inT/n}}
  if(f.type==="tableau"){const rows=Array.isArray(v)?v:[],col=(f.colonnes||[]).find(c=>c.id===src.colonne);
    if((src.agg==="compte"||src.agg==="part")&&col){const w=norm(String(src.valeur??"")),pl=rows.filter(r=>r&&r[col.id]!==""&&r[col.id]!=null),k=pl.filter(r=>norm(String(r[col.id]))===w).length;return src.agg==="compte"?k:pl.length?Math.round(k/pl.length*1000)/10:NaN}
    if(src.agg==="nombre")return rows.filter(r=>r&&Object.values(r).some(x=>x!==""&&x!=null)).length;
    if(!col)return NaN;const vals=rows.map(r=>col.type==="temps"?parseT(r&&r[col.id]):num(r&&r[col.id])).filter(x=>!isNaN(x));if(!vals.length)return NaN;
    switch(src.agg){case"somme":return vals.reduce((a,b)=>a+b,0);case"max":return Math.max(...vals);case"min":return Math.min(...vals);case"dernier":return vals[vals.length-1];
      case"ecart_premier_dernier":return vals.length>1?vals[vals.length-1]-vals[0]:NaN;default:return vals.reduce((a,b)=>a+b,0)/vals.length}}
  if(f.type==="temps")return parseT(v);if(f.type==="case")return v?1:0;
  if(f.type==="choix"){const i=(f.options||[]).indexOf(v);return i<0?NaN:i+1}
  return isTxtT(v)?parseT(v):num(v)}
function gFilled(M,s,path){const f=gField(M,path),v=gVal(s,path);if(!f)return false;
  if(f.type==="tableau")return Array.isArray(v)&&v.some(r=>r&&Object.values(r).some(x=>x!==""&&x!=null));
  if(f.type==="passages")return Array.isArray(v)&&v.some(t=>num(t&&t.passage)>0);
  if(f.type==="exercices")return Array.isArray(v)&&v.some(e=>e&&e.nom);
  if(f.type==="resume"||f.type==="grille"||f.type==="calcul"||f.type==="pseudo")return true;
  if(f.type==="case"||f.type==="compteur")return true;
  return v!==undefined&&v!==null&&String(v).trim()!==""}
function gDegree(M,s,cr,profil){const c=cr.calcul||{type:"autoeval"};
  if(c.type==="grille"){const g=gGrille(M,s,gField(M,c.champ));return g&&g.note!=null?g.deg:null}
  if(c.type==="autoeval")return(s.autoeval||{})[cr.id]||null;
  if(c.type==="rythme"){const src=c.source,f=gField(M,src.champ);if(!f||f.type!=="passages")return null;const n=gNb(M,s,f),T=(Array.isArray(gVal(s,src.champ))?gVal(s,src.champ):[]).slice(0,n),D=passDur(T),cb=gRef(M,s,src.cible),tol=num(src.tolerance)||5;
    const done=T.filter(t=>num(t&&t.passage)>0).length;if(!done)return null;if(done<n)return 1;
    if(c.condition&&c.condition.champ&&String(gVal(s,c.condition.champ)||"")===c.condition.valeur)return 1;if(isNaN(cb))return null;
    const fi=D.findIndex(d=>!isNaN(d)&&d-cb>tol);return fi<0?4:fi>=n-2?3:fi>=Math.floor(n/2)?2:1}
  if(c.type==="reperes"){const th=gTheme(M,s);if(!th)return null;const rows=(Array.isArray(gVal(s,c.source.champ))?gVal(s,c.source.champ):[]).filter(e=>e&&e.nom),min=c.min||3;if(rows.length<min)return null;
    const ch=rows.slice(0,min).map(e=>exoCheck(e,th,profil||{rms:[]}));if(ch.some(x=>x.ok===null))return null;return[4,3,2,1][Math.min(3,ch.filter(x=>!x.ok).length)]}
  if(c.type==="complet"){const fr=c.champs.filter(p=>gFilled(M,s,p)).length/c.champs.length;return fr>=c.seuils[0]?4:fr>=c.seuils[1]?3:fr>=c.seuils[2]?2:1}
  let x=gSource(M,s,c.source);if(isNaN(x))return null;
  if(c.type==="ecart"){const cb=gRef(M,s,c.cible);if(isNaN(cb))return null;x=Math.abs(x-cb);return x<=c.seuils[0]?4:x<=c.seuils[1]?3:x<=c.seuils[2]?2:1}
  if(c.sens==="bas")return x<=c.seuils[0]?4:x<=c.seuils[1]?3:x<=c.seuils[2]?2:1;
  return x>=c.seuils[0]?4:x>=c.seuils[1]?3:x>=c.seuils[2]?2:1}
/* 2026.11.30-8 : degré AFL2 / AFL3 du carnet quand plusieurs critères : arrondi inférieur (défaut), au plus proche, ou degré le plus fréquent */
const ARRONDI_FR={bas:"Moyenne des critères, arrondie au degré inférieur",proche:"Moyenne des critères, arrondie au plus proche",frequent:"Degré le plus fréquent parmi les critères"};
function aflDeg(M,ds){const moy=ds.reduce((a,b)=>a+b,0)/ds.length;
  if(M&&M.arrondi==="proche")return Math.max(1,Math.min(4,Math.round(moy)));
  if(M&&M.arrondi==="frequent"){const c=[0,0,0,0,0];ds.forEach(d=>c[d]++);let b=ds[0];for(let d=1;d<=4;d++)if(c[d]>c[b]||(c[d]===c[b]&&Math.abs(d-moy)<Math.abs(b-moy)))b=d;return b}
  return Math.max(1,Math.floor(moy))}
/* 2026.12.07-2 : note affichée même s'il manque des critères (ils comptent 0) avec la liste de ce qui manque */
function gNoteInc(R,ok){ok=ok||{};const m=R.R.filter(x=>!x.deg&&!ok[x.cr.afl]).map(x=>`${x.cr.afl} · ${x.cr.label}`);return m.length?`<small class="cx-inc" title="${esc("Il manque : "+m.join(" ; "))}" style="display:block;color:#b45309;font-weight:600;font-size:.72rem;line-height:1.2;white-space:normal">⚠️ manque ${m.length>2?m.length+" critères":esc(m.join(", "))}</small>`:""}
function gCorrect(M,s,profil){if(s&&s.valide)gAutoFin(M,s);const rep=REPART[(profil&&profil.repartition)||"4-4"];
  const R=M.criteres.map(cr=>{if(cr.calcul&&cr.calcul.type==="grille"){const f=gField(M,cr.calcul.champ),g=gGrille(M,s,f);return{cr,deg:g&&g.note!=null?g.deg:null,val:g&&g.note!=null?g.note:null,vmax:f?grilleMax(f):0}}return{cr,deg:gDegree(M,s,cr,profil)}});
  const a1=R.filter(x=>x.cr.afl==="AFL1"),pts=a1.reduce((a,x)=>a+(x.vmax!==undefined?(x.val||0):x.deg?x.cr.points[x.deg-1]:0),0),pmax=a1.reduce((a,x)=>a+(x.vmax!==undefined?x.vmax:Math.max(...x.cr.points)),0);
  const B=M.bareme.afl1;let n1=0;
  if(B.table&&B.table.length){const t=B.table.slice().sort((a,b)=>a.pts-b.pts);t.forEach(r=>{if(pts>=r.pts)n1=r.note})}else n1=pmax?pts/pmax*B.max:0;
  n1=Math.max(0,Math.min(B.max,Math.round(n1*10)/10));
  const aflPts=(afl,max)=>{const L=R.filter(x=>x.cr.afl===afl);if(!L.length||L.some(x=>!x.deg))return{d:null,p:0};const d=aflDeg(M,L.map(x=>x.deg));return{d,p:max*d/4}};
  const A2=aflPts("AFL2",rep[0]),A3=aflPts("AFL3",rep[1]);
  return{R,pts,pmax,n1,max1:B.max,a2:A2,a3:A3,rep,tot:n1+A2.p+A3.p,complete:R.every(x=>x.deg)}}
function gMissing(M,s){const m=[];M.sections.forEach(S=>S.champs.forEach(f=>{
    if(f.type==="exercices"){const rows=(gVal(s,S.id+"."+f.id)||[]).filter(e=>e&&e.nom);if(f.requis&&rows.filter(e=>String(e.reps??"").trim()).length<f.nb)m.push(`${S.titre} : ${f.nb} exercices avec leurs répétitions`);
      rows.filter(e=>e.type==="haltero").forEach(e=>{if(!(num(e.charge)>0))m.push(`La charge de « ${e.nom} »`);if(M.rm&&!(rmFor(data.profil,e.nom)>0))m.push(`Le 1RM de « ${e.nom} » dans ton profil`)});return}
    if(f.requis&&!["case","compteur","resume","grille"].includes(f.type)&&!gFilled(M,s,S.id+"."+f.id))m.push(`${S.titre} : ${f.label}`)}));
  M.criteres.filter(c=>c.calcul.type==="autoeval").forEach(c=>{if(!(s.autoeval||{})[c.id])m.push(`Autoévaluation : ${c.label}`)});return m}
function gEnsure(M,s){s.valeurs=s.valeurs||{};s.autoeval=s.autoeval||{};M.sections.forEach(S=>{const o=s.valeurs[S.id]=s.valeurs[S.id]||{};S.champs.forEach(f=>{
  if(f.type==="tableau"){if(!Array.isArray(o[f.id])||!o[f.id].length)o[f.id]=[Object.fromEntries(f.colonnes.map(c=>[c.id,""]))]}
  else if(f.type==="passages"){if(!Array.isArray(o[f.id]))o[f.id]=[];const n=gNb(M,s,f);while(o[f.id].length<n)o[f.id].push({passage:null,noRep:0})}
  else if(f.type==="compteur"){if(o[f.id]===undefined)o[f.id]=0}
  else if(f.type==="exercices"){if(!Array.isArray(o[f.id])||!o[f.id].length)o[f.id]=Array.from({length:f.nb||3},(_,i)=>blankExo(["haltero","gym","cardio"][i%3]))}
  else if(f.type==="resume"||f.type==="grille"||f.type==="calcul"){}
  else if(o[f.id]===undefined)o[f.id]=f.type==="case"?false:""})})}
function gCalcText(M,cr){const c=cr.calcul,src=x=>{if(typeof x==="number")return String(x);const f=gField(M,x.champ);if(!f)return"?";let t=`« ${f.label} »`;if(x.agg)t=`${AGG_FR[x.agg]||x.agg} de ${t}${x.colonne?` (${x.colonne})`:""}`;if(x.mesure)t=`${MES_FR[x.mesure]||x.mesure} de ${t}${x.cible!==undefined?` (cible : ${src(x.cible)}, ± ${x.tolerance||5} s)`:""}`;return t};
  if(c.type==="autoeval")return"Autoévaluation de l'élève";
  if(c.type==="grille"){const f=gField(M,c.champ);return f?`Note lue dans « ${f.label} » (${f.lignes.titre} × ${f.colonnes.titre})`:"Tableau à double entrée"}
  if(c.type==="rythme")return`Décrochage du rythme sur ${src(c.source)} (cible : ${src(c.source.cible??0)}, ± ${c.source.tolerance||5} s)`;
  if(c.type==="reperes")return`Repères du thème (répétitions, % du 1RM) sur ${src({champ:c.source.champ})}`;
  if(c.type==="complet")return`Remplissage de ${c.champs.length} champ(s) : D4 si ≥ ${Math.round(c.seuils[0]*100)} %, D3 ≥ ${Math.round(c.seuils[1]*100)} %, D2 ≥ ${Math.round(c.seuils[2]*100)} %`;
  if(c.type==="ecart")return`Écart entre ${src(c.source)} et ${src(c.cible)} : D4 si ≤ ${c.seuils[0]}, D3 ≤ ${c.seuils[1]}, D2 ≤ ${c.seuils[2]}`;
  const op=c.sens==="bas"?"≤":"≥";return`${src(c.source)} : D4 si ${op} ${c.seuils[0]}, D3 ${op} ${c.seuils[1]}, D2 ${op} ${c.seuils[2]}`}

/* Colonne « partenaires » d'un tableau : liste déroulante du groupe avec cases à cocher (2026.11.21-2) */
function mbList(){const moi=me&&String(me.login||"").toLowerCase();let L;
  if(carnetDoc&&carnetDoc.groupe)L=(carnetDoc.logins||[]).filter(l=>String(l).toLowerCase()!==moi);
  else{if(!ROSTER&&me&&me.role==="eleve"){loadRoster().then(()=>rerenderKeep());return null}L=(ROSTER||[]).map(x=>x.login).filter(l=>l!==moi)}
  return L.map(l=>{const r=(ROSTER||[]).find(x=>x.login===l);return{login:l,lab:r&&r.pseudo?`${r.pseudo} · ${l}`:l}})}
const mbVal=v=>Array.isArray(v)?v.filter(Boolean):v?[String(v)]:[];
function mbCell(f,c,r,k,id,L){const sel=mbVal(r[c.id]),nb=c.nbCol?parseInt(num(r[c.nbCol])):NaN,lim=Number.isFinite(nb)?Math.max(0,nb-1):null,list=mbList();
  const txt=sel.length?sel.join(", "):c.nbCol&&!(nb>0)?"Remplis d'abord le nombre":"Choisir…";
  if(L||list===null||(c.nbCol&&!(nb>0)))return`<span class="mb-ro${sel.length?"":" hint"}" id="${id}">${esc(list===null&&!L?"Chargement…":sel.length?sel.join(", "):L?"—":txt)}</span>`;
  return`<details class="mb-dd" id="${id}"><summary aria-label="${esc(c.label)}">${esc(txt)}</summary><div class="mb-pan">${lim!==null?`<div class="hint">${lim} partenaire${lim>1?"s":""} à cocher</div>`:""}
    ${list.length?list.map(x=>`<label><input type="checkbox" data-mb="${esc(k)}" data-lim="${lim??""}" value="${esc(x.login)}" ${sel.includes(x.login)?"checked":""}> ${esc(x.lab)}</label>`).join(""):'<span class="hint">Aucun camarade dans ton groupe pour l\'instant.</span>'}</div></details>`}
function mbField(el,e){if(el.dataset.mb===undefined)return false;if(e.type!=="change")return true;
  if(RO&&!CORR){el.checked=!el.checked;return true}const k=el.dataset.mb,box=el.closest(".mb-pan"),lim=el.dataset.lim===""?null:+el.dataset.lim;
  let sel=[...box.querySelectorAll("input:checked")].map(x=>x.value);
  if(lim!==null&&sel.length>lim){el.checked=false;sel=sel.filter(x=>x!==el.value);toast(lim?`${lim} partenaire${lim>1?"s":""} au plus pour cette figure`:"Indique d'abord combien de personnes il y a dans la figure");return true}
  if(/^seances\.\d+\./.test(k)){const si=+k.split(".")[1];if(data.seances[si]&&data.seances[si].valide)return true}
  setPath(data,k,sel);save();const sm=el.closest("details").querySelector("summary");if(sm)sm.textContent=sel.length?sel.join(", "):"Choisir…";return true}
/* ===================== Tableau à double entrée (2026.11.21-2) =====================
   Champ calculé « grille » : deux axes (ex. points acros × étoiles collectives), chacun alimenté par une ou plusieurs cases additionnées
   (nombre, compteur, échelle, choix, colonne d'un tableau…). La note est lue au croisement. Un critère « grille » la compte directement en AFL1. */
const isTxtT=x=>/\d\s*(:|'|’|′|mn|min)/i.test(String(x??""));
const numsOf=a=>(Array.isArray(a)?a:String(a??"").split(/[,;\s]+/)).map(x=>isTxtT(x)?parseT(x):parseFloat(String(x).replace(",","."))).filter(Number.isFinite);
function normGrille(C){const ax=(x,t)=>{x=x&&typeof x==="object"?x:{};let src=Array.isArray(x.src)?x.src:x.src&&typeof x.src==="object"?[x.src]:[];
    src=src.filter(o=>o&&o.champ).slice(0,8).map(o=>({champ:String(o.champ),...(o.colonne?{colonne:String(o.colonne)}:{})}));
    const bas=x.sens==="bas";let sl=numsOf(x.seuils).slice(0,100);if(!sl.length)sl=[0];sl=[...new Set(sl)].sort((a,b)=>bas?b-a:a-b);
    const labels=(Array.isArray(x.labels)?x.labels:typeof x.labels==="string"?x.labels.split(";"):[]).slice(0,100).map(l=>String(l??"").trim().slice(0,40));
    const cap=x.cap&&typeof x.cap==="object"&&x.cap.champ?{champ:String(x.cap.champ),n:Math.max(0,Math.min(11,parseInt(x.cap.n)||0))}:null;
    return{titre:String(x.titre||t).slice(0,30),src,seuils:sl,labels,...(bas?{sens:"bas"}:{}),...(cap?{cap}:{})}};
  const L=ax(C.lignes,"Lignes"),K=ax(C.colonnes,"Colonnes"),raw=C.notes||[];
  /* Si l'IA a donné plus de lignes / colonnes de notes que de paliers, on ne perd rien : paliers ajoutés à la suite (à corriger dans l'éditeur). */
  const rowOf=rw=>Array.isArray(rw)?rw:(rw&&rw.v)||[];const nC=Math.min(100,Math.max(0,...raw.map(rw=>rowOf(rw).length))),nR=Math.min(100,raw.length);
  const pad=(A,n)=>{while(A.seuils.length<n)A.seuils.push(A.seuils[A.seuils.length-1]+(A.sens==="bas"?-1:1))};pad(K,nC-axE(K));pad(L,nR-axE(L));
  /* Firestore refuse les tableaux imbriqués : chaque ligne est rangée sous la forme {v:[…]} */
  const notes=axS(L).map(r=>{const rw=raw[r]||{},row=Array.isArray(rw)?rw:rw.v||{};return{v:axS(K).map(c=>{const v=parseFloat(String(row[c]??"").replace(",","."));return Number.isFinite(v)?v:null})}});
  return{lignes:L,colonnes:K,notes}}
const gCell=(f,r,c)=>{const rw=(f.notes||[])[r];const v=rw?(Array.isArray(rw)?rw:rw.v||[])[c]:null;return Number.isFinite(v)?v:null};
/* Time cap : une liste déroulante (1re option = « terminé », les suivantes = « -0,5 exo », « -1 exo »…) ajoute des paliers AVANT le 1er palier de l'axe
   (les moins bons). ax.cap = {champ, n} ; n = nombre d'options - 1 (tenu à jour par gCapSync). Les notes rangent ces paliers en premier. */
function axE(ax){return ax&&ax.cap&&ax.cap.n>0?ax.cap.n:0}
function axN(ax){return axE(ax)+((ax&&ax.seuils)||[]).length}
function axS(ax){return[...Array(axN(ax)).keys()]}
/* Ordre d'affichage : un axe « moins c'est mieux » (temps) se lit comme sur le référentiel, du meilleur au moins bon, puis les colonnes time cap. */
function axD(ax){const a=axS(ax);return ax&&ax.sens==="bas"?a.reverse():a}
function gCapSync(M){let chg=false;(M.sections||[]).forEach(S=>(S.champs||[]).forEach(f=>{if(!f||f.type!=="grille")return;["lignes","colonnes"].forEach(k=>{const ax=f[k];if(!ax||!ax.cap)return;
    const[a,b]=String(ax.cap.champ||"").split("."),SS=(M.sections||[]).find(x=>x.id===a),cf=SS&&(SS.champs||[]).find(c=>c.id===b);
    const old=Math.max(0,parseInt(ax.cap.n)||0),nw=cf&&cf.type==="choix"?Math.max(0,Math.min(11,(cf.options||[]).length-1)):0,d=nw-old;
    if(!cf||cf.type!=="choix"||!ax.cap.champ){delete ax.cap}else ax.cap.n=nw;if(!d&&ax.cap)return;chg=true;if(!d)return;
    f.notes=Array.isArray(f.notes)?f.notes:[];
    if(k==="colonnes")f.notes=f.notes.map(rw=>{const v=[...(Array.isArray(rw)?rw:(rw&&rw.v)||[])];if(d>0)v.unshift(...Array(d).fill(null));else v.splice(0,-d);return{v}});
    else{const nc=axN(f.colonnes);if(d>0)f.notes.unshift(...Array.from({length:d},()=>({v:Array(nc).fill(null)})));else f.notes.splice(0,-d)}})}));return chg}
/** Palier « time cap » choisi : -1 si l'élève a terminé (1re option) ou rien n'est choisi */
function gCapIdx(M,s,ax){const e=axE(ax);if(!e)return-1;const f=gField(M,ax.cap.champ);if(!f||f.type!=="choix")return-1;const k=(f.options||[]).indexOf(gVal(s,ax.cap.champ));return k<1?-1:Math.max(0,e-k)}
function gAxSlot(M,ax,i){const e=axE(ax);if(i<e){const f=gField(M,ax.cap.champ);return(f&&(f.options||[])[e-i])||`Time cap (${e-i})`}return gAxL(M,ax,i-e)}
const grilleMax=f=>{let m=0;(f.notes||[]).forEach((_,r)=>axS(f.colonnes).forEach(c=>{const v=gCell(f,r,c);if(v!=null&&v>m)m=v}));return m};
/** Valeur d'un axe : somme des cases choisies. Un choix vaut le dernier nombre de son texte (« … (3 étoiles) » → 3), sinon son rang. */
function gAxis(M,s,ax){if(!ax.src.length)return NaN;let tot=0,any=false;
  for(const o of ax.src){const f=gField(M,o.champ);if(!f)continue;let v;
    if(f.type==="choix"){const t=gVal(s,o.champ);if(t===""||t==null)continue;v=choixVal(f,t)}
    else if(f.type==="tableau")v=gSource(M,s,{champ:o.champ,colonne:o.colonne,agg:"somme"});
    else if(f.type==="calcul")v=gCalc(M,s,f);
    else{const raw=gVal(s,o.champ);if(raw===""||raw==null)continue;v=gSource(M,s,{champ:o.champ})}
    if(Number.isFinite(v)){tot+=v;any=true}}
  return any?tot:NaN}
/* Valeur d'un choix : dernier nombre de son texte ; sinon déduite des autres choix (texte coupé) en comptant 1 de moins par rang. */
const lastNum=t=>{const m=String(t).match(/-?\d+(?:[.,]\d+)?/g);return m?parseFloat(m[m.length-1].replace(",",".")):NaN};
function choixVal(f,t){const O=f.options||[],i=O.indexOf(t),n=lastNum(t);if(Number.isFinite(n))return n;if(i<0)return NaN;
  const k=O.findIndex(o=>Number.isFinite(lastNum(o)));return k<0?O.length-i:lastNum(O[k])+(k-i)}
const gIdx=(sl,x,bas)=>{let i=-1;sl.forEach((t,k)=>{if(bas?x<=t:x>=t)i=k});return i<0?0:i};
/* Axe en temps : toutes ses cases sont des temps → paliers et valeurs affichés en min:s */
function gAxT(M,ax){return!!(ax.src.length&&ax.src.every(o=>{const f=gField(M,o.champ);if(!f)return false;if(f.type==="tableau"){const c=(f.colonnes||[]).find(k=>k.id===o.colonne);return!!c&&c.type==="temps"}return f.type==="temps"}))}
const gAxLabT=(ax,i)=>ax.labels[i]||(ax.sens==="bas"?(i===0&&ax.seuils.length>1?`> ${fmtT(ax.seuils[1])}`:`≤ ${fmtT(ax.seuils[i])}`):i<ax.seuils.length-1?`${fmtT(ax.seuils[i])} à ${fmtT(ax.seuils[i+1]-1)}`:`≥ ${fmtT(ax.seuils[i])}`);
const gAxL=(M,ax,i)=>gAxT(M,ax)?gAxLabT(ax,i):gAxLab(ax,i);
const gAxLab=(ax,i)=>ax.labels[i]||(ax.sens==="bas"?(i===0&&ax.seuils.length>1?`> ${fmtN(ax.seuils[1])}`:`≤ ${fmtN(ax.seuils[i])}`):i<ax.seuils.length-1?(ax.seuils[i+1]-ax.seuils[i]===1?fmtN(ax.seuils[i]):`${fmtN(ax.seuils[i])}–${fmtN(Number.isInteger(ax.seuils[i])&&Number.isInteger(ax.seuils[i+1])?ax.seuils[i+1]-1:ax.seuils[i+1])}`):`≥ ${fmtN(ax.seuils[i])}`);
function gGrille(M,s,f){if(!f||f.type!=="grille")return null;const x=gAxis(M,s,f.lignes),y=gAxis(M,s,f.colonnes),mx=grilleMax(f),rc=gCapIdx(M,s,f.lignes),cc=gCapIdx(M,s,f.colonnes);
  if((rc<0&&isNaN(x))||(cc<0&&isNaN(y)))return{x,y,rc,cc,note:null,max:mx};const r=rc>=0?rc:axE(f.lignes)+gIdx(f.lignes.seuils,x,f.lignes.sens==="bas"),c=cc>=0?cc:axE(f.colonnes)+gIdx(f.colonnes.seuils,y,f.colonnes.sens==="bas"),n=gCell(f,r,c);
  const note=Number.isFinite(n)?n:null,fr=mx?note/mx:0;return{x,y,r,c,rc,cc,note,max:mx,deg:note==null?null:fr>=.75?4:fr>=.5?3:fr>=.25?2:1}}
function gGrilleHTML(M,s,f,lab){const g=gGrille(M,s,f),mx=g.max,vide=!mx;
  const axTxt=(ax,v,ci)=>`${esc(ax.titre)} : <b>${ci>=0?esc(gAxSlot(M,ax,ci)):isNaN(v)?"?":gAxT(M,ax)?fmtT(v):fmtN(v)}</b>`;
  const tab=`<div class="scroll"><table class="grille"><thead><tr><th class="gc">${esc(f.lignes.titre)} ↓ · ${esc(f.colonnes.titre)} →</th>${axD(f.colonnes).map(c=>`<th${g.note!=null&&g.c===c?' class="on"':""}>${esc(gAxSlot(M,f.colonnes,c))}</th>`).join("")}</tr></thead>
    <tbody>${axD(f.lignes).map(r=>`<tr><th${g.note!=null&&g.r===r?' class="on"':""}>${esc(gAxSlot(M,f.lignes,r))}</th>${axD(f.colonnes).map(c=>{const n=gCell(f,r,c);return`<td class="${g.note!=null&&g.r===r&&g.c===c?"hit":g.note!=null&&(g.r===r||g.c===c)?"axe":""}">${Number.isFinite(n)?fmtN(n):"·"}</td>`}).join("")}</tr>`).join("")}</tbody></table></div>`;
  const src=ax=>ax.src.length?ax.src.map(o=>{const ff=gField(M,o.champ);return ff?esc(ff.label)+(o.colonne?` (${esc(((ff.colonnes||[]).find(c=>c.id===o.colonne)||{}).label||o.colonne)})`:""):""}).filter(Boolean).join(" + "):"aucune case choisie";
  return`<div class="f gri"><span class="mlab">${lab}</span>
    <div class="gri-res"><span>${axTxt(f.lignes,g.x,g.rc)}</span><span>×</span><span>${axTxt(f.colonnes,g.y,g.cc)}</span><span class="spacer"></span><span class="gri-n">${vide?"Tableau à compléter":g.note==null?"Note : —":`Note : <b>${fmtN(g.note)}</b> / ${fmtN(mx)}`}</span></div>
    ${tab}<div class="hint">Calculé automatiquement. ${esc(f.lignes.titre)} = ${src(f.lignes)} · ${esc(f.colonnes.titre)} = ${src(f.colonnes)}.${[f.lignes,f.colonnes].filter(ax=>axE(ax)).map(ax=>{const cf=gField(M,ax.cap.champ);return cf?` Time cap : si « ${esc(cf.label)} » indique des exercices non faits, la note se lit dans la colonne correspondante (le temps n'est pas pris en compte).`:""}).join("")}</div></div>`}
/* Éditeur : axes (titre, cases additionnées, paliers) et notes du tableau */
function mGrilleEd(M,p,f){const G=normGrille(f);
  const opts=allFields(M,["nombre","compteur","echelle","choix","case","temps","calcul"]).filter(([v])=>v!==p),tabs=[];
  M.sections.forEach(S=>S.champs.forEach(c=>{if(c.type==="tableau")(c.colonnes||[]).filter(k=>k.type==="nombre"||k.type==="temps").forEach(k=>tabs.push([S.id+"."+c.id+"#"+k.id,`${S.titre} › ${c.label} › colonne « ${k.label} »`]))}));
  const self=p.split(".");const selfPath=(()=>{const S=M.sections[+self[1]];return S?S.id+"."+S.champs[+self[3]].id:""})();
  const axEd=(k,ax)=>{const on=new Set(ax.src.map(o=>o.champ+(o.colonne?"#"+o.colonne:"")));
    return`<div class="mfield stack" style="gap:6px"><strong>${k==="lignes"?"↓ Lignes":"→ Colonnes"}</strong>
    <div class="grid2">${mIn(`${p}.${k}.titre`,ax.titre,'data-rerender',"Nom (ex. Acros, Étoiles)")}${gAxT(M,ax)?mIn(`${p}.${k}.seuils`,ax.seuils.map(fmtT).join(", "),'data-mt="list" data-rerender',"Paliers en min:s (ex. 15:00, 14:45, 14:30) : "+(ax.sens==="bas"?"temps maximal":"temps minimal")+" de chaque "+(k==="lignes"?"ligne":"colonne")):mIn(`${p}.${k}.seuils`,ax.seuils.join(", "),'data-mt="list" data-rerender inputmode="decimal"',"Paliers : valeur "+(ax.sens==="bas"?"maximale":"minimale")+" de chaque "+(k==="lignes"?"ligne":"colonne"))}</div>
    ${mSel(`${p}.${k}.sens`,ax.sens==="bas"?"bas":"haut",[["haut","Plus c'est haut, mieux c'est (points…) : palier = valeur minimale"],["bas","Plus c'est bas, mieux c'est (temps…) : palier = valeur maximale"]],"Sens","data-rerender")}
    ${mIn(`${p}.${k}.labels`,ax.labels.join(" ; "),'data-mt="tlist" data-rerender',"Intitulés affichés, comme sur le référentiel (facultatif, séparés par ;) — ex. < 10 ; 10 à 19 ; ≥ 20")}
    ${mSel(`${p}.${k}.cap.champ`,ax.cap&&ax.cap.champ||"",[["","— pas de time cap —"],...allFields(M,["choix"])],"Au-delà du dernier palier (time cap) : liste déroulante « exercices non faits »",'data-rerender')}
    <p class="hint" style="margin:0">Facultatif. 1re option de la liste = « terminé » (on lit le temps) ; chaque option suivante (« -0,5 exo », « -1 exo »…) ajoute une ${k==="lignes"?"ligne":"colonne"} après le palier le moins bon (ex. après 15'00+), de la moins mauvaise à la pire.</p>
    <div class="f"><span class="mlab">Cases additionnées</span><div class="mchecks">${[...opts.filter(([v])=>v!==selfPath),...tabs].map(([v,l])=>`<label><input type="checkbox" data-mgsrc="${p}.${k}" value="${esc(v)}" ${on.has(v)?"checked":""}> ${esc(l)}</label>`).join("")||'<span class="hint">Ajoutez d\'abord des cases nombre, compteur ou choix.</span>'}</div></div></div>`};
  const grid=`<div class="scroll"><table class="grille ed"><thead><tr><th class="gc">${esc(G.lignes.titre)} ↓ · ${esc(G.colonnes.titre)} →</th>${axD(G.colonnes).map(c=>`<th>${esc(gAxSlot(M,G.colonnes,c))}</th>`).join("")}</tr></thead><tbody>${axD(G.lignes).map(r=>`<tr><th>${esc(gAxSlot(M,G.lignes,r))}</th>${axD(G.colonnes).map(c=>`<td><input data-m="${p}.notes.${r}.v.${c}" data-mt="num" value="${G.notes[r].v[c]??""}" inputmode="decimal" aria-label="Note ligne ${r+1} colonne ${c+1}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  return`${axEd("lignes",G.lignes)}${axEd("colonnes",G.colonnes)}<div class="f"><span class="mlab">Notes du tableau (au croisement)</span>${grid}<p class="hint" style="margin:0">Une ligne par palier de ${esc(G.lignes.titre)}, une colonne par palier de ${esc(G.colonnes.titre)}. Un choix compte pour le dernier nombre de son texte : « Tous éléments présents (3 étoiles) » vaut 3. Pour noter l'AFL1 avec ce tableau : onglet Critères › Correction › « tableau à double entrée ».</p></div>`}
/* --- Rendu d'une séance générique --- */
function gFieldHTML(M,s,S,f,base,L,V,deg){const lockF=!L&&f.type!=="resume"&&(!PREVIEW||sbxOn())&&!CORR&&(((COACH||SBXOBS)&&!f.coach)||(!COACH&&!SBXOBS&&f.coach&&s.coachUid&&M.partage==="coach"));L=L||lockF;const v=s.valeurs[S.id][f.id],k=`${base}.${S.id}.${f.id}`,id="g-"+S.id+"-"+f.id,lab=`${esc(f.label)}${f.unite?` <span class="hint">(${esc(f.unite)})</span>`:""}`,help=f.aide?`<div class="hint">${esc(f.aide)}</div>`:"",st=V&&deg?stamp(deg):"";
  let inner;
  switch(f.type){
    case"texte_long":inner=`<label class="f">${lab}<textarea id="${id}" data-k="${k}">${esc(v)}</textarea></label>`;break;
    case"nombre":inner=`<label class="f">${lab}<input id="${id}" data-k="${k}" value="${esc(v)}" inputmode="decimal" data-rerender></label>`;break;
    case"temps":inner=obsPasOn(f,L)&&!String(v??"").trim()?`<div class="f obs-f">${f.label?`<span style="font-size:.85rem;font-weight:600;color:var(--muted)">${lab}</span>`:""}<button class="btn obs-pas${obsFinal(f)?" fin":""}" data-act="gObsPas" data-k="${k}"${obsFinal(f)?' data-fin="1"':""} aria-label="Noter le temps du chrono">${obsFinal(f)?"🏁 Arrivée":"⏱ Passage"}</button></div>`:`<label class="f">${lab}<input id="${id}" data-k="${k}" value="${esc(v)}" inputmode="numeric" placeholder="min:s" data-rerender></label>`;break;
    case"choix":if(f.ffTiles){inner=ffTiles(f,v,id,k,L);break}inner=`<label class="f">${lab}<select id="${id}" data-k="${k}" data-rerender><option value="">—</option>${(f.options||[]).map(o=>`<option ${v===o?"selected":""}>${esc(o)}</option>`).join("")}</select></label>`;break;
    case"echelle":inner=`<label class="f">${lab}<select id="${id}" data-k="${k}" data-rerender><option value="">—</option>${Array.from({length:f.max-f.min+1},(_,i)=>f.min+i).map(n=>`<option ${String(v)===String(n)?"selected":""}>${n}</option>`).join("")}</select></label>`;break;
    case"case":inner=`<label class="row" style="font-weight:600;gap:10px"><input type="checkbox" id="${id}" data-k="${k}" data-t="bool" ${v?"checked":""} style="width:22px;height:22px"> ${lab}</label>`;break;
    case"compteur":inner=`<div class="f"><span style="font-size:.85rem;font-weight:600;color:var(--muted)">${lab}</span><div class="cnt" style="width:150px"><button data-act="gCnt" data-sec="${S.id}" data-f="${f.id}" data-d="-1" ${L?"disabled":""} aria-label="Moins">−</button><span>${num(v)||0}</span><button data-act="gCnt" data-sec="${S.id}" data-f="${f.id}" data-d="1" ${L?"disabled":""} aria-label="Plus">+</button></div></div>`;break;
    case"tableau":{const rows=Array.isArray(v)?v:[];
      inner=`<div class="f"><span style="font-size:.85rem;font-weight:600;color:var(--muted)">${lab}</span><div class="gtab" style="--cols:${f.colonnes.length}">${f.colonnes.map(c=>`<span class="gth">${esc(c.label)}</span>`).join("")}<span></span>
      ${rows.map((r,ri)=>f.colonnes.map(c=>c.type==="membres"?mbCell(f,c,r,`${k}.${ri}.${c.id}`,`${id}-${ri}-${c.id}`,L):c.type==="nombre"&&Number.isFinite(c.max)&&c.max-(c.min??1)<=12?`<select id="${id}-${ri}-${c.id}" data-k="${k}.${ri}.${c.id}" data-rerender aria-label="${esc(c.label)}"><option value="">—</option>${Array.from({length:c.max-(c.min??1)+1},(_,i)=>(c.min??1)+i).map(n=>`<option ${String(r[c.id])===String(n)?"selected":""}>${n}</option>`).join("")}</select>`:c.type==="choix"?`<select id="${id}-${ri}-${c.id}" data-k="${k}.${ri}.${c.id}" aria-label="${esc(c.label)}"><option value="">—</option>${c.options.map(o=>`<option ${r[c.id]===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`:c.type==="temps"&&obsPasOn(f,L)&&!String(r[c.id]??"").trim()?`<button class="btn obs-pas small${obsFinal(c)?" fin":""}" data-act="gObsPas" data-k="${k}.${ri}.${c.id}"${obsFinal(c)?' data-fin="1"':""} aria-label="Noter le temps du chrono">${obsFinal(c)?"🏁 Arrivée":"⏱ Passage"}</button>`:`<input id="${id}-${ri}-${c.id}" data-k="${k}.${ri}.${c.id}" value="${esc(r[c.id])}" ${c.type!=="texte"?'inputmode="decimal"':""} ${c.type==="temps"?'placeholder="min:s"':""} aria-label="${esc(c.label)}">`).join("")+(L?"<span></span>":`<button class="btn ghost small" data-act="gDelRow" data-sec="${S.id}" data-f="${f.id}" data-i="${ri}" aria-label="Retirer la ligne">✕</button>`)).join("")}</div>
      ${L?"":`<button class="btn small" data-act="gAddRow" data-sec="${S.id}" data-f="${f.id}" style="justify-self:start">+ Ligne</button>`}</div>`;break}
    case"passages":{const n=gNb(M,s,f),T=(Array.isArray(v)?v:[]).slice(0,n),D=passDur(T),nextI=T.findIndex(t=>!(num(t&&t.passage)>0));
      const PS=V?gPassStamps(M,S.id+"."+f.id):{},cbv=PS.cible?gRef(M,s,PS.cible.cible):NaN,tolv=PS.cible?num(PS.cible.tolerance)||5:5,inT=D.filter(d=>!isNaN(d)&&!isNaN(cbv)&&Math.abs(d-cbv)<=tolv).length;
      const fi=isNaN(cbv)?-1:D.findIndex(d=>!isNaN(d)&&d-cbv>tolv),tileS=k=>V&&k in PS?stamp(PS[k]):"";
      const cols=`24px minmax(0,1fr)${f.noRep?" 106px":""}${f.adapt?" 44px":""}`,nrT=T.reduce((a,t)=>a+(num(t&&t.noRep)||0),0),adT=T.reduce((a,t)=>a+adCount(t&&t.adapt),0),doneT=T.filter(t=>num(t&&t.passage)>0).length;
      const runBtn=chrono.run?`<button class="btn stop" data-act="chStop">Arrêt</button>`:`<button class="btn go" data-act="chGo">${elapsed()>0?"Reprendre":"Départ"}</button>`;
      inner=`<div class="f"><span style="font-size:.85rem;font-weight:600;color:var(--muted)">${lab}</span>
      ${L||OBSBAR?"":`<div class="chrono" aria-label="Chronomètre"><span class="v" id="chrono-v">${fmtC(elapsed())}</span>${runBtn}<button class="btn rz" data-act="chReset" ${chrono.run?"disabled":""}>Réinit.</button></div>`}
      <div class="tours${L?" ro":""}">${T.map((t,i)=>{const pv=num(t&&t.passage)>0,d=D[i];let cls="pas",inn;
        if(pv)inn=`<b>${fmtP(num(t.passage))}</b><small>${isNaN(d)?"tour –":`tour ${fmtT(d)}`}${V&&!isNaN(d)&&!isNaN(cbv)?` · ${d-cbv>0?"+":""}${Math.round(d-cbv)} s`:""}</small>`;else if(i===nextI&&!L){cls+=" next";inn="Passage"}else{cls+=" empty";inn="—"}
        const ad=adCount(t&&t.adapt);
        return`<div class="tr" style="grid-template-columns:${cols}"><div class="tn">${i+1}</div><div class="st"><button class="${cls}" data-act="gPas" data-sec="${S.id}" data-f="${f.id}" data-i="${i}" ${L?"disabled":""}>${inn}</button>${V&&pv&&!isNaN(cbv)?stamp(tourDeg(d,cbv,tolv),true):""}</div>
        ${f.noRep?`<div class="cnt"><button data-act="gNr" data-sec="${S.id}" data-f="${f.id}" data-i="${i}" data-d="-1" ${L?"disabled":""} aria-label="Moins">−</button><span>${num(t&&t.noRep)||0}</span><button data-act="gNr" data-sec="${S.id}" data-f="${f.id}" data-i="${i}" data-d="1" ${L?"disabled":""} aria-label="Plus">+</button></div>`:""}
        ${f.adapt?`<button class="adp${ad?" on":""}" data-act="gAdapt" data-sec="${S.id}" data-f="${f.id}" data-i="${i}" ${L?"disabled":""} aria-label="Adaptation tour ${i+1}">✎${ad?`<span class="badge">${ad}</span>`:""}</button>`:""}</div>`}).join("")}</div>
      ${(()=>{const tl=[];
        if(!isNaN(cbv)&&V)tl.push(`<div class="tile st"><div class="k">Dans le temps</div><div class="v">${inT}<small> / ${n}</small></div>${tileS("temps")}</div>`);
        else tl.push(`<div class="tile st"><div class="k">Tours faits</div><div class="v">${doneT}<small> / ${n}</small></div>${tileS("tours")}</div>`);
        if(V&&"rythme" in PS)tl.push(`<div class="tile st"><div class="k">Rythme</div><div class="v" style="font-size:1.15rem">${doneT<n?"non terminé":fi<0?"tenu":"décroche au tour "+(fi+1)}</div>${tileS("rythme")}</div>`);
        if(f.noRep)tl.push(`<div class="tile st"><div class="k">NO REP</div><div class="v">${nrT}</div>${tileS("norep")}</div>`);
        if(f.adapt)tl.push(`<div class="tile st"><div class="k">Adaptations</div><div class="v">${adT}</div>${tileS("adapt")}</div>`);
        return tl.length>1||V?`<div class="sum" style="grid-template-columns:repeat(${tl.length>2?2:tl.length},minmax(0,1fr))">${tl.join("")}</div>`:""})()}</div>`;break}
    case"exercices":{const rows=Array.isArray(v)?v:[],th=gTheme(M,s),p=data.profil;
      inner=`<div class="f"><span class="mlab">${lab}</span>${rows.map((e,ri)=>{const kk=`${k}.${ri}`,rm=rmFor(p,e.nom);let meta="";
        if(M.rm&&e.type==="haltero"&&e.nom)meta=rm>0?`1RM ${fmtN(rm)} kg${num(e.charge)>0?` · <strong>${Math.round(num(e.charge)/rm*100)} %</strong> du 1RM`:""}`:`<span class="ko">1RM absent du profil</span>${L||COACH?"":` <button class="btn ghost small" data-act="goProfil">Ajouter</button>`}`;
        let exSt="",chSt="";if(V&&e.nom&&th&&th.has&&GRES&&GRES.R.some(x=>x.cr.calcul.type==="reperes"&&x.cr.calcul.source.champ===S.id+"."+f.id)){const c=exoCheck(e,th,p);exSt=stamp(c.ok===null?null:c.ok?4:1);if(c.ok===false)meta+=`${meta?" · ":""}<span class="ko">${esc(c.why)}</span>`}
        if(V&&e.type==="haltero"&&GRES){const ry=GRES.R.find(x=>x.cr.calcul.type==="rythme");if(ry)chSt=stamp(ry.deg)}
        return`<div class="ex"><div class="nm st">${fld(`Exercice ${ri+1}`,kk+".nom",e.nom,'placeholder="ex. Thrusters" list="dl-ex"')}${exSt}</div>
        <label class="f">Type<select id="f-${kk.replace(/\./g,"-")}-type" data-k="${kk}.type" data-rerender>${Object.entries(TYPES).map(([x,l])=>`<option value="${x}" ${e.type===x?"selected":""}>${l}</option>`).join("")}</select></label>
        ${fld(e.type==="cardio"?"Cal / m":"Répét.",kk+".reps",e.reps,'inputmode="numeric" data-rerender')}
        ${e.type==="haltero"?`<div class="st">${fld("Charge kg",kk+".charge",e.charge,'inputmode="decimal" data-rerender')}${chSt}</div>`:fld("Niveau",kk+".niveau",e.niveau||"",`placeholder="${e.type==="cardio"?"ex. damper 5":"ex. genoux au sol"}" data-rerender`)}
        ${meta||(!L&&rows.length>1)?`<div class="ex-meta">${meta}${!L&&rows.length>1?`<span class="spacer"></span><button class="btn ghost small" data-act="gDelRow" data-sec="${S.id}" data-f="${f.id}" data-i="${ri}" aria-label="Retirer l'exercice">Retirer</button>`:""}</div>`:""}</div>`}).join("")}
        ${L?"":`<button class="btn small" data-act="gAddRow" data-sec="${S.id}" data-f="${f.id}" style="justify-self:start;margin-top:8px">+ Exercice</button>`}</div>`;break}
    case"grille":inner=gGrilleHTML(M,s,f,lab);break;
    case"calcul":inner=gCalcHTML(M,s,f,lab);break;
    case"pseudo":inner=`<div class="f"><span class="mlab">${lab}</span><div class="ps-auto" id="${id}">🔒 ${v?esc(v):`<span class="hint">${f.qui==="juge"?"pseudo du coach (rempli quand il ouvre la page)":"ton pseudo (rempli automatiquement)"}</span>`}</div></div>`;break;
    case"resume":{const r=f.src||{},th=gTheme(M,s),p=data.profil,ex=(Array.isArray(gVal(s,r.exos))?gVal(s,r.exos):[]).filter(e=>e&&e.nom),n=parseInt(num(gVal(s,r.tours)))||0,prev=parseT(gVal(s,r.temps));
      const lines=ex.map(e=>{let det;if(e.type==="haltero"){const c=num(e.charge),rm=rmFor(p,e.nom);det=c>0?`${fmtN(c)} kg${rm>0?` <span class="hint">· ${Math.round(c/rm*100)} %</span>`:""}`:'<span class="ko">charge ?</span>'}
        else det=e.niveau?esc(e.niveau):'<span class="hint">niveau non précisé</span>';
        return`<li><span class="rq">${e.reps!==""&&e.reps!=null?esc(e.reps):"?"}</span><span class="mv">${esc(e.nom)}</span><span class="dt">${det}</span></li>`}).join("");
      inner=`<div class="sec-h"><h3>${esc(S.titre)}</h3><span class="spacer"></span>${th?`<span class="chip">${esc(th.label)}</span>`:""}</div>
        ${r.tours||r.temps?`<div class="rs-head">${n||"?"} tour${n>1?"s":""} <span>·</span> ${isNaN(prev)?"? ":fmtT(prev)} par tour</div>`:""}
        ${lines?`<ol class="rs">${lines}</ol>`:'<p class="hint" style="margin:0">Conçois tes exercices ci-dessus.</p>'}`;return inner}
    default:inner=`<label class="f">${lab}<input id="${id}" data-k="${k}" value="${esc(v)}"></label>`}
  const dh=DIFF&&!["resume","grille","calcul","pseudo"].includes(f.type)?diffChip(M,S,f,s):"";
  const out=`<div class="gf st${dh?" cd-on":""}">${inner}${help}${dh}${st}</div>`;
  const cl=lockF&&!COACH&&!SBXOBS&&f.coach;
  return lockF?`<fieldset class="lock${cl?" coach-lock":""}" disabled style="border:0;padding:0;margin:0;min-width:0">${out}</fieldset>`:out}
let GRES=null;
/* Où tamponner chaque critère : sur la case mesurée ; pour les temps de passage, sur la tuile de la mesure (NO REP, adaptations, rythme…). */
function gStampMap(M,res){const m={};res.R.forEach(x=>{const c=x.cr.calcul;if(!x.deg)return;let ps=[];
    if(c.type==="complet"){const sec=String(c.champs[0]||"").split(".")[0];if(sec)ps=["@"+sec]}
    else if(c.source){const f=gField(M,c.source.champ);ps=f&&f.type==="passages"?[]:[c.source.champ]}
    ps.forEach(p=>{if(!m[p]||x.deg<m[p])m[p]=x.deg})});return m}
function gPassStamps(M,path){const o={};if(!GRES)return o;GRES.R.forEach(x=>{const c=x.cr.calcul;if(!c.source||c.source.champ!==path)return;
  const k=c.type==="rythme"?"rythme":{norep:"norep",adaptations:"adapt",proportion_dans_cible:"temps",nb_hors_cible:"temps",termine:"tours",temps_total:"tours"}[c.source.mesure]||"tours";
  o[k]=o[k]?Math.min(o[k],x.deg||0)||null:x.deg;if(c.source.cible!==undefined&&!o.cible)o.cible=c.source});return o}
// Pas de coach choisi : l'observateur remplit sur le téléphone de l'élève → même chrono (2026.11.29-1)
function gSeance(s){const M=MOD,ob=!!(s&&M&&!s.valide&&!RO&&!CORR&&!PREVIEW&&!COACH&&!(carnetId&&CORRS[carnetId+"__"+s.id])&&M.partage==="coach"&&!s.coachUid&&route.name==="carnet"&&obsHasTime(M));OBSBAR=ob;
  const live=!!(s&&M&&RO&&!CORR&&!PREVIEW&&route.name==="carnet"&&LIVEP&&LIVEP===carnetId+"__"+s.id);
  if(ob&&carnetId)chBind(carnetId+"__"+s.id,s,!VUE,carnetId,s.id);
  try{const h=gSeance0(s);
    if(live){const c=(s.valeurs&&s.valeurs.obsChrono)||(CXF&&CXF.chronos||[]).find(x=>x.id===LIVEP)||null;
      return h.replace('<section class="hero">',`<section class="card live-b"><div class="row" style="gap:8px"><span class="live-dot" aria-hidden="true"></span><strong>En direct</strong><span class="hint" style="flex:1;min-width:160px">Ce que l'observateur saisit s'affiche ici au fur et à mesure.</span><button class="btn small" data-act="cxLiveBack">← Correction</button></div></section><section class="hero">`).replace("<!--OBSBAR-->",obsHasTime(M)?chronoLive(c):"")}
    return ob?h.replace("<!--OBSBAR-->",chronoBar(true)+(chrono.run||elapsed()>0?"":`<p class="hint" style="margin:-4px 0 0">⏱️ Observateur : lance le chrono en même temps que le chrono général (−1 / +1 pour te recaler), puis touche « Passage » dans chaque case de temps. Si tu quittes la page, il continue de tourner.</p>`)):h}finally{OBSBAR=false}}
function gSeance0(s){if(!s){cur=null;return gListe()}const M=MOD,w=PW(M);gEnsure(M,s);gAutoPseudo(M,s);gAutoVersion(M,s);const i0=data.seances.indexOf(s),base=`seances.${i0}.valeurs`;
  const cdoc=!PREVIEW&&!VUE&&carnetId&&CORRS[carnetId+"__"+s.id]||null,eleveC=(!RO||LOCK)&&!COACH&&!CORR&&cdoc,profC=RO&&!LOCK&&!COACH&&!CORR&&!!suivi&&cdoc;
  /* 2026.12.07-1 : la correction s'applique d'office (note recalculée) ; « Revoir ma version » montre la page d'origine */
  let raw=null;if((eleveC||profC)&&CVIEW!==s.id){raw=s;s=corrApply(s,cdoc);gEnsure(M,s);s.valide=true}
  DIFF=CORR?{orig:CORR.orig,who:"prof"}:raw?{orig:raw,who:profC?"prof":"eleve",coachLogin:raw.coachLogin}:null;
  const V=!!s.valide||!!CORR,L=CORR?false:(V||RO||!!raw);
  const res=gCorrect(M,s,data.profil),sm=gStampMap(M,res),th=M.themes.find(t=>t.id===s.theme);GRES=V?res:null;
  const auto=M.criteres.filter(c=>c.calcul.type==="autoeval");
  let no=0;const secs=verSections(M,s).map(S=>[S,M.sections.indexOf(S)]).map(([S,si])=>S.champs.length&&S.champs.every(f=>f.type==="resume")?`<section class="card resume" id="gsec-${si}">${S.champs.map(f=>gFieldHTML(M,s,S,f,base,L,V)).join("")}</section>`:`<section class="card sec" id="gsec-${si}"><div class="sec-h"><span class="num">${++no}</span><h3>${esc(S.titre)}</h3>${V&&sm["@"+S.id]?`<span class="spacer"></span>${stamp(sm["@"+S.id])}`:""}</div>
    ${S.consigne?`<p class="hint" style="margin:-4px 0 10px">${esc(S.consigne)}</p>`:""}<div class="stack" style="gap:12px">${S.champs.map(f=>gFieldHTML(M,s,S,f,base,L,V,sm[S.id+"."+f.id])).join("")}</div></section>`).join("");
  if(M.gabarit)no=1;
  const ae=auto.length?`<section class="card sec"><div class="sec-h"><span class="num">${no+1}</span><h3>Je m'autoévalue</h3></div><p class="hint" style="margin:-4px 0 10px">Touche un niveau pour lire ses critères.</p>
    <div class="stack" style="gap:12px">${auto.map(c=>`<div class="ae"><div class="row"><strong>${esc(c.afl)} · ${esc(c.label)}</strong>${V?`<span class="spacer"></span>${stamp(s.autoeval[c.id]||null)}`:""}</div><div class="lvls">${[1,2,3,4].map(d=>`<button class="lvl d${d}${s.autoeval[c.id]===d?" on":""}" data-act="gLvl" data-c="${c.id}" data-d="${d}"><b>D${d}</b><span>${esc((c.descripteurs[d-1]||"").slice(0,38))}${(c.descripteurs[d-1]||"").length>38?"…":""}</span></button>`).join("")}</div>${DIFF&&((DIFF.orig.autoeval||{})[c.id]||null)!==(s.autoeval[c.id]||null)?`<div class="cdiff"><span class="cd-who">${DIFF.who==="prof"?(carnetDoc&&carnetDoc.groupe?"👥 Groupe":"👤 Élève"):"👤 Toi"}</span> ${(DIFF.orig.autoeval||{})[c.id]?"D"+DIFF.orig.autoeval[c.id]:"rien"} <span class="cd-ar">→</span> <b>Prof : ${s.autoeval[c.id]?"D"+s.autoeval[c.id]:"rien"}</b></div>`:""}</div>`).join("")}</div></section>`:"";
  const html=`<div class="stack seance" style="--th:var(--accent)">
  ${CORR?"":PREVIEW||(M.pages==="cycle"&&(!RO||LOCK))?"":`<div class="row"><button class="btn ghost small" data-act="back">← ${RO&&!LOCK?w.many[0].toUpperCase()+w.many.slice(1):w.mes}</button><span class="spacer"></span>${L?"":`<button class="btn danger small" data-act="delSeance">Supprimer</button>`}</div>`}
  ${CORR?corrTopCard(M,s):RO&&!PREVIEW&&suivi&&route.name==="carnet"?corrStartCard(s,w):eleveC?corrEleveCard(s,cdoc,w,!!raw):""}
  ${M.partage==="coach"&&(!PREVIEW||sbxOn())&&!COACH&&M.sections.some(S=>S.champs.some(f=>f.coach))?vCoachBox(s,L||!!CORR||PREVIEW):""}
  <section class="hero"><div class="hero-top"><span class="eyebrow">${esc(M.ca||"")} · ${M.pages==="cycle"?"Page du cycle":w.One+" "+(i0+1)}${s.epreuve?" · Épreuve":""}</span><span class="spacer"></span>${L||CORR?`<span class="lock-chip">${CORR?"✏️ Correction":raw?"📝 Corrigée":V?"🔒 Validée":"En cours"}</span>`:`<label class="hero-date"><span class="sr">Date</span><input type="date" id="g-date" data-k="seances.${i0}.date" value="${esc(s.date)}"></label>`}</div>
    <div class="hero-main"><div><h2 class="hero-t" style="font-size:2.1rem">${esc(M.titre)}</h2><div class="hero-sub">${th?`<strong>${esc(th.label)}</strong> · ${esc(th.desc||"")}${th.reps?`<br>${th.reps[0]}–${th.reps[1]} répétitions`:""}${th.pct?` · haltéro ${th.pct[0]}–${th.pct[1]} % du 1RM`:""}`:esc(M.description||"")}</div></div>${V&&!noteOffPour(s)?gRing(res):""}</div>${V&&!noteOffPour(s)?afl1TipsHTML(res,true):""}
    ${M.themes.length&&!L&&!CORR?`<div class="pills" style="grid-template-columns:repeat(${Math.min(3,M.themes.length)},minmax(0,1fr))">${M.themes.map(t=>`<label title="${esc(t.desc)}"><input type="radio" name="gth" data-k="seances.${i0}.theme" data-rerender value="${t.id}" ${s.theme===t.id?"checked":""}>${esc(t.label)}</label>`).join("")}</div>`:""}
    ${L||CORR||M.pages!=="seance"?"":`<label class="hero-ep"><input type="checkbox" id="g-ep" data-k="seances.${i0}.epreuve" data-t="bool" data-rerender ${s.epreuve?"checked":""}> Séance d'épreuve</label>`}${isGroupe()?`<div class="hint" style="color:#cfd6dc;margin-top:6px">👥 Page partagée avec ${esc((carnetDoc.logins||[]).filter(l=>l!==me.login).join(", "))}</div>`:""}</section>
  ${M.versions?verBar(M,s,PREVIEW&&!L):""}<!--OBSBAR--><fieldset class="lock" ${L?"disabled":""}><legend class="sr">Séance</legend><div class="stack">${M.gabarit?ffHTML(M,s,base,()=>L,V,sm):secs}${ae}</div></fieldset>${gDatalist(M,s)}
  ${V?(noteOffPour(s)?`<section class="card"><p class="hint" style="margin:0">📊 Ton enseignant a désactivé la note pour cette leçon. Ta page est bien enregistrée.</p></section>`:gCorrHTML(M,res)):""}
  ${CORR?corrBar(M,s):raw?"":PREVIEW?`<div class="valid-bar"><button class="btn big" data-act="gTest">${V?"Revenir en saisie":"🧪 Tester la correction"}</button></div>`:V?(RO&&!LOCK?`<div class="valid-bar"><button class="btn big" data-act="unlock">🔓 Déverrouiller la ${w.one} pour l'élève</button></div>`:""):LOCK?vLockMsg():RO?`<p class="hint" style="text-align:center">${w.One} pas encore validée par l'élève.</p>`:`<div class="valid-bar"><button class="btn big go-valid" data-act="gValidate"><span>🏁 ${w.val}</span><small>La ${w.one} ne pourra plus être modifiée${isGroupe()?" (pour tout le groupe)":""}</small></button></div>`}</div>`;DIFF=null;return html}
/* Après validation : cadrer l'écran sur le détail de la note (« Ma correction »), pour tous les carnets et fiches. */
function goCorr(){const f=()=>{const el=document.getElementById("corr");if(!el){window.scrollTo({top:0,behavior:"smooth"});return}const hd=document.querySelector(".topbar,header");const off=hd&&getComputedStyle(hd).position.match(/fixed|sticky/)?hd.getBoundingClientRect().height+8:8;window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+window.scrollY-off),behavior:"smooth"})};requestAnimationFrame(()=>requestAnimationFrame(f))}
function gRing(res){const ok=res.complete,v=ok?res.tot:res.n1,max=ok?20:res.max1,f=Math.max(0,Math.min(1,v/max)),R=34,Lg=2*Math.PI*R;
  return`<div class="ring"><svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true"><circle cx="42" cy="42" r="${R}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="8"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(Lg*f).toFixed(1)} ${Lg.toFixed(1)}" transform="rotate(-90 42 42)"/></svg><div class="ring-v"><b>${fmtN(v)}</b><small>/ ${max}</small></div><div class="ring-m">${f>=.8?"Séance au top !":f>=.6?"Belle séance":f>=.4?"Ça progresse":"On ajuste et on repart"}</div></div>`}
/* Conseils AFL1 écrits par le prof (un par degré) : affichés à côté de la note AFL1 une fois la séance validée. */
function afl1Tips(res){return(res&&res.R||[]).filter(x=>x.cr.afl==="AFL1"&&x.deg&&x.cr.conseils&&String(x.cr.conseils[x.deg-1]||"").trim()).map(x=>({l:x.cr.label,t:String(x.cr.conseils[x.deg-1]).trim(),d:x.deg}))}
function afl1TipsHTML(res,hero){const L=afl1Tips(res);if(!L.length)return"";const one=L.length===1;
  return`<div class="afl1-tips${hero?" hero-tips":""}"><div class="at-h">💡 ${one?"Mon conseil":"Mes conseils"} · AFL1 ${fmtN(res.n1)} / ${res.max1}</div>${L.map(c=>`<div class="at-i">${one?"":`<b>${esc(c.l)} :</b> `}${esc(c.t)}</div>`).join("")}</div>`}
function gCorrHTML(M,res){let dom="";const rows=res.R.slice().sort((a,b)=>a.cr.afl.localeCompare(b.cr.afl)).map(x=>{const h=x.cr.afl!==dom?`<div class="dom">${x.cr.afl}</div>`:"";dom=x.cr.afl;
    return h+`<div class="crit">${stamp(x.deg)}<div><div class="t">${esc(x.cr.label)}</div><div class="m">${x.deg?esc(x.cr.descripteurs[x.deg-1]||""):"À compléter"}</div><div class="hint" style="font-size:.78rem;margin-top:2px">${esc(gCalcText(M,x.cr))}</div></div><div class="rx">${x.cr.afl==="AFL1"&&x.deg?(x.vmax!==undefined?fmtN(x.val)+" / "+fmtN(x.vmax):fmtN(x.cr.points[x.deg-1])+" pt"):""}</div></div>`}).join("");
  return`<section class="card corr" id="corr"><div class="sec-h"><h2>Ma correction</h2><span class="hint">Référentiel ${esc(M.ca||"")}</span></div>
  <div class="score"><div class="tile"><div class="k">AFL1</div><div class="v">${fmtN(res.n1)}<small> / ${res.max1}</small></div></div>
  <div class="tile"><div class="k">AFL2 + AFL3</div><div class="v">${fmtN(res.a2.p+res.a3.p)}<small> / 8</small></div></div>
  <div class="tile tot"><div class="k">Note</div><div class="v">${res.complete?fmtN(res.tot):"–"}<small> / 20</small></div></div></div>${afl1TipsHTML(res)}
  <div style="margin-top:4px">${rows}</div><div class="legend" style="margin-top:10px">${[1,2,3,4].map(d=>`<span>${stamp(d,true)} D${d}</span>`).join("")}</div></section>`}
function newPage(){const last=data.seances[data.seances.length-1];const n={id:uid(),ordre:Date.now(),date:today(),valide:false,epreuve:false,theme:last?last.theme:(MOD.themes[0]&&MOD.themes[0].id)||"",valeurs:{},autoeval:{}};
  const rep2=last&&MOD.pages==="seance"?MOD.sections.filter(S=>S.reprise&&last.valeurs&&last.valeurs[S.id]):[];rep2.forEach(S=>n.valeurs[S.id]=clone(last.valeurs[S.id]));
  gEnsure(MOD,n);data.seances.push(n);cur=n.id;save();return rep2}
function gListe(){if(MOD.pages==="cycle"&&data.seances.length&&!RO){cur=data.seances[0].id;return gSeance(curS())}const w=PW(MOD);const items=data.seances.map((s,i)=>{let right=`<span class="chip">En cours</span>`,col="var(--line)";
    const cd=carnetId&&CORRS[carnetId+"__"+s.id],se=cd?sEff(s):s;
    if(s.valide||cd){const r=gCorrect(MOD,se,data.profil);const f=r.complete?r.tot/20:r.n1/r.max1,d=f>=.8?4:f>=.6?3:f>=.4?2:1;col=`var(--d${d})`;right=`<div class="big">${r.complete?fmtN(r.tot):fmtN(r.n1)}<small>${r.complete?"/ 20":"/ "+r.max1+" (AFL1)"}</small></div>`}
    return`<button class="s-item" data-open="${s.id}" style="border-left-color:${col}"><div><div class="row"><strong>${w.One} ${i+1}</strong>${s.valide?" 🔒":""}${cd?`<span class="chip corr-chip">${RO?(cd.envoye?"📤 Corrigée":"✏️ Brouillon"):"📝 Corrigée"}</span>`:""}${s.epreuve?'<span class="chip" style="border-color:var(--accent);color:var(--accent)">Épreuve</span>':""}</div><div class="hint">${fmtDate(s.date)}</div></div>${right}</button>`}).reverse().join("");
  return`<div class="stack"><div class="row"><h2>${RO?w.many[0].toUpperCase()+w.many.slice(1):w.mes}</h2><span class="spacer"></span>${RO||MOD.pages==="cycle"?"":`<button class="btn primary" data-act="gNew">${w.nouv}</button>`}</div>
  ${isGroupe()?`<p class="hint" style="margin:-6px 0 0">Pages partagées avec ${esc((carnetDoc.logins||[]).filter(l=>l!==me.login).join(", ")||"ton groupe")}.</p>`:""}
  ${items?`<div class="list-s">${items}</div>`:`<div class="card"><p style="margin:0">Aucune ${w.one} pour l'instant.</p></div>`}</div>`}
function gBilan(){const V=data.seances.map((s,i)=>{const e=sEff(s);return e.valide?{s,i,r:gCorrect(MOD,e,data.profil)}:null}).filter(Boolean);
  const ep=V.filter(x=>x.s.epreuve),last=ep.length?ep[ep.length-1]:V[V.length-1],a3p=carnetDoc&&carnetDoc.afl3Prof;
  const heat=V.length?`<div class="scroll"><table class="heat"><thead><tr><th>Critère</th>${V.map(x=>`<th>S${x.i+1}</th>`).join("")}</tr></thead><tbody>${MOD.criteres.map(c=>`<tr><td>${esc(c.afl)} · ${esc(c.label)}</td>${V.map(x=>`<td>${stamp(x.r.R.find(y=>y.cr.id===c.id).deg,true)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:"";
  return`<div class="stack"><h2>${RO&&!LOCK?"Bilan de l'élève":"Mon bilan"}</h2>
  <section class="card"><div class="score"><div class="tile"><div class="k">AFL1 ${last&&last.s.epreuve?"· épreuve":"· dernière"}</div><div class="v">${last?fmtN(last.r.n1):"–"}<small> / ${last?last.r.max1:12}</small></div></div>
  <div class="tile"><div class="k">Note ${last&&last.s.epreuve?"d'épreuve":"dernière séance"}</div><div class="v">${last&&last.r.complete?fmtN(last.r.tot):"–"}<small> / 20</small></div></div>
  <div class="tile"><div class="k">Séances validées</div><div class="v">${V.length}</div></div></div>
  <p class="hint" style="margin:8px 0 0">${a3p?`AFL3 fixé par l'enseignant : <strong>D${a3p}</strong>.`:"L'AFL3 définitif est fixé par l'enseignant."}</p></section>
  ${heat?`<section class="card"><div class="sec-h"><h3>Degrés séance par séance</h3></div>${heat}</section>`:""}</div>`}
function gProfil(){const p=data.profil;
  return`<div class="stack">${vGroupeCard()}<fieldset class="lock" ${RO?"disabled":""}><legend class="sr">Profil</legend><div class="stack">
  <section class="card"><div class="sec-h"><h2>${RO?"Profil de l'élève":"Mon profil"}</h2><span class="spacer"></span><span class="chip">${esc(RO?(carnetDoc&&carnetDoc._login)||"":me.login||"")}</span></div>
    <label class="f">Mon projet : ce que je veux développer<textarea id="g-projet" data-k="profil.projet">${esc(p.projet||"")}</textarea></label></section>
  ${MOD&&MOD.rm?`<section class="card"><div class="sec-h"><h2>Mes 1RM</h2><span class="hint">Charge maximale sur 1 répétition</span></div>
    <div class="stack" style="gap:8px">${(p.rms||[]).map((r,i)=>`<div class="rm">${fld(i?"":"Exercice",`profil.rms.${i}.nom`,r.nom,'placeholder="ex. Back squat" list="dl-ex"')}${fld(i?"":"1RM (kg)",`profil.rms.${i}.kg`,r.kg,'inputmode="decimal"')}${RO?"<span></span>":`<button class="btn ghost small" data-act="delRm" data-i="${i}" aria-label="Retirer ce 1RM">Retirer</button>`}</div>`).join("")}</div>
    ${RO?"":`<div class="row" style="margin-top:10px"><button class="btn small" data-act="addRm">+ Ajouter un 1RM</button></div>`}
    <p class="hint" style="margin:8px 0 0">L'appli s'en sert pour calculer le % de charge de tes exercices d'haltérophilie. Écris le nom de l'exercice comme dans ta séance.</p></section>`:""}
  <section class="card"><div class="sec-h"><h2>Répartition AFL2 / AFL3</h2></div>
    <div class="rep-opts">${Object.entries(REPART).map(([k,[a,b]])=>`<label class="rep-opt"><input type="radio" name="grep" data-k="profil.repartition" data-rerender value="${k}" ${p.repartition===k?"checked":""}><span>${a} / ${b}</span>AFL2 / AFL3</label>`).join("")}</div></section></div></fieldset>${MOD?gDatalist(MOD):""}</div>`}
function gModalPas(sec,fid,i){const s=curS(),t=s.valeurs[sec][fid][i],el=elapsed();
  openModal(`<h3>Tour ${i+1} · temps de passage</h3><input id="m-pas" class="big-in" inputmode="decimal" value="${num(t.passage)>0?esc(fmtP(num(t.passage))):""}" placeholder="1:30,0"><div class="err" id="m-err"></div>
  <div class="grid2"><button class="btn primary" data-mact="gSavePas">Enregistrer</button>${el>0?`<button class="btn" data-mact="gTakePas">Prendre le chrono (${fmtC(el)})</button>`:`<button class="btn" data-mact="close">Annuler</button>`}</div>
  ${num(t.passage)>0?`<button class="btn danger small" data-mact="gClearPas">Effacer ce temps</button>`:""}`,{type:"gpas",sec,fid,i})}
function gModalLvl(cid,d){const c=MOD.criteres.find(x=>x.id===cid),s=curS();
  openModal(`<h3>${esc(c.afl)} · ${esc(c.label)}</h3><div class="lvls">${[1,2,3,4].map(x=>`<button class="lvl d${x}${x===d?" on":""}" data-mact="gLvlTab" data-c="${cid}" data-d="${x}"><b>D${x}</b></button>`).join("")}</div>
  <p style="margin:0">${esc(c.descripteurs[d-1]||"")}</p>
  <div class="grid2"><button class="btn primary" data-mact="gPickLvl" data-c="${cid}" data-d="${d}">${s.autoeval[cid]===d?"Niveau choisi ✓":"Je choisis D"+d}</button><button class="btn" data-mact="close">Fermer</button></div>`,{type:"glvl"})}

/* --- Activités : chargement des modèles --- */
async function loadActs(classeDoc){const ids=(classeDoc&&classeDoc.activites)||[];
  const ms=await Promise.all(ids.map(id=>fb.getModele(id).catch(e=>{console.warn(e);return null})));
  return ids.map((id,k)=>{const m=ms[k];return m&&m.modele?{id,titre:m.modele.titre,ca:m.modele.ca,desc:m.modele.description,doc:m}:null}).filter(Boolean)}
async function openCarnetModele(act){RETRY=()=>openCarnetModele(act);go("loading",{msg:"Ouverture du carnet…"});
  const pCl=me.role==="eleve"&&!VUE?fb.getClasse(me.classeId).catch(e=>{console.warn(e);return null}):Promise.resolve(null);
  try{if(act===CA5_ID){const r=await ca5Modele(me.profId);MODDOC=r.doc;MOD=r.M}
    else{const md=actsList.find(a=>a.id===act)||{doc:await fb.getModele(act)};if(!md.doc)throw{code:"not-found"};MODDOC=md.doc;MOD=normModele(md.doc.modele||md.doc.brouillon)}
    activite=act;RO=false;LOCK=false;PREVIEW=false;MODBASE=MOD;let c;
    if(VUE){carnetId="apercu";c={id:"apercu",eleveUid:me.uid,profId:me.profId,classeId:me.classeId,activite:act,profil:blankProfil()};setCarnetData(c,[]);view="seances";cur=null;syncState="ok";if(MOD.pages==="cycle"){newPage();cur=data.seances[0].id}go("carnet");toast("Vue élève : tu peux tout essayer, rien n'est enregistré");return}
    if(MOD.partage==="groupe"){c=await fb.findGroupeCarnet(me.uid,act);if(!c){carnetId=null;carnetDoc={sansGroupe:true};data={profil:blankProfil(),seances:[]};view="seances";cur=null;go("carnet");return}MOD=modFor(MODBASE,me.uid);carnetId=c.id}
    else{carnetId=`${me.uid}_${act}`;c=await fb.getCarnet(carnetId).catch(e=>{if(e&&e.code==="permission-denied")return null;throw e});
      if(!c){const b={eleveUid:me.uid,profId:me.profId,classeId:me.classeId,activite:act,profil:blankProfil()};await fb.createCarnet(carnetId,b);c={id:carnetId,...b}}}
    const[cl,ss,crs]=await Promise.all([pCl,seancesSur(carnetId),fb.listCorrectionsEleve(me.uid,carnetId).catch(e=>{console.warn(e);return[]})]);
    if(me.role==="eleve"){if(cl)eleveClasse=cl;
      // 2026.11.28-8 : carnet verrouillé par le prof (ou hors leçon) : lecture seule
      if(eleveClasse&&!carnetOuvert(eleveClasse,act)){LOCK=carnetAcces(eleveClasse,act);RO=true}}
    CORRS={};CVIEW=null;crs.forEach(x=>CORRS[x.id]=x);
    setCarnetData(c,ss);view="seances";cur=null;syncState="ok";
    if(MOD.pages==="cycle"){if(!data.seances.length)newPage();cur=data.seances[0].id}
    go("carnet")}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}

const vLockMsg=()=>`<p class="hint" style="text-align:center">🔒 ${LOCK==="lecon"?"Tu pourras compléter ton carnet pendant la leçon.":"Ton enseignant a verrouillé ce carnet."}</p>`;
const vLockBand=()=>`<div class="lock-band" role="status">🔒 <span>${LOCK==="lecon"?"<b>Carnet en lecture seule</b> : il se remplit pendant les leçons.":"<b>Carnet verrouillé</b> par ton enseignant : tu peux le consulter mais plus le modifier."}</span></div>`;
/* --- Suivi prof (activité générique) --- */
function gRowStats(r){if(!r.c)return null;const d={profil:{repartition:"4-4",...(r.c.profil||{})},seances:r.ss.slice().sort((a,b)=>(a.ordre||0)-(b.ordre||0)).map(x=>CORRS[r.c.id+"__"+x.id]?corrApply(x,CORRS[r.c.id+"__"+x.id]):x)};
  const V=d.seances.filter(s=>s.valide),exP=examPage(d.seances),ep=exP?[exP]:V.filter(s=>s.epreuve),last=exP!==undefined?exP:ep.length?ep[ep.length-1]:V[V.length-1];
  const M=modFor(MODBASE||MOD,r.e.id);d.seances.forEach(x=>gEnsure(M,x));const a3d=degOf(r.e.id,"AFL3",r.c),d2=degOf(r.e.id,"AFL2",r.c);
  const res=last?gCorrect(M,last,d.profil):null,m3=REPART[d.profil.repartition||"4-4"][1],a3=a3d?m3*a3d/4:null;
  const nc=r.ss.filter(x=>CORRS[r.c.id+"__"+x.id]).length;
  const m2=REPART[d.profil.repartition||"4-4"][0],c1=res?res.n1:null,c2=d2?m2*d2/4:(res?res.a2.p:null);
  /* 2026.11.30-12 : le degré choisi par le prof compte toujours. Si un QCM existe pour l'AFL mais n'est pas encore fait
     (ni note tapée), on garde la note du carnet / du degré au lieu de bloquer le Total. */
  const qx=(x,fb)=>{if(!x)return null;if(x.val!==null&&x.val!==undefined)return x;const f=fb===undefined?null:fb;return{...x,auto:f,val:f}};
  const q={AFL1:qx(qsAfl(r.e.id,"AFL1",res?res.max1:((M.bareme&&M.bareme.afl1&&M.bareme.afl1.max)||12),c1),c1),AFL2:qx(qsAfl(r.e.id,"AFL2",m2,c2),c2),AFL3:qx(qsAfl(r.e.id,"AFL3",m3,a3),a3)};
  const v1=q.AFL1?q.AFL1.val:c1,v2=q.AFL2?q.AFL2.val:c2,v3=q.AFL3?q.AFL3.val:a3;
  const tot=[v1,v2,v3].some(x=>x===null||x===undefined)?null:Math.round((v1+v2+v3)*10)/10;
  return{nv:V.length,n:d.seances.length,res,ep:!!ep.length,absExam:exP===null,m3,a3,tot,ae3:res&&res.a3.d,nc,q,m2,d2,v1,v2,enCours:d.seances.some(x=>!x.valide)}}
function qsCell(e,S,afl){const P=afl==="AFL1"?((MOD.bareme&&MOD.bareme.afl1&&MOD.bareme.afl1.max)||12):4,x=S&&S.q?S.q[afl]:qsAfl(e.id,afl,P,null);if(!x)return`<td class="n">–</td>`;
  return`<td class="noclk n"><input data-qsn="${e.id}|${afl}" value="${x.manuel===null?"":fmtN(x.manuel)}" placeholder="${x.auto===null?"–":fmtN(x.auto)}" inputmode="decimal" style="width:58px" aria-label="${afl} retenu"><div class="hint">/ ${fmtN(x.P)} · 📝 ${x.n}/${x.tot}</div></td>`}
/* ===================== Évaluation en direct (2026.11.30-2) =====================
   Liste simple des élèves : AFL1 = calcul automatique des fiches des élèves (mis à jour en direct),
   AFL2 et AFL3 = degré choisi par le prof (D1→D4, toucher à nouveau pour effacer). */
let EV=null;
function evPrep(ss){return ss.map(x=>{if(suivi.act===CA5_ID)ca5Convert(x);gEnsure(MOD,x);return x})}
function evRender(){clearTimeout(EV&&EV.t);if(!EV)return;EV.t=setTimeout(()=>{if(route.name!=="evalDirect"||!$("#modal").hidden)return;rerenderKeep()},300)}
function evStop(){if(!EV)return;try{EV.unC&&EV.unC()}catch(e){}Object.values(EV.unS).forEach(u=>{try{u()}catch(e){}});clearTimeout(EV.t);EV=null}
function openEval(){if(!suivi||!MOD)return;evStop();EV={unS:{},t:null};
  const watchS=c=>{if(EV.unS[c.id])return;EV.unS[c.id]=fb.watchSeances(c.id,ss=>{const r=suivi.rows.find(x=>x.c&&x.c.id===c.id);if(r){r.ss=evPrep(ss);evRender()}})};
  suivi.rows.forEach(r=>{if(r.c)watchS(r.c)});
  EV.unC=fb.watchCarnets(me.uid,classe.id,suivi.act,cs=>{if(!EV)return;cs.forEach(c=>{suivi.rows.forEach(r=>{if(c.eleveUid===r.e.id||(c.membres||[]).includes(r.e.id)){r.c=c;if(!r.ss)r.ss=[]}});watchS(c)});evRender()});
  go("evalDirect")}
/* 2026.11.30-8 : boutons de degré partagés (évaluation en direct + tableau des carnets). « auto » = degré que l'élève s'est donné dans son carnet. */
function evBtns(i,afl,cur,auto){return[1,2,3,4].map(d=>`<button class="lvl d${d}${cur===d?" on":""}${auto===d?" au":""}" data-act="evD" data-i="${i}" data-afl="${afl}" data-d="${d}" aria-pressed="${cur===d}"${auto===d?` title="Autoévaluation de l'élève : D${d}"`:""}><b>D${d}</b>${auto===d?'<span class="au-t">auto</span>':""}</button>`).join("")}
function gEvalDirect(){const rep=getReperes(classe.id),m1=(MOD.bareme&&MOD.bareme.afl1&&MOD.bareme.afl1.max)||12;
  const btns=evBtns;
  let n2=0,n3=0;
  const rows=suivi.rows.map((r,i)=>{const S=gRowStats(r),uid=r.e.id,d2=degOf(uid,"AFL2",r.c),d3=degOf(uid,"AFL3",r.c),rp=REPART[(r.c&&r.c.profil&&r.c.profil.repartition)||"4-4"],m2=S?S.m2:rp[0],m3=S?S.m3:rp[1];
    if(d2)n2++;if(d3)n3++;
    const v1=S?S.v1:null,max1=S&&S.res?S.res.max1||m1:m1;
    const a1=!r.c?`<span class="hint">Carnet pas ouvert</span>`:v1===null||v1===undefined?`<span class="hint">${S&&S.absExam?"🎓 Pas de page le jour de l'examen":S&&S.enCours?"✍️ fiche en cours":"Aucune fiche validée"}</span>`
      :`<b>${fmtN(v1)}</b><span class="hint"> / ${fmtN(max1)}${S.ep?(EXAMD?" 🎓":" ★"):""}${S.enCours?" · ✍️":""}</span>`;
    return`<div class="ev-row"><div class="ev-who"><b>N°${r.e.numero}${rep[uid]?` · ${esc(rep[uid])}`:""}</b><small><code>${esc(r.e.login)}</code></small></div>
      <div class="ev-a1"><small>AFL1 · fiches</small><div>${a1}</div></div>
      <div class="ev-afl"><small>AFL2 · ${d2?`${fmtN(m2*d2/4)} / ${m2}`:`/ ${m2}`}</small><div class="lvls">${btns(i,"AFL2",d2,S&&S.res?S.res.a2.d:null)}</div></div>
      <div class="ev-afl"><small>AFL3 · ${d3?`${fmtN(m3*d3/4)} / ${m3}`:`/ ${m3}`}</small><div class="lvls">${btns(i,"AFL3",d3,S&&S.res?S.res.a3.d:null)}</div></div>
      <div class="ev-tot"><small>Total</small><b>${S&&S.tot!==null?fmtN(S.tot):"–"}</b></div></div>`}).join("");
  const N=suivi.rows.length;
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="evBack">← Tableau des carnets</button><span class="spacer"></span><span class="live-dot" aria-hidden="true"></span><strong>En direct</strong></div>
  <div class="class-hero"><span class="eyebrow">${esc(MOD.ca||"")} · ${esc(classe.nom)}</span><h2>Évaluation · ${esc(MOD.titre)}</h2></div>
  <section class="card">${EXAMD?`<p style="margin:0 0 10px;padding:8px 12px;border-radius:10px;background:#ecfdf5;font-weight:600">🎓 Examen : AFL1 = page du ${esc(examJour(EXAMD))} de chaque élève.</p>`:""}<p class="hint" style="margin:0 0 10px"><b>AFL1</b> : note calculée à partir des fiches des élèves (${EXAMD?"🎓 page du jour de l'examen":"★ séance d'épreuve"}, ✍️ fiche en cours), mise à jour en direct. <b>AFL2</b> et <b>AFL3</b> : votre évaluation, touchez le degré (touchez-le à nouveau pour l'effacer). Enregistré aussitôt · AFL2 ${n2}/${N} · AFL3 ${n3}/${N}.</p>
  ${N?`<div class="ev-list">${rows}</div>`:`<p class="hint">Aucun élève dans cette classe.</p>`}</section></div>`}
function qsBox(e,S,afl){const P=afl==="AFL1"?((MOD.bareme&&MOD.bareme.afl1&&MOD.bareme.afl1.max)||12):4,x=S&&S.q?S.q[afl]:qsAfl(e.id,afl,P,null);if(!x)return"";
  return`<label class="cr-qs"><span>📝 ${afl} retenu</span><input data-qsn="${e.id}|${afl}" value="${x.manuel===null?"":fmtN(x.manuel)}" placeholder="${x.auto===null?"–":fmtN(x.auto)}" inputmode="decimal" aria-label="${afl} retenu"><em>/ ${fmtN(x.P)} · QCM ${x.n}/${x.tot}</em></label>`}
/* 2026.11.30-12 : « Tous les carnets » — un dossier par date de séance ; toucher un élève ouvre directement la correction de cette page. */
function gDateFolders(){const rep=getReperes(classe.id),byD={};
  suivi.rows.forEach((r,i)=>{if(!r.c)return;const ss=r.ss.slice().sort((a,b)=>(a.ordre||0)-(b.ordre||0)),parD={};ss.forEach((x,k)=>{const d=x.date||"";(parD[d]=parD[d]||[]).push({r,i,x,page:k+1})});
    Object.entries(parD).forEach(([d,L])=>{const C=x=>CORRS[r.c.id+"__"+x.id];const b=L.length>1?bestPage(L.map(y=>y.x),C):L[0].x,it=L.find(y=>y.x===b);it.autres=L.length-1;(byD[d]=byD[d]||[]).push(it)})});
  const dates=Object.keys(byD).sort((x,y)=>(y||"0").localeCompare(x||"0"));if(!dates.length)return"";
  const jour=d=>{if(!d)return"Sans date";const t=new Date(d+"T12:00:00");return isNaN(t)?fmtDate(d):t.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})};
  return`<section class="card"><div class="sec-h"><h3>📁 Pages par séance</h3><span class="hint">Touchez un élève pour corriger sa page</span></div><div class="cx-doss">${dates.map((d,di)=>{
    const G=byD[d].sort((a,b)=>(a.r.e.numero||0)-(b.r.e.numero||0));let nc=0,nv=0;
    const lis=G.map(({r,i,x,page,autres})=>{const C=CORRS[r.c.id+"__"+x.id],w=C?corrApply(x,C):x;let n="–",inc="";
      try{const M=modFor(MODBASE||MOD,r.e.id);gEnsure(M,w);const R=w.valide?gCorrect(M,w,{repartition:"4-4",...(r.c.profil||{})}):null;if(R){const d2=degOf(r.e.id,"AFL2",r.c),d3=degOf(r.e.id,"AFL3",r.c);/* 2026.12.07-4 : vos degrés AFL2 / AFL3 comptent */
        n=fmtN(Math.round((R.n1+(d2?R.rep[0]*d2/4:R.a2.p)+(d3?R.rep[1]*d3/4:R.a3.p))*10)/10);inc=gNoteInc(R,{AFL2:!!d2,AFL3:!!d3})}}catch(e){}
      if(C)nc++;if(x.valide)nv++;
      const st=C?(C.envoye?'<span class="chip ok-chip">📤 Envoyée</span>':'<span class="chip cx-brou">✏️ Brouillon</span>'):x.valide?'<span class="chip">À corriger</span>':'<span class="chip">✍️ En cours</span>';
      return`<tr class="cx-row" data-act="gCorrPage" data-i="${i}" data-sid="${esc(x.id)}"><td><strong>N°${r.e.numero}${rep[r.e.id]?" · "+esc(rep[r.e.id]):""}</strong><div class="hint"><code>${esc(r.e.login)}</code></div></td><td>P${page}${x.epreuve?" ★":""}${autres?`<div class="hint" title="Pages vides ou moins complètes du même jour, non comptées">+${autres} autre${autres>1?"s":""} ignorée${autres>1?"s":""}</div>`:""}</td><td class="n"><b>${n}</b><span class="hint">/20</span>${inc}</td><td>${st}</td></tr>`}).join("");
    const isEx=!!d&&d===EXAMD;
    return`<details class="cx-dos${isEx?" cx-exam":""}"${di===0||isEx?" open":""}><summary><span class="cx-dic" aria-hidden="true">${isEx?"🎓":"📁"}</span><span class="cx-dt"><b>${esc(jour(d))}${isEx?' <span class="chip ok-chip">🎓 Examen</span>':""}</b><small>${G.length} page${G.length>1?"s":""} · ${nv} validée${nv>1?"s":""} · ${nc} corrigée${nc>1?"s":""}</small></span></summary>
      ${d?`<div class="row" style="margin:6px 0 8px;gap:8px">${isEx?`<span class="hint" style="flex:1;min-width:180px">Les notes de cette date comptent pour l'examen (AFL1), avec vos degrés AFL2 / AFL3 de l'évaluation en direct.</span><button class="btn small" data-act="examSet" data-d="">Retirer l'examen</button>`:`<button class="btn small primary" data-act="examSet" data-d="${esc(d)}">🎓 Choisir cette date pour l'examen</button>`}</div>`:""}
      <div class="scroll"><table class="suivi"><thead><tr><th>Élève</th><th>Page</th><th class="n">Note</th><th>Statut</th></tr></thead><tbody>${lis}</tbody></table></div></details>`}).join("")}</div></section>`}
async function gCorrPage(i,sid){openEleve(i);if(!data.seances.some(s=>s.id===sid)){toast("Page introuvable");return}cur=sid;corrStart()}
function gSuivi(){const rep=getReperes(classe.id),JG=MOD.partage==="coach"&&MOD.sections.some(S=>S.champs.some(f=>f.coach)),QA=qsAfls(),m1=(MOD.bareme&&MOD.bareme.afl1&&MOD.bareme.afl1.max)||12;
  const jBox=e=>{if(!JG)return"";const j=jugeDe(e.id);return`<div class="cr-qs"><span>⚖️ Note de juge</span>${j?`<b>${fmtN(j.note)}</b><em>/ ${fmtN(j.max)} · ${j.n} p. · ${j.ec} écart${j.ec>1?"s":""}</em>`:"<em>–</em>"}</div>`};
  const rows=suivi.rows.map((r,i)=>{const S=gRowStats(r),uid=r.e.id,d2=degOf(uid,"AFL2",r.c),d3=degOf(uid,"AFL3",r.c),rp=REPART[(r.c&&r.c.profil&&r.c.profil.repartition)||"4-4"],m2=S?S.m2:rp[0],m3=S?S.m3:rp[1];
    const who=`<b>N°${r.e.numero}${rep[uid]?` · ${esc(rep[uid])}`:""}</b><small><code>${esc(r.e.login)}</code>${r.c&&r.c.groupe?` · 👥 ${(r.c.logins||[]).length}`:""}</small>`;
    const info=!S?`<span class="hint">Carnet pas encore ouvert</span>`:`<span class="cr-chip">Séances <b>${S.nv}/${S.n}</b></span><span class="cr-chip">Dernière note <b>${S.res?fmtN(S.res.tot):"–"}</b>/20${S.res&&!S.res.complete?" ⚠️":""}</span><span class="cr-chip">AFL1 <b>${S.v1===null||S.v1===undefined?"–":fmtN(S.v1)}</b>/${fmtN(S.res?S.res.max1||m1:m1)}${S.ep?" ★":""}</span>${S.nc?`<span class="cr-chip">✏️ ${S.nc} corrigée${S.nc>1?"s":""}</span>`:""}${S.enCours?'<span class="cr-chip">✍️ en cours</span>':""}`;
    const ex=QA.map(a=>qsBox(r.e,S,a)).join("")+jBox(r.e);
    return`<div class="ev-row cr-row">${S?`<button class="ev-who cr-open" data-act="openEleve" data-i="${i}">${who}<span class="cr-go">Ouvrir le carnet →</span></button>`:`<div class="ev-who">${who}</div>`}
      <div class="ev-tot"><small>Total /20</small><b>${S&&S.tot!==null?fmtN(S.tot):"–"}</b></div>
      <div class="cr-info">${info}</div>
      <div class="ev-afl"><small>AFL2 · ${d2?`${fmtN(m2*d2/4)} / ${m2}`:`/ ${m2}`}</small><div class="lvls">${evBtns(i,"AFL2",d2,S&&S.res?S.res.a2.d:null)}</div></div>
      <div class="ev-afl"><small>AFL3 · ${d3?`${fmtN(m3*d3/4)} / ${m3}`:`/ ${m3}`}</small><div class="lvls">${evBtns(i,"AFL3",d3,S&&S.res?S.res.a3.d:null)}</div></div>
      ${ex?`<div class="cr-ex">${ex}</div>`:""}</div>`}).join("");
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="backClasse">← ${esc(classe.nom)}</button><span class="spacer"></span><button class="btn small primary" data-act="openEval">🎯 Évaluation en direct</button><button class="btn small" data-act="gExport">Exporter (.csv)</button><button class="btn small" data-act="openModele" data-id="${suivi.act}">Modifier le carnet</button></div>
  <div class="class-hero"><span class="eyebrow">${esc(MOD.ca||"")} · ${esc(classe.nom)}</span><h2>${esc(MOD.titre)}</h2></div>
  ${gDateFolders()}
  <details class="card cx-bil" open><summary class="sec-h"><h3>👥 Bilan par élève · AFL2, AFL3, Total</h3></summary>
  <p class="hint" style="margin:0 0 10px">Touchez un nom pour ouvrir tout le carnet · touchez le degré pour <b>AFL2</b> et <b>AFL3</b> (à nouveau pour l'effacer) · <span class="au-key">auto</span> = degré que l'élève s'est donné dans son carnet.</p>
  ${rows?`<div class="ev-list">${rows}</div>`:`<p class="hint">Aucun élève dans cette classe.</p>`}
  ${EXAMD?`<p class="exam-band" style="margin:10px 0 0;padding:8px 12px;border-radius:10px;background:#ecfdf5;font-weight:600">🎓 Examen : pages du ${esc(examJour(EXAMD))}. Changez la date dans « Pages par séance » ci-dessous.</p>`:""}<p class="hint" style="margin:10px 0 0">Total = AFL1 ${EXAMD?"de la page du jour de l'examen (🎓)":"de la séance d'épreuve (★) ou de la dernière séance validée"} + AFL2 et AFL3 (votre degré, sinon celui du carnet). Les pages que vous avez corrigées (✏️) sont notées avec vos choix.${QA.length?` 📝 ${QA.join(", ")} retenu : note du QCM + reste venant du carnet ; tapez une note pour la remplacer (vide = calcul automatique), elle compte dans le Total.`:""}${JG?` Note de juge : moyenne des pages jugées par l'élève, − ${fmtN(jugeCfg(MOD).perte)} pt par écart avec votre correction.`:""}</p></details></div>`}

/* ===================== Correction du prof (2026.11.21-2) =====================
   Le prof ouvre la page d'un élève et déplace les marqueurs (réponses de l'élève, cases du juge / observateur, autoévaluation).
   Ses choix sont rangés à part (corrections/{carnetId__sid}) : la page de l'élève n'est jamais écrasée.
   Chaque case du juge modifiée par le prof = un écart : la note de juge baisse automatiquement.
   « Envoyer » distribue la correction ; l'élève ne la voit que si le prof l'a rendue visible. */
const cNorm=v=>v===undefined||v===null||v===""?"":JSON.stringify(v);
const jugeCfg=M=>(M&&M.juge)||{max:4,perte:1};
function corrApply(s,c){const x=clone(s);if(!c)return x;x.valeurs=x.valeurs||{};x.valide=true;/* 2026.12.07-1 : page corrigée = page notée, même si l'élève ne l'avait pas validée */
  Object.entries(c.valeurs||{}).forEach(([a,o])=>{x.valeurs[a]={...(x.valeurs[a]||{})};Object.entries(o||{}).forEach(([b,v])=>x.valeurs[a][b]=clone(v))});
  if(c.autoeval&&Object.keys(c.autoeval).length)x.autoeval={...(x.autoeval||{}),...c.autoeval};return x}
/** Page vue avec la correction (prof : brouillons compris ; élève : seulement les corrections visibles chargées). */
function sEff(s){if(CORR&&data&&s===data.seances[CORR.i])return s;const c=carnetId&&CORRS[carnetId+"__"+s.id];return c?corrApply(s,c):s}
function fmtCVal(f,v){if(f.type==="case")return v?"✔ cochée":"✗ non cochée";
  if(cNorm(v)==="")return"vide";
  if(f.type==="passages")return(Array.isArray(v)?v:[]).filter(t=>num(t&&t.passage)>0).map(t=>fmtP(num(t.passage))+(num(t.noRep)?` (${t.noRep} NO REP)`:"")).join(" · ")||"aucun temps";
  if(f.type==="tableau")return(Array.isArray(v)?v:[]).map(r=>Object.values(r||{}).filter(x=>x!==""&&x!=null).join(" / ")).filter(Boolean).join(" ; ").slice(0,90)||"vide";
  if(f.type==="exercices")return(Array.isArray(v)?v:[]).filter(e=>e&&e.nom).map(e=>`${e.reps||"?"} ${e.nom}${num(e.charge)>0?" "+e.charge+" kg":""}`).join(" · ").slice(0,90)||"vide";
  return String(v).slice(0,80)}
function diffWho(f){const D=DIFF;if(f.coach&&D.orig.coachUid)return D.who==="prof"?`⚖️ Juge ${esc(D.orig.coachLogin||"")}`:`⚖️ Ton observateur${D.orig.coachLogin?" "+esc(D.orig.coachLogin):""}`;
  return D.who==="prof"?(carnetDoc&&carnetDoc.groupe?"👥 Groupe":"👤 Élève"):"👤 Toi"}
function diffChip(M,S,f,s){const p=S.id+"."+f.id,o=gVal(DIFF.orig,p),v=gVal(s,p);if(cNorm(o)===cNorm(v))return"";
  return`<div class="cdiff${f.coach&&DIFF.orig.coachUid?" juge":""}"><span class="cd-who">${diffWho(f)}</span> ${esc(fmtCVal(f,o))} <span class="cd-ar">→</span> <b>Prof : ${esc(fmtCVal(f,v))}</b></div>`}
function corrOverlay(){const M=MOD,o=CORR.orig,w=data.seances[CORR.i],old=CORRS[CORR.key]||{},val={},ae={};
  Object.entries(old.valeurs||{}).forEach(([a,x])=>{if(!M.sections.some(S=>S.id===a))val[a]=x});/* parties individuelles des autres membres du groupe */
  M.sections.forEach(S=>S.champs.forEach(f=>{if(["resume","grille","calcul","pseudo"].includes(f.type))return;const p=S.id+"."+f.id,b=gVal(w,p);if(cNorm(gVal(o,p))!==cNorm(b))(val[S.id]=val[S.id]||{})[f.id]=clone(b??null)}));
  Object.entries(old.autoeval||{}).forEach(([k,v])=>{if(!M.criteres.some(c=>c.id===k))ae[k]=v});
  M.criteres.filter(c=>c.calcul.type==="autoeval").forEach(c=>{const a=(o.autoeval||{})[c.id]||null,b=(w.autoeval||{})[c.id]||null;if(a!==b)ae[c.id]=b});
  return{valeurs:val,autoeval:ae}}
function corrStats(ov){const M=MOD,o=CORR.orig,hasJ=!!o.coachUid&&coachPaths(MOD).length>0,jc=jugeCfg(M);
  const n=Object.values(ov.valeurs).reduce((a,x)=>a+Object.keys(x||{}).length,0)+Object.keys(ov.autoeval).length;
  const ec=hasJ?coachPaths(M).filter(p=>{const[a,b]=p.split(".");return ov.valeurs[a]&&b in ov.valeurs[a]}).length:0;
  return{n,hasJ,ec,note:hasJ?Math.max(0,Math.round((jc.max-jc.perte*ec)*10)/10):null,max:hasJ?jc.max:null}}
async function corrFlush(extra){clearTimeout(saveTimer);saveTimer=null;if(!CORR)return;const ov=corrOverlay(),st=corrStats(ov),old=CORRS[CORR.key];
  if(!old&&!st.n&&!extra){setSync("ok");return}
  const o=CORR.orig,r=CORR.row,c=carnetDoc||{};
  const d={envoye:false,partage:true,...(old||{}),profId:me.uid,classeId:classe.id,activite:suivi.act,carnetId,sid:o.id,
    eleves:c.groupe?(c.membres||[]):[c.eleveUid],eleveLogin:c.groupe?(c.logins||[]).join(", "):r.e.login,eleveNum:r.e.numero||null,page:CORR.i+1,date:o.date||"",
    coachUid:st.hasJ?o.coachUid:null,coachLogin:st.hasJ?(o.coachLogin||""):null,valeurs:ov.valeurs,autoeval:ov.autoeval,nbModifs:st.n,ecarts:st.ec,jugeNote:st.note,jugeMax:st.max,...(extra||{})};
  d.visible=!!(d.envoye&&d.partage);delete d.id;delete d.maj;
  setSync(navigator.onLine===false?"offline":"saving");
  try{await fb.setCorrection(CORR.key,d);CORRS[CORR.key]={id:CORR.key,...d};setSync("ok")}catch(e){console.error(e);setSync("error");toast(authMsg(e))}}
function corrStart(from){const s=curS();if(!s||!suivi||RO!==true)return;const i=data.seances.indexOf(s);gEnsure(MOD,s);gAutoFin(MOD,s);
  const w=corrApply(s,CORRS[carnetId+"__"+s.id]);gEnsure(MOD,w);w.valide=false;data.seances[i]=w;
  CORR={key:carnetId+"__"+s.id,i,orig:s,row:suivi.rows[suivi.cur],from:from||null};RO=false;syncState="ok";render();window.scrollTo(0,0)}
async function corrExit(){if(!CORR)return;await corrFlush();const C=CORR;data.seances[C.i]=C.orig;CORR=null;RO=true;
  if(C.from==="tab"){openClasse(classe.id,"correction");return}render()}
async function corrEnvoyer(){if(!CORR)return;const p=$("#corr-vis"),partage=p?p.checked:true;
  await corrFlush({envoye:true,partage,envoyeLe:new Date().toISOString()});
  toast(partage?"Correction envoyée : l'élève la voit dans son carnet":"Correction enregistrée comme envoyée (non visible par l'élève)");rerenderKeep()}
async function corrVisible(v){if(!CORR)return;const old=CORRS[CORR.key];if(!old){rerenderKeep();return}await corrFlush({partage:!!v});toast(v?(old.envoye?"L'élève voit maintenant la correction":"Elle sera visible à l'envoi"):"Correction masquée pour l'élève");rerenderKeep()}
function corrStartCard(s,w){const c=CORRS[carnetId+"__"+s.id];
  return`<section class="card corr-start"><div class="row"><span style="font-size:1.5rem">✏️</span><div style="flex:1;min-width:180px"><strong>${c?(c.envoye?"Correction envoyée":"Correction en brouillon"):"Évaluer cette "+w.one}</strong>
  <div class="hint">${c?`${c.nbModifs||0} modification${(c.nbModifs||0)>1?"s":""}${c.jugeNote!=null?` · juge ${esc(c.coachLogin||"")} : ${fmtN(c.jugeNote)} / ${fmtN(c.jugeMax)}`:""}${c.envoye?(c.visible?" · visible par l'élève":" · masquée pour l'élève"):""}`:"Déplacez les réponses de l'élève et du juge : la note se recalcule, et le juge perd des points à chaque écart."}</div></div>
  ${c?`<button class="btn small" data-act="cView">${CVIEW===s.id?"Voir la version corrigée":"Voir la version de l'élève"}</button>`:""}<button class="btn primary" data-act="corrStart">${c?"Reprendre la correction":"Corriger"}</button></div></section>`}
function corrTopCard(M,s){const st=corrStats(corrOverlay()),c=CORRS[CORR.key];
  return`<section class="card corr-top"><div class="row"><button class="btn ghost small" data-act="corrExit">← Terminer</button><span class="spacer"></span><span id="sync" class="sync"></span></div>
  <p style="margin:8px 0 0"><strong>✏️ Vous corrigez.</strong> Touchez les cases pour placer vos choix : les écarts avec l'élève ou le juge s'affichent en orange. Rien n'est modifié dans le carnet de l'élève.</p>
  <div class="row" style="margin-top:8px;gap:6px"><span class="chip">${st.n} modification${st.n>1?"s":""}</span>${st.hasJ?`<span class="chip juge-chip">⚖️ Juge ${esc(CORR.orig.coachLogin||"")} : ${st.ec} écart${st.ec>1?"s":""} → <b>${fmtN(st.note)} / ${fmtN(st.max)}</b></span>`:CORR.orig.coachUid?"":`<span class="hint">Pas de juge sur cette page.</span>`}${c?`<span class="chip">${c.envoye?"📤 Envoyée":"Brouillon"}</span>`:""}</div></section>`}
function corrBar(M,s){const c=CORRS[CORR.key],vis=c?c.partage!==false:true;
  return`<section class="card corr-bar stack" style="gap:10px"><label class="row" style="gap:8px;font-weight:600"><input type="checkbox" id="corr-vis" data-corrvis ${vis?"checked":""} style="width:22px;height:22px"> L'élève voit la correction (ses choix et ceux de son juge face aux vôtres)</label>
  <div class="valid-bar"><button class="btn big go-valid" data-act="corrSend"><span>📤 ${c&&c.envoye?"Renvoyer la correction":"Envoyer la correction"}</span><small>${c&&c.envoye?"Déjà envoyée"+(c.envoyeLe?" le "+new Date(c.envoyeLe).toLocaleDateString("fr-FR"):"")+" · vos dernières modifications sont déjà en ligne":"Le carnet corrigé est distribué à l'élève"}</small></button>
  <button class="btn" data-act="corrExit">Terminer plus tard (brouillon)</button></div></section>`}
function corrEleveCard(s,c,w,on){const n=c.nbModifs||0;
  return`<section class="card corr-el"><div class="row"><span style="font-size:1.6rem">📝</span><div style="flex:1;min-width:170px"><strong>Ton prof a corrigé cette ${w.one}</strong><div class="hint">${n?`${n} réponse${n>1?"s":""} déplacée${n>1?"s":""} par ton prof.`:"Ton prof est d'accord avec toutes tes réponses."}${on?" En orange : ta réponse (ou celle de ton observateur) et celle du prof.":""}</div></div>
  <button class="btn ${on?"":"primary"} small" data-act="cView">${on?"Revoir ma version":"Voir la correction"}</button></div></section>`}
/* --- Onglet Correction de la classe --- */
async function openCorrTab(){RETRY=()=>openCorrTab();go("loading",{msg:"Chargement des corrections…"});
  try{const L=await fb.listCorrections(me.uid,classe.id);const acts=(classeDossiers||[]).flatMap(x=>x.carnets.map(k=>({id:k.id,titre:k.titre,pub:k.pub,dos:x.d.titre})));
    (classeActs||[]).forEach(a=>{if(!acts.some(x=>x.id===a.id))acts.push({id:a.id,titre:a.titre,pub:true})});
    L.forEach(c=>{if(!acts.some(x=>x.id===c.activite))acts.push({id:c.activite,titre:c.activite===CA5_ID?"Cross training CA5":"Carnet",pub:true})});
    const seg=CX&&CX.cid===classe.id?CX.seg:"carnets";CX={cid:classe.id,seg,list:L.sort((a,b)=>String(a.date).localeCompare(String(b.date))),acts};await cxfLoad();classeTab="correction";if(seg!=="carnets")cxqLoad();go("classe")}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
/* --- 2026.11.27-5 : feuilles de match de la classe dans l'onglet Correction, classements en direct --- */
let CXF=null;
function cxfStop(){if(!CXF)return;Object.values(CXF.w).forEach(u=>{try{u()}catch(e){}});CXF.w={};Object.values(CXF.wp||{}).forEach(u=>{try{u()}catch(e){}});CXF.wp={};if(CXF.wa){try{CXF.wa()}catch(e){}CXF.wa=null}if(CXF.wc){try{CXF.wc()}catch(e){}CXF.wc=null}}
const cxfIci=()=>CXF&&classe&&classe.id===CXF.cid&&(route.name==="loading"||(route.name==="classe"&&(classeTab==="correction"||classeTab==="seance")));
const cxfRe=()=>{if(route.name==="classe")rerenderKeep()};
/* 2026.11.30-2 : « Fiches en cours » lit aussi directement les carnets des élèves (pages du jour) pour les carnets de la leçon du jour
   (sinon les 3 premières activités de la classe) : une fiche remplie sans observateur ni chrono apparaît quand même. */
function cxfPages(cid){const sj=classe.seanceJour,acts=(sj&&sj.date===today()&&(sj.carnets||[]).length?sj.carnets:(classe.activites||[]).slice(0,3)).map(x=>typeof x==="string"?x:x&&x.id).filter(Boolean);
  acts.forEach(act=>{if(!CXF.titres[act])(act===CA5_ID?Promise.resolve({titre:"Cross training CA5"}):fb.getModele(act).then(d=>d&&{titre:(d.modele||d.brouillon||{}).titre||d.titre})).then(t=>{if(CXF&&CXF.cid===cid&&t){CXF.titres[act]=t.titre||"Carnet";cxfRe()}}).catch(()=>{});
    CXF.wp["c_"+act]=fb.watchCarnets(me.uid,cid,act,cs=>{if(!CXF||CXF.cid!==cid)return;if(!cxfIci()){cxfStop();return}
      cs.forEach(c=>{if(CXF.wp[c.id])return;CXF.wp[c.id]=fb.watchSeances(c.id,ss=>{if(!CXF||CXF.cid!==cid)return;if(!cxfIci()){cxfStop();return}
        const t=today();CXF.pages[c.id]=ss.filter(x=>String(x.date||"")===t).map((x,k)=>({id:c.id+"__"+x.id,carnetId:c.id,sid:x.id,activite:act,eleveUids:(c.membres||[c.eleveUid]).filter(Boolean),eleveLogin:(c.logins||[]).join(", "),fiche:true,valide:!!x.valide,page:(x.ordre||0)+1,coachUid:x.coachUid||"",maj:0,direct:true}));cxfRe()})})})})}
// Fiches en cours = chronos publiés + pages du jour lues dans les carnets (sans doublon)
function cxItems(){if(!CXF)return[];const L=(CXF.chronos||[]).filter(cxLiveOn).map(c=>({...c,titre:c.titre||CXF.titres[c.activite]||""})),ids=new Set(L.map(x=>x.id));
  Object.values(CXF.pages||{}).flat().forEach(p=>{if(!ids.has(p.id)){ids.add(p.id);L.push({...p,titre:CXF.titres[p.activite]||"Carnet"})}});return L}
async function cxfLoad(){cxfStop();const cid=classe.id;CXF={cid,list:[],M:{},w:{},err:"",chronos:[],wp:{},pages:{},titres:{}};cxfPages(cid);
  // 2026.11.29-2 : fiches d'observation dont le chrono tourne (en direct)
  try{CXF.wc=fb.watchChronos(me.uid,cid,list=>{if(!CXF||CXF.cid!==cid)return;if(!cxfIci()){cxfStop();return}CXF.chronos=list;cxfRe()})}catch(e){console.warn(e)}
  try{const L=await fb.listSessionsClasse(me.uid,cid);CXF.list=L.filter(s=>s.kind==="feuille"&&!s.prep).sort((a,b)=>String(b.date).localeCompare(String(a.date))||(b.active?1:0)-(a.active?1:0)).slice(0,20)}catch(e){console.warn(e);CXF.err=authMsg(e)}
  await Promise.all(CXF.list.map(s=>chargerPseudos(s.noms).catch(()=>{})));
  CXF.list.slice(0,8).forEach(cxfWatch);
  try{CXF.wa=fb.watchSessionsActives(cid,me.uid,list=>{if(!CXF||CXF.cid!==cid)return;if(!cxfIci()){cxfStop();return}let neuf=false;
    list.filter(s=>s.kind==="feuille"&&!s.prep).forEach(s=>{const i=CXF.list.findIndex(x=>x.id===s.id);if(i>=0)CXF.list[i]={...CXF.list[i],...s};else{CXF.list.unshift(s);neuf=true;chargerPseudos(s.noms).then(()=>cxfIci()&&cxfRe()).catch(()=>{})}if(!CXF.w[s.id])cxfWatch(s)});
    CXF.list.forEach(s=>{if(s.active&&!list.some(x=>x.id===s.id))s.active=false});cxfRe()})}catch(e){console.warn(e)}}
function cxfWatch(s){if(!CXF||CXF.w[s.id])return;const cid=CXF.cid;
  CXF.w[s.id]=fb.watchMatchs(s.id,async list=>{if(!CXF||CXF.cid!==cid)return;if(!cxfIci()){cxfStop();return}CXF.M[s.id]=Object.fromEntries(list.map(x=>[x.id,x]));
    const S=cxfS(s);await chargerPseudos(S.noms).catch(()=>{});cxfRe()})}
function cxfS(s){const M=CXF.M[s.id]||{},S={...s,poules:(s.poules||[]).map(p=>({...p,joueurs:[...(p.joueurs||[])]}))};if(S.groupesLibres)fmInsc(S,M);else fmArbApply(S,M);return S}
// Chronos d'observation en cours : lancé il y a moins de 4 h, ou arrêté depuis moins de 30 min (remis à zéro = disparaît)
/* 2026.11.30-7 : un chrono en marche sur un carnet verrouillé, ou après la fin de la leçon du jour, n'est plus affiché comme en cours */
const cxFini=c=>{const cl=classe||{},m=(cl.carnetsAcces||{})[c.activite]||"libre",sj=cl.seanceJour;if(m==="verrou")return true;return!!(sj&&sj.date===today()&&(sj.fin||0)>0&&Date.now()>sj.fin+15*60e3&&(+c.start||0)<sj.fin)};
const cxLiveOn=c=>{const age=Date.now()-(+c.t||0);if(c.run&&cxFini(c))return false;return c.run?age<4*3600e3:((+c.acc||0)>0&&age<30*60e3)||(!!c.fiche&&Date.now()-(+c.maj||0)<45*60e3)};
const cxT=c=>Math.max(+c.t||0,+c.maj||0);
function vCxLive(){if(!CXF||CXF.cid!==classe.id)return"";const L=cxItems().sort((a,b)=>(b.run?1:0)-(a.run?1:0)||(a.valide?1:0)-(b.valide?1:0)||cxT(b)-cxT(a));if(!L.length)return"";const rep=getReperes(classe.id);
  const who=c=>(c.eleveUids||[]).map(u=>{const e=eleves.find(x=>x.id===u);return(e?"N°"+e.numero:"")+(rep[u]?" "+rep[u]:"")}).filter(x=>x.trim()).join(", ")||c.eleveLogin||"Élève";
  return`<section class="card stack cx-live" style="gap:8px"><div class="sec-h"><h3><span class="live-dot" aria-hidden="true"></span> Fiches en cours</h3><span class="spacer"></span><span class="hint">en direct</span></div>
    ${L.map(c=>`<button class="cxl-it" data-act="cxLive" data-id="${esc(c.id)}"><span class="cxl-t"><b>${esc(who(c))}</b><small>${esc(c.titre||"Carnet")}${c.coachLogin?` · observateur ${esc(nomL(c.coachLogin))}`:c.coachUid?" · avec observateur":" · sur son téléphone"}${c.page&&!c.direct?` · page ${c.page}`:""}</small></span>${c.run||(+c.acc||0)>0?`<span class="chrono-lv cxl-c" data-run="${c.run?1:0}" data-start="${+c.start||0}" data-acc="${+c.acc||0}">${fmtC(lvSec(c))}</span><span class="cxl-go">${c.run?"●":"⏸"} Voir →</span>`:`<span class="cxl-c">${c.valide?"✅":"✍️"}</span><span class="cxl-go">Voir →</span>`}</button>`).join("")}</section>`}
async function cxLive(id){const c=CXF&&cxItems().find(x=>x.id===id);if(!c)return;const cid=classe.id;await openSuivi(c.activite);if(route.name!=="suivi")return;
  const i=suivi.rows.findIndex(r=>r.c&&r.c.id===c.carnetId);if(i<0){toast("Carnet introuvable");return}openEleve(i);
  if(!data.seances.some(s=>s.id===c.sid)){try{const sd=await fb.getSeance(c.carnetId,c.sid);if(sd){if(MOD)gEnsure(MOD,sd);data.seances.push(sd)}}catch(e){}}
  if(!data.seances.some(s=>s.id===c.sid)){toast("La page n'est pas encore enregistrée : réessayez dans un instant");return}
  LIVEP=id;LIVEP_CID=cid;cur=c.sid;render();window.scrollTo(0,0)}
let LIVEP_CID=null;
function vCxFeuilles(only){if(!CXF||CXF.cid!==classe.id)return"";const rep=getReperes(classe.id);const LST=only==="live"?CXF.list.filter(s=>s.active):only==="fini"?CXF.list.filter(s=>!s.active):CXF.list;if(only&&!LST.length&&!CXF.err)return"";
  const nm=(u,S)=>esc(nomUnique(rep[u]||nomDe(u,S.noms)));
  const cards=LST.map((s,k)=>{const M=CXF.M[s.id],S=cxfS(s);
    const pou=M?S.poules.map((P,pi)=>{const ar=arOf(S,M,pi),pl=planning(P.joueurs,fmTer(S,M,pi),ar),cl=classement(P.joueurs,pi,M,ar),f=pl.filter(x=>scoresOf(M,pi,x.a,x.b,x.leg)).length,fin=pl.length&&f===pl.length;
      return`<div class="fm-rp"><div class="fm-pbh"><b>${esc(P.nom)}</b><span class="hint">${f} / ${pl.length} matchs${fin?" · ✓ terminée":""}</span></div>
      <div class="scroll"><table class="classt"><thead><tr><th>#</th><th>Joueur</th><th>V</th><th>N</th><th>D</th><th>Diff</th></tr></thead><tbody>${cl.map((r,i)=>`<tr><td>${i+1}</td><td>${nm(r.u,S)}${fin&&cl.length>1?(i===0?" 🏆":i===cl.length-1?" 😢":""):""}</td><td>${r.v}</td><td>${r.n}</td><td>${r.d}</td><td>${r.pm-r.pe>0?"+":""}${r.pm-r.pe}</td></tr>`).join("")}</tbody></table></div>
      ${fmArbs(P).length?`<p class="hint" style="margin:4px 0 0">⚖️ Arbitre${fmArbs(P).length>1?"s":""} : ${fmArbs(P).map(u=>nm(u,S)).join(", ")}</p>`:""}</div>`}).join(""):`<button class="btn ghost small" data-act="cxfVoir" data-id="${esc(s.id)}">Afficher les classements</button>`;
    return`<details class="fm-cx"${s.active||(k===0&&only!=="fini")?" open":""}><summary><strong>${s.active?"🟢 ":""}${esc(s.titre||"Feuille de match")}</strong> <span class="hint">· ${fmtDate(s.date)}${s.libre&&s.parLogin?` · ajoutée par ${esc(s.parL?nomL(s.parL):s.parLogin)}`:""}${s.active?" · en direct":" · 🔒 verrouillée"}</span></summary>
      <div class="stack" style="gap:8px;margin-top:8px">${pou}<div class="row">${s.active?`<button class="btn small" data-act="cxfLock" data-id="${esc(s.id)}">🔒 Verrouiller</button>`:`<button class="btn small ghost" data-act="cxfOpenL" data-id="${esc(s.id)}">🔓 Déverrouiller</button>`}<button class="btn small" data-act="cxfEdit" data-id="${esc(s.id)}">✏️ Modifier les résultats</button>${s.active?`<button class="btn small" data-act="ueOpen" data-id="${esc(s.id)}">📱 Un écran</button>`:`<button class="btn small${s.evalFm?" primary":""}" data-act="evfmSet" data-id="${esc(s.id)}">🎯 ${s.evalFm?"Évaluation ✓":"En faire l'évaluation"}</button>`}<button class="btn small primary" data-act="cxfOpen" data-id="${esc(s.id)}">Ouvrir · préparer la séance suivante →</button></div></div></details>`}).join("");
  return`${only==="fini"?vEvFm():""}<section class="card stack" style="gap:10px"><div class="sec-h"><h3>🏆 ${only==="fini"?"Feuilles de match terminées":"Feuilles de match"}</h3><span class="spacer"></span><span class="hint">${only==="fini"?"modifier les résultats":"en direct"}</span><button class="btn ghost small" data-act="cxfReload" aria-label="Actualiser">↻</button></div>
    ${CXF.err?`<p class="err" style="margin:0">${esc(CXF.err)}</p>`:""}${cards||'<p class="hint" style="margin:0">Aucune feuille de match pour cette classe.</p>'}</section>`}
/* --- 2026.11.28-3 : onglet Correction en 3 volets (Carnets et feuilles · QCM d'entraînement · QCM d'examen) --- */
let CXQ=null;
const CX_SEGS=[["carnets","📒 Carnets · matchs"],["entrainement","🏋️ Entraînement"],["examen","📝 Examen"]];
function cxSeg(){return(CX&&CX.seg)||"carnets"}
function cxSetSeg(k){if(!CX||!CX_SEGS.some(x=>x[0]===k))return;CX.seg=k;if(k!=="carnets"&&(!CXQ||CXQ.cid!==classe.id))cxqLoad();rerenderKeep()}
async function cxqLoad(){const cid=classe.id,dos=new Set((classe.dossiers)||[]);CXQ={cid,load:true,items:[],err:""};if(route.name==="classe")rerenderKeep();
  try{const all=(await fb.listQcms(me.uid)).filter(q=>!dos.size||dos.has(q.dossierId));
    const items=await Promise.all(all.map(async q=>{const Q=qNorm(q),[c,reps,exams]=await Promise.all([fb.getQcmCle(q.id).catch(()=>null),fb.listQcmReps(q.id,me.uid,cid).catch(()=>[]),Q.mode==="examen"?fb.listQcmExams(q.id,me.uid,cid).catch(()=>[]):[]]);
      return{id:q.id,dossierId:q.dossierId,Q,cle:(c&&c.cle)||{},reps,exams,ouvert:qOuvertPour(classe,q.id)}}));
    if(!CXQ||CXQ.cid!==cid)return;CXQ={cid,load:false,items:items.sort((a,b)=>(b.ouvert?1:0)-(a.ouvert?1:0)||a.Q.titre.localeCompare(b.Q.titre)),err:""}}
  catch(e){console.warn(e);CXQ={cid,load:false,items:[],err:authMsg(e)}}
  if(route.name==="classe"&&classeTab==="correction")rerenderKeep()}
// Toutes les notes d'un élève (un passage = un essai), sur la note du QCM
function cxqNotes(it,rep){if(!rep)return[];return[...(rep.prec||[]).map(p=>p.r),rep.reponses].filter(Boolean).map(r=>qcmNote(it.Q,it.cle,r).note)}
function vCxQcm(mode){if(!CXQ||CXQ.cid!==classe.id||CXQ.load)return`<div class="card"><p class="hint" style="margin:0">Chargement des QCM…</p></div>`;
  if(CXQ.err)return`<div class="card"><p class="err" style="margin:0">${esc(CXQ.err)}</p></div>`;
  const rep=getReperes(classe.id),its=CXQ.items.filter(x=>x.Q.mode===mode),EX=mode==="examen";
  const lst=[...eleves].sort((a,b)=>(a.numero||0)-(b.numero||0));
  const nomEl=e=>`<strong>N°${e.numero}</strong>${rep[e.id]?` ${esc(rep[e.id])}`:""} <code>${esc(e.login||"")}</code>`;
  const f=v=>v==null?"–":fmtN(Math.round(v*100)/100);
  if(!its.length)return`<div class="card"><p class="hint" style="margin:0">Aucun QCM ${EX?"d'examen":"d'entraînement"} dans les activités de cette classe. Créez-en un dans Activités › l'activité › « Ajouter un QCM ».</p></div>`;
  return its.map(it=>{const Q=it.Q,sur=fmtN(Q.sur);let head,rows,stats="";
    if(!EX){const parEl=lst.map(e=>{const r=it.reps.find(x=>x.eleveUid===e.id),ns=cxqNotes(it,r);return{e,r,ns,n:r?(r.essais||ns.length):0,moy:ns.length?ns.reduce((a,b)=>a+b,0)/ns.length:null,min:ns.length?Math.min(...ns):null,max:ns.length?Math.max(...ns):null}});
      const faits=parEl.filter(x=>x.n),tot=faits.reduce((a,x)=>a+x.n,0),toutes=faits.flatMap(x=>x.ns);
      stats=`<div class="row" style="gap:6px;margin-bottom:8px"><span class="chip">👥 ${faits.length} / ${lst.length} élève${lst.length>1?"s":""}</span><span class="chip">🔁 ${tot} passage${tot>1?"s":""}</span>${toutes.length?`<span class="chip">Moyenne de classe <b>${f(toutes.reduce((a,b)=>a+b,0)/toutes.length)}</b> / ${sur}</span>`:""}</div>`;
      head=`<th>Élève</th><th class="n">Passages</th><th class="n">Moyenne</th><th class="n">Pire</th><th class="n">Meilleure</th><th></th>`;
      rows=parEl.map(x=>`<tr${x.n?"":' class="cxq-0"'}><td>${nomEl(x.e)}</td><td class="n"><b>${x.n||0}</b></td><td class="n">${x.moy==null?"–":`<b>${f(x.moy)}</b><span class="hint"> / ${sur}</span>`}</td><td class="n cxq-min">${f(x.min)}</td><td class="n cxq-max">${f(x.max)}</td>
        <td>${x.r?`<button class="btn ghost small" data-act="cxqZero" data-id="${esc(it.id)}__${esc(x.e.id)}">Remettre à zéro</button>`:""}</td></tr>`).join("")}
    else{const parEl=lst.map(e=>{const r=it.reps.find(x=>x.eleveUid===e.id),x=it.exams.find(z=>z.eleveUid===e.id),n=r?qcmRetenue(Q,it.cle,r):null;return{e,r,x,n}});
      const notes=parEl.filter(x=>x.n).map(x=>x.n.note),bloq=parEl.filter(x=>x.x&&x.x.etat==="bloque"&&!x.r).length;
      stats=`<div class="row" style="gap:6px;margin-bottom:8px"><span class="chip">✅ ${notes.length} / ${lst.length} rendu${notes.length>1?"s":""}</span>${notes.length?`<span class="chip">Moyenne <b>${f(notes.reduce((a,b)=>a+b,0)/notes.length)}</b> / ${sur}</span><span class="chip">Pire ${f(Math.min(...notes))} · Meilleure ${f(Math.max(...notes))}</span>`:""}${bloq?`<span class="chip cxq-bloc">🔒 ${bloq} bloqué${bloq>1?"s":""}</span>`:""}</div>`;
      head=`<th>Élève</th><th class="n">Note</th><th>Surveillance</th><th></th>`;
      rows=parEl.map(({e,r,x,n})=>{const ns=x?(x.sorties||[]).length:0;return`<tr${r||x?"":' class="cxq-0"'}><td>${nomEl(e)}</td><td class="n">${n?`<b>${f(n.note)}</b><span class="hint"> / ${sur}</span>`:"–"}</td>
        <td>${x?`<span class="${x.etat==="bloque"&&!r?"err":""}">${r?"terminé":QX_ETAT[x.etat]||""}</span>${ns?`<br><span class="hint">⚠️ ${ns} sortie${ns>1?"s":""}</span>`:""}${x.etat==="bloque"&&!r?` <button class="btn small primary" data-act="cxqOk" data-id="${esc(x.id)}">Laisser reprendre</button>`:""}`:'<span class="hint">pas commencé</span>'}</td>
        <td>${r||x?`<button class="btn ghost small" data-act="cxqZero" data-id="${esc(it.id)}__${esc(e.id)}">Remettre à zéro</button>`:""}</td></tr>`}).join("")}
    return`<section class="card"><div class="sec-h"><h3>📝 ${esc(Q.titre)}</h3><span class="hint">${it.ouvert?(EX?"🟢 ouvert aujourd'hui":"🟢 publié"):"non publié"} · ${Q.questions.length} question${Q.questions.length>1?"s":""} · sur ${sur}</span><span class="spacer"></span><button class="btn small" data-act="cxqEdit" data-id="${esc(it.id)}" data-d="${esc(it.dossierId||"")}">Ouvrir le QCM →</button></div>
      ${stats}<div class="scroll"><table class="suivi"><thead><tr>${head}</tr></thead><tbody>${rows||'<tr><td colspan="6" class="hint">Aucun élève.</td></tr>'}</tbody></table></div>
      ${EX?"":`<p class="hint" style="margin:6px 0 0">Moyenne, pire et meilleure note : sur tous les passages de l'élève.</p>`}</section>`}).join("")}
function vCxSegs(){const k=cxSeg();return`<div class="cx-seg" role="tablist" aria-label="Type de correction">${CX_SEGS.map(([v,l])=>`<button role="tab" data-act="cxSeg" data-k="${v}" aria-selected="${k===v}">${l}</button>`).join("")}</div>`}
// Glisser à gauche / à droite sur l'onglet Correction pour changer de volet
(()=>{let x0=null,y0=0;document.addEventListener("touchstart",e=>{if(route.name!=="classe"||classeTab!=="correction"||e.touches.length!==1||e.target.closest(".scroll,input,textarea,select")){x0=null;return}x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  document.addEventListener("touchend",e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.6)return;
    const i=CX_SEGS.findIndex(s=>s[0]===cxSeg()),j=i+(dx<0?1:-1);if(j>=0&&j<CX_SEGS.length)cxSetSeg(CX_SEGS[j][0])},{passive:true})})();
/* --- 2026.11.30-7 : classe prof en 3 moments — Préparer · En séance · Corriger --- */
const lecOn=cl=>{const sj=cl&&cl.seanceJour;return!!(sj&&sj.date===today()&&(sj.fin||0)>Date.now())};
const lecFinie=cl=>{const sj=cl&&cl.seanceJour;return!!(sj&&sj.date===today()&&(sj.fin||0)>0&&(sj.fin||0)<=Date.now())};
const sjActs=cl=>((cl&&cl.seanceJour&&cl.seanceJour.carnets)||[]).map(x=>typeof x==="string"?x:x&&x.id).filter(Boolean);
function cxStatut(c){return c.envoye?(c.visible?`<span class="chip ok-chip">📤 Envoyée</span>`:`<span class="chip">📤 Envoyée · masquée</span>`):`<span class="chip cx-brou">✏️ Brouillon${c.partage===false?" · masquée":""}</span>`}
function cxMenu(id){const c=CX&&CX.list.find(x=>x.id===id);if(!c)return;const e=eleves.find(x=>(c.eleves||[]).includes(x.id)),rep=getReperes(classe.id);
  const B=(k,l,cls="")=>`<button class="btn ${cls}" data-mact="cxM" data-k="${k}" data-id="${esc(id)}">${l}</button>`;
  openModal(`<h3>${e?"N°"+e.numero+(rep[e.id]?" · "+esc(rep[e.id]):""):esc(c.eleveLogin||"Élève")}${c.page?" · page "+c.page:""}</h3><p class="hint" style="margin:0">${c.envoye?(c.visible?"Correction envoyée et visible par l'élève.":"Correction envoyée mais masquée pour l'élève."):"Correction en brouillon : l'élève ne la voit pas encore."}</p>
  <div class="stack" style="gap:8px">${B("cxOpen","✏️ Ouvrir la correction","primary")}${c.envoye?"":B("cxSend","📤 Envoyer seulement celle-ci")}${B("cxVis",c.partage===false?"👁 Laisser l'élève la voir":"🙈 Masquer pour l'élève")}<button class="btn ghost" data-mact="close">Fermer</button></div>`,{type:"cxm"})}
function vPrepPlus(){return`<section class="card"><div class="row" style="gap:10px"><div style="flex:1;min-width:180px"><strong>👥 Comptes élèves (${eleves.length})</strong><div class="hint">Identifiants, fiches de connexion, noms des élèves.</div></div><button class="btn small" data-act="classeTab" data-t="eleves">Ouvrir →</button></div></section>${vVgProf("reglages")}`}
function vSeanceTab(){const c=classe,sj=c.seanceJour,isT=!!(sj&&sj.date===today());
  if(!isT)return`<section class="card stack" style="gap:8px"><h3 style="margin:0">Pas de leçon aujourd'hui</h3><p class="hint" style="margin:0">Choisissez la leçon du jour dans « Préparer » : les fiches et les matchs des élèves s'afficheront ici en direct.</p><button class="btn primary" data-act="classeTab" data-t="activites" style="justify-self:start">🗂 Préparer la leçon</button>${vPauseNote(c,false)}${vEvalBtns()}</section>${vCxLive()}${vCxFeuilles("live")}${vVgProf("suivi")}`;
  return vSeanceDash()+vCxLive()+vCxFeuilles("live")+vVgProf("suivi")}
function vEvalBtns(){const ds=classeDossiers||[],all=ds.flatMap(x=>x.carnets.filter(k=>k.pub!==false)),sj=sjActs(classe);
  let L=sj.length&&classe.seanceJour&&classe.seanceJour.date===today()?sj.map(id=>all.find(k=>k.id===id)||{id,titre:id===CA5_ID?"Cross training CA5":"Carnet"}):all;
  if(!ds.length)L=(classeActs||[]).map(a=>({id:a.id,titre:a.titre})).concat(Object.entries(ACTIVITES).map(([k,a])=>({id:k,titre:a.titre})));
  if(!L.length)return"";
  return`<div class="sd-eval">${L.map(k=>`<button class="btn primary" data-act="evalGo" data-a="${esc(k.id)}">🎯 Évaluation en direct${L.length>1?` · ${esc(k.titre||"Carnet")}`:""}</button>`).join("")}</div>`}
function vSeanceDash(){const c=classe,sj=c.seanceJour,on=lecOn(c),acts=sjActs(c),items=cxItems(),rep=getReperes(c.id);
  const dejà=new Set(),val=new Set();items.forEach(x=>(x.eleveUids||[]).forEach(u=>{dejà.add(u);if(x.valide)val.add(u)}));
  const enc=[...dejà].filter(u=>!val.has(u)).length,rien=eleves.filter(e=>!dejà.has(e.id));
  const nm=e=>`N°${e.numero}${rep[e.id]?" "+esc(rep[e.id]):""}`;
  const cpt=acts.length?`<div class="sd-cpt"><div class="sd-c sd-0"><b>${rien.length}</b><span>pas commencé${rien.length>1?"s":""}</span></div><div class="sd-c sd-1"><b>${enc}</b><span>en cours</span></div><div class="sd-c sd-2"><b>${val.size}</b><span>validé${val.size>1?"s":""}</span></div></div>
    ${rien.length&&rien.length<eleves.length?`<div class="sd-rien"><span class="hint">À relancer :</span> ${rien.map(e=>`<span class="chip">${nm(e)}</span>`).join(" ")}</div>`:""}`:"";
  const fin=sj.fin?new Date(sj.fin).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"";
  return`<section class="card stack sd" style="gap:10px"><div class="sec-h"><h3>${on?'<span class="live-dot" aria-hidden="true"></span> ':"🏁 "}${esc(sj.titre||"Leçon du jour")}</h3><span class="spacer"></span><span class="hint">${on?"en cours":"terminée à "+fin}</span></div>
    ${vPauseNote(c,on)}${cpt}${vEvalBtns()}${on?`<button class="btn big sd-end" data-act="sjEndAsk">🏁 Terminer la leçon</button>`:`<div class="row"><span class="hint" style="flex:1">Carnets en lecture seule (sauf « Toujours accessible »), chronos arrêtés, feuilles verrouillées.</span><button class="btn ghost small" data-act="sjReopen">Rouvrir la leçon</button></div>`}</section>`}
function sjEndAsk(){const c=classe,acts=sjActs(c),tit=id=>(CXF&&CXF.titres[id])||((classeDossiers||[]).flatMap(x=>x.carnets).find(k=>k.id===id)||{}).titre||(id===CA5_ID?"Cross training CA5":"Carnet");
  const libres=acts.filter(a=>carnetAcces(c,a)==="libre"),nbF=CXF&&CXF.cid===c.id?CXF.list.filter(s=>s.active).length:0;
  openModal(`<h3>Terminer la leçon ?</h3><ul class="miss" style="margin:0"><li>Les chronos encore lancés s'arrêtent.</li>${nbF?`<li>${nbF} feuille${nbF>1?"s":""} de match ${nbF>1?"sont verrouillées":"est verrouillée"}.</li>`:""}<li>Les carnets réglés sur « Pendant les leçons » passent en lecture seule.</li></ul>
    ${libres.length?`<div class="f"><span class="mlab">Ces carnets sont « Toujours accessibles ». Les fermer jusqu'à la prochaine leçon ?</span><div class="mchecks">${libres.map(a=>`<label><input type="checkbox" data-sjlock="${esc(a)}" checked> 📒 ${esc(tit(a))}</label>`).join("")}</div><p class="hint" style="margin:0">Décochez ceux que les élèves doivent pouvoir remplir hors des cours.</p></div>`:""}
    <div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-mact="sjEnd">🏁 Terminer</button></div>`,{type:"sjend"})}
async function sjEnd(locks){const c=classe,sj=c.seanceJour;if(!sj)return;const acc={...(c.carnetsAcces||{})};locks.forEach(a=>acc[a]="lecon");
  const nsj={...sj,fin:Date.now()},patch={seanceJour:nsj};if(locks.length)patch.carnetsAcces=acc;
  try{await fb.updateClasse(c.id,patch);Object.assign(c,patch);const cc=classes.find(x=>x.id===c.id);if(cc)Object.assign(cc,patch)}catch(e){toast(authMsg(e));return}
  let nf=0;const fs=CXF&&CXF.cid===c.id?CXF.list.filter(s=>s.active):[];await Promise.all(fs.map(s=>fb.updateSession(s.id,{active:false}).then(()=>{s.active=false;nf++}).catch(e=>console.warn(e))));
  let nc=0;try{nc=await fb.arreterChronos(me.uid,c.id)||0}catch(e){console.warn(e)}
  toast(`Leçon terminée${nc?` · ${nc} chrono${nc>1?"s":""} arrêté${nc>1?"s":""}`:""}${nf?` · ${nf} feuille${nf>1?"s":""} verrouillée${nf>1?"s":""}`:""}`);rerenderKeep()}
async function sjReopen(){const c=classe,sj=c.seanceJour;if(!sj)return;const f=new Date();f.setHours(23,59,59,0);const patch={seanceJour:{...sj,fin:f.getTime()}};
  try{await fb.updateClasse(c.id,patch);Object.assign(c,patch);const cc=classes.find(x=>x.id===c.id);if(cc)Object.assign(cc,patch);toast("Leçon rouverte jusqu'à ce soir");rerenderKeep()}catch(e){toast(authMsg(e))}}
function vLecBanner(){const L=classes.filter(lecOn);if(!L.length)return"";
  return L.map(c=>`<button class="lec-ban" data-act="openClasse" data-id="${c.id}"><span class="live-dot" aria-hidden="true"></span><span class="lb-t"><b>${esc(c.nom)} · ${esc(c.seanceJour.titre||"Leçon")} en cours</b><small>Voir les fiches et les matchs en direct</small></span><span class="lb-go">En séance →</span></button>`).join("")}
function vCorrTab(){if(!CX)return`<div class="card"><p style="margin:0">Chargement…</p></div>`;const rep=getReperes(classe.id);
  if(cxSeg()!=="carnets")return vCxSegs()+vCxQcm(cxSeg());
  const who=c=>{const e=eleves.find(x=>(c.eleves||[]).includes(x.id));return`<strong>${e?"N°"+e.numero:""}${e&&rep[e.id]?" · "+esc(rep[e.id]):""}</strong><div class="hint"><code>${esc(c.eleveLogin||"")}</code></div>`};
  const cards=CX.acts.map(a=>{const L=CX.list.filter(c=>c.activite===a.id),nb=L.filter(c=>!c.envoye).length;
    const juges={};L.forEach(c=>{if(c.coachUid&&c.jugeNote!=null){const j=juges[c.coachUid]=juges[c.coachUid]||{login:c.coachLogin,n:0,s:0,max:c.jugeMax,ec:0};j.n++;j.s+=c.jugeNote;j.ec+=c.ecarts||0}});
    const row=c=>`<tr class="cx-row" data-act="cxOpen" data-id="${esc(c.id)}"><td>${who(c)}</td><td>${c.page?"P"+c.page:""}<div class="hint">${c.date?fmtDate(c.date):""}</div></td>
      <td>${c.coachUid?`<b>${fmtN(c.jugeNote)} / ${fmtN(c.jugeMax)}</b><div class="hint">${c.ecarts||0} écart${(c.ecarts||0)>1?"s":""}</div>`:'<span class="hint">—</span>'}</td>
      <td>${cxStatut(c)}</td>
      <td class="cx-more"><button class="btn ghost small" data-act="cxMenu" data-id="${esc(c.id)}" aria-label="Plus d'actions">⋯</button></td></tr>`;
    /* 2026.11.30-12 : un dossier par date de séance (le plus récent en haut et ouvert) */
    const byD={};L.forEach(c=>{const k=c.date||"";(byD[k]=byD[k]||[]).push(c)});
    const dates=Object.keys(byD).sort((x,y)=>(y||"0").localeCompare(x||"0"));
    const jour=d=>{if(!d)return"Sans date";const t=new Date(d+"T12:00:00");return isNaN(t)?fmtDate(d):t.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})};
    const rows=dates.map((d,i)=>{const G=byD[d].sort((x,y)=>{const ex=eleves.find(e=>(x.eleves||[]).includes(e.id)),ey=eleves.find(e=>(y.eleves||[]).includes(e.id));return((ex&&ex.numero)||0)-((ey&&ey.numero)||0)}),b=G.filter(c=>!c.envoye).length;
      return`<details class="cx-dos"${i===0?" open":""}><summary><span class="cx-dic" aria-hidden="true">📁</span><span class="cx-dt"><b>${esc(jour(d))}</b><small>${G.length} carnet${G.length>1?"s":""}${b?` · ${b} brouillon${b>1?"s":""}`:" · tout envoyé"}</small></span></summary>
        <div class="scroll"><table class="suivi"><thead><tr><th>Élève</th><th>Page</th><th>Juge</th><th>Statut</th><th></th></tr></thead><tbody>${G.map(row).join("")}</tbody></table></div></details>`}).join("");
    const jl=Object.values(juges);
    return`<section class="card"><div class="sec-h"><h3>📒 ${esc(a.titre)}</h3><span class="spacer"></span><button class="btn ghost small" data-act="cxSuivi" data-a="${esc(a.id)}">Tous les carnets →</button></div>
      ${L.length?`<div class="cx-doss">${rows}</div>
      ${nb?`<div class="row" style="margin-top:10px"><button class="btn primary big" data-act="cxSendAll" data-a="${esc(a.id)}" style="width:100%">📤 Envoyer les corrections (${nb})</button></div>`:""}
      ${jl.length?`<div class="sec-h" style="margin-top:14px"><h3 style="font-size:1rem">⚖️ Notes de juge</h3><span class="hint">Calculées automatiquement à partir des écarts avec vos corrections</span></div>
        <div class="row" style="gap:6px">${jl.map(j=>`<span class="chip"><code>${esc(j.login||"")}</code> <b>${fmtN(Math.round(j.s/j.n*10)/10)} / ${fmtN(j.max)}</b> <span class="hint">· ${j.n} page${j.n>1?"s":""}, ${j.ec} écart${j.ec>1?"s":""}</span></span>`).join("")}</div>`:""}`
      :`<p class="hint" style="margin:0">Aucune correction pour l'instant. Touchez « Tous les carnets » puis « Corriger » sur une page.</p>`}</section>`}).join("");
  return`${vCxSegs()}<p class="hint" style="margin:0">Touchez un élève pour ouvrir sa correction · « ⋯ » pour l'envoyer seule ou la masquer. Rien n'est visible par l'élève avant l'envoi.</p>${cards||'<div class="card"><p style="margin:0">Aucun carnet dans cette classe.</p></div>'}${vCxFeuilles("fini")}`}
/* 2026.11.28-8 : accès des élèves à un carnet (par classe) : classes.carnetsAcces[activite] =
   "libre" (toujours modifiable, par défaut) · "lecon" (seulement le jour où il est dans la leçon du jour) · "verrou" (lecture seule) */
const CA_ACC=[["libre","🔓 Toujours accessible"],["lecon","📅 Pendant les leçons"],["verrou","🔒 Verrouillé"]];
const carnetAcces=(cl,act)=>((cl&&cl.carnetsAcces)||{})[act]||"libre";
function carnetOuvert(cl,act){const m=carnetAcces(cl,act);if(m==="verrou")return false;if(m==="libre")return true;
  const sj=cl&&cl.seanceJour;return!!(sj&&sj.date===today()&&(sj.carnets||[]).includes(act)&&(sj.fin||0)>Date.now())}
function vCxAcces(act,compact){const m=carnetAcces(classe,act);
  if(compact)return`<div class="cx-acc cx-acc-c"><span class="hint">Les élèves peuvent le remplir :</span><div class="cx-accb" role="radiogroup" aria-label="Accès des élèves au carnet">${CA_ACC.map(([k,l])=>`<button role="radio" aria-checked="${m===k}" class="${m===k?"on "+k:""}" data-act="cxAcc" data-a="${esc(act)}" data-k="${k}">${l}</button>`).join("")}</div></div>`;
  return`<div class="cx-acc"><span class="hint">Accès des élèves :</span><div class="cx-accb" role="radiogroup" aria-label="Accès des élèves au carnet">${CA_ACC.map(([k,l])=>`<button role="radio" aria-checked="${m===k}" class="${m===k?"on "+k:""}" data-act="cxAcc" data-a="${esc(act)}" data-k="${k}">${l}</button>`).join("")}</div>
    <p class="hint" style="margin:4px 0 0">${m==="verrou"?"Les élèves voient leur carnet mais ne peuvent plus rien modifier (ni leur coach).":m==="lecon"?"Modifiable seulement le jour où ce carnet est dans la leçon du jour ; le reste du temps, lecture seule.":"Les élèves peuvent le remplir à tout moment, même hors des leçons."}</p></div>`}
async function cxAcc(act,k){const acc={...(classe.carnetsAcces||{}),[act]:k};try{await fb.updateClasse(classe.id,{carnetsAcces:acc});classe.carnetsAcces=acc;const c=classes.find(x=>x.id===classe.id);if(c)c.carnetsAcces=acc;
  if(k==="verrou")fb.arreterChronos(me.uid,classe.id,[act]).then(n=>{if(n)toast(`${n} chrono${n>1?"s":""} arrêté${n>1?"s":""}`)}).catch(e=>console.warn(e));
  toast(k==="verrou"?"Carnet verrouillé pour les élèves":k==="lecon"?"Carnet accessible pendant les leçons seulement":"Carnet accessible à tout moment");rerenderKeep()}catch(e){toast(authMsg(e))}}
async function cxfLock(id,lock){const s=CXF&&CXF.list.find(x=>x.id===id);if(!s)return;const up=lock?{active:false}:{active:true,rouvertLe:today()};
  try{await fb.updateSession(id,up);Object.assign(s,up);toast(lock?"Feuille verrouillée : les élèves ne peuvent plus changer les scores":"Feuille déverrouillée pour aujourd'hui");rerenderKeep()}catch(e){toast(authMsg(e))}}
async function cxPatch(c,patch){const d={...c,...patch};d.visible=!!(d.envoye&&d.partage!==false);const up={...patch,visible:d.visible};
  try{await fb.updateCorrection(c.id,up);Object.assign(c,up);return true}catch(e){toast(authMsg(e));return false}}
async function cxOpen(id){const c=CX&&CX.list.find(x=>x.id===id);if(!c)return;await openSuivi(c.activite);if(route.name!=="suivi")return;
  const i=suivi.rows.findIndex(r=>r.c&&r.c.id===c.carnetId);if(i<0){toast("Carnet introuvable");return}openEleve(i);if(!data.seances.some(s=>s.id===c.sid)){toast("Page introuvable (supprimée ?)");return}cur=c.sid;corrStart("tab")}
function corrClick(a,b){
  if(a==="cxLive"){cxLive(b.dataset.id);return true}
  if(a==="cxLiveBack"){const cid=LIVEP_CID||(classe&&classe.id);LIVEP=null;if(cid)openClasse(cid,"seance");return true}
  if(a==="cxSeg"){cxSetSeg(b.dataset.k);return true}
  if(a==="cxqOk"){b.disabled=true;qaAutoriser(b.dataset.id).then(()=>cxqLoad());return true}
  if(a==="cxqZero"){confirmBox("Remettre à zéro ?","Tous les passages de cet élève (et son suivi d'examen) seront effacés : il pourra refaire le QCM s'il est ouvert.","Remettre à zéro",async()=>{try{await fb.deleteQcmRep(b.dataset.id).catch(x=>{if(x&&x.code!=="not-found")throw x});await fb.deleteQcmExam(b.dataset.id).catch(()=>{});closeModal();cxqLoad()}catch(x){closeModal();toast(authMsg(x))}},true);return true}
  if(a==="cxqEdit"){const id=b.dataset.id,did=b.dataset.d;if(!did){toast("Activité du QCM introuvable");return true}cxfStop();openDossierEd(did).then(()=>{if(dossier&&dossier.id===did)openQcmEd(id)});return true}
  if(a==="corrStart"){corrStart();return true}
  if(a==="corrExit"){corrExit();return true}
  if(a==="corrSend"){corrEnvoyer();return true}
  if(a==="cView"){const s=curS();if(s){CVIEW=CVIEW===s.id?null:s.id;rerenderKeep()}return true}
  if(a==="cxOpen"){cxOpen(b.dataset.id);return true}
  if(a==="cxMenu"){cxMenu(b.dataset.id);return true}
  if(a==="cxSuivi"){openSuivi(b.dataset.a);return true}
  if(a==="cxfReload"){cxfLoad().then(()=>rerenderKeep());return true}
  if(a==="cxAcc"){cxAcc(b.dataset.a,b.dataset.k);return true}
  if(a==="cxfLock"||a==="cxfOpenL"){cxfLock(b.dataset.id,a==="cxfLock");return true}
  if(a==="cxfVoir"){const s=CXF&&CXF.list.find(x=>x.id===b.dataset.id);if(s)cxfWatch(s);return true}
  if(a==="cxfEdit"){const s=CXF&&CXF.list.find(x=>x.id===b.dataset.id);if(!s)return true;cxfStop();const cid=classe.id;openFeuille(s.id,()=>openClasse(cid).then(()=>openCorrTab()));return true}
  if(a==="cxfOpen"){const s=CXF&&CXF.list.find(x=>x.id===b.dataset.id);if(!s)return true;const par=s.parId&&CXF.list.find(x=>x.id===s.parId),did=s.dossierId||(par&&par.dossierId),oid=s.outilId||(par&&par.outilId);cxfStop();
    if(did&&oid)openOutilProf(classe.id,did,oid,s.id);else{const cid=classe.id;openFeuille(s.id,()=>openClasse(cid).then(()=>openCorrTab()))}return true}
  if(a==="cxSend"){const c=CX.list.find(x=>x.id===b.dataset.id);if(c)cxPatch(c,{envoye:true,envoyeLe:new Date().toISOString()}).then(ok=>{if(ok){toast(c.visible?"Correction envoyée":"Correction envoyée (masquée pour l'élève)");rerenderKeep()}});return true}
  if(a==="cxSendAll"){const L=CX.list.filter(x=>x.activite===b.dataset.a&&!x.envoye);
    confirmBox("Envoyer les corrections ?",`${L.length} correction${L.length>1?"s":""} vont être distribuées. Seules celles cochées « Élève voit » seront visibles par les élèves.`,"Envoyer",async()=>{closeModal();let ok=0;for(const c of L)if(await cxPatch(c,{envoye:true,envoyeLe:new Date().toISOString()}))ok++;toast(`${ok} correction${ok>1?"s":""} envoyée${ok>1?"s":""}`);rerenderKeep()});return true}
  return false}
function corrField(el,e){
  if(el.dataset.corrvis!==undefined){if(e.type==="change")corrVisible(el.checked);return true}
  if(el.dataset.cxvis!==undefined){if(e.type==="change"){const c=CX&&CX.list.find(x=>x.id===el.dataset.cxvis);if(c)cxPatch(c,{partage:el.checked}).then(()=>rerenderKeep())}return true}
  return false}
/** Notes de juge d'un élève (en tant que juge / observateur) dans l'activité ouverte. */
function jugeDe(uid){const L=Object.values(CORRS).filter(c=>c.coachUid===uid&&c.jugeNote!=null);if(!L.length)return null;
  return{n:L.length,note:Math.round(L.reduce((a,c)=>a+c.jugeNote,0)/L.length*10)/10,max:L[0].jugeMax,ec:L.reduce((a,c)=>a+(c.ecarts||0),0)}}

/* ===================== Bac à sable : « ▶ Essayer » avec un carnet rempli (2026.11.21-2) =====================
   Données d'exemple, groupe factice déjà formé, vue observateur avec choix de l'observateur. Rien n'est enregistré. */
let SBXOBS=false;
const sbxOn=()=>PREVIEW&&!!SBX&&!!modeleEdit&&modeleEdit.tab==="apercu";
const SBX_LOGINS=["eleve-02","eleve-05","eleve-08","eleve-11","eleve-14","eleve-17"];
function sbxRand(seed){let x=seed*9301+49297;return()=>{x=(x*9301+49297)%233280;return x/233280}}
function sbxFillField(M,s,S,f,R){const o=s.valeurs[S.id],pick=a=>a[Math.floor(R()*a.length)],lab=norm(f.label);
  switch(f.type){
    case"pseudo":o[f.id]=f.qui==="juge"?"eleve-02":"eleve-01";break;
    case"calcul":break;
    case"texte":o[f.id]=/objectif|projet|but/.test(lab)?"Tenir mon allure jusqu'au bout":/echauf/.test(lab)?"Footing 5 min + gammes":"Exemple de réponse";break;
    case"texte_long":o[f.id]=/conseil|comment/.test(lab)?"Garde le dos droit et respire sur l'effort.":"J'ai bien tenu le rythme au début, je dois mieux gérer ma récupération à la fin.";break;
    case"nombre":o[f.id]=String(f.unite==="bpm"||/cardia|bpm/.test(lab)?150+Math.floor(R()*30):/tour/.test(lab)?4:5+Math.floor(R()*15));break;
    case"temps":o[f.id]=fmtT(80+Math.floor(R()*40));break;
    case"choix":o[f.id]=(f.options||[]).length?pick(f.options):"";break;
    case"echelle":o[f.id]=String(Math.round(f.min+(f.max-f.min)*(.4+R()*.4)));break;
    case"case":o[f.id]=R()>.35;break;
    case"compteur":o[f.id]=3+Math.floor(R()*10);break;
    case"tableau":{const nbMax=M.partage==="groupe"?Math.max(2,M.groupeMax||4):4,grp=(SBX&&SBX.grp)||(carnetDoc&&carnetDoc.logins)||SBX_LOGINS;
      o[f.id]=[0,1,2].map(i=>{const row={};f.colonnes.forEach(c=>{const lb=norm(c.label);
        if(c.type==="nombre"){const lo=c.min??(/personne|pyramide|membre|eleve|gymnaste/.test(lb)?2:1),hi=c.max??(/personne|pyramide|membre|eleve|gymnaste/.test(lb)?nbMax:/acro|point/.test(lb)?4:10);row[c.id]=String(lo+Math.floor(R()*(hi-lo+1)))}
        else if(c.type==="choix")row[c.id]=c.options[i%Math.max(1,c.options.length)]||"";
        else if(c.type==="temps")row[c.id]=fmtT(60+i*15);
        else if(c.type!=="membres")row[c.id]=["Roue","ATR","Pyramide à 3"][i]||"Élément "+(i+1)});
      f.colonnes.filter(c=>c.type==="membres").forEach(c=>{const n=c.nbCol?parseInt(row[c.nbCol])||2:2;row[c.id]=grp.filter(l=>l!=="élève essai"&&l!=="toi").slice(i%2,i%2+Math.max(0,n-1))});return row});break}
    case"passages":{const n=gNb(M,s,f),lap=85+Math.floor(R()*15);let t=0;o[f.id]=Array.from({length:n},(_,i)=>{t+=lap+Math.round((R()-.3)*8+i*1.5);return{passage:t,noRep:f.noRep&&R()>.7?1:0}});break}
    case"exercices":o[f.id]=[{...blankExo("haltero"),nom:"Thrusters",reps:"10",charge:"25"},{...blankExo("gym"),nom:"Burpees",reps:"12",niveau:"complet"},{...blankExo("cardio"),nom:"Rameur",reps:"15",niveau:"damper 5"}].slice(0,f.nb||3);break}}
function sbxFill(M,s,seed,onlyInd){const R=sbxRand(seed);gEnsure(M,s);
  M.sections.forEach(S=>{if(onlyInd&&!S.base)return;S.champs.forEach(f=>{if(f.type!=="resume"&&!f.nbChamp)sbxFillField(M,s,S,f,R)})});
  M.sections.forEach(S=>{if(onlyInd&&!S.base)return;S.champs.forEach(f=>{if(f.nbChamp)sbxFillField(M,s,S,f,R)})});
  M.criteres.filter(c=>c.calcul.type==="autoeval").forEach(c=>s.autoeval[c.id]=2+Math.floor(R()*2))}
const sbxCoach=M=>M.partage==="coach";
const sbxGroupe=M=>M.partage==="groupe";
/** Prépare l'essai : appelée par setPreview quand l'onglet « ▶ Essayer » est ouvert. */
function sbxSetup(){const base=MOD;SBX=SBX&&SBX.keep?SBX:{vue:"eleve",obs:0,mb:0,vide:false};SBX.keep=false;
  const s=data.seances[0];if(base.themes.length&&!s.theme)s.theme=base.themes[0].id;
  if(sbxGroupe(base)){const n=Math.max(2,Math.min(SBX_LOGINS.length,base.groupeMax||3)),L=["toi",...SBX_LOGINS.slice(0,n-1)];SBX.grp=L;SBX.mb=Math.min(SBX.mb,n-1);
    const sd=(SBX.seed||0)*17;if(!SBX.vide){sbxFill(base,s,1+sd,false);L.forEach((l,k)=>{const Mk=modFor(base,"sbx"+k);sbxFill(Mk,s,10+k+sd,true)})}
    sbxMember()}
  else{if(!SBX.vide)sbxFill(base,s,1+(SBX.seed||0)*17,false);if(sbxCoach(base)){s.coachLogin=SBX_LOGINS[SBX.obs];s.coachUid="sbx-obs"}}
  gEnsure(MOD,s)}
function sbxMember(){const base=normModele(modeleEdit.draft),k=SBX.mb;MOD=modFor(base,"sbx"+k);const others=SBX.grp.filter((l,i)=>i!==k);
  carnetDoc={groupe:true,membres:SBX.grp.map((l,i)=>"sbx"+i),logins:others.map(l=>l==="toi"?"élève essai":l)};gEnsure(MOD,data.seances[0])}
function vSbxBar(){const M=MOD,c=sbxCoach(M),g=sbxGroupe(M),hasObs=M.sections.some(S=>S.champs.some(f=>f.coach));
  return`<section class="card sbx-bar stack" style="gap:10px"><div class="row"><strong>🧪 Essai avec des données d'exemple</strong><span class="spacer"></span><button class="btn ghost small" data-act="sbxFill">↺ Nouvel exemple</button><button class="btn ghost small" data-act="sbxVide">Page vide</button></div>
  ${c?`<div class="seg2" style="grid-template-columns:1fr 1fr"><button data-act="sbxVue" data-v="eleve" aria-current="${SBX.vue==="eleve"}">👤 Vue élève</button><button data-act="sbxVue" data-v="obs" aria-current="${SBX.vue==="obs"}">📣 Vue observateur</button></div>
    <label class="f">Observateur<select data-sbx="obs">${SBX_LOGINS.map((l,i)=>`<option value="${i}" ${SBX.obs===i?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
    ${hasObs?"":`<p class="hint" style="margin:0">Aucune case n'est cochée « Remplie par le coach » : l'observateur n'a rien à remplir.</p>`}`:""}
  ${g?`<p style="margin:0">👥 Groupe factice formé : ${SBX.grp.map((l,i)=>`<span class="chip">${i===SBX.mb?"<b>":""}${esc(l==="toi"?"élève essai":l)}${i===SBX.mb?" (vous)</b>":""}</span>`).join(" ")}</p>
    ${M.sections.some(S=>S.base)?`<label class="f">Voir la page comme<select data-sbx="mb">${SBX.grp.map((l,i)=>`<option value="${i}" ${SBX.mb===i?"selected":""}>${esc(l==="toi"?"élève essai":l)}</option>`).join("")}</select></label><p class="hint" style="margin:0">Les parties individuelles changent selon l'élève choisi ; les parties collectives sont communes.</p>`:""}`:""}
  </section>`}
function vSbx(){const s=curS();if(SBX&&SBX.vue==="obs"&&sbxCoach(MOD)){const keep=coachCtx;coachCtx={eleveLogin:"élève essai"};SBXOBS=true;try{return vSbxBar()+gCoach(s,true)}finally{coachCtx=keep;SBXOBS=false}}
  return vSbxBar()+gSeance(s)}
function sbxClick(a,b){if(!modeleEdit)return false;
  if(a==="sbxVue"){SBX.vue=b.dataset.v;rerenderKeep();return true}
  if(a==="sbxFill"){SBX.vide=false;SBX.keep=true;SBX.seed=(SBX.seed||1)+1;setPreview();rerenderKeep();return true}
  if(a==="sbxVide"){SBX.vide=true;SBX.keep=true;setPreview();rerenderKeep();return true}
  return false}
function sbxField(el,e){if(el.dataset.sbx===undefined)return false;if(e.type!=="change")return true;const v=+el.value;
  if(el.dataset.sbx==="obs"){SBX.obs=v;const s=curS();s.coachLogin=SBX_LOGINS[v]}
  if(el.dataset.sbx==="mb"){SBX.mb=v;sbxMember()}rerenderKeep();return true}

/* --- Modèles : liste et éditeur avec l'IA --- */
let ca5Doc=null;
async function openModeles(){RETRY=()=>openModeles();go("loading");try{const all=await fb.listModeles(me.uid);ca5Doc=all.find(m=>m.id===ca5DocId(me.uid))||null;modeles=all.filter(m=>m.id!==ca5DocId(me.uid)).sort((a,b)=>String(a.titre).localeCompare(String(b.titre),"fr"));go("modeles")}catch(e){go("error",{msg:authMsg(e)})}}
async function openCa5(){RETRY=()=>openCa5();go("loading");try{await loadClasses();ca5Doc=await fb.getModele(ca5DocId(me.uid)).catch(()=>null);const d=ca5Doc||{};
  startEditor({id:ca5Doc?ca5Doc.id:null,fixedId:ca5DocId(me.uid),builtin:true,modele:d.modele||CA5_MODELE,brouillon:d.brouillon||null,statut:d.statut||"publie",publieLe:d.publieLe||null})}catch(e){go("error",{msg:authMsg(e)})}}
function vModeles(){const st=m=>m.modele&&m.statut!=="brouillon"?'<span class="chip" style="border-color:var(--d4);color:var(--d4)">Publié</span>':m.modele?'<span class="chip" style="border-color:var(--d2);color:#8a6400">Bac à sable · version publiée en ligne</span>':'<span class="chip">Bac à sable</span>';
  const c5=ca5Doc||{modele:CA5_MODELE,statut:"publie"},M5=c5.brouillon||c5.modele||CA5_MODELE;
  return`<div class="stack"><h2>Mes carnets</h2>
  <p class="hint" style="margin:-6px 0 0">Chaque carnet se modifie librement en bac à sable, puis se publie pour vos élèves. Pour une nouvelle activité, importez votre référentiel (et si vous voulez votre fiche d'observation) : l'IA prépare une ébauche.</p>
  <div class="list-s"><button class="s-item" data-act="openCa5" style="border-left-color:var(--accent)"><div><strong>Cross training · CA5</strong><div class="row" style="margin-top:4px;gap:6px">${st(c5)}<span class="hint">${ca5Doc?"Votre version":"Version d'origine"} · ${(M5.sections||[]).length} parties · ${(M5.criteres||[]).length} critères · toutes vos classes</span></div></div><span class="chip">Ouvrir →</span></button>
  ${modeles.map(m=>{const M=m.brouillon||m.modele||{};return`<button class="s-item" data-act="openModele" data-id="${m.id}" style="border-left-color:var(--accent)"><div><strong>${esc(m.titre)}</strong><div class="row" style="margin-top:4px;gap:6px">${st(m)}<span class="hint">${(M.sections||[]).length} parties · ${(M.criteres||[]).length} critères</span></div></div><span class="chip">Ouvrir →</span></button>`}).join("")}</div>
  <form class="card stack" id="gen-form" style="gap:10px"><h3>Nouveau carnet avec l'IA</h3>
    <label class="f">1. Référentiel d'évaluation (PDF ou photo)<input type="file" id="gen-file" accept="application/pdf,image/*"></label>
    <label class="f">2. Fiche d'observation / d'évaluation (facultatif)<input type="file" id="gen-fiche" accept="application/pdf,image/*"></label>
    <details><summary class="hint">Pas de fichier ? Coller le texte du référentiel</summary><textarea id="gen-text" placeholder="Texte du référentiel"></textarea></details>
    <label class="f">Vos consignes (facultatif)<textarea id="gen-cons" placeholder="ex. Séances de 1 h, 4 tours de 8 min, niveau terminale"></textarea></label>
    <div class="err" id="gen-err"></div>
    <button class="btn primary big" type="submit" ${iaBusy?"disabled":""}>${iaBusy?"L'IA lit vos documents…":"✨ Créer l'ébauche avec l'IA"}</button>${iaBusy?`<button type="button" class="btn ghost small" data-act="iaStop" style="margin-top:6px">✕ Annuler</button><p class="hint" style="margin:4px 0 0">Cela peut prendre 1 à 3 minutes (4 minutes au plus).</p>`:""}
    <button class="btn" type="button" data-act="mBlank">Partir d'un carnet vide</button>
    <p class="hint" style="margin:0">${IAKEY?"Gemini avec votre clé personnelle (votre propre quota gratuit).":"Gemini, quota gratuit partagé entre les profs de l'appli. Pour avoir votre propre quota, ajoutez votre clé Gemini dans « Compte »."} Comptez 30 secondes à 2 minutes.</p></form></div>`}

/* --- Éditeur : bac à sable / publié --- */
const newId=p=>p+"_"+Math.random().toString(36).slice(2,7);
function blankModele(){return{titre:"Nouvelle activité",ca:"",apsa:"",description:"",themes:[],sections:[{id:newId("s"),titre:"Ma séance",consigne:"",champs:[{id:newId("c"),type:"texte_long",label:"Ce que j'ai fait",aide:"",unite:"",requis:true}]}],criteres:[],bareme:{afl1:{max:12,table:[]}}}}
function leaveEditor(){PREVIEW=false;const d=modeleEdit&&modeleEdit.dossier;modeleEdit=null;if(d)openDossierEd(d);else openDossiers()}
function startEditor(doc){iaDraft="";iaFile=null;iaOpen=false;const pub=doc.modele?normModele(doc.modele):null,draft=normModele(doc.brouillon||doc.modele||blankModele());
  modeleEdit={dossier:doc.dossier||(dossierCtx&&route.name!=="carnet"?dossierCtx.id:null),id:doc.id||null,fixedId:doc.fixedId||null,builtin:!!doc.builtin,draft,pub,statut:pub&&doc.statut!=="brouillon"?"publie":"brouillon",publieLe:doc.publieLe||null,dirty:!doc.id&&!doc.builtin,tab:"seance"};
  modeleHist=[];ficheOpen=null;FFM={on:false,sel:null};setPreview();go("modele");loadFiches(true).then(()=>{if(route.name==="modele")rerenderKeep()})}
function setPreview(){MOD=normModele(modeleEdit.draft);PREVIEW=true;RO=false;carnetId=null;carnetDoc=null;const s={id:"apercu",ordre:1,date:today(),valide:false,epreuve:false,theme:MOD.themes[0]&&MOD.themes[0].id||"",valeurs:{},autoeval:{}};gEnsure(MOD,s);data={profil:{projet:"",repartition:"4-4"},seances:[s]};cur=s.id;if(modeleEdit&&modeleEdit.tab==="apercu")sbxSetup();else SBX=null}
const SB=()=>modeleEdit&&modeleEdit.statut==="brouillon";
function mIn(path,val,attrs="",label=""){return`<label class="f">${label}<input data-m="${path}" value="${esc(val??"")}" ${attrs}></label>`}
function mTa(path,val,label,attrs=""){return`<label class="f">${label}<textarea data-m="${path}" ${attrs}>${esc(val??"")}</textarea></label>`}
function mSel(path,val,opts,label,attrs=""){return`<label class="f">${label}<select data-m="${path}" ${attrs}>${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(val)?"selected":""}>${esc(l)}</option>`).join("")}</select></label>`}
function allFields(M,types){const out=[];M.sections.forEach(S=>S.champs.forEach(f=>{if(!types||types.includes(f.type))out.push([S.id+"."+f.id,`${S.titre} › ${f.label}`])}));return out}
/* 2026.11.30-8 : à quoi sert une case ? (critères qui la lisent, directement ou via une case calcul / tableau à double entrée) */
function critPathsOf(c){const k=c.calcul||{},o=[];if(k.source){o.push(k.source.champ);if(k.source.cible&&typeof k.source.cible==="object")o.push(k.source.cible.champ)}
  if(k.cible&&typeof k.cible==="object")o.push(k.cible.champ);if(k.champ)o.push(k.champ);(k.champs||[]).forEach(x=>o.push(x));if(k.condition&&k.condition.champ)o.push(k.condition.champ);return o.filter(Boolean)}
function fieldFeeds(M,q){const out=[];M.sections.forEach(S=>S.champs.forEach(f=>{const src=f.type==="calcul"?f.src||[]:f.type==="grille"?[...((f.lignes||{}).src||[]),...((f.colonnes||{}).src||[])]:[];if(src.some(x=>x.champ===q))out.push(S.id+"."+f.id)}));return out}
function caseUses(M,q,seen){seen=seen||new Set();if(seen.has(q))return[];seen.add(q);const r=[];M.criteres.forEach(c=>{if(critPathsOf(c).includes(q))r.push({c,via:null})});
  fieldFeeds(M,q).forEach(p=>caseUses(M,p,seen).forEach(u=>r.push({c:u.c,via:u.via||p})));const d=new Set();return r.filter(u=>!d.has(u.c.id)&&d.add(u.c.id))}
const CASE_NOTEE=f=>!["pseudo","resume"].includes(f.type);
function mUsesHTML(M,S,f){if(!CASE_NOTEE(f))return"";const q=S.id+"."+f.id,U=caseUses(M,q);
  return`<div class="m-uses${U.length?"":" warn"}">${U.length?`📊 Compte pour : ${U.map(u=>`<button class="m-use" data-act="mGoCrit" data-k="${esc(u.c.id)}"><span class="chip">${u.c.afl}</span> ${esc(u.c.label)}${u.via?` <small>via ${esc((gField(M,u.via)||{}).label||"")}</small>`:""}</button>`).join("")}`:"⚠️ Cette case ne compte pour aucune note."}
    <button class="btn small${U.length?" ghost":""}" data-act="mCritFrom" data-q="${esc(q)}">+ Critère avec cette case</button></div>`}
/* Critère pré-réglé à partir d'une case : le prof n'a plus qu'à ajuster les seuils */
function critFromCase(M,q){const f=gField(M,q);if(!f)return null;const k={id:newId("k"),afl:"AFL1",label:f.label||"Critère",descripteurs:["","","",""],points:[1,2,3,4]};
  const nums=["nombre","compteur","echelle","calcul","temps","choix"];
  if(nums.includes(f.type)){let sl=[3,2,1];if(f.type==="echelle"){const a=f.min??1,b=f.max??10,e=(b-a)/4;sl=[a+3*e,a+2*e,a+e].map(x=>Math.round(x*10)/10)}
    if(f.type==="choix"&&(f.options||[]).length){const v=f.options.map(o=>choixVal(f,o)).filter(Number.isFinite).sort((x,y)=>y-x);if(v.length>=3)sl=[v[0],v[1],v[2]]}
    k.calcul={type:"seuils",source:{champ:q},seuils:sl,sens:"haut"}}
  else if(f.type==="tableau"){const ch=(f.colonnes||[]).find(c=>c.type==="choix"&&(c.options||[]).length),nb=(f.colonnes||[]).find(c=>c.type==="nombre"||c.type==="temps");
    k.calcul=ch?{type:"seuils",source:{champ:q,colonne:ch.id,agg:"part",valeur:ch.options[0]},seuils:[75,50,25],sens:"haut"}:nb?{type:"seuils",source:{champ:q,colonne:nb.id,agg:"moyenne"},seuils:[3,2,1],sens:"haut"}:{type:"complet",champs:[q],seuils:[1,.85,.5]}}
  else if(f.type==="passages")k.calcul={type:"rythme",source:{champ:q,cible:60,tolerance:5}};
  else if(f.type==="grille")k.calcul={type:"grille",champ:q};
  else if(f.type==="exercices"&&M.themes.length)k.calcul={type:"reperes",source:{champ:q},min:3};
  else k.calcul={type:"complet",champs:[q],seuils:[1,.85,.5]};
  return k}
function mGoCrit(id){setTimeout(()=>{const el=document.getElementById("mk-"+id);if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1400)}},80)}
/* Constats envoyés à l'IA avec la demande du prof (2026.11.30-8) */
function mDiag(M){const o=[];M.sections.forEach(S=>S.champs.forEach(f=>{const q=S.id+"."+f.id;if(CASE_NOTEE(f)&&!["texte","texte_long"].includes(f.type)&&!caseUses(M,q).length)o.push(`la case « ${f.label} » (${q}, ${f.type}${f.coach?", remplie par le coach":""}) ne compte pour aucune note`);
    if(f.type==="calcul"&&!(f.src||[]).length)o.push(`la case calcul « ${f.label} » (${q}) n'a aucune case source`);if(f.type==="calcul"&&f.op==="formule"&&!fxOk(f.expr,(f.src||[]).length))o.push(`la formule de « ${f.label} » (${q}) est incorrecte : ${f.expr||"vide"}`)}));
  ["AFL1","AFL2","AFL3"].forEach(a=>{if(!M.criteres.some(c=>c.afl===a))o.push(`aucun critère pour ${a}`)});
  M.criteres.forEach(c=>{if(c.afl==="AFL1"&&c.calcul.type==="autoeval")o.push(`le critère AFL1 « ${c.label} » est en autoévaluation`)});
  if(M.gabarit){const P=ffPrep(M.gabarit);M.sections.forEach(S=>S.champs.forEach(f=>{if(f.type!=="resume"&&!P.paths.includes(S.id+"."+f.id))o.push(`la case « ${f.label} » n'a pas de place dans la mise en page (affichée sous la fiche)`)}));P.paths.forEach(q=>{if(!gField(M,q))o.push(`la mise en page cite une case qui n'existe plus : ${q}`)})}
  return o.slice(0,30)}
/* Résumé de la notation (onglet Critères) */
function mResume(M){const fx={autoeval:"✋ autoévaluation de l'élève",grille:"🧮 tableau à double entrée"},how=c=>fx[c.calcul.type]||"🤖 calcul automatique";
  const L=["AFL1","AFL2","AFL3"].map(a=>{const C=M.criteres.filter(c=>c.afl===a);const pm=a==="AFL1"?C.reduce((x,c)=>x+(c.calcul.type==="grille"?0:Math.max(...c.points)),0):0;
    return`<div class="m-res-afl"><div class="row" style="gap:6px"><span class="chip">${a}</span><strong>${a==="AFL1"?`sur ${M.bareme.afl1.max}`:"degré D1 à D4"}</strong>${a==="AFL1"&&pm?`<span class="hint">· ${fmtN(pm)} points de critères</span>`:""}</div>
      ${C.length?`<ul>${C.map(c=>`<li><button class="m-use" data-act="mGoCrit" data-k="${esc(c.id)}">${esc(c.label)}</button> <span class="hint">${how(c)}</span>${c.calcul.type!=="autoeval"&&!critPathsOf(c).length?' <b class="m-bad">⚠️ aucune case choisie</b>':""}</li>`).join("")}</ul>`:`<p class="m-bad" style="margin:4px 0 0">⚠️ Aucun critère : ${a==="AFL1"?"pas de note AFL1 dans le carnet.":"seul votre degré compte (écran Corriger)."}</p>`}</div>`}).join("");
  const orph=[];M.sections.forEach(S=>S.champs.forEach(f=>{if(CASE_NOTEE(f)&&!["texte","texte_long"].includes(f.type)&&!caseUses(M,S.id+"."+f.id).length)orph.push([S,f])}));
  return`<section class="card stack m-res" style="gap:10px"><h3>📋 Résumé de la notation</h3>${L}
    ${orph.length?`<div class="m-uses warn" style="display:block"><b>${orph.length} case${orph.length>1?"s":""} de mesure ne compte${orph.length>1?"nt":""} pour aucune note :</b><div class="row" style="gap:6px;margin-top:6px">${orph.map(([S,f])=>`<button class="btn small" data-act="mCritFrom" data-q="${esc(S.id+"."+f.id)}">+ ${esc(f.label)}</button>`).join("")}</div><div class="hint" style="margin-top:4px">Touchez une case pour créer le critère qui la note (vous réglerez ensuite les seuils).</div></div>`:""}
    ${mSel("arrondi",M.arrondi||"bas",Object.entries(ARRONDI_FR),"Degré AFL2 et AFL3 du carnet quand il y a plusieurs critères")}
    <p class="hint" style="margin:-4px 0 0">Dans l'écran Corriger, le degré que vous touchez remplace toujours celui du carnet.</p></section>`}
function mFieldEd(M,si,fi,f){const p=`sections.${si}.champs.${fi}`;let extra="";
  if(f.type==="choix")extra=mIn(p+".options",(f.options||[]).join(", "),'data-mt="list"',"Choix proposés (séparés par des virgules)");
  if(f.type==="echelle")extra=`<div class="grid2">${mIn(p+".min",f.min,'data-mt="num" inputmode="numeric"',"De")}${mIn(p+".max",f.max,'data-mt="num" inputmode="numeric"',"À")}</div>`;
  if(f.type==="tableau")extra=`<div class="f"><span class="mlab">Colonnes</span>${(f.colonnes||[]).map((c,ci)=>`<div class="mcol">${mIn(`${p}.colonnes.${ci}.label`,c.label,"","")}${mSel(`${p}.colonnes.${ci}.type`,c.type,[["texte","Texte"],["nombre","Nombre"],["temps","Temps"],["choix","Choix"],["membres","Partenaires du groupe"]],"","data-rerender")}<button class="btn ghost small" data-act="mDelCol" data-si="${si}" data-fi="${fi}" data-ci="${ci}" aria-label="Retirer la colonne">✕</button>${c.type==="choix"?`<div style="grid-column:1/-1">${mIn(`${p}.colonnes.${ci}.options`,(c.options||[]).join(", "),'data-mt="list"',"Choix (virgules)")}</div>`:""}
    ${c.type==="nombre"?`<div class="grid2" style="grid-column:1/-1">${mIn(`${p}.colonnes.${ci}.min`,c.min??"",'data-mt="num" inputmode="numeric"',"Minimum (facultatif)")}${mIn(`${p}.colonnes.${ci}.max`,c.max??"",'data-mt="num" inputmode="numeric"',"Maximum (facultatif)")}</div>`:""}
    ${c.type==="membres"?`<div style="grid-column:1/-1">${mSel(`${p}.colonnes.${ci}.nbCol`,c.nbCol||"",[["","Pas de limite"],...(f.colonnes||[]).filter(k=>k.type==="nombre").map(k=>[k.id,`Nombre de partenaires = « ${k.label} » − 1`])],"Combien de partenaires ?")}<p class="hint" style="margin:4px 0 0">L'élève coche ses partenaires dans la liste de son groupe (ou de sa classe).</p></div>`:""}</div>`).join("")}<button class="btn small" data-act="mAddCol" data-si="${si}" data-fi="${fi}" style="justify-self:start">+ Colonne</button></div>`;
  if(f.type==="exercices")extra=mIn(p+".nb",f.nb,'data-mt="num" inputmode="numeric" style="max-width:120px"',"Lignes au départ");
  if(f.type==="grille")extra=mGrilleEd(M,p,f);
  if(f.type==="calcul")extra=mCalcEd(M,p,si,fi,f);
  if(f.type==="pseudo")extra=mSel(p+".qui",f.qui||"eleve",[["eleve","L'élève qui pratique (propriétaire de la page)"],["juge","Le coach / juge / observateur"]],"Pseudo de qui ?","data-rerender")+`<p class="hint" style="margin:0">Jamais de nom ni de prénom : la case affiche le pseudo choisi dans l'appli, rempli automatiquement.</p>`;
  if(f.type==="resume"){const sr=f.src||{};extra=`${mSel(p+".src.exos",sr.exos||"",[["","—"],...allFields(M,["exercices"])],"Exercices résumés")}<div class="grid2">${mSel(p+".src.tours",sr.tours||"",[["","—"],...allFields(M,["nombre"])],"Nombre de tours")}${mSel(p+".src.temps",sr.temps||"",[["","—"],...allFields(M,["temps"])],"Temps par tour")}</div>`}
  if(f.type==="passages")extra=`<div class="grid2">${mIn(p+".nb",f.nb,'data-mt="num" inputmode="numeric"',"Nombre de tours")}${mSel(p+".nbChamp",f.nbChamp||"",[["","Nombre fixe"],...allFields(M,["nombre"])],"ou lu dans la case","data-rerender")}</div><label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-m="${p}.noRep" data-mt="bool" ${f.noRep?"checked":""} style="width:20px;height:20px"> Compteur de NO REP par tour</label>
    <label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-m="${p}.adapt" data-mt="bool" ${f.adapt?"checked":""} style="width:20px;height:20px"> Bouton adaptation par tour</label>`;
  return`<div class="mfield" id="mf-${esc(M.sections[si].id)}-${esc(f.id)}"><div class="mf-h"><span class="chip">${esc(G_TYPES[f.type]||f.type)}</span><span class="spacer"></span>
    <button class="btn ghost small" data-act="mUpChamp" data-si="${si}" data-fi="${fi}" aria-label="Monter">↑</button><button class="btn ghost small" data-act="mDownChamp" data-si="${si}" data-fi="${fi}" aria-label="Descendre">↓</button><button class="btn ghost small danger" data-act="mDelChamp" data-si="${si}" data-fi="${fi}" aria-label="Supprimer la case">✕</button></div>
    <div class="grid2">${mIn(p+".label",f.label,"","Intitulé")}${mSel(p+".type",f.type,Object.entries(G_TYPES),"Type de case","data-rerender")}</div>
    ${extra}${mUsesHTML(M,M.sections[si],f)}
    ${M.partage==="coach"&&!["resume","calcul","pseudo","grille"].includes(f.type)?`<label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-m="${p}.coach" data-mt="bool" ${f.coach?"checked":""} style="width:20px;height:20px"> 📣 Remplie par le coach</label>`:""}
    <details class="madv"><summary>Plus d'options</summary><div class="stack" style="gap:8px;margin-top:8px"><div class="grid2">${mIn(p+".unite",f.unite,"","Unité (facultatif)")}${mIn(p+".aide",f.aide,"","Aide pour l'élève")}</div>
    <label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-m="${p}.requis" data-mt="bool" ${f.requis?"checked":""} style="width:20px;height:20px"> Obligatoire pour valider</label></div></details></div>`}
function mCritEd(M,ci,c){const p=`criteres.${ci}`,cal=c.calcul||{type:"autoeval"};const nums=allFields(M,["nombre","temps","echelle","compteur","case","choix","tableau","passages","calcul"]);
  let cfg="";const srcF=cal.source&&gField(M,cal.source.champ);
  if(cal.type==="seuils"||cal.type==="ecart"){
    cfg+=mSel(p+".calcul.source.champ",cal.source&&cal.source.champ||"",[["","— choisir une case —"],...nums],"Case mesurée","data-rerender");
    if(srcF&&srcF.type==="tableau")cfg+=`<div class="grid2">${mSel(p+".calcul.source.colonne",cal.source.colonne||"",[["","—"],...(srcF.colonnes||[]).map(x=>[x.id,x.label])],"Colonne")}${mSel(p+".calcul.source.agg",cal.source.agg||"moyenne",Object.entries(AGG_FR),"Calcul","data-rerender")}</div>${(()=>{if(!["compte","part"].includes(cal.source.agg))return"";const col=(srcF.colonnes||[]).find(x=>x.id===cal.source.colonne);
      return col&&col.type==="choix"&&(col.options||[]).length?mSel(p+".calcul.source.valeur",cal.source.valeur||"",[["","— choisir la réponse —"],...col.options.map(o=>[o,o])],"Réponse comptée"):mIn(p+".calcul.source.valeur",cal.source.valeur||"","","Réponse comptée (texte exact)")})()}`;
    if(srcF&&srcF.type==="passages"){const cb=cal.source.cible;cfg+=`<div class="grid2">${mSel(p+".calcul.source.mesure",cal.source.mesure||"proportion_dans_cible",Object.entries(MES_FR),"Mesure")}${mIn(p+".calcul.source.tolerance",cal.source.tolerance??5,'data-mt="num" inputmode="numeric"',"Tolérance (s)")}</div>
      <div class="grid2"><label class="f">Temps visé par tour<select data-mcible="${ci}" data-where="source" data-rerender>${[["num","Valeur fixe"],...allFields(M,["temps","nombre"])].map(([v,l])=>`<option value="${v}" ${(typeof cb==="object"&&cb&&cb.champ===v)||(v==="num"&&typeof cb!=="object")?"selected":""}>${esc(l)}</option>`).join("")}</select></label>${typeof cb!=="object"||!cb?mIn(p+".calcul.source.cible",cb??60,'data-mt="num" inputmode="numeric"',"Secondes"):"<span></span>"}</div>`}
    if(cal.type==="ecart"){const cb=cal.cible;cfg+=`<div class="grid2"><label class="f">Comparée à<select data-mcible="${ci}" data-where="calcul" data-rerender>${[["num","Valeur fixe"],...nums].map(([v,l])=>`<option value="${v}" ${(typeof cb==="object"&&cb&&cb.champ===v)||(v==="num"&&typeof cb!=="object")?"selected":""}>${esc(l)}</option>`).join("")}</select></label>${typeof cb!=="object"||!cb?mIn(p+".calcul.cible",cb??0,'data-mt="num" inputmode="decimal"',"Valeur"):"<span></span>"}</div>`}
    if(cal.type==="seuils")cfg+=mSel(p+".calcul.sens",cal.sens||"haut",[["haut","Plus c'est haut, mieux c'est"],["bas","Plus c'est bas, mieux c'est"]],"Sens","data-rerender");
    const op=cal.type==="ecart"?"écart ≤":cal.sens==="bas"?"≤":"≥";
    cfg+=`<div class="grid3">${[0,1,2].map(k=>mIn(`${p}.calcul.seuils.${k}`,(cal.seuils||[])[k],'data-mt="num" inputmode="decimal"',`D${4-k} si ${op}`)).join("")}</div><p class="hint" style="margin:0">Sinon : D1.</p>`}
  if(cal.type==="rythme"){const cb=cal.source&&cal.source.cible,cond=cal.condition||{},cf=cond.champ&&gField(M,cond.champ);
    cfg=`${mSel(p+".calcul.source.champ",cal.source&&cal.source.champ||"",[["","— choisir —"],...allFields(M,["passages"])],"Temps de passage","data-rerender")}
    <div class="grid2"><label class="f">Temps visé par tour<select data-mcible="${ci}" data-where="source" data-rerender>${[["num","Valeur fixe"],...allFields(M,["temps","nombre"])].map(([v,l])=>`<option value="${v}" ${(typeof cb==="object"&&cb&&cb.champ===v)||(v==="num"&&typeof cb!=="object")?"selected":""}>${esc(l)}</option>`).join("")}</select></label>${mIn(p+".calcul.source.tolerance",cal.source&&cal.source.tolerance!=null?cal.source.tolerance:5,'data-mt="num" inputmode="numeric"',"Tolérance (s)")}</div>
    ${typeof cb!=="object"||!cb?mIn(p+".calcul.source.cible",cb??60,'data-mt="num" inputmode="numeric"',"Secondes"):""}
    <div class="grid2">${mSel(p+".calcul.condition.champ",cond.champ||"",[["","Aucune"],...allFields(M,["choix"])],"D1 aussi si la case…","data-rerender")}${cf?mSel(p+".calcul.condition.valeur",cond.valeur||"",[["",""],...(cf.options||[]).map(o=>[o,o])],"vaut"):"<span></span>"}</div>
    <p class="hint" style="margin:0">D4 : rythme tenu jusqu'au bout · D3 : décroche sur les 2 derniers tours · D2 : à partir de la moitié · D1 : avant, ou séance non terminée.</p>`}
  if(cal.type==="reperes")cfg=`<div class="grid2">${mSel(p+".calcul.source.champ",cal.source&&cal.source.champ||"",[["","— choisir —"],...allFields(M,["exercices"])],"Exercices")}${mIn(p+".calcul.min",cal.min||3,'data-mt="num" inputmode="numeric"',"Exercices vérifiés")}</div><p class="hint" style="margin:0">Compare répétitions et % du 1RM aux repères du thème choisi (onglet Infos). D4 : tous conformes, puis un degré de moins par exercice hors repère.</p>`;
  if(cal.type==="grille"){const gs=allFields(M,["grille"]);cfg=`${mSel(p+".calcul.champ",cal.champ||"",[["","— choisir le tableau —"],...gs],"Tableau à double entrée","data-rerender")}<p class="hint" style="margin:0">${gs.length?"La note lue dans le tableau compte directement pour l'AFL1 (sur le maximum du tableau) ; les degrés D1 à D4 suivent la part de la note obtenue.":"Ajoutez d'abord un bloc « 🧮 Tableau à double entrée » dans une partie de la page."}</p>`}
  if(cal.type==="complet")cfg=`<div class="f"><span class="mlab">Cases à remplir</span><div class="mchecks">${allFields(M).map(([v,l])=>`<label><input type="checkbox" data-mcomplet="${ci}" value="${v}" ${(cal.champs||[]).includes(v)?"checked":""}> ${esc(l)}</label>`).join("")}</div></div>`;
  return`<div class="mfield" id="mk-${esc(c.id)}"><div class="mf-h"><span class="chip">${esc(c.afl)}</span><strong style="flex:1;min-width:0">${esc(c.label)}</strong><button class="btn ghost small danger" data-act="mDelCrit" data-ci="${ci}" aria-label="Supprimer le critère">✕</button></div>
    <div class="grid2">${mSel(p+".afl",c.afl,[["AFL1","AFL1"],["AFL2","AFL2"],["AFL3","AFL3"]],"AFL","data-rerender")}${mIn(p+".label",c.label,"","Élément évalué")}</div>
    ${[0,1,2,3].map(d=>`<div class="mdeg"><span class="cell d${d+1}">D${d+1}</span><div class="stack" style="gap:4px">${mTa(`${p}.descripteurs.${d}`,c.descripteurs[d],"",'rows="2"')}${c.afl==="AFL1"?mIn(`${p}.conseils.${d}`,(c.conseils||[])[d]||"",'placeholder="Conseil affiché à l\'élève (facultatif)"',""):""}</div>${c.afl==="AFL1"?mIn(`${p}.points.${d}`,c.points[d],'data-mt="num" inputmode="decimal" style="width:70px"',"pts"):""}</div>`).join("")}
    ${mSel(p+".calcul.type",cal.type,[["autoeval","Autoévaluation de l'élève"],["seuils","Calcul automatique : seuils"],["ecart","Calcul automatique : écart à une valeur"],["complet","Calcul automatique : cases remplies"],["rythme","Calcul automatique : décrochage du rythme"],["reperes","Calcul automatique : repères du thème"],["grille","Calcul automatique : tableau à double entrée"]],"Correction","data-rerender")}${cfg}</div>`}
/* L'option 1RM n'a de sens qu'en cross training et en musculation (charges en % du maximum). */
const RM_ACT=/cross|muscu|halt|renfo|force athl|powerlift|ca5/;
function rmOk(M,E){if(E&&E.builtin)return true;const dz=typeof dossier!=="undefined"&&dossier&&(!E||!E.dossier||dossier.id===E.dossier)?dossier:{};return RM_ACT.test(norm([M.titre,M.apsa,dz.titre].join(" ")))}
function vModele(){const E=modeleEdit,M=E.draft,sb=SB(),pubDate=(()=>{const p=E.publieLe;if(!p)return"";const d=p.toDate?p.toDate():typeof p==="string"?new Date(p):null;return d&&!isNaN(d)?d.toLocaleDateString("fr-FR"):""})();
  const act=E.builtin?'<p class="hint" style="margin:0">Le carnet de cross training est disponible pour toutes vos classes.</p>':classes.map(c=>`<label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-actcls="${c.id}" ${E.id&&(c.activites||[]).includes(E.id)?"checked":""} ${E.id?"":"disabled"} style="width:20px;height:20px"> ${esc(c.nom)}</label>`).join("");
  const head=`<div class="row"><button class="btn ghost small" data-act="backModeles">← ${modeleEdit.dossier?"Activité":"Mes activités"}</button><span class="spacer"></span>${E.id?`<button class="btn danger small" data-act="delModele">${E.builtin?"Version d'origine":"Supprimer"}</button>`:""}${sb?`<button class="btn small" data-act="saveModele">${E.dirty?"Enregistrer":"Enregistré ✓"}</button>`:""}</div>
  <section class="class-hero"><span class="eyebrow">${esc(M.ca||"")}${M.apsa?" · "+esc(M.apsa):""}</span><h2>${esc(M.titre)}</h2>
    <div class="row" style="margin-top:8px">${sb?`<span class="chip" style="background:#fff3cd;color:#7a5a00;border-color:#f2d16b">🧪 Bac à sable</span>${E.pub?`<span class="hint" style="color:#cfd6dc">Les élèves utilisent la version publiée${pubDate?" du "+pubDate:""}.</span>`:`<span class="hint" style="color:#cfd6dc">Pas encore visible par les élèves.</span>`}`:`<span class="chip" style="background:#d9f2e4;color:#155c36;border-color:#8fd3ae">✅ Publié${pubDate?" le "+pubDate:""}</span><span class="hint" style="color:#cfd6dc">Les élèves remplissent cette version.</span>`}</div></section>`;
  if(!sb)return`<div class="stack">${head}
    <section class="card"><div class="row"><div style="flex:1;min-width:200px"><strong>Modifier ce carnet ?</strong><div class="hint">Repassez en bac à sable : les élèves gardent la version publiée et toutes leurs données jusqu'à ce que vous republiiez.</div></div><button class="btn primary" data-act="mSandbox">✏️ Repasser en bac à sable</button></div></section>
    <section class="card"><div class="sec-h"><h3>Fonctionnement</h3></div><p style="margin:0">${esc(PAGES_FR[M.pages])} · ${esc(PARTAGE_FR[M.partage])}${M.partage==="groupe"?` · ${M.noteGroupe?"parties collectives notées":"parties collectives non notées"}`:""}.</p></section>
    <h2 style="margin-top:6px">Aperçu élève</h2>${gSeance(curS())}</div>`;
  const tabs=[["seance","Page"],["infos","Réglages"],["criteres","Critères"],["apercu","▶ Essayer"]];
  let body="";
  if(E.tab==="seance")body=M.sections.map((S,si)=>`<section class="card sec"><div class="sec-h"><span class="num">${si+1}</span><h3>${esc(S.titre)}</h3><span class="spacer"></span><button class="btn ghost small" data-act="mUpSec" data-si="${si}" aria-label="Monter">↑</button><button class="btn ghost small" data-act="mDownSec" data-si="${si}" aria-label="Descendre">↓</button><button class="btn ghost small danger" data-act="mDelSec" data-si="${si}" aria-label="Supprimer la partie">✕</button></div>
      <div class="grid2">${mIn(`sections.${si}.titre`,S.titre,"","Titre de la partie")}${mIn(`sections.${si}.consigne`,S.consigne,"","Consigne pour l'élève")}</div>
      ${M.pages==="seance"?`<label class="row" style="gap:8px;font-weight:600;margin-top:6px"><input type="checkbox" data-m="sections.${si}.reprise" data-mt="bool" ${S.reprise?"checked":""} style="width:20px;height:20px"> Reprendre les réponses de la séance précédente</label>`:""}
      ${M.partage==="groupe"?mSel(`sections.${si}.portee`,S.portee||"collective",[["collective","👥 Collective : une seule réponse pour le groupe"],["individuelle","👤 Individuelle : chaque élève du groupe remplit la sienne"]],"Partie"):""}
      <div class="stack" style="gap:10px;margin-top:10px">${S.champs.map((f,fi)=>mFieldEd(M,si,fi,f)).join("")}</div>
      <div style="margin-top:10px">${vBlocs(si)}</div></section>`).join("")+`<button class="btn" data-act="mAddSec">+ Ajouter une partie</button>`;
  if(E.tab==="seance")body=(M.gabarit?ffEdCard(M):"")+verEdCard(M)+body;
  if(E.tab==="criteres")body=mResume(M)+`<p class="hint" style="margin:0">Chaque critère a 4 degrés. Choisissez s'il est corrigé automatiquement à partir d'une case, ou par l'autoévaluation de l'élève.${M.criteres.length?"":" Aucun critère : le carnet n'est pas noté."}</p>`+M.criteres.map((c,ci)=>mCritEd(M,ci,c)).join("")+`<button class="btn" data-act="mAddCrit">+ Ajouter un critère</button>
    <details class="card madv"><summary>Barème AFL1 (note sur ${M.bareme.afl1.max}, proportionnelle par défaut)</summary><div style="margin-top:10px">${mIn("bareme.afl1.max",M.bareme.afl1.max,'data-mt="num" inputmode="numeric" style="max-width:120px"',"Note maximale")}
    <p class="hint">Table de conversion (facultative) : à partir de tant de points, la note vaut… Sans table, la note est proportionnelle aux points.</p>
    ${M.bareme.afl1.table.map((r,ri)=>`<div class="mcol">${mIn(`bareme.afl1.table.${ri}.pts`,r.pts,'data-mt="num" inputmode="decimal"',"Points ≥")}${mIn(`bareme.afl1.table.${ri}.note`,r.note,'data-mt="num" inputmode="decimal"',"Note")}<button class="btn ghost small" data-act="mDelRow" data-ri="${ri}" aria-label="Retirer">✕</button></div>`).join("")}<button class="btn small" data-act="mAddRow">+ Ligne</button></div></details>`;
  if(E.tab==="infos")body=`<section class="card stack" style="gap:10px"><h3>Utilisation de la page</h3>
    ${mSel("pages",M.pages||"seance",Object.entries(PAGES_FR),"Une page du carnet sert…","data-rerender")}
    <p class="hint" style="margin:-4px 0 0">${M.pages==="cycle"?"Ex. construction d'un enchaînement d'acrosport : l'élève complète la même page tout au long du cycle.":M.pages==="plusieurs"?"L'élève crée une page et la complète sur plusieurs séances, puis la valide.":"Ex. cross training : une nouvelle page à chaque séance."}</p>
    ${mSel("partage",M.partage||"aucun",Object.entries(PARTAGE_FR),"Partage","data-rerender")}
    <p class="hint" style="margin:-4px 0 0">${M.partage==="groupe"?"Ex. acrosport, feuille de poule : les élèves forment leur groupe et remplissent les mêmes pages. Dans l'onglet Page, indiquez les parties individuelles.":M.partage==="coach"?"Ex. CA1, CA5 : un camarade remplit depuis son téléphone les cases cochées « Remplie par le coach ».":"Chaque élève remplit seul son carnet."}</p>
    ${M.partage==="coach"?`<div class="mfield stack" style="gap:6px"><strong>⚖️ Note de juge (observateur)</strong><div class="grid2">${mIn("juge.max",jugeCfg(M).max,'data-mt="num" inputmode="decimal"',"Note de juge sur")}${mIn("juge.perte",jugeCfg(M).perte,'data-mt="num" inputmode="decimal"',"Points perdus par écart")}</div><p class="hint" style="margin:0">Quand vous corrigez une page, chaque case du juge que vous déplacez lui retire ces points, automatiquement.</p></div>`:""}
    ${M.partage==="groupe"?`<label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-m="noteGroupe" data-mt="bool" ${M.noteGroupe!==false?"checked":""} style="width:20px;height:20px"> Noter les parties collectives (même note pour tout le groupe)</label><p class="hint" style="margin:-4px 0 0">Les critères liés aux parties individuelles donnent toujours une note à chaque élève.</p>
    <div class="grid2">${mIn("groupeMin",M.groupeMin||2,'data-mt="num" inputmode="numeric"',"Élèves par groupe : au moins")}${mIn("groupeMax",M.groupeMax||4,'data-mt="num" inputmode="numeric"',"au plus")}</div>`:""}</section>
    <section class="card stack" style="gap:10px"><h3>Présentation</h3>${mIn("titre",M.titre,"","Nom du carnet")}<div class="grid2">${mSel("ca",M.ca,[["",""],["CA1","CA1"],["CA2","CA2"],["CA3","CA3"],["CA4","CA4"],["CA5","CA5"]],"Champ d'apprentissage")}${mIn("apsa",M.apsa,"","APSA")}</div>${mTa("description",M.description,"Description pour l'élève")}
</section>
    <details class="card madv"${(rmOk(M,E)&&M.rm)||M.themes.length?" open":""}><summary>Options avancées : ${rmOk(M,E)?"1RM, ":""}thèmes au choix de l'élève</summary><div style="margin-top:10px">
    ${rmOk(M,E)?`<label class="row" style="gap:8px;font-weight:600;margin-bottom:12px"><input type="checkbox" data-m="rm" data-mt="bool" ${M.rm?"checked":""} style="width:20px;height:20px"> Les élèves notent leurs 1RM dans leur profil</label>`:""}
    <div class="sec-h"><h3>Thèmes au choix de l'élève</h3></div>${M.themes.map((t,ti)=>`<div class="mfield" style="margin-bottom:8px"><div class="mcol" style="margin:0">${mIn(`themes.${ti}.label`,t.label,"","Thème")}${mIn(`themes.${ti}.desc`,t.desc,"","Description")}<button class="btn ghost small" data-act="mDelTheme" data-ti="${ti}" aria-label="Retirer">✕</button></div>
      <div class="grid4">${mIn(`themes.${ti}.reps.0`,(t.reps||[])[0],'data-mt="num" inputmode="numeric"',"Rép. min")}${mIn(`themes.${ti}.reps.1`,(t.reps||[])[1],'data-mt="num" inputmode="numeric"',"Rép. max")}${mIn(`themes.${ti}.pct.0`,(t.pct||[])[0],'data-mt="num" inputmode="numeric"',"% 1RM min")}${mIn(`themes.${ti}.pct.1`,(t.pct||[])[1],'data-mt="num" inputmode="numeric"',"% 1RM max")}</div></div>`).join("")}
    <p class="hint" style="margin:0 0 8px">Repères facultatifs, utilisés par le critère « repères du thème ».</p><button class="btn small" data-act="mAddTheme">+ Thème</button></div></details>`;
  if(E.tab==="apercu")body=`<p class="hint" style="margin:0">Un carnet d'exemple déjà rempli : modifiez-le, puis « Tester la correction ». Rien n'est enregistré.</p>${vSbx()}`;
  return`<div class="stack">${head}
  <details class="card ia-box"${iaBusy||modeleHist.length||iaOpen||iaDraft||iaFile?" open":""}><summary class="sec-h"><h3>✨ Modifier en parlant à l'IA</h3><span class="hint">« ajoute un chrono pour le gainage », « enlève le bilan »…</span></summary><div class="sec-h" style="margin-top:8px">${modeleHist.length?`<span class="spacer"></span><button class="btn ghost small" data-act="iaUndo">↶ Annuler (${modeleHist.length})</button>`:""}</div>
    <p class="hint" style="margin:-4px 0 0">Donnez vos consignes de correction : l'IA modifie le bac à sable, vous vérifiez puis vous publiez.</p>
    <textarea id="ia-req" placeholder="ex. Ajoute la fréquence cardiaque à la fin de chaque tour · Le critère de régularité doit tolérer 3 s">${esc(iaDraft)}</textarea>
    ${iaFile?`<div class="row" style="gap:8px;align-items:center"><span class="hint" style="flex:1">📎 ${esc(iaFile.name)}</span><button type="button" class="btn ghost small" data-act="iaFileX" aria-label="Retirer le document">✕</button></div>`:`<label class="f">Joindre un document (facultatif)<input type="file" id="ia-file" accept="application/pdf,image/*"></label>`}
    <div class="err" id="ia-err"></div><button class="btn primary" data-act="iaEdit" ${iaBusy?"disabled":""}>${iaBusy?"L'IA modifie le carnet…":"Envoyer à l'IA"}</button>${iaBusy?`<button type="button" class="btn ghost small" data-act="iaStop" style="margin-top:6px">✕ Annuler</button><p class="hint" style="margin:4px 0 0">Cela peut prendre 1 à 3 minutes (4 minutes au plus).</p>`:""}</details>
  <div class="m-split${E.tab==="apercu"?" solo":""}"><div class="m-left stack"><div class="seg2" style="grid-template-columns:repeat(4,minmax(0,1fr))">${tabs.map(([k,l])=>`<button data-act="mTab" data-t="${k}" aria-current="${E.tab===k}">${l}</button>`).join("")}</div>
  ${body}</div>${E.tab==="apercu"?"":`<aside class="m-live"><div class="m-ph-h"><span>📱 Aperçu élève en direct</span><span class="hint">touchez une case pour la retrouver</span></div><div class="m-phone" id="m-live">${gSeance(curS())}</div></aside>`}</div>
  <div class="valid-bar"><button class="btn big go-valid" style="--th:var(--d4)" data-act="mPublish"><span>✅ Valider et publier</span><small>${E.pub?"Remplace la version des élèves · leurs données sont conservées":"Le carnet apparaît pour les élèves des classes activées"}</small></button></div></div>`}
const fileToB64=f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(",")[1]);r.onerror=ko;r.readAsDataURL(f)});
async function iaGenerer(){const fv=id=>{const x=$(id);return x&&x.files?x.files[0]:null},f1=fv("#gen-file"),f2=fv("#gen-fiche"),texte=(($("#gen-text")||{}).value||"").trim(),consignes=(($("#gen-cons")||{}).value||"").trim(),mode=(($("#gen-form")||{}).dataset||{}).mode||"ref",err=$("#gen-err");err.textContent="";
  if(mode==="ref"&&!f1&&!texte){err.textContent="Ajoutez le référentiel (fichier ou texte).";return}
  if((mode==="photo"||mode==="fidele")&&!f2){err.textContent="Prenez en photo ou choisissez votre fiche.";return}
  if(mode==="phrase"&&consignes.length<8){err.textContent="Décrivez votre carnet en une ou deux phrases.";return}
  if((f1&&f1.size>15e6)||(f2&&f2.size>15e6)){err.textContent="Fichier trop lourd (15 Mo maximum chacun).";return}
  iaBusy=true;render();
  try{const ia=await import("./ia.js?v=2026.12.07-13");const fichiers=[];
    if(f1)fichiers.push({role:"referentiel",mime:f1.type||"application/pdf",base64:await fileToB64(f1)});
    if(f2)fichiers.push({role:"fiche",mime:f2.type||"application/pdf",base64:await fileToB64(f2)});
    let m;if(mode==="fidele"){const r=await ia.genererFicheFidele({fichiers,consignes,cle:IAKEY});m=r&&r.modele?r.modele:r;if(!r||!r.gabarit||!r.gabarit.html)throw new Error("Réponse de l'IA illisible.");m.gabarit=r.gabarit;if(r.versions&&!m.versions)m.versions=r.versions;m.partage=m.partage==="groupe"?"groupe":"coach";
      try{const pr=/pdf/i.test(f2.type)||/\.pdf$/i.test(f2.name)?await pdfParts(f2,()=>{}):{type:"images",parts:await imageParts(f2)};m.gabarit.ficheId=await fb.addFiche({profId:me.uid,activite:dossier?dossier.id:"",titre:"Fiche d'origine · "+String(m.titre||f2.name).slice(0,60),type:pr.type,origine:true},pr.parts)}catch(x){console.warn("fiche d'origine",x)}}
    else m=await ia.genererModele({fichiers,texte:texte.slice(0,60000),consignes,cle:IAKEY,mode});iaBusy=false;dosGen=false;startEditor({modele:null,brouillon:iaGrilleAfl(m)});toast("Ébauche prête : modifiez-la en bac à sable, puis publiez")}
  catch(e){console.error(e);iaBusy=false;render();let msg=String(e&&e.message||e);try{const ia=await import("./ia.js?v=2026.12.07-13");msg=ia.iaMessage(e)}catch(x){}const el=$("#gen-err");if(el)el.textContent=msg}}
/* Après l'IA : un tableau à double entrée que rien ne lit donne la note de l'AFL1 (jamais une autoévaluation) — 2026.11.21-16 */
function iaInfo(t){openModal(`<h3>✨ Ce que l'IA a fait</h3><p>${esc(t)}</p><p class="hint">Vérifiez dans l'aperçu, puis publiez. « ↶ Annuler » revient à la version d'avant.</p><div class="row"><span class="spacer"></span><button class="btn primary" data-mact="close">OK</button></div>`)}
function iaGrilleAfl(m){if(!m||!Array.isArray(m.sections)||!Array.isArray(m.criteres))return m;
  const G=m.sections.flatMap(S=>(S.champs||[]).filter(c=>c&&c.type==="grille").map(c=>S.id+"."+c.id));if(!G.length)return m;
  const used=new Set(m.criteres.filter(c=>c&&c.calcul&&c.calcul.type==="grille").map(c=>c.calcul.champ));const libre=G.filter(g=>!used.has(g));if(!libre.length)return m;
  const c=m.criteres.find(c=>c&&/AFL\s*1/i.test(String(c.afl||""))&&(!c.calcul||c.calcul.type==="autoeval"));if(c)c.calcul={type:"grille",champ:libre[0]};return m}
async function iaModifier(){const ta=$("#ia-req");if(ta)iaDraft=ta.value;const req=iaDraft.trim(),err=$("#ia-err");if(!req){err.textContent="Écrivez votre demande.";return}
  const fl=iaFile||($("#ia-file")&&$("#ia-file").files[0])||null;if(fl&&fl.size>15e6){err.textContent="Fichier trop lourd (15 Mo maximum).";return}
  let fichiers=[];try{if(fl)fichiers=[{mime:fl.type||"application/pdf",base64:await fileToB64(fl)}]}catch(x){}
  iaBusy=true;rerenderKeep();
  try{const ia=await import("./ia.js?v=2026.12.07-13");const g0=modeleEdit.draft.gabarit;const dg=mDiag(normModele(modeleEdit.draft));const m=await ia.modifierModele(normModele(modeleEdit.draft),req+(dg.length?"\n\nCONSTATS AUTOMATIQUES DE L'APPLI (à corriger si la demande s'y rapporte) :\n- "+dg.join("\n- "):""),IAKEY,fichiers);const chg=m&&typeof m._changements==="string"?m._changements.trim().slice(0,400):"";if(m)delete m._changements;const v0=modeleEdit.draft.versions;if(v0&&m&&!("versions" in m))m.versions=v0;if(g0&&m&&!m.gabarit)m.gabarit=g0;else if(g0&&m&&m.gabarit&&g0.ficheId)m.gabarit.ficheId=g0.ficheId;modeleHist.push(clone(modeleEdit.draft));modeleEdit.draft=normModele(iaGrilleAfl(m));modeleEdit.dirty=true;iaBusy=false;iaDraft="";iaFile=null;iaOpen=true;setPreview();rerenderKeep();if(chg)iaInfo(chg);else toast("Carnet modifié par l'IA : vérifiez-le")}
  catch(e){console.error(e);iaBusy=false;rerenderKeep();let msg=String(e&&e.message||e);try{const ia=await import("./ia.js?v=2026.12.07-13");msg=ia.iaMessage(e)}catch(x){}const el=$("#ia-err");if(el){el.textContent=msg;$("#ia-req").value=req}}}
async function saveModele(quiet){const E=modeleEdit,M=normModele(E.draft);E.draft=M;
  try{if(E.id)await fb.updateModele(E.id,{titre:M.titre,ca:M.ca,brouillon:M,statut:E.statut});
    else if(E.fixedId){await fb.setModele(E.fixedId,{profId:me.uid,titre:M.titre,ca:M.ca,brouillon:M,modele:E.pub||null,statut:E.statut});E.id=E.fixedId}
    else{E.id=await fb.createModele({profId:me.uid,titre:M.titre,ca:M.ca,brouillon:M,modele:null,statut:"brouillon"});if(E.dossier)await dosAddCarnet(E.id)}
    E.dirty=false;if(!quiet)toast("Brouillon enregistré");rerenderKeep();return true}catch(e){toast(authMsg(e));return false}}
async function publierModele(){const E=modeleEdit,M=normModele(E.draft);E.draft=M;
  const prob=[];if(!M.criteres.some(c=>c.afl==="AFL1"))prob.push("aucun critère AFL1");M.criteres.forEach(c=>{if(c.descripteurs.some(d=>!d.trim()))prob.push(`descripteurs vides pour « ${c.label} »`)});
  const go2=async()=>{try{if(!E.id){E.statut="brouillon";if(!await saveModele(true))return}
      await fb.updateModele(E.id,{titre:M.titre,ca:M.ca,brouillon:M,modele:M,statut:"publie",publieLe:new Date().toISOString()});
      E.pub=M;E.statut="publie";E.publieLe={toDate:()=>new Date()};E.dirty=false;closeModal();setPreview();toast("Carnet publié pour les élèves");rerenderKeep()}catch(e){closeModal();toast(authMsg(e))}};
  confirmBox("Publier ce carnet ?",`${E.pub?"Les élèves passeront à cette nouvelle version. Les réponses déjà saisies sont conservées ; une case supprimée n'est plus affichée.":"Il apparaîtra pour les élèves des classes activées."}${prob.length?`<br><br><strong>À vérifier :</strong> ${esc(prob.join(" ; "))}.`:""}`,"Publier",go2)}
function mutDraft(fn,rr=true){const M=modeleEdit.draft;fn(M);modeleEdit.dirty=true;setPreview();if(rr)rerenderKeep()}
function mClick(a,b){if(a==="mBlank"){startEditor({modele:null,brouillon:blankModele()});return true}if(!modeleEdit)return false;const si=+b.dataset.si,fi=+b.dataset.fi,ci=+b.dataset.ci,mv=(arr,i,d)=>{const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]]};
  switch(a){
    case"mTab":modeleEdit.tab=b.dataset.t;if(modeleEdit.tab==="apercu"){SBX=null;setPreview()}else setPreview();render();return true;
    case"mSandbox":modeleEdit.statut="brouillon";(modeleEdit.id?fb.updateModele(modeleEdit.id,{statut:"brouillon"}):saveModele(true)).catch(x=>toast(authMsg(x)));modeleEdit.tab="seance";render();toast("Bac à sable : les élèves gardent la version publiée");return true;
    case"mPublish":publierModele();return true;
    case"mAddSec":mutDraft(M=>M.sections.push({id:newId("s"),titre:"Nouvelle partie",consigne:"",champs:[]}));return true;
    case"mDelSec":confirmBox("Supprimer cette partie ?","Ses cases ne seront plus affichées. Les réponses déjà saisies restent enregistrées.","Supprimer",async()=>{closeModal();mutDraft(M=>M.sections.splice(si,1))},true);return true;
    case"mUpSec":mutDraft(M=>mv(M.sections,si,-1));return true;
    case"mDownSec":mutDraft(M=>mv(M.sections,si,1));return true;
    case"mAddChamp":mutDraft(M=>M.sections[si].champs.push({id:newId("c"),type:"nombre",label:"Nouvelle case",aide:"",unite:"",requis:true}));return true;
    case"mDelChamp":mutDraft(M=>M.sections[si].champs.splice(fi,1));return true;
    case"mUpChamp":mutDraft(M=>mv(M.sections[si].champs,fi,-1));return true;
    case"mDownChamp":mutDraft(M=>mv(M.sections[si].champs,fi,1));return true;
    case"mAddCol":mutDraft(M=>{const f=M.sections[si].champs[fi];f.colonnes=f.colonnes||[];f.colonnes.push({id:newId("k"),type:"texte",label:"Colonne",options:[]})});return true;
    case"mDelCol":mutDraft(M=>M.sections[si].champs[fi].colonnes.splice(ci,1));return true;
    case"mAddCrit":mutDraft(M=>M.criteres.push({id:newId("k"),afl:"AFL1",label:"Nouveau critère",descripteurs:["","","",""],points:[1,2,3,4],calcul:{type:"autoeval"}}));return true;
    case"mDelCrit":mutDraft(M=>M.criteres.splice(ci,1));return true;
    case"mCritFrom":{const k=critFromCase(modeleEdit.draft,b.dataset.q);if(!k)return true;modeleEdit.tab="criteres";mutDraft(M=>M.criteres.push(k));mGoCrit(k.id);toast("Critère créé : réglez l'AFL, les descripteurs et les seuils");return true}
    case"mGoCrit":if(modeleEdit.tab!=="criteres"){modeleEdit.tab="criteres";setPreview();render()}mGoCrit(b.dataset.k);return true;
    case"mAddTheme":mutDraft(M=>M.themes.push({id:newId("t"),label:"Thème",desc:""}));return true;
    case"mDelTheme":mutDraft(M=>M.themes.splice(+b.dataset.ti,1));return true;
    case"mAddRow":mutDraft(M=>M.bareme.afl1.table.push({pts:0,note:0}));return true;
    case"mDelRow":mutDraft(M=>M.bareme.afl1.table.splice(+b.dataset.ri,1));return true;
    case"mBlank":startEditor({modele:null,brouillon:blankModele()});return true}
  return false}
function mField(el,e){if(!modeleEdit||route.name!=="modele")return false;const M=modeleEdit.draft;
  if(el.dataset.mcomplet!==undefined){if(e.type!=="change")return true;const c=M.criteres[+el.dataset.mcomplet].calcul;c.champs=c.champs||[];el.checked?c.champs.push(el.value):c.champs=c.champs.filter(x=>x!==el.value);modeleEdit.dirty=true;return true}
  if(el.dataset.mcible!==undefined){if(e.type!=="change")return true;const c=M.criteres[+el.dataset.mcible].calcul,tgt=el.dataset.where==="source"?c.source:c;tgt.cible=el.value==="num"?(el.dataset.where==="source"?60:0):{champ:el.value};modeleEdit.dirty=true;rerenderKeep();return true}
  if(el.dataset.mgsrc!==undefined){if(e.type!=="change")return true;const ax=el.dataset.mgsrc.split(".").reduce((o,k)=>o[k],M);const[ch,col]=el.value.split("#");ax.src=(ax.src||[]).filter(x=>!(x.champ===ch&&(x.colonne||"")===(col||"")));if(el.checked)ax.src.push(col?{champ:ch,colonne:col}:{champ:ch});modeleEdit.dirty=true;return true}
  if(el.dataset.m===undefined)return false;
  const path=el.dataset.m,t=el.dataset.mt;let v=t==="bool"?el.checked:el.value;
  if(t==="num")v=el.value===""?"":num(el.value);if(t==="list")v=el.value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean);if(t==="list"&&/\.(lignes|colonnes)\.seuils$/.test(path))v=numsOf(v);if(t==="tlist"){v=el.value.split(/[;\n]/).map(x=>x.trim());while(v.length&&!v[v.length-1])v.pop()}
  setPath(M,path,v);modeleEdit.dirty=true;if(path==="versions.nb"&&e.type==="change")rerenderKeep();
  if(/\.cap\.champ$/.test(path)&&!v){const o=path.split(".").slice(0,-2).reduce((o,k)=>o&&o[k],M);if(o&&o.cap){o.cap.champ="";}}
  if(gCapSync(M)&&e.type==="change")rerenderKeep();
  if(/\.type$/.test(path)&&/^sections\.\d+\.champs\.\d+\.type$/.test(path)&&e.type==="change"){const[, si,fi]=path.match(/sections\.(\d+)\.champs\.(\d+)/);const f=M.sections[+si].champs[+fi];
    if(v==="tableau"&&!(f.colonnes&&f.colonnes.length))f.colonnes=[{id:newId("k"),type:"texte",label:"Colonne",options:[]}];if(v==="passages"&&!f.nb)f.nb=4;if(v==="exercices"&&!f.nb)f.nb=3;if(v==="resume")f.src=f.src||{exos:(allFields(normModele(M),["exercices"])[0]||[""])[0],tours:"",temps:""};if(v==="echelle"){f.min=f.min||1;f.max=f.max||10}if(v==="choix"&&!f.options)f.options=[]}
  if(/^criteres\.\d+\.calcul\.type$/.test(path)&&e.type==="change"){const ci=+path.split(".")[1],c=M.criteres[ci],first=(allFields(normModele(M),["nombre","temps","compteur","echelle"])[0]||[""])[0];
    c.calcul=v==="seuils"?{type:"seuils",source:{champ:first},sens:"haut",seuils:[3,2,1]}:v==="ecart"?{type:"ecart",source:{champ:first},cible:0,seuils:[1,2,3]}:v==="complet"?{type:"complet",champs:[],seuils:[1,.85,.5]}:v==="rythme"?{type:"rythme",source:{champ:(allFields(normModele(M),["passages"])[0]||[""])[0],cible:60,tolerance:5}}:v==="reperes"?{type:"reperes",source:{champ:(allFields(normModele(M),["exercices"])[0]||[""])[0]},min:3}:{type:"autoeval"}}
  if(/calcul\.condition\.champ$/.test(path)&&e.type==="change"){const c=M.criteres[+path.split(".")[1]].calcul;if(!v)delete c.condition;else c.condition={champ:v,valeur:""}}
  if(/calcul\.source\.champ$/.test(path)&&e.type==="change"){const ci=+path.split(".")[1],c=M.criteres[ci].calcul,f=gField(normModele(M),v);
    if(f&&f.type==="passages"){c.source.mesure=c.source.mesure||"proportion_dans_cible";if(c.source.cible===undefined)c.source.cible=60;c.source.tolerance=c.source.tolerance??5}
    if(f&&f.type==="tableau"){c.source.colonne=c.source.colonne||(f.colonnes[0]&&f.colonnes[0].id);c.source.agg=c.source.agg||"moyenne"}}
  if(e.type==="change"&&el.dataset.rerender!==undefined)rerenderKeep();
  return true}

async function toggleActivite(cid,on){const c=classes.find(x=>x.id===cid);if(!c||!modeleEdit.id)return;const a=new Set(c.activites||[]);on?a.add(modeleEdit.id):a.delete(modeleEdit.id);
  try{await fb.updateClasse(cid,{activites:[...a]});c.activites=[...a];toast(on?`Activé pour ${c.nom}`:`Retiré de ${c.nom}`)}catch(e){toast(authMsg(e))}}

/* --- Événements des carnets génériques --- */
function gClick(a,b,s){const sec=b.dataset.sec,fid=b.dataset.f,i=+b.dataset.i;
  if(a==="gLvl"){if(!RO&&s&&!s.valide)gModalLvl(b.dataset.c,+b.dataset.d);return true}
  if(a==="gTest"){if(s){s.valide=!s.valide;rerenderKeep();if(s.valide){const c=$("#corr");if(c)c.scrollIntoView({behavior:"smooth",block:"start"})}}return true}
  if(RO||!s||s.valide)return["gCnt","gAddRow","gDelRow","gPas","gNr","gAdapt","gValidate","gObsPas"].includes(a);
  if(a==="gObsPas"){const k=b.dataset.k;if(!k||!(elapsed()>0))return true;
    /* 2026.11.30-2 : temps final (« 🏁 Arrivée ») : on fige le temps au moment du clic, on demande confirmation, puis on note le temps et on arrête le chrono. */
    if(b.dataset.fin){const t=Math.floor(elapsed());
      confirmBox("Temps final ?",`Noter <strong>${fmtT(t)}</strong> comme temps final et arrêter le chrono ?`,"Oui, arrêter",()=>{closeModal();
        if(chrono.run){chrono.acc+=Date.now()-chrono.start;chrono.run=false;chPersist()}
        setPath(data,k,fmtT(t));gAutoCap(MOD,s);save();rerenderKeep()});return true}
    setPath(data,k,fmtT(Math.floor(elapsed())));save();rerenderKeep();return true}
  if(a==="gCnt"){s.valeurs[sec][fid]=Math.max(0,(num(s.valeurs[sec][fid])||0)+(+b.dataset.d));save();rerenderKeep();return true}
  if(a==="gAddRow"){const f=gField(MOD,sec+"."+fid);s.valeurs[sec][fid].push(f.type==="exercices"?blankExo("gym"):Object.fromEntries(f.colonnes.map(c=>[c.id,""])));save();rerenderKeep();return true}
  if(a==="gAdapt"){gModalAdapt(sec,fid,i);return true}
  if(a==="gDelRow"){s.valeurs[sec][fid].splice(i,1);gEnsure(MOD,s);save();rerenderKeep();return true}
  if(a==="gPas"){const t=s.valeurs[sec][fid][i];if(!(num(t.passage)>0)&&b.classList.contains("next")&&elapsed()>0){t.passage=Math.round(elapsed()*10)/10;save();rerenderKeep()}else gModalPas(sec,fid,i);return true}
  if(a==="gNr"){const t=s.valeurs[sec][fid][i];t.noRep=Math.max(0,(num(t.noRep)||0)+(+b.dataset.d));save();rerenderKeep();return true}
  if(a==="gValidate"){if(gAutoFin(MOD,s)){save();rerenderKeep()}const m=gMissing(MOD,s);
    openModal(m.length?`<h3>Il manque des éléments</h3><ul class="miss">${m.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><p class="hint" style="margin:0">Les critères incomplets ne rapporteront pas de points. Une fois validée, la séance ne peut plus être modifiée.</p><div class="grid2"><button class="btn" data-mact="close">Compléter</button><button class="btn primary" data-mact="forceValid">Valider quand même</button></div>`
      :`<h3>Valider la séance ?</h3><p style="margin:0">Une fois validée, elle ne pourra plus être modifiée ni supprimée.</p><div class="grid2"><button class="btn" data-mact="close">Relire</button><button class="btn primary" data-mact="forceValid">Valider</button></div>`,{type:"valid",i:0});return true}
  return false}
function gModalAction(a,b,c,s){
  if(a==="gLvlTab"){gModalLvl(b.dataset.c,+b.dataset.d);return true}
  if(a==="gPickLvl"){if(s&&!s.valide&&!RO){s.autoeval[b.dataset.c]=+b.dataset.d;save();rerenderKeep()}closeModal();return true}
  if(!["gSavePas","gTakePas","gClearPas","gSaveAd","gClearAd"].includes(a))return false;
  if(!s||RO||s.valide||!c){closeModal();return true}const t=s.valeurs[c.sec][c.fid][c.i];
  if(a==="gSaveAd"||a==="gClearAd"){if(a==="gClearAd")t.adapt=null;else{const params=[...$("#sheet").querySelectorAll(".checks input:checked")].map(x=>x.value),texte=$("#m-txt").value.trim();t.adapt=params.length||texte?{params,texte}:null}save();closeModal();rerenderKeep();return true}
  if(a==="gTakePas")t.passage=Math.round(elapsed()*10)/10;
  else if(a==="gClearPas")t.passage=null;
  else{const v=parseT($("#m-pas").value);if(isNaN(v)||v<=0){$("#m-err").textContent="Écris le temps au format min:s, par exemple 3:05.";return true}t.passage=Math.round(v*10)/10}
  save();closeModal();rerenderKeep();return true}


/* ---------- Fiches ressources (images ou PDF déposés par le prof, affichés tels quels) ---------- */
let fiches=[],fichesKey=null,ficheOpen=null,ficheBusy="";const ficheData={};
const PDFJS="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs",PDFJS_W="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
const actKey=()=>route.name==="modele"&&modeleEdit?(modeleEdit.builtin?CA5_ID:modeleEdit.id):activite;
const ficheProf=()=>route.name==="modele"?me.uid:RO?me.uid:me.profId;
async function loadFiches(force){const k=ficheProf()+"|"+actKey();if(!actKey())return;if(!force&&fichesKey===k)return;
  try{fiches=(await fb.listFiches(ficheProf(),actKey())).sort((a,b)=>(a.ordre||0)-(b.ordre||0)||String(a.titre).localeCompare(String(b.titre),"fr"));fichesKey=k}catch(e){console.error(e);fiches=[];toast(authMsg(e))}}
async function openFiches(){RETRY=()=>openFiches();view="fiches";cur=null;ficheOpen=null;render();await loadFiches();render()}
function ficheIcon(f){return f.type==="texte"?"📝":f.type==="pdf"?"📄":"🖼️"}
function vFicheViewer(f){const d=ficheData[f.id];
  if(f.type==="texte")return`<div class="fiche-txt">${esc(f.texte||"")}</div>`;
  if(!d)return`<div class="center-msg" style="padding:24px"><div class="spinner"></div><p>Ouverture de la fiche…</p></div>`;
  if(d.err)return`<p class="err">${esc(d.err)}</p>`;
  if(f.type==="pdf")return`<p class="hint" style="margin:0 0 8px">Fiche au format PDF.</p><a class="btn primary big" href="${d.url}" target="_blank" rel="noopener">📄 Ouvrir la fiche</a><object data="${d.url}" type="application/pdf" class="fiche-pdf"></object>`;
  return`<div class="fiche-pages">${d.pages.map((u,i)=>`<img src="${u}" alt="${esc(f.titre)} · page ${i+1}" loading="lazy">`).join("")}</div>`}
async function loadFicheData(f){if(f.type==="texte"||ficheData[f.id])return;
  try{const parts=await fb.getFicheParts(f.id);
    if(f.type==="pdf"){const b64=parts.map(p=>p.data).join(""),bin=atob(b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);ficheData[f.id]={url:URL.createObjectURL(new Blob([u8],{type:"application/pdf"}))}}
    else ficheData[f.id]={pages:parts.map(p=>`data:${p.mime||"image/jpeg"};base64,${p.data}`)}}
  catch(e){console.error(e);ficheData[f.id]={err:"Impossible d'ouvrir la fiche. Vérifie ta connexion."}}}
async function showFiche(id){ficheOpen=ficheOpen===id?null:id;rerenderKeep();const f=fiches.find(x=>x.id===id);if(f&&ficheOpen===id&&!ficheData[id]){await loadFicheData(f);if(ficheOpen===id)rerenderKeep()}}
function vFiches(){const ed=route.name==="modele";
  const items=fiches.map((f,i)=>`<div class="fiche${ficheOpen===f.id?" open":""}"><div class="fiche-h"><button class="fiche-t" data-act="showFiche" data-id="${f.id}" aria-expanded="${ficheOpen===f.id}"><span class="fi-ic">${ficheIcon(f)}</span><span><strong>${esc(f.titre)}</strong>${f.type!=="texte"?`<span class="hint"> · ${f.type==="pdf"?"PDF":f.nb+" page"+(f.nb>1?"s":"")}</span>`:""}</span><span class="spacer"></span><span class="chip">${ficheOpen===f.id?"Fermer":"Voir"}</span></button>
    ${ed?`<div class="row" style="gap:4px;margin-top:6px"><input data-fiche-titre="${f.id}" value="${esc(f.titre)}" aria-label="Titre de la fiche" style="flex:1;min-width:0"><button class="btn ghost small" data-act="ficheUp" data-i="${i}" aria-label="Monter">↑</button><button class="btn ghost small" data-act="ficheDown" data-i="${i}" aria-label="Descendre">↓</button><button class="btn ghost small danger" data-act="ficheDel" data-id="${f.id}" aria-label="Supprimer la fiche">✕</button></div>`:""}</div>
    ${ficheOpen===f.id?`<div class="fiche-b">${vFicheViewer(f)}</div>`:""}</div>`).join("");
  const form=ed?`<form class="card stack" id="fiche-form" style="gap:10px"><h3>Déposer une fiche</h3>
    <label class="f">Fichier (PDF ou photo)<input type="file" id="fi-file" accept="application/pdf,image/*" multiple></label>
    <details><summary class="hint">Ou écrire une fiche texte</summary><textarea id="fi-texte" placeholder="Contenu de la fiche"></textarea></details>
    <label class="f">Titre (facultatif)<input id="fi-titre" maxlength="80" placeholder="ex. Repères de charge, Fiche technique du thruster"></label>
    <div class="err" id="fi-err"></div><div class="hint" id="fi-prog">${esc(ficheBusy)}</div>
    <button class="btn primary" type="submit" ${ficheBusy?"disabled":""}>${ficheBusy?"Dépôt en cours…":"Déposer"}</button>
    <p class="hint" style="margin:0">Les PDF sont transformés en images page par page pour s'afficher tels quels sur les téléphones. Les fiches sont visibles tout de suite par les élèves, sans republier le carnet.</p></form>`:"";
  return`<div class="stack">${ed?"":`<h2>Fiches ressources</h2>`}${ed&&!actKey()?`<p class="hint">Enregistrez d'abord le carnet pour déposer des fiches.</p>`:`${items?`<div class="fiches">${items}</div>`:`<div class="card"><p style="margin:0">${ed?"Aucune fiche pour l'instant.":"Ton enseignant n'a pas encore déposé de fiche pour cette activité."}</p></div>`}${form}`}</div>`}
/* Préparation des fichiers côté prof */
const b64OfBlob=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(",")[1]);r.onerror=ko;r.readAsDataURL(b)});
function canvasJpeg(cv){let q=.82,b64;do{b64=cv.toDataURL("image/jpeg",q).split(",")[1];q-=.12}while(b64.length>900000&&q>.3);if(b64.length>1000000)throw new Error("Image trop détaillée pour être enregistrée.");return b64}
async function imageParts(file){const url=URL.createObjectURL(file);try{const img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url});
  const sc=Math.min(1,1600/Math.max(img.width,img.height)),cv=document.createElement("canvas");cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(img,0,0,cv.width,cv.height);
  return[{mime:"image/jpeg",data:await canvasJpeg(cv)}]}finally{URL.revokeObjectURL(url)}}
async function pdfParts(file,prog){try{const pdfjs=await import(PDFJS);pdfjs.GlobalWorkerOptions.workerSrc=PDFJS_W;const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
    if(doc.numPages>30)throw new Error("trop de pages");const out=[];
    for(let i=1;i<=doc.numPages;i++){prog(`Page ${i} / ${doc.numPages}…`);const pg=await doc.getPage(i),vp0=pg.getViewport({scale:1}),sc=Math.min(2.5,1500/vp0.width),vp=pg.getViewport({scale:sc});
      const cv=document.createElement("canvas");cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);
      await pg.render({canvasContext:cx,viewport:vp}).promise;out.push({mime:"image/jpeg",data:await canvasJpeg(cv)})}
    return{type:"images",parts:out}}
  catch(e){console.warn("PDF gardé tel quel",e);if(file.size>8e6)throw new Error("PDF trop lourd (8 Mo maximum).");const b64=await b64OfBlob(file),parts=[];for(let i=0;i<b64.length;i+=900000)parts.push({mime:"application/pdf",data:b64.slice(i,i+900000)});return{type:"pdf",parts}}}
async function deposerFiches(){const files=[...$("#fi-file").files],texte=($("#fi-texte")||{value:""}).value.trim(),titre=$("#fi-titre").value.trim(),err=$("#fi-err");err.textContent="";
  if(!files.length&&!texte){err.textContent="Choisissez un fichier ou écrivez le texte de la fiche.";return}
  const base={profId:me.uid,activite:dossier.id};let ordre=fiches.reduce((m,f)=>Math.max(m,f.ordre||0),0);const added=[];
  const prog=t=>{ficheBusy=t;const el=$("#fi-prog");if(el)el.textContent=t};ficheBusy="Préparation…";rerenderKeep();
  try{if(texte)added.push(await fb.addFiche({...base,titre:titre||"Fiche",type:"texte",texte:texte.slice(0,20000),ordre:++ordre},[]));
    for(const[i,f]of files.entries()){prog(`Fichier ${i+1} / ${files.length} : ${f.name}`);const t=(files.length===1&&titre)||f.name.replace(/\.[a-z0-9]+$/i,"").slice(0,80);
      let r;if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name))r=await pdfParts(f,x=>prog(`${f.name} · ${x}`));else if(/^image\//.test(f.type))r={type:"images",parts:await imageParts(f)};else throw new Error(`« ${f.name} » n'est ni un PDF ni une image.`);
      prog(`${f.name} · envoi…`);added.push(await fb.addFiche({...base,titre:t,type:r.type,ordre:++ordre},r.parts))}
    ficheBusy="";await dosItems([...(dossier.items||[]),...added.map(id=>({t:"fiche",id}))]);toast("Fiche déposée");openDossierEd(dossier.id)}
  catch(e){console.error(e);ficheBusy="";if(added.length)await dosItems([...(dossier.items||[]),...added.map(id=>({t:"fiche",id}))]);rerenderKeep();const el=$("#fi-err");if(el)el.textContent=e&&e.code?authMsg(e):String(e&&e.message||e)}}
async function ficheMove(i,d){const j=i+d;if(j<0||j>=fiches.length)return;[fiches[i],fiches[j]]=[fiches[j],fiches[i]];rerenderKeep();
  try{await Promise.all(fiches.map((f,k)=>f.ordre===k+1?null:(f.ordre=k+1,fb.updateFiche(f.id,{ordre:k+1}))))}catch(e){toast(authMsg(e))}}


/* ====================================================================
   Dossiers d'activité : chaque activité est un dossier qui contient des
   documents (carnets, feuilles de poule, fiches ressources, référentiel…)
   ==================================================================== */
let dossiers=[],dossier=null,dossierItems=[],dossierCtx=null,dosGen=false;
/* Réglages de page et de partage d'un carnet */
const PAGES_FR={seance:"Une page par séance",plusieurs:"Une page sur plusieurs séances",cycle:"Une seule page pour tout le cycle"};
const PARTAGE_FR={aucun:"Pas de partage",coach:"L'élève partage sa page avec un coach",groupe:"Les élèves créent un groupe qui partage les pages"};
const PW=M=>M&&M.pages&&M.pages!=="seance"?{one:"page",One:"Page",many:"pages",mes:"Mes pages",nouv:"+ Nouvelle page",val:"Valider ma page"}:{one:"séance",One:"Séance",many:"séances",mes:"Mes séances",nouv:"+ Nouvelle séance",val:"Valider ma séance"};
const isGroupe=()=>!!(carnetDoc&&carnetDoc.groupe);
/** Modèle vu par un élève d'un groupe : ses parties individuelles ont leur propre place dans la page partagée. */
function modFor(M,uid){if(!M||M.partage!=="groupe"||!uid)return M;
  const ind=new Set(M.sections.filter(S=>S.portee==="individuelle").map(S=>S.id)),sfx="__"+uid;
  const mp=p=>{if(!p||typeof p!=="string")return p;const i=p.indexOf(".");const a=i<0?p:p.slice(0,i);return ind.has(a)?a+sfx+(i<0?"":p.slice(i)):p};
  const M2=clone(M);M2.sections.forEach(S=>{if(ind.has(S.id)){S.base=S.id;S.id=S.id+sfx}S.champs.forEach(f=>{if(f.nbChamp)f.nbChamp=mp(f.nbChamp);if(f.type==="grille")["lignes","colonnes"].forEach(k=>{f[k].src.forEach(x=>x.champ=mp(x.champ));if(f[k].cap)f[k].cap.champ=mp(f[k].cap.champ)});else if(f.type==="calcul")(f.src||[]).forEach(x=>x.champ=mp(x.champ));else if(f.src)Object.keys(f.src).forEach(k=>f.src[k]=mp(f.src[k]))})});
  const fixC=c=>{if(!c)return;if(c.source){c.source.champ=mp(c.source.champ);if(c.source.cible&&typeof c.source.cible==="object")c.source.cible.champ=mp(c.source.cible.champ)}
    if(c.cible&&typeof c.cible==="object")c.cible.champ=mp(c.cible.champ);if(c.condition)c.condition.champ=mp(c.condition.champ);if(c.champs)c.champs=c.champs.map(mp);if(c.champ)c.champ=mp(c.champ)};
  const paths=c=>[c.source&&c.source.champ,c.champ,...(c.champs||[])].filter(Boolean);
  M2.criteres=M2.criteres.filter(cr=>{const c=cr.calcul;
    if(c.type==="autoeval"){cr.id=cr.id+sfx;return true}
    const indiv=paths(c).length&&paths(c).every(p=>ind.has(String(p).split(".")[0]));
    fixC(c);return indiv||M.noteGroupe});
  return M2}
/* --- Pages partagées : enregistrement case par case et fusion des modifications des camarades --- */
const SYNCED={};
const flatVals=s=>{const o={};Object.entries(s.valeurs||{}).forEach(([a,sec])=>Object.entries(sec||{}).forEach(([b,v])=>o["valeurs."+a+"."+b]=JSON.stringify(v)));
  Object.entries(s.autoeval||{}).forEach(([k,v])=>o["autoeval."+k]=JSON.stringify(v));["date","theme","epreuve","valide","ordre"].forEach(k=>o[k]=JSON.stringify(s[k]));return o};
function markSynced(s){SYNCED[s.id]=flatVals(s)}
function groupPatch(s){const now=flatVals(s),old=SYNCED[s.id];if(!old)return null;const p={};Object.keys(now).forEach(k=>{if(now[k]!==old[k])p[k]=now[k]===undefined?null:JSON.parse(now[k])});return p}
function mergeRemote(loc,d){const old=SYNCED[loc.id]||{},mine=flatVals(loc),rem=flatVals(d);let ch=false;
  Object.keys(rem).forEach(k=>{if(rem[k]===mine[k])return;if(mine[k]!==old[k]&&old[k]!==undefined)return;/* modifié ici, pas encore envoyé */
    const v=rem[k]===undefined?undefined:JSON.parse(rem[k]),ks=k.split(".");let o=loc;for(let i=0;i<ks.length-1;i++){if(o[ks[i]]==null)o[ks[i]]={};o=o[ks[i]]}o[ks[ks.length-1]]=v;ch=true});
  SYNCED[loc.id]=rem;return ch}
/* --- Groupes --- */
async function creerGroupe(){if(apercuBloque())return;const err=$("#grp-err"),raw=[...document.querySelectorAll(".grp-m:checked")].map(x=>x.value.toLowerCase());err.textContent="";
  const logins=[...new Set(raw)].filter(l=>l!==String(me.login).toLowerCase()),uids=[me.uid],lg=[me.login],mx=MOD.groupeMax||4;
  if(logins.length+1>mx){err.textContent=`Un groupe compte au plus ${mx} élèves (toi compris).`;return}
  try{for(const l of logins){const x=await fb.getLogin(l).catch(()=>null);if(!x){err.textContent=`Identifiant introuvable dans ta classe : ${l}`;return}uids.push(x.uid);lg.push(l)}
    const id="g_"+Math.random().toString(36).slice(2,12),b={groupe:true,membres:uids,logins:lg,profId:me.profId,classeId:me.classeId,activite,profil:blankProfil()};
    await fb.createCarnet(id,b);toast(uids.length>1?"Groupe créé : tes camarades le retrouvent dans l'activité":"Groupe créé : ajoute tes camarades dans « Groupe »");openCarnetModele(activite)}
  catch(e){console.error(e);err.textContent=authMsg(e)}}
async function ajouterMembre(){if(apercuBloque())return;const err=$("#gm-err"),l=String(($("#gm-id")||{}).value||"").trim().toLowerCase();err.textContent="";if(!l)return;
  if((carnetDoc.logins||[]).includes(l)){err.textContent="Déjà dans le groupe.";return}
  if((carnetDoc.membres||[]).length>=(MOD.groupeMax||4)){err.textContent=`Le groupe est complet (${MOD.groupeMax||4} élèves au plus).`;return}
  try{const x=await fb.getLogin(l);if(!x){err.textContent="Identifiant introuvable dans ta classe.";return}
    const membres=[...carnetDoc.membres,x.uid],logins=[...(carnetDoc.logins||[]),l];await fb.updateCarnet(carnetId,{membres,logins});carnetDoc.membres=membres;carnetDoc.logins=logins;toast("Camarade ajouté au groupe");rerenderKeep()}
  catch(e){err.textContent=authMsg(e)}}
async function quitterGroupe(){if(apercuBloque()){closeModal();return}const i=carnetDoc.membres.indexOf(me.uid);const membres=carnetDoc.membres.filter(u=>u!==me.uid),logins=(carnetDoc.logins||[]).filter((l,k)=>k!==i);
  try{await fb.updateCarnet(carnetId,{membres,logins});closeModal();toast("Tu as quitté le groupe");openCarnetModele(activite)}catch(e){closeModal();toast(authMsg(e))}}
function vGroupeCard(){if(!isGroupe())return"";const c=carnetDoc;
  return`<section class="card"><div class="sec-h"><h2>Mon groupe</h2><span class="spacer"></span><span class="chip">${(c.membres||[]).length} / ${MOD.groupeMax||4} élèves</span></div>
  ${(c.membres||[]).length<(MOD.groupeMin||2)?`<p class="err" style="margin:6px 0 0">Il manque ${(MOD.groupeMin||2)-(c.membres||[]).length} camarade${(MOD.groupeMin||2)-(c.membres||[]).length>1?"s":""} : un groupe compte au moins ${MOD.groupeMin||2} élèves.</p>`:""}
  <div class="row" style="gap:6px">${(c.logins||[]).map(l=>`<span class="chip">${nomL(l)!==l?esc(nomL(l)):`<code>${esc(l)}</code>`}</span>`).join("")}</div>
  ${RO||(c.membres||[]).length>=(MOD.groupeMax||4)?"":`<div class="row" style="margin-top:10px;align-items:end"><label class="f" style="flex:1;min-width:160px">Ajouter un camarade${rosterSelect("gm-id",c.logins||[],"Choisir dans la classe…")}</label><button class="btn" data-act="grpAdd">Ajouter</button></div><div class="err" id="gm-err"></div>
  <p class="hint" style="margin:8px 0 0">Toutes les pages sont partagées. ${MOD.sections.some(S=>S.base)?"Les parties marquées « individuelle » sont propres à chacun.":""}</p>
  <button class="btn ghost small danger" data-act="grpLeave" style="margin-top:6px">Quitter le groupe</button>`}</section>`}
function vSansGroupe(){return`<div class="stack"><div class="class-hero"><span class="eyebrow">${esc(MOD.ca||"")}</span><h2>${esc(MOD.titre)}</h2></div>
  <section class="card stack" style="gap:10px"><h3>Ce carnet se remplit en groupe</h3>
  <p style="margin:0"><strong>Groupes de ${MOD.groupeMin===MOD.groupeMax?MOD.groupeMin:`${MOD.groupeMin} à ${MOD.groupeMax}`} élèves.</strong> Crée ton groupe en cochant tes camarades dans la liste de la classe. Si un camarade a déjà créé votre groupe, demande-lui de t'ajouter : le carnet apparaîtra ici.</p>
  <div class="f"><span class="mlab">Coche tes camarades (${MOD.groupeMax-1} au plus)</span>${rosterChecks("grp-m",[],MOD.groupeMax-1)}</div>
  <div class="err" id="grp-err"></div><button class="btn primary" data-act="grpCreate">Créer mon groupe</button>
  <button class="btn ghost small" data-act="grpRefresh">J'ai été ajouté·e : actualiser</button></section></div>`}
/* --- Élève : dossiers de la classe --- */
async function loadClasseDossiers(cl){const ids=(cl&&cl.dossiers)||null;if(!ids)return null;
  const r=await Promise.all(ids.map(id=>fb.getDossier(id).catch(e=>{console.warn(e);return null})));return r.filter(Boolean)}
async function itemsOf(d,profId){
  const one=async it=>{try{
    if(it.t==="carnet"){if(it.id===CA5_ID){const r=await ca5Modele(profId);return{...it,titre:r.M.titre,M:r.M,doc:r.doc,pub:true}}
      const m=await fb.getModele(it.id);return m?{...it,titre:(m.modele||m.brouillon||{}).titre||m.titre,doc:m,pub:!!m.modele,statut:m.statut}:null}
    if(it.t==="outil")return{...it,titre:it.titre||OUTILS[it.kind].nom,pub:true};
    if(it.t==="qcm"){const q=await fb.getQcm(it.id);return q?{...it,titre:q.titre||"QCM",q,pub:true}:null}
    if(it.t==="banque"){if(me.role==="eleve"||VUE)return null;const b=await fb.getQcmBanque(it.id);return b?{...it,titre:b.titre||"Banque de questions",b,pub:false}:null}
    const f=await fb.getFiche(it.id);return f?{...it,titre:f.titre,f}:null}catch(e){console.warn(e);return null}};
  return(await Promise.all((d.items||[]).map(one))).filter(Boolean)}
async function openDossier(id){RETRY=()=>openDossier(id);go("loading",{msg:"Ouverture de l'activité…"});if(!dossier||dossier.id!==id)dosTab="act";
  try{const d=await fb.getDossier(id);if(!d)throw{code:"not-found"};dossier=d;dossierCtx={id};activite=null;
    dossierItems=await itemsOf(d,me.role==="eleve"?me.profId:me.uid);fiches=dossierItems.filter(x=>x.t==="fiche").map(x=>x.f);ficheOpen=null;
    if(me.role==="eleve"&&dossierItems.some(x=>x.t==="outil")){try{[eleveSessions,eleveClasse]=await Promise.all([fb.listSessionsActives(me.classeId,me.profId).then(sessEleve),fb.getClasse(me.classeId)])}catch(e){console.warn(e);eleveSessions=[]}}
    qRepsDos={};const qq=dossierItems.filter(x=>x.t==="qcm");if(me.role==="eleve"&&qq.length){try{const[cl,...rs]=await Promise.all([fb.getClasse(me.classeId).catch(()=>eleveClasse),...qq.map(x=>VUE?null:fb.getQcmRep(x.id+"__"+me.uid).catch(()=>null))]);if(cl)eleveClasse=cl;qq.forEach((x,k)=>{if(rs[k])qRepsDos[x.id]=rs[k]})}catch(e){console.warn(e)}}
    go("dossier")}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
let dosTab="act";
function vDossierEleve(){const d=dossier,its=dossierItems.filter(x=>x.t==="fiche"||(x.t==="qcm"?VUE||qOuvertPour(eleveClasse,x.id)||qRepsDos[x.id]:x.pub)),carnets=its.filter(x=>x.t==="carnet"),k=CA_FR[d.ca]?d.ca:"";
  const item=x=>{if(x.t==="outil"){const s=(eleveSessions||[]).find(z=>z.outilId===x.id&&z.active&&!z.libre),ok=x.kind!=="feuille"||s;
      return`<div class="dl-it outil"><span class="dl-ic">${IC.tool}</span><div class="dl-t"><b>${esc(x.titre)}</b><small>${IC.folder}${x.kind==="feuille"||x.kind==="co"?(s?`Séance du ${fmtDate(s.date)} en cours`:"Pas de séance ouverte"):"Outil"}</small></div><button class="dl-go" data-act="openOutil" data-id="${x.id}" ${ok?"":'aria-disabled="true"'}>${ok?`Ouvrir ${IC.arrow}`:"Fermé"}</button></div>`}
    if(x.t==="qcm"){const o=qOuvertPour(eleveClasse,x.id),r=qRepsDos[x.id],EX=qNorm(x.q).mode==="examen",tr=!EX&&o&&r;return`<div class="dl-it fiche"><span class="dl-ic">📝</span><div class="dl-t"><b>${esc(x.titre)}</b><small>${IC.folder}QCM ${EX?"· examen":"· entraînement"} · ${r?(EX?"fait ✓":`fait ${r.essais||1} fois`):o?"disponible":"pas encore ouvert"}</small></div><button class="dl-go" data-act="qOpen" data-id="${x.id}" ${o||r||VUE?"":'aria-disabled="true"'}>${tr?`Refaire ${IC.arrow}`:r?`Voir ${IC.arrow}`:o||VUE?`Faire ${IC.arrow}`:"Fermé"}</button></div>`}
    if(x.t==="carnet")return`<div class="dl-it carnet"><span class="dl-ic">${IC.kettle}</span><div class="dl-t"><b>${esc(x.titre)}</b><small>${IC.folder}${x.M&&x.M.partage==="groupe"?"Carnet de groupe":"Carnet"}</small></div><button class="dl-go" data-act="openAct" data-a="${x.id}">Ouvrir ${IC.arrow}</button></div>`;
    const o=ficheOpen===x.id;return`<div class="dl-it fiche${o?" open":""}"><span class="dl-ic">${IC.certif}</span><div class="dl-t"><b>${esc(x.titre)}</b><small>${IC.folder}Fiche</small></div><button class="dl-go" data-act="showFiche" data-id="${x.id}" aria-expanded="${o}">${o?"Fermer":`Voir ${IC.arrow}`}</button>${o?`<div class="dl-fb">${vFicheViewer(x.f)}</div>`:""}</div>`};
  return`<div class="shell-home dos">
  <div class="dos-h"><button class="dos-back" data-nav="acts" aria-label="Retour">${IC.chev}</button><div><h1>Carnet d'entraînement</h1><p>EPS${k?" · Bac":""}</p></div><span class="spacer"></span><button class="dos-st" data-act="dosTab" data-t="res" aria-label="Mes résultats">${IC.bars}</button></div>
  ${vVueBanner(true)}
  <div class="dos-seg" role="tablist"><button role="tab" data-act="dosTab" data-t="act" aria-selected="${dosTab==="act"}"><span>${IC.cal}</span>Mes activités</button><button role="tab" data-act="dosTab" data-t="res" aria-selected="${dosTab==="res"}"><span>${IC.trophy}</span>Mes résultats</button></div>
  <button class="dos-hero" ${carnets[0]?`data-act="openAct" data-a="${carnets[0].id}"`:"disabled"} style="--c:${CA_COL[k]}"><img src="ca-hero.jpg?v=2026.12.07-13" alt=""><span class="dh-ic">${IC.runner}</span><span class="dh-t">${k?`<small>${k}</small>`:""}<b>${esc(d.titre)}</b><em>${esc(d.desc||CA_TAG[k]||"Donne le meilleur de toi-même !")}</em></span><span class="dh-go">${IC.chev}</span></button>
  ${dosTab==="res"?qResItems(its)+coResItems(its)+(carnets.length||its.some(x=>x.kind==="co")?carnets.map(x=>`<div class="dl-it carnet"><span class="dl-ic">${IC.trophy}</span><div class="dl-t"><b>${esc(x.titre)}</b><small>Bilan et note de ton carnet</small></div><button class="dl-go" data-act="openBilan" data-a="${x.id}">Voir ${IC.arrow}</button></div>`).join(""):`<section class="ec-empty">Pas encore de carnet dans cette activité.</section>`)
    :(its.length?its.map(item).join(""):`<section class="ec-empty">Ton enseignant n'a encore rien déposé dans cette activité.</section>`)}</div>`}
/* --- Prof : dossiers --- */
let MIGR_OK=false;
async function migrerDossiers(){if(MIGR_OK)return;try{const pr=await fb.getPrefs(me.uid).catch(()=>null);if(pr&&pr.dossiersOk){MIGR_OK=true;return}
    const ex=await fb.listDossiers(me.uid);if(ex.length){await fb.setPrefs(me.uid,{dossiersOk:true});return}
    const [mods,fis]=await Promise.all([fb.listModeles(me.uid),fb.listFichesProf(me.uid).catch(()=>[])]);
    const fOf=k=>fis.filter(f=>f.activite===k).sort((a,b)=>(a.ordre||0)-(b.ordre||0)).map(f=>({t:"fiche",id:f.id}));
    const map={};map[CA5_ID]=await fb.createDossier({profId:me.uid,titre:"Cross training",ca:"CA5",desc:"",items:[{t:"carnet",id:CA5_ID},...fOf(CA5_ID)]});
    for(const m of mods){if(m.id===ca5DocId(me.uid))continue;const M=m.brouillon||m.modele||{};map[m.id]=await fb.createDossier({profId:me.uid,titre:M.titre||m.titre||"Activité",ca:M.ca||m.ca||"",desc:"",items:[{t:"carnet",id:m.id},...fOf(m.id)]})}
    await loadClasses();for(const c of classes){const ds=[map[CA5_ID],...(c.activites||[]).map(a=>map[a]).filter(Boolean)];await fb.updateClasse(c.id,{dossiers:ds});c.dossiers=ds}
    await fb.setPrefs(me.uid,{dossiersOk:true});MIGR_OK=true}catch(e){console.error("migration dossiers",e)}}
async function openDossiers(){RETRY=()=>openDossiers();STK_NOM=null;go("loading");try{await migrerDossiers();await loadClasses();dossiers=(await fb.listDossiers(me.uid)).sort((a,b)=>String(a.titre).localeCompare(String(b.titre),"fr"));go("dossiers")}catch(e){go("error",{msg:authMsg(e)})}}
async function openDossierEd(id){RETRY=()=>openDossierEd(id);shareOpen=false;go("loading");try{await loadClasses();const d=await fb.getDossier(id);if(!d)throw{code:"not-found"};dossier=d;dossierCtx={id};dosGen=false;CR=null;
  dossierItems=await itemsOf(d,me.uid);fiches=dossierItems.filter(x=>x.t==="fiche").map(x=>x.f);ficheOpen=null;go("dossierEd")}catch(e){go("error",{msg:authMsg(e)})}}
/* ====== 2026.12.05-1 : création d'activité en 3 étapes (Construire · Préparer · Diffuser) ====== */
let DW=null;
const DW_CA=[["","Choisir…"],["CA1","CA1 – Réaliser une performance motrice maximale"],["CA2","CA2 – Adapter ses déplacements à des environnements variés"],["CA3","CA3 – S'exprimer devant les autres"],["CA4","CA4 – Conduire et maîtriser un affrontement"],["CA5","CA5 – Se développer et s'entretenir"]];
const DW_SV=(p,c)=>`<svg class="ic" viewBox="0 0 48 48" fill="none" stroke="${c||"#1e2a5a"}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const DW_IC={
  obs:DW_SV('<rect x="9" y="8" width="30" height="34" rx="5"/><rect x="18" y="5" width="12" height="6" rx="2" fill="#fff"/><path d="M15 21l2 2 3-4M24 21h9M15 31l2 2 3-4M24 31h9"/>'),
  ref:DW_SV('<path d="M6 11c6-2 12-1 18 3 6-4 12-5 18-3v26c-6-2-12-1-18 3-6-4-12-5-18-3z"/><path d="M24 14v26M12 18h7M12 24h7M29 18h7M29 24h7"/>',"#2b4fa3"),
  qcm:DW_SV('<path d="M18 36c-5 0-8-3-8-7 0-2 1-4 3-5-1-5 3-9 8-8 2-3 7-3 9 0 5-1 9 3 8 8 2 1 3 3 3 5 0 4-3 7-8 7z"/><path d="M24 14v22M18 22c3 0 4 2 6 2M30 22c-3 0-4 2-6 2M19 30c3 0 3-2 5-2M29 30c-3 0-3-2-5-2"/>',"#6d28d9"),
  car:DW_SV('<path d="M11 8h20a3 3 0 013 3v10M11 8a3 3 0 00-3 3v26a3 3 0 003 3h20a3 3 0 003-3v-6"/><path d="M15 17h12M15 23h8M15 29h6M40 20L28 32l-4 1 1-4 12-12z"/>',"#0f766e"),
  out:DW_SV('<path d="M30 8a9 9 0 00-8 12L8 34a4 4 0 006 6l14-14a9 9 0 0012-8l-6 6-6-2-2-6z"/>',"#ea7a1a"),
  doc:'<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M5 14a3 3 0 013-3h10l4 5h18a3 3 0 013 3v17a3 3 0 01-3 3H8a3 3 0 01-3-3z" fill="#1e2a5a"/></svg>'};
const DW_CATS={
  obs:{t:"Fiches d'observation",s:"Évaluer vos élèves",l:"Évaluer les élèves pendant la séance",bg:"#fde8d0"},
  ref:{t:"Référentiel",s:"Relier aux compétences",l:"Relier les compétences et critères d'évaluation",bg:"#dce8fb"},
  qcm:{t:"QCM et connaissances",s:"Faire apprendre",l:"Faire apprendre et vérifier les connaissances",bg:"#e8dcfa"},
  car:{t:"Carnets de suivi",s:"Suivre la progression",l:"Suivre la progression des élèves",bg:"#d4f0e3"},
  out:{t:"Outils pédagogiques",s:"Utiliser des outils",l:"Utiliser des outils pendant les séances",bg:"#fdebd3"},
  doc:{t:"Documents complémentaires",s:"Partager des ressources",l:"Ressources consultables par les élèves",bg:"#e6e9ee"}};
const DW_CH_L='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
const DW_CH_R='<svg class="dw-chv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const DW_ILL='<svg viewBox="0 0 120 110" aria-hidden="true"><rect width="120" height="110" rx="22" fill="#e3ecff"/><ellipse cx="58" cy="60" rx="46" ry="38" fill="#c9daff" opacity=".7"/><path d="M92 20l6-8M98 30l9-3M86 16l1-9" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="46" r="24" fill="#f07c22"/><path d="M20 46h48M44 22v48M28 29c9 8 9 26 0 34M60 29c-9 8-9 26 0 34" stroke="#3b1d0b" stroke-width="2" fill="none"/><circle cx="74" cy="66" r="21" fill="#fff" stroke="#14213d" stroke-width="2.4"/><path d="M74 58l7 5-3 8h-8l-3-8z" fill="#14213d"/><path d="M74 58v-8M81 63l7-3M78 71l4 7M70 71l-4 7M67 63l-7-3" stroke="#14213d" stroke-width="1.8"/><path d="M60 52l-4 4 1 6M88 52l4 4-1 6M66 84l8 3 8-3" stroke="#14213d" stroke-width="1.8" fill="none"/><circle cx="50" cy="82" r="11" fill="#d9e636" stroke="#fff" stroke-width="2"/><path d="M41 76c5 3 5 9 1 13M59 76c-5 3-5 9-1 13" stroke="#fff" stroke-width="1.8" fill="none"/></svg>';
const DW_LAPTOP='<svg viewBox="0 0 100 60" aria-hidden="true"><rect x="18" y="4" width="64" height="40" rx="5" fill="#1e2a5a"/><rect x="23" y="9" width="54" height="30" rx="2" fill="#e8f7ef"/><circle cx="50" cy="24" r="9" fill="#34c37a"/><path d="M45 24l4 4 7-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 48h84l-6 7H14z" fill="#1e2a5a"/></svg>';
const dwNom=()=>dossier.titre==="Nouvelle activité"?"":(dossier.titre||"");
function dwCatOf(x){if(x.t==="qcm"||x.t==="banque")return"qcm";if(x.t==="outil")return"out";
  if(x.t==="fiche")return/r[ée]f[ée]rentiel|comp[ée]tence|attendu|crit[èe]re/i.test(x.titre||"")?"ref":"doc";
  if(x.t==="carnet"){if(x.id===CA5_ID)return"car";let M=null;try{M=x.M||normModele(x.doc.modele||x.doc.brouillon)}catch(e){}
    if(!M)return"car";if(M.gabarit)return"obs";const tab=M.sections.some(S=>S.champs.some(f=>f.type==="passages"||f.type==="tableau"));return M.partage==="coach"&&!tab?"obs":"car"}
  return"doc"}
const dwVisK=x=>x.t==="banque"?"prof":x.t==="carnet"?((x.pub||x.id===CA5_ID)?"ok":"config"):"ok";
const dwVis=x=>{const k=dwVisK(x);return k==="ok"?'<span class="dw-vis ok">👁 Consultable par les élèves</span>':k==="prof"?'<span class="dw-vis prof">🔒 Réservé à l\'enseignant</span>':'<span class="dw-vis config">⚙️ À configurer (bac à sable)</span>'};
const dwPret=()=>!!dwNom()&&dossierItems.length>0;
function dwApercuHTML(){if(dwPret())return`<div class="dw-ok"><span class="ck">✓</span><div><b>Votre activité est prête à être diffusée !</b><small>Vous pourrez encore la modifier à la dernière étape.</small></div>${DW_LAPTOP}</div>`;
  const m=[];if(!dwNom())m.push("le nom de l'activité");if(!dossierItems.length)m.push("au moins un contenu");
  return`<div class="dw-ko"><span style="font-size:1.6rem">📝</span><div><b>Il manque encore : ${m.join(" et ")}</b><small>Votre brouillon est enregistré automatiquement.</small></div></div>`}
function dwRecapHTML(){const d=dossier,n={},v={ok:0,prof:0,config:0};Object.keys(DW_CATS).forEach(k=>n[k]=0);dossierItems.forEach(x=>{n[dwCatOf(x)]++;v[dwVisK(x)]++});
  const cl=classes.filter(c=>(c.dossiers||[]).includes(d.id)).map(c=>c.nom);
  return`<ul class="dw-rc"><li><b>Nom</b> : ${esc(dwNom()||"à renseigner")}</li><li><b>Champ</b> : ${esc(d.ca||"non choisi")}</li>
    ${Object.entries(DW_CATS).map(([k,c])=>`<li>${esc(c.t)} : <b>${n[k]}</b></li>`).join("")}
    <li>👁 ${v.ok} consultable${v.ok>1?"s":""} · 🔒 ${v.prof} réservé${v.prof>1?"s":""} · ⚙️ ${v.config} à configurer</li>
    <li>Classes : ${cl.length?esc(cl.join(", ")):"aucune pour l'instant"}</li><li>Stock : ${d.stockId?"partagée":"non partagée"}</li></ul>`}
function dwRow(x,i){const st=x.id===CA5_ID?(x.doc?(x.doc.statut==="brouillon"?"Bac à sable · version publiée en ligne":"Publié · votre version"):"Publié · version d'origine"):x.pub?(x.statut==="brouillon"?"Bac à sable · version publiée en ligne":"Publié"):"Bac à sable · pas encore visible";
  return`<div class="doc-row${x.t==="fiche"&&ficheOpen===x.id?" open":""}"><div class="row" style="gap:6px;flex-wrap:nowrap">
    ${x.t==="banque"?`<button class="doc-item" data-act="qOpenBq" data-id="${x.id}" style="flex:1"><span class="di-ic">📚</span><span class="di-t"><strong>${esc(x.titre)}</strong><span class="hint">Banque de questions · ${(x.b.questions||[]).length} question${(x.b.questions||[]).length>1?"s":""} · invisible des élèves</span></span><span class="chip">Modifier →</span></button>`
    :x.t==="qcm"?`<button class="doc-item" data-act="qOpenEd" data-id="${x.id}" style="flex:1"><span class="di-ic">📝</span><span class="di-t"><strong>${esc(x.titre)}</strong><span class="hint">QCM ${qNorm(x.q).mode==="examen"?"examen":"entraînement"} · ${x.q.questions.length} question${x.q.questions.length>1?"s":""} · ${qNorm(x.q).mode==="examen"?`${x.q.afl} · noté sur ${fmtN(qNorm(x.q).sur)}`:"ne compte pas dans la note"}${x.q.banque?" · 📚 banque":""}</span></span><span class="chip">Modifier →</span></button>`
    :x.t==="outil"?`<div class="doc-item outil" style="flex:1;cursor:default"><span class="di-ic">${OUTILS[x.kind].ic}</span><span class="di-t"><input data-outil-titre="${x.id}" value="${esc(x.titre)}" maxlength="40" aria-label="Nom de l'outil"><span class="hint">${OUTILS[x.kind].nom} · séances${x.kind==="co"?"":" et réglages"} : Classes › la classe › Activités</span></span>${x.kind==="co"?`<button class="chip cc-go" data-act="ccOpen" data-id="${x.id}">Cartons et correction →</button>`:""}${x.kind==="feuille"?`<button class="chip cc-go" data-fn="open" data-id="${x.id}">🎯 Note /20${x.note&&x.note.on!==false?" ✓":""} →</button>`:""}</div>`
    :x.t==="carnet"?`<button class="doc-item carnet" data-act="openModele" data-id="${x.id}" style="flex:1"><span class="di-ic">📒</span><span class="di-t"><strong>${esc(x.titre)}</strong><span class="hint">${st}</span></span><span class="chip">Modifier →</span></button><button class="btn ghost small" data-act="fxOpen" data-id="${x.id}" title="Fiche expliquée (IA) : remplie, avec des flèches, à projeter ou imprimer" aria-label="Fiche expliquée">🖼️</button>`
    :`<button class="doc-item" data-act="showFiche" data-id="${x.id}" style="flex:1"><span class="di-ic">${ficheIcon(x.f)}</span><span class="di-t"><strong>${esc(x.titre)}</strong><span class="hint">Fiche${x.f.type==="pdf"?" PDF":x.f.type==="texte"?" texte":` · ${x.f.nb} page${x.f.nb>1?"s":""}`}</span></span><span class="chip">${ficheOpen===x.id?"Fermer":"Voir"}</span></button>`}
    <div class="stack" style="gap:2px"><button class="btn ghost small" data-act="dosUp" data-i="${i}" aria-label="Monter">↑</button><button class="btn ghost small" data-act="dosDown" data-i="${i}" aria-label="Descendre">↓</button></div><button class="btn ghost small danger" data-act="dosDel" data-i="${i}" aria-label="Retirer">✕</button></div>
    <div class="dw-visrow">${dwVis(x)}</div>
    ${x.t==="fiche"&&ficheOpen===x.id?`<div class="fiche-b"><label class="f">Titre<input data-fiche-titre="${x.id}" value="${esc(x.titre)}" maxlength="80"></label>${vFicheViewer(x.f)}</div>`:""}</div>`}
function dwFicheForm(presets){return`<form class="stack" id="fiche-form" style="gap:10px"><h3>Ajouter un document</h3>
  <div class="dw-chips">${presets.map(p=>`<button type="button" class="dw-chip" data-act="dwTitre" data-v="${esc(p)}">${esc(p)}</button>`).join("")}</div>
  <label class="f">Fichier (PDF ou photo)<input type="file" id="fi-file" accept="application/pdf,image/*" multiple></label>
  <details><summary class="hint">Ou écrire une fiche texte</summary><textarea id="fi-texte" placeholder="Contenu de la fiche"></textarea></details>
  <label class="f">Titre (facultatif)<input id="fi-titre" maxlength="80" placeholder="ex. Référentiel d'évaluation, Fiche technique du thruster"></label>
  <div class="err" id="fi-err"></div><div class="hint" id="fi-prog">${esc(ficheBusy)}</div>
  <button class="btn primary" type="submit" ${ficheBusy?"disabled":""}>${ficheBusy?"Dépôt en cours…":"Déposer"}</button>
  <p class="hint" style="margin:0">Les PDF sont transformés en images page par page pour s'afficher tels quels sur les téléphones.</p></form>`}
function dwCatBody(k,hasCa5){
  const opt=(ic,t,s,at)=>`<button type="button" class="dw-opt" ${at}><span class="dw-oi">${ic}</span><span class="dw-ot"><b>${t}</b><small>${s}</small></span>${DW_CH_R}</button>`;
  const fileOpt=(ic,t,s,id)=>`<label class="dw-opt" style="cursor:pointer"><span class="dw-oi">${ic}</span><span class="dw-ot"><b>${t}</b><small>${s}</small></span>${DW_CH_R}<input type="file" id="${id}" accept="application/pdf,image/*,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple hidden></label>`;
  if(k==="obs")return opt("🖼️","Fiche d'observation cliquable","Même design que votre fiche papier, remplie par un camarade",'data-act="crIA" data-m="fidele"')
    +opt("⚖️","Fiche de juge","Co-évaluation : une note par critère",'data-act="crTpl" data-k="juge"')
    +opt("👀","Nouvelle fiche d'observation","Critères oui / non, compteurs, chrono",'data-act="crTpl" data-k="observation"')
    +opt("📄","Fiche vierge personnalisable","Partir de zéro, bloc par bloc",'data-act="crTpl" data-k="vierge"')
    +opt("📷","À partir de ma fiche papier","Photo ou PDF : l'IA la reproduit",'data-act="crIA" data-m="photo"')
    +opt("💬","La décrire en une phrase","L'IA prépare une ébauche",'data-act="crIA" data-m="phrase"');
  if(k==="ref")return opt("📑","Carnet corrigé à partir du référentiel","L'IA lit votre PDF ou photo et prépare critères et barème",'data-act="crIA" data-m="ref"')
    +`<h3>Déposer le référentiel (consultable par les élèves)</h3>`+dwFicheForm(["Référentiel d'activité","Compétences visées (référentiel)","Attendus de fin de cycle (référentiel)","Critères d'évaluation (référentiel)"]);
  if(k==="qcm")return fileOpt("📄","QCM à partir d'un document","PDF, Word ou photo : l'IA écrit ou reprend les questions","dos-qcm-pdf")
    +opt("📝","Nouveau QCM","Partir d'un QCM vide",'data-act="qOpenEd"')
    +fileOpt("📚","Banque de questions","Plusieurs QCM à partir d'un document en parties","dos-bq-file")
    +(dossierItems.some(x=>x.t==="qcm"||x.t==="banque")?opt("🧩","Examen composé","Reprendre des questions de vos autres QCM",'data-act="qCompose"'):"");
  if(k==="car")return opt("🏋️","Carnet de musculation","Séries, charges, répétitions, ressenti",'data-act="crTpl" data-k="muscu"')
    +opt("🏃","Carnet de course","Temps visé, temps de passage, régularité",'data-act="crTpl" data-k="course"')
    +opt("🤸","Progression technique","Éléments et niveau d'acquisition",'data-act="crTpl" data-k="technique"')
    +opt("📄","Carnet vierge","Partir de zéro",'data-act="crTpl" data-k="vierge"')
    +(hasCa5?"":opt("🔥","Cross training CA5","Le carnet complet, prêt à l'emploi",'data-act="dosAddCa5"'))
    +opt("💬","Le décrire en une phrase","L'IA prépare une ébauche",'data-act="crIA" data-m="phrase"');
  if(k==="out")return opt("🏆","Feuille de match","Jusqu'à 10 poules de 3 à 8 joueurs, scores reportés par les arbitres",'data-act="dosAddOutil" data-k="feuille"')
    +opt("⏱️","Scoreur","Points, bonus et chrono",'data-act="dosAddOutil" data-k="scoreur"')
    +opt("🧭","Course d'orientation","Formats, cartons corrigés automatiquement, chrono",'data-act="dosAddOutil" data-k="co"');
  return dwFicheForm(["Consignes","Fiche technique","Schéma","Document personnel"])}
/* ====== 2026.12.05-1 : assistant guidé (script v2) — Créer · Modifier · Analyser, hub Ajouter / Relier, interrupteur IA ====== */
let DQ=null,DWNOM="",STK_NOM=null;
const DWIA=()=>load("dwIA")===true;
const DW_APSA={CA1:["Course de haies","Relais vitesse","Saut en longueur","Saut en hauteur","Lancer de javelot","Natation de vitesse"],CA2:["Course d'orientation","Escalade","Sauvetage aquatique","Raid"],CA3:["Acrosport","Danse","Arts du cirque","Gymnastique"],CA4:["Badminton","Basket-ball","Handball","Volley-ball","Tennis de table","Football","Rugby","Judo","Boxe française"],CA5:["Cross training","Musculation","Course en durée","Step","Yoga","Natation en durée"]};
const DW_NIV=["6e","5e","4e","3e","2nde","1re","Tle","Voie pro","Spécialité EPPCS","Option / AS"],DW_COL=["6e","5e","4e","3e"];
const DW_EV={certif:["🎯","Certificative","Note sur 20"],form:["🌱","Formative","Pas de note officielle"],college:["🏫","Collège","Degrés de maîtrise"]};
const DW_EL={car:["📒","Carnet d'entraînement","L'élève note ses séances (charges, ressentis, bilan)"],ind:["👤","Fiche d'observation individuelle","Un observateur ou un coach observe un élève"],col:["👥","Fiche d'observation collective","Une fiche pour un groupe ; chaque membre reçoit le résultat"],match:["🏸","Feuille de match / de poule","Poules, scores, arbitres, classement"],ref:["📐","Référentiel / grille d'évaluation","AFL, degrés, tableau à double entrée"],auto:["🪞","Autoévaluation","L'élève se positionne sur l'AFL2 / l'AFL3"],qcm:["📝","QCM","Connaissances, entraînement ou examen"],out:["🧰","Outil pédagogique","Scoreur, chrono, course d'orientation"],doc:["📄","Document élève","Fiche ressource, échauffement, règlement, schéma"]};
const DW_PRIO={CA1:["ind","car","ref","qcm"],CA2:["out","ind","ref","qcm"],CA3:["col","ref","ind","qcm"],CA4:["match","ref","ind","qcm"],CA5:["car","ind","ref","qcm"]};
const dwOpt=(ic,t,s,at)=>`<button type="button" class="dw-opt" ${at}><span class="dw-oi">${ic}</span><span class="dw-ot"><b>${t}</b>${s?`<small>${s}</small>`:""}</span>${DW_CH_R}</button>`;
const dwFileOpt=(ic,t,s,id)=>`<label class="dw-opt" style="cursor:pointer"><span class="dw-oi">${ic}</span><span class="dw-ot"><b>${t}</b><small>${s}</small></span>${DW_CH_R}<input type="file" id="${id}" accept="application/pdf,image/*,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple hidden></label>`;
const dwCls=()=>classes.filter(c=>(c.dossiers||[]).includes(dossier.id));
const dwEval=()=>dossier.evalType||(DW_COL.includes(dossier.niveau)?"college":"certif");
function dwM(x){if(x.M)return x.M;try{return x.doc?normModele(x.doc.modele||x.doc.brouillon):null}catch(e){return null}}
function dwAfl(x){/* AFL reliées par un calcul (pas l'autoévaluation) */
  if(x.t==="carnet"){const M=dwM(x);if(!M)return[];const s=new Set(M.criteres.filter(c=>c.calcul&&c.calcul.type!=="autoeval").map(c=>c.afl));if((((M.bareme||{}).afl1||{}).table||[]).length)s.add("AFL1");return[...s].sort()}
  if(x.t==="outil"&&x.kind==="feuille")return x.note&&x.note.on!==false?["AFL1","AFL2","AFL3"]:[];
  if(x.t==="qcm")return(x.q.questions||[]).length?[qNorm(x.q).afl]:[];return[]}
function dwSt(x){const on=dwCls().length>0;
  if(x.t==="carnet"){if(!x.pub)return{k:"fin",l:"⚙️ À terminer (bac à sable)"};const a=dwAfl(x);return a.length?{k:"ok",l:"✅ Relié : "+a.join(", ")}:{k:"lien",l:"🔗 Pas relié (autoévaluation seulement)"}}
  if(x.t==="outil"){if(x.kind==="feuille")return x.note&&x.note.on!==false?{k:"ok",l:"✅ Relié : note /20"}:{k:"lien",l:"🔗 Pas reliée à la note /20"};return on?{k:"ok",l:"✅ Utilisable en séance"}:{k:"lien",l:"🔗 À relier à une leçon"}}
  if(x.t==="qcm")return(x.q.questions||[]).length?{k:"ok",l:qNorm(x.q).mode==="examen"?"✅ Relié : "+qNorm(x.q).afl:"✅ Entraînement · hors note"}:{k:"fin",l:"⚙️ Sans question"};
  if(x.t==="banque")return{k:"ok",l:"🔒 Banque de questions"};
  return{k:"ok",l:dwCatOf(x)==="ref"?"✅ Référentiel (consultable)":"✅ Document"}}
const dwIc=x=>x.t==="carnet"?(dwCatOf(x)==="obs"?"👀":"📒"):x.t==="qcm"?"📝":x.t==="banque"?"📚":x.t==="outil"?((OUTILS[x.kind]||{}).ic||"🧰"):dwCatOf(x)==="ref"?"📐":"📄";
function dwChecks(){const its=dossierItems,ev=dwEval(),note=ev!=="form",r=[],P=(g,t,b,at)=>r.push({g,t,b,at});
  const sup=its.filter(x=>x.t==="carnet"||x.t==="qcm"||(x.t==="outil"&&x.kind==="feuille"));
  if(!sup.length)P("r","Aucun support (carnet, fiche d'observation ou feuille de match)","Ajouter",'data-act="dwGo" data-s="add"');
  const aflOk=its.some(x=>dwAfl(x).includes("AFL1")),refOk=aflOk||its.some(x=>x.t==="fiche"&&dwCatOf(x)==="ref");
  if(note&&sup.length&&!refOk)P("r","Pas de référentiel : aucune note n'est calculée","Ajouter",'data-act="dwEl" data-k="ref"');
  if(note&&sup.length&&!aflOk)P("r","L'AFL1 n'est reliée à aucun support","Relier",'data-act="dwGo" data-s="lier"');
  its.forEach(x=>{if(x.t==="carnet"&&!x.pub)P("r",`« ${x.titre} » est en bac à sable : les élèves ne le voient pas`,"Terminer",`data-act="openModele" data-id="${x.id}"`);
    if(x.t==="qcm"&&!(x.q.questions||[]).length)P("r",`QCM « ${x.titre} » sans question`,"Compléter",`data-act="qOpenEd" data-id="${x.id}"`)});
  its.forEach(x=>{if(x.t==="outil"&&x.kind==="feuille"&&!(x.note&&x.note.on!==false)&&note)P("o",`Feuille « ${x.titre} » : pas reliée à la note /20`,"Relier",`data-fn="open" data-id="${x.id}"`);
    if(x.t==="carnet"&&x.pub&&!dwAfl(x).length&&note)P("o",`« ${x.titre} » n'est relié à aucune AFL (autoévaluation seulement)`,"Relier",`data-act="dwR2" data-id="${x.id}"`);
    if(x.t==="outil"&&x.kind!=="feuille"&&!dwCls().length)P("o",`Outil « ${x.titre} » : il n'apparaîtra que relié à une leçon`,"Relier",`data-act="dwR2" data-id="${x.id}"`)});
  if(!dwCls().length)P("o","Activité activée dans aucune classe","Diffuser",'data-act="dwGo" data-s="dif"');
  its.forEach(x=>{if(x.t!=="carnet"||!x.pub)return;const M=dwM(x);if(M&&M.criteres.some(c=>c.afl==="AFL1"&&c.calcul.type!=="autoeval")&&!M.criteres.some(c=>c.afl==="AFL1"&&c.conseils))P("v",`Pas de conseils à côté de la note AFL1 dans « ${x.titre} »`,"Ajouter",`data-act="dwCrit" data-id="${x.id}"`)});
  if(!its.some(x=>x.t==="qcm"))P("v","Pas de QCM de connaissances","Ajouter",'data-act="dwEl" data-k="qcm"');
  return r}
function dwJauge(C){const n=g=>C.filter(c=>c.g===g).length;return Math.max(0,Math.min(100,100-22*n("r")-8*n("o")-2*n("v")))}
const DW_G={r:"🔴",o:"🟠",v:"🟢"};
const dwChkRow=c=>`<div class="dw-chk ${c.g}"><span>${DW_G[c.g]}</span><p>${esc(c.t)}</p><button class="btn small${c.g==="r"?" primary":""}" ${c.at}>${esc(c.b)} →</button></div>`;
function dwHead(titre,crumb){const on=DWIA(),first=load("dwIA")===null;
  return`<div class="dw-top"><button class="dw-back" data-act="dwBack" aria-label="Retour">${DW_CH_L}</button><h1>${esc(titre)}</h1><button class="dw-ia${on?" on":""}" data-act="dwIA" aria-pressed="${on}">✨ IA ${on?"ON":"OFF"}</button></div>
  ${crumb?`<div class="dw-crumb">${crumb.map(esc).join(" › ")}</div>`:""}
  ${first?`<div class="dw-tip"><p>✨ Activez l'IA pour qu'elle crée les éléments à partir de vos documents. On peut changer à n'importe quelle question : rien n'est perdu.</p><button data-act="dwIA" data-v="0" aria-label="Masquer">✕</button></div>`:""}`}
function dwSuggest(){const C=dwChecks();if(!C.length)return`<div class="dw-ok"><span class="ck">✓</span><div><b>Tout est prêt !</b><small>Vous pouvez diffuser l'activité.</small></div></div>`;
  return`<p class="dw-sug">💡 Prochaine étape conseillée : <b>${esc(C[0].t)}</b></p>`}
function dwElBody(k){const ia=DWIA(),hasCa5=dossierItems.some(x=>x.id===CA5_ID),O=dwOpt;
  const iaN=`<p class="hint" style="margin:0">${ia?"✨ Mode IA : l'IA lit vos documents et prépare l'élément ; vous validez ensuite tout en bac à sable.":"Mode sans IA : vous partez d'un modèle ou construisez vous-même. Passez l'IA sur ON pour qu'elle crée à partir de vos documents."}</p>`;
  if(DW.dep)return`<button class="dw-link" data-act="dwDep" data-v="0">‹ Autres façons</button>`+dwFicheForm(k==="ref"?["Référentiel d'activité","Critères d'évaluation (référentiel)"]:k==="ind"?["Fiche d'observation"]:["Consignes","Fiche technique","Échauffement","Règlement","Schéma"]);
  if(k==="car")return iaN+(ia?O("📄","À partir de mon carnet papier / Word / PDF","Photo ou PDF : l'IA le reproduit",'data-act="crIA" data-m="photo"')+O("📑","À partir du référentiel","Carnet corrigé fidèlement au référentiel",'data-act="crIA" data-m="ref"')+O("💬","En décrivant ce que je veux","Une ou deux phrases suffisent",'data-act="crIA" data-m="phrase"')
    :O("🏋️","Carnet de musculation","Séries, charges, répétitions, ressenti",'data-act="crTpl" data-k="muscu"')+O("🏃","Carnet de course","Temps visé, temps de passage, régularité",'data-act="crTpl" data-k="course"')+O("🤸","Progression technique","Éléments et niveau d'acquisition",'data-act="crTpl" data-k="technique"')+(hasCa5?"":O("🔥","Carnet CA5 cross training","Le carnet complet, prêt à l'emploi",'data-act="dosAddCa5"'))+O("📄","Construire case par case","Partir d'un carnet vierge",'data-act="crTpl" data-k="vierge"'));
  if(k==="ind")return iaN+(ia?O("🖼️","Rendre ma fiche cliquable","Copie fidèle de votre fiche ; pseudo élève et coach ajoutés",'data-act="crIA" data-m="fidele"')+O("📷","À partir de ma fiche papier","Version adaptée au téléphone",'data-act="crIA" data-m="photo"')+O("📑","À partir du référentiel","L'IA crée la fiche et ses critères",'data-act="crIA" data-m="ref"')
    :O("📎","Déposer ma fiche telle quelle","Image ou PDF consultable, non cliquable",'data-act="dwDep" data-v="1"')+O("👀","Construire la fiche","Critères oui / non, compteurs, chrono",'data-act="crTpl" data-k="observation"')+O("⚖️","Fiche de juge","Co-évaluation : une note par critère",'data-act="crTpl" data-k="juge"')+O("📄","Fiche vierge","Bloc par bloc",'data-act="crTpl" data-k="vierge"'));
  if(k==="col")return iaN+`<p class="hint" style="margin:0">La fiche est remplie pour un groupe : les parties « collectives » donnent la même note à tous les membres, les parties « individuelles » sont propres à chaque élève (réglable dans l'éditeur, partie par partie).</p>`
    +(ia?O("🖼️","Rendre ma fiche collective cliquable","Copie fidèle ; l'IA propose les cases communes et individuelles",'data-act="dwGrpIA" data-m="fidele"')+O("📷","À partir de ma fiche papier","Version adaptée au téléphone",'data-act="dwGrpIA" data-m="photo"')+O("💬","En la décrivant","ex. « Fiche acrosport : figures réalisées par le groupe, rôle tenu par chacun »",'data-act="dwGrpIA" data-m="phrase"')
    :O("👥","Construire la fiche du groupe","Critères observés, taille du groupe réglable",'data-act="dwGrp" data-k="observation"')+O("📄","Fiche de groupe vierge","Bloc par bloc",'data-act="dwGrp" data-k="vierge"'));
  if(k==="match")return O("🏆","Créer la feuille de match","Poules de 3 aller-retour ou de 4 aller simple, arbitres en direct",'data-act="dosAddOutil" data-k="feuille"')+`<p class="hint" style="margin:0">La note /20 tirée de la feuille se règle ensuite en la <b>reliant</b> au référentiel.</p>`;
  if(k==="ref")return iaN+(ia?O("📑","Je dépose mon référentiel","PDF, photo : l'IA le lit et crée critères, tableau AFL1 et barème",'data-act="crIA" data-m="ref"')
    :(dossier.ca==="CA5"&&!hasCa5?O("🔥","Référentiel national CA5 (cross training)","Déjà dans l'appli, avec son carnet",'data-act="dosAddCa5"'):"")+O("✍️","Je le saisis à la main","Dans un carnet ou une fiche : onglet Critères (tableau AFL1, degrés)",'data-act="dwGo" data-s="lier"')+O("📎","Je dépose le document pour le consulter","Pas de calcul de note",'data-act="dwDep" data-v="1"'))
    +`<p class="hint" style="margin:0">Règle fixe : l'AFL1 n'est jamais autoévaluée, elle se lit dans un tableau à double entrée. Feuille de match : le tableau se règle dans sa note /20.</p>`;
  if(k==="auto"){const L=dossierItems.filter(x=>x.t==="carnet"||(x.t==="outil"&&x.kind==="feuille"));
    return`<p class="hint" style="margin:0">L'élève s'autoévalue sur l'AFL2 et l'AFL3 (jamais l'AFL1), dans l'onglet « Mon évaluation » pour le cycle, modifiable à tout moment. Choisissez le support qui porte l'autoévaluation :</p>`
    +(L.length?L.map(x=>x.t==="carnet"?O("📒",x.titre,"Critères AFL2 / AFL3 en « autoévaluation »",`data-act="dwCrit" data-id="${x.id}"`):O("🏆",x.titre,"Répartition AFL2 / AFL3 dans la note /20",`data-fn="open" data-id="${x.id}"`)).join(""):`<p class="dw-sub">Ajoutez d'abord un carnet, une fiche ou une feuille de match.</p>`+O("➕","Ajouter un élément","",'data-act="dwGo" data-s="add"'))}
  if(k==="qcm")return iaN+(ia?dwFileOpt("📄","À partir d'un document","PDF, Word ou photo : l'IA écrit les questions (réponses en images si schémas)","dos-qcm-pdf")+dwFileOpt("📚","Plusieurs QCM à partir d'un document","Banque de questions numérotées","dos-bq-file")
    :O("📝","Écrire les questions","Partir d'un QCM vide",'data-act="qOpenEd"')+(dossierItems.some(x=>x.t==="qcm"||x.t==="banque")?O("🧩","QCM d'examen composé","Piocher dans les QCM d'entraînement",'data-act="qCompose"'):""));
  if(k==="out")return O("⏱️","Scoreur","Points, bonus et chrono",'data-act="dosAddOutil" data-k="scoreur"')+O("🧭","Course d'orientation","Formats, cartons corrigés automatiquement, chrono",'data-act="dosAddOutil" data-k="co"')+O("🏆","Feuille de match","Poules, scores, arbitres",'data-act="dosAddOutil" data-k="feuille"')+`<p class="hint" style="margin:0">Un outil n'apparaît dans « Leçon du jour » que s'il est relié à une leçon, pour que les scores s'enregistrent dans la bonne activité.</p>`;
  return dwFicheForm(["Consignes","Fiche technique","Échauffement","Règlement","Schéma"])+`<p class="hint" style="margin:0">La date d'apparition se règle en reliant le document à une leçon.</p>`}
function dwR2Body(x){const O=dwOpt,ia=DWIA(),st=dwSt(x);let h=`<p class="dw-sub">État actuel : <b>${esc(st.l)}</b></p>`;
  if(x.t==="carnet")h+=O("📐","À une AFL / un axe du tableau AFL1","Onglet Critères : quelles cases comptent pour quel critère (somme, moyenne, seuils, dernière séance…)",x.id===CA5_ID?'data-act="openCa5"':`data-act="dwCrit" data-id="${x.id}"`)
    +(ia?`<p class="hint" style="margin:0">✨ Dans l'éditeur, « Modifier avec l'IA » peut créer les liens case → critère à partir de votre référentiel ; vous validez ensuite.</p>`:`<p class="hint" style="margin:0">Touchez une case puis « Créer un critère », réglez la règle de calcul. Une case reliée à deux critères compte deux fois.</p>`);
  else if(x.t==="outil"&&x.kind==="feuille")h+=O("🎯","À la note /20 du référentiel","AFL1 = points (marqués + bonus) × degré de maîtrise, AFL2 / AFL3 autoévaluées",`data-fn="open" data-id="${x.id}"`)+O("📅","À une leçon","Classes › la classe › Préparer",'data-nav="classes"');
  else if(x.t==="qcm"&&qNorm(x.q).mode!=="examen")h+=`<p class="hint" style="margin:0">🏋️ QCM d'entraînement : il ne compte dans aucune AFL. Pour qu'il compte dans la note, passez-le en examen.</p>`+O("✏️","Réglages du QCM","Entraînement / examen, score affiché",`data-act="qOpenEd" data-id="${x.id}"`);
  else if(x.t==="qcm")h+=`<div class="dw-l">Le QCM compte pour :</div><div class="dw-chips">${["AFL1","AFL2","AFL3"].map(a=>`<button class="dw-chip${qNorm(x.q).afl===a?" on":""}" data-act="dwQAfl" data-id="${x.id}" data-v="${a}">${a}</button>`).join("")}</div>`+O("✏️","Réglages du QCM","Noté sur, note gardée, entraînement / examen",`data-act="qOpenEd" data-id="${x.id}"`);
  else if(x.t==="banque")h+=O("🧩","À un QCM d'examen","Piocher des questions dans la banque",'data-act="qCompose"');
  else if(x.t==="outil")h+=O("📅","À une leçon","Classes › la classe › Préparer : ajoutez l'outil à la séance",'data-nav="classes"');
  else h+=O("📅","À une leçon ou une date d'apparition","Classes › la classe › Préparer : programmez le document",'data-nav="classes"');
  return h}
/* ====== 2026.12.05-5 : analyse — comment chaque document est utilisé (rempli par qui, relié à quoi, note ou non) + explication rédigée par l'IA ====== */
const DW_CAL={seuils:"seuils sur",ecart:"écart à une cible sur",rythme:"régularité de",reperes:"nombre de repères dans"};
const DW_AFLPTS={AFL1:12,AFL2:4,AFL3:4};
function dwChampL(M,p){const[a,b]=String(p||"").split(".");const S=M.sections.find(x=>x.id===a),f=S&&S.champs.find(c=>c.id===b);return f?f.label:"?"}
function dwCrHow(M,c){const k=c.calcul||{};
  if(k.type==="grille"){const[a,b]=String(k.champ).split(".");const S=M.sections.find(x=>x.id===a),f=S&&S.champs.find(y=>y.id===b);return f?`tableau à double entrée « ${(f.lignes&&f.lignes.titre)||"lignes"} × ${(f.colonnes&&f.colonnes.titre)||"colonnes"} » (/${grilleMax(f)})`:"tableau à double entrée"}
  if(k.type==="complet")return`taux de remplissage du carnet (${(k.champs||[]).length} cases)`;
  if(DW_CAL[k.type])return`${DW_CAL[k.type]} « ${dwChampL(M,k.source&&k.source.champ)} »`;
  return"autoévaluation de l'élève (« Mon évaluation »), le prof peut poser son degré"}
function dwUse(x){const U={id:x.id,ic:dwIc(x),titre:x.titre,type:"",role:"",qui:"",ou:"",liens:[],src:[],note:{k:"non",t:""}};
  const lesson="dans « Leçon du jour » seulement si vous l'ajoutez à la leçon (Classes › Préparer)";
  if(x.t==="carnet"){const M=dwM(x);if(!M){U.type="Carnet";U.qui="—";U.note={k:"non",t:"Illisible : ouvrez-le pour le vérifier"};return U}
    const obs=dwCatOf(x)==="obs";U.type=M.gabarit?"Fiche d'observation (copie fidèle de votre fiche)":obs?"Fiche d'observation":"Carnet d'entraînement";
    U.role=(M.description||"").trim()||(obs?"Un camarade observe l'élève pendant sa prestation et remplit la fiche.":"L'élève prépare, réalise et analyse ses séances.");
    const coachCh=[...new Set(M.sections.flatMap(S=>S.champs.filter(f=>f.coach).map(f=>f.label)))],juge=M.sections.some(S=>S.champs.some(f=>f.type==="pseudo"&&f.qui==="juge")),indiv=M.sections.filter(S=>S.portee==="individuelle").map(S=>S.titre);
    U.qui=M.partage==="groupe"?`Un groupe de ${M.groupeMin===M.groupeMax?M.groupeMin:M.groupeMin+" à "+M.groupeMax} élèves remplit la même page${indiv.length?` ; parties propres à chaque élève : ${indiv.join(", ")}`:""} · ${M.noteGroupe?"note commune au groupe":"note individuelle"}`
      :M.partage==="coach"?`L'élève, avec un coach (camarade qu'il choisit) qui saisit depuis son propre téléphone${coachCh.length?` — le coach remplit : ${coachCh.slice(0,5).join(", ")}${coachCh.length>5?"…":""}`:""}`:"L'élève seul";
    if(juge)U.qui+=" · un juge est désigné sur la fiche";
    U.qui+=". Vous corrigez dans « Corriger ».";
    U.ou=!x.pub?"⚙️ En bac à sable : les élèves ne le voient pas encore":(M.pages==="cycle"?"Une seule page pour tout le cycle":M.pages==="plusieurs"?"Une page complétée sur plusieurs leçons, puis validée":"Une nouvelle page à chaque leçon")+(x.pub?", dans l'activité de l'élève":"");
    M.criteres.forEach(c=>{const auto=!c.calcul||c.calcul.type==="autoeval";U.src.push({afl:c.afl,auto,t:`${c.label} ← ${dwCrHow(M,c)}`});U.liens.push(`${c.afl} · ${c.label} ← ${dwCrHow(M,c)}`)});
    const tb=(M.bareme.afl1||{}).table||[];if(tb.length)U.liens.push(`AFL1 : points obtenus → note /${M.bareme.afl1.max} (barème de ${tb.length} paliers)`);
    const calc=U.src.filter(s=>!s.auto),au=U.src.filter(s=>s.auto);
    U.note=!x.pub?{k:"non",t:"Pas encore : terminez-le dans le bac à sable"}:calc.length?{k:"oui",t:`Oui, calculée automatiquement à partir des cases : ${[...new Set(calc.map(s=>s.afl))].join(", ")}${au.length?` ; ${[...new Set(au.map(s=>s.afl))].join(", ")} par autoévaluation`:""}`}
      :au.length?{k:"part",t:`Partiellement : seulement l'autoévaluation (${[...new Set(au.map(s=>s.afl))].join(", ")}) ; aucune case ne donne de note`}:{k:"non",t:"Non : aucun critère relié"};
    if(!x.pub)U.src=[];return U}
  if(x.t==="outil"&&x.kind==="feuille"){const N=x.note&&x.note.on!==false?fnNorm(x.note):null;
    U.type="Feuille de match / de poule";U.role="Poules, scores, bonus et classement des matchs.";
    U.qui="Un élève arbitre saisit le score depuis son téléphone ; la feuille s'affiche en direct chez les autres. Les élèves s'autoévaluent sous la feuille.";
    U.ou=`Elle apparaît ${lesson} ; verrouillée à la fin de la leçon`;
    if(N){const m1=fnMax1(N);U.src=[{afl:"AFL1",auto:false,t:`points ${N.mode==="moyenne"?"(moyenne par match)":"(total des matchs)"} × degré de maîtrise, tableau à double entrée (/${m1})`},...(fnSrc2(N,dossierItems)==="qcm"?[]:[{afl:"AFL2",auto:true,t:`autoévaluation sous la feuille (/${N.afl2.sur})`}]),{afl:"AFL3",auto:true,t:`autoévaluation sous la feuille (/${N.afl3.sur})`}];
      U.liens=U.src.map(s=>`${s.afl} ← ${s.t}`);U.note={k:"oui",t:`Oui : note sur ${+(m1+N.afl2.sur+N.afl3.sur).toFixed(1)}, visible du seul élève avec « Voir ma note »`}}
    else U.note={k:"non",t:"Non : elle sert seulement aux scores et au classement (pas reliée à la note /20)"};return U}
  if(x.t==="outil"){const co=x.kind==="co";U.type=co?"Course d'orientation":(OUTILS[x.kind]||{}).nom||"Outil";
    U.role=co?"Cartons de balises corrigés automatiquement, avec chrono.":"Compter les points, les bonus et le temps pendant la séance.";
    U.qui=co?"L'élève (ou son binôme) valide ses balises sur le téléphone":"Un élève (scoreur) depuis son téléphone";U.ou=`Il apparaît ${lesson}`;
    U.note={k:"non",t:co?"Non : résultats et temps, pas de note AFL":"Non : les scores servent pendant la séance"};return U}
  if(x.t==="qcm"){const Q=qNorm(x.q),nq=(Q.questions||[]).length,car=Q.carnet&&dossierItems.find(y=>y.id===Q.carnet);
    U.type=Q.mode==="examen"?"QCM d'examen":"QCM d'entraînement";U.role=`${nq} question${nq>1?"s":""} de connaissances, corrigées automatiquement.`;
    U.qui="L'élève seul";U.ou=Q.mode==="examen"?"En plein écran dans « En classe » quand vous l'activez ; une seule fois, quitter la page vous alerte":"Dans « Documents du cycle », autant d'essais que l'élève veut, tout le cycle";
    /* 2026.12.07-11 : seuls les QCM d'examen comptent dans la note ; l'entraînement n'apparaît plus comme source d'AFL */
    if(nq&&Q.mode==="examen")U.src=[{afl:Q.afl,auto:false,t:`note du QCM d'examen /${Q.sur} (une seule tentative)`}];
    U.liens=U.src.map(s=>`${s.afl} ← ${s.t}`);if(car)U.liens.push(`Proposé dans « ${car.titre} »`);
    U.note=!nq?{k:"non",t:"Pas encore : aucune question"}:Q.mode==="examen"?{k:"oui",t:`Oui : /${Q.sur}, compte dans l'${Q.afl}`}:{k:"non",t:`Non : QCM d'entraînement, l'élève voit son score /${Q.sur} mais il ne compte pas dans la note`};return U}
  if(x.t==="banque"){U.type="Banque de questions";U.role="Réserve de questions numérotées.";U.qui="Vous seul (🔒 réservée à l'enseignant)";U.ou="Les élèves ne la voient pas : elle sert à composer des QCM";U.liens=["QCM composés à partir d'elle"];U.note={k:"non",t:"Non directement : ce sont les QCM composés qui donnent une note"};return U}
  const ref=dwCatOf(x)==="ref";U.type=ref?"Référentiel (document)":"Document élève";U.role=ref?"Le texte officiel des attendus et des critères.":"Ressource à lire (consignes, échauffement, règlement…).";
  U.qui="Personne : il se consulte";U.ou="Dans « Documents du cycle » (consultable par les élèves), ou à une date si vous le programmez dans une leçon";
  U.note={k:"non",t:ref?"Non : un document déposé ne calcule rien. Pour qu'il donne une note, il faut le saisir dans un carnet ou une fiche (onglet Critères) ou dans la note /20 d'une feuille de match":"Non"};return U}
function dwNoteRows(L){const ev=dwEval();if(ev==="form")return"";
  return["AFL1","AFL2","AFL3"].map(a=>{const S=L.flatMap(U=>U.src.filter(s=>s.afl===a).map(s=>({...s,titre:U.titre})));const calc=S.filter(s=>!s.auto);
    const w=!S.length?`<p class="dw-nr r">🔴 Aucun document ne donne cette note.</p>`:a==="AFL1"&&calc.length>1?`<p class="dw-nr o">🟠 Plusieurs documents notent l'AFL1 : vérifiez lequel compte (ou la part de chacun).</p>`:a==="AFL1"&&!calc.length?`<p class="dw-nr r">🔴 L'AFL1 n'est jamais autoévaluée : elle doit venir d'un tableau à double entrée.</p>`:"";
    return`<div class="dw-nb"><h4>${a}${ev==="certif"?` <small>· ${DW_AFLPTS[a]} pts attendus</small>`:""}</h4>${S.map(s=>`<p>${s.auto?"🪞":"⚙️"} <b>${esc(s.titre)}</b> : ${esc(s.t)}</p>`).join("")}${w}</div>`}).join("")
    +`<p class="hint" style="margin:6px 0 0">⚙️ calculée automatiquement · 🪞 autoévaluation de l'élève</p>`}
const DW_NK={oui:["✅","Donne une note"],part:["🟡","Note partielle"],non:["⚪","Pas de note"]};
function dwUseCard(U,ex){const n=DW_NK[U.note.k];
  return`<details class="dw-use"><summary><span class="dw-ui">${U.ic}</span><span class="dw-ut"><b>${esc(U.titre)}</b><small>${esc(U.type)}</small></span><span class="dw-un ${U.note.k}">${n[0]} ${n[1]}</span></summary>
    ${ex?`<p class="dw-uia">✨ ${esc(ex)}</p>`:""}<dl><dt>À quoi ça sert</dt><dd>${esc(U.role)}</dd><dt>Rempli par</dt><dd>${esc(U.qui)}</dd><dt>Où, quand</dt><dd>${esc(U.ou)}</dd>
    <dt>Relié à</dt><dd>${U.liens.length?`<ul>${U.liens.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`:"Rien"}</dd><dt>Note</dt><dd class="dw-un ${U.note.k}">${esc(U.note.t)}</dd></dl></details>`}
function dwFaits(){const d=dossier,L=dossierItems.map(dwUse);
  return{activite:{nom:dwNom(),champ:d.ca||"",activite:d.apsa||"",niveau:d.niveau||"",evaluation:DW_EV[dwEval()][1],classes:dwCls().map(c=>c.nom).length},
    documents:L.map(U=>({titre:U.titre,type:U.type,role:U.role,rempli_par:U.qui,ou_quand:U.ou,relie_a:U.liens,note:U.note.t})),
    a_faire:dwChecks().map(c=>({gravite:{r:"bloquant",o:"avertissement",v:"conseil"}[c.g],texte:c.t}))}}
const dwHash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return String(h)};
function dwExplGet(){const F=dwFaits(),k=dwHash(JSON.stringify(F)),c=load("dwExpl_"+dossier.id);return{F,k,r:c&&c.k===k?c.r:null,old:c&&c.k!==k?c.r:null}}
async function dwExpliquer(){if(!DW||DW.explBusy)return;const{F,k}=dwExplGet();DW.explBusy=true;DW.explErr="";rerenderKeep();
  try{const ia=await import("./ia.js?v=2026.12.07-13");const r=await ia.expliquerActivite({faits:F,cle:IAKEY});lsSet("dwExpl_"+dossier.id,{k,r});DW.explBusy=false;rerenderKeep()}
  catch(e){console.error(e);let m=String(e&&e.message||e);try{const ia=await import("./ia.js?v=2026.12.07-13");m=ia.iaMessage(e)}catch(x){}DW.explBusy=false;DW.explErr=m;rerenderKeep()}}
function dwExplHTML(){const ia=DWIA(),E=dwExplGet(),r=E.r;
  if(!ia)return`<p class="hint" style="margin:0 0 8px">Passez l'IA sur ON pour qu'elle rédige une explication complète de l'activité (déroulé pour l'élève, construction de la note, points d'attention). La fiche de chaque document ci-dessous est toujours affichée.</p>`;
  if(DW.explBusy)return`<div class="dw-prop">✨ L'IA lit le dossier (10 à 30 secondes)…<div class="row"><button class="btn small" data-act="iaStop">Annuler</button></div></div>`;
  const err=DW.explErr?`<p class="dw-nr r">${esc(DW.explErr)}</p>`:"";
  if(!r)return err+`<button class="btn primary" data-act="dwExpl">✨ Expliquer l'activité avec l'IA</button>${E.old?`<p class="hint" style="margin:6px 0 0">Le dossier a changé depuis la dernière explication : redemandez-la.</p>`:""}`;
  const li=a=>(Array.isArray(a)?a:[]).filter(Boolean).map(t=>`<li>${esc(t)}</li>`).join("");
  return err+`<div class="dw-ex">${r.resume?`<p>${esc(r.resume)}</p>`:""}
    ${li(r.deroule)?`<h4>Le cycle vu par l'élève</h4><ol>${li(r.deroule)}</ol>`:""}
    ${r.note?`<h4>La note</h4><p>${esc(r.note)}</p>`:""}
    ${li(r.attention)?`<h4>Points d'attention</h4><ul>${li(r.attention)}</ul>`:""}
    <button class="btn small" data-act="dwExpl">🔁 Redemander</button></div>`}
function dwUseSection(){const L=dossierItems.map(dwUse),E=dwExplGet(),ex=t=>{const a=E.r&&Array.isArray(E.r.elements)?E.r.elements.find(e=>e&&norm(e.titre||"")===norm(t)):null;return a?a.explication:""};
  return`<section class="dw-card"><h3>📖 Comment fonctionne l'activité</h3>${dwExplHTML()}
    <div class="dw-l" style="margin-top:10px">Chaque document (touchez pour le détail)</div>${L.map(U=>dwUseCard(U,DWIA()?ex(U.titre):"")).join("")||'<p class="dw-sub">Aucun document.</p>'}</section>
    ${dwEval()==="form"?"":`<section class="dw-card"><h3>🎯 Comment se construit la note${dwEval()==="certif"?" /20":""}</h3>${dwNoteRows(L)}</section>`}`}
function vDossierEd(){const d=dossier;
  if(!DW||DW.id!==d.id)DW={id:d.id,scr:d.wiz&&d.wiz!=="ok"?d.wiz:"hub"};
  if(DW.scr==="el"&&DW.n0!=null&&dossierItems.length>DW.n0){DW.nouv=dossierItems[dossierItems.length-1].id;DW.scr="hub";DW.n0=null;DW.dep=false;CR=null;dosGen=false}
  const s=DW.scr,nom=dwNom()||"Nouvelle activité",O=dwOpt,ia=DWIA();let h="",bar="";
  const idk=v=>`<button class="dw-idk" data-act="dwIdk" data-v="${v}">❓ Je ne sais pas</button>`;
  if(s==="c2"){h=dwHead("Créer une activité",[nom,"Remplir le dossier"])+`<section class="dw-card"><h2>Comment remplir ce dossier ?</h2>
      ${O("🗂️","Partir d'un dossier vide","Vous ajoutez les éléments un par un",'data-act="dwC2" data-v="vide"')}
      ${O("📑","Copier une de mes activités","Carnets, fiches, outils, QCM, barèmes — pas les classes ni les résultats",'data-act="dwC2" data-v="copie"')}
      ${O("📦","Importer une activité du Stock","Une copie personnelle de l'activité d'un collègue",'data-act="dwC2" data-v="stock"')}
      ${DW.copie?`<div class="dw-l">Quelle activité copier ?</div>${dossiers.filter(x=>x.id!==d.id).map(x=>O("📁",x.titre,x.ca||"",`data-act="dwCopy" data-id="${x.id}"`)).join("")||'<p class="dw-sub">Vous n\'avez pas encore d\'autre activité.</p>'}`:""}
      ${idk("vide")}</section>`}
  else if(s==="c3"){const sug=ia&&!d.apsa&&!DW.noSug?Object.entries(DW_APSA).flatMap(([ca,L])=>L.map(a=>[ca,a])).find(([,a])=>norm(nom).includes(norm(a).split(/[ -]/)[0])):null;
    h=dwHead("Créer une activité",[nom,"Champ d'apprentissage"])+`<section class="dw-card"><h2>Champ d'apprentissage et activité support ?</h2>
      ${sug?`<div class="dw-prop">✨ Proposition : <b>${sug[0]} · ${esc(sug[1])}</b><div class="row"><button class="btn primary small" data-act="dwApsa" data-ca="${sug[0]}" data-v="${esc(sug[1])}">Confirmer</button><button class="btn small" data-act="dwSet" data-k="noSug">Changer</button></div></div>`:""}
      <div class="dw-chips">${DW_CA.slice(1).map(([v,l])=>`<button class="dw-chip${d.ca===v?" on":""}" data-act="dwSet" data-k="ca" data-v="${v}" title="${esc(l)}">${v}</button>`).join("")}</div>
      ${d.ca?`<p class="dw-sub">${esc((DW_CA.find(x=>x[0]===d.ca)||[])[1]||"")}</p><div class="dw-chips">${(DW_APSA[d.ca]||[]).map(a=>`<button class="dw-chip${d.apsa===a?" on":""}" data-act="dwApsa" data-ca="${d.ca}" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>
        <label class="dw-f"><span class="dw-l">Autre activité</span><input data-dos="apsa" maxlength="60" placeholder="ex. Ultimate" value="${esc((DW_APSA[d.ca]||[]).includes(d.apsa)?"":d.apsa||"")}"></label>`:""}</section>`;
    bar=`<div class="dw-bar"><button class="dw-draft" data-act="dwDraft">💾 Enregistrer et quitter</button><button class="dw-next" data-act="dwGo" data-s="c4">Suivant →</button></div>`}
  else if(s==="c4")h=dwHead("Créer une activité",[nom,"Niveau"])+`<section class="dw-card"><h2>Niveau ?</h2><div class="dw-chips">${DW_NIV.map(n=>`<button class="dw-chip${d.niveau===n?" on":""}" data-act="dwSet" data-k="niveau" data-v="${esc(n)}">${esc(n)}</button>`).join("")}</div></section>`;
  else if(s==="c5")h=dwHead("Créer une activité",[nom,"Type d'évaluation"])+`<section class="dw-card"><h2>Type d'évaluation ?</h2>${Object.entries(DW_EV).map(([k,[ic,t,x]])=>O(ic,t+(dwEval()===k&&!d.evalType?" (conseillé)":""),x,`data-act="dwSet" data-k="evalType" data-v="${k}"`)).join("")}${idk(DW_COL.includes(d.niveau)?"college":"certif")}</section>`;
  else if(s==="m01"){const cl=dwCls();h=dwHead("Modifier l'activité",[nom])+`<section class="dw-card"><h2>⚠️ Activité en cours d'utilisation</h2>
      <p class="dw-sub">Elle est activée pour <b>${esc(cl.map(c=>c.nom).join(", "))}</b> : les élèves verront les changements tout de suite, et les fiches déjà remplies suivent (notes recalculées).</p>
      ${O("✏️","Modifier quand même","Les fiches déjà remplies suivent",'data-act="dwGo" data-s="hub"')}${O("📑","Faire une copie et modifier la copie","L'activité en cours ne change pas",'data-fn="dup"')}
      ${O("🔍","Voir d'abord l'analyse","Ce qui est fait, ce qui reste à faire",'data-act="dwGo" data-s="an"')}</section>`}
  else if(s==="add"){const P=DW_PRIO[d.ca]||Object.keys(DW_EL),K=DW.all?Object.keys(DW_EL):P;
    h=dwHead(nom,[nom,"Ajouter"])+`<section class="dw-card"><h2>Que voulez-vous créer ?</h2>${K.map(k=>O(DW_EL[k][0],DW_EL[k][1],DW_EL[k][2],`data-act="dwEl" data-k="${k}"`)).join("")}
      ${DW.all?"":`<button class="dw-link" data-act="dwSet" data-k="all">Voir tout (${Object.keys(DW_EL).length} éléments) ›</button>`}</section>`}
  else if(s==="el"){const k=DW.el,E=DW_EL[k],hasCa5=dossierItems.some(x=>x.id===CA5_ID);
    h=dwHead(nom,[nom,"Ajouter",E[1]])+`<section class="dw-card"><h2>${E[0]} ${esc(E[1])}</h2>${(CR||dosGen)?vCreer(hasCa5):dwElBody(k)}</section>`}
  else if(s==="els")h=dwHead(nom,[nom,"Modifier un élément"])+`<section class="dw-card"><h2>Les éléments du dossier</h2><div class="docs">${dossierItems.map((x,i)=>dwRow(x,i)).join("")||'<p class="dw-sub">Aucun élément.</p>'}</div></section>`;
  else if(s==="lier"){const L=dossierItems.map(x=>[x,dwSt(x)]).sort((a,b)=>(a[1].k==="lien"?0:1)-(b[1].k==="lien"?0:1));
    h=dwHead(nom,[nom,"Relier"])+(dossierItems.length<1?`<section class="dw-card"><p class="dw-sub">Ajoutez d'abord un élément.</p>${O("➕","Ajouter un élément","",'data-act="dwGo" data-s="add"')}</section>`
      :`<section class="dw-card"><h2>Quel élément voulez-vous relier ?</h2>${ia?`<p class="hint" style="margin:0">✨ Propositions : les éléments pas encore reliés sont en premier, avec la liaison conseillée.</p>`:""}
      ${L.map(([x,st])=>O(dwIc(x),esc(x.titre),st.l+(ia&&st.k==="lien"?` · conseil : ${x.t==="outil"&&x.kind==="feuille"?"note /20":x.t==="carnet"?"AFL1 (tableau)":"une leçon"}`:""),`data-act="dwR2" data-id="${x.id}"`)).join("")}</section>`)}
  else if(s==="r2"){const x=dossierItems.find(y=>y.id===DW.lid);if(!x){DW.scr="lier";return vDossierEd()}
    h=dwHead(nom,[nom,"Relier",x.titre])+`<section class="dw-card"><h2>À quoi voulez-vous relier « ${esc(x.titre)} » ?</h2>${dwR2Body(x)}</section>
      <section class="dw-card">${O("🔗","Relier un autre élément","",'data-act="dwGo" data-s="lier"')}${O("🏠","Retour au dossier","",'data-act="dwGo" data-s="hub"')}</section>`}
  else if(s==="an"){const C=dwChecks(),j=dwJauge(C),cl=dwCls(),its=dossierItems,n=f=>its.filter(f).length;
    const fait=[["Carnets",n(x=>x.t==="carnet"&&dwCatOf(x)!=="obs")],["Fiches d'observation",n(x=>x.t==="carnet"&&dwCatOf(x)==="obs")],["Feuilles de match",n(x=>x.t==="outil"&&x.kind==="feuille")],["Référentiel",n(x=>dwCatOf(x)==="ref")+(its.some(x=>dwAfl(x).includes("AFL1"))?1:0)],["QCM",n(x=>x.t==="qcm"||x.t==="banque")],["Outils",n(x=>x.t==="outil"&&x.kind!=="feuille")],["Documents",n(x=>x.t==="fiche"&&dwCatOf(x)!=="ref")],["Éléments reliés",n(x=>dwAfl(x).length)],["Classes",cl.length]];
    h=dwHead("Analyse",[nom,"Analyse"])+`<section class="dw-card"><h2>${esc(nom)}</h2><p class="dw-sub">${esc([d.ca,d.apsa,d.niveau,DW_EV[dwEval()][1]].filter(Boolean).join(" · "))} · ${cl.length?"Activée dans "+esc(cl.map(c=>c.nom).join(", ")):"Brouillon"}</p>
      <div class="dw-gauge"><i style="width:${j}%;background:${j>=90?"#16a34a":j>=60?"#f59e0b":"#dc2626"}"></i></div><b>Prête à ${j} %</b></section>
      <section class="dw-card"><h3>Ce qui est fait</h3><ul class="dw-rc">${fait.map(([t,v])=>`<li>${v?"✅":"▫️"} ${esc(t)} : <b>${v}</b></li>`).join("")}</ul></section>
      ${dwUseSection()}<section class="dw-card"><h3>Ce qu'il reste à faire</h3>${C.length?C.map(dwChkRow).join(""):'<p class="dw-sub">Rien : l\'activité est prête. 🎉</p>'}</section>
      <section class="dw-card"><h3>Liaisons</h3><div class="dw-sch">${its.map(x=>{const a=dwAfl(x);return`<div class="${a.length||x.t==="fiche"||x.t==="banque"?"":"lien"}"><span>${dwIc(x)} ${esc(x.titre)}</span><b>${a.length?"→ "+a.join(", "):x.t==="fiche"||x.t==="banque"?"—":"non relié"}</b></div>`}).join("")||'<p class="dw-sub">Aucun élément.</p>'}</div></section>`;
    bar=`<div class="dw-bar"><button class="dw-draft" data-act="dwGo" data-s="hub">✏️ Modifier</button><button class="dw-next" data-act="dwGo" data-s="dif">🚀 Diffuser</button></div>`}
  else if(s==="dif"){const R=dwChecks().filter(c=>c.g==="r");
    h=dwHead(nom,[nom,"Diffuser"])+(R.length?`<section class="dw-card"><h3>À régler avant d'activer</h3>${R.map(dwChkRow).join("")}</section>`:"")
      +`<section class="dw-card"><h2>Récapitulatif</h2>${dwRecapHTML()}</section>
      <section class="dw-card"><h2>Pour quelles classes ?</h2>${classes.map(c=>{const on=(c.dossiers||[]).includes(d.id);return`<label class="row" style="gap:10px;font-weight:700"><input type="checkbox" data-doscls="${c.id}" ${on?"checked":""} ${R.length&&!on?"disabled":""} style="width:22px;height:22px"> ${esc(c.nom)}</label>`}).join("")||'<p class="dw-sub">Aucune classe : créez-la d\'abord dans « Mes classes ».</p>'}
        ${R.length?'<p class="dw-sub" style="color:#b91c1c">L\'activation est bloquée tant que les points en rouge ne sont pas réglés.</p>':'<p class="dw-sub" style="font-size:.88rem">Les leçons et la date d\'apparition des documents se programment ensuite dans la classe (Préparer).</p>'}</section>
      ${vShareBox()}<section class="dw-card"><h3>Autres actions</h3><div class="row"><button class="btn small" data-fn="dup">📑 Dupliquer (autre niveau)</button><button class="btn danger small" data-act="dosDelete">Supprimer l'activité</button></div></section>`;
    bar=`<div class="dw-bar"><button class="dw-draft" data-act="dwGo" data-s="hub">‹ Dossier</button><button class="dw-next" data-act="dwDraft">Terminer ✓</button></div>`}
  else{/* hub */const C=dwChecks(),red=C.some(c=>c.g==="r"),nx=DW.nouv&&dossierItems.find(x=>x.id===DW.nouv);
    h=dwHead(nom,[nom])+(nx?`<section class="dw-card dw-new"><b>« ${esc(nx.titre)} » est ajouté. Voulez-vous le relier maintenant ?</b><div class="row"><button class="btn primary small" data-act="dwR2" data-id="${nx.id}">Oui, relier</button><button class="btn small" data-act="dwSet" data-k="nouv">Plus tard</button></div></section>`:"")
      +`<section class="dw-card"><div class="dw-aph"><h2>Éléments du dossier (${dossierItems.length})</h2><span class="dw-sub">${esc([d.ca,d.apsa,d.niveau].filter(Boolean).join(" · "))}</span></div>
        ${dossierItems.map(x=>{const st=dwSt(x);return`<div class="dw-el"><span>${dwIc(x)}</span><b>${esc(x.titre)}</b><small class="dw-stt ${st.k}">${esc(st.l)}</small></div>`}).join("")||'<p class="dw-sub">Le dossier est vide : commencez par « Ajouter un élément ».</p>'}</section>
      <section class="dw-card"><h2>Que voulez-vous faire maintenant ?</h2>${dwSuggest()}
        ${!red&&dossierItems.length?O("🚀","Diffuser","Activer pour vos classes, partager dans le Stock",'data-act="dwGo" data-s="dif"'):""}
        ${O("➕","Ajouter un élément","Carnet, fiche d'observation, feuille de match, référentiel, QCM…",'data-act="dwGo" data-s="add"')}
        ${O("🔗","Relier des éléments","Quelles cases comptent pour quelle AFL, outils et documents aux leçons",'data-act="dwGo" data-s="lier"')}
        ${O("✏️","Modifier un élément","Ouvrir, renommer, réordonner, retirer",'data-act="dwGo" data-s="els"')}
        ${O("🔍","Voir ce qu'il reste à faire","Analyse du dossier",'data-act="dwGo" data-s="an"')}
        ${red||!dossierItems.length?O("🚀","Diffuser","Activer pour vos classes",'data-act="dwGo" data-s="dif"'):""}
        ${O("✍️","Nom, champ, niveau, évaluation",esc([nom,d.ca,d.niveau,DW_EV[dwEval()][1]].filter(Boolean).join(" · ")),'data-act="dwGo" data-s="info"')}</section>`;
    bar=`<div class="dw-bar one"><button class="dw-draft" data-act="dwDraft">💾 Enregistrer et quitter</button></div>`}
  if(s==="info")h=dwHead(nom,[nom,"Informations"])+`<section class="dw-card"><label class="dw-f"><span class="dw-l">Nom de l'activité <em>*</em></span><input data-dos="titre" maxlength="60" value="${esc(dwNom())}"></label>
      <label class="dw-f"><span class="dw-l">Présentation <small>(optionnelle)</small></span><textarea data-dos="desc" maxlength="500">${esc(d.desc||"")}</textarea></label><div class="dw-cnt" id="dw-cnt">${(d.desc||"").length} / 500</div>
      ${O("🧭","Champ d'apprentissage et activité",esc([d.ca,d.apsa].filter(Boolean).join(" · ")||"à choisir"),'data-act="dwGo" data-s="c3" data-r="1"')}${O("🎓","Niveau",esc(d.niveau||"à choisir"),'data-act="dwGo" data-s="c4" data-r="1"')}${O("📊","Type d'évaluation",DW_EV[dwEval()][1],'data-act="dwGo" data-s="c5" data-r="1"')}</section>`;
  return`<div class="dw">${h}${bar}</div>`}
async function dwOpenAct(id,m){const c=classes.some(x=>(x.dossiers||[]).includes(id));DW={id,scr:m==="an"?"an":c?"m01":"hub",fromList:m==="an"};DQ=null;await openDossierEd(id)}
async function dwCreer(force){const nom=String((($("#dw-nom")||{}).value)||DWNOM||"").trim().slice(0,60);DWNOM=nom;
  if(!nom){toast("Donnez un nom à l'activité (ex. Cross training 2nde 3)");return}
  if(!force&&dossiers.some(x=>norm(x.titre)===norm(nom))){DQ="dup";render();return}
  go("loading");try{const id=await fb.createDossier({profId:me.uid,titre:nom,ca:"",desc:"",items:[],wiz:"c2"});DQ=null;DWNOM="";DW={id,scr:"c2",creating:true};await openDossierEd(id)}catch(e){go("error",{msg:authMsg(e)})}}
function vDossiers(){const none=!dossiers.length,O=dwOpt;
  const card=d=>`<button class="class-card" data-act="dwOpen" data-id="${d.id}" data-m="${DQ==="an"?"an":"mod"}"><span class="act-ca">${esc(d.ca||"")}</span><span class="cc-n" style="font-size:1.3rem">${esc(d.titre)}</span><span class="hint">${esc([d.apsa,d.niveau].filter(Boolean).join(" · ")||`${(d.items||[]).length} élément(s)`)}${d.wiz&&d.wiz!=="ok"?" · ⚙️ création à reprendre":""}</span><span class="chip">${classes.filter(c=>(c.dossiers||[]).includes(d.id)).map(c=>esc(c.nom)).join(", ")||"Aucune classe"}</span></button>`;
  let q="";
  if(DQ==="new"||DQ==="dup")q=`<section class="dw-card"><h2>Nom de l'activité ?</h2><label class="dw-f"><input id="dw-nom" maxlength="60" placeholder="Ex : Cross training 2nde 3" value="${esc(DWNOM)}"></label>
    ${DQ==="dup"?`<div class="dw-prop">Vous avez déjà « ${esc(DWNOM)} ».<div class="row"><button class="btn small" data-act="dwCreer" data-f="1">Continuer quand même</button><button class="btn small" data-act="dwOpen" data-id="${(dossiers.find(x=>norm(x.titre)===norm(DWNOM))||{}).id}" data-m="mod">Ouvrir l'existante</button><button class="btn small" data-act="dwQ" data-v="new">Modifier le nom</button></div></div>`
      :`<p class="hint" style="margin:0">Le dossier est créé dès que vous validez le nom.</p><div class="row"><button class="btn ghost" data-act="dwQ" data-v="">Annuler</button><button class="btn primary" data-act="dwCreer">Créer le dossier →</button></div>`}</section>`;
  return`<div class="stack"><h2>Mes activités</h2>
  <section class="dw-card"><h2>Que voulez-vous faire ?</h2><div class="dw-q0">
    <button class="dw-q0b${DQ==="new"||DQ==="dup"?" on":""}" data-act="dwQ" data-v="new"><span>➕</span><b>Créer</b><small>une activité</small></button>
    <button class="dw-q0b${DQ==="mod"?" on":""}" data-act="dwQ" data-v="mod" ${none?"disabled":""}><span>✏️</span><b>Modifier</b><small>une activité</small></button>
    <button class="dw-q0b${DQ==="an"?" on":""}" data-act="dwQ" data-v="an" ${none?"disabled":""}><span>🔍</span><b>Analyser</b><small>ce qui reste à faire</small></button></div>
    ${none?`<p class="hint" style="margin:0">Vous n'avez pas encore d'activité. <button class="dw-link" data-nav="stock">Voir le Stock des collègues ›</button></p>`:""}</section>
  ${q}
  ${dossiers.length?`${DQ==="mod"||DQ==="an"?`<p class="dw-sug">${DQ==="an"?"🔍 Quelle activité analyser ?":"✏️ Quelle activité modifier ?"}</p>`:""}<div class="grid-cards">${dossiers.map(card).join("")}</div>`:""}</div>`}
async function dwCopyInto(srcId){const src=dossiers.find(x=>x.id===srcId);if(!src)return;DW={id:dossier.id,scr:"c3",creating:true};await saveDossier({wiz:"c3"});await dupliquerDossier(src,dossier.id)}
function dwClick(a,b){
  if(a==="dwNew"||a==="dwQ"){DQ=a==="dwNew"?"new":(b.dataset.v||null);if(DQ==="new")DWNOM="";if(route.name!=="dossiers")openDossiers();else{render();if(DQ==="new")setTimeout(()=>{const i=$("#dw-nom");if(i)i.focus()},30)}return true}
  if(a==="dwCreer"){dwCreer(!!b.dataset.f);return true}
  if(a==="dwOpen"){if(b.dataset.id)dwOpenAct(b.dataset.id,b.dataset.m);return true}
  if(a==="dwIA"){store("dwIA",b.dataset.v==="0"?false:!DWIA());if(b.dataset.v!=="0")toast(DWIA()?"✨ IA activée : seules les options IA s'affichent":"IA désactivée : seules les options « à la main » s'affichent");rerenderKeep();return true}
  if(!DW||!dossier)return true;
  const re=()=>{render();window.scrollTo(0,0)},d=dossier,clr=()=>{CR=null;dosGen=false;DW.dep=false;DW.copie=false};
  const goS=(s,ret)=>{if(DW.ret&&["c4","c5"].includes(s)&&["c3","c4"].includes(DW.scr)){s="info"}
    if(ret)DW.ret=true;if(s==="info"||s==="hub")DW.ret=false;
    if(["c3","c4","c5"].includes(s)&&d.wiz&&d.wiz!=="ok")saveDossier({wiz:s});if(s==="hub"&&d.wiz&&d.wiz!=="ok")saveDossier({wiz:"ok"});
    DW.scr=s;clr();re()};
  if(a==="dwGo"){goS(b.dataset.s,!!b.dataset.r);return true}
  if(a==="dwExpl"){dwExpliquer();return true}
  if(a==="dwEl"){DW.el=b.dataset.k;DW.n0=dossierItems.length;DW.scr="el";clr();re();return true}
  if(a==="dwR2"){DW.lid=b.dataset.id;DW.nouv=null;DW.scr="r2";clr();re();return true}
  if(a==="dwDep"){DW.dep=b.dataset.v==="1";rerenderKeep();return true}
  if(a==="dwGrp"){crStart(b.dataset.k);if(CR){CR.qui="groupe";CR.gmin=2;CR.gmax=4}dosGen=false;rerenderKeep();return true}
  if(a==="dwGrpIA"){CR=null;dosGen=b.dataset.m;rerenderKeep();setTimeout(()=>{const t=$("#gen-cons");if(t&&!t.value)t.value="Fiche d'observation COLLECTIVE : un groupe d'élèves est observé (partage « groupe »). Mets en partie collective les cases communes au groupe (même note pour tous) et en partie individuelle les cases propres à chaque élève (ex. rôle tenu)."},60);return true}
  if(a==="dwCrit"){const id=b.dataset.id;if(id===CA5_ID){openCa5();return true}(async()=>{go("loading");try{const m=await fb.getModele(id);if(!m)throw{code:"not-found"};startEditor(m);modeleEdit.tab="criteres";setPreview();render()}catch(x){go("error",{msg:authMsg(x)})}})();return true}
  if(a==="dwQAfl"){const x=dossierItems.find(y=>y.id===b.dataset.id);if(!x)return true;const{id:_i,maj:_m,...r}=x.q;fb.setQcm(x.id,{...r,afl:b.dataset.v}).then(()=>{x.q.afl=b.dataset.v;toast(`QCM relié à l'${b.dataset.v}`);rerenderKeep()}).catch(e=>toast(authMsg(e)));return true}
  if(a==="dwSet"){const k=b.dataset.k,v=b.dataset.v;
    if(k==="all"){DW.all=true;rerenderKeep();return true}if(k==="nouv"){DW.nouv=null;rerenderKeep();return true}if(k==="noSug"){DW.noSug=true;rerenderKeep();return true}
    if(k==="ca"){saveDossier({ca:v,...(d.ca!==v?{apsa:""}:{})}).then(rerenderKeep);return true}
    if(k==="niveau"){saveDossier({niveau:v}).then(()=>goS(DW.ret?"info":"c5"));return true}
    if(k==="evalType"){saveDossier({evalType:v}).then(()=>goS(DW.ret?"info":"hub"));return true}return true}
  if(a==="dwApsa"){saveDossier({ca:b.dataset.ca,apsa:b.dataset.v}).then(()=>goS(DW.ret?"info":"c4"));return true}
  if(a==="dwIdk"){const v=b.dataset.v;if(v==="vide"){toast("Dossier vide : vous ajouterez les éléments un par un");goS("c3")}else{toast(v==="college"?"Collège : évaluation par degrés de maîtrise":"Lycée : évaluation certificative, note sur 20");saveDossier({evalType:v}).then(()=>goS("hub"))}return true}
  if(a==="dwC2"){const v=b.dataset.v;if(v==="vide"){goS("c3");return true}if(v==="copie"){DW.copie=!DW.copie;rerenderKeep();return true}
    STK_NOM=dwNom();fb.deleteDossier(d.id).catch(()=>{}).then(()=>{DW=null;dossier=null;toast("Choisissez l'activité à importer : elle prendra le nom « "+STK_NOM+" »");openStock()});return true}
  if(a==="dwCopy"){dwCopyInto(b.dataset.id);return true}
  if(a==="dwBack"){const s=DW.scr;
    if(s==="c2"){if(!(d.items||[]).length){DWNOM=dwNom();DQ="new";fb.deleteDossier(d.id).catch(()=>{}).then(()=>{DW=null;openDossiers()})}else openDossiers();return true}
    if(s==="c3"||s==="c4"||s==="c5"){if(DW.ret){goS("info");return true}goS({c3:"c2",c4:"c3",c5:"c4"}[s]);return true}
    if(s==="el"&&(CR||dosGen||DW.dep)){clr();rerenderKeep();return true}
    if(s==="el"){goS("add");return true}if(s==="r2"){goS("lier");return true}
    if(["add","lier","els","an","dif","m01","info"].includes(s)&&s!=="hub"){if(s==="m01"||(s==="an"&&DW.fromList)){openDossiers();return true}goS("hub");return true}
    openDossiers();return true}
  if(a==="dwDraft"){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();setTimeout(()=>{toast("Activité enregistrée");DQ=null;openDossiers()},300);return true}
  if(a==="dwTitre"){const i=$("#fi-titre");if(i){i.value=b.dataset.v;i.focus()}return true}
  if(a==="dwRecap"){openModal(`<h3>Récapitulatif de l'activité</h3>${dwRecapHTML()}<button class="btn primary" data-mact="close">Fermer</button>`);return true}
  return true}
function vGenForm(mode){mode=mode||"ref";const ft=`<p class="hint" style="margin:0">${IAKEY?"Gemini avec votre clé personnelle.":"Gemini, quota gratuit partagé. Votre propre quota : ajoutez votre clé dans « Compte »."} Comptez 30 secondes à 2 minutes. Vous vérifiez ensuite tout en bac à sable avant de publier.</p>`;
  const go=`<div class="err" id="gen-err"></div><button class="btn primary big" type="submit" ${iaBusy?"disabled":""}>${iaBusy?"L'IA prépare votre carnet…":"✨ Créer l'ébauche avec l'IA"}</button>${iaBusy?`<button type="button" class="btn ghost small" data-act="iaStop" style="margin-top:6px">✕ Annuler</button><p class="hint" style="margin:4px 0 0">Cela peut prendre 1 à 3 minutes (4 minutes au plus).</p>`:""}`;
  if(mode==="photo")return`<form class="stack" id="gen-form" data-mode="photo" style="gap:10px">
    <label class="f">Votre fiche (photo prise avec le téléphone, image ou PDF)<input type="file" id="gen-fiche" accept="application/pdf,image/*"></label>
    <label class="f">Précisions (facultatif)<textarea id="gen-cons" placeholder="ex. C'est un camarade qui remplit la fiche · Ajoute un chrono pour le gainage"></textarea></label>
    <details><summary class="hint">Ajouter aussi le référentiel pour la correction (facultatif)</summary><input type="file" id="gen-file" accept="application/pdf,image/*"></details>${go}${ft}</form>`;
  if(mode==="fidele")return`<form class="stack" id="gen-form" data-mode="fidele" style="gap:10px">
    <p class="hint" style="margin:0">L'IA redessine votre fiche à l'identique (tableaux, couleurs, intitulés) et rend chaque case cliquable. Elle ajoute seulement le pseudo de l'élève et le choix d'un coach : le coach remplit la fiche depuis son téléphone. Elle compte dans la note comme un carnet (critères, votre correction, note de juge).</p>
    <label class="f">Votre fiche d'observation (photo, image ou PDF d'une page)<input type="file" id="gen-fiche" accept="application/pdf,image/*"></label>
    <label class="f">Précisions (facultatif)<textarea id="gen-cons" placeholder="ex. Une fiche par séance · Le total des réussites compte pour l'AFL1 · L'élève remplit lui-même son ressenti"></textarea></label>${go}${ft}</form>`;
  if(mode==="phrase")return`<form class="stack" id="gen-form" data-mode="phrase" style="gap:10px">
    <label class="f">Décrivez le carnet en une ou deux phrases<textarea id="gen-cons" rows="3" placeholder="ex. Fiche d'observation du smash en badminton, remplie par un camarade, avec le nombre de smashs réussis et 3 critères techniques"></textarea></label>${go}${ft}</form>`;
  return`<form class="stack" id="gen-form" data-mode="ref" style="gap:10px">
    <label class="f">1. Référentiel d'évaluation (PDF ou photo)<input type="file" id="gen-file" accept="application/pdf,image/*"></label>
    <label class="f">2. Fiche d'observation / d'évaluation (facultatif)<input type="file" id="gen-fiche" accept="application/pdf,image/*"></label>
    <details><summary class="hint">Pas de fichier ? Coller le texte du référentiel</summary><textarea id="gen-text" placeholder="Texte du référentiel"></textarea></details>
    <label class="f">Vos consignes (facultatif)<textarea id="gen-cons" placeholder="ex. Feuille de poule pour 4 équipes · Carnet de construction de l'enchaînement sur tout le cycle, en groupe"></textarea></label>${go}${ft}</form>`}
async function saveDossier(patch){Object.assign(dossier,patch);try{await fb.updateDossier(dossier.id,patch)}catch(e){toast(authMsg(e))}}
async function dosItems(items){dossier.items=items;await saveDossier({items})}
async function dosAddCarnet(id){if(!dossierCtx)return;const d=await fb.getDossier(dossierCtx.id);if(!d)return;if((d.items||[]).some(x=>x.id===id))return;
  dossier=d;await dosItems([...(d.items||[]),{t:"carnet",id}])}
async function toggleDossierClasse(cid,on){const c=classes.find(x=>x.id===cid);if(!c)return;const ds=new Set(c.dossiers||[]);on?ds.add(dossier.id):ds.delete(dossier.id);
  try{await fb.updateClasse(cid,{dossiers:[...ds]});c.dossiers=[...ds];toast(on?`Activité visible pour ${c.nom}`:`Activité retirée pour ${c.nom}`)}catch(e){toast(authMsg(e))}}
async function loadClasseActs(cl){const ds=await loadClasseDossiers(cl);if(!ds)return null;
  const all=await Promise.all(ds.map(d=>itemsOf(d,me.uid)));return ds.map((d,k)=>{const its=all[k].filter(x=>x.t!=="banque");return{d,all:its,carnets:its.filter(x=>x.t==="carnet"),outils:its.filter(x=>x.t==="outil")}})}


/* ====================================================================
   Stock : activités partagées entre profs (carnets + fiches + principe d'évaluation)
   ==================================================================== */
let stockList=[],stockDos=null,stockOpen=null,stockBusy="",shareOpen=false;
const actKeyOf=t=>norm(String(t||"")).replace(/[^a-z0-9]+/g," ").trim()||"activite";
async function openStock(){RETRY=()=>openStock();go("loading",{msg:"Ouverture du stock…"});try{stockList=[...STOCK_INT,...await fb.listStock()];stockDos=null;stockOpen=null;go("stock")}catch(e){go("error",{msg:authMsg(e)})}}
function stockFolders(){const m=new Map();stockList.forEach(e=>{const k=e.cle||actKeyOf(e.titre);if(!m.has(k))m.set(k,{cle:k,titre:e.titre,ca:e.ca,items:[]});m.get(k).items.push(e)});
  return[...m.values()].sort((a,b)=>a.titre.localeCompare(b.titre,"fr"))}
function vStockEntry(e){const open=stockOpen===e.id;
  return`<section class="card stack" style="gap:8px"><div class="sec-h"><span class="di-ic">📁</span><h3 style="flex:1;min-width:0">${esc(e.signature||"Collègue")}</h3>${e.auteurId===me.uid?'<span class="chip">Vous</span>':""}${e.integre?'<span class="chip">Prêt à l\'emploi</span>':""}<span class="chip">${esc(e.ca||"")}</span></div>
    <div class="principe"><strong>Principe d'évaluation</strong><p style="margin:4px 0 0;white-space:pre-wrap">${esc(e.principe)}</p></div>
    <div class="docs">${(e.carnets||[]).map(c=>`<div class="doc-item carnet" style="cursor:default"><span class="di-ic">📒</span><span class="di-t"><strong>${esc(c.titre)}</strong><span class="hint">${(c.modele.sections||[]).length} parties · ${(c.modele.criteres||[]).length} critères · ${esc(PAGES_FR[c.modele.pages]||"")}${c.modele.partage&&c.modele.partage!=="aucun"?" · "+esc(c.modele.partage==="groupe"?"en groupe":"avec un coach"):""}</span></span></div>`).join("")}
      ${(e.outils||[]).map(o=>`<div class="doc-item outil" style="cursor:default"><span class="di-ic">${(OUTILS[o.kind]||{}).ic||"🧰"}</span><span class="di-t"><strong>${esc(o.titre)}</strong><span class="hint">${o.kind==="co"?`Outil · formats : ${esc(((o.cfg&&o.cfg.formats)||[]).map(f=>f.nom).join(", "))} · réponses : ${esc(((o.cfg&&o.cfg.reponses)||[]).join(" / ")||"code libre")}`:"Outil"}</span></span></div>`).join("")}
      ${(e.fiches||[]).map(f=>`<div class="fiche${open&&ficheOpen===f.id?" open":""}"><div class="fiche-h"><button class="fiche-t" data-act="stockFiche" data-e="${e.id}" data-id="${f.id}"><span class="fi-ic">${ficheIcon(f)}</span><span><strong>${esc(f.titre)}</strong></span><span class="spacer"></span><span class="chip">${open&&ficheOpen===f.id?"Fermer":"Voir"}</span></button></div>${open&&ficheOpen===f.id?`<div class="fiche-b">${vFicheViewer(f)}</div>`:""}</div>`).join("")}</div>
    <div class="row"><button class="btn primary" data-act="stockImport" data-id="${e.id}" ${stockBusy?"disabled":""}>${stockBusy===e.id?"Import en cours…":"⬇️ Importer dans mes activités"}</button>${e.auteurId===me.uid?`<button class="btn ghost small danger" data-act="stockDel" data-id="${e.id}">Retirer du stock</button>`:""}</div></section>`}
function vStock(){const F=stockFolders();
  if(stockDos){const f=F.find(x=>x.cle===stockDos);if(!f){stockDos=null;return vStock()}
    return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="stockBack">← Stock</button></div>
    <section class="class-hero"><span class="eyebrow">${esc(f.ca||"")} · ${f.items.length} partage${f.items.length>1?"s":""}</span><h2>📂 ${esc(f.titre)}</h2></section>
    <p class="hint" style="margin:0">${f.items.length>1?"Chaque sous-dossier est la proposition d'un collègue, avec son principe d'évaluation.":"Proposition d'un collègue."} L'import crée une copie dans « Activités » : vous l'adaptez en bac à sable avant de la publier.</p>
    ${f.items.map(vStockEntry).join("")}</div>`}
  return`<div class="stack"><h2>Stock</h2><p class="hint" style="margin:-6px 0 0">Activités partagées par les profs de l'appli : carnets, référentiels et fiches, rangés par activité. Pour partager les vôtres : Activités › une activité › « Partager dans le stock ».</p>
  ${F.length?`<div class="grid-cards">${F.map(f=>`<button class="class-card" data-act="stockDos" data-k="${esc(f.cle)}"><span class="act-ca">${esc(f.ca||"")}</span><span class="cc-n" style="font-size:1.3rem">📂 ${esc(f.titre)}</span><span class="hint">${f.items.length>1?`${f.items.length} sous-dossiers`:"1 partage"}</span></button>`).join("")}</div>`:`<div class="card"><p style="margin:0">Le stock est vide pour l'instant.</p></div>`}</div>`}
function vShareBox(){const d=dossier,its=dossierItems,sh=d.stockId;
  if(!shareOpen)return`<section class="card"><div class="row"><div style="flex:1;min-width:200px"><strong>${sh?"✅ Activité partagée dans le stock":"Partager dans le stock"}</strong><div class="hint">${sh?"Vos collègues peuvent l'importer. Vous pouvez mettre le partage à jour ou le retirer.":"Proposez vos carnets et votre référentiel aux autres profs de l'appli. Vous choisissez ce que vous partagez."}</div></div><button class="btn" data-act="shareToggle">${sh?"Gérer le partage":"Partager…"}</button></div></section>`;
  return`<section class="card stack" style="gap:10px" id="share-box"><h3>Partager dans le stock</h3>
    <p class="hint" style="margin:0">Le partage sera rangé dans le dossier « ${esc(d.titre)} » du stock (sous-dossier à votre nom s'il y a déjà d'autres partages). Aucune donnée d'élève n'est partagée.</p>
    <div class="f"><span class="mlab">Ce que vous acceptez de partager</span><div class="mchecks">${its.map(x=>`<label><input type="checkbox" class="sh-it" value="${x.id}" ${x.t==="carnet"&&!(x.pub||x.id===CA5_ID)?"disabled":"checked"}> ${x.t==="carnet"?"📒":x.t==="outil"?(OUTILS[x.kind]||{}).ic||"🧰":ficheIcon(x.f)} ${esc(x.titre)}${x.t==="carnet"&&!(x.pub||x.id===CA5_ID)?' <span class="hint">(pas encore publié)</span>':""}</label>`).join("")||'<span class="hint">Le dossier est vide.</span>'}</div></div>
    <label class="f">Votre principe d'évaluation (obligatoire, quelques lignes)<textarea id="sh-principe" rows="4" placeholder="ex. AFL1 noté sur l'enchaînement final (difficulté des figures et exécution), AFL2 sur la construction de la séquence dans le carnet de groupe, AFL3 sur les rôles de juge et de pareur.">${esc(d.principe||"")}</textarea></label>
    <label class="f">Signature (facultatif)<input id="sh-sign" maxlength="60" value="${esc(d.signature||"")}" placeholder="ex. Robin, lycée de Verdun"></label>
    <div class="err" id="sh-err"></div>
    <div class="row"><button class="btn primary" data-act="shareGo" ${stockBusy?"disabled":""}>${stockBusy==="share"?"Partage en cours…":sh?"Mettre à jour le partage":"Partager"}</button>${sh?'<button class="btn danger small" data-act="shareDel">Retirer du stock</button>':""}<button class="btn ghost small" data-act="shareToggle">Fermer</button></div></section>`}
async function copyFiche(f,meta){const parts=f.type==="texte"?[]:(await fb.getFicheParts(f.id)).map(p=>({mime:p.mime,data:p.data}));return fb.addFiche({profId:me.uid,titre:f.titre,type:f.type,texte:f.texte||"",...meta},parts)}
async function retirerStock(e){for(const f of e.fiches||[])await fb.deleteFiche(f.id,f.nb).catch(()=>{});await fb.deleteStock(e.id)}
async function partager(){const err=$("#sh-err"),principe=$("#sh-principe").value.trim(),signature=$("#sh-sign").value.trim().slice(0,60);err.textContent="";
  const ids=[...document.querySelectorAll(".sh-it:checked")].map(x=>x.value),sel=dossierItems.filter(x=>ids.includes(x.id));
  if(principe.length<30){err.textContent="Décrivez votre principe d'évaluation en quelques lignes.";return}
  if(!sel.length){err.textContent="Cochez au moins un carnet ou une fiche.";return}
  stockBusy="share";rerenderKeep();
  try{const carnets=sel.filter(x=>x.t==="carnet").map(x=>({titre:x.titre,modele:normModele(x.id===CA5_ID?x.M:(x.doc.modele||x.doc.brouillon))}));
    const fiches=[];for(const x of sel.filter(x=>x.t==="fiche")){const id=await copyFiche(x.f,{activite:"stock"});fiches.push({id,titre:x.f.titre,type:x.f.type,nb:x.f.nb||0,texte:x.f.texte||""})}
    const outils=[];for(const x of sel.filter(x=>x.t==="outil")){let cfg=x.cfg||null;if(x.kind==="co"){const n=normCo(await fb.getOrient(x.id).catch(()=>null)||CO_DEF);cfg={reponses:n.reponses,formats:n.formats}}outils.push({kind:x.kind,titre:x.titre,cfg,...(x.note?{note:x.note}:{})})}
    const doc={auteurId:me.uid,titre:dossier.titre,cle:actKeyOf(dossier.titre),ca:dossier.ca||"",principe:principe.slice(0,1500),signature,carnets,fiches,outils,maj:new Date().toISOString()};
    let sid=dossier.stockId;if(sid){const old=await fb.getStock(sid).catch(()=>null);if(old&&old.auteurId===me.uid){for(const f of old.fiches||[])await fb.deleteFiche(f.id,f.nb).catch(()=>{});await fb.setStock(sid,doc)}else sid=null}
    if(!sid)sid=await fb.createStock(doc);
    await saveDossier({stockId:sid,principe,signature});stockBusy="";shareOpen=false;toast("Activité partagée dans le stock");rerenderKeep()}
  catch(e){console.error(e);stockBusy="";rerenderKeep();const el=$("#sh-err");if(el)el.textContent=authMsg(e)}}
async function importer(e){stockBusy=e.id;rerenderKeep();
  try{const sn=STK_NOM;const id=await fb.createDossier({profId:me.uid,titre:(sn||e.titre).slice(0,60),ca:e.ca||"",desc:"",items:[],principe:e.principe,...(sn?{wiz:"c3"}:{})});const items=[];
    for(const c of e.carnets||[]){const M=normModele(c.modele);const mid=await fb.createModele({profId:me.uid,titre:M.titre,ca:M.ca,brouillon:M,modele:null,statut:"brouillon"});items.push({t:"carnet",id:mid})}
    for(const f of e.fiches||[]){const fid=await copyFiche(f,{activite:id});items.push({t:"fiche",id:fid})}
    for(const o of e.outils||[]){if(!OUTILS[o.kind])continue;const oid="o_"+Math.random().toString(36).slice(2,9);if(o.kind==="co")await fb.setOrient(oid,{profId:me.uid,...normCo({...(o.cfg||{}),cartons:[],corr:{}})});items.push({t:"outil",id:oid,kind:o.kind,titre:o.titre||OUTILS[o.kind].nom,...(o.kind==="co"?{}:{cfg:o.cfg||CFG_DEF}),...(o.note?{note:o.note}:{})})}
    await fb.updateDossier(id,{items});stockBusy="";toast("Activité importée : adaptez les carnets puis publiez-les");if(sn){STK_NOM=null;DW={id,scr:"c3",creating:true}}openDossierEd(id)}
  catch(x){console.error(x);stockBusy="";rerenderKeep();toast(authMsg(x))}}


/* ====================================================================
   Outils : feuille de match (poules, rotations, terrains) et scoreur
   ==================================================================== */
const OUTILS={feuille:{ic:"🏆",nom:"Feuille de match"},scoreur:{ic:"⏱️",nom:"Scoreur"}};
const CFG_DEF={bonus:[{label:"Bonus",val:3}],duree:0,terrains:2};
const normCfg=c=>{c=c||{};const b=(Array.isArray(c.bonus)?c.bonus:CFG_DEF.bonus).slice(0,3).map(x=>({label:String(x&&x.label||"Bonus").slice(0,14),val:Math.max(1,Math.min(20,parseInt(x&&x.val)||1))}));
  return{bonus:b,bonusMode:c.bonusMode==="eval"?"eval":"score",duree:Math.max(0,Math.min(60,parseFloat(c.duree)||0)),terrains:Math.max(1,Math.min(4,parseInt(c.terrains)||2)),services:Math.max(0,Math.min(99,parseInt(c.services)||0))}};
const cfgFor=(item,cls,sess)=>normCfg(sess&&sess.reglages||(cls&&cls.outilsCfg&&cls.outilsCfg[item.id])||item.cfg||CFG_DEF);
let OP=null,FE=null,matchUnsub=null,pseudoCache={},PSEUDO_RAW={};
/* --- Pseudos --- */
const nomDe=(uid,noms)=>{const n=(noms||{})[uid]||{};if(me&&me.role!=="eleve"&&!/^x_/.test(uid))return nomUnique(pseudoCache[uid]||profNom(uid,n.login)||n.login||"?");return nomUnique(pseudoCache[uid]||n.pseudo||n.login||"?")};
async function chargerPseudos(noms){await Promise.all(Object.entries(noms||{}).map(async([uid,n])=>{if(pseudoCache[uid])return;if(/^x_/.test(uid)){if(n&&n.nomC){const v=await nomDechiffre(n.nomC,n.cid||me.classeId);pseudoCache[uid]=v||"Joueur invité"}return}try{const l=await fb.getLogin(n.login);if(!l)return;PSEUDO_RAW[uid]=l.pseudo||"";if(me.role!=="eleve"){pseudoCache[uid]=profNom(uid,n.login);return}const nm=await nomDechiffre(l.nom,l.classeId);if(nm||l.pseudo)pseudoCache[uid]=nm||l.pseudo}catch(e){}}))}
// 2026.11.21-17 : l'élève ne peut plus modifier son pseudo (carte et enregistrement retirés)
/* --- Tournoi : rencontres de chaque poule réparties en rotations sur les terrains --- */
function rrRounds(ids){const p=[...ids];if(p.length%2)p.push(null);const n=p.length,R=[];
  for(let r=0;r<n-1;r++){const m=[];for(let i=0;i<n/2;i++){const a=p[i],b=p[n-1-i];if(a&&b)m.push(r%2?[b,a]:[a,b])}R.push(m);p.splice(1,0,p.pop())}return R}
/* Aller-retour (2026.11.27-3) : les rencontres retour (côtés inversés) suivent les rencontres aller ; clé du match retour = clé aller + "_r" */
function planning(ids,T,ar){const out=[];let rot=0;const R=rrRounds(ids),L=ar?[...R.map(m=>({m,leg:0})),...R.map(m=>({m:m.map(x=>[x[1],x[0]]),leg:1}))]:R.map(m=>({m,leg:0}));
  L.forEach(({m,leg})=>{for(let i=0;i<m.length;i+=T){rot++;m.slice(i,i+T).forEach((x,k)=>out.push({rot,ter:k+1,a:x[0],b:x[1],leg}))}});return out}
const mKey=(pi,a,b,leg)=>`p${pi}_${[a,b].sort().join("_")}${leg?"_r":""}`;
function scoresOf(M,pi,a,b,leg){const d=M[mKey(pi,a,b,leg)];if(!d||d.sa==null||d.sb==null)return null;return d.a===a?{sa:d.sa,sb:d.sb,d}:{sa:d.sb,sb:d.sa,d}}
/* Aller-retour d'une poule : choix enregistré sur la feuille, sinon choix à la création, sinon automatique (3 joueurs = aller-retour) */
function arOf(S,M,pi){const c=(M||{})["cfg_"+pi]||{},P=(S.poules||[])[pi]||{joueurs:[]};if(typeof c.ar==="boolean")return c.ar;if(typeof P.ar==="boolean")return P.ar;return P.joueurs.length===3}
function classement(ids,pi,M,ar){const t={};ids.forEach(u=>t[u]={u,j:0,v:0,n:0,d:0,pm:0,pe:0,bo:0});
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)for(const leg of ar===false?[0]:[0,1]){const a=ids[i],b=ids[j],s=scoresOf(M,pi,a,b,leg);if(!s)continue;
    const A=t[a],B=t[b],dt=s.d.detail||{},sum=o=>Object.values(o||{}).reduce((x,y)=>x+(+y||0),0);A.bo+=sum(s.d.a===a?dt.ba:dt.bb);B.bo+=sum(s.d.a===a?dt.bb:dt.ba);A.j++;B.j++;A.pm+=s.sa;A.pe+=s.sb;B.pm+=s.sb;B.pe+=s.sa;if(s.sa>s.sb){A.v++;B.d++}else if(s.sa<s.sb){B.v++;A.d++}else{A.n++;B.n++}}
  return Object.values(t).sort((x,y)=>y.v-x.v||y.n-x.n||(y.pm-y.pe)-(x.pm-x.pe)||y.pm-x.pm)}
/* --- Feuille de match (2026.11.27-3) : une poule par écran, en-tête bleu, cartes de rotation, « J'arbitre » --- */
const FM_IC={
  paddle:`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 39c-6-8-5-20 3-27s20-7 26 1 4 19-4 25c-6 5-14 6-20 3"/><path d="M22 41 9 54"/><path d="M15 37l12 12"/><circle cx="55" cy="46" r="5" fill="currentColor" stroke="none"/></svg>`,
  grid:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M12 4v16"/></svg>`,
  people:`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 19c0-3.6 3.1-6 7-6s7 2.4 7 6v1H2z"/><circle cx="17" cy="9" r="3"/><path d="M17.5 13.5c2.9.3 4.5 2.3 4.5 5V20h-4.4v-1c0-2-.8-3.9-2.3-5.1.7-.3 1.4-.4 2.2-.4z"/></svg>`,
  search:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>`,
  chev:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`,
  down:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
  scale:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v17M7 20h10M5 6h14M12 5.5V6"/><path d="M5 6 2.5 12.5a3 3 0 0 0 5 0L5 6zM19 6l-2.5 6.5a3 3 0 0 0 5 0L19 6z"/></svg>`,
  rot:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.2-4.6L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.2 4.6L20 16"/><path d="M20 20.5V16h-4.5"/></svg>`};
let FM_PI={};
const fmArbs=P=>Array.isArray(P&&P.arbitres)?P.arbitres:[];
function fmPi(S){const k=S.id||"x";if(FM_PI[k]==null){let m=S.poules.findIndex(p=>p.joueurs.includes(me.uid));if(m<0)m=S.poules.findIndex(p=>fmArbs(p).includes(me.uid));FM_PI[k]=m>=0?m:0}return Math.max(0,Math.min(FM_PI[k],S.poules.length-1))}
function fmTer(S,M,pi){return Math.max(1,Math.min(4,parseInt((M["cfg_"+pi]||{}).terrains)||cfgFor({},null,S).terrains))}
function fmInscListe(S){/* élèves de la classe pouvant être inscrits */
  if(me.role==="eleve"){if(!ROSTER){if(!NOML_LOAD){NOML_LOAD=true;loadRoster().then(()=>{NOML_LOAD=false;rerenderKeep()}).catch(()=>{NOML_LOAD=false})}return null}
    return[{uid:me.uid,login:me.login,ps:me.pseudo||"",lab:"Moi"},...ROSTER.filter(r=>r.uid&&r.uid!==me.uid).map(r=>({uid:r.uid,login:r.login,ps:r.ps||"",lab:nomUnique(r.pseudo||r.login)}))]}
  const el=OP&&OP.cls&&OP.cls.id===S.classeId?OP.eleves:[];return el.map(e=>({uid:e.id,login:e.login,ps:PSEUDO_RAW[e.id]||"",lab:`N°${e.numero} · ${fmNomProf(e.id)}`}))}
function vInscPoule(S,M,pi,edit){const P=S.poules[pi],A=fmArbs(P),pris=new Set(S.poules.flatMap(p=>[...p.joueurs,...fmArbs(p)])),L=fmInscListe(S),plein=P.joueurs.length>=8,moiPris=pris.has(me.uid);
  const dispo=(L||[]).filter(x=>!pris.has(x.uid)).filter(x=>x.uid!==me.uid||me.role!=="eleve");
  return`<div class="fm2-insc"><div class="fm-chips">${P.joueurs.map(u=>`<span class="fm-chip">${esc(u===me.uid?"Moi":fmNom(u))}${edit?`<button data-fm2="desinsc" data-u="${u}" aria-label="Retirer ${esc(fmNom(u))} de la poule">✕</button>`:""}</span>`).join("")||'<span class="hint">Personne pour l\'instant</span>'}</div>
    ${A.length?`<div class="fm-chips">${A.map(u=>`<span class="fm-chip">⚖️ ${esc(u===me.uid?"Moi":fmNom(u))} <small>arbitre</small>${edit?`<button data-fm2="desinsc" data-u="${u}" aria-label="Retirer l'arbitre ${esc(fmNom(u))}">✕</button>`:""}</span>`).join("")}</div>`:""}
    ${edit?`<div class="row" style="gap:8px">${me.role==="eleve"&&!moiPris?`${plein?"":`<button class="btn small primary" data-fm2="insc" data-u="${me.uid}">✋ M'inscrire ici</button>`}<button class="btn small" data-fm2="inscArb" data-u="${me.uid}">⚖️ Je suis arbitre (dispensé)</button>`:""}
      ${L===null?`<span class="hint">Chargement de la classe…</span>`:dispo.length?`${plein?"":`<select data-fm2insc="${pi}" aria-label="Inscrire un joueur dans ${esc(P.nom)}" style="flex:1;min-width:0"><option value="">+ Inscrire un joueur…</option>${dispo.map(x=>`<option value="${x.uid}">${esc(x.lab)}</option>`).join("")}</select>`}<select data-fm2arb="${pi}" aria-label="Ajouter un arbitre dispensé dans ${esc(P.nom)}" style="flex:1;min-width:0"><option value="">+ Arbitre dispensé…</option>${dispo.map(x=>`<option value="${x.uid}">${esc(x.lab)}</option>`).join("")}</select>`:`<span class="hint">Tous les élèves sont inscrits.</span>`}</div>${plein?`<p class="hint" style="margin:0">Poule complète (8 joueurs). On peut encore ajouter un arbitre.</p>`:""}`:""}
    <p class="hint" style="margin:0">${P.joueurs.length<3?`Inscrivez au moins 3 joueurs : les matchs apparaissent dès qu'il y en a 2.`:`Les matchs se mettent à jour à chaque inscription.`}</p></div>`}
async function fmInscrire(u,pi,arb){if(!FE||apercuBloque())return;const S=FE.S,P=S.poules[pi];if(!P)return;
  if(S.poules.some(p=>p.joueurs.includes(u)||fmArbs(p).includes(u))){toast("Cet élève est déjà inscrit dans une poule");return}if(!arb&&P.joueurs.length>=8){toast("Poule complète (8 joueurs)");return}
  const x=(fmInscListe(S)||[]).find(y=>y.uid===u)||{login:me.login,ps:me.pseudo||""};
  try{await matchSet(S.id,"j_"+u,{u,pi,arb:!!arb,login:x.login||"",pseudo:x.ps||"",t:new Date().toISOString(),par:me.role==="eleve"?me.login:"prof"});toast(arb?"Arbitre ajouté (il ne compte pas dans la poule)":"Joueur inscrit")}catch(e){toast(authMsg(e))}}
async function fmDesinscrire(u){if(!FE)return;const S=FE.S,pi=S.poules.findIndex(p=>p.joueurs.includes(u)||fmArbs(p).includes(u));if(pi<0)return;
  const joue=S.poules[pi].joueurs.includes(u)&&Object.values(FE.M).some(d=>d&&d.pi===pi&&(d.a===u||d.b===u)&&d.sa!=null&&d.sb!=null);
  if(joue){toast("Ce joueur a déjà un score : effacez d'abord ses scores pour le retirer");return}
  try{await matchSet(S.id,"j_"+u,{pi:-1,t:new Date().toISOString()});toast("Joueur retiré")}catch(e){toast(authMsg(e))}}
/* 2026.12.07-8 : sur une feuille partagée, un élève ne voit et ne modifie QUE sa poule (joueur ou arbitre de la poule). -1 = pas de restriction. */
function fmMaPoule(S){if(!me||me.role!=="eleve"||!S||!S.poules||S.id==="local"||(FE&&FE.local&&FE.S===S))return-1;
  let m=S.poules.findIndex(p=>(p.joueurs||[]).includes(me.uid));if(m<0)m=S.poules.findIndex(p=>fmArbs(p).includes(me.uid));return m}
function vFeuille(S,M,edit){if(!S.poules||!S.poules.length)return`<section class="card"><p class="hint" style="margin:0">Aucune poule sur cette feuille.</p></section>`;
  const mp=fmMaPoule(S);if(mp>=0)FM_PI[S.id||"x"]=mp;else if(me&&me.role==="eleve"&&S.id!=="local"&&!(FE&&FE.local&&FE.S===S)&&!S.groupesLibres&&S.par!==me.uid)edit=false;
  const pi=fmPi(S),P=S.poules[pi],cfg=cfgFor({},null,S),T=fmTer(S,M,pi),ar=arOf(S,M,pi),pl=planning(P.joueurs,T,ar),cl=classement(P.joueurs,pi,M,ar);
  const nb=pl.length,faits=pl.filter(x=>scoresOf(M,pi,x.a,x.b,x.leg)).length,nrot=nb?pl[nb-1].rot:0,ev=cfg.bonusMode==="eval"&&cfg.bonus.length,myPi=S.poules.findIndex(p=>p.joueurs.includes(me.uid));
  const rots=[];pl.forEach(x=>{(rots[x.rot-1]=rots[x.rot-1]||[]).push(x)});
  const nRot={};pl.forEach(x=>nRot[x.rot]=(nRot[x.rot]||0)+1);
  const nbh=t=>esc(t).replace(/-/g,"\u2011");
  const ligne=x=>{const s=scoresOf(M,pi,x.a,x.b,x.leg),na=fmNom(x.a),nb2=fmNom(x.b),me2=x.a===me.uid||x.b===me.uid,dd=`data-pi="${pi}" data-a="${x.a}" data-b="${x.b}" data-leg="${x.leg}"`;
    return`<div class="fm2-m${me2?" me":""}${s?" done":""}">${nRot[x.rot]>1||x.leg?`<div class="fm2-tags">${nRot[x.rot]>1?`<span>Terrain ${x.ter}</span>`:""}${x.leg?`<span class="r">Retour</span>`:""}</div>`:""}
      <div class="fm2-line"><b class="fm2-pa">${nbh(na)}</b><button class="fm2-sc" data-fm2="score" ${dd} ${edit?"":"disabled"} aria-label="${s?`Score ${s.sa} à ${s.sb}, modifier`:"Entrer le score"} : ${esc(na)} contre ${esc(nb2)}">${s?`${s.sa}<i>–</i>${s.sb}`:"—"}</button><b class="fm2-pb">${nbh(nb2)}</b></div>
      ${edit&&!s?`<button class="fm2-arb" data-act="arbitrer" ${dd} aria-label="J'arbitre ${esc(na)} contre ${esc(nb2)}">${FM_IC.scale}<span>J'arbitre</span></button>`:""}
      ${s?`<small class="fm2-by">${s.d.arbitre?`${FM_IC.scale} arbitré par ${esc(s.d.arbitreL?nomL(s.d.arbitreL):s.d.arbitre)}`:"Score enregistré"}${s.d.corrige?" · ✏️ corrigé par le prof":""}</small>`:""}</div>`};
  const bandeau=edit&&me.role!=="eleve"&&!VUE&&S.id!=="local"?`<p class="fm2-prof" role="note">✏️ <b>Mode prof</b> : touchez un score pour le corriger (score et bonus)${S.active?"":", même si la séance est clôturée"}. Les classements se recalculent tout de suite.</p>`:"";
  return`${bandeau}<section class="fm2" aria-label="${esc(P.nom)}">
  <div class="fm2-h"><span class="fm2-ic">${FM_IC.paddle}</span><div class="fm2-ht"><h2>${esc(P.nom)}</h2><p>${faits} / ${nb} match${nb>1?"s":""}</p><div class="fm2-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${nb}" aria-valuenow="${faits}"><i style="width:${nb?Math.round(100*faits/nb):0}%"></i></div></div></div>
  <div class="fm2-body">
    ${S.poules.length>1&&mp<0?`<div class="fm2-tabs" role="tablist" aria-label="Poules">${S.poules.map((p,i)=>`<button role="tab" aria-selected="${i===pi}" class="${i===pi?"on":""}" data-fm2="poule" data-pi="${i}">${esc(p.nom)}${i===myPi?' <span aria-label="ma poule">★</span>':""}</button>`).join("")}</div>`:""}
    <div class="fm2-tools"><label class="fm2-tb" for="fm2t-${pi}">${FM_IC.grid}<span>Terrains</span></label>
      <span class="fm2-sel"><select id="fm2t-${pi}" data-ter="${pi}" ${edit?"":"disabled"} aria-label="Nombre de terrains">${[1,2,3,4].map(n=>`<option value="${n}" ${n===T?"selected":""}>${n} terrain${n>1?"s":""}</option>`).join("")}</select>${FM_IC.down}</span>
      <span class="fm2-info">${FM_IC.people}<span>${P.joueurs.length} joueurs · ${nrot} rotation${nrot>1?"s":""}</span></span></div>
    <div class="fm2-ar" role="group" aria-label="Type de matchs"><button data-fm2="ar" data-pi="${pi}" data-v="0" class="${ar?"":"on"}" aria-pressed="${!ar}" ${edit?"":"disabled"}>Aller simple</button><button data-fm2="ar" data-pi="${pi}" data-v="1" class="${ar?"on":""}" aria-pressed="${ar}" ${edit?"":"disabled"}>⇄ Aller-retour</button></div>
    ${S.groupesLibres?vInscPoule(S,M,pi,edit):vArbPoule(S,pi,edit)}
    <button class="fm2-det" data-fm="detail" data-pi="${pi}">${FM_IC.search}<span>Détail de la poule</span>${FM_IC.chev}</button>
    <table class="fm2-t"><thead><tr><th>#</th><th>Joueur</th><th>V</th><th>N</th><th>D</th><th>Diff</th>${ev?"<th>Bonus</th>":""}</tr></thead><tbody>
      ${cl.map((r,i)=>`<tr${r.u===me.uid?' class="me"':""}><td><span class="fm2-rk">${i+1}</span></td><td>${esc(fmNom(r.u))}${nb&&faits===nb&&cl.length>1?(i===0?" 🏆":i===cl.length-1?" 😢":""):""}</td><td>${r.v}</td><td>${r.n}</td><td>${r.d}</td><td>${r.pm-r.pe>0?"+":""}${r.pm-r.pe}</td>${ev?`<td>${r.bo}</td>`:""}</tr>`).join("")}</tbody></table>
    <div class="fm2-rots">${rots.map((L,k)=>`<div class="fm2-rot${L.every(x=>scoresOf(M,pi,x.a,x.b,x.leg))?" done":""}"><div class="fm2-rn"><small>Rotation</small><b>${k+1}</b>${FM_IC.rot}</div><div class="fm2-ms">${L.map(ligne).join("")}</div></div>`).join("")}</div>
  </div></section>`}
async function saveScore(el){if(!FE)return;const k=el.dataset.ms,a=el.dataset.a,b=el.dataset.b,row=el.closest(".mrow"),[ia,ib]=row.querySelectorAll("input.sc");
  const va=ia.value.trim(),vb=ib.value.trim();if((va==="")!==(vb==="")&&!(va===""&&vb===""))return;/* attendre les deux scores */
  const pi=parseInt(k.slice(1));const data=va===""?{a,b,pi,sa:null,sb:null,arbitre:null,maj:new Date().toISOString()}:{a,b,pi,sa:Math.max(0,parseInt(va)||0),sb:Math.max(0,parseInt(vb)||0),arbitre:FE.S.id==="local"?"":(me.pseudo||me.login||"prof"),maj:new Date().toISOString()};
  try{await matchSet(FE.S.id,k,data);toast("Score enregistré")}catch(e){toast(authMsg(e))}}
/* 2026.11.28-8 : une feuille de match d'un jour passé est verrouillée pour les élèves (plus de score modifiable),
   sauf si le prof l'a rouverte aujourd'hui. Le prof, lui, peut toujours corriger. */
const fmPassee=S=>!!(S&&S.kind==="feuille"&&S.date&&S.date<today()&&S.rouvertLe!==today());
function fmLock(S){if(S&&me&&me.role==="eleve"&&fmPassee(S))S.active=false;return S}
const sessEleve=L=>(L||[]).filter(s=>!fmPassee(s));
async function openFeuille(sid,back){RETRY=()=>openFeuille(sid,back);go("loading",{msg:"Ouverture de la feuille de match…"});
  try{const S=fmLock(await fb.getSession(sid));if(!S)throw{code:"not-found"};FE={S,M:{},back:back||null};await chargerPseudos(S.noms);fmWatch(sid,["feuille","outilProf"]);go("feuille");fnLoad()}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
/* Feuille et scores suivis en direct : une feuille préparée ou modifiée sur un appareil s'affiche sur tous les autres */
/* 2026.11.27-4 : « les élèves forment leur groupe » — chaque inscription est un document matchs/j_<uid> {u,pi,login,pseudo,t} (pi = -1 : retiré) */
function fmInsc(S,M){if(!S||!S.groupesLibres)return;const base=S._base||(S._base=(S.poules||[]).map(p=>({...p,joueurs:[]})));
  const J=Object.values(M||{}).filter(x=>x&&String(x.id||"").startsWith("j_")&&x.u&&x.pi>=0&&x.pi<base.length).sort((a,b)=>String(a.t||"").localeCompare(String(b.t||"")));
  S.noms={...(S.noms||{})};J.forEach(x=>{if(!S.noms[x.u])S.noms[x.u]={login:x.login||"",pseudo:x.pseudo||""}});
  S.poules=base.map((p,i)=>({...p,joueurs:J.filter(x=>x.pi===i&&!x.arb).map(x=>x.u),arbitres:J.filter(x=>x.pi===i&&x.arb).map(x=>x.u)}))}
/* 2026.11.27-5 : arbitres dispensés — dans la poule mais hors classement et hors matchs. Prévus par le prof (poules[].arbitres) ou ajoutés pendant la séance : matchs/a_<uid> {u,pi,on} */
function fmArbApply(S,M){if(!S||!S.poules||S.groupesLibres)return;const base=S._arb0||(S._arb0=S.poules.map(p=>[...fmArbs(p)]));
  const D=Object.values(M||{}).filter(x=>x&&String(x.id||"").startsWith("a_")&&x.u).sort((a,b)=>String(a.t||"").localeCompare(String(b.t||"")));
  S.noms={...(S.noms||{})};D.forEach(x=>{if(x.on&&!S.noms[x.u])S.noms[x.u]={login:x.login||"",pseudo:x.pseudo||""}});
  S.poules=S.poules.map((p,i)=>{let A=[...(base[i]||[])];D.forEach(x=>{A=A.filter(u=>u!==x.u);if(x.on&&x.pi===i&&!p.joueurs.includes(x.u))A.push(x.u)});return{...p,arbitres:A}})}
function vArbPoule(S,pi,edit){const P=S.poules[pi],A=fmArbs(P);if(!S.classeId||S.id==="local")return"";
  const pris=new Set(S.poules.flatMap(p=>[...p.joueurs,...fmArbs(p)])),L=edit?fmInscListe(S):[],dispo=(L||[]).filter(x=>!pris.has(x.uid));
  const prof=edit&&me.role!=="eleve"&&!S.libre,M=(FE&&FE.M)||{},aJoue=(u,i)=>Object.values(M).some(d=>d&&d.pi===i&&(d.a===u||d.b===u)&&d.sa!=null&&d.sb!=null);
  const mob=prof?S.poules.flatMap((p,i)=>i===pi?[]:p.joueurs.filter(u=>!aJoue(u,i)).map(u=>({u,lab:`${fmNom(u)} (${p.nom})`}))):[],placer=prof?[...(dispo||[]).map(x=>({u:x.uid,lab:x.lab})),...mob]:[];
  if(!A.length&&!(edit&&dispo.length)&&!placer.length)return"";
  return`<div class="fm2-arbs">${placer.length&&P.joueurs.length<8?`<select data-fmplace="${pi}" aria-label="Placer un joueur dans ${esc(P.nom)}" style="max-width:260px;height:34px"><option value="">+ Placer un joueur ici…</option>${placer.map(x=>`<option value="${x.u}">${esc(x.lab)}</option>`).join("")}</select>`:""}${A.length?`<span>⚖️ Arbitre${A.length>1?"s":""} dispensé${A.length>1?"s":""} (ne joue${A.length>1?"nt":""} pas) :</span>${A.map(u=>`<span class="fm-chip">${esc(u===me.uid?"Moi":fmNom(u))}${edit?`<button data-fm2="arbDel" data-u="${u}" data-pi="${pi}" aria-label="Retirer l'arbitre ${esc(fmNom(u))}">✕</button>`:""}</span>`).join("")}`:""}
    ${edit&&dispo.length?`<select data-fmarbs="${pi}" aria-label="Ajouter un arbitre dispensé dans ${esc(P.nom)}" style="max-width:240px;height:34px"><option value="">+ Arbitre dispensé…</option>${dispo.map(x=>`<option value="${x.uid}">${esc(x.lab)}</option>`).join("")}</select>`:""}</div>`}
async function fmArbSet(u,pi,on){if(!FE||apercuBloque())return;const S=FE.S;if(on&&S.poules.some(p=>p.joueurs.includes(u)||fmArbs(p).includes(u))){toast("Cet élève est déjà dans une poule");return}
  const x=(fmInscListe(S)||[]).find(y=>y.uid===u)||{};
  try{await matchSet(S.id,"a_"+u,{u,pi,on:!!on,login:x.login||"",pseudo:x.ps||"",t:new Date().toISOString()});toast(on?"Arbitre ajouté : il ne compte pas dans la poule":"Arbitre retiré")}catch(e){toast(authMsg(e))}}
/* Fin de poule : le 1er reçoit un trophée animé, le dernier un emoji qui pleure (une fois par poule et par téléphone) */
function fmFinCheck(){if(!FE||!FE.S||me.role!=="eleve"||!FE.S.active||FE.S.id==="local")return;const S=FE.S,pi=S.poules.findIndex(p=>p.joueurs.includes(me.uid));if(pi<0)return;
  const P=S.poules[pi],ar=arOf(S,FE.M,pi),pl=planning(P.joueurs,fmTer(S,FE.M,pi),ar);if(!pl.length||!pl.every(x=>scoresOf(FE.M,pi,x.a,x.b,x.leg)))return;
  const k=`fmFin_${S.id}_${pi}`;if(lsGet(k,false))return;lsSet(k,true);const cl=classement(P.joueurs,pi,FE.M,ar);if(cl.length<2)return;const r=cl.findIndex(x=>x.u===me.uid);
  if(r===0)fmFinShow(true,P.nom);else if(r===cl.length-1)fmFinShow(false,P.nom);else toast(`${P.nom} terminée : tu finis ${r+1}e sur ${cl.length}`)}
function fmFinShow(win,nom){const o=$("#fm-fin");if(o)o.remove();const el=document.createElement("div");el.id="fm-fin";el.className=win?"win":"lose";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.innerHTML=`<div><div class="ff-ic" aria-hidden="true">${win?"🏆":"😭"}</div><h2>${win?"Bravo, tu gagnes la poule !":"Tu finis dernier…"}</h2><p>${esc(nom)}${win?" : 1re place. Tu montes peut-être à la prochaine séance !":" : la revanche, ce sera à la prochaine séance !"}</p><button class="btn primary" data-fmfin="1">${win?"Merci !":"OK…"}</button></div>`;
  if(win)for(let i=0;i<40;i++){const c=document.createElement("i");c.className="conf";c.style.left=Math.random()*100+"vw";c.style.background=["#f5c518","#ff5a5f","#3fa9f5","#2fb35c","#ffffff"][i%5];c.style.animationDuration=(1.8+Math.random()*2)+"s";c.style.animationDelay=Math.random()*.8+"s";el.appendChild(c)}
  document.body.appendChild(el);if(navigator.vibrate)navigator.vibrate(win?[80,60,80,60,200]:[400]);const t=setTimeout(()=>el.remove(),9000);el.addEventListener("click",e=>{if(e.target.closest("[data-fmfin]")||e.target===el){clearTimeout(t);el.remove()}})}
function fmWatch(sid,routes){if(matchUnsub)matchUnsub();
  const u1=fb.watchMatchs(sid,async list=>{if(!FE||FE.S.id!==sid)return;FE.M=Object.fromEntries(list.map(x=>[x.id,x]));if(FE.S.groupesLibres)fmInsc(FE.S,FE.M);else fmArbApply(FE.S,FE.M);await chargerPseudos(FE.S.noms);if(routes.includes(route.name)){rerenderKeep();fmFinCheck()}});
  const u2=fb.watchSession(sid,async S=>{if(!S||!FE||FE.S.id!==sid)return;const avant=JSON.stringify([FE.S.poules,FE.S.reglages,FE.S.active]);if(S.groupesLibres)S._base=(S.poules||[]).map(p=>({...p,joueurs:[]}));else S._arb0=(S.poules||[]).map(p=>[...fmArbs(p)]);FE.S=fmLock({...FE.S,...S});fmInsc(FE.S,FE.M);fmArbApply(FE.S,FE.M);
    if(avant!==JSON.stringify([FE.S.poules,FE.S.reglages,FE.S.active])){await chargerPseudos(FE.S.noms);if(routes.includes(route.name))rerenderKeep()}});
  matchUnsub=()=>{try{u1()}catch(e){}try{u2()}catch(e){}}}
function vFeuillePage(){const S=FE.S,cfg=cfgFor({},null,S),edit=S.active||me.role!=="eleve";
  const P=(S.poules||[])[fmPi(S)]||{},peutNouv=S.active&&S.classeId&&(me.role!=="eleve"||flListeOK())&&P.joueurs&&P.joueurs.length;
  return`<div class="stack fm2-page"><div class="row"><button class="btn ghost small" data-act="feuilleBack">← Retour</button><span class="spacer"></span>${S.active?"":'<span class="chip">Terminée</span>'}<button class="btn small" data-act="scoreLibre">⏱️ Scoreur</button>${me.role!=="eleve"&&!VUE&&S.id!=="local"?`<button class="btn small" data-act="ueGo">📱 Un écran</button>`:""}</div>
  ${vFeuille(S,FE.M,edit)}${vFnBox()}
  <p class="hint fm2-note">${esc(S.titre||"Feuille de match")} · ${fmtDate(S.date)}${S.parLogin?` · préparée par ${esc(S.par===me.uid?"toi":S.parL?nomL(S.parL):S.parLogin)}`:""} · ${cfg.bonus.length?`Bonus : ${cfg.bonus.map(b=>`${esc(b.label)} ${cfg.bonusMode==="eval"?"(compté pour l'évaluation)":"+"+b.val}`).join(" · ")}`:"pas de bonus"}${cfg.duree?` · matchs de ${fmtN(cfg.duree)} min`:""}${cfg.services?` · matchs en ${cfg.services} services`:""}.<br>Touche le score pour l'écrire, ou « J'arbitre » pour compter les points avec le scoreur. Chacun peut arbitrer depuis son téléphone : les scores s'affichent en direct.</p>
  ${peutNouv||(S.libre&&S.active&&(S.par===me.uid||me.role!=="eleve"))?`<div class="fm2-acts">${peutNouv?`<button class="btn primary" data-fm2="nouv">＋ Nouvelle feuille (même séance)</button>`:""}${S.libre&&S.active&&(S.par===me.uid||me.role!=="eleve")?`<button class="btn ghost danger" data-fm2="fin">Terminer cette feuille</button>`:""}</div>`:""}</div>`}
/* --- Scoreur plein écran --- */
let SC=null,scTimer=null;
function openScoreur(o){SC={A:{nom:o.a||"Équipe A",pts:0,h:[],b:{}},B:{nom:o.b||"Équipe B",pts:0,h:[],b:{}},cfg:normCfg(o.cfg),acc:0,t0:null,ctx:o.ctx||null,libre:!o.ctx,reglable:!!o.reglable,cfgOpen:false,swap:!!lsGet("scSwap",false)};
  let el=$("#scoreur");if(!el){el=document.createElement("div");el.id="scoreur";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","Scoreur");document.body.appendChild(el)}
  document.body.classList.add("sc-open");scRender();scTimer=setInterval(scTick,250)}
function closeScoreur(){clearInterval(scTimer);scTimer=null;SC=null;const el=$("#scoreur");if(el)el.remove();document.body.classList.remove("sc-open")}
const scEl=()=>SC.acc+(SC.t0?Date.now()-SC.t0:0);
function scClock(){const ms=scEl(),d=SC.cfg.duree*60000;let t=d?Math.max(0,d-ms):ms;const s=Math.floor(t/1000)+(d&&t%1000?1:0);return`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`}
function scTick(){if(!SC)return;const c=$("#sc-clock");if(c)c.textContent=scClock();if(SC.cfg.duree&&SC.t0&&scEl()>=SC.cfg.duree*60000){SC.acc=SC.cfg.duree*60000;SC.t0=null;scRender();toast("Temps écoulé !");if(navigator.vibrate)navigator.vibrate([200,100,200])}}
/* 2026.11.27-5 : match en N services = N appuis sur les boutons de points (bonus compris quand ils comptent dans le score), quel que soit le score */
const scJoues=()=>[SC.A,SC.B].reduce((n,T)=>n+T.h.filter(h=>!h.bonus).length,0);
const scFini=()=>SC.cfg.services>0&&scJoues()>=SC.cfg.services;
function scSide(k){const T=SC[k],c=k==="A"?"blue":"orange",fin=scFini();
  return`<div class="sc-team ${c}"><div class="sc-emb" aria-hidden="true">${esc((T.nom.trim()[0]||"?").toUpperCase())}</div>
    ${SC.libre?`<input class="sc-name" data-scn="${k}" value="${esc(T.nom)}" maxlength="20" aria-label="Nom ${k==="A"?"de la première équipe":"de la deuxième équipe"}">`:`<div class="sc-name">${esc(T.nom)}</div>`}
    <div class="sc-score" aria-live="polite">${T.pts}</div>
    ${SC.cfg.bonusMode==="eval"&&SC.cfg.bonus.length?`<div class="sc-bcount">${SC.cfg.bonus.map(b=>`<span>${esc(b.label)} ×${T.b[b.label]||0}</span>`).join("")}</div>`:""}
    <div class="sc-btns"><button class="sc-pt" data-sc="${k}" data-v="1" ${fin?"disabled":""}><b>+1</b><small>Point</small></button>${SC.cfg.bonus.map(b=>`<button class="sc-bo" data-sc="${k}" data-v="${b.val}" data-l="${esc(b.label)}" data-bonus="1" ${fin&&SC.cfg.bonusMode!=="eval"?"disabled":""}><b>${SC.cfg.bonusMode==="eval"?"★":"★ +"+b.val}</b><small>${esc(b.label)}</small></button>`).join("")}</div>
    <button class="sc-undo" data-scu="${k}" ${T.h.length?"":"disabled"}>↶ Annuler (${T.h.length?(T.h[T.h.length-1].bonus?T.h[T.h.length-1].l:"+"+T.h[T.h.length-1].v):"–"})</button></div>`}
function scRender(){const el=$("#scoreur");if(!el||!SC)return;
  if(SC.cfgOpen){el.innerHTML=`<div class="sc-top"><button class="sc-round" data-scx="cfgDone" aria-label="Retour au scoreur">‹</button><h2>Scoreur</h2><span style="width:44px"></span></div>${scCfgPanel()}`;return}
  el.innerHTML=`<div class="sc-top"><button class="sc-round" data-scx="close" aria-label="Fermer le scoreur">‹</button><h2>Scoreur</h2>${SC.reglable?`<button class="sc-round" data-scx="cfg" aria-label="Réglages du scoreur">⚙</button>`:'<span style="width:44px"></span>'}</div>
  <div class="sc-vs">${SC.swap?scSide("B"):scSide("A")}<div class="sc-v" aria-hidden="true">VS</div>${SC.swap?scSide("A"):scSide("B")}</div>
  ${SC.cfg.services?`<div class="sc-serv${scFini()?" fin":""}" aria-live="polite">${scFini()?`🏁 Match terminé : ${SC.cfg.services} services joués`:`Service <b>${Math.min(scJoues()+1,SC.cfg.services)}</b> / ${SC.cfg.services}`}</div>`:""}
  <div class="sc-clock-bar"><span aria-hidden="true">⏱️</span><span id="sc-clock">${scClock()}</span><button class="sc-round" data-scx="play" aria-label="${SC.t0?"Pause":"Démarrer le chrono"}">${SC.t0?"❚❚":"▶"}</button></div>
  <div class="sc-actions"><button class="sc-reset" data-scx="swap" aria-label="Inverser les côtés des joueurs">⇄ Côtés</button><button class="sc-reset" data-scx="reset">↻ Réinitialiser</button>${SC.ctx?`<button class="sc-valid" data-scx="valid">✅ Valider le score</button>`:""}</div>`}
function scClick(e){const b=e.target.closest("button");if(!b||!SC)return;
  if(b.dataset.sc){const T=SC[b.dataset.sc],v=parseInt(b.dataset.v)||1,l=b.dataset.l||"Point";if(scFini()&&!(b.dataset.bonus&&SC.cfg.bonusMode==="eval")){toast("Match terminé : tous les services sont joués");return}
    if(b.dataset.bonus&&SC.cfg.bonusMode==="eval"){T.b[l]=(T.b[l]||0)+1;T.h.push({v:0,l,bonus:true})}else if(b.dataset.bonus){T.pts+=v;T.b[l]=(T.b[l]||0)+1;T.h.push({v,l,bonus2:true})}else{T.pts+=v;T.h.push({v,l})}if(navigator.vibrate)navigator.vibrate(15);
    if(scFini()&&!(b.dataset.bonus&&SC.cfg.bonusMode==="eval")){if(SC.t0){SC.acc+=Date.now()-SC.t0;SC.t0=null}if(navigator.vibrate)navigator.vibrate([200,100,200]);toast(SC.ctx?"Match terminé ! Valide le score":"Match terminé !")}scRender();return}
  if(b.dataset.scu){const T=SC[b.dataset.scu],x=T.h.pop();if(x){if(x.bonus)T.b[x.l]=Math.max(0,(T.b[x.l]||0)-1);else{T.pts-=x.v;if(x.bonus2)T.b[x.l]=Math.max(0,(T.b[x.l]||0)-1)}}scRender();return}
  const x=b.dataset.scx;
  if(x==="swap"){SC.swap=!SC.swap;lsSet("scSwap",SC.swap);scRender();return}
  if(x==="cfg"){SC.cfgOpen=true;scRender();return}
  if(x==="cfgDone"){SC.cfgOpen=false;scRender();return}
  if(x==="close"){if((SC.A.h.length||SC.B.h.length)&&SC.ctx){confirmBox("Quitter le scoreur ?","Le score n'a pas été validé : il ne sera pas reporté sur la feuille de match.","Quitter",async()=>{closeModal();closeScoreur()},true);return}closeScoreur();return}
  if(x==="play"){if(SC.t0){SC.acc+=Date.now()-SC.t0;SC.t0=null}else{if(SC.cfg.duree&&scEl()>=SC.cfg.duree*60000)SC.acc=0;SC.t0=Date.now()}scRender();return}
  if(x==="reset"){confirmBox("Réinitialiser ?","Les scores et le chrono reviennent à zéro.","Réinitialiser",async()=>{closeModal();SC.A.pts=0;SC.B.pts=0;SC.A.h=[];SC.B.h=[];SC.A.b={};SC.B.b={};SC.acc=0;SC.t0=null;scRender()},true);return}
  if(x==="valid"){const c=SC.ctx;if(c.sid!=="local"&&apercuBloque())return;confirmBox("Valider le score ?",`${esc(SC.A.nom)} ${SC.A.pts} – ${SC.B.pts} ${esc(SC.B.nom)} sera reporté sur la feuille de match.`,"Valider",async()=>{
      try{await matchSet(c.sid,c.key,{a:c.a,b:c.b,pi:c.pi,leg:c.leg||0,sa:SC.A.pts,sb:SC.B.pts,arbitre:c.sid==="local"?"":me.pseudo||me.login||"prof",arbitreL:me.role==="eleve"?me.login:"",detail:{a:SC.A.h.filter(h=>!h.bonus).map(h=>h.v),b:SC.B.h.filter(h=>!h.bonus).map(h=>h.v),ba:SC.A.b,bb:SC.B.b},maj:new Date().toISOString()});closeModal();closeScoreur();toast("Score reporté sur la feuille de match")}
      catch(y){closeModal();toast(authMsg(y))}});return}}
document.addEventListener("click",e=>{if(e.target.closest("#scoreur"))scClick(e)});
document.addEventListener("change",e=>{const i=e.target.closest("[data-scc]");if(i&&SC){SC.cfg=editCfg(SC.cfg,i.dataset.scc,i.value);lsSet("scoreurCfg",SC.cfg);scRender()}});
document.addEventListener("input",e=>{const i=e.target.closest("[data-scn]");if(i&&SC){SC[i.dataset.scn].nom=i.value;const em=i.parentElement.querySelector(".sc-emb");if(em)em.textContent=(i.value.trim()[0]||"?").toUpperCase()}});
/* --- Prof : réglages et séances d'un outil pour une classe --- */
async function openOutilProf(cid,did,oid,sid){RETRY=()=>openOutilProf(cid,did,oid,sid);go("loading",{msg:"Chargement…"});
  try{const cls=await fb.getClasse(cid),d=await fb.getDossier(did),item=(d.items||[]).find(x=>x.id===oid);if(!item)throw{code:"not-found"};
    if(item.kind==="co"){await openCoProf(cls,d,item);return}
    let [sessions,eleves]=await Promise.all([fb.listSessions(me.uid,cid,oid),fb.listEleves(cid)]);eleves.sort((a,b)=>a.numero-b.numero);const libres=sessions.filter(s=>s.libre);sessions=sessions.filter(s=>!s.libre);
    await Promise.all(eleves.map(async e=>{try{const l=await fb.getLogin(e.login);if(l){PSEUDO_RAW[e.id]=l.pseudo||"";pseudoCache[e.id]=me.role==="eleve"?(l.pseudo||pseudoCache[e.id]):profNom(e.id,e.login)}}catch(x){}}));
    sessions.sort((a,b)=>String(b.date).localeCompare(String(a.date)));const act=sessions.find(s=>s.active);
    OP={cls,d,item,sessions,libres:libres.sort((a,b)=>String(b.date).localeCompare(String(a.date))),eleves,kids:[],cfgCls:normCfg(cls.outilsCfg&&cls.outilsCfg[oid]||item.cfg),draft:null};
    // 2026.11.28-8 : feuilles de match des jours passés restées ouvertes : clôturées (les élèves ne peuvent plus changer les scores)
    for(const s of [...sessions,...libres].filter(fmPassee).filter(s=>s.active)){try{await fb.updateSession(s.id,{active:false});s.active=false}catch(x){console.warn(x)}}
    const vise=sid&&([...sessions,...libres].find(s=>s.id===sid)||await fb.getSession(sid).catch(()=>null));
    if(vise){await openFeuilleProf(vise)}else if(act&&act.active){await openFeuilleProf(act)}else{OP.draft=newDraft();FE=null;if(matchUnsub){matchUnsub();matchUnsub=null}go("outilProf")}}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
function newDraft(){const n=OP.eleves.length,k=OP.item.kind==="feuille"?Math.max(1,Math.round(n/5)):0;return{date:today(),reglages:clone(OP.cfgCls),nbP:k,aff:{},mode:"prof"}}
async function openFeuilleProf(S){RETRY=()=>openFeuilleProf(S);FE={S,M:{}};await chargerPseudos(S.noms);fmWatch(S.id,["outilProf"]);fmKidsWatch();go("outilProf");fnLoad()}
function vCfgEd(c,pre){return`<div class="grid2"><label class="f">Nombre de bonus<select data-cfg="${pre}" data-k2="nb">${[0,1,2,3].map(n=>`<option value="${n}" ${c.bonus.length===n?"selected":""}>${n}</option>`).join("")}</select></label>
    <label class="f">Durée d'un match (min, 0 = chrono libre)<input data-cfg="${pre}" data-k2="duree" inputmode="decimal" value="${c.duree||0}"></label></div>
    <label class="f" style="max-width:320px">Match en … services (0 = pas de limite)<input data-cfg="${pre}" data-k2="services" inputmode="numeric" value="${c.services||0}"></label>
    ${c.bonus.map((b,i)=>`<div class="grid2"><label class="f">Bonus ${i+1} : nom<input data-cfg="${pre}" data-k2="bl${i}" maxlength="14" value="${esc(b.label)}"></label><label class="f">Valeur (points)<input data-cfg="${pre}" data-k2="bv${i}" inputmode="numeric" value="${b.val}"></label></div>`).join("")}
    ${c.bonus.length?`<label class="f">Les bonus<select data-cfg="${pre}" data-k2="mode"><option value="score" ${c.bonusMode!=="eval"?"selected":""}>comptent dans le score du match</option><option value="eval" ${c.bonusMode==="eval"?"selected":""}>servent seulement à l'évaluation (ne changent pas le résultat)</option></select></label>`:""}
    ${OP.item.kind==="feuille"?`<label class="f" style="max-width:220px">Terrains par poule au départ<select data-cfg="${pre}" data-k2="terrains">${[1,2,3,4].map(n=>`<option value="${n}" ${c.terrains===n?"selected":""}>${n}</option>`).join("")}</select></label>`:""}`}
function editCfg(c,k,v){if(k==="nb"){const n=parseInt(v)||0;while(c.bonus.length<n)c.bonus.push({label:"Bonus",val:c.bonus.length?c.bonus[c.bonus.length-1].val+1:3});c.bonus.length=n}
  else if(k==="mode")c.bonusMode=v==="eval"?"eval":"score";
  else if(k==="duree")c.duree=Math.max(0,parseFloat(String(v).replace(",","."))||0);else if(k==="services")c.services=Math.max(0,parseInt(v)||0);else if(k==="terrains")c.terrains=parseInt(v)||2;
  else if(k[1]==="l")c.bonus[+k.slice(2)].label=String(v).slice(0,14)||"Bonus";else if(k[1]==="v")c.bonus[+k.slice(2)].val=Math.max(1,parseInt(v)||1);return normCfg(c)}
const grpLibres=dr=>dr&&dr.mode==="eleves";
function poulesOf(dr){const P=Array.from({length:dr.nbP},(_,i)=>({nom:`Poule ${i+1}`,joueurs:[],arbitres:[]}));if(grpLibres(dr))return P.map(p=>({nom:p.nom,joueurs:[]}));const ab=dr.arb||{};
  OP.eleves.forEach(e=>{const p=dr.aff[e.id],q=ab[e.id];if(p>=1&&p<=dr.nbP)P[p-1].joueurs.push(e.id);else if(q>=1&&q<=dr.nbP)P[q-1].arbitres.push(e.id)});return P}
const dansPoule=(poules,uid)=>poules.some(p=>p.joueurs.includes(uid)||(p.arbitres||[]).includes(uid));
/* 2026.12.07-8 : nombre de poules modifiable dans une séance déjà ouverte (ajout de poules vides, retrait des dernières poules vides) */
function vNbPSess(S){const n=(S.poules||[]).length;return`<div class="row" style="align-items:end"><label class="f" style="max-width:180px">Nombre de poules<select id="sess-nbp">${Array.from({length:10},(_,i)=>i+1).map(k=>`<option value="${k}" ${k===n?"selected":""}>${k} poule${k>1?"s":""}</option>`).join("")}</select></label><span class="hint" style="flex:1;min-width:180px">${S.groupesLibres?"Les nouvelles poules apparaissent vides : les élèves s'y inscrivent.":"Les nouvelles poules sont vides : ouvrez-les sur la feuille et utilisez « + Placer un joueur ici » (un joueur qui a déjà un score ne peut pas changer de poule). On ne peut retirer qu'une poule vide."}</span></div>`}
async function fmPlacer(u,pi){if(!FE||!FE.S||FE.S.id==="local"||FE.S.groupesLibres)return;const S=FE.S;if(!S.poules[pi])return;if(S.poules[pi].joueurs.length>=8){toast("Poule complète (8 joueurs)");return}
  const raw=S.poules.map((p,i)=>({...p,joueurs:(p.joueurs||[]).filter(x=>x!==u),arbitres:((S._arb0&&S._arb0[i])||[]).filter(x=>x!==u)}));raw[pi].joueurs.push(u);
  try{await fb.updateSession(S.id,{poules:raw});toast(`Joueur placé dans ${S.poules[pi].nom}`)}catch(e){toast(authMsg(e));rerenderKeep()}}
async function fmSetNbP(k){if(!FE||!FE.S||FE.S.id==="local")return;const S=FE.S,M=FE.M||{},n=(S.poules||[]).length;k=Math.max(1,Math.min(10,k));if(k===n)return;
  const raw=S.groupesLibres?(S._base||S.poules).map(p=>({...p,joueurs:[]})):S.poules.map((p,i)=>({...p,joueurs:[...(p.joueurs||[])],arbitres:[...((S._arb0&&S._arb0[i])||[])]}));
  if(k<n){for(let i=k;i<n;i++){const P=S.poules[i]||{},used=(P.joueurs||[]).length||fmArbs(P).length||Object.values(M).some(d=>d&&d.pi===i);if(used){toast(`${P.nom||"Poule "+(i+1)} n'est pas vide : retirez d'abord ses joueurs`);rerenderKeep();return}}raw.length=k}
  else for(let i=n;i<k;i++)raw.push(S.groupesLibres?{nom:`Poule ${i+1}`,joueurs:[]}:{nom:`Poule ${i+1}`,joueurs:[],arbitres:[]});
  try{await fb.updateSession(S.id,{poules:raw});toast(`${k} poule${k>1?"s":""}`)}catch(e){toast(authMsg(e));rerenderKeep()}}
function vOutilProf(){const it=OP.item,O=OUTILS[it.kind],S=FE&&FE.S,dr=OP.draft;
  const hist=[...OP.sessions.filter(s=>!s.active&&!s.prep),...(OP.libres||[]).filter(s=>!s.active)].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  let body="";
  if(S){body=`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>${S.active?"🟢 Séance ouverte aux élèves":"Séance du "+fmtDate(S.date)}</h3><span class="spacer"></span>${S.active?`<button class="btn danger small" data-act="opClose">Clôturer la séance</button>`:`<button class="btn small" data-act="opReopen">Rouvrir</button>`}</div>
      <p class="hint" style="margin:0">Réglages de cette séance : ils s'appliquent tout de suite sur les téléphones des élèves.</p>${it.kind==="feuille"&&!S.libre?vNbPSess(S):""}${vCfgEd(cfgFor(it,null,S),"sess")}</section>
      ${it.kind==="feuille"&&!S.active?vResumePoules(S,FE.M):""}
      ${it.kind==="feuille"?`<button class="btn" data-act="ueGo">📱 Mode un écran : remplir toute la feuille sur cette tablette</button>`+vFeuille(S,FE.M,true)+vFnBox():""}${it.kind==="feuille"&&S.active?vResumePoules(S,FE.M):""}${it.kind==="feuille"?"":`<section class="card"><p style="margin:0">Les élèves ouvrent le scoreur depuis l'activité avec ces réglages.</p><button class="btn" data-act="scoreLibre" style="margin-top:8px">⏱️ Tester le scoreur</button></section>`}
      ${it.kind==="feuille"?vFmKids(S):""}<button class="btn ghost small" data-act="opNew">+ Préparer une nouvelle séance</button>${vPrepList()}`}
  else{const lib=grpLibres(dr),P=it.kind==="feuille"?poulesOf(dr):[],bad=lib?[]:P.filter(p=>p.joueurs.length<3||p.joueurs.length>8);
    body=`<section class="card stack" style="gap:10px"><h3>Préparer la séance</h3><label class="f" style="max-width:200px">Date<input type="date" id="op-date" value="${dr.date}"></label>${vCfgEd(dr.reglages,"draft")}</section>
    ${it.kind==="feuille"?`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>Poules</h3><span class="spacer"></span><span class="hint">Jusqu'à 10 poules · 3 à 8 joueurs par poule</span></div>
      <div class="f"><span>Composition des poules</span><div class="fm-seg fm2-seg" role="group" aria-label="Composition des poules"><button type="button" data-act="opMode" data-v="prof" class="${lib?"":"on"}" aria-pressed="${!lib}">Le prof forme les poules</button><button type="button" data-act="opMode" data-v="eleves" class="${lib?"on":""}" aria-pressed="${lib}">Les élèves forment leur groupe</button></div></div>
      ${lib?`<div class="row" style="align-items:end"><label class="f" style="max-width:160px">Nombre de poules<select id="op-nbp">${Array.from({length:10},(_,i)=>i+1).map(n=>`<option value="${n}" ${+dr.nbP===n?"selected":""}>${n} poule${n>1?"s":""}</option>`).join("")}</select></label></div>
      <p class="hint" style="margin:0">Les poules sont vides à l'ouverture. Sur la feuille de match, chaque élève choisit sa poule et y inscrit librement ses camarades (jusqu'à 10 poules, 8 joueurs au plus par poule). Vous voyez les inscriptions en direct et pouvez les corriger.</p>`:`<div class="row" style="align-items:end"><label class="f" style="max-width:160px">Nombre de poules<select id="op-nbp">${Array.from({length:10},(_,i)=>i+1).map(n=>`<option value="${n}" ${+dr.nbP===n?"selected":""}>${n} poule${n>1?"s":""}</option>`).join("")}</select></label><button class="btn small" data-act="opAuto">Répartir automatiquement</button><button class="btn ghost small" data-act="opMix">Mélanger</button></div>
      ${lib?"":`<div class="pchips">${P.map(p=>`<span class="chip${p.joueurs.length<3||p.joueurs.length>8?" ko":""}">${esc(p.nom)} : ${p.joueurs.length}</span>`).join("")}<span class="chip">Sans poule : ${OP.eleves.filter(e=>!(dr.aff[e.id]>=1&&dr.aff[e.id]<=dr.nbP)).length}</span></div>`}
      ${vPoulesEdit(P)}`}
      ${bad.length?`<p class="err" style="margin:0">${bad.map(p=>esc(p.nom)).join(", ")} : il faut entre 3 et 8 joueurs.</p>`:""}</section>`:""}
    ${dr.prepId?`<p class="hint" style="margin:0">✏️ Vous modifiez une séance préparée.</p>`:""}<div class="grid2"><button class="btn big" data-fm="savePrep">💾 Enregistrer pour plus tard</button><button class="btn primary big" data-act="opOpen" ${it.kind==="feuille"&&(bad.length||!P.length)?"disabled":""}>Ouvrir la séance aux élèves</button></div>${vPrepList()}`}
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="opBack">← ${esc(OP.cls.nom)}</button></div>
  <section class="class-hero"><span class="eyebrow">${esc(OP.d.titre)} · ${esc(OP.cls.nom)}</span><h2>${O.ic} ${esc(it.titre||O.nom)}</h2></section>
  <details class="card"><summary><strong>Réglages de la classe</strong> <span class="hint">· par défaut pour chaque nouvelle séance</span></summary><div class="stack" style="gap:10px;margin-top:10px">${vCfgEd(OP.cfgCls,"cls")}<button class="btn small" data-act="opSaveCls" style="justify-self:start">Enregistrer pour la classe</button></div></details>
  ${body}
  ${hist.length?`<section class="card"><div class="sec-h"><h3>Séances précédentes</h3></div><div class="list-s">${hist.map(s=>`<button class="s-item" data-act="opHist" data-id="${s.id}"><div><strong>${fmtDate(s.date)}${s.libre?` · ${esc(s.titre||"Feuille")}`:""}</strong><div class="hint">${(s.poules||[]).length} poule(s)${s.libre?` · feuille ajoutée${s.parLogin?" par "+esc(s.parLogin):""}`:""}</div></div><span class="chip">Voir →</span></button>`).join("")}</div></section>`:""}</div>`}
function opAuto(mix){const dr=OP.draft,n=OP.eleves.length,want=Math.max(1,Math.min(10,parseInt($("#op-nbp")&&$("#op-nbp").value)||dr.nbP||1));let k=Math.max(1,Math.min(Math.floor(n/3)||1,want));
  if(Math.ceil(n/k)>8)k=Math.min(10,Math.ceil(n/8));if(k<want)toast(`${n} élèves : ${k} poules au plus (3 joueurs minimum par poule)`);dr.nbP=k;const L=[...OP.eleves];if(mix)for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}
  dr.aff={};L.forEach((e,i)=>dr.aff[e.id]=(i%k)+1);rerenderKeep()}
async function opOpen(){const it=OP.item,dr=OP.draft;dr.date=($("#op-date")||{value:dr.date}).value||today();
  const poules=it.kind==="feuille"?poulesOf(dr):[];if(!grpLibres(dr)&&poules.some(p=>p.joueurs.length<3||p.joueurs.length>8))return;
  const noms={};OP.eleves.forEach(e=>{if(dansPoule(poules,e.id))noms[e.id]={login:e.login,pseudo:PSEUDO_RAW[e.id]||""}});
  try{for(const s of OP.sessions.filter(s=>s.active)){await fb.updateSession(s.id,{active:false});s.active=false}
    const S={profId:me.uid,classeId:OP.cls.id,dossierId:OP.d.id,outilId:it.id,kind:it.kind,titre:it.titre||OUTILS[it.kind].nom,date:dr.date,active:true,prep:false,reglages:normCfg(dr.reglages),poules,noms,groupesLibres:it.kind==="feuille"&&grpLibres(dr)};
    if(dr.prepId){await fb.updateSession(dr.prepId,S);S.id=dr.prepId;OP.sessions=OP.sessions.filter(x=>x.id!==S.id)}else S.id=await fb.createSession(S);OP.sessions.unshift(S);toast("Séance ouverte : les élèves y ont accès");openFeuilleProf(S)}catch(e){toast(authMsg(e))}}
function feuilleCfgChange(pre,k,v){if(pre==="draft"){OP.draft.reglages=editCfg(OP.draft.reglages,k,v);rerenderKeep();return}
  if(pre==="cls"){OP.cfgCls=editCfg(OP.cfgCls,k,v);rerenderKeep();return}
  if(pre==="sess"&&FE){const c=editCfg(cfgFor(OP.item,null,FE.S),k,v);FE.S.reglages=c;fb.updateSession(FE.S.id,{reglages:c}).then(()=>toast("Réglage appliqué à la séance")).catch(x=>toast(authMsg(x)));rerenderKeep()}}
async function ouvrirOutilEleve(x){if(x.kind==="co"){openCo(x);return}
  const sess=(eleveSessions||[]).find(s=>s.outilId===x.id&&s.active&&!s.libre);
  if(x.kind==="feuille"){if(!sess){toast("Pas de séance ouverte pour la feuille de match");return}openFeuille(sess.id);return}
  openScoreur({cfg:cfgFor(x,eleveClasse,sess)})}
let eleveSessions=[],eleveClasse=null;


/* ---------- Outils généraux : scoreur et feuille de match libres, réglés par l'élève ---------- */
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function vOutilsGeneraux(){return`<section class="card"><div class="sec-h"><h3>🧰 Outils</h3><span class="hint">Pour toutes tes activités</span></div>
  <div class="tools-g"><button class="doc-item outil" data-act="toolScoreur"><span class="di-ic">⏱️</span><span class="di-t"><strong>Scoreur</strong><span class="hint">Points, bonus, chrono</span></span></button>
  <button class="doc-item outil" data-act="toolFeuille"><span class="di-ic">🏆</span><span class="di-t"><strong>Feuille de match</strong><span class="hint">3 à 8 joueurs, 1 à 4 terrains</span></span></button></div></section>`}
let FL=null;
async function matchSet(sid,key,data){if(sid!=="local"){if(apercuBloque())return;return fb.setMatch(sid,key,data)}
  FL.M[key]={...(FL.M[key]||{}),...data};lsSet("feuilleLocale",FL);if(FE&&FE.local)FE.M=FL.M;if(["feuilleLocale"].includes(route.name))rerenderKeep()}
function openFeuilleLocale(){FL=lsGet("feuilleLocale",null)||{etape:"reglages",joueurs:["","","",""],cfg:normCfg(lsGet("scoreurCfg",CFG_DEF)),M:{}};FL.cfg=normCfg(FL.cfg);FE=null;go("feuilleLocale")}
function flSession(){const ids=FL.joueurs.map((n,i)=>"j"+i);return{id:"local",active:true,date:today(),titre:"Feuille de match",reglages:FL.cfg,poules:[{nom:"Mon tournoi",joueurs:ids,...(FL.ar==="oui"?{ar:true}:FL.ar==="non"?{ar:false}:{})}],noms:Object.fromEntries(FL.joueurs.map((n,i)=>["j"+i,{login:n.trim()||`Joueur ${i+1}`}]))}}
function vCfgLibre(c,pre){return`<div class="grid2"><label class="f">Nombre de bonus<select data-${pre}="nb">${[0,1,2,3].map(n=>`<option value="${n}" ${c.bonus.length===n?"selected":""}>${n}</option>`).join("")}</select></label>
  <label class="f">Durée d'un match (min, 0 = chrono libre)<input data-${pre}="duree" inputmode="decimal" value="${c.duree||0}"></label></div>
  <label class="f">Match en … services (0 = pas de limite)<input data-${pre}="services" inputmode="numeric" value="${c.services||0}"></label>
  ${c.bonus.map((b,i)=>`<div class="grid2"><label class="f">Bonus ${i+1} : nom<input data-${pre}="bl${i}" maxlength="14" value="${esc(b.label)}"></label><label class="f">Valeur (points)<input data-${pre}="bv${i}" inputmode="numeric" value="${b.val}"></label></div>`).join("")}
  ${c.bonus.length?`<label class="f">Les bonus<select data-${pre}="mode"><option value="score" ${c.bonusMode!=="eval"?"selected":""}>comptent dans le score du match</option><option value="eval" ${c.bonusMode==="eval"?"selected":""}>sont seulement comptés (évaluation)</option></select></label>`:""}`}
function vFeuilleLocale(){const cm=fmClasseMode();if(cm)sessWatchEleve();
  if(FL.etape==="reglages"||cm)return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="flBack">← Mes activités</button></div>
    <section class="class-hero"><span class="eyebrow">Outil</span><h2>🏆 Feuille de match</h2>${cm?`<p style="margin:6px 0 0;color:#cfd6dc">Une feuille préparée ici s'affiche en direct sur les téléphones de ta classe : chacun peut arbitrer depuis le sien.</p>`:""}</section>
    ${cm?vFmOuvertes():""}
    <section class="card stack" style="gap:10px"><h3>${cm?"Préparer une feuille":"Joueurs (3 à 8)"}</h3>${cm?'<p class="hint" style="margin:0">Joueurs (3 à 8)</p>':""}
      ${flHintListe()}${FL.joueurs.map((n,i)=>`<div class="row" style="flex-wrap:nowrap">${flJoueurField(n,i)}${FL.joueurs.length>3?`<button class="btn ghost small danger" data-act="flDel" data-i="${i}" aria-label="Retirer le joueur ${i+1}">✕</button>`:""}</div>`).join("")}
      ${FL.joueurs.length<8?`<button class="btn small" data-act="flAdd" style="justify-self:start">+ Joueur</button>`:""}
      <label class="f" style="max-width:200px">Terrains<select data-flt>${[1,2,3,4].map(n=>`<option value="${n}" ${FL.cfg.terrains===n?"selected":""}>${n} terrain${n>1?"s":""}</option>`).join("")}</select></label>
      ${vArChoix(FL.ar||"auto","flAr")}</section>
    <section class="card stack" style="gap:10px"><h3>Scoreur</h3>${vCfgLibre(FL.cfg,"flc")}</section>
    ${cm?`<button class="btn primary big" data-fm2="create">Créer et partager avec la classe</button>`:`<button class="btn primary big" data-act="flStart">Commencer la feuille de match</button>`}</div>`;
  const S=flSession();FE={S,M:FL.M,local:true};
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="flBack">← Mes activités</button><span class="spacer"></span><button class="btn small" data-act="scoreLibre">⏱️ Scoreur</button></div>
  <section class="class-hero"><span class="eyebrow">Outil · ${FL.joueurs.length} joueurs</span><h2>🏆 Feuille de match</h2><p style="margin:6px 0 0;color:#cfd6dc">${FL.cfg.bonus.length?`Bonus : ${FL.cfg.bonus.map(b=>`${esc(b.label)} ${FL.cfg.bonusMode==="eval"?"(compté à part)":"+"+b.val}`).join(" · ")}`:"Pas de bonus"}</p></section>
  ${vFeuille(S,FL.M,true)}
  <div class="row"><button class="btn" data-act="flEdit">Modifier les réglages</button><button class="btn ghost small danger" data-act="flReset">Nouveau tournoi</button></div></div>`}
function flCfg(k,v){FL.cfg=editCfg(FL.cfg,k,v);lsSet("feuilleLocale",FL);lsSet("scoreurCfg",FL.cfg);rerenderKeep()}
/* Réglages du scoreur par l'élève (outil général) */
function scCfgPanel(){return`<div class="sc-cfg"><h3>Réglages du scoreur</h3>${vCfgLibre(SC.cfg,"scc")}<button class="sc-reset" data-scx="cfgDone">Terminé</button></div>`}


/* ====================================================================
   Espace élève : Accueil · En classe · Profil (barre d'onglets en bas)
   ==================================================================== */
const PC_DEF={act:{cible:420,pts:40},jours:{cible:5,pts:30},sed:{pts:15,seuils:[4,6]},ecran:{pts:15,seuils:[2,4]},
  couleurs:["#22c55e","#f59e0b","#ef4444"],niveaux:[75,50],objectifJours:5,defis:[]};
const normPC=p=>{p=p||{};const n=(v,d,a,b)=>{v=parseFloat(String(v??"").replace(",","."));return isFinite(v)?Math.max(a,Math.min(b,v)):d};
  const pair=(s,d)=>{const a=n(s&&s[0],d[0],0,24),b=n(s&&s[1],d[1],0,24);return[Math.min(a,b),Math.max(a,b)]};
  const col=(c,i)=>/^#[0-9a-f]{6}$/i.test(String(c||""))?c:PC_DEF.couleurs[i];
  return{act:{cible:n(p.act&&p.act.cible,420,30,3000),pts:n(p.act&&p.act.pts,40,0,100)},jours:{cible:n(p.jours&&p.jours.cible,5,1,7),pts:n(p.jours&&p.jours.pts,30,0,100)},
    sed:{pts:n(p.sed&&p.sed.pts,15,0,100),seuils:pair(p.sed&&p.sed.seuils,[4,6])},ecran:{pts:n(p.ecran&&p.ecran.pts,15,0,100),seuils:pair(p.ecran&&p.ecran.seuils,[2,4])},
    couleurs:[0,1,2].map(i=>col((p.couleurs||[])[i],i)),niveaux:[n((p.niveaux||[])[0],75,1,100),n((p.niveaux||[])[1],50,0,99)],objectifJours:n(p.objectifJours,5,1,7),
    defis:(Array.isArray(p.defis)?p.defis:(p.defi&&p.defi.valeur?[{id:"d0",...p.defi}]:[])).slice(0,30).map((d,i)=>({id:String(d&&d.id||"d"+i).slice(0,20),valeur:String(d&&d.valeur||"").slice(0,20),texte:String(d&&d.texte||"").slice(0,60),semaine:String(d&&d.semaine||"")})).filter(d=>d.valeur||d.texte)}};
const defisSem=P=>(P.defis||[]).filter(d=>!d.semaine||d.semaine===semaineId());
const defiFait=(a,d)=>{const s=semaineId(),m=a&&a.defis||{};return!!(m[s+":"+d.id]||(d.id==="d0"&&m[s]===true))};
let DI=0;
function semaineId(d=new Date()){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y=t.getUTCFullYear(),w=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7);return`${y}-S${String(w).padStart(2,"0")}`}
let H={pc:normPC(),ac:null,actus:[],cls:null,sessions:[],ins:[],edefis:[]};
const defisH=()=>[...defisSem(H.pc),...(H.edefis||[])];
const lvl3=(v,s)=>v<=s[0]?0:v<=s[1]?1:2;
function scoreAct(a,P){if(!a||a.semaine!==semaineId())return null;const tot=P.act.pts+P.jours.pts+P.sed.pts+P.ecran.pts||1;
  const d={act:Math.min(1,(+a.min||0)/P.act.cible),jours:Math.min(1,(+a.jours||0)/P.jours.cible),sed:[1,.5,0][lvl3(+a.sed||0,P.sed.seuils)],ecran:[1,.5,0][lvl3(+a.ecran||0,P.ecran.seuils)]};
  const s=d.act*P.act.pts+d.jours*P.jours.pts+d.sed*P.sed.pts+d.ecran*P.ecran.pts;return{score:Math.round(s*100/tot),d}}
function niveauDe(sc,P){return sc>=P.niveaux[0]?{lab:"Bon niveau",t:"Très bien !",m:"Tu es actif cette semaine. Continue sur cette lancée !",c:P.couleurs[0]}
  :sc>=P.niveaux[1]?{lab:"Dans la moyenne",t:"Pas mal !",m:"Tu es dans la moyenne. Un petit effort et tu passes au niveau supérieur.",c:P.couleurs[1]}
  :{lab:"À améliorer",t:"On s'y met ?",m:"Tu bouges moins que recommandé. Regarde les conseils pour progresser.",c:P.couleurs[2]}}
const fmtHM=m=>{m=Math.round(+m||0);return`${Math.floor(m/60)}h${String(m%60).padStart(2,"0")}`};
const fmtH=h=>{h=+h||0;const m=Math.round(h*60);return`${Math.floor(m/60)}h${String(m%60).padStart(2,"0")}`};
function conseils(a,P){if(!a)return[];const out=[],r=scoreAct(a,P);if(!r)return[];
  const manque=Math.max(0,P.act.cible-(+a.min||0));
  if(manque>0)out.push({ic:"🏃",t:`Il te manque ${fmtHM(manque)} d'activité cette semaine`,d:`Recommandé : ${fmtHM(P.act.cible)} par semaine. 3 sorties de ${Math.max(10,Math.ceil(manque/3/5)*5)} min (marche rapide, vélo, footing, danse…) suffisent.`});
  if((+a.jours||0)<P.jours.cible)out.push({ic:"📅",t:`Bouge au moins ${P.jours.cible} jours par semaine`,d:"Mieux vaut un peu tous les jours qu'une grosse séance : va au lycée à pied ou à vélo, prends les escaliers."});
  const ls=lvl3(+a.sed||0,P.sed.seuils);if(ls)out.push({ic:"🪑",t:"Trop de temps assis",d:"Lève-toi au moins une fois par heure : quelques pas, des étirements ou 10 squats pendant les pauses."});
  const le=lvl3(+a.ecran||0,P.ecran.seuils);if(le)out.push({ic:"📱",t:"Beaucoup de temps d'écran",d:"Pose ton téléphone 1 h avant de dormir et remplace une partie de ce temps par une activité dehors."});
  if(!out.length)out.push({ic:"🏆",t:"Tout est dans le vert !",d:"Garde ce rythme et pense à varier les activités : endurance, renforcement, souplesse."});
  return out}
async function openHome(){try{ecWatch()}catch(e){}RETRY=()=>openHome();go("loading",{msg:"Chargement de ton espace…"});
  try{const[pc,ac,actus,cls,sess]=await Promise.all([fb.getProfCfg(me.profId).catch(()=>null),fb.getActivite(me.uid).catch(()=>null),fb.listActus(me.profId).catch(()=>[]),fb.getClasse(me.classeId).catch(()=>null),fb.listSessionsActives(me.classeId,me.profId).catch(()=>[])]);
    const eid=cls&&cls.etabId||"",[eActus,eDefis,ins]=await Promise.all([eid?fb.listActusEtab(eid).catch(()=>[]):[],eid?fb.listEtabDefis(eid).catch(()=>[]):[],VUE?[]:fb.listMesInscriptions(me.uid).catch(()=>[])]);
    const vus=new Set(),tous=[...actus.filter(x=>x.portee!=="etab"||x.etabId===eid),...eActus].filter(x=>!vus.has(x.id)&&vus.add(x.id));
    H={pc:normPC(pc),ac,cls,sessions:sess,ins:ins.map(i=>i.actuId),edefis:eDefis.filter(d=>d.semaine===semaineId()).map(d=>({id:"e_"+d.id,valeur:d.valeur,texte:d.texte,semaine:d.semaine,etab:true})),
      actus:tous.filter(x=>String(x.date||"")>=today()&&(x.portee==="etab"||!(x.classes||[]).length||(x.classes||[]).includes(me.classeId))).sort((a,b)=>String(a.date).localeCompare(String(b.date)))};
    eleveClasse=cls;eleveSessions=sessEleve(sess);go("home");vgInit()}catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
const AVATARS=["🏃","🤸","⚽","🏀","🏐","🤾","🏸","🎾","🚴","🏊","🧗","🥋","🦊","🐯","🐺","🦁"];
function avatarHTML(cls=""){return`<div class="h-av ${cls}" aria-hidden="true">${esc(me.avatar||AVATARS[0])}</div>`}
const dLong=d=>{const x=new Date(String(d)+"T12:00:00");return isNaN(x)?"":x.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})};
const dansJours=d=>{const n=Math.round((new Date(String(d)+"T12:00:00")-new Date(today()+"T12:00:00"))/864e5);return n<=0?"Aujourd'hui":n===1?"Demain":n<7?`Dans ${n} jours`:n<14?"Dans 1 semaine":`Dans ${Math.floor(n/7)} semaines`};
const ACTU_T={competition:{lab:"Compétition à venir",ic:"🏆"},as:{lab:"Activité AS",ic:"🏅"},info:{lab:"Info EPS",ic:"📣"}};
function vConseilsPage(){const P=H.pc,a=H.ac,L=conseils(a,P);
  return`<div class="shell-home"><div class="row"><button class="h-link" data-act="shTab" data-t="home">← Accueil</button></div><div class="h-sech"><span class="h-ic">💡</span><h2>Mes conseils</h2></div>
  ${L.length?L.map(c=>`<section class="h-card h-tip"><span>${c.ic}</span><div><b>${esc(c.t)}</b><p>${esc(c.d)}</p></div></section>`).join(""):`<section class="h-card"><p class="h-empty">Saisis tes données de la semaine dans ton profil pour recevoir des conseils.</p><button class="h-btn" data-act="shTab" data-t="profilEl">Saisir mes données</button></section>`}
  <section class="h-card"><b>Les repères de ton enseignant</b><ul class="h-rep"><li>Activité : ${fmtHM(P.act.cible)} par semaine (environ ${Math.round(P.act.cible/7)} min par jour)</li><li>Au moins ${P.jours.cible} jours actifs par semaine</li>
    <li><i style="background:${P.couleurs[0]}"></i>Temps assis jusqu'à ${fmtH(P.sed.seuils[0])} par jour, <i style="background:${P.couleurs[1]}"></i>jusqu'à ${fmtH(P.sed.seuils[1])}, <i style="background:${P.couleurs[2]}"></i>au-delà</li>
    <li><i style="background:${P.couleurs[0]}"></i>Écran jusqu'à ${fmtH(P.ecran.seuils[0])} par jour, <i style="background:${P.couleurs[1]}"></i>jusqu'à ${fmtH(P.ecran.seuils[1])}, <i style="background:${P.couleurs[2]}"></i>au-delà</li></ul></section></div>`}
function vActusPage(){return`<div class="shell-home"><div class="row"><button class="h-link" data-act="shTab" data-t="home">← Accueil</button></div><div class="h-sech"><span class="h-ic">📢</span><h2>Actualités</h2></div>
  ${H.actus.map(x=>`<div class="h-row"><span class="hr-ic">${(ACTU_T[x.type]||ACTU_T.info).ic}</span><div><b>${esc(x.titre)}</b><small>${esc(dLong(x.date))} · ${dansJours(x.date)}${x.lieu?` · ${esc(x.lieu)}`:""}</small></div><span class="spacer"></span>${x.inscription&&x.type==="competition"?etInsBtn(x):x.lien?`<a href="${esc(x.lien)}" target="_blank" rel="noopener" aria-label="S'inscrire">S'inscrire ›</a>`:""}</div>`).join("")||'<p class="h-empty">Rien de prévu pour l\'instant.</p>'}</div>`}
/* --- En classe --- */
const CA_FR={CA1:"Réaliser une performance motrice maximale",CA2:"Adapter ses déplacements à des environnements variés",CA3:"Réaliser une prestation corporelle à voir et à apprécier",CA4:"Conduire et maîtriser un affrontement pour gagner",CA5:"Réaliser et orienter son activité physique pour s'entretenir"};
const CA_COL={CA1:"#ef4444",CA2:"#22c55e",CA3:"#a855f7",CA4:"#f97316",CA5:"#0ea5e9","":"#64748b"};
const CA_TAG={CA1:"Repousse tes records !",CA2:"Pars à l'aventure !",CA3:"Exprime-toi et brille !",CA4:"Joue, coopère, gagne !",CA5:"Défie-toi et dépasse tes limites !"};
let ecFold={};
/* 2026.11.28-4 : En classe = 3 onglets : Leçon du jour · Documents du cycle · Leçons passées.
   QCM d'entraînement publiés → Documents du cycle. QCM d'examen ouvert par le prof → message plein écran pour le démarrer (en direct). */
let ecTab="jour",EC={items:{},load:false,qcm:{},rep:{},hide:{},W:null,WK:""};
const EC_IC=t=>t==="carnet"?IC.kettle:t==="outil"?IC.tool:t==="qcm"?"📝":IC.certif;
function ecReset(){EC.items={};EC.load=false;EC.qcm={};EC.rep={};EVA.ae={}}
// QCM d'examen ouverts aujourd'hui (mode lu dans qcms/{id}) et pas encore faits par l'élève
async function ecExamLoad(cl){const sj=cl&&cl.seanceJour;if(!sj||sj.date!==today())return;const ids=(sj.qcms||[]).filter(id=>!(id in EC.qcm));
  await Promise.all(ids.map(async id=>{try{const q=await fb.getQcm(id);EC.qcm[id]=q?qNorm(q):null;if(q&&EC.qcm[id].mode==="examen"&&!VUE)EC.rep[id]=await fb.getQcmRep(id+"__"+me.uid).catch(()=>null)}catch(e){console.warn(e);EC.qcm[id]=null}}))}
function ecExams(){const sj=eleveClasse&&eleveClasse.seanceJour;if(!sj||sj.date!==today())return[];
  return(sj.qcms||[]).filter(id=>EC.qcm[id]&&EC.qcm[id].mode==="examen").map(id=>{const it=(sj.items||[]).find(x=>x.id===id)||{};return{id,titre:EC.qcm[id].titre||it.titre||"QCM",d:it.d||sj.dossierId,fait:!!(EC.rep[id]||qRepsDos[id])}})}
function ecWatch(){if(!me||me.role!=="eleve"||!me.classeId||!fb.watchClasse)return;const k=me.uid+"|"+me.classeId;if(EC.W&&EC.WK===k)return;if(EC.W){try{EC.W()}catch(e){}}EC.WK=k;
  EC.W=fb.watchClasse(me.classeId,async cl=>{if(!cl||EC.WK!==me.uid+"|"+me.classeId)return;const av=JSON.stringify([eleveClasse&&eleveClasse.seanceJour,eleveClasse&&eleveClasse.qcmsPub,eleveClasse&&eleveClasse.seancesPassees]);
    eleveClasse=cl;pauseApply(cl);await ecExamLoad(cl);if(JSON.stringify([cl.seanceJour,cl.qcmsPub,cl.seancesPassees])===av)return;
    if(ecTab==="docs"&&actsDossiers)ecDocsLoad(true);if(route.name==="enclasse")rerenderKeep()})}
function ecUnwatch(){if(EC.W){try{EC.W()}catch(e){}}EC.W=null;EC.WK="";pauseApply(null)}
async function ecDocsLoad(force){if(EC.load&&!force)return;EC.load=true;const ds=actsDossiers||[];
  try{await Promise.all(ds.map(async d=>{const its=await itemsOf(d,me.profId);const qq=its.filter(x=>x.t==="qcm"&&!VUE&&!(x.id in qRepsDos));
      const rs=await Promise.all(qq.map(x=>fb.getQcmRep(x.id+"__"+me.uid).catch(()=>null)));qq.forEach((x,k)=>{if(rs[k])qRepsDos[x.id]=rs[k]});EC.items[d.id]=its}))}
  catch(e){console.warn(e)}if(route.name==="enclasse")rerenderKeep()}
// Une ligne de document (Documents du cycle / Leçons passées) : ouvre l'activité puis le document
function ecDocRow(did,x,opt){opt=opt||{};let st=x.t==="carnet"?"Carnet":x.t==="outil"?"Outil":x.t==="qcm"?"QCM":"Fiche",go_="Ouvrir",dis=false;
  if(x.t==="qcm"){const r=qRepsDos[x.id],EX=x.q&&qNorm(x.q).mode==="examen";st=`QCM ${EX?"· examen":"· entraînement"}${r?(EX?" · fait ✓":` · fait ${r.essais||1} fois`):""}`;go_=r?(EX?"Voir":"Refaire"):"Faire"}
  if(x.t==="outil"&&(x.kind==="feuille"||x.kind==="co")){const ss=(eleveSessions||[]).find(z=>z.outilId===x.id&&z.active&&!z.libre);if(!ss){st="Pas de séance ouverte";dis=true}}
  return`<div class="dl-it ec-dl ${x.t==="carnet"?"carnet":x.t==="outil"?"outil":"fiche"}"><span class="dl-ic">${EC_IC(x.t)}</span><div class="dl-t"><b>${esc(x.titre||"Document")}</b><small>${IC.folder}${esc(st)}</small></div><button class="dl-go" data-act="sjOpen" data-d="${did}" data-id="${x.id}" data-t="${x.t}" ${dis?'aria-disabled="true"':""}>${go_} ${IC.arrow}</button></div>`}
function vEcJour(){const sj=eleveClasse&&eleveClasse.seanceJour,isToday=sj&&sj.date===today(),sess=(eleveSessions||[]).filter(s=>s.active);
  const cl=(coachings||[]).slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
  const docs=isToday?(sj.items||[]):[],feuilles=sess.filter(s=>s.kind==="feuille"&&(s.libre||!(isToday&&(sj.items||[]).some(i=>i.id===s.outilId)))),exs=ecExams();
  return`${exs.filter(x=>!x.fait).map(x=>`<button class="ec-exbar" data-act="ecExam" data-id="${x.id}"><span>📝</span><div><b>Examen ouvert : ${esc(x.titre)}</b><small>Touche ici pour commencer</small></div><span class="h2-chev">${IC.chev}</span></button>`).join("")}
  <section class="ec-today"><div class="ec-tag"><span class="ec-tagic">${IC.cal}</span>Leçon du jour</div>
    <div class="ec-tbody"><span class="ec-run" aria-hidden="true">${IC.runner}</span><span class="ec-chev" aria-hidden="true">›</span><div>
    ${isToday||feuilles.length?`${isToday?`<b>${esc(sj.titre||"Séance du jour")}</b>`:`<b>Feuille de match ouverte</b>`}
      <div class="ec-docs">${docs.map(it=>{const ex=exs.find(z=>z.id===it.id);return`<button data-act="${ex&&!ex.fait?"ecExam":"sjOpen"}" data-d="${it.d||sj.dossierId}" data-id="${it.id}" data-t="${it.t}"><span>${EC_IC(it.t)}</span>${esc(it.titre||"Document")}${ex?(ex.fait?" · fait ✓":" · examen"):""}</button>`}).join("")}${feuilles.map(s=>`<button data-act="sjFeuille" data-id="${s.id}"><span>${IC.trophy}</span>${esc(s.titre||"Feuille de match")}${(s.poules||[]).some(p=>p.joueurs.includes(me.uid))?" · tu joues":""}</button>`).join("")}</div>
      ${isToday&&!docs.length&&!feuilles.length?`<small>Ton enseignant n'a pas encore déposé de document pour cette séance.</small>`:""}`
    :`<b>Pas de leçon programmée aujourd'hui.</b><small>Retrouve tes documents dans « Documents du cycle ».</small>`}</div></div><i class="ec-sw pink" aria-hidden="true"></i></section>
  ${cl.length?`<div class="ec-sub"><h2>Séances à coacher</h2><span class="spacer"></span><button class="h2-link" data-act="refreshCoach">Actualiser</button></div>${cl.map(c=>`<button class="ec-row" data-act="openCoach" data-id="${c.id}"><span class="ec-rowic">📣</span><div><b>${esc(nomL(c.eleveLogin))}</b><small>${fmtDate(c.date)}</small></div><span class="spacer"></span><span class="h2-chev">${IC.chev}</span></button>`).join("")}`:""}
`}
/* 2026.11.28-8 : plus de bloc « Outils » généraux dans Leçon du jour : seuls les outils mis dans la séance par l'enseignant
   y apparaissent (documents de la leçon), pour que les scores s'enregistrent dans la bonne activité. */
function vEcDocs(){const ds=actsDossiers||[],groups={};ds.forEach(d=>{const k=CA_FR[d.ca]?d.ca:"";(groups[k]=groups[k]||[]).push(d)});if(!EC.load)setTimeout(()=>ecDocsLoad(),0);
  const visible=x=>x.t==="fiche"||(x.t==="qcm"?(VUE&&qNorm(x.q).mode!=="examen")||(qNorm(x.q).mode!=="examen"&&qOuvertPour(eleveClasse,x.id))||qRepsDos[x.id]:x.pub);
  if(!ds.length)return`<section class="ec-empty">Ton enseignant n'a pas encore ouvert d'activité pour ta classe.</section>`;
  return Object.keys(CA_FR).concat([""]).filter(k=>groups[k]).map(k=>`<button class="ec-ca" data-act="ecFold" data-k="${k}" aria-expanded="${!ecFold[k]}" style="--c:${CA_COL[k]}"><span class="ec-cab">${k||"+"}</span><span class="ec-cat">${esc(CA_FR[k]||"Autres activités")}</span><span class="ec-cach">${IC.chev}</span></button>
    ${ecFold[k]?"":groups[k].map(d=>{const its=EC.items[d.id];return`<button class="ec-act" data-act="openDossier" data-id="${d.id}" style="--c:${CA_COL[k]}"><img class="ec-actimg" src="gym.jpg?v=2026.12.07-13" alt=""><span class="ec-actic">${IC.dumbbell}</span><span class="ec-chev sm" aria-hidden="true">›</span><span class="ec-actt"><b>${esc(d.titre)}</b><span>Mes résultats ›</span></span></button>
      <div class="ec-dls">${its?(its.filter(visible).map(x=>ecDocRow(d.id,x)).join("")||`<p class="ec-none">Aucun document pour l'instant.</p>`):`<p class="ec-none">Chargement des documents…</p>`}</div>`}).join("")}`).join("")}
function ecPassees(){const cl=eleveClasse||{},t=today(),L=(cl.seancesPassees||[]).filter(x=>x&&x.date&&x.date<t).slice();
  const sj=cl.seanceJour;if(sj&&sj.date&&sj.date<t&&!L.some(x=>x.date===sj.date))L.push(sj);return L.sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
function vEcPassees(){const L=ecPassees();if(!L.length)return`<section class="ec-empty">Pas encore de leçon passée : les leçons de ton enseignant s'afficheront ici, avec leurs documents.</section>`;
  return L.map(x=>{const its=(x.items||[]).filter(i=>i.t!=="qcm");return`<section class="ec-past"><div class="ec-pd"><span class="ec-tagic">${IC.cal}</span><div><b>${esc(x.titre||"Leçon")}</b><small>${esc(dLong(x.date))}</small></div></div>
    ${its.length?`<div class="ec-docs">${its.map(it=>`<button data-act="sjOpen" data-d="${it.d||x.dossierId}" data-id="${it.id}" data-t="${it.t}"><span>${EC_IC(it.t)}</span>${esc(it.titre||"Document")}</button>`).join("")}</div>`:`<small class="ec-none">Pas de document.</small>`}</section>`}).join("")}
function vEcExamPlein(){if(route.name!=="enclasse")return"";const x=ecExams().find(z=>!z.fait&&!EC.hide[z.id]);if(!x)return"";
  return`<div class="ec-exfull" role="dialog" aria-modal="true" aria-labelledby="ecx-t"><div class="ec-exbox"><div class="ec-exic">📝</div><span class="ec-exk">Examen</span><h2 id="ecx-t">${esc(x.titre)}</h2>
    <p>Ton enseignant vient d'ouvrir ce QCM. Tu ne peux le faire <b>qu'une seule fois</b>.</p>
    <p class="ec-exr">Une fois commencé, <b>reste sur la page</b> jusqu'à « Valider » : pas d'autre application, pas de retour en arrière, ne verrouille pas l'écran. Sinon ton enseignant reçoit une alerte et ton QCM est bloqué.</p>
    <button class="ec-exgo" data-act="ecExamGo" data-id="${x.id}">Commencer l'examen</button><button class="ec-exlater" data-act="ecExamLater" data-id="${x.id}">Plus tard</button></div></div>`}
function vEnClasse(){sessWatchEleve();ecWatch();const t=["jour","docs","passees","eval"].includes(ecTab)?ecTab:"jour";
  return`<div class="shell-home ec">${vVueBanner()}
  <div class="ec-h"><span class="ec-hic">${IC.people}</span><div><h1>En classe</h1><p>Ta classe, tes défis, vos activités !</p></div><span class="ec-crown" aria-hidden="true">${IC.crown}</span><i class="ec-sw" aria-hidden="true"></i></div>
  <div class="dos-seg ec-seg" role="tablist">${[["jour",IC.cal,"Leçon du jour"],["docs",IC.folder,"Documents du cycle"],["passees",IC.bars,"Leçons passées"],["eval",IC.target,"Mon évaluation"]].map(([k,ic,l])=>`<button role="tab" data-act="ecTab" data-t="${k}" aria-selected="${t===k}"><span>${ic}</span>${l}</button>`).join("")}</div>
  ${t==="docs"?vEcDocs():t==="passees"?vEcPassees():t==="eval"?vEcEval():vEcJour()}${vEcExamPlein()}</div>`}
/* 2026.11.30-15 : 4e onglet « Mon évaluation » : par activité, le référentiel (fiches dont le titre contient « référentiel »)
   et l'autoévaluation sur le cycle (degrés AFL1/AFL2/AFL3 des feuilles de match notées /20). Modifiable à tout moment ;
   stockée dans autoevals/{outilId__uid}, relue par chaque feuille quand l'élève touche « Voir ma note ».
   Les autoévaluations de séance des carnets restent dans les carnets. */
let EVA={ae:{},busy:false,focus:""};
const evOutils=its=>(its||[]).filter(x=>x.t==="outil"&&x.kind==="feuille"&&x.note&&x.note.on!==false);
const evRefs=its=>(its||[]).filter(x=>x.t==="fiche"&&/r[ée]f[ée]rentiel/i.test(x.titre||""));
async function evLoad(){if(EVA.busy)return;EVA.busy=true;
  try{if(!EC.load)await ecDocsLoad();const ids=Object.values(EC.items).flatMap(evOutils).map(x=>x.id).filter(id=>!(id in EVA.ae));
    await Promise.all(ids.map(async id=>{EVA.ae[id]=VUE?{}:(await fb.getAutoeval(id+"__"+me.uid).catch(e=>{console.warn(e);return null}))||{}}))}
  finally{EVA.busy=false}if(route.name==="enclasse"&&ecTab==="eval")rerenderKeep()}
function evBloc(N,ae,k,oid,did){const sur=k==="afl1"?fnMax1(N):N[k].sur,mien=+ae[k]||0,pr=ae.prof&&+ae.prof[k];
  return`<div class="fn-afl"><div class="sec-h"><h3 style="flex:1">${FN_AFL[k]}${k==="afl1"?" · degré de maîtrise":""}</h3><span class="chip">sur ${fmtN(sur)}</span></div>
    ${k==="afl1"?`<p class="hint" style="margin:0">Ta note d'AFL1 croise tes points sur la feuille de match (points marqués + bonus) et ton degré de maîtrise.</p>`:""}
    <div class="fn-degs">${N[k].degres.map((t,i)=>`<button class="fn-deg${mien===i+1?" on":""}" data-fn="evdeg" data-o="${oid}" data-dos="${did}" data-k="${k}" data-d="${i+1}" aria-pressed="${mien===i+1}"><b>Degré ${i+1}${pr===i+1?" · 👩‍🏫 ton prof":""}</b><span>${esc(t)}</span></button>`).join("")}</div></div>`}
function evOutilHTML(d,x,plusieurs){const N=fnNorm(x.note),ae=EVA.ae[x.id],Q2=fnSrc2(N,EC.items[d.id])==="qcm";if(!ae)return`<p class="hint" style="margin:0">Chargement de ton autoévaluation…</p>`;
  return`<div class="stack" style="gap:12px">${plusieurs?`<h3 style="margin:0">🏆 ${esc(x.titre||"Feuille de match")}</h3>`:""}
    <details class="ev-bar"><summary><b>📊 Barème AFL1</b> <span class="hint">· points × degré de maîtrise</span></summary>${fnGrilleHTML(N,{r:-1,d1:{d:+ae.afl1||0}})}</details>
    ${["afl1","afl2","afl3"].map(k=>k==="afl2"&&Q2?`<div class="fn-afl"><div class="sec-h"><h3 style="flex:1">${FN_AFL.afl2}</h3><span class="chip">sur ${fmtN(N.afl2.sur)}</span></div><p class="hint" style="margin:0">📝 Ta note d'AFL2 viendra du QCM d'examen : pas d'autoévaluation ici.</p></div>`:evBloc(N,ae,k,x.id,d.id)).join("")}
    <p class="hint" style="margin:0">Tu peux changer tes degrés à tout moment. Ta note se calcule sur chaque feuille de match : ouvre la feuille et touche « 👁️ Voir ma note ». Si ton prof choisit un degré, c'est le sien qui compte.</p></div>`}
function vEcEval(){const ds=actsDossiers||[];if(!EC.load)setTimeout(()=>ecDocsLoad(),0);
  if(!EVA.busy&&ds.some(d=>evOutils(EC.items[d.id]).some(x=>!(x.id in EVA.ae))))setTimeout(evLoad,0);
  if(EVA.focus)setTimeout(()=>{const el=document.getElementById("ev-"+EVA.focus);if(el){el.scrollIntoView({block:"start",behavior:"smooth"});EVA.focus=""}},80);
  if(!ds.length)return`<section class="ec-empty">Ton enseignant n'a pas encore ouvert d'activité pour ta classe.</section>`;
  const blocs=ds.map(d=>{const its=EC.items[d.id];if(!its)return`<section class="card"><b>${esc(d.titre)}</b><p class="hint" style="margin:6px 0 0">Chargement…</p></section>`;
    const os=evOutils(its),rf=evRefs(its);if(!os.length&&!rf.length)return"";
    return`<section class="card stack" id="ev-${d.id}" style="gap:14px;scroll-margin-top:12px"><h2 style="margin:0">${esc(d.titre)}</h2>
      ${rf.length?`<div class="stack" style="gap:6px"><h3 style="margin:0">📘 Référentiel</h3>${rf.map(x=>`<button class="btn" style="justify-content:space-between" data-act="sjOpen" data-d="${d.id}" data-id="${x.id}" data-t="fiche"><span>${esc(x.titre)}</span><span>Ouvrir ›</span></button>`).join("")}</div>`:""}
      ${os.length?`<h3 style="margin:0">✍️ Mon autoévaluation sur le cycle</h3>${os.map(x=>evOutilHTML(d,x,os.length>1)).join("")}`:""}</section>`}).join("");
  return blocs||`<section class="ec-empty">Rien à évaluer pour l'instant : ton enseignant ajoutera ici le référentiel et ton autoévaluation sur le cycle.</section>`}
async function evSetDeg(oid,did,k,d){const ae=EVA.ae[oid]=EVA.ae[oid]||{},avant=ae[k];ae[k]=d;if(FE&&FE.S&&FE.S.outilId===oid)FE.ae=ae;rerenderKeep();
  if(VUE){if(!EVA.vueToast){EVA.vueToast=1;toast("Vue élève : tes choix s'affichent mais ne sont pas enregistrés")}return}
  try{await fb.setAutoeval(oid+"__"+me.uid,{eleveUid:me.uid,profId:me.profId,classeId:me.classeId,outilId:oid,dossierId:did,[k]:d})}
  catch(e){console.warn("autoeval",e);if(avant==null)delete ae[k];else ae[k]=avant;rerenderKeep();toast("Ton choix n'a pas pu être enregistré : "+authMsg(e))}}
async function ecExamStart(id){const x=ecExams().find(z=>z.id===id);if(!x)return;await openDossier(x.d);if(route.name!=="dossier")return;openQcmEleve(id,"enclasse",{start:true})}
/* 2026.11.28-4 : historique des leçons (onglet « Leçons passées » des élèves) : 40 dernières, une par jour, sans les QCM */
function sjHist(cl,sj){let L=(cl.seancesPassees||[]).filter(x=>x&&x.date!==sj.date);const old=cl.seanceJour;
  if(old&&old.date&&old.date!==sj.date&&!L.some(x=>x.date===old.date))L.push(old);
  L.push(sj);return L.map(x=>({date:x.date,dossierId:x.dossierId||"",titre:x.titre||"",items:(x.items||[]).filter(i=>i.t!=="qcm").map(i=>({id:i.id,t:i.t,titre:i.titre||"",...(i.d?{d:i.d}:{}),...(i.kind?{kind:i.kind}:{})}))}))
    .sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,40)}
async function sjOpen(did,id,t){await openDossier(did);if(route.name!=="dossier")return;const x=dossierItems.find(y=>y.id===id);if(!x){toast("Document introuvable");return}
  if(t==="carnet"){openCarnetEleve(id);return}if(t==="fiche"){showFiche(id);return}if(t==="qcm"){openQcmEleve(id,"enclasse");return}ouvrirOutilEleve(x)}
/* --- Profil élève --- */
function vProfilEl(){const a=H.ac&&H.ac.semaine===semaineId()?H.ac:{};const hm=m=>m?`${Math.floor(m/60)}:${String(Math.round(m%60)).padStart(2,"0")}`:"";
  return`<div class="shell-home"><section class="h-hero small"><div class="h-stripes" aria-hidden="true"></div><div><div class="h-date">MON PROFIL</div><h1><span>${esc(me.pseudo||me.login)}</span></h1><p>${esc(me.login)}</p></div>${avatarHTML()}</section>
  <section class="h-card stack" style="gap:10px"><b>Mon avatar</b><div class="av-pick">${AVATARS.map(x=>`<button data-act="avPick" data-v="${x}" aria-pressed="${(me.avatar||AVATARS[0])===x}" aria-label="Avatar ${x}">${x}</button>`).join("")}</div></section>
  <section class="h-card stack light-in" style="gap:10px"><b>Mon activité cette semaine</b><p class="hint" style="margin:0;color:#94a3b8">Bientôt récupérée automatiquement depuis l'app Santé de ton téléphone. En attendant, saisis-la toi-même.</p>
    <div class="grid2"><label class="f">Temps d'activité (h:min)<input id="ac-min" inputmode="numeric" placeholder="ex. 5:12" value="${hm(+a.min||0)}"></label><label class="f">Jours actifs (0 à 7)<input id="ac-j" inputmode="numeric" value="${a.jours??""}"></label></div>
    <div class="grid2"><label class="f">Temps assis par jour (h:min)<input id="ac-sed" inputmode="numeric" placeholder="ex. 4:10" value="${a.sed!=null?hm(a.sed*60):""}"></label><label class="f">Temps d'écran par jour (h:min)<input id="ac-ecr" inputmode="numeric" placeholder="ex. 3:00" value="${a.ecran!=null?hm(a.ecran*60):""}"></label></div>
    <div class="err" id="ac-err"></div><button class="h-btn" data-act="acSave">Enregistrer</button></section>
  <section class="h-card stack light-in" style="gap:10px"><b>Mon mot de passe</b><p class="hint" style="margin:0;color:#94a3b8">Choisis un mot de passe facile à retenir. Ton mot de passe de départ (celui donné par ton professeur) marchera toujours, même si tu oublies le nouveau.</p>
    <div class="grid2"><label class="f">Nouveau mot de passe<input id="pw-1" type="password" autocomplete="new-password"></label><label class="f">Confirmer<input id="pw-2" type="password" autocomplete="new-password"></label></div>
    <div class="err" id="pw-err"></div><button class="h-btn" data-act="pwSave">Enregistrer le mot de passe</button></section>
  <section class="h-card"><div class="row"><div><b>${esc(me.login)}</b><small style="display:block;color:#94a3b8">Identifiant de connexion</small></div><span class="spacer"></span><button class="h-btn ghost" data-nav="logout">Déconnexion</button></div></section></div>`}
async function savePwdEleve(){if(apercuBloque())return;const a=$("#pw-1").value,b=$("#pw-2").value,err=$("#pw-err");err.textContent="";
  if(String(a).length<4){err.textContent="4 caractères minimum.";return}if(a!==b){err.textContent="Les deux mots de passe sont différents.";return}
  try{const init=await eleveInitPwd(me);if(!init)throw{code:"no-init"};if(a===init)await fb.deleteAlias(me.login).catch(()=>{});else await fb.setAlias(me.login,{uid:me.uid,...await aliasSeal(init,a),t:Date.now()});
    $("#pw-1").value="";$("#pw-2").value="";toast("Mot de passe enregistré. Ton mot de passe de départ marche toujours.")}
  catch(x){err.textContent=x&&x.code==="no-init"?"Impossible de lire ton mot de passe de départ : demande à ton professeur.":authMsg(x)}}
const parseHM=v=>{v=String(v||"").trim().replace("h",":").replace(",",".");if(!v)return null;if(v.includes(":")){const[h,m]=v.split(":");return(parseInt(h)||0)*60+(parseInt(m)||0)}const n=parseFloat(v);return isFinite(n)?(n<=24?n*60:n):null};
async function saveActivite(){if(apercuBloque())return;const err=$("#ac-err");err.textContent="";const min=parseHM($("#ac-min").value),j=parseInt($("#ac-j").value),sed=parseHM($("#ac-sed").value),ecr=parseHM($("#ac-ecr").value);
  if(min==null||isNaN(j)||sed==null||ecr==null){err.textContent="Remplis les 4 cases (ex. 5:12, 4, 4:10, 3:00).";return}
  if(j<0||j>7||sed>24*60||ecr>24*60){err.textContent="Vérifie tes valeurs.";return}
  const d={profId:me.profId,classeId:me.classeId,semaine:semaineId(),min,jours:j,sed:Math.round(sed/60*100)/100,ecran:Math.round(ecr/60*100)/100,defis:(H.ac&&H.ac.defis)||{},maj:new Date().toISOString()};
  try{await fb.setActivite(me.uid,d);H.ac=d;toast("Activité enregistrée");shTab("home")}catch(e){err.textContent=authMsg(e)}}
async function toggleDefi(id){if(apercuBloque())return;const d=defisH().find(x=>x.id===id);if(!d)return;const sem=semaineId(),k=sem+":"+id,a=H.ac||{profId:me.profId,classeId:me.classeId,semaine:"",min:0,jours:0,sed:0,ecran:0,defis:{}};
  const was=defiFait(a,d),m={...(a.defis||{})};if(id==="d0")delete m[sem];m[k]=!was;a.defis=m;
  try{await fb.setActivite(me.uid,{...a,profId:me.profId,classeId:me.classeId});H.ac=a;if(!was)toast("Bravo, défi relevé ! 💪");rerenderKeep()}catch(e){toast(authMsg(e))}}
async function savePseudoAvatar(av){if(apercuBloque())return;try{await fb.updateLogin(me.login,{avatar:av});me.avatar=av;rerenderKeep()}catch(e){toast(authMsg(e))}}
function shTab(t){if(t==="enclasse"){openActs();return}go(t)}
/* --- Prof : réglages de l'accueil élèves --- */
let PA=null;
async function openProfAccueil(){RETRY=()=>openProfAccueil();go("loading");try{await loadClasses();const[pc,actus]=await Promise.all([fb.getProfCfg(me.uid).catch(()=>null),fb.listActus(me.uid).catch(()=>[])]);
  await etLoad();let edefis=[],etActus=[];if(ET.etab){[edefis,etActus]=await Promise.all([fb.listEtabDefis(ET.etab.id).catch(()=>[]),fb.listActusEtab(ET.etab.id).catch(()=>[])])}
  PA={pc:normPC(pc),actus:actus.sort((a,b)=>String(a.date).localeCompare(String(b.date))),edit:null,edefis,etActus:etActus.filter(x=>x.profId!==me.uid).sort((a,b)=>String(a.date).localeCompare(String(b.date)))};go("profAccueil")}catch(e){go("error",{msg:authMsg(e)})}}
function vProfAccueil(){const P=PA.pc,sem=semaineId();const num=(k,v,l,at="")=>`<label class="f">${l}<input data-pa="${k}" inputmode="decimal" value="${v}" ${at}></label>`;
  return`<div class="stack"><h2>Accueil des élèves</h2><p class="hint" style="margin:-6px 0 0">Ce que vos élèves voient en ouvrant l'appli : leur score d'activité physique, vos actualités et les défis de la semaine.</p>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>Barème du score d'activité (/100)</h3></div>
    <p class="hint" style="margin:0">Chaque partie rapporte ses points en entier quand l'objectif est atteint. Le total est ramené sur 100.</p>
    <div class="grid2">${num("act.cible",P.act.cible,"Activité visée (min / semaine)")}${num("act.pts",P.act.pts,"Points")}</div>
    <div class="grid2">${num("jours.cible",P.jours.cible,"Jours actifs visés / semaine")}${num("jours.pts",P.jours.pts,"Points")}</div>
    <div class="grid3">${num("sed.seuils.0",P.sed.seuils[0],"Temps assis : vert jusqu'à (h/j)")}${num("sed.seuils.1",P.sed.seuils[1],"orange jusqu'à (h/j)")}${num("sed.pts",P.sed.pts,"Points")}</div>
    <div class="grid3">${num("ecran.seuils.0",P.ecran.seuils[0],"Écran : vert jusqu'à (h/j)")}${num("ecran.seuils.1",P.ecran.seuils[1],"orange jusqu'à (h/j)")}${num("ecran.pts",P.ecran.pts,"Points")}</div>
    <p class="hint" style="margin:0">Temps assis et écran : tous les points dans le vert, la moitié dans l'orange, aucun au-delà.</p>
    <div class="grid2">${num("niveaux.0",P.niveaux[0],"« Bon niveau » à partir de")}${num("niveaux.1",P.niveaux[1],"« Dans la moyenne » à partir de")}</div>
    ${num("objectifJours",P.objectifJours,"Objectif de la semaine : bouger … jours",'style="max-width:120px"')}
    <div class="f"><span class="mlab">Couleurs d'affichage (temps assis, écran, niveaux)</span><div class="row">${["Bien","Moyen","À améliorer"].map((l,i)=>`<label class="colp"><input type="color" data-pa="couleurs.${i}" value="${P.couleurs[i]}"> ${l}</label>`).join("")}</div></div>
    <button class="btn primary" data-act="paSave" style="justify-self:start">Enregistrer le barème</button></section>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>🔥 Défis de la semaine</h3><span class="spacer"></span><span class="hint">${(()=>{const n=defisSem(P).length;return n?`${n} en cours`:"Aucun défi cette semaine"})()}</span></div>
    <p class="hint" style="margin:0">Ajoutez autant de défis que vous voulez : les élèves les font défiler sur leur accueil et les cochent un par un.</p>
    ${P.defis.length?`<div class="list-s">${P.defis.slice().sort((x,y)=>(y.semaine===sem)-(x.semaine===sem)).map(d=>`<div class="s-item" style="cursor:default"><div><strong>🔥 ${esc(d.valeur)}</strong> ${esc(d.texte)}<div class="hint">${!d.semaine||d.semaine===sem?"Cette semaine":`Semaine ${esc(d.semaine.split("-S")[1]||d.semaine)} · terminé`}</div></div><div class="row" style="gap:6px;flex-wrap:nowrap">${d.semaine&&d.semaine!==sem?`<button class="btn ghost small" data-act="paDefiRel" data-id="${d.id}">Relancer</button>`:""}<button class="btn ghost small danger" data-act="paDefiDel" data-id="${d.id}" aria-label="Supprimer">✕</button></div></div>`).join("")}</div>`:""}
    <div class="grid2" style="border-top:1px solid var(--line);padding-top:10px"><label class="f">Objectif<input id="df-v" maxlength="20" placeholder="ex. 5 min"></label><label class="f">Défi<input id="df-t" maxlength="60" placeholder="ex. de gainage cumulé"></label></div>
    <button class="btn primary" data-act="paDefiAdd" style="justify-self:start">＋ Ajouter ce défi cette semaine</button></section>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>📢 Actualités</h3><span class="hint">Compétitions, AS, informations</span></div>
    ${PA.actus.length?`<div class="list-s">${PA.actus.map(x=>`<div class="s-item" style="cursor:default${PA.edit===x.id?";outline:2px solid var(--accent)":""}"><div><strong>${(ACTU_T[x.type]||ACTU_T.info).ic} ${esc(x.titre)}</strong><div class="hint">${esc(dLong(x.date))}${x.lieu?" · "+esc(x.lieu):""} · ${x.portee==="etab"?"🏫 tout l'établissement":(x.classes||[]).length?esc(classes.filter(c=>x.classes.includes(c.id)).map(c=>c.nom).join(", ")):"toutes mes classes"}${x.inscription&&x.type==="competition"?" · inscriptions dans l'appli":""}${String(x.date)<today()?" · passée":""}</div></div><div class="row" style="gap:6px;flex-wrap:nowrap">${x.inscription&&x.type==="competition"?`<button class="btn ghost small" data-et="etInscrits" data-id="${x.id}">👥 Inscrits</button>`:""}<button class="btn ghost small" data-act="paEditActu" data-id="${x.id}" aria-label="Modifier">✎</button><button class="btn ghost small danger" data-act="paDelActu" data-id="${x.id}" aria-label="Supprimer">✕</button></div></div>`).join("")}</div>`:'<p class="hint" style="margin:0">Aucune actualité.</p>'}
    ${(()=>{const E=PA.edit&&PA.actus.find(x=>x.id===PA.edit)||null,v=k=>esc(E&&E[k]||"");return`<form class="stack" id="actu-form" style="gap:8px;border-top:1px solid var(--line);padding-top:10px">
      <strong>${E?"Modifier l'actualité":PA.actus.length?"Ajouter une autre actualité":"Nouvelle actualité"}</strong>
      <div class="grid2"><label class="f">Type<select id="au-type">${[["competition","🏆 Compétition"],["as","🏅 Activité AS"],["info","📣 Information"]].map(([k,l])=>`<option value="${k}" ${E&&E.type===k?"selected":""}>${l}</option>`).join("")}</select></label><label class="f">Date<input type="date" id="au-date" value="${E?v("date"):today()}" required></label></div>
      <label class="f">Titre<input id="au-t" maxlength="60" required placeholder="ex. Cross académique UNSS" value="${v("titre")}"></label>
      <div class="grid2"><label class="f">Lieu (facultatif)<input id="au-lieu" maxlength="60" value="${v("lieu")}"></label><label class="f">Lien d'inscription (facultatif)<input id="au-lien" type="url" placeholder="https://…" value="${v("lien")}"></label></div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="au-ins" ${!E||E.inscription?"checked":""} style="width:20px;height:20px"> Inscriptions dans l'appli (bouton « Je m'inscris » pour une compétition)</label>
      ${ET.etab?`<label class="f">Pour qui ?<select id="au-portee"><option value="classes" ${E&&E.portee==="etab"?"":"selected"}>Mes classes</option><option value="etab" ${E&&E.portee==="etab"?"selected":""}>🏫 Tout l'établissement (${esc(ET.etab.nom)})</option></select></label>`:""}
      <div class="f"><span class="mlab">Classes</span><div class="mchecks">${classes.map(c=>`<label><input type="checkbox" class="au-cls" value="${c.id}" ${E&&(E.classes||[]).includes(c.id)?"checked":""}> ${esc(c.nom)}</label>`).join("")}</div><span class="hint">Aucune cochée = toutes vos classes${ET.etab?" (ignoré pour « tout l'établissement »)":""}.</span></div>
      <div class="row"><button class="btn primary" type="submit">${E?"Enregistrer les modifications":"＋ Publier l'actualité"}</button>${E?`<button class="btn ghost" type="button" data-act="paCancelActu">Annuler</button>`:""}</div></form>`})()}</section>${vEtabAccueil()}</div>`}
async function paDefi(a,id){const P=PA.pc,sem=semaineId();let L=P.defis.slice();
  if(a==="paDefiAdd"){const v=($("#df-v")||{}).value||"",t=($("#df-t")||{}).value||"";if(!v.trim()&&!t.trim()){toast("Indiquez l'objectif du défi");return}
    L.push({id:Date.now().toString(36),valeur:v.trim().slice(0,20),texte:t.trim().slice(0,60),semaine:sem})}
  else if(a==="paDefiDel")L=L.filter(d=>d.id!==id);
  else L=L.map(d=>d.id===id?{...d,semaine:sem}:d);
  const pc={...P,defis:L};try{await fb.setProfCfg(me.uid,pc);PA.pc=normPC(pc);toast(a==="paDefiAdd"?"Défi ajouté — vous pouvez en ajouter un autre":a==="paDefiDel"?"Défi supprimé":"Défi relancé cette semaine");rerenderKeep()}catch(x){toast(authMsg(x))}}
function paField(k,v){const o=clone(PA.pc);setPath(o,k,v);PA.pc=normPC(o)}
/* --- Prof : séance du jour d'une classe --- */
/* 2026.11.29-1 : séance programmée à une date (classes.seancesProg[date]) : le jour venu, le premier appareil de la classe
   (élève ou prof) qui lit la classe la recopie dans seanceJour (sjPromote, branché sur fb.getClasse / watchClasse). */
function sjProgClean(pr){const t=today(),o={};Object.entries(pr||{}).forEach(([d,P])=>{if(P&&d>=t)o[d]=P});return o}
const sjBornes=d=>({debut:new Date(d+"T00:00:00").getTime(),fin:new Date(d+"T23:59:59").getTime()});
async function sjProgSave(DT,did,dd,ids){
  const items=dd.all.filter(x=>ids.includes(x.id)).map(x=>({id:x.id,t:x.t,titre:x.titre,...(x.kind?{kind:x.kind}:{})}));
  const P={date:DT,dossierId:did,titre:dd.d.titre,items,qcms:items.filter(x=>x.t==="qcm").map(x=>x.id),carnets:items.filter(x=>x.t==="carnet").map(x=>x.id),...sjBornes(DT)};
  const old=(classe.seancesProg||{})[DT];if(old&&old.versions&&old.dossierId===did)P.versions=old.versions;try{await verRepartir(P,dd)}catch(x){console.warn(x)}
  const pub0=classe.qcmsPub||[],add=dd.all.filter(x=>x.t==="qcm"&&ids.includes(x.id)&&x.q&&qNorm(x.q).mode!=="examen").map(x=>x.id).filter(x=>!pub0.includes(x));if(add.length)P.pubAdd=add;
  const pr=sjProgClean(classe.seancesProg);pr[DT]=P;
  try{await fb.updateClasse(classe.id,{seancesProg:pr});classe.seancesProg=pr;toast(`Séance programmée : les élèves la verront le ${fmtDate(DT)}`);rerenderKeep()}catch(x){toast(authMsg(x))}}
function sjPromote(cl){if(!cl||!cl.seancesProg)return cl;const t=today(),P=cl.seancesProg[t];if(!P||(cl.seanceJour&&cl.seanceJour.date===t))return cl;
  const n=Date.now();if(n<(P.debut||0)||n>=(P.fin||0))return cl;
  const patch={seanceJour:P,seancesPassees:sjHist(cl,P)},pub0=cl.qcmsPub||[],add=P.pubAdd||[];if(add.some(x=>!pub0.includes(x)))patch.qcmsPub=pub0.concat(add);
  Object.assign(cl,clone(patch));
  const k=cl.id+"|"+t;if(!VUE&&me&&(me.role==="eleve"?me.classeId===cl.id:cl.profId===me.uid)&&!sjPromote.f[k]){sjPromote.f[k]=1;fb.updateClasse(cl.id,patch).catch(e=>{console.warn("séance programmée",e);delete sjPromote.f[k]})}
  return cl}
sjPromote.f={};
if(fb.setHookClasse)fb.setHookClasse(sjPromote);
function vSeanceJourProf(){const sj=classe.seanceJour||{},isT=sj.date===today(),T=today(),D=SJ.date&&SJ.date>=T?SJ.date:T,prog=sjProgClean(classe.seancesProg),tgt=D===T?(isT?sj:null):prog[D]||null,ds=classeDossiers||[],dsel=ds.find(x=>x.d.id===(SJ.d||(tgt&&tgt.dossierId)||sj.dossierId))||ds[0];
  const progL=Object.keys(prog).filter(d=>d>T).sort();
  return`<section class="card stack" style="gap:8px" id="sj-card"><div class="sec-h"><h3>📌 Leçon du jour</h3><span class="spacer"></span><span class="hint">${isT?`Affichée aux élèves aujourd'hui : ${esc(sj.titre||"")}`:"Rien d'affiché aujourd'hui"}</span></div>
    ${ds.length?`<div class="grid2"><label class="f">Pour le<input type="date" id="sj-date" value="${D}" min="${T}"></label><label class="f">Activité<select id="sj-d">${ds.map(x=>`<option value="${x.d.id}" ${dsel&&dsel.d.id===x.d.id?"selected":""}>${esc(x.d.titre)}</option>`).join("")}</select></label></div>
    ${D!==T?`<p class="hint" style="margin:0">📅 Les élèves verront ces documents dans « Leçon du jour » à partir du ${fmtDate(D)} (toute la journée).${tgt?" Séance déjà programmée ce jour-là : vous la modifiez.":""}</p>`:""}
    <div class="f"><span class="mlab">Documents mis en avant</span><div class="mchecks">${(dsel&&dsel.all||[]).map(x=>`<label><input type="checkbox" class="sj-it" value="${x.id}" ${tgt&&tgt.dossierId===dsel.d.id&&(tgt.items||[]).some(i=>i.id===x.id)?"checked":""}> ${x.t==="carnet"?"📒":x.t==="outil"?OUTILS[x.kind].ic:x.t==="qcm"?"📝":"📄"} ${esc(x.titre)}</label>`).join("")||'<span class="hint">Activité vide.</span>'}</div></div>
    <div class="row"><button class="btn primary small" data-act="sjSave">${D===T?"Afficher pour aujourd'hui":`📅 Programmer pour le ${fmtDate(D)}`}</button>${D===T&&isT?`<button class="btn ghost small" data-act="sjClear">Retirer</button>`:""}${D!==T?`<button class="btn ghost small" data-act="sjProgEdit" data-date="${T}">Revenir à aujourd'hui</button>`:""}</div>${D===T&&isT?vVersionsProf(sj):""}
    ${progL.length?`<div class="stack" style="gap:6px;margin-top:4px"><strong style="font-size:.9rem">📅 Séances programmées</strong>${progL.map(d=>{const P=prog[d];return`<div class="row" style="gap:8px;flex-wrap:nowrap;border:1px solid var(--line);border-radius:10px;padding:8px 10px${d===D?";border-color:var(--accent)":""}"><div style="flex:1;min-width:0"><b>${fmtDate(d)}</b> · ${esc(P.titre||"")}<div class="hint">${(P.items||[]).map(i=>esc(i.titre||"")).join(" · ")||"aucun document"}</div></div><button class="btn small" data-act="sjProgEdit" data-date="${d}">Modifier</button><button class="btn ghost small" data-act="sjProgDel" data-date="${d}" aria-label="Retirer">✕</button></div>`}).join("")}</div>`:""}`:'<p class="hint" style="margin:0">Activez d\'abord une activité pour cette classe.</p>'}</section>`}
let SJ={};


/* ---------- Liste des élèves de la classe (choix du coach et des membres d'un groupe) ---------- */
var ROSTER=null,rosterKey="";
/* 2026.12.07-8 : liste rechargée si un nom n'a pas pu être déchiffré ou si la lecture a échoué (ex. Chrome : liste demandée avant la fin de la connexion) — avant, l'échec restait en mémoire et les noms ne s'affichaient jamais. */
let ROSTER_TRY=0;
async function loadRoster(){if(!me||!me.profId||!me.classeId)return ROSTER||[];const k=me.profId+"|"+me.classeId;if(ROSTER&&rosterKey===k)return ROSTER;
  let rate=false;
  try{const L=await fb.listLoginsClasse(me.profId,me.classeId);ROSTER=(await Promise.all(L.map(async x=>{const d=await nomDechiffre(x.nom,me.classeId);if(x.nom&&!d)rate=true;return{login:x.id,uid:x.uid,pseudo:d||x.pseudo||"",ps:x.pseudo||"",avatar:x.avatar||""}}))).sort((a,b)=>a.login.localeCompare(b.login,"fr",{numeric:true}));rosterKey=k}catch(e){console.warn(e);ROSTER=ROSTER||[];rate=true}
  if(rate&&ROSTER_TRY<4){ROSTER_TRY++;rosterKey="";setTimeout(()=>{delete CLE_NOMS[me.classeId];loadRoster().then(()=>rerenderKeep()).catch(()=>{})},2500*ROSTER_TRY)}else if(!rate)ROSTER_TRY=0;
  return ROSTER}
const rosterLabel=x=>x.pseudo?`${esc(x.pseudo)} <span class="hint">${esc(x.login)}</span>`:`<code>${esc(x.login)}</code>`;
function rosterSelect(id,exclude,ph){const L=(ROSTER||[]).filter(x=>!exclude.includes(x.login)&&x.login!==me.login);
  if(!ROSTER){loadRoster().then(()=>rerenderKeep());return`<p class="hint" style="margin:0">Chargement de la liste de la classe…</p>`}
  return`<select id="${id}" style="flex:1;min-width:0"><option value="">${esc(ph)}</option>${L.map(x=>`<option value="${esc(x.login)}">${esc(x.pseudo?x.pseudo+" · "+x.login:x.login)}</option>`).join("")}</select>`}
function rosterChecks(cls,exclude,max){if(!ROSTER){loadRoster().then(()=>rerenderKeep());return`<p class="hint" style="margin:0">Chargement de la liste de la classe…</p>`}
  const L=ROSTER.filter(x=>!exclude.includes(x.login)&&x.login!==me.login);
  return`<div class="roster" data-max="${max}">${L.map(x=>`<label class="ro-it"><input type="checkbox" class="${cls}" value="${esc(x.login)}"><span class="ro-av" aria-hidden="true">${esc(x.avatar||"👤")}</span><span>${rosterLabel(x)}</span></label>`).join("")||'<span class="hint">Aucun camarade dans la liste.</span>'}</div>`}
/* ---------- Vue élève pour le prof : l'appli comme un élève de la classe, sans rien enregistrer ---------- */
var VUE=null;
function apercuBloque(){if(!VUE)return false;toast("Vue élève : rien n'est enregistré");return true}
async function entrerVueEleve(){if(!classe)return;VUE={prof:me,classeId:classe.id,nom:classe.nom};
  me={uid:"apercu-"+me.uid,role:"eleve",login:"apercu",pseudo:"Élève",avatar:"🙂",profId:VUE.prof.uid,classeId:classe.id,apercu:true};ROSTER=null;openHome()}
function quitterVueEleve(){if(!VUE)return;const c=VUE.classeId;me=VUE.prof;VUE=null;ROSTER=null;COACH=false;RO=false;MOD=null;carnetId=null;data=null;dossierCtx=null;FE=null;if(matchUnsub){matchUnsub();matchUnsub=null}openClasse(c,"activites")}
const SHELL_R=["home","enclasse","profilEl","conseils","actus","dossier","progres"];
function isShell(){return!!(me&&me.role==="eleve"&&SHELL_R.includes(route.name))}
function vVueBanner(alt){if(!VUE)return"";
  if(!isShell())return`<div class="vue-banner" role="status"><span>👁 Vue élève · ${esc(VUE.nom)}</span><span class="hint" style="color:#cbd5e1">rien n'est enregistré</span><button data-act="vueQuit">Quitter</button></div>`;
  return`<div class="vb2${alt?" alt":""}" role="status">${alt?"":`<img class="vb2-img" src="vue-bar.jpg?v=2026.12.07-13" alt="">`}<span class="vb2-eye" aria-hidden="true">👁️</span><div class="vb2-t"><b>Vue élève · ${esc(VUE.nom)}</b><small>Rien n'est enregistré</small></div><button data-act="vueQuit">Quitter${alt?`<span class="vb2-x">${IC.exit}</span>`:""}</button></div>`}


/* --- Accueil élève fidèle à la maquette : icônes SVG maison --- */
const IC={
  pulse:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h4l2.5-6 4 13 3-9 1.5 2H22"/></svg>',
  shoe:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 15.5c0-1 .4-2 1-2.8l1.6-2.1c.3-.4.9-.5 1.3-.2l2 1.4 1.4-1.8 1.4 1.1 1.3-1.5c1 .9 2.1 1.6 3.4 2.1l3 1.1c1.4.5 2.4 1.8 2.4 3.3v.4H3z"/><rect x="3" y="18" width="18.8" height="2" rx="1"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4" stroke-linecap="round"/><g fill="currentColor" stroke="none"><rect x="7" y="13" width="2.4" height="2.4" rx=".5"/><rect x="10.8" y="13" width="2.4" height="2.4" rx=".5"/><rect x="14.6" y="13" width="2.4" height="2.4" rx=".5"/><rect x="7" y="16.6" width="2.4" height="2.4" rx=".5"/><rect x="10.8" y="16.6" width="2.4" height="2.4" rx=".5"/></g></svg>',
  sit:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="3.6" r="2.2"/><path d="M10.2 7h2.6c.9 0 1.6.7 1.6 1.6V13h3.2c.8 0 1.4.6 1.4 1.4V21h-2.4v-5.4h-5c-.8 0-1.4-.6-1.4-1.4z"/><path d="M5 9h2v8h6v2H6.4c-.8 0-1.4-.6-1.4-1.4zM5 21h2v-2H5z"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3" stroke-linecap="round"/></svg>',
  trend:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  mega:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9.5v5c0 .8.7 1.5 1.5 1.5H6l1.4 4.3c.2.4.6.7 1 .7h1.4c.6 0 1-.6.8-1.2L9.4 16H10l7 4V4l-7 4H4.5C3.7 8 3 8.7 3 9.5z"/><path d="M19.5 9.5a3 3 0 010 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M20 4l1.6-1.4M20.4 12h2M20 20l1.6 1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="13" r="8.5"/><circle cx="11" cy="13" r="4.5"/><circle cx="11" cy="13" r="1" fill="currentColor"/><path d="M11 13l9-9M17 4h3v3"/></svg>',
  grid:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
  bars:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="13" width="5" height="8" rx="1.2"/><rect x="9.5" y="8" width="5" height="13" rx="1.2"/><rect x="16" y="3" width="5" height="18" rx="1.2"/></svg>',
  people:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7" r="3.2"/><circle cx="5" cy="9" r="2.4"/><circle cx="19" cy="9" r="2.4"/><path d="M6 20c0-3.6 2.7-6.4 6-6.4s6 2.8 6 6.4z"/><path d="M1 19c0-2.6 1.8-4.6 4-4.6 1 0 1.8.3 2.5.9A8 8 0 005.2 19zM23 19c0-2.6-1.8-4.6-4-4.6-1 0-1.8.3-2.5.9a8 8 0 012.3 3.7z"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 5.2C2 4.5 2.6 4 3.3 4.1 6 4.3 8.6 5 11 6.4V20c-2.4-1.3-5-2-7.7-2.2-.7 0-1.3-.6-1.3-1.3zM22 5.2c0-.7-.6-1.2-1.3-1.1-2.7.2-5.3.9-7.7 2.3V20c2.4-1.3 5-2 7.7-2.2.7 0 1.3-.6 1.3-1.3z"/></svg>',
  house:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9.5 8.2c.5.4.2 1.3-.5 1.3H19V20c0 .6-.4 1-1 1h-4v-5.5h-4V21H6c-.6 0-1-.4-1-1v-7.5H3c-.7 0-1-.9-.5-1.3z"/></svg>',
  school:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l10 5.2v1.6H2V7.2z"/><rect x="3.5" y="10" width="17" height="10" rx="1"/><rect x="2" y="20" width="20" height="2" rx="1"/><rect x="10" y="14" width="4" height="6" fill="#0f1420"/><rect x="5.5" y="12" width="2.5" height="2.5" fill="#0f1420"/><rect x="16" y="12" width="2.5" height="2.5" fill="#0f1420"/></svg>',
  user:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7.5" r="4.5"/><path d="M3 21c0-4.4 4-7.5 9-7.5s9 3.1 9 7.5z"/></svg>',
  chev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  dumbbell:'<svg viewBox="0 0 24 24" fill="currentColor" transform="rotate(-35)"><rect x="1" y="9" width="3" height="6" rx="1"/><rect x="4" y="7" width="3" height="10" rx="1"/><rect x="7" y="11" width="10" height="2"/><rect x="17" y="7" width="3" height="10" rx="1"/><rect x="20" y="9" width="3" height="6" rx="1"/></svg>'};
Object.assign(IC,{
  exit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4"/><path d="M14 8l4 4-4 4M18 12H9"/></svg>',
  kettle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8.2 9.2A3.8 3.8 0 0112 4a3.8 3.8 0 013.8 5.2"/><path d="M8.5 7.5h7"/><circle cx="12" cy="15" r="6.2"/></svg>',
  certif:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 21H6.5A1.5 1.5 0 015 19.5v-15A1.5 1.5 0 016.5 3H14l5 5v4"/><path d="M14 3v5h5M8 9h4M8 12.5h7M8 16h3"/><circle cx="17" cy="16.5" r="2.6"/><path d="M15.6 18.8l-.8 3.2 2.2-1.1 2.2 1.1-.8-3.2"/></svg>',
  tool:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 2.5h4M12 2.5v3"/></svg>',
  folder:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3 7.5A1.5 1.5 0 014.5 6h4.2l2 2h8.8A1.5 1.5 0 0121 9.5v8A1.5 1.5 0 0119.5 19h-15A1.5 1.5 0 013 17.5z"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  runner:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="15.5" cy="3.8" r="2.3"/><path d="M11.3 7.2l3.4.6c.6.1 1 .4 1.3.9l1.4 2.4 2.5.8c.6.2.9.8.7 1.4-.2.6-.8.9-1.4.7l-2.9-.9c-.3-.1-.6-.3-.7-.6l-.6-1-1.2 3.2 2.4 2c.3.2.4.5.4.9l-.2 4.4c0 .6-.5 1.1-1.2 1.1-.6 0-1.1-.5-1.1-1.2l.2-3.8-2.9-2.3-1.4 3.2c-.2.4-.6.7-1 .7H4.6c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1h3.6l2.6-6.2-1.5.4-1.4 2.3c-.3.5-1 .7-1.5.4-.5-.3-.7-1-.4-1.5l1.6-2.8c.2-.3.5-.5.8-.6z"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 007.5 11M17 6h3v1.5a3.5 3.5 0 01-3.5 3.5M12 14v3M8.5 20.5h7M9.5 17h5v3.5h-5z"/></svg>',
  dumbbellH:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="1.5" y="9" width="2.6" height="6" rx="1"/><rect x="4.4" y="6.5" width="3.2" height="11" rx="1.2"/><rect x="7.6" y="11" width="8.8" height="2" rx=".6"/><rect x="16.4" y="6.5" width="3.2" height="11" rx="1.2"/><rect x="19.9" y="9" width="2.6" height="6" rx="1"/></svg>',
  crown:'<svg viewBox="0 0 40 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 30L7 9l8 12 5-16 5 16 9-12-2 20"/><path d="M15 5l1-3M24 4l2-3M33 6l3-2"/></svg>'});
function homeAvatar(){return me.avatar?`<div class="h2-av2"><span>${esc(me.avatar)}</span></div>`:`<div class="h2-av2"><img src="avatar.jpg?v=2026.12.07-13" alt=""></div>`}
function vHome(){const P=H.pc,a=H.ac,r=scoreAct(a,P),nv=r?niveauDe(r.score,P):null,col=(v,s)=>P.couleurs[lvl3(+v||0,s)];
  const ring=(v,max,id,c1,c2,R,W)=>{const C=2*Math.PI*R,p=Math.max(0,Math.min(1,v/max)),S=2*R+W+4;return`<svg viewBox="0 0 ${S} ${S}" class="ring-svg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><circle cx="${S/2}" cy="${S/2}" r="${R}" fill="none" stroke="#1c2433" stroke-width="${W}"/><circle cx="${S/2}" cy="${S/2}" r="${R}" fill="none" stroke="url(#${id})" stroke-width="${W}" stroke-linecap="round" stroke-dasharray="${C*p} ${C}" transform="rotate(-90 ${S/2} ${S/2})"/></svg>`};
  const cur=a&&a.semaine===semaineId(),jours=cur?+a.jours||0:0,DS=defisH();DI=DS.length?((DI%DS.length)+DS.length)%DS.length:0;const dfi=DS[DI],defiOk=dfi&&defiFait(a,dfi);
  const [a0,...aRest]=H.actus,nvC=nv?nv.c:"#22c55e";
  const stat=(ic,v,l,c)=>`<div class="hs"><span class="hs-ic">${IC[ic]}</span><div><b style="${c?`color:${c}`:""}">${v}</b><small>${l}</small></div></div>`;
  return`<div class="shell-home home2">
  <section class="h2-hero"><div class="h2-img" aria-hidden="false"><img class="bg" src="hero.jpg?v=2026.12.07-13" alt=""><button class="h2-avbtn" data-act="shTab" data-t="profilEl" aria-label="Mon profil">${homeAvatar()}</button></div>
    <div class="h2-txt"><div class="h2-date"><span>${esc(new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}).toUpperCase())}</span><i></i></div>
      <h1>Salut <em>${esc(me.pseudo||"toi")}</em> ! <span class="wave" aria-hidden="true">👋</span></h1><p>Prêt à bouger aujourd'hui ?</p></div></section>
  ${vgHomeCard()}
  <section class="h2-card act"><div class="h2-ch"><span class="h2-ic teal">${IC.pulse}</span><h2>Mon activité physique</h2><span class="spacer"></span>${nv?`<span class="h2-chip" style="--c:${nvC}"><i></i>${nv.lab}</span>`:""}</div>
    ${r?`<div class="h2-main"><div class="h2-ring">${ring(r.score,100,"gsc","#22d3ee","#22c55e",80,14)}<div class="h2-ringv"><b>${r.score}</b><small>/100</small></div></div>
      <div class="h2-msg"><div class="h2-t" style="color:${nvC}">${nv.t}</div><div class="h2-m"><span class="h2-tr" style="color:${nvC}">${IC.trend}</span><p>${nv.m}</p></div></div>
      <div class="h2-deco" aria-hidden="true"><i style="height:38%"></i><i style="height:58%"></i><i style="height:82%"></i></div></div>
      <div class="h2-stats">${stat("shoe",fmtHM(a.min),"d'activité")}${stat("cal",`${jours} / 7`,"jours actifs")}${stat("sit",fmtH(a.sed),"de sédentarité/jour",col(a.sed,P.sed.seuils))}${stat("phone",fmtH(a.ecran),"d'écran/jour",col(a.ecran,P.ecran.seuils))}</div>
      <button class="h2-link" data-act="shConseils">Voir mes conseils <span>→</span></button>`
    :`<p class="h-empty">Saisis ton activité de la semaine pour voir ton score et des conseils adaptés.</p><button class="h-btn" data-act="shTab" data-t="profilEl">Saisir mes données</button>`}</section>
  <div class="h2-sh"><span class="h2-ic blue">${IC.mega}</span><h2>Actualités</h2><span class="spacer"></span><button class="h2-link" data-act="shActus">Tout voir <span>→</span></button></div>
  ${a0?`<section class="h2-news"><div class="hn2-tro" aria-hidden="true">${(ACTU_T[a0.type]||ACTU_T.info).ic}</div><div class="hn2-b"><span class="hn2-tag">${(ACTU_T[a0.type]||ACTU_T.info).lab}</span><h3>${esc(a0.titre)}</h3><p><span class="hn2-cal">${IC.cal}</span>${esc(dLong(a0.date).replace(/^./,m=>m.toUpperCase()))} · ${dansJours(a0.date)}</p></div>${a0.inscription&&a0.type==="competition"?`<div class="hn2-go">${etInsBtn(a0)}</div>`:a0.lien?`<a class="hn2-go" href="${esc(a0.lien)}" target="_blank" rel="noopener">S'inscrire <span>→</span></a>`:""}</section>
    ${aRest.slice(0,4).map(x=>x.inscription&&x.type==="competition"?`<div class="h2-row"><span class="h2-medal" aria-hidden="true">${(ACTU_T[x.type]||ACTU_T.info).ic}</span><div><b>${esc(x.titre)}</b><small>${esc(dLong(x.date).replace(/^./,m=>m.toUpperCase()))}${x.portee==="etab"?" · 🏫":""}</small></div><span class="spacer"></span>${etInsBtn(x)}</div>`:`<a class="h2-row" ${x.lien?`href="${esc(x.lien)}" target="_blank" rel="noopener"`:""}><span class="h2-medal" aria-hidden="true">${(ACTU_T[x.type]||ACTU_T.info).ic}</span><div><b>${esc(x.titre)}</b><small>${esc(dLong(x.date).replace(/^./,m=>m.toUpperCase()))}</small></div><span class="spacer"></span><span class="h2-chev">${IC.chev}</span></a>`).join("")}`
    :`<div class="h2-row"><span class="h2-medal" aria-hidden="true">📣</span><div><b>Pas d'actualité pour l'instant</b><small>Les compétitions et l'AS apparaîtront ici.</small></div></div>`}
  <div class="h2-sh"><span class="h2-ic blue">${IC.target}</span><h2>Mes objectifs</h2><span class="spacer"></span><button class="h2-link" data-act="shTab" data-t="progres">Voir mes progrès <span>→</span></button></div>
  <div class="h2-obj"><section class="h2-card goal"><div class="h2-ring sm">${ring(Math.min(jours,P.objectifJours),P.objectifJours,"ggo","#a855f7","#3b82f6",40,9)}<div class="h2-ringv"><b>${jours} / ${P.objectifJours}</b></div></div>
      <div class="g-txt"><b>Bouger ${P.objectifJours} jours cette semaine</b><small>${jours>=P.objectifJours?"Objectif atteint, bravo !":`Encore ${P.objectifJours-jours} jour${P.objectifJours-jours>1?"s":""} pour atteindre ton objectif !`}</small><div class="h2-bar"><i style="width:${Math.min(100,jours/P.objectifJours*100)}%"></i></div></div></section>
    <section class="h2-card defi"><div class="d-h"><span aria-hidden="true">🔥</span> ${DS.length>1?"Défis":"Défi"} de la semaine</div>${dfi?`${dfi.etab?`<span class="et-tag">🏫 Établissement</span>`:""}<b>${esc(dfi.valeur)}</b><small>${esc(dfi.texte)}</small>
      <button class="d-btn${defiOk?" ok":""}" data-act="shDefi" data-id="${dfi.id}"><span class="d-ic">${defiOk?"✅":IC.dumbbell}</span>${defiOk?"Défi relevé !":"Je relève le défi !"}</button>
      ${DS.length>1?`<div class="d-nav"><button data-act="shDefiNav" data-d="-1" aria-label="Défi précédent">‹</button>${DS.map((x,i)=>`<i class="${i===DI?"on":""}${defiFait(a,x)?" ok":""}"></i>`).join("")}<button data-act="shDefiNav" data-d="1" aria-label="Défi suivant">›</button></div>`:""}`:`<small>Pas de défi cette semaine.</small>`}</section></div>
  <div class="h2-sh"><span class="h2-ic blue">${IC.grid}</span><h2>Ton espace EPS</h2></div>
  <div class="h2-tiles"><button data-act="shTab" data-t="enclasse" class="t-blue"><span>${IC.cal}</span>Séance du jour</button><button data-act="shTab" data-t="progres" class="t-green"><span>${IC.bars}</span>Mes progrès</button>
    <button data-act="shTab" data-t="enclasse" class="t-purple"><span>${IC.people}</span>Ma classe</button><button data-act="shConseils" class="t-orange"><span>${IC.book}</span>Ressources &amp; conseils</button></div></div>`}
function vProgres(){const P=H.pc,a=H.ac,r=scoreAct(a,P),nv=r?niveauDe(r.score,P):null,cur=a&&a.semaine===semaineId(),jours=cur?+a.jours||0:0,DS=defisH(),ok=DS.filter(d=>defiFait(a,d)).length,col=(v,s)=>P.couleurs[lvl3(+v||0,s)];
  const bar=(l,v,max,txt,c)=>`<div class="pg-b"><div class="pg-bl"><span>${l}</span><b style="${c?`color:${c}`:""}">${txt}</b></div><div class="h2-bar"><i style="width:${Math.max(0,Math.min(100,v/max*100))}%;${c?`background:${c}`:""}"></i></div></div>`;
  return`<div class="shell-home ec">${vVueBanner()}
  <div class="ec-h"><button class="dos-back" data-act="shTab" data-t="home" aria-label="Retour à l'accueil">${IC.chev}</button><span class="ec-hic green">${IC.bars}</span><div><h1>Progrès</h1><p>Ton activité, tes objectifs, tes défis !</p></div><i class="ec-sw" aria-hidden="true"></i></div>
  <section class="h2-card act"><div class="h2-ch"><span class="h2-ic teal">${IC.pulse}</span><h2>Ma semaine</h2><span class="spacer"></span>${nv?`<span class="h2-chip" style="--c:${nv.c}"><i></i>${nv.lab}</span>`:""}</div>
    ${r?`<div class="pg-sc"><b style="color:${nv.c}">${r.score}</b><small>/100</small><span>${nv.t}</span></div>
      ${bar("Activité",+a.min||0,P.act.cible,`${fmtHM(a.min)} / ${fmtHM(P.act.cible)}`)}${bar("Jours actifs",jours,P.jours.cible,`${jours} / ${P.jours.cible}`)}
      ${bar("Temps assis / jour",+a.sed||0,Math.max(P.sed.seuils[1]*1.5,1),fmtH(a.sed),col(a.sed,P.sed.seuils))}${bar("Écran / jour",+a.ecran||0,Math.max(P.ecran.seuils[1]*1.5,1),fmtH(a.ecran),col(a.ecran,P.ecran.seuils))}
      <button class="h2-link" data-act="shConseils">Voir mes conseils <span>→</span></button>`
    :`<p class="h-empty">Saisis ton activité de la semaine pour suivre tes progrès.</p>`}<button class="h-btn" data-act="shTab" data-t="profilEl">${r?"Mettre à jour mes données":"Saisir mes données"}</button></section>
  <section class="h2-card"><div class="h2-ch"><span class="h2-ic blue">${IC.target}</span><h2>Objectif de la semaine</h2></div>${bar(`Bouger ${P.objectifJours} jours`,jours,P.objectifJours,`${jours} / ${P.objectifJours}`)}</section>
  <section class="h2-card"><div class="h2-ch"><span aria-hidden="true">🔥</span><h2>Défis de la semaine</h2><span class="spacer"></span>${DS.length?`<span class="h2-chip" style="--c:#f472b6"><i></i>${ok} / ${DS.length} relevé${ok>1?"s":""}</span>`:""}</div>
    ${DS.length?DS.map(d=>{const f=defiFait(a,d);return`<div class="pg-d"><div><b>${esc(d.valeur)}</b><small>${esc(d.texte)}</small></div><button class="d-btn${f?" ok":""}" data-act="shDefi" data-id="${d.id}">${f?"✅ Relevé":"Je relève !"}</button></div>`}).join(""):`<p class="h-empty" style="margin:8px 0 0">Pas de défi cette semaine.</p>`}</section></div>`}
function vBottomNav(){const t=route.name,on=k=>t===k||(k==="home"&&["conseils","actus"].includes(t))||(k==="enclasse"&&t==="dossier");
  return`<nav class="bnav" aria-label="Onglets">${[["home","house","Accueil"],["enclasse",t==="dossier"?"dbh":"people","En classe"],["profilEl","user","Profil"]].map(([k,ic,l])=>`<button data-act="shTab" data-t="${k}" aria-current="${on(k)}"><span class="${ic==="dbh"?"dbh":""}">${ic==="dbh"?IC.dumbbellH:IC[ic]}</span>${l}</button>`).join("")}</nav>`}


/* ---------- Création simplifiée : modèles, assistant, blocs, « une ligne = un critère » ---------- */
const FX=(id,type,label,x)=>({id,type,label,aide:"",unite:"",requis:true,...(x||{})});
const BLOCS={
  series:{ic:"🏋️",lab:"Séries muscu",mk:()=>FX(newId("c"),"tableau","Mes séries",{colonnes:[{id:"exo",type:"texte",label:"Exercice",options:[]},{id:"charge",type:"nombre",label:"Charge (kg)",options:[]},{id:"reps",type:"nombre",label:"Répétitions",options:[]},{id:"series",type:"nombre",label:"Séries",options:[]},{id:"recup",type:"temps",label:"Récup",options:[]}]})},
  chrono:{ic:"⏱️",lab:"Chrono",mk:()=>FX(newId("c"),"temps","Mon temps")},
  tours:{ic:"🔁",lab:"Temps de passage",mk:()=>FX(newId("c"),"passages","Mes temps de passage",{nb:4})},
  compteur:{ic:"➕",lab:"Compteur",mk:()=>FX(newId("c"),"compteur","Nombre de réussites")},
  fc:{ic:"❤️",lab:"Fréquence cardiaque",mk:()=>FX(newId("c"),"nombre","Fréquence cardiaque",{unite:"bpm"})},
  ressenti:{ic:"😮‍💨",lab:"Ressenti",mk:()=>FX(newId("c"),"echelle","Difficulté ressentie (1 facile → 10 très dur)",{min:1,max:10})},
  check:{ic:"✅",lab:"Critère oui / non",mk:()=>FX(newId("c"),"choix","Critère observé",{options:["Oui","En cours","Non"]})},
  texte:{ic:"📝",lab:"Texte libre",mk:()=>FX(newId("c"),"texte_long","Mon bilan")},
  nombre:{ic:"🔢",lab:"Nombre",mk:()=>FX(newId("c"),"nombre","Nombre")},
  choix:{ic:"🔘",lab:"Choix",mk:()=>FX(newId("c"),"choix","Choix",{options:["Choix 1","Choix 2"]})},
  note:{ic:"⭐",lab:"Note sur 10",mk:()=>FX(newId("c"),"echelle","Note",{min:0,max:10})},
  calcul:{ic:"➕",lab:"Total calculé",mk:si=>{const S=modeleEdit&&modeleEdit.draft.sections[si];const src=S?S.champs.filter(c=>["nombre","compteur","echelle","choix"].includes(c.type)).map(c=>({champ:S.id+"."+c.id})):[];return FX(newId("c"),"calcul","Total",{op:"somme",src,requis:false})}},
  pseudo:{ic:"🪪",lab:"Pseudo",mk:()=>FX(newId("c"),"pseudo","Élève",{qui:"eleve",requis:false})},
  grille:{ic:"🧮",lab:"Tableau à double entrée (note)",mk:()=>FX(newId("c"),"grille","Note lue dans le tableau",{requis:false,lignes:{titre:"Points",src:[],seuils:[0,5,10]},colonnes:{titre:"Étoiles",src:[],seuils:[0,4,8]},notes:[{v:[2,3,4]},{v:[4,6,8]},{v:[6,9,12]}]})}};
/* Une ligne = une case : le type est deviné, et peut être forcé par (compteur) (temps) (note) (oui/non) (texte) (nombre) en fin de ligne */
function lignesChamps(txt,def,coach){return String(txt||"").split(/\n/).map(x=>x.replace(/^[\s\-•*·]+/,"").trim()).filter(Boolean).slice(0,20).map(l=>{
  let k=null;const m=l.match(/\(\s*(compteur|nombre|temps|chrono|note|oui\s*\/\s*non|texte)\s*\)\s*$/i);
  if(m){l=l.slice(0,m.index).trim();const t=norm(m[1]).replace(/\s/g,"");k=t==="chrono"?"temps":t==="oui/non"?"check":t}
  else{const n=norm(l);k=/^(nombre|nb|combien)\b|repetition|\breps?\b|\bfois\b|touches|\bpoints?\b|\bpasses\b|reussi|valides?\b|\bfautes?\b|\berreurs?\b/.test(n)?"compteur":/\btemps\b|duree|chrono|secondes|\bsec\b|tenu/.test(n)?"temps":/\bnote\b|\/ ?10|sur 10/.test(n)?"note":def}
  const f=k==="compteur"?FX(newId("c"),"compteur",l):k==="temps"?FX(newId("c"),"temps",l):k==="note"?FX(newId("c"),"echelle",l,{min:0,max:10}):k==="nombre"?FX(newId("c"),"nombre",l):k==="texte"?FX(newId("c"),"texte_long",l):FX(newId("c"),"choix",l,{options:["Oui","En cours","Non"]});
  f.label=f.label.slice(0,80);if(coach)f.coach=true;
  if(estNomEleve(l)){f.type="pseudo";delete f.options;f.qui=coach||estNomJuge(l)?"juge":"eleve";f.coach=f.qui==="juge";f.requis=false}
  else if(/^(total|somme|score|nombre total|moyenne)\b/.test(norm(l))){f.type="calcul";delete f.options;f.op=/moyenne/.test(norm(l))?"moyenne":"somme";f.src=[];f.requis=false;f.coach=false}
  return f})}
const DESC4=(a,b,c,d)=>[a,b,c,d];
const TPL={
  muscu:{ic:"🏋️",nom:"Carnet de musculation",d:"Séries, charges, répétitions, ressenti",qui:"aucun",pages:"seance",
    ex:[["objectif","Objectif de la séance",1],["echauf","Échauffement",1],["ressenti","Ressenti",1],["fc","Fréquence cardiaque",0],["bilan","Bilan",1]],
    build:c=>{const av=[],ap=[];if(c.ex.objectif)av.push(FX("objectif","texte","Mon objectif du jour"));if(c.ex.echauf)av.push(FX("echauf","texte_long","Mon échauffement",{requis:false}));
      if(c.ex.ressenti)ap.push(FX("ressenti","echelle","Difficulté ressentie (1 facile → 10 très dur)",{min:1,max:10}));if(c.ex.fc)ap.push(FX("fc","nombre","Fréquence cardiaque en fin de séance",{unite:"bpm"}));if(c.ex.bilan)ap.push(FX("bilan","texte_long","Mon bilan : ce que je garde, ce que je change"));
      const se=BLOCS.series.mk();se.id="series";return{sections:[{id:"avant",titre:"Avant la séance",champs:av},{id:"seance",titre:"Ma séance",champs:[se]},{id:"apres",titre:"Après la séance",champs:ap}],
      criteres:[{id:"k_complet",afl:"AFL2",label:"Carnet complet et régulier",descripteurs:DESC4("Carnet très incomplet.","Carnet partiellement rempli.","Carnet presque complet.","Carnet complet à chaque séance."),points:[1,2,3,4],calcul:{type:"complet",champs:[],seuils:[1,.85,.5]}},
        {id:"k_charge",afl:"AFL1",label:"Je respecte les charges et répétitions prévues",descripteurs:DESC4("Rarement.","Parfois.","Souvent.","Toujours."),points:[1,2,3,4],calcul:{type:"autoeval"}}]}}},
  course:{ic:"🏃",nom:"Carnet de course",d:"Temps visé, temps de passage, régularité",qui:"coach",pages:"seance",
    ex:[["fc","Fréquence cardiaque",1],["ressenti","Ressenti",1],["bilan","Bilan",1]],
    build:c=>{const ap=[];if(c.ex.fc)ap.push(FX("fc","nombre","Fréquence cardiaque à l'arrivée",{unite:"bpm"}));if(c.ex.ressenti)ap.push(FX("ressenti","echelle","Difficulté ressentie (1 facile → 10 très dur)",{min:1,max:10}));if(c.ex.bilan)ap.push(FX("bilan","texte_long","Mon bilan"));
      return{sections:[{id:"objectif",titre:"Mon projet",champs:[FX("nbtours","nombre","Nombre de tours prévus"),FX("cible","temps","Temps visé par tour")]},{id:"course",titre:"Ma course",champs:[FX("passages","passages","Mes temps de passage",{nb:4,nbChamp:"objectif.nbtours",coach:true})]},{id:"apres",titre:"Après la course",champs:ap}],
      criteres:[{id:"k_rythme",afl:"AFL1",label:"Régularité de l'allure",descripteurs:DESC4("Décroche tôt ou course non terminée.","Décroche à partir de la moitié.","Décroche sur les 2 derniers tours.","Rythme tenu jusqu'au bout."),points:[1,2,3,4],calcul:{type:"rythme",source:{champ:"course.passages",cible:{champ:"objectif.cible"},tolerance:5}}}]}}},
  technique:{ic:"🤸",nom:"Progression technique",d:"Gym, acrosport, danse… éléments et niveau d'acquisition",qui:"groupe",pages:"cycle",
    ex:[["bilan","Bilan individuel",1]],
    build:c=>({sections:[{id:"elements",titre:"Nos éléments",champs:[FX("liste","tableau","Éléments travaillés",{colonnes:[{id:"el",type:"texte",label:"Élément",options:[]},{id:"diff",type:"choix",label:"Difficulté",options:["A","B","C","D"]},{id:"etat",type:"choix",label:"Où on en est",options:["À travailler","En cours","Acquis ✅"]}]})]},
      ...(c.ex.bilan?[{id:"bilan",titre:"Mon bilan",portee:"individuelle",champs:[FX("bilan","texte_long","Ce que je maîtrise, ce qu'il me reste à travailler")]}]:[])],
      criteres:[{id:"k_maitrise",afl:"AFL1",label:"Maîtrise des éléments",descripteurs:DESC4("Peu d'éléments maîtrisés.","Quelques éléments maîtrisés.","La plupart des éléments maîtrisés.","Tous les éléments maîtrisés."),points:[1,2,3,4],calcul:{type:"autoeval"}}]})},
  observation:{ic:"👀",nom:"Fiche d'observation",d:"Un camarade observe : critères oui / non, compteurs, chrono",qui:"coach",pages:"seance",lignes:"Dos droit pendant l'exercice\nNombre de répétitions valides\nTemps de gainage tenu",def:"check",
    ex:[["conseil","Conseil de l'observateur",1],["ressenti","Ressenti de l'élève",0]],
    build:c=>{const co=c.qui==="coach",ob=lignesChamps(c.lignes,"check",co);if(c.ex.conseil)ob.push(FX("conseil","texte_long","Mon conseil",{coach:co,requis:false}));
      return{sections:[{id:"obs",titre:"Observation",consigne:co?"Rempli par ton observateur depuis son téléphone.":"",champs:ob},...(c.ex.ressenti?[{id:"moi",titre:"Mon ressenti",champs:[FX("ressenti","echelle","Difficulté ressentie (1 facile → 10 très dur)",{min:1,max:10})]}]:[])],
      criteres:[{id:"k_obs",afl:"AFL3",label:"Observation complète",descripteurs:DESC4("Fiche presque vide.","Fiche partiellement remplie.","Fiche presque complète.","Fiche complète."),points:[1,2,3,4],calcul:{type:"complet",champs:[],seuils:[1,.85,.5]}}]}}},
  juge:{ic:"⚖️",nom:"Fiche de juge",d:"Co-évaluation : une note par critère",qui:"coach",pages:"seance",lignes:"Amplitude\nRythme\nOriginalité",def:"note",
    ex:[["conseil","Commentaire du juge",1]],
    build:c=>{const co=c.qui==="coach",ob=lignesChamps(c.lignes,"note",co);if(c.ex.conseil)ob.push(FX("conseil","texte_long","Commentaire du juge",{coach:co,requis:false}));
      return{sections:[{id:"jury",titre:"Jugement",champs:ob}],criteres:[]}}},
  vierge:{ic:"📄",nom:"Carnet vierge",d:"Partir de zéro, bloc par bloc",qui:"aucun",pages:"seance",ex:[],
    build:()=>({sections:[{id:"seance",titre:"Ma séance",champs:[FX("notes","texte_long","Ce que j'ai fait")]}],criteres:[]})}};
let CR=null;
function crStart(k){const t=TPL[k];if(!t)return;CR={k,qui:t.qui,pages:t.pages,gmin:2,gmax:4,note:true,lignes:t.lignes||"",ex:Object.fromEntries(t.ex.map(([id,,on])=>[id,!!on]))}}
function crBuild(){const t=TPL[CR.k],b=t.build(CR),dz=typeof dossier!=="undefined"&&dossier||{};
  const m={titre:t.nom,ca:dz.ca||"",apsa:dz.titre||"",description:"",themes:[],pages:CR.pages,partage:CR.qui,noteGroupe:true,groupeMin:CR.gmin,groupeMax:CR.gmax,bareme:{afl1:{max:12,table:[]}},...b};
  m.sections=m.sections.filter(S=>S.champs.length).map(S=>({consigne:"",...S}));
  m.criteres=CR.note?(m.criteres||[]).map(k=>{if(k.calcul&&k.calcul.type==="complet")k.calcul.champs=m.sections.flatMap(S=>S.champs.filter(f=>f.type!=="resume"&&(k.afl!=="AFL3"||f.coach||CR.qui!=="coach")).map(f=>S.id+"."+f.id));return k}):[];
  if(m.partage!=="coach")m.sections.forEach(S=>S.champs.forEach(f=>delete f.coach));
  return m}
function crCreate(){if(CR.k==="observation"||CR.k==="juge"){if(!String(CR.lignes).trim()){toast("Écrivez au moins un critère (une ligne = un critère).");return}}
  const m=crBuild();CR=null;startEditor({modele:null,brouillon:m});toast("Carnet prêt en bac à sable : ajustez-le, puis publiez")}
function vCreer(hasCa5){const opt=(k,v,l,ic)=>`<button type="button" class="cr-o" data-act="crSet" data-k="${k}" data-v="${v}" aria-pressed="${String(CR[k])===String(v)}">${ic?`<span>${ic}</span>`:""}${l}</button>`;
  if(dosGen)return`<section class="card stack" style="gap:8px"><div class="row"><button class="btn ghost small" data-act="crIA" data-m="">← Retour</button><h3 style="margin:0">${{fidele:"🖼️ Ma fiche d'observation cliquable",photo:"📷 À partir de ma fiche papier",phrase:"💬 Décrire mon carnet",ref:"📑 À partir du référentiel"}[dosGen]||"✨ Avec l'IA"}</h3></div>${vGenForm(dosGen)}</section>`;
  if(!CR)return`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>Ajouter un carnet</h3><span class="hint">Choisissez un point de départ, tout reste modifiable</span></div>
    <div class="cr-g">${Object.entries(TPL).map(([k,t])=>`<button class="cr-t" data-act="crTpl" data-k="${k}"><span class="cr-ic">${t.ic}</span><b>${esc(t.nom)}</b><small>${esc(t.d)}</small></button>`).join("")}${hasCa5?"":`<button class="cr-t" data-act="dosAddCa5"><span class="cr-ic">🔥</span><b>Cross training CA5</b><small>Le carnet complet, prêt à l'emploi</small></button>`}</div>
    <div class="sec-h" style="margin-top:4px"><h3 style="font-size:1rem">✨ Ou laissez l'IA le préparer</h3></div>
    <div class="cr-g ia">${[["fidele","🖼️","Ma fiche d'observation cliquable","Même design que votre fiche ; pseudo et coach ajoutés"],["photo","📷","Ma fiche papier","Photo ou PDF de la fiche que vous utilisez déjà"],["phrase","💬","En une phrase","« Fiche d'observation du smash en badminton »"],["ref","📑","Mon référentiel","Carnet corrigé fidèlement au référentiel"]].map(([m,ic,l,d])=>`<button class="cr-t" data-act="crIA" data-m="${m}"><span class="cr-ic">${ic}</span><b>${l}</b><small>${esc(d)}</small></button>`).join("")}</div></section>`;
  const t=TPL[CR.k],lig=CR.k==="observation"||CR.k==="juge";
  return`<section class="card stack cr-q" style="gap:14px"><div class="row"><button class="btn ghost small" data-act="crBack">← Changer</button><h3 style="margin:0">${t.ic} ${esc(t.nom)}</h3></div>
    <div><div class="cr-l">1. Qui remplit ?</div><div class="cr-os">${opt("qui","aucun","L'élève seul","👤")}${opt("qui","coach",CR.k==="observation"||CR.k==="juge"?"Un camarade observateur":"L'élève + un coach","📣")}${opt("qui","groupe","Un groupe","👥")}</div>
      ${CR.qui==="groupe"?`<div class="row" style="margin-top:8px;gap:8px"><span class="hint">Élèves par groupe : de</span><input class="cr-n" data-cr="gmin" inputmode="numeric" value="${CR.gmin}"><span class="hint">à</span><input class="cr-n" data-cr="gmax" inputmode="numeric" value="${CR.gmax}"></div>`:""}
      ${CR.qui==="coach"?`<p class="hint" style="margin:6px 0 0">L'élève choisit un camarade qui remplit ${lig?"la fiche":"les temps et mesures"} depuis son propre téléphone.</p>`:""}</div>
    <div><div class="cr-l">2. Une page…</div><div class="cr-os">${opt("pages","seance","à chaque séance","📅")}${opt("pages","cycle","pour tout le cycle","🗂️")}</div></div>
    ${lig?`<div><div class="cr-l">3. ${CR.k==="juge"?"Les critères notés":"Ce que l'on observe"} — une ligne = un critère</div><textarea data-cr="lignes" rows="5" placeholder="Un critère par ligne">${esc(CR.lignes)}</textarea>
      <div class="cr-guess">${lignesChamps(CR.lignes,TPL[CR.k].def).map(f=>`<span class="chip">${{choix:"✅ oui / non",compteur:"➕ compteur",temps:"⏱️ chrono",echelle:"⭐ note /10",nombre:"🔢 nombre",texte_long:"📝 texte"}[f.type]} · ${esc(f.label)}</span>`).join("")}</div>
      <p class="hint" style="margin:4px 0 0">Le type est deviné (« Nombre de… » → compteur, « Temps… » → chrono). Pour le forcer, terminez la ligne par (compteur), (temps), (note), (oui/non) ou (texte).</p></div>`:""}
    ${t.ex.length?`<div><div class="cr-l">${lig?4:3}. ${lig?"À ajouter":"Ce que l'élève note en plus"}</div><div class="cr-ck">${t.ex.map(([id,l])=>`<label><input type="checkbox" data-crx="${id}" ${CR.ex[id]?"checked":""}> ${esc(l)}</label>`).join("")}</div></div>`:""}
    ${CR.k!=="vierge"&&CR.k!=="juge"?`<div><div class="cr-l">${(lig?4:3)+(t.ex.length?1:0)}. Évaluation</div><div class="cr-os">${opt("note","false","Autoévaluation seulement","🙋")}${opt("note","true","Avec correction automatique","🎯")}</div></div>`:""}
    <button class="btn primary big" data-act="crGo">Créer et voir l'aperçu →</button></section>`}
function crClick(a,b){
  if(a==="crTpl"){crStart(b.dataset.k);dosGen=false;rerenderKeep();return true}
  if(a==="crBack"){CR=null;rerenderKeep();return true}
  if(a==="crIA"){CR=null;dosGen=b.dataset.m||false;rerenderKeep();return true}
  if(a==="crSet"){const k=b.dataset.k,v=b.dataset.v;CR[k]=k==="note"?v==="true":v;rerenderKeep();return true}
  if(a==="crGo"){crCreate();return true}
  if(a==="mAddBloc"&&modeleEdit){const si=+b.dataset.si,B=BLOCS[b.dataset.k];if(!B)return true;const f=B.mk(si);mutDraft(M=>M.sections[si].champs.push(f));mFocus(M0=>M0.sections[si].id+"-"+f.id);return true}
  if(a==="mPaste"&&modeleEdit){mPasteSi=mPasteSi===+b.dataset.si?null:+b.dataset.si;rerenderKeep();return true}
  if(a==="mPasteGo"&&modeleEdit){const si=+b.dataset.si,ta=$("#mp-"+si),M=modeleEdit.draft,co=M.partage==="coach";const fs=lignesChamps(ta&&ta.value,"check",false);if(!fs.length){toast("Écrivez au moins une ligne.");return true}mPasteSi=null;mutDraft(D=>D.sections[si].champs.push(...fs));toast(fs.length+" case"+(fs.length>1?"s":"")+" ajoutée"+(fs.length>1?"s":"")+(co?" — cochez « Remplie par le coach » si besoin":""));return true}
  return false}
function crField(el,e){if(el.dataset.cr!==undefined){const k=el.dataset.cr;if(k==="lignes"){CR.lignes=el.value;if(e.type==="input"){clearTimeout(crField.t);crField.t=setTimeout(()=>{const g=document.querySelector(".cr-guess");if(g)g.innerHTML=lignesChamps(CR.lignes,TPL[CR.k].def).map(f=>`<span class="chip">${{choix:"✅ oui / non",compteur:"➕ compteur",temps:"⏱️ chrono",echelle:"⭐ note /10",nombre:"🔢 nombre",texte_long:"📝 texte"}[f.type]} · ${esc(f.label)}</span>`).join("")},250)}return true}
    CR[k]=Math.max(1,Math.min(30,parseInt(el.value)||1));return true}
  if(el.dataset.crx!==undefined){if(e.type==="change")CR.ex[el.dataset.crx]=el.checked;return true}
  return false}
let mPasteSi=null;
function vBlocs(si){return`<div class="bloc-pal"><span class="hint" style="width:100%">Ajouter :</span>${Object.entries(BLOCS).map(([k,B])=>`<button class="btn small" data-act="mAddBloc" data-k="${k}" data-si="${si}">${B.ic} ${B.lab}</button>`).join("")}<button class="btn small" data-act="mPaste" data-si="${si}">📋 Une liste (une ligne = une case)</button></div>
  ${mPasteSi===si?`<div class="stack" style="gap:6px;margin-top:8px"><textarea id="mp-${si}" rows="4" placeholder="Dos droit pendant le squat&#10;Nombre de répétitions valides&#10;Temps de gainage tenu"></textarea><p class="hint" style="margin:0">Type deviné pour chaque ligne ; forcez-le avec (compteur), (temps), (note), (oui/non), (texte) en fin de ligne.</p><button class="btn primary small" data-act="mPasteGo" data-si="${si}" style="justify-self:start">Ajouter ces cases</button></div>`:""}`}
/* Aperçu en direct à côté de l'éditeur */
function liveRefresh(){const box=$("#m-live");if(!box||!modeleEdit)return;setPreview();box.innerHTML=gSeance(curS())}
function liveSoon(){clearTimeout(liveSoon.t);liveSoon.t=setTimeout(liveRefresh,350)}
function mFocus(fn){setTimeout(()=>{try{const el=document.getElementById("mf-"+fn(modeleEdit.draft));if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("flash");const i=el.querySelector("input");if(i){i.focus({preventScroll:true});i.select&&i.select()}setTimeout(()=>el.classList.remove("flash"),1400)}}catch(x){}},60)}
document.addEventListener("click",e=>{const live=e.target.closest("#m-live");if(!live||!modeleEdit)return;const t=e.target.closest("[id^='g-']")||(e.target.closest(".field,.gf,label,section,div")||live).querySelector("[id^='g-']");if(!t)return;
  const id=t.id.slice(2),el=document.getElementById("mf-"+id);if(!el)return;if(modeleEdit.tab!=="seance"){return}el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1400)});


/* ---------- Didacticiel « ? » des pages de carnet : écrans successifs générés depuis la page ---------- */
const TUTO_T={pseudo:"Cette case se remplit toute seule avec le pseudo : jamais de nom ni de prénom.",calcul:"Cette case se calcule toute seule à partir des cases au-dessus : tu n'as rien à écrire.",texte:"Écris une réponse courte.",texte_long:"Écris quelques phrases avec tes mots.",nombre:"Tape le nombre (le pavé numérique s'ouvre).",temps:"Tape le temps en minutes:secondes, par ex. 1:30.",choix:"Choisis la réponse dans la liste.",case:"Coche la case quand c'est fait.",
  echelle:"Choisis la valeur qui correspond le mieux.",compteur:"Touche + à chaque fois, − si tu t'es trompé.",tableau:"Remplis une ligne à la fois ; ajoute une ligne avec le bouton +.",passages:"Note ton temps à la fin de chaque tour.",exercices:"Une ligne par exercice : nom, répétitions, charge…",resume:"Se remplit tout seul à partir de tes réponses."};
function tutoInject(){if(!["carnet","coach","modele"].includes(route.name))return;
  document.querySelectorAll("#main .stack.seance .hero-top").forEach(h=>{if(h.closest("#m-live")||h.querySelector(".tuto-q"))return;
    h.insertAdjacentHTML("beforeend",`<button type="button" class="tuto-q" aria-label="Comment remplir cette page ?" title="Comment remplir cette page ?">?</button>`)})}
function tutoSteps(root){const M=typeof MOD!=="undefined"?MOD:null,st=[],coachPage=route.name==="coach";
  const hero=root.querySelector(".hero");
  if(hero){let t=coachPage?"Tu es le coach : tu remplis les cases de ton camarade depuis ton téléphone. Tout est enregistré tout seul.":"Cette page est ton carnet. Tes réponses sont enregistrées automatiquement, même sans réseau au gymnase.";
    if(!coachPage&&M){t+=M.pages==="cycle"?" Tu complètes la même page pendant tout le cycle.":M.pages==="plusieurs"?" Tu peux la compléter sur plusieurs séances.":" Tu crées une nouvelle page à chaque séance.";if(M.partage==="groupe")t+=" Ton groupe remplit la même page.";}
    if(hero.querySelector('input[type="date"]'))t+=" En haut à droite : vérifie la date.";
    if(hero.querySelector(".pills"))t+=" Choisis ton thème du jour en touchant une pastille.";
    st.push({el:hero,ti:"👋 Bienvenue",tx:t})}
  [...root.querySelectorAll("section.card")].forEach(sec=>{if(sec.classList.contains("hero")||!sec.offsetParent)return;
    const h=sec.querySelector("h3"),titre=h?h.textContent.trim():"",m=/^gsec-(\d+)$/.exec(sec.id||""),S=m&&M?M.sections[+m[1]]:null;let tx="",lis=[];
    if(sec.classList.contains("ff-wrap")&&M){const ls=[];M.sections.forEach(S2=>S2.champs.forEach(f=>{if(f.type==="resume")return;const coach=M.partage==="coach"&&f.coach&&!coachPage;ls.push(`<li><b>${esc(f.label)}</b> — ${coach?"📣 rempli par ton coach depuis son téléphone.":esc(f.aide||TUTO_T[f.type]||"")}</li>`)}));
      st.push({el:sec,ti:(st.length)+". Ta fiche",tx:coachPage?"C'est la fiche de ton enseignant : touche les cases 📣 pour les remplir. Si la fiche est large, fais-la glisser sur le côté.":"C'est la fiche de ton enseignant, comme sur papier. Ton coach remplit les cases 📣 depuis son téléphone ; toi, tu remplis les autres. Si la fiche est large, fais-la glisser sur le côté.",lis:ls.slice(0,14)});return}
    if(S){if(sec.classList.contains("resume")){st.push({el:sec,ti:"📊 Résumé",tx:"Ce résumé se calcule tout seul à partir de ce que tu as rempli."});return}
      if(S.consigne)tx=S.consigne;
      const seen=new Set();S.champs.forEach(f=>{if(f.type==="resume")return;const coach=M.partage==="coach"&&f.coach&&!coachPage;lis.push(`<li><b>${esc(f.label)}</b> — ${coach?"📣 rempli par ton coach depuis son téléphone.":esc(f.aide||TUTO_T[f.type]||"")}</li>`);seen.add(f.type)});
      if(M.partage==="groupe"&&S.portee==="individuelle")tx+=(tx?" ":"")+"Cette partie est personnelle : chacun remplit la sienne.";}
    else if(/autoévalue/i.test(titre))tx="Pour chaque critère, touche le niveau (1 à 4) qui te correspond le mieux. Touche un niveau pour lire ce qu'il veut dire.";
    else if(/coach/i.test(sec.textContent.slice(0,200))&&sec.querySelector("select,input"))tx="Choisis le camarade qui sera ton coach : il remplira certaines cases depuis son téléphone.";
    else{const c=[];if(sec.querySelector("textarea"))c.push("écris tes réponses dans les zones de texte");if(sec.querySelector("select"))c.push("choisis dans les listes");if(sec.querySelector('input[inputmode="numeric"],input[inputmode="decimal"]'))c.push("tape les nombres et les temps (pavé numérique)");if(sec.querySelector("button.btn:not(.danger)"))c.push("utilise les boutons pour ajouter une ligne ou un tour");
      tx=c.length?c.join(", ").replace(/^./,x=>x.toUpperCase())+".":sec.querySelector(".hint")?sec.querySelector(".hint").textContent.trim().slice(0,220):"Lis cette partie attentivement."}
    st.push({el:sec,ti:(st.length)+". "+(titre||"Partie"),tx,lis})});
  const vb=root.querySelector(".valid-bar");
  if(vb&&vb.offsetParent){const go=vb.querySelector(".go-valid");st.push({el:vb,ti:"🏁 Pour finir",tx:go?"Quand tout est rempli, touche ce bouton pour valider. Attention : après, tu ne pourras plus modifier la page. Ta note apparaît alors dans l'onglet « Bilan » en haut.":"Ici s'affiche l'état de la page."})}
  return st}
let TUTO=null;
function tutoOpen(btn){const root=btn.closest(".stack.seance")||document.querySelector("#main .stack.seance");if(!root)return;const steps=tutoSteps(root);if(!steps.length)return;TUTO={steps,i:0};
  if(!document.getElementById("tuto")){document.body.insertAdjacentHTML("beforeend",`<div id="tuto" role="dialog" aria-modal="true" aria-label="Didacticiel"><div class="tuto-hole"></div><div class="tuto-card"><div class="tuto-top"><span class="tuto-n"></span><button type="button" class="tuto-x" data-tuto="x" aria-label="Fermer">✕</button></div><h3 class="tuto-ti"></h3><p class="tuto-tx"></p><ul class="tuto-li"></ul><div class="tuto-dots"></div><div class="tuto-nav"><button type="button" class="btn" data-tuto="prev">‹ Précédent</button><button type="button" class="btn primary" data-tuto="next">Suivant ›</button></div></div></div>`);
    const T=document.getElementById("tuto");T.addEventListener("click",e=>{const b=e.target.closest("[data-tuto]");if(!b){if(e.target===T||e.target.classList.contains("tuto-hole"))tutoClose();return}const a=b.dataset.tuto;if(a==="x")tutoClose();else if(a==="prev")tutoGo(TUTO.i-1);else if(a==="next"){TUTO.i>=TUTO.steps.length-1?tutoClose():tutoGo(TUTO.i+1)}else if(a==="dot")tutoGo(+b.dataset.i)});
    let x0=null;T.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true});T.addEventListener("touchend",e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)tutoGo(TUTO.i+(dx<0?1:-1))});
    document.addEventListener("keydown",e=>{if(!TUTO)return;if(e.key==="Escape")tutoClose();if(e.key==="ArrowRight")tutoGo(TUTO.i+1);if(e.key==="ArrowLeft")tutoGo(TUTO.i-1)});
    window.addEventListener("resize",()=>TUTO&&tutoPlace());window.addEventListener("scroll",()=>TUTO&&tutoPlace(),{passive:true})}
  document.getElementById("tuto").hidden=false;document.body.classList.add("tuto-on");tutoGo(0)}
function tutoClose(){TUTO=null;const T=document.getElementById("tuto");if(T)T.hidden=true;document.body.classList.remove("tuto-on")}
function tutoGo(i){if(!TUTO)return;const n=TUTO.steps.length;if(i<0||i>=n)return;TUTO.i=i;const s=TUTO.steps[i],T=document.getElementById("tuto");
  T.querySelector(".tuto-n").textContent=`Étape ${i+1} / ${n}`;T.querySelector(".tuto-ti").textContent=s.ti;T.querySelector(".tuto-tx").textContent=s.tx||"";T.querySelector(".tuto-tx").hidden=!s.tx;
  const ul=T.querySelector(".tuto-li");ul.innerHTML=(s.lis||[]).slice(0,8).join("")+((s.lis||[]).length>8?`<li>… et ${(s.lis.length-8)} autre(s)</li>`:"");ul.hidden=!(s.lis||[]).length;
  T.querySelector(".tuto-dots").innerHTML=TUTO.steps.map((_,k)=>`<button type="button" data-tuto="dot" data-i="${k}" aria-label="Étape ${k+1}" aria-current="${k===i}"></button>`).join("");
  T.querySelector('[data-tuto="prev"]').disabled=i===0;T.querySelector('[data-tuto="next"]').textContent=i===n-1?"J'ai compris ✓":"Suivant ›";
  const r=s.el.getBoundingClientRect(),vh=window.innerHeight;const top=window.scrollY+r.top-Math.max(70,Math.min(140,(vh-Math.min(r.height,vh*.5))/4));window.scrollTo({top:Math.max(0,top),behavior:"smooth"});
  tutoPlace();setTimeout(tutoPlace,350)}
function tutoPlace(){if(!TUTO)return;const s=TUTO.steps[TUTO.i],T=document.getElementById("tuto"),h=T.querySelector(".tuto-hole"),c=T.querySelector(".tuto-card"),r=s.el.getBoundingClientRect(),vh=window.innerHeight,p=6;
  h.style.cssText=`left:${r.left-p}px;top:${r.top-p}px;width:${r.width+2*p}px;height:${r.height+2*p}px`;
  const ch=c.offsetHeight,below=vh-r.bottom,above=r.top;c.classList.toggle("up",!(below>ch+20)&&above>ch+20);
  c.style.top=below>ch+20?`${Math.min(vh-ch-10,r.bottom+14)}px`:above>ch+20?`${r.top-ch-14}px`:`${vh-ch-10}px`}
document.addEventListener("click",e=>{const q=e.target.closest(".tuto-q");if(!q)return;e.preventDefault();e.stopPropagation();tutoOpen(q)},true);

/* ---------- Mises à jour de l'appli ---------- */
let majVersion=null;
const vKey=v=>String(v||"").split(/[.-]/).map(x=>String(parseInt(x)||0).padStart(5,"0")).join(".");
const newer=v=>v&&v!==APP_VERSION&&vKey(v)>vKey(APP_VERSION);
function showMaj(v){if(!newer(v))return;majVersion=v;let b=$("#maj");
  if(!b){b=document.createElement("div");b.id="maj";b.className="maj";b.setAttribute("role","status");document.body.prepend(b)}
  const q=new URLSearchParams(location.search),deja=q.get("v")===String(v);
  b.innerHTML=deja?`<span>🔄 La nouvelle version arrive : elle peut mettre quelques minutes à être disponible partout.</span><button class="btn small" id="maj-go">Réessayer</button>`:`<span>🔄 Une nouvelle version de l'appli est disponible.</span><button class="btn small" id="maj-go">Mettre à jour</button>`;
  $("#maj-go").onclick=deja?async()=>{await majCache();if(!await majJoignable()){toast("Pas de connexion internet pour l'instant");return}location.replace(location.pathname+"?v="+encodeURIComponent(v)+"&r="+Date.now())}:majNow;
  if(deja)return;
  if(document.visibilityState==="hidden")majNow()}
async function majNow(){try{await Promise.race([flush(),new Promise(r=>setTimeout(r,3000))])}catch(e){}await majCache();if(QR_BUSY)return;if(!await majJoignable()){if(document.visibilityState==="visible")toast("Pas de connexion internet : la mise à jour se fera plus tard");return}location.replace(location.pathname+"?v="+encodeURIComponent(majVersion||"")+"&u="+Date.now())}
/* 2026.12.05-5 : on ne recharge la page que si le site répond (sinon Chrome affiche la page « pas de connexion » avec le dinosaure) */
async function majJoignable(){if(navigator.onLine===false)return false;try{const r=await Promise.race([fetch("version.json?u="+Date.now(),{cache:"no-store"}),new Promise((_,j)=>setTimeout(()=>j(0),6000))]);return!!(r&&r.ok)}catch(e){return false}}
/* Force le navigateur à recharger les fichiers de l'appli (évite une ancienne copie gardée en cache) */
async function majCache(){const v=encodeURIComponent(majVersion||"");try{await Promise.race([Promise.all(["index.html","app.js","fb.js","ia.js","config.js","app.js?v="+v,"fb.js?v="+v,"ia.js?v="+v].map(u=>fetch(u,{cache:"reload"}).catch(()=>{}))),new Promise(r=>setTimeout(r,4000))])}catch(e){}}
async function checkVersion(){try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;const j=await r.json();showMaj(j.version)}catch(e){}}
let bc=null;try{bc=new BroadcastChannel("carnet-eps");bc.onmessage=e=>{const d=e.data||{};if(d.type==="hello"&&newer(d.v))showMaj(d.v);else if(d.type==="hello"&&d.v&&vKey(d.v)<vKey(APP_VERSION))bc.postMessage({type:"hello",v:APP_VERSION})};bc.postMessage({type:"hello",v:APP_VERSION})}catch(e){}
checkVersion();setInterval(checkVersion,5*60*1000);
let partant=false;window.addEventListener("pagehide",()=>{partant=true});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkVersion();else if(majVersion&&!partant&&navigator.onLine!==false)setTimeout(()=>{if(!partant&&document.visibilityState==="hidden")majNow()},1500)});

/* ---------- Pavé numérique intégré (virgule et deux-points) ---------- */
const PAD_SEL='input[inputmode="numeric"],input[inputmode="decimal"]';
const tactile=()=>{try{return matchMedia("(pointer: coarse)").matches}catch(e){return false}};
let padField=null,padEl=null;
function padPrepare(root){if(!tactile())return;(root.querySelectorAll?root:document).querySelectorAll(PAD_SEL).forEach(i=>{if(i.dataset.pad)return;i.dataset.pad=i.getAttribute("inputmode");i.setAttribute("inputmode","none");i.setAttribute("autocomplete","off")})}
function padBuild(){if(padEl)return padEl;padEl=document.createElement("div");padEl.id="pad";padEl.className="pad";padEl.hidden=true;padEl.setAttribute("role","group");padEl.setAttribute("aria-label","Pavé numérique");
  const keys=[["1"],["2"],["3"],["⌫","del"],["4"],["5"],["6"],[":","sep"],["7"],["8"],["9"],[",","sep"],["Effacer","clear"],["0"],["Suivant","next"],["OK","ok"]];
  padEl.innerHTML=`<div class="pad-top"><span id="pad-label"></span><b id="pad-val"></b></div><div class="pad-keys">${keys.map(([k,c])=>`<button type="button" class="pk${c?" "+c:""}" data-pk="${k}">${k}</button>`).join("")}</div>`;
  padEl.addEventListener("pointerdown",e=>{const b=e.target.closest("button");e.preventDefault();if(b)padKey(b.dataset.pk)});
  document.body.appendChild(padEl);return padEl}
function padLabel(i){const l=i.closest("label");if(l){const t=[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(" ").trim();if(t)return t}return i.getAttribute("aria-label")||i.placeholder||""}
function padShow(i){padBuild();padField=i;padEl.hidden=false;document.body.classList.add("pad-open");$("#pad-label").textContent=padLabel(i);padSync();setTimeout(()=>i.scrollIntoView({block:"center",behavior:"smooth"}),50)}
function padHide(){if(!padEl)return;padEl.hidden=true;document.body.classList.remove("pad-open");padField=null}
function padSync(){if(padField)$("#pad-val").textContent=padField.value||"–"}
function padSet(v){const i=padField;if(!i)return;i.value=v;i.dispatchEvent(new Event("input",{bubbles:true}));padSync()}
function padCommit(){const i=padField;if(!i)return;i.dispatchEvent(new Event("change",{bubbles:true}))}
function padKey(k){const i=padField;if(!i)return;const v=i.value||"";
  if(k==="⌫")return padSet(v.slice(0,-1));
  if(k==="Effacer")return padSet("");
  if(k==="OK"){padCommit();padHide();i.blur();return}
  if(k==="Suivant"){const all=[...document.querySelectorAll("input[data-pad]")].filter(x=>!x.disabled&&x.offsetParent);const n=all[all.indexOf(i)+1];padCommit();if(n){setTimeout(()=>{const id=n.id;const el=id?document.getElementById(id):n;(el||n).focus()},30)}else{padHide();i.blur()}return}
  if(k===","&&(/[,.]/.test(v.split(":").pop())))return;
  if(k===":"&&v.includes(":"))return;
  padSet(v+k)}
document.addEventListener("focusin",e=>{const i=e.target;if(i.matches&&i.matches("input[data-pad]")&&!i.disabled&&!i.readOnly){if(padField&&padField!==i)padCommit();padShow(i)}else if(padField&&!(padEl&&padEl.contains(i)))padHide()});
document.addEventListener("pointerdown",e=>{if(!padField)return;if(padEl.contains(e.target)||e.target===padField)return;if(!(e.target.matches&&e.target.matches("input[data-pad]"))){padCommit();padHide()}},true);
new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)padPrepare(n)});if(padField&&!document.body.contains(padField))padHide()}).observe(document.body,{childList:true,subtree:true});
padPrepare(document);


/* ====================================================================
   Course d'orientation (CA2) : formats de course, cartons de contrôle,
   correction importée par le prof (PDF, Excel, Numbers, CSV, photo via l'IA).
   - orient/{outilId} : réglages du prof (jamais lus par les élèves)
   - sessions/{sid} (kind "co") : cartons autorisés pour la séance
   - sessions/{sid}/corr/{carton} : correction, lisible par l'élève après validation de ce carton
   - sessions/{sid}/courses/{uid}_{carton} : chrono et réponses de l'élève
   ==================================================================== */
OUTILS.co={ic:"🧭",nom:"Course d'orientation"};
const CO_REP=["Haut","Bas","Gauche","Droite"];
const CO_FORMATS=[
  {id:"etoile",nom:"Étoile",ordre:"libre",limite:0,desc:"Tu pars du poste central vers une balise et tu reviens au centre avant de repartir vers la suivante."},
  {id:"circuit",nom:"Circuit",ordre:"impose",limite:0,desc:"Les balises s'enchaînent dans l'ordre du carton, du départ jusqu'à l'arrivée."},
  {id:"imbrique",nom:"Circuit imbriqué",ordre:"impose",limite:0,desc:"Plusieurs circuits se croisent sur la même carte : suis uniquement l'ordre de ton carton."},
  {id:"papillon",nom:"Papillon",ordre:"impose",limite:0,desc:"Des boucles successives repassent par le poste central (les ailes du papillon), dans l'ordre du carton."},
  {id:"score",nom:"Course au score",ordre:"libre",limite:20,desc:"Trouve le plus de balises possible avant la fin du temps limite, dans l'ordre que tu veux."}];
const CO_DEF={reponses:CO_REP,formats:CO_FORMATS,cartons:[],corr:{}};
const coId=()=>Math.random().toString(36).slice(2,8);
const coBal=v=>(Array.isArray(v)?v:String(v||"").split(/[\s,;\/→>]+|\s-\s/)).map(x=>String(x).trim().slice(0,12)).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).slice(0,80);
function normCo(o){o=o||{};
  const reponses=(Array.isArray(o.reponses)?o.reponses:CO_REP).map(x=>String(x||"").trim().slice(0,16)).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).slice(0,8);
  const formats=(Array.isArray(o.formats)&&o.formats.length?o.formats:CO_FORMATS).slice(0,12).map(f=>({id:String(f.id||coId()),nom:String(f.nom||"Format").slice(0,40),ordre:f.ordre==="impose"?"impose":"libre",limite:Math.max(0,Math.min(180,parseInt(f.limite)||0)),desc:String(f.desc||"").slice(0,300)}));
  const cartons=(Array.isArray(o.cartons)?o.cartons:[]).slice(0,80).map(c=>({id:String(c.id||coId()),nom:String(c.nom||"Carton").slice(0,40),format:formats.some(f=>f.id===c.format)?c.format:formats[0].id,balises:coBal(c.balises)}));
  const corr={};for(const c of cartons){const s=(o.corr||{})[c.id]||{};corr[c.id]={};for(const b of c.balises)if(s[b]!=null&&String(s[b]).trim())corr[c.id][b]=String(s[b]).trim().slice(0,16)}
  return{reponses,formats,cartons,corr,doc:o.doc||null}}
const CO_ARROW={haut:"↑",bas:"↓",gauche:"←",droite:"→"};
const coArrow=r=>CO_ARROW[norm(r)]||"";
const coSame=(a,b)=>!!norm(a)&&norm(a)===norm(b);
// Lit une réponse écrite dans le document du prof (H, haut, ↑, B, ←…) et la ramène à une des réponses possibles
function coNormRep(v,reps){const s=String(v??"").trim();if(!s)return"";
  const AR={"↑":"haut","⬆":"haut","⇧":"haut","▲":"haut","↓":"bas","⬇":"bas","⇩":"bas","▼":"bas","←":"gauche","⬅":"gauche","⇦":"gauche","◄":"gauche","◀":"gauche","→":"droite","➡":"droite","⇨":"droite","►":"droite","▶":"droite"};
  const n=AR[s]||AR[s[0]]||norm(s);if(!reps.length)return s.slice(0,16);
  let r=reps.find(x=>norm(x)===n);if(r)return r;
  const SYN={h:"haut",b:"bas",g:"gauche",d:"droite",up:"haut",down:"bas",left:"gauche",right:"droite",nord:"haut",sud:"bas",ouest:"gauche",est:"droite",n:"haut",s:"bas",o:"gauche",e:"droite"};
  if(SYN[n]){r=reps.find(x=>norm(x)===SYN[n]);if(r)return r}
  if(n.length<=2){const c=reps.filter(x=>norm(x).startsWith(n));if(c.length===1)return c[0]}
  return s.slice(0,16)}
function coScore(k,c,corr){const B=(k&&k.balises)||[],rep=(c&&c.rep)||{};let ok=0,nr=0;
  B.forEach(b=>{if(rep[b])nr++;if(corr&&corr[b]&&coSame(rep[b],corr[b]))ok++});
  return{n:B.length,ok,rep:nr,pending:!corr||!Object.keys(corr).length,ms:c&&c.fin&&c.debut?c.fin-c.debut:null}}
const fmtDur=ms=>{if(ms==null||isNaN(ms))return"–";const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};

/* ---------- Élève : choisir son carton, chrono, réponses, correction ---------- */
let CO=null,coTimer=null,coSaveT=null,coWake=null;
async function openCo(x,tab){RETRY=()=>openCo(x,tab);go("loading",{msg:"Ouverture de la course d'orientation…"});
  try{const all=(await fb.listSessionsOutil(me.classeId,me.profId,x.id).catch(e=>{console.warn(e);return[]})).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    const S=all.find(s=>s.active)||null;CO={x,S,all,mine:{},corr:{},tab:tab||"run",pick:null,voir:null,hist:null};
    if(S&&!me.apercu){const L=await fb.listMesCourses(S.id,me.uid);L.forEach(c=>CO.mine[c.cartonId]=c);for(const c of L.filter(c=>c.fini))await coLoadCorr(S.id,c.cartonId)}
    go("co");coTick();const r=coRun();if(r&&!r.fin)coWakeOn()}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
async function coLoadCorr(sid,cid){const k=sid+"/"+cid;if(CO.corr[k])return CO.corr[k];
  try{const d=await fb.getCorr(sid,cid);CO.corr[k]=(d&&d.rep)||null}catch(e){console.warn(e);CO.corr[k]=null}return CO.corr[k]}
const coRun=()=>CO&&CO.S?Object.values(CO.mine).find(c=>!c.fini)||null:null;
const coCarton=id=>CO&&CO.S?(CO.S.cartons||[]).find(k=>k.id===id)||null:null;
function coTick(){clearInterval(coTimer);coTimer=setInterval(()=>{
  if(route.name==="co"){const c=coRun(),el=document.getElementById("co-t");if(c&&el&&!c.fin){const t=Date.now()-c.debut,k=coCarton(c.cartonId);el.textContent=fmtDur(t);if(k&&k.limite)el.parentElement.classList.toggle("over",t>k.limite*60000)}}
  else if(route.name==="coProf")document.querySelectorAll("[data-live]").forEach(el=>el.textContent=fmtDur(Date.now()-(+el.dataset.live)));
  else{clearInterval(coTimer);coTimer=null}},1000)}
async function coWakeOn(){try{if(!coWake&&navigator.wakeLock&&document.visibilityState==="visible"){coWake=await navigator.wakeLock.request("screen");coWake.addEventListener("release",()=>{coWake=null})}}catch(e){}}
function coWakeOff(){try{if(coWake)coWake.release()}catch(e){}coWake=null}
function vCo(){const{x,S}=CO,c=coRun();
  const seg=`<div class="seg2">${[["run","Ma course"],["res","Mes résultats"]].map(([k,l])=>`<button data-act="coTab" data-t="${k}" aria-current="${CO.tab===k}">${l}</button>`).join("")}</div>`;
  let body;
  if(CO.voir)body=vCoVoir();
  else if(CO.tab==="res")body=vCoRes();
  else if(!S)body=`<section class="card co-empty"><p style="margin:0"><b>Pas de séance ouverte pour l'instant.</b><br>Ton enseignant ouvre la course d'orientation au début du cours. Tes anciennes courses sont dans « Mes résultats ».</p><button class="btn small" data-act="coReload" style="margin-top:10px">↻ Actualiser</button></section>`;
  else if(c)body=vCoRun(c);
  else if(CO.pick)body=vCoPick(coCarton(CO.pick));
  else body=vCoList();
  return`<div class="stack co-page"><div class="row"><button class="btn ghost small" data-act="coBack">← ${esc(dossierCtx&&dossier?dossier.titre:"Retour")}</button>${c?"":`<span class="spacer"></span><button class="btn ghost small" data-act="coReload" aria-label="Actualiser">↻</button>`}</div>
  <section class="class-hero co-hero"><span class="eyebrow">CA2 · ${S?`Séance du ${fmtDate(S.date)}`:"Course d'orientation"}</span><h2>🧭 ${esc(x.titre||"Course d'orientation")}</h2></section>
  ${c||CO.pick||CO.voir?"":seg}${body}</div>`}
function vCoList(){const S=CO.S,ks=S.cartons||[];
  return`<p class="hint" style="margin:0">Choisis ton carton de contrôle. Au départ, le chrono démarre : il ne s'arrête qu'à ton retour au point d'arrivée.</p>
  <div class="co-list">${ks.map(k=>{const c=CO.mine[k.id],sc=c?coScore(k,c,CO.corr[S.id+"/"+k.id]):null;
    return`<button class="co-k${c?" done":""}" data-act="${c?"coVoir":"coPick"}" data-id="${esc(k.id)}"><span class="co-ki">🗺️</span><span class="co-kt"><b>${esc(k.nom)}</b><small>${esc(k.format||"")} · ${k.balises.length} balise${k.balises.length>1?"s":""}${k.limite?` · ${k.limite} min`:""}</small></span>${c?`<span class="co-ks">${sc.pending?"✅":`${sc.ok}/${sc.n}`}<small>${fmtDur(sc.ms)}</small></span>`:`<span class="chip">Choisir →</span>`}</button>`}).join("")||'<p class="hint">Aucun carton pour cette séance.</p>'}</div>`}
function vCoPick(k){if(!k)return"";
  return`<section class="card stack co-pick" style="gap:12px"><div class="sec-h"><h3>🗺️ ${esc(k.nom)}</h3><span class="spacer"></span><span class="chip">${esc(k.format||"")}</span></div>
  ${k.desc?`<p style="margin:0">${esc(k.desc)}</p>`:""}
  <div class="co-bals">${k.balises.map((b,i)=>`<span>${k.ordre==="impose"?`<small>${i+1}</small>`:""}${esc(b)}</span>`).join("")}</div>
  <p class="hint" style="margin:0">${k.ordre==="impose"?"<b>Ordre imposé</b> : passe aux balises dans l'ordre du carton.":"<b>Ordre libre</b> : choisis ton itinéraire."}${k.limite?` Temps limite : <b>${k.limite} min</b>.`:""}</p>
  <div class="co-warn">⏱️ Quand tu touches « Départ », le chrono démarre. <b>Il ne peut pas être arrêté</b> avant ton retour au point d'arrivée.</div>
  <button class="btn primary big co-go" data-act="coStart" data-id="${esc(k.id)}">▶ Départ</button><button class="btn ghost small" data-act="coPickNo">← Choisir un autre carton</button></section>`}
function vCoRun(c){const S=CO.S,k=coCarton(c.cartonId)||{balises:[],nom:"Carton"},reps=S.reponses||[],fin=!!c.fin,nb=k.balises.filter(b=>!c.rep[b]).length;
  return`<section class="co-chrono${fin?" stop":""}${!fin&&k.limite&&Date.now()-c.debut>k.limite*60000?" over":""}"><small>${fin?"🏁 Temps de course":"⏱️ Chrono en cours · il s'arrête à ton arrivée"}</small><b id="co-t">${fmtDur((c.fin||Date.now())-c.debut)}</b>${k.limite?`<span>Temps limite : ${k.limite} min</span>`:""}</section>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>🗺️ ${esc(k.nom)}</h3><span class="spacer"></span><span class="chip">${esc(k.format||"")}</span></div>
    <p class="hint" style="margin:0">${k.ordre==="impose"?"Ordre imposé : suis l'ordre du carton.":"Ordre libre."} Pour chaque balise, note ce que tu trouves sur le poste.</p>
    <div class="co-rows">${k.balises.map((b,i)=>`<div class="co-b${c.rep[b]?" ok":""}"><div class="co-bn">${k.ordre==="impose"?`<small>${i+1}</small>`:""}<span>Balise</span><b>${esc(b)}</b></div>
      ${reps.length?`<div class="co-r">${reps.map(r=>`<button data-act="coRep" data-b="${esc(b)}" data-v="${esc(r)}" aria-pressed="${coSame(c.rep[b],r)}">${coArrow(r)?`<i>${coArrow(r)}</i>`:""}<span>${esc(r)}</span></button>`).join("")}</div>`
        :`<input class="co-in" data-co="rep" data-b="${esc(b)}" value="${esc(c.rep[b]||"")}" maxlength="16" placeholder="Code du poste" autocomplete="off">`}</div>`).join("")}</div></section>
  ${fin?`<section class="card stack" style="gap:8px">${nb?`<p class="err" style="margin:0">${nb} balise${nb>1?"s":""} sans réponse.</p>`:`<p style="margin:0">Toutes les balises ont une réponse.</p>`}<button class="btn primary big" data-act="coValider">✅ Valider mon carton</button><p class="hint" style="margin:0">Après validation, ton carton est corrigé et tes réponses ne peuvent plus être modifiées.</p></section>`
    :`<button class="btn big co-stop" data-act="coArrivee">🏁 Je suis arrivé · stopper le chrono</button>`}`}
function vCoVoir(){const{sid,cid}=CO.voir,isCur=CO.S&&sid===CO.S.id,S=isCur?CO.S:CO.all.find(s=>s.id===sid),k=S&&(S.cartons||[]).find(x=>x.id===cid);
  const c=isCur?CO.mine[cid]:((CO.hist||{})[sid]||[]).find(z=>z.cartonId===cid);if(!k||!c)return`<button class="btn" data-act="coVoirNo">← Retour</button>`;
  const C=CO.corr[sid+"/"+cid],sc=coScore(k,c,C);
  return`<section class="co-res"><div><small>${esc(k.nom)} · ${esc(k.format||"")}</small><b>${sc.pending?"Correction en attente":`${sc.ok} / ${sc.n}`}</b><span>${sc.pending?"Ton enseignant n'a pas encore saisi la correction de ce carton (ou tu n'as pas de réseau).":`balise${sc.ok>1?"s":""} juste${sc.ok>1?"s":""}`}</span></div><div class="co-rt"><small>Temps</small><b>${fmtDur(sc.ms)}</b></div></section>
  <section class="card"><table class="co-tab"><thead><tr><th>Balise</th><th>Ta réponse</th>${sc.pending?"":"<th>Correction</th><th></th>"}</tr></thead><tbody>${k.balises.map(b=>{const r=(c.rep||{})[b]||"",ok=!sc.pending&&coSame(r,C[b]);
    return`<tr class="${sc.pending?"":ok?"ok":"ko"}"><td><b>${esc(b)}</b></td><td>${r?`${coArrow(r)} ${esc(r)}`:"—"}</td>${sc.pending?"":`<td>${C[b]?`${coArrow(C[b])} ${esc(C[b])}`:"?"}</td><td>${ok?"✅":"❌"}</td>`}</tr>`}).join("")}</tbody></table></section>
  <div class="row"><button class="btn" data-act="coVoirNo">← Retour</button>${sc.pending?`<button class="btn ghost small" data-act="coReCorr">↻ Réessayer la correction</button>`:""}</div>`}
function vCoRes(){if(!CO.hist){if(!CO.histL)coLoadHist();return`<div class="center-msg"><div class="spinner"></div></div>`}
  const out=CO.all.map(S=>{const L=CO.hist[S.id]||[];if(!L.length)return"";
    return`<section class="card"><div class="sec-h"><h3>${fmtDate(S.date)}</h3>${S.active?'<span class="chip">En cours</span>':""}</div><div class="co-list">${L.map(c=>{const k=(S.cartons||[]).find(x=>x.id===c.cartonId)||{nom:"Carton",balises:[]},sc=coScore(k,c,CO.corr[S.id+"/"+c.cartonId]);
      return`<button class="co-k done" data-act="${c.fini?"coVoir":"coTab"}" data-t="run" data-sid="${S.id}" data-id="${esc(c.cartonId)}"><span class="co-ki">🗺️</span><span class="co-kt"><b>${esc(k.nom)}</b><small>${esc(k.format||"")}</small></span><span class="co-ks">${!c.fini?"En cours":sc.pending?"✅":`${sc.ok}/${sc.n}`}<small>${fmtDur(sc.ms)}</small></span></button>`}).join("")}</div></section>`}).join("");
  return out||`<section class="card"><p style="margin:0">Tu n'as pas encore fait de course d'orientation.</p></section>`}
async function coLoadHist(){CO.histL=true;const h={};
  try{for(const S of CO.all){const L=me.apercu?[]:await fb.listMesCourses(S.id,me.uid);h[S.id]=L.sort((a,b)=>(a.debut||0)-(b.debut||0));for(const c of L.filter(c=>c.fini))await coLoadCorr(S.id,c.cartonId)}}catch(e){console.warn(e)}
  CO.hist=h;CO.histL=false;if(route.name==="co")rerenderKeep()}
async function coStart(cid){if(apercuBloque())return;const S=CO.S,k=coCarton(cid);if(!k||coRun())return;
  const c={eleveUid:me.uid,login:me.login||"",profId:me.profId,classeId:me.classeId,sessionId:S.id,cartonId:cid,debut:Date.now(),fin:null,rep:{},fini:false};
  CO.mine[cid]=c;CO.pick=null;render();window.scrollTo(0,0);coWakeOn();
  try{await fb.setCourse(S.id,me.uid+"_"+cid,c)}catch(e){console.error(e);delete CO.mine[cid];coWakeOff();toast(authMsg(e));if(route.name==="co")render()}}
function coSave(c,now){if(me.apercu)return;clearTimeout(coSaveT);const run=()=>fb.updateCourse(CO.S.id,me.uid+"_"+c.cartonId,{rep:c.rep,maj:Date.now()}).catch(e=>{console.warn(e);toast(authMsg(e))});if(now)return run();coSaveT=setTimeout(run,400)}
function coSetRep(b,v,toggle){const c=coRun();if(!c||c.fini)return;v=String(v||"").trim().slice(0,16);if(!v||(toggle&&coSame(c.rep[b],v)))delete c.rep[b];else c.rep[b]=v;coSave(c)}
function coArrivee(){const c=coRun();if(!c||c.fin)return;
  confirmBox("Tu es au point d'arrivée ?","Le chrono s'arrête définitivement. Tu pourras encore vérifier tes réponses avant de valider ton carton.","Stopper le chrono",async()=>{closeModal();
    clearTimeout(coSaveT);c.fin=Date.now();coWakeOff();render();window.scrollTo(0,0);
    if(!me.apercu)fb.updateCourse(CO.S.id,me.uid+"_"+c.cartonId,{rep:c.rep,fin:c.fin,maj:Date.now()}).catch(e=>{console.warn(e);toast(authMsg(e))})})}
function coValider(){const c=coRun();if(!c||!c.fin)return;const k=coCarton(c.cartonId),nb=k?k.balises.filter(b=>!c.rep[b]).length:0;
  confirmBox("Valider ton carton ?",(nb?`Il reste <b>${nb} balise${nb>1?"s":""} sans réponse</b>. `:"")+"Après validation, tu ne pourras plus rien modifier.","Valider",async()=>{closeModal();
    clearTimeout(coSaveT);const sid=CO.S.id;c.fini=true;c.valideAt=Date.now();CO.voir={sid,cid:c.cartonId};render();window.scrollTo(0,0);
    if(me.apercu)return;
    try{await fb.updateCourse(sid,me.uid+"_"+c.cartonId,{rep:c.rep,fin:c.fin,fini:true,valideAt:c.valideAt});delete CO.corr[sid+"/"+c.cartonId];await coLoadCorr(sid,c.cartonId);if(route.name==="co")rerenderKeep()}
    catch(e){console.error(e);toast(authMsg(e))}})}
function coBack(){coWakeOff();CO=null;if(dossierCtx)openDossier(dossierCtx.id);else openActs()}
// Lien « Mes résultats » du dossier de l'activité
let qRepsDos={};
function qResItems(its){return its.filter(x=>x.t==="qcm"&&qRepsDos[x.id]).map(x=>`<div class="dl-it fiche"><span class="dl-ic">📝</span><div class="dl-t"><b>${esc(x.titre)}</b><small>Ton QCM : ${qRepsDos[x.id].essais||1} essai${(qRepsDos[x.id].essais||1)>1?"s":""}</small></div><button class="dl-go" data-act="qOpen" data-id="${x.id}">Voir ${IC.arrow}</button></div>`).join("")}
function coResItems(its){return its.filter(x=>x.t==="outil"&&x.kind==="co").map(x=>`<div class="dl-it outil"><span class="dl-ic">${IC.trophy}</span><div class="dl-t"><b>${esc(x.titre)}</b><small>Tes cartons, tes temps et la correction</small></div><button class="dl-go" data-act="coOpenRes" data-id="${x.id}">Voir ${IC.arrow}</button></div>`).join("")}

/* ---------- Prof : formats, cartons et correction (orient/{outilId}) ---------- */
let CC=null,ccSaveT=null;
async function openCoCfg(oid,from){RETRY=()=>openCoCfg(oid,from);go("loading",{msg:"Chargement des cartons…"});
  try{const it=((dossier&&dossier.items)||[]).find(x=>x.id===oid);if(!it)throw{code:"not-found"};let o=await fb.getOrient(oid).catch(()=>null);
    if(!o){o={profId:me.uid,...normCo(CO_DEF)};await fb.setOrient(oid,o)}
    CC={id:oid,it,o:normCo(o),imp:null,open:null,busy:"",msg:"",msgErr:false,saved:true,from:from||null,file:null};go("coCfg")}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
function ccSave(now){CC.saved=false;clearTimeout(ccSaveT);const s0=$("#cc-saved");if(s0)s0.textContent="Enregistrement…";
  const id=CC.id,o=CC.o,run=async()=>{try{await fb.setOrient(id,{profId:me.uid,...o,maj:new Date().toISOString()});if(CC&&CC.id===id){CC.saved=true;const s=$("#cc-saved");if(s)s.textContent="✓ Enregistré"}}catch(e){toast(authMsg(e))}};
  if(now)return run();ccSaveT=setTimeout(run,600)}
function ccBack(){clearTimeout(ccSaveT);const f=CC.from,p=CC.saved?null:ccSave(true);CC=null;Promise.resolve(p).then(()=>{if(f)openOutilProf(f.cid,f.did,f.oid);else openDossierEd(dossier.id)})}
const ccCorrN=(o,c)=>c.balises.filter(b=>o.corr[c.id]&&o.corr[c.id][b]).length;
function vCoCfg(){const o=CC.o,F=o.formats,reps=o.reponses;
  const fmt=F.map((f,i)=>`<div class="cc-f"><div class="cc-fr"><label class="f">Nom<input data-cc="f.nom" data-i="${i}" value="${esc(f.nom)}" maxlength="40"></label><label class="f">Ordre des balises<select data-cc="f.ordre" data-i="${i}"><option value="libre" ${f.ordre==="libre"?"selected":""}>Libre</option><option value="impose" ${f.ordre==="impose"?"selected":""}>Imposé</option></select></label><label class="f">Temps limite (min)<input data-cc="f.limite" data-i="${i}" inputmode="numeric" value="${f.limite||""}" placeholder="aucun"></label><button class="btn ghost small danger" data-act="ccFDel" data-i="${i}" aria-label="Supprimer le format" ${F.length<2?"disabled":""}>✕</button></div>
    <label class="f">Consigne affichée à l'élève<input data-cc="f.desc" data-i="${i}" value="${esc(f.desc)}" maxlength="300"></label></div>`).join("");
  const cartons=o.cartons.map((c,i)=>{const n=ccCorrN(o,c),open=CC.open===c.id,full=c.balises.length&&n===c.balises.length;
    return`<div class="cc-c${open?" open":""}"><div class="cc-cr"><input data-cc="c.nom" data-i="${i}" value="${esc(c.nom)}" maxlength="40" aria-label="Nom du carton"><select data-cc="c.format" data-i="${i}" aria-label="Format">${F.map(f=>`<option value="${esc(f.id)}" ${c.format===f.id?"selected":""}>${esc(f.nom)}</option>`).join("")}</select><input data-cc="c.balises" data-i="${i}" value="${esc(c.balises.join(", "))}" placeholder="ex. 4, 12, 7, 31" aria-label="Balises du carton"><button class="cc-st ${full?"ok":"ko"}" data-act="ccOpenC" data-id="${esc(c.id)}" aria-expanded="${open}">${c.balises.length?`${full?"✓":"⚠"} ${n}/${c.balises.length}`:"—"}</button><button class="btn ghost small danger" data-act="ccCDel" data-i="${i}" aria-label="Supprimer le carton">✕</button></div>
    ${open?`<div class="cc-corr">${c.balises.length?c.balises.map(b=>{const v=(o.corr[c.id]||{})[b]||"",bad=v&&reps.length&&!reps.includes(v);
      return`<div class="cc-cb${bad?" bad":""}${v?"":" vide"}"><b>${esc(b)}</b>${reps.length?`<div class="co-r sm" style="grid-template-columns:repeat(${reps.length},1fr)">${reps.map(r=>`<button data-act="ccRep" data-c="${esc(c.id)}" data-b="${esc(b)}" data-v="${esc(r)}" aria-pressed="${v===r}" title="${esc(r)}">${coArrow(r)||esc(r.slice(0,3))}</button>`).join("")}</div>${bad?`<small>« ${esc(v)} » non reconnu</small>`:""}`
        :`<input data-cc="corr" data-c="${esc(c.id)}" data-b="${esc(b)}" value="${esc(v)}" maxlength="16" aria-label="Réponse de la balise ${esc(b)}">`}</div>`}).join(""):'<p class="hint" style="margin:0">Indiquez d\'abord les balises du carton.</p>'}</div>`:""}</div>`}).join("");
  return`<div class="stack cc-page"><div class="row"><button class="btn ghost small" data-act="ccBack">← ${esc(CC.from?CC.from.nom:(dossier&&dossier.titre)||"Retour")}</button><span class="spacer"></span><span class="hint" id="cc-saved">${CC.saved?"✓ Enregistré":"Enregistrement…"}</span></div>
  <section class="class-hero"><span class="eyebrow">CA2 · ${esc((dossier&&dossier.titre)||"")}</span><h2>🧭 ${esc(CC.it.titre||"Course d'orientation")}</h2></section>
  <section class="card stack" style="gap:8px"><h3>1. Réponses possibles sur les postes</h3>
    <label class="f">Séparées par des virgules<input data-cc="reponses" value="${esc(reps.join(", "))}" placeholder="Haut, Bas, Gauche, Droite"></label>
    <p class="hint" style="margin:0">Ce sont les boutons que l'élève touche pour chaque balise (par exemple l'orientation du symbole trouvé sur le poste). Laissez vide pour que l'élève recopie un code libre (lettres, chiffres).</p></section>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>2. Formats de course</h3><span class="spacer"></span><button class="btn small" data-act="ccFAdd">+ Format</button></div>${fmt}</section>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>3. Cartons de contrôle</h3><span class="spacer"></span><button class="btn small" data-act="ccCAdd">+ Carton</button></div>
    <p class="hint" style="margin:0">Un carton = un parcours : son format et ses balises (dans l'ordre pour un format à ordre imposé). Touchez ✓ / ⚠ pour vérifier ou corriger la correction du carton.</p>
    ${o.cartons.length?`<div class="cc-cs"><div class="cc-cr cc-head"><span>Carton</span><span>Format</span><span>Balises</span><span>Corr.</span><span></span></div>${cartons}</div>`:'<p style="margin:0">Aucun carton pour l\'instant. Ajoutez-les ici, ou importez votre document de correction ci-dessous : l\'appli peut créer un carton par ligne du document.</p>'}
    <div class="row" style="gap:6px;align-items:end"><label class="f" style="width:90px">Nombre<input id="cc-nb" inputmode="numeric" value="6"></label><label class="f" style="flex:1;min-width:130px">Nom<input id="cc-pre" value="Carton" maxlength="30"></label><button class="btn small" data-act="ccCMany">+ Créer plusieurs cartons</button></div></section>
  ${vCcImport()}</div>`}
function vCcImport(){const I=CC.imp,o=CC.o,canIA=CC.file&&(/pdf$/i.test(CC.file.name)||/^image\//.test(CC.file.type));
  let h=`<section class="card stack" style="gap:10px"><h3>4. Correction des balises</h3>
   <p class="hint" style="margin:0">Importez le document qui contient la correction (PDF, Excel, Numbers, CSV ou photo). L'appli lit le tableau, puis vous reliez chaque carton à sa ligne (ou sa colonne) : la correction se remplit toute seule. Vérifiez-la ensuite carton par carton (✓ / ⚠ ci-dessus).</p>
   <label class="f">Document de correction<input type="file" id="cc-file" accept=".pdf,.xlsx,.xls,.numbers,.ods,.csv,.txt,image/*"></label>
   ${CC.busy?`<p class="hint" style="margin:0">⏳ ${esc(CC.busy)}</p>`:""}${CC.msg?`<p class="${CC.msgErr?"err":"cc-ok"}" style="margin:0">${esc(CC.msg)}</p>`:""}
   ${!I&&canIA&&!CC.busy?`<button class="btn small" data-act="ccIA" style="justify-self:start">✨ Lire le document avec l'IA</button>`:""}
   ${o.doc&&o.doc.nom?`<p class="hint" style="margin:0">Dernier document relié : ${esc(o.doc.nom)}${o.doc.date?` (${fmtDate(String(o.doc.date).slice(0,10))})`:""}</p>`:""}`;
  if(!I)return h+`</section>`;
  const T=ccTable(),lc=ccLc(T),labels=ccLignes(T),L=I.sens==="ligne"?"ligne":"colonne";
  h+=`<div class="cc-imp stack" style="gap:10px">${I.sheets.length>1?`<label class="f">Feuille / page<select data-cc="imp.si">${I.sheets.map((s,i)=>`<option value="${i}" ${I.si===i?"selected":""}>${esc(s.nom)}</option>`).join("")}</select></label>`:""}
    <div class="grid2"><label class="f">Le document est rangé…<select data-cc="imp.sens"><option value="ligne" ${I.sens==="ligne"?"selected":""}>une ligne par carton (balises en colonnes)</option><option value="col" ${I.sens==="col"?"selected":""}>une colonne par carton (balises en lignes)</option></select></label>
    <label class="f">${L[0].toUpperCase()+L.slice(1)} des numéros de balise<select data-cc="imp.h">${T.slice(0,40).map((r,i)=>`<option value="${i}" ${I.h===i?"selected":""}>${L} ${i+1} : ${esc(r.filter(Boolean).slice(0,7).join(" · ").slice(0,48))}</option>`).join("")}</select></label></div>
    ${vCcPreview(T,lc)}
    ${o.cartons.length?`<div class="stack" style="gap:6px"><b>Relier chaque carton à sa ${L}</b>${o.cartons.map(c=>`<label class="cc-map"><span>${esc(c.nom)}</span><select data-cc="imp.map" data-c="${esc(c.id)}"><option value="">— pas dans ce document —</option>${labels.map(l=>`<option value="${l.i}" ${I.map[c.id]===l.i?"selected":""}>${esc(l.lab)} · ${l.n} réponse${l.n>1?"s":""}</option>`).join("")}</select></label>`).join("")}</div>
      <div class="row"><button class="btn primary" data-act="ccApply">Relier et remplir la correction</button>${labels.some(l=>!Object.values(I.map).includes(l.i))?`<button class="btn small" data-act="ccFromDoc">+ Créer les cartons manquants</button>`:""}</div>`
    :`<button class="btn primary" data-act="ccFromDoc" style="justify-self:start">Créer un carton par ${L} du document (${labels.length})</button>`}
    ${I.ia||!canIA?"":`<p class="hint" style="margin:0">Tableau mal lu (PDF scanné, cases décalées) ? <button class="btn ghost small" data-act="ccIA">✨ Lire avec l'IA</button></p>`}</div>`;
  return h+`</section>`}
function vCcPreview(T,lc){const I=CC.imp,R=T.slice(0,14),nc=Math.min(16,Math.max(0,...R.map(r=>r.length)));
  return`<div class="scroll cc-prev"><table><tbody>${R.map((r,i)=>`<tr class="${i===I.h?"h":""}">${Array.from({length:nc},(_,j)=>`<td class="${j===lc?"lc":""}">${esc(String(r[j]||"").slice(0,14))}</td>`).join("")}</tr>`).join("")}</tbody></table>${T.length>14?`<p class="hint" style="margin:4px 0 0">… ${T.length-14} ${I.sens==="ligne"?"lignes":"colonnes"} de plus</p>`:""}</div>`}
/* Lecture du tableau importé */
const coTr=R=>{const n=Math.max(0,...R.map(r=>r.length));return Array.from({length:n},(_,j)=>R.map(r=>r[j]==null?"":r[j]))};
function coTrim(rows){let R=(rows||[]).slice(0,300).map(r=>(r||[]).slice(0,120).map(x=>String(x??"").replace(/\s+/g," ").trim()));
  R=R.filter(r=>r.some(Boolean));if(!R.length)return[];
  if(R.filter(r=>r.filter(Boolean).length>=3).length>=3)R=R.filter(r=>r.filter(Boolean).length>=2);   // titres et pieds de page
  const n=Math.max(...R.map(r=>r.length));R=R.map(r=>Array.from({length:n},(_,j)=>r[j]||""));
  const keep=[...Array(n).keys()].filter(j=>R.some(r=>r[j]));return R.map(r=>keep.map(j=>r[j]))}
function ccTable(){const I=CC.imp,R=(I.sheets[I.si]||{rows:[]}).rows;return I.sens==="col"?coTr(R):R}
const coIdLike=s=>/^(balise|bal\.?|b|n°|no)?\s*\d{1,3}[a-z]?$/i.test(String(s).trim())||/^[a-z]\d{0,2}$/i.test(String(s).trim());
function ccLc(T){const n=Math.max(0,...T.map(r=>r.length));for(let j=0;j<Math.min(n,4);j++){const col=T.map(r=>r[j]).filter(Boolean);if(col.length>=Math.max(2,T.length*.4)&&col.filter(coIdLike).length<col.length*.6)return j}return 0}
const coBk=s=>norm(s).replace(/^(balise|bal\.?|n°|no)\s*/,"").replace(/^0+(?=\d)/,"");
function ccLignes(T){const I=CC.imp,lc=ccLc(T),H=T[I.h]||[];const out=[];
  T.forEach((r,i)=>{if(i===I.h)return;let n=0;H.forEach((b,j)=>{if(j!==lc&&String(b).trim()&&String(r[j]||"").trim())n++});if(n)out.push({i,lab:String(r[lc]||"").trim()||`${I.sens==="ligne"?"Ligne":"Colonne"} ${i+1}`,n})});return out}
function ccDetect(){const I=CC.imp,R=(I.sheets[I.si]||{rows:[]}).rows;let best=null;
  for(const sens of["ligne","col"]){const T=sens==="col"?coTr(R):R,lc=ccLc(T);
    for(let i=0;i<Math.min(T.length,15);i++){const cells=T[i].filter((x,j)=>j!==lc&&x),ids=cells.filter(coIdLike).length;
      if(ids>=2&&ids>=cells.length*.6){const sc=ids*10-i*3+(T.length-1);if(!best||sc>best.sc)best={sens,h:i,sc};break}}}
  I.sens=best?best.sens:"ligne";I.h=best?best.h:0;ccAutoMap()}
function ccAutoMap(){const I=CC.imp,T=ccTable(),labels=ccLignes(T),o=CC.o,dig=s=>(String(s).match(/\d+/g)||[]).join("-");I.map={};
  for(const c of o.cartons){const l=labels.find(l=>coBk(l.lab)===coBk(c.nom))||labels.find(l=>norm(l.lab).includes(norm(c.nom))||norm(c.nom).includes(norm(l.lab)))||labels.find(l=>dig(l.lab)&&dig(l.lab)===dig(c.nom));if(l)I.map[c.id]=l.i}
  if(!Object.keys(I.map).length&&labels.length===o.cartons.length)o.cartons.forEach((c,k)=>I.map[c.id]=labels[k].i)}
function ccValsOf(T,r){const I=CC.imp,lc=ccLc(T),H=T[I.h]||[],row=T[r]||[],vals=[];H.forEach((b,j)=>{b=String(b||"").trim();if(j===lc||!b)return;const v=String(row[j]||"").trim();if(v)vals.push([b,v])});return vals}
function ccApply(){const I=CC.imp,o=CC.o,T=ccTable();let nc=0,nr=0,bad=0,miss=0;
  for(const c of o.cartons){const r=I.map[c.id];if(r==null||r==="")continue;const vals=ccValsOf(T,r),byK={};vals.forEach(([b,v])=>byK[coBk(b)]=v);
    if(!c.balises.length)c.balises=coBal(vals.map(x=>x[0]));
    const corr={...(o.corr[c.id]||{})};for(const b of c.balises){const v=byK[coBk(b)];if(v==null){miss++;continue}const x=coNormRep(v,o.reponses);corr[b]=x;nr++;if(o.reponses.length&&!o.reponses.includes(x))bad++}
    o.corr[c.id]=corr;nc++}
  if(!nc){CC.msg="Reliez au moins un carton à une ligne du document.";CC.msgErr=true;rerenderKeep();return}
  o.doc={nom:I.nom,date:new Date().toISOString(),sens:I.sens};
  CC.msg=`Correction remplie pour ${nc} carton${nc>1?"s":""} (${nr} réponses).`+(bad?` ${bad} réponse${bad>1?"s":""} non reconnue${bad>1?"s":""} : à vérifier (⚠).`:"")+(miss?` ${miss} balise${miss>1?"s":""} des cartons absente${miss>1?"s":""} du document.`:"");CC.msgErr=false;
  ccSave();rerenderKeep()}
function ccFromDoc(){const I=CC.imp,o=CC.o,T=ccTable(),used=new Set(Object.values(I.map));let n=0;
  for(const l of ccLignes(T)){if(used.has(l.i))continue;const c={id:coId(),nom:l.lab.slice(0,40),format:o.formats[0].id,balises:coBal(ccValsOf(T,l.i).map(x=>x[0]))};o.cartons.push(c);o.corr[c.id]={};I.map[c.id]=l.i;n++}
  if(n)toast(`${n} carton${n>1?"s":""} créé${n>1?"s":""} : choisissez leur format`);ccApply()}
async function ccImport(f){if(!f)return;CC.busy="Lecture du document…";CC.msg="";CC.msgErr=false;CC.file=f;CC.imp=null;rerenderKeep();
  try{const n=f.name.toLowerCase();let sheets,ia=false;
    if(/\.pdf$/.test(n)||f.type==="application/pdf")sheets=await coLirePdf(f);
    else if(/\.(csv|txt)$/.test(n))sheets=[{nom:f.name,rows:coCsv(await f.text())}];
    else if(/^image\//.test(f.type)){sheets=await ccIaSheets(f);ia=true}
    else sheets=await coLireTableur(f);
    sheets=sheets.map(s=>({nom:s.nom,rows:coTrim(s.rows)})).filter(s=>s.rows.length);
    if(!sheets.length)throw new Error(/\.pdf$/.test(n)?"Aucun texte trouvé dans ce PDF (document scanné ?). Touchez « Lire le document avec l'IA ».":"Le document semble vide.");
    CC.imp={nom:f.name,sheets,si:0,sens:"ligne",h:0,map:{},ia};ccDetect();CC.busy=""}
  catch(e){console.error(e);CC.busy="";CC.imp=null;CC.msg=e.message||String(e);CC.msgErr=true}
  if(route.name==="coCfg")rerenderKeep()}
async function ccIaSheets(f){CC.busy="L'IA lit le document (30 secondes à 1 minute)…";if(route.name==="coCfg")rerenderKeep();const ia=await import("./ia.js?v=2026.12.07-13");
  try{const mime=f.type||(/\.pdf$/i.test(f.name)?"application/pdf":"image/jpeg"),r=await ia.lireTableau({fichiers:[{mime,base64:await fileToB64(f)}],cle:IAKEY});
    return((r&&r.tableaux)||[]).map((t,i)=>({nom:t.nom||`Tableau ${i+1}`,rows:(t.lignes||[]).map(l=>(Array.isArray(l)?l:[]).map(x=>String(x??"")))}))}
  catch(e){throw new Error(ia.iaMessage(e))}}
async function ccIA(){const f=CC.file;if(!f)return;CC.msg="";CC.msgErr=false;
  try{const sheets=(await ccIaSheets(f)).map(s=>({nom:s.nom,rows:coTrim(s.rows)})).filter(s=>s.rows.length);if(!sheets.length)throw new Error("L'IA n'a trouvé aucun tableau dans ce document.");
    CC.imp={nom:f.name,sheets,si:0,sens:"ligne",h:0,map:{},ia:true};ccDetect();CC.busy=""}
  catch(e){CC.busy="";CC.msg=e.message||String(e);CC.msgErr=true}if(route.name==="coCfg")rerenderKeep()}
function coCsv(t){const L=String(t).replace(/^﻿/,"").split(/\r?\n/).filter(l=>l.trim()),f=L[0]||"",d=[";","\t",","].sort((a,b)=>f.split(b).length-f.split(a).length)[0];
  return L.map(l=>{const out=[];let cur="",q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch==='"'&&l[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch}else if(ch==='"')q=true;else if(ch===d){out.push(cur);cur=""}else cur+=ch}out.push(cur);return out})}
// PDF : texte de chaque page rangé en lignes (même hauteur) et en colonnes (même position)
async function coLirePdf(f){const pdfjs=await import(PDFJS);pdfjs.GlobalWorkerOptions.workerSrc=PDFJS_W;const doc=await pdfjs.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,sheets=[];
  for(let p=1;p<=Math.min(doc.numPages,12);p++){const tc=await(await doc.getPage(p)).getTextContent(),it=[];
    for(const i of tc.items){const s=String(i.str||"").trim();if(!s)continue;const x=i.transform[4],y=i.transform[5],w=i.width||s.length*5,h=Math.abs(i.transform[3])||10,toks=s.split(/\s+/);
      if(toks.length>=3&&toks.every(t=>t.length<=4)){let off=0;for(const t of toks){const k=s.indexOf(t,off);it.push({s:t,x:x+w*(k+t.length/2)/s.length,y,h});off=k+t.length}}
      else it.push({s,x:x+w/2,y,h})}
    if(!it.length)continue;it.sort((a,b)=>b.y-a.y);
    const lines=[];for(const i of it){const L=lines.find(l=>Math.abs(l.y-i.y)<=Math.max(2.5,i.h*.45));if(L)L.it.push(i);else lines.push({y:i.y,it:[i]})}
    const xs=[];for(const l of lines)for(const i of l.it){const C=xs.find(c=>Math.abs(c.x-i.x)<=Math.max(5,i.h*.7));if(C){C.x=(C.x*C.n+i.x)/(C.n+1);C.n++}else xs.push({x:i.x,n:1})}
    xs.sort((a,b)=>a.x-b.x);
    let rows=lines.sort((a,b)=>b.y-a.y).map(l=>{const r=new Array(xs.length).fill("");for(const i of l.it.sort((a,b)=>a.x-b.x)){let k=0,bd=1e9;xs.forEach((c,j)=>{const dd=Math.abs(c.x-i.x);if(dd<bd){bd=dd;k=j}});r[k]=r[k]?r[k]+" "+i.s:i.s}return r});
    // Fusionne les colonnes voisines jamais remplies sur la même ligne (libellés de longueurs différentes)
    for(let j=0;j<xs.length-1;){const near=xs[j+1].x-xs[j].x<40,clash=rows.some(r=>r[j]&&r[j+1]);if(near&&!clash){rows=rows.map(r=>{const m=[...r];m[j]=m[j]||m[j+1];m.splice(j+1,1);return m});xs.splice(j+1,1)}else j++}
    sheets.push({nom:`Page ${p}`,rows})}
  return sheets}
// Tableurs : lecteur .xlsx intégré (sans réseau), SheetJS pour Numbers, .xls et .ods
const XLSX_URL="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
const coScript=u=>new Promise((ok,ko)=>{const s=document.createElement("script");s.src=u;s.onload=ok;s.onerror=()=>ko(new Error("Chargement impossible"));document.head.appendChild(s)});
async function coLireTableur(f){const buf=await f.arrayBuffer(),n=f.name.toLowerCase();
  if(/\.xlsx$/.test(n)){try{return await coLireXlsx(buf)}catch(e){console.warn("xlsx intégré",e)}}
  try{if(!window.XLSX)await coScript(XLSX_URL);const wb=XLSX.read(new Uint8Array(buf),{type:"array"});return wb.SheetNames.map(s=>({nom:s,rows:XLSX.utils.sheet_to_json(wb.Sheets[s],{header:1,raw:false,defval:""})}))}
  catch(e){console.warn("SheetJS",e);if(/\.numbers$/.test(n))throw new Error("Ce fichier Numbers n'a pas pu être lu. Dans Numbers : Fichier › Exporter vers › Excel (ou PDF), puis importez ce fichier.");
    throw new Error("Ce fichier n'a pas pu être lu. Enregistrez-le en Excel (.xlsx), CSV ou PDF puis réessayez.")}}
async function coUnzip(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=u8.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("zip");
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={},td=new TextDecoder();
  for(let i=0;i<n;i++){const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true),name=td.decode(u8.subarray(p+46,p+46+nl));
    const st=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true);files[name]={meth,data:u8.subarray(st,st+csz)};p+=46+nl+xl+cl}
  return async name=>{const f=files[name];if(!f)return null;if(f.meth===0)return td.decode(f.data);return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()}}
async function coLireXlsx(buf){const get=await coUnzip(buf),P=s=>new DOMParser().parseFromString(s,"application/xml"),tags=(d,t)=>[...d.getElementsByTagName(t)];
  const ss=[],sx=await get("xl/sharedStrings.xml");if(sx)tags(P(sx),"si").forEach(si=>ss.push(tags(si,"t").map(t=>t.textContent).join("")));
  const wb=P(await get("xl/workbook.xml")),rx=await get("xl/_rels/workbook.xml.rels"),rm={};if(rx)tags(P(rx),"Relationship").forEach(r=>rm[r.getAttribute("Id")]=r.getAttribute("Target"));
  const col=ref=>{const m=/^([A-Z]+)/.exec(ref||"");let c=0;if(m)for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return c-1},out=[];
  for(const s of tags(wb,"sheet")){const rid=s.getAttribute("r:id")||[...s.attributes].find(a=>a.localName==="id")?.value,t=String(rm[rid]||"").replace(/^\/?(xl\/)?/,""),x=t&&await get("xl/"+t);if(!x)continue;const rows=[];
    tags(P(x),"row").forEach(r=>{const ri=(+r.getAttribute("r")||rows.length+1)-1,row=rows[ri]=[];tags(r,"c").forEach((c,k)=>{const j=c.getAttribute("r")?col(c.getAttribute("r")):k,ty=c.getAttribute("t"),v=tags(c,"v")[0];
      row[j]=ty==="s"?(ss[+(v&&v.textContent)]||""):ty==="inlineStr"?tags(c,"t").map(z=>z.textContent).join(""):(v?v.textContent:"")})});
    out.push({nom:s.getAttribute("name")||"Feuille",rows:Array.from(rows,r=>Array.from(r||[],z=>z||""))})}
  return out}

/* ---------- Prof : séance de la classe (cartons autorisés, résultats en direct) ---------- */
let CP=null,cpUnsub=null;
async function openCoProf(cls,d,item){RETRY=()=>openCoProf(cls,d,item);
  const[o,sessions,eleves0,vig]=await Promise.all([fb.getOrient(item.id).catch(()=>null),fb.listSessions(me.uid,cls.id,item.id),fb.listEleves(cls.id),fb.listVigie(me.uid,cls.id).catch(()=>[])]);
  const eleves=eleves0.sort((a,b)=>(a.numero||0)-(b.numero||0));
  await Promise.all(eleves.map(async e=>{if(pseudoCache[e.id])return;try{const l=await fb.getLogin(e.login);if(me.role!=="eleve")pseudoCache[e.id]=profNom(e.id,e.login);else if(l&&l.pseudo)pseudoCache[e.id]=l.pseudo}catch(x){}}));
  sessions.sort((a,b)=>String(b.date).localeCompare(String(a.date)));const O=normCo(o||CO_DEF);
  CP={cls,d,item,o:O,sessions,eleves,vig:Object.fromEntries(vig.map(v=>[v.id,v])),S:null,courses:[],corr:{},editSel:false,draftDate:dloc(Date.now())};
  const act=sessions.find(s=>s.active);if(act)await cpShow(act);else go("coProf");coTick()}
async function cpShow(S){if(cpUnsub){cpUnsub();cpUnsub=null}CP.S=S;CP.courses=[];CP.corr={};CP.editSel=false;
  try{(await fb.listCorr(S.id)).forEach(c=>CP.corr[c.id]=c.rep||{})}catch(e){console.warn(e)}
  cpUnsub=fb.watchCourses(S.id,L=>{if(!CP||CP.S!==S)return;CP.courses=L;if(route.name==="coProf")rerenderKeep()});go("coProf");coTick()}
const cpCartons=sel=>sel.map(c=>{const f=CP.o.formats.find(f=>f.id===c.format)||{};return{id:c.id,nom:c.nom,balises:c.balises,format:f.nom||"",ordre:f.ordre||"libre",limite:f.limite||0,desc:f.desc||""}});
async function cpSendCorr(S,ids){for(const id of ids){const rep=CP.o.corr[id]||{};await fb.setCorr(S.id,id,{rep});CP.corr[id]=rep}}
function vCpSel(sel){const o=CP.o;return`<div class="cp-sel">${o.cartons.filter(c=>c.balises.length).map(c=>{const n=ccCorrN(o,c),f=o.formats.find(f=>f.id===c.format);
  return`<label><input type="checkbox" class="cp-ck" value="${esc(c.id)}" ${sel.includes(c.id)?"checked":""}><span><b>${esc(c.nom)}</b> <span class="hint">${esc(f?f.nom:"")} · ${c.balises.length} balises · ${n===c.balises.length?"correction ✓":`<span class="cp-warn">correction ${n}/${c.balises.length}</span>`}</span></span></label>`}).join("")}</div>`}
const vgDayCell=(uid,date)=>{const v=CP.vig[uid],j=v&&v.j&&v.j[date];if(!j)return`<span class="hint">0</span>`;return`${j.n?`<b class="vg-hot">${j.n}</b>`:"0"}${j.nv?` <span class="hint" title="À confirmer (iPhone)">+${j.nv}?</span>`:""}`};
function vCoProf(){const{cls,d,item,o,S}=CP,ok=o.cartons.filter(c=>c.balises.length);let body="";
  if(!ok.length)body=`<section class="card stack" style="gap:8px"><h3>Préparez d'abord vos cartons</h3><p style="margin:0">Indiquez vos formats de course et vos cartons de contrôle, puis importez votre document de correction.</p><button class="btn primary" data-act="cpCfg" style="justify-self:start">🗺️ Cartons et correction</button></section>`;
  if(S){const by={};CP.courses.forEach(c=>{(by[c.eleveUid]=by[c.eleveUid]||[]).push(c)});const K=id=>(S.cartons||[]).find(k=>k.id===id)||{nom:"?",balises:[]};
    const rows=CP.eleves.map(e=>{const L=(by[e.id]||[]).sort((a,b)=>(a.debut||0)-(b.debut||0)),who=`<td>${e.numero}</td><td>${esc(profNom(e.id,e.login))}</td>`;
      if(!L.length)return`<tr class="none">${who}<td colspan="3" class="hint">Pas encore parti</td><td>${vgDayCell(e.id,S.date)}</td><td></td></tr>`;
      return L.map((c,j)=>{const k=K(c.cartonId),sc=coScore(k,c,CP.corr[c.cartonId]);
        const st=!c.fin?`<span class="cp-run">⏱️ <span data-live="${c.debut}">${fmtDur(Date.now()-c.debut)}</span></span>`:!c.fini?"🏁 Arrivé, pas validé":sc.pending?"✅ Validé · correction ?":`<b>${sc.ok}/${sc.n}</b>`;
        return`<tr>${j?"<td></td><td></td>":who}<td>${esc(k.nom)}</td><td>${st}</td><td>${c.fin?fmtDur(c.fin-c.debut):""}</td><td>${j?"":vgDayCell(e.id,S.date)}</td><td><button class="btn ghost small" data-act="cpDelC" data-id="${esc(c.id)}" aria-label="Annuler cette course" title="Annuler : l'élève pourra refaire ce carton">↺</button></td></tr>`}).join("")}).join("");
    const nv=CP.courses.filter(c=>c.fini).length,nr=CP.courses.filter(c=>!c.fin).length;
    body+=`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>${S.active?"🟢 Séance ouverte aux élèves":"Séance du "+fmtDate(S.date)}</h3><span class="spacer"></span>${S.active?`<button class="btn danger small" data-act="cpClose">Clôturer</button>`:`<button class="btn small" data-act="cpReopen">Rouvrir</button>`}</div>
      ${CP.editSel?`<div><b>Cartons autorisés</b>${vCpSel(CP.editSel)}</div><div class="row"><button class="btn primary small" data-act="cpSelSave">Enregistrer</button><button class="btn ghost small" data-act="cpSelNo">Annuler</button></div>`
        :`<div class="pchips">${(S.cartons||[]).map(k=>`<span class="chip">${esc(k.nom)} · ${esc(k.format)} · ${k.balises.length} bal.</span>`).join("")}</div>
        <div class="row"><button class="btn small" data-act="cpSelEd">Modifier les cartons autorisés</button><button class="btn small" data-act="cpCorr">Renvoyer la correction</button><button class="btn ghost small" data-act="cpCfg">🗺️ Cartons et correction</button></div>`}</section>
    <section class="card stack" style="gap:8px"><div class="sec-h"><h3>Résultats</h3><span class="spacer"></span><span class="hint">${nv} validé${nv>1?"s":""} · ${nr} en course</span><button class="btn small" data-act="cpCsv">Export CSV</button></div>
      <div class="scroll"><table class="ids cp-tab"><thead><tr><th>N°</th><th>Élève</th><th>Carton</th><th>Résultat</th><th>Temps</th><th title="Sorties de l'appli ce jour-là">📵</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="hint" style="margin:0">Mise à jour en direct. ↺ annule une course : l'élève pourra refaire ce carton. 📵 : sorties de l'appli pendant le créneau d'EPS ce jour-là (onglet « Téléphone » de la classe).</p></section>
    <button class="btn ghost small" data-act="cpNew" style="justify-self:start">+ Préparer une nouvelle séance</button>`}
  else if(ok.length)body+=`<section class="card stack" style="gap:10px"><h3>Préparer la séance</h3><label class="f" style="max-width:200px">Date<input type="date" id="cp-date" value="${CP.draftDate}"></label>
      <div><b>Cartons que les élèves peuvent utiliser</b>${vCpSel(ok.map(c=>c.id))}</div>
      <button class="btn primary big" data-act="cpOpen">Ouvrir la séance aux élèves</button></section>`;
  const hist=CP.sessions.filter(s=>!s.active&&(!S||s.id!==S.id));
  return`<div class="stack"><div class="row"><button class="btn ghost small" data-act="cpBack">← ${esc(cls.nom)}</button>${ok.length&&!S?`<span class="spacer"></span><button class="btn ghost small" data-act="cpCfg">🗺️ Cartons et correction</button>`:""}</div>
  <section class="class-hero"><span class="eyebrow">${esc(d.titre)} · ${esc(cls.nom)}</span><h2>🧭 ${esc(item.titre||"Course d'orientation")}</h2></section>${body}
  ${hist.length?`<section class="card"><div class="sec-h"><h3>Séances précédentes</h3></div><div class="list-s">${hist.map(s=>`<button class="s-item" data-act="cpHist" data-id="${s.id}"><div><strong>${fmtDate(s.date)}</strong><div class="hint">${(s.cartons||[]).length} carton(s)</div></div><span class="chip">Voir →</span></button>`).join("")}</div></section>`:""}</div>`}
const cpChecked=()=>[...document.querySelectorAll(".cp-ck:checked")].map(x=>x.value);
async function cpOpen(){const ids=cpChecked(),o=CP.o,sel=o.cartons.filter(c=>ids.includes(c.id)&&c.balises.length);if(!sel.length){toast("Cochez au moins un carton");return}
  const date=($("#cp-date")||{}).value||dloc(Date.now());
  try{for(const s of CP.sessions.filter(s=>s.active)){await fb.updateSession(s.id,{active:false});s.active=false}
    const S={profId:me.uid,classeId:CP.cls.id,dossierId:CP.d.id,outilId:CP.item.id,kind:"co",titre:CP.item.titre||"Course d'orientation",date,active:true,reponses:o.reponses,cartons:cpCartons(sel)};
    S.id=await fb.createSession(S);await cpSendCorr(S,sel.map(c=>c.id));CP.sessions.unshift(S);toast("Séance ouverte : les élèves choisissent leur carton");await cpShow(S)}
  catch(e){console.error(e);toast(authMsg(e))}}
async function cpSelSave(){const ids=cpChecked(),sel=CP.o.cartons.filter(c=>ids.includes(c.id)&&c.balises.length);if(!sel.length){toast("Cochez au moins un carton");return}
  try{const cartons=cpCartons(sel);await fb.updateSession(CP.S.id,{cartons});await cpSendCorr(CP.S,sel.map(c=>c.id));CP.S.cartons=cartons;CP.editSel=false;toast("Cartons autorisés mis à jour");rerenderKeep()}catch(e){toast(authMsg(e))}}
async function cpCorr(){try{const o=await fb.getOrient(CP.item.id);if(o)CP.o=normCo(o);const ids=(CP.S.cartons||[]).map(k=>k.id);await cpSendCorr(CP.S,ids);toast("Correction renvoyée : les résultats sont recalculés");rerenderKeep()}catch(e){toast(authMsg(e))}}
function cpCsv(){const S=CP.S,K=id=>(S.cartons||[]).find(k=>k.id===id)||{nom:"?",balises:[]},q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
  const L=[["N°","Identifiant","Pseudo","Carton","Format","Balises justes","Balises","Temps (s)","Temps","Statut","Sorties appli","Sorties à confirmer"]];
  for(const e of CP.eleves){const v=CP.vig[e.id],j=v&&v.j&&v.j[S.date]||{};const cs=CP.courses.filter(c=>c.eleveUid===e.id);
    if(!cs.length)L.push([e.numero,e.login,profNom(e.id,e.login),"","","","","","","pas parti",j.n||0,j.nv||0]);
    for(const c of cs){const k=K(c.cartonId),sc=coScore(k,c,CP.corr[c.cartonId]);L.push([e.numero,e.login,pseudoCache[e.id]||"",k.nom,k.format,c.fini&&!sc.pending?sc.ok:"",sc.n,sc.ms!=null?Math.round(sc.ms/1000):"",fmtDur(sc.ms),!c.fin?"en course":!c.fini?"arrivé":"validé",j.n||0,j.nv||0])}}
  const blob=new Blob(["﻿"+L.map(r=>r.map(q).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=`orientation_${CP.cls.nom}_${S.date}.csv`.replace(/[^\w.\-]+/g,"_");document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ---------- Actions et champs (course d'orientation, compteur de sorties) ---------- */
function coClick(a,b){
  // Élève
  if(a==="coTab"){CO.tab=b.dataset.t;CO.voir=null;CO.pick=null;if(CO.tab==="res")CO.hist=null;rerenderKeep();return true}
  if(a==="coPick"){CO.pick=b.dataset.id;render();window.scrollTo(0,0);return true}
  if(a==="coPickNo"){CO.pick=null;render();return true}
  if(a==="coStart"){coStart(b.dataset.id);return true}
  if(a==="coRep"){coSetRep(b.dataset.b,b.dataset.v,true);rerenderKeep();return true}
  if(a==="coArrivee"){coArrivee();return true}
  if(a==="coValider"){coValider();return true}
  if(a==="coVoir"){CO.voir={sid:b.dataset.sid||(CO.S&&CO.S.id),cid:b.dataset.id};render();window.scrollTo(0,0);return true}
  if(a==="coVoirNo"){CO.voir=null;render();return true}
  if(a==="coReCorr"){const{sid,cid}=CO.voir;delete CO.corr[sid+"/"+cid];coLoadCorr(sid,cid).then(()=>rerenderKeep());return true}
  if(a==="coReload"){openCo(CO.x,CO.tab);return true}
  if(a==="coBack"){coBack();return true}
  if(a==="coOpenRes"){const x=dossierItems.find(y=>y.id===b.dataset.id);if(x)openCo(x,"res");return true}
  // Prof : cartons et correction
  if(a==="ccOpen"){openCoCfg(b.dataset.id);return true}
  if(a==="ccBack"){ccBack();return true}
  if(!CC&&/^cc/.test(a))return true;
  if(a==="ccFAdd"){CC.o.formats.push({id:coId(),nom:"Nouveau format",ordre:"libre",limite:0,desc:""});ccSave();rerenderKeep();return true}
  if(a==="ccFDel"){const f=CC.o.formats[+b.dataset.i];if(!f||CC.o.formats.length<2)return true;CC.o.formats.splice(+b.dataset.i,1);CC.o.cartons.forEach(c=>{if(c.format===f.id)c.format=CC.o.formats[0].id});ccSave();rerenderKeep();return true}
  if(a==="ccCAdd"){const c={id:coId(),nom:`Carton ${CC.o.cartons.length+1}`,format:CC.o.formats[0].id,balises:[]};CC.o.cartons.push(c);CC.o.corr[c.id]={};ccSave();rerenderKeep();return true}
  if(a==="ccCMany"){const n=Math.max(1,Math.min(40,parseInt(($("#cc-nb")||{}).value)||1)),p=(($("#cc-pre")||{}).value||"Carton").trim().slice(0,30)||"Carton",d0=CC.o.cartons.length;
    for(let k=1;k<=n;k++){const c={id:coId(),nom:`${p} ${d0+k}`,format:CC.o.formats[0].id,balises:[]};CC.o.cartons.push(c);CC.o.corr[c.id]={}}ccSave();rerenderKeep();return true}
  if(a==="ccCDel"){const c=CC.o.cartons[+b.dataset.i];if(!c)return true;confirmBox("Supprimer ce carton ?",`« ${esc(c.nom)} » et sa correction seront supprimés.`,"Supprimer",async()=>{closeModal();CC.o.cartons=CC.o.cartons.filter(x=>x.id!==c.id);delete CC.o.corr[c.id];if(CC.imp)delete CC.imp.map[c.id];ccSave();rerenderKeep()},true);return true}
  if(a==="ccOpenC"){CC.open=CC.open===b.dataset.id?null:b.dataset.id;rerenderKeep();return true}
  if(a==="ccRep"){const m=CC.o.corr[b.dataset.c]=CC.o.corr[b.dataset.c]||{};if(m[b.dataset.b]===b.dataset.v)delete m[b.dataset.b];else m[b.dataset.b]=b.dataset.v;ccSave();rerenderKeep();return true}
  if(a==="ccApply"){ccApply();return true}
  if(a==="ccFromDoc"){ccFromDoc();return true}
  if(a==="ccIA"){if(!CC.busy)ccIA();return true}
  return false}
function cpClick(a,b){if(!CP)return true;
  if(a==="cpBack"){if(cpUnsub){cpUnsub();cpUnsub=null}const c=CP.cls.id;CP=null;openClasse(c,"activites");return true}
  if(a==="cpCfg"){if(cpUnsub){cpUnsub();cpUnsub=null}dossier=CP.d;dossierCtx=null;const f={cid:CP.cls.id,did:CP.d.id,oid:CP.item.id,nom:CP.cls.nom};openCoCfg(CP.item.id,f);return true}
  if(a==="cpOpen"){cpOpen();return true}
  if(a==="cpNew"){if(cpUnsub){cpUnsub();cpUnsub=null}CP.S=null;CP.courses=[];render();return true}
  if(a==="cpHist"){const s=CP.sessions.find(z=>z.id===b.dataset.id);if(s)cpShow(s);return true}
  if(a==="cpSelEd"){CP.editSel=(CP.S.cartons||[]).map(k=>k.id);rerenderKeep();return true}
  if(a==="cpSelNo"){CP.editSel=false;rerenderKeep();return true}
  if(a==="cpSelSave"){cpSelSave();return true}
  if(a==="cpCorr"){cpCorr();return true}
  if(a==="cpCsv"){cpCsv();return true}
  if(a==="cpClose"){confirmBox("Clôturer la séance ?","Les élèves ne pourront plus commencer de carton. Ceux qui sont en course pourront encore terminer et valider. Vous pourrez la rouvrir.","Clôturer",async()=>{try{await fb.updateSession(CP.S.id,{active:false});CP.S.active=false;closeModal();toast("Séance clôturée");render()}catch(x){closeModal();toast(authMsg(x))}});return true}
  if(a==="cpReopen"){(async()=>{try{for(const s of CP.sessions.filter(z=>z.active&&z.id!==CP.S.id)){await fb.updateSession(s.id,{active:false});s.active=false}await fb.updateSession(CP.S.id,{active:true});CP.S.active=true;toast("Séance rouverte");render()}catch(x){toast(authMsg(x))}})();return true}
  if(a==="cpDelC"){const c=CP.courses.find(z=>z.id===b.dataset.id);if(!c)return true;confirmBox("Annuler cette course ?","Les réponses et le temps de l'élève pour ce carton seront effacés : il pourra le refaire.","Annuler la course",async()=>{try{await fb.deleteCourse(CP.S.id,c.id);closeModal();toast("Course annulée")}catch(x){closeModal();toast(authMsg(x))}},true);return true}
  return false}
function coField(el,e){
  if(el.dataset.co==="rep"){if(e.type==="change"||e.type==="input"){coSetRep(el.dataset.b,el.value);const row=el.closest(".co-b");if(row)row.classList.toggle("ok",!!el.value.trim())}return}
  const k=el.dataset.cc;if(k===undefined||!CC)return;const o=CC.o,i=+el.dataset.i;
  if(k==="imp.si"||k==="imp.sens"||k==="imp.h"||k==="imp.map"){if(e.type!=="change")return;const I=CC.imp;
    if(k==="imp.si"){I.si=+el.value;ccDetect()}else if(k==="imp.sens"){I.sens=el.value;I.h=0;const T=ccTable();for(let r=0;r<Math.min(T.length,15);r++){if(T[r].filter(coIdLike).length>=2){I.h=r;break}}ccAutoMap()}
    else if(k==="imp.h"){I.h=+el.value;ccAutoMap()}else{if(el.value==="")delete I.map[el.dataset.c];else I.map[el.dataset.c]=+el.value}
    rerenderKeep();return}
  if(k==="reponses"){if(e.type!=="change")return;o.reponses=normCo({...o,reponses:el.value.split(/[,;]+/)}).reponses;ccSave();rerenderKeep();return}
  if(k.startsWith("f.")){const f=o.formats[i];if(!f)return;const p=k.slice(2);f[p]=p==="limite"?Math.max(0,Math.min(180,parseInt(el.value)||0)):el.value.slice(0,p==="desc"?300:40);ccSave();if(e.type==="change"&&p==="nom")rerenderKeep();return}
  if(k.startsWith("c.")){const c=o.cartons[i];if(!c)return;const p=k.slice(2);
    if(p==="balises"){if(e.type!=="change")return;c.balises=coBal(el.value);const m=o.corr[c.id]||{};o.corr[c.id]=Object.fromEntries(Object.entries(m).filter(([b])=>c.balises.includes(b)));ccSave();rerenderKeep();return}
    c[p]=p==="nom"?el.value.slice(0,40):el.value;ccSave();return}
  if(k==="corr"){const m=o.corr[el.dataset.c]=o.corr[el.dataset.c]||{};const v=el.value.trim().slice(0,16);if(v)m[el.dataset.b]=v;else delete m[el.dataset.b];ccSave();return}}
document.addEventListener("change",e=>{if(e.target&&e.target.id==="cc-file"&&CC){ccImport(e.target.files&&e.target.files[0]);e.target.value=""}});


/* ====================================================================
   Sorties de l'appli pendant les créneaux d'EPS
   - Le prof indique les créneaux d'EPS de la classe (classes/{id}.creneaux) et un avertissement automatique (vigieCfg).
   - Pendant un créneau, chaque passage de l'appli en arrière-plan (autre appli, fermeture) est compté dans vigie/{uid}.
   - Le verrouillage de l'écran n'est pas compté : Android (Chrome) le signale à l'appli grâce à la détection
     d'inactivité, que l'élève autorise une fois. iPhone : impossible à distinguer pour une appli web,
     ces sorties sont comptées à part, « à confirmer ».
   ==================================================================== */
const JOURS_L=["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];
const dloc=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const hhmm=t=>{const d=new Date(t);return`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`};
const hmMin=s=>{const[a,b]=String(s||"").split(":");return(+a||0)*60+(+b||0)};
const VG_TXT="Ton enseignant voit que tu as quitté l'appli pendant le cours d'EPS. Pendant le cours, ton téléphone sert uniquement à ce qui est demandé.";
/* 2026.11.27-5 : message automatique activé par défaut (champ auto, l'ancien « on » était décoché par défaut) et sorties iPhone comptées */
const vgCfgOf=c=>{const v=(c&&c.vigieCfg)||{};return{on:typeof v.auto==="boolean"?v.auto:true,seuil:Math.max(1,Math.min(20,parseInt(v.seuil)||1)),nv:typeof v.nv2==="boolean"?v.nv2:true,texte:String(v.texte||VG_TXT).slice(0,400)}};
const VG={det:null,scr:"",scrAt:0,pend:null,expect:0,doc:null,perm:"",init:null,lastAv:0};
const vgOn=()=>!!(me&&me.role==="eleve"&&!me.apercu&&!VUE);
function vgCls(){return eleveClasse||(H&&H.cls)||null}
function vgCr(){const c=vgCls();if(c&&me){lsSet("vgCr",{cid:me.classeId,cr:c.creneaux||[],cfg:c.vigieCfg||null});return Array.isArray(c.creneaux)?c.creneaux:[]}const s=lsGet("vgCr",null);return s&&me&&s.cid===me.classeId?s.cr||[]:[]}
function vgCfg(){const c=vgCls();if(c)return vgCfgOf(c);const s=lsGet("vgCr",null);return vgCfgOf({vigieCfg:s&&s.cfg})}
function vgSlot(t){const d=new Date(t),j=d.getDay(),m=d.getHours()*60+d.getMinutes(),cr=vgCr();const s=cr.find(c=>+c.j===j&&hmMin(c.d)<=m&&m<hmMin(c.f));if(s)return s;
  if(!cr.length&&(eleveSessions||[]).some(x=>x.active&&x.date===dloc(t)))return{j,d:"séance",f:"la fin de la séance"};return null}
function vgHide(){if(!vgOn()||VG.pend)return;const t=Date.now(),s=vgSlot(t);if(!s)return;
  VG.pend={t,c:s.d,lock:!!(VG.det&&VG.det.screenState==="locked"),ext:t-VG.expect<20000,v:VG.det?1:0,uid:me.uid};lsSet("vgPend",VG.pend)}
function vgShow(){if(!vgOn())return;const p=VG.pend||lsGet("vgPend",null);VG.pend=null;lsSet("vgPend",null);
  if(p&&p.uid===me.uid)setTimeout(()=>vgDecide(p,false),1500);
  vgCheckAvert(false);const r=route.name==="co"&&coRun();if(r&&!r.fin)coWakeOn()}
async function vgDecide(p,ferme){const d=Date.now()-p.t;if(p.ext||d<2000||d>6*3600e3)return;
  if(p.lock||(VG.det&&VG.scrAt>=p.t-1500))return;   // l'écran a été verrouillé : pas compté
  await vgRecord({t:p.t,d,v:p.v&&!ferme?1:0,f:ferme?1:0,c:p.c})}
async function vgRecord(ev){const uid=me.uid,date=dloc(ev.t);
  if(!VG.doc||VG.doc._uid!==uid){let d=null;try{d=await fb.getVigie(uid)}catch(e){}VG.doc={...(d||{}),_uid:uid}}
  const j=VG.doc.j=VG.doc.j||{},day=j[date]=j[date]||{n:0,nv:0,ms:0,ev:[]};
  if(ev.v)day.n=(day.n||0)+1;else day.nv=(day.nv||0)+1;day.ms=(day.ms||0)+ev.d;
  day.ev=[...(day.ev||[]),{h:hhmm(ev.t),d:Math.round(ev.d/1000),v:ev.v,f:ev.f,c:ev.c}].slice(-60);
  fb.setVigie(uid,{profId:me.profId,classeId:me.classeId,login:me.login||"",j:{[date]:day},maj:Date.now()}).catch(e=>console.warn("vigie",e));
  const cfg=vgCfg();if(cfg.on&&(ev.v||cfg.nv)){const nb=day.ev.filter(x=>x.c===ev.c&&(x.v||cfg.nv)).length;if(nb>=cfg.seuil)vgWarn(cfg.texte,nb,!ev.v)}}
function vgWarn(texte,nb,doute){const go2=()=>{if(!$("#modal").hidden){setTimeout(go2,2500);return}openModal(`<div class="vg-warn"><div class="vg-ic">📵</div><h3>Tu as quitté l'appli</h3><p>${esc(texte)}</p>${nb?`<p class="hint">Sorties de l'appli pendant ce cours : <b>${nb}</b>${doute?" (si tu as seulement verrouillé ton écran, ton enseignant le verra « à confirmer »)":""}</p>`:""}<button class="btn primary" data-mact="close">J'ai compris</button></div>`)};go2()}
function vgAvertShow(d){if(!d||!vgOn())return;const a=d.avert;if(!a||!a.id||d.avertVu===a.id||VG.avShown===a.id)return;
  if(!$("#modal").hidden||document.visibilityState==="hidden"){clearTimeout(VG.avT);VG.avT=setTimeout(()=>vgAvertShow(VG.doc||d),2500);return}
  VG.avShown=a.id;if(navigator.vibrate)navigator.vibrate([150,80,150]);openModal(`<div class="vg-warn"><div class="vg-ic">✉️</div><h3>Message de ton enseignant</h3><p>${esc(a.texte)}</p><button class="btn primary" data-mact="vgVu" data-id="${esc(a.id)}">J'ai compris</button></div>`)}
function vgWatchAvert(){if(VG.wUid===me.uid)return;if(VG.w){try{VG.w()}catch(e){}}VG.wUid=me.uid;const uid=me.uid;
  try{VG.w=fb.watchVigie(uid,d=>{if(!me||me.uid!==uid||!d)return;VG.doc={...(VG.doc&&VG.doc._uid===uid?VG.doc:{}),...d,_uid:uid};vgAvertShow(d)})}catch(e){console.warn(e)}}
async function vgCheckAvert(force){if(!vgOn())return;const now=Date.now();if(!force&&now-VG.lastAv<15000)return;VG.lastAv=now;
  try{const d=await fb.getVigie(me.uid);if(!d)return;VG.doc={...d,_uid:me.uid};const a=d.avert;
    if(a&&a.id&&d.avertVu!==a.id)vgAvertShow(d)}catch(e){console.warn(e)}}
function vgVu(id){if(!vgOn()||!id)return;if(VG.doc)VG.doc.avertVu=id;fb.updateVigie(me.uid,{avertVu:id}).catch(e=>console.warn(e))}
async function vgInit(){if(!vgOn()||VG.init===me.uid)return;VG.init=me.uid;VG.doc=null;
  const p=lsGet("vgPend",null);lsSet("vgPend",null);if(p&&p.uid===me.uid)vgDecide(p,true);   // appli fermée puis rouverte
  if("IdleDetector"in window){try{const st=await navigator.permissions.query({name:"idle-detection"});VG.perm=st.state;if(st.state==="granted")await vgDet()}catch(e){VG.perm=""}if(route.name==="home")rerenderKeep()}
  vgWatchAvert();vgCheckAvert(true)}
async function vgDet(){if(VG.det)return;try{const d=new IdleDetector();d.addEventListener("change",()=>{if(d.screenState!==VG.scr){VG.scr=d.screenState;VG.scrAt=Date.now()}});await d.start({threshold:60000});VG.det=d;VG.scr=d.screenState;VG.perm="granted"}catch(e){console.warn("IdleDetector",e)}}
async function vgAsk(){try{const r=await IdleDetector.requestPermission();VG.perm=r;if(r==="granted"){await vgDet();toast("Merci ! Le verrouillage de ton écran ne sera pas compté.")}else toast("Détection refusée : tes sorties seront « à confirmer » pour ton enseignant.")}
  catch(e){VG.perm="denied";toast("Ton navigateur ne permet pas cette détection.")}rerenderKeep()}
function vgHomeCard(){if(!vgOn()||(!vgCr().length&&!vgSlot(Date.now())))return"";const s=vgSlot(Date.now()),android="IdleDetector"in window;
  if(android&&VG.perm!=="granted"&&VG.perm!=="denied")return`<section class="h2-card vg-card"><div class="vg-ct"><span>📵</span><div><b>Pendant l'EPS, ton enseignant voit quand tu quittes l'appli.</b><p>Verrouiller ton écran n'est pas compté : touche « Autoriser » pour que ton téléphone le reconnaisse.</p></div></div><button class="h-btn" data-act="vgAsk">Autoriser</button></section>`;
  if(s)return`<section class="h2-card vg-card on"><div class="vg-ct"><span>🟢</span><div><b>Cours d'EPS jusqu'à ${s.d==="séance"?"la fin de la séance":esc(s.f)}</b><p>Reste dans l'appli : si tu la quittes, ton enseignant le voit.${android&&VG.perm==="granted"?" Tu peux verrouiller ton écran.":""}</p></div></div></section>`;
  return`<p class="vg-info">📵 Pendant tes cours d'EPS, l'appli compte combien de fois tu la quittes. Ton enseignant voit ce nombre.</p>`}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")vgHide();else vgShow()});
window.addEventListener("pagehide",()=>vgHide());
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("a[href],[data-nav='home'],#maj-go"))VG.expect=Date.now()},true);
/* --- Prof : onglet « Téléphone » de la classe --- */
let VGP=null;
async function vgLoadProf(){const cid=classe.id;VGP={cid,date:dloc(Date.now()),list:{},err:""};
  try{const L=await fb.listVigie(me.uid,cid);VGP.list=Object.fromEntries(L.map(v=>[v.id,v]))}catch(e){console.warn(e);VGP.err=authMsg(e)}
  await Promise.all(eleves.map(async e=>{if(pseudoCache[e.id])return;try{const l=await fb.getLogin(e.login);if(me.role!=="eleve")pseudoCache[e.id]=profNom(e.id,e.login);else if(l&&l.pseudo)pseudoCache[e.id]=l.pseudo}catch(x){}}));
  VGP.ok=true;if(route.name==="classe"&&["vigie","seance","activites"].includes(classeTab))rerenderKeep()}
function vVgProf(part){if(!VGP||VGP.cid!==classe.id){vgLoadProf();return`<div class="center-msg"><div class="spinner"></div></div>`}if(!VGP.ok)return`<div class="center-msg"><div class="spinner"></div></div>`;
  const c=classe,cr=Array.isArray(c.creneaux)?c.creneaux:[],cfg=vgCfgOf(c),D=VGP.date;
  const dates=[...new Set([dloc(Date.now()),D,...Object.values(VGP.list).flatMap(v=>Object.keys(v.j||{}))])].sort().reverse().slice(0,40);
  const rep=getReperes(c.id),rows=eleves.map(e=>{const v=VGP.list[e.id],j=(v&&v.j&&v.j[D])||null,av=v&&v.avert,nm=rep[e.id]||"",ps=nm?"":"N°"+e.numero;
    return`<tr><td>${e.numero}</td><td><strong>${esc(nomUnique(nm||ps||e.login))}</strong><div class="hint"><code>${esc(e.login)}</code></div></td><td>${j&&j.n?`<b class="vg-hot">${j.n}</b>`:"0"}</td><td>${j&&j.nv?j.nv:"–"}</td><td>${j&&j.ms?fmtDur(j.ms):"–"}</td><td class="hint vg-h">${j&&j.ev?j.ev.slice(-8).map(x=>`${x.h}${x.v?"":"?"}${x.f?" (fermée)":""}`).join(", "):""}</td><td>${av?`<span class="hint" title="${esc(av.texte)}">${v.avertVu===av.id?"✓ lu":"envoyé"}</span>`:""}</td><td><button class="btn ghost small" data-act="vgAvert" data-id="${e.id}" data-l="${esc(e.login)}" data-n="${esc(nomUnique(nm||ps||e.login))}">✉️ Avertir</button></td></tr>`}).join("");
  const R1=`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>📵 Créneaux d'EPS de la classe</h3></div>
   <p class="hint" style="margin:0">Pendant ces créneaux, l'appli compte chaque fois que l'élève la quitte (autre appli, fermeture). Le verrouillage de l'écran n'est pas compté. En dehors, rien n'est compté. Les élèves sont informés sur leur accueil.</p>
   <div class="vg-crs">${cr.map((x,i)=>`<div class="vg-cr"><select data-vg="cr.j" data-i="${i}" aria-label="Jour">${[1,2,3,4,5,6].map(j=>`<option value="${j}" ${+x.j===j?"selected":""}>${JOURS_L[j]}</option>`).join("")}</select><input type="time" data-vg="cr.d" data-i="${i}" value="${esc(x.d)}" aria-label="Début"><span>→</span><input type="time" data-vg="cr.f" data-i="${i}" value="${esc(x.f)}" aria-label="Fin"><button class="btn ghost small danger" data-act="vgCrDel" data-i="${i}" aria-label="Supprimer le créneau">✕</button></div>`).join("")||'<p class="hint" style="margin:0">Aucun créneau : le compteur est désactivé pour cette classe.</p>'}</div>
   <button class="btn small" data-act="vgCrAdd" style="justify-self:start">+ Ajouter un créneau</button></section>
  <section class="card stack" style="gap:10px"><div class="sec-h"><h3>Avertissement automatique</h3></div>
   <label class="row" style="gap:8px;font-weight:600"><input type="checkbox" data-vg="on" ${cfg.on?"checked":""} style="width:20px;height:20px"> Afficher ce message à l'élève quand il revient dans l'appli</label>
   <div class="grid2"><label class="f">À partir de combien de sorties (dans le même cours)<input data-vg="seuil" inputmode="numeric" value="${cfg.seuil}"></label><label class="row" style="gap:8px;align-self:end"><input type="checkbox" data-vg="nv" ${cfg.nv?"checked":""} style="width:20px;height:20px"><span>Compter aussi les sorties « à confirmer » (iPhone)</span></label></div>
   <label class="f">Message<textarea data-vg="texte" rows="3" maxlength="400">${esc(cfg.texte)}</textarea></label></section>
`;const R2=`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>📵 Sorties de l'appli</h3><span class="spacer"></span><select data-vg="date" aria-label="Jour">${dates.map(x=>`<option value="${x}" ${x===D?"selected":""}>${fmtDate(x)}</option>`).join("")}</select><button class="btn ghost small" data-act="vgReload" aria-label="Actualiser">↻</button></div>
   ${VGP.err?`<p class="err" style="margin:0">${esc(VGP.err)}</p>`:""}
   <div class="scroll"><table class="ids vg-tab"><thead><tr><th>N°</th><th>Élève</th><th>Sorties</th><th title="iPhone, ou détection refusée : verrouillage possible">À confirmer</th><th>Hors appli</th><th>Heures</th><th>Message</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
   <p class="hint" style="margin:0"><b>Sorties</b> : téléphones Android qui ont autorisé la détection ; le verrouillage de l'écran y est reconnu et n'est pas compté. <b>À confirmer</b> (« ? » après l'heure) : iPhone, ou détection refusée. Le téléphone ne permet pas à une appli web de distinguer une sortie d'un verrouillage de l'écran.</p></section>`;return part==="reglages"?R1:part==="suivi"?R2:R1+R2}
async function vgSaveCls(patch){Object.assign(classe,patch);const c=classes.find(x=>x.id===classe.id);if(c)Object.assign(c,patch);try{await fb.updateClasse(classe.id,patch)}catch(e){toast(authMsg(e))}}
function vgClick(a,b){
  if(a==="vgAsk"){vgAsk();return true}
  if(a==="vgReload"){VGP=null;rerenderKeep();return true}
  if(a==="vgCrAdd"){const cr=[...(classe.creneaux||[])],l=cr[cr.length-1];cr.push(l?{j:l.j,d:l.d,f:l.f}:{j:1,d:"08:00",f:"10:00"});vgSaveCls({creneaux:cr});rerenderKeep();return true}
  if(a==="vgCrDel"){const cr=[...(classe.creneaux||[])];cr.splice(+b.dataset.i,1);vgSaveCls({creneaux:cr});rerenderKeep();return true}
  if(a==="vgAvert"){const uid=b.dataset.id,login=b.dataset.l,cfg=vgCfgOf(classe);
    openModal(`<h3>Avertir ${esc(b.dataset.n||"l'élève")}</h3><p class="hint" style="margin:0">Le message s'affiche tout de suite sur son téléphone si l'appli est ouverte, sinon dès qu'il la rouvre. Vous voyez ensuite s'il l'a lu.</p><label class="f">Message<textarea id="vg-msg" rows="4" maxlength="400">${esc(cfg.texte)}</textarea></label><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-mact="confirm">Envoyer</button></div>`,
      {type:"confirm",run:async()=>{const texte=String($("#vg-msg").value||"").trim().slice(0,400);if(!texte){closeModal();return}const avert={id:Date.now().toString(36),texte,at:Date.now()};
        try{await fb.setVigie(uid,{profId:me.uid,classeId:classe.id,login,avert});const v=VGP&&VGP.list;if(v)v[uid]={...(v[uid]||{}),avert};closeModal();toast("Message envoyé");rerenderKeep()}catch(x){closeModal();toast(authMsg(x))}}});return true}
  return false}
function vgField(el,e){if(e.type!=="change")return;const k=el.dataset.vg;
  if(k==="date"){VGP.date=el.value;rerenderKeep();return}
  if(k.startsWith("cr.")){const cr=(classe.creneaux||[]).map(x=>({...x})),x=cr[+el.dataset.i];if(!x)return;x[k.slice(3)]=k==="cr.j"?+el.value:el.value;vgSaveCls({creneaux:cr});return}
  const cfg={...vgCfgOf(classe)};if(k==="on")cfg.auto=el.checked;else if(k==="nv")cfg.nv2=el.checked;else if(k==="seuil")cfg.seuil=Math.max(1,Math.min(20,parseInt(el.value)||1));else if(k==="texte")cfg.texte=el.value.trim().slice(0,400)||VG_TXT;
  const sv={auto:cfg.auto!=null?cfg.auto:cfg.on,nv2:cfg.nv2!=null?cfg.nv2:cfg.nv,seuil:cfg.seuil,texte:cfg.texte};vgSaveCls({vigieCfg:sv})}


/* ====================================================================
   Stock : préconfigurations proposées par l'appli
   ==================================================================== */
const STOCK_INT=[{id:"int-co",integre:true,titre:"Course d'orientation",cle:actKeyOf("Course d'orientation"),ca:"CA2",signature:"Préconfiguration de l'appli",
  principe:"Course d'orientation (CA2 : adapter son déplacement à des environnements variés). L'élève choisit un carton de contrôle, un chrono impossible à arrêter démarre au départ et s'arrête à son retour au point d'arrivée. Pour chaque balise, il note la réponse trouvée sur le poste ; à la validation, le carton est corrigé automatiquement grâce au document de correction du prof.\nAFL1 : réussite des parcours (balises justes) et temps de course, sur des formats de plus en plus exigeants (étoile → circuit → papillon → course au score).\nAFL2 : choix d'itinéraire et régulation de l'allure au fil des séances (temps et réussite comparés d'un carton à l'autre).\nAFL3 : sécurité et respect des règles (retour avant la fin du temps limite, carton complet, rôles d'observateur ou de traceur).\nÀ adapter : vos cartons, votre correction et votre barème restent à saisir.",
  carnets:[],fiches:[],outils:[{kind:"co",titre:"Course d'orientation",cfg:{reponses:CO_REP,formats:CO_FORMATS}}]}];

/* ===================== QCM d'une activité (2026.11.20-10 et -11) =====================
   qcms/{id} : questions SANS les bonnes réponses (lu par les élèves).
   qcmcles/{id} : corrigé, lisible par l'élève seulement après sa première validation.
   qcmrep/{qcmId__uid} : réponses de l'élève (dernier essai + essais précédents).
   aflnotes/{classeId__activite} : notes retenues par le prof (tableau des carnets). */
const QAFL_DEF={AFL1:12,AFL2:4,AFL3:4};
const qid=()=>"q"+Math.random().toString(36).slice(2,9);
function qNorm(q){q=q||{};const afl=["AFL1","AFL2","AFL3"].includes(q.afl)?q.afl:"AFL1";
  /* 2026.11.28-2 : mode entraînement (autant d'essais que l'élève veut, publié en continu) ou examen (une seule fois, surveillé) */
  const mode=q.mode==="examen"||q.mode==="entrainement"?q.mode:(q.essais===undefined||+q.essais===1?"examen":"entrainement");
  return{titre:q.titre||"QCM",mode,afl,carnet:q.carnet||"",sur:+q.sur>0?+q.sur:QAFL_DEF[afl],partiel:!!q.partiel,montrer:q.montrer!==false,melange:!!q.melange,
    essais:mode==="examen"?1:0,garder:q.garder==="derniere"?"derniere":"meilleure",
    ...(q.banque?{banque:String(q.banque),bnum:+q.bnum||0}:{}),
    questions:(q.questions||[]).map(x=>{const type=["une","plusieurs","vf"].includes(x.type)?x.type:"une",reponses=(type==="vf"?["Vrai","Faux"]:(x.reponses||["",""])).slice(0,8).map(String);
      const o={id:x.id||qid(),type,texte:String(x.texte||""),reponses,points:+x.points>0?+x.points:1};
      // 2026.11.28-4 : image de l'énoncé (img) et des réponses (rimg, même ordre que reponses) ; nums = n° des QCM (banque de questions)
      if(x.img)o.img=String(x.img);if(type!=="vf"&&Array.isArray(x.rimg)&&x.rimg.some(Boolean))o.rimg=reponses.map((_,k)=>String(x.rimg[k]||""));
      if(Array.isArray(x.nums)){const n=[...new Set(x.nums.map(Number).filter(v=>v>0&&v<100))].sort((a,b)=>a-b);if(n.length)o.nums=n}
      return o})}}
// Réponse correcte d'une question (indices)
function qScore(Q,cle,q,sel){const bon=(cle&&cle[q.id])||[],s=(sel||[]).map(Number);
  if(!bon.length)return 0;
  if(q.type!=="plusieurs")return s.length===1&&bon.includes(s[0])?q.points:0;
  const ok=s.filter(i=>bon.includes(i)).length,ko=s.filter(i=>!bon.includes(i)).length;
  if(Q.partiel)return Math.max(0,(ok-ko)/bon.length)*q.points;
  return ok===bon.length&&!ko?q.points:0}
function qcmNote(Q,cle,rep){const max=Q.questions.reduce((a,q)=>a+q.points,0);if(!max)return{pts:0,max:0,note:0};
  const pts=Q.questions.reduce((a,q)=>a+qScore(Q,cle,q,(rep||{})[q.id]),0);return{pts,max,note:Math.round(pts/max*Q.sur*100)/100}}
// Note retenue : meilleure ou dernière de tous les essais
function qcmRetenue(Q,cle,rep){if(!rep)return null;const all=[...(rep.prec||[]).map(p=>p.r),rep.reponses].filter(Boolean);if(!all.length)return null;
  const ns=all.map(r=>qcmNote(Q,cle,r));return Q.garder==="derniere"?ns[ns.length-1]:ns.reduce((a,b)=>b.note>a.note?b:a)}
// Ordre mélangé, stable pour un élève
function qHash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function qShuffle(arr,seed){const a=arr.map((x,i)=>[x,i]);let h=qHash(seed);for(let i=a.length-1;i>0;i--){h=Math.imul(h^(h>>>15),2246822519)>>>0;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function qcmOrdre(Q,uid){const qs=Q.melange?qShuffle(Q.questions,uid+Q.titre).map(x=>x[0]):Q.questions;
  return qs.map(q=>({q,ord:Q.melange&&q.type!=="vf"?qShuffle(q.reponses,uid+q.id).map(x=>x[1]):q.reponses.map((_,i)=>i)}))}
const qPubPour=(cl,id)=>!!(cl&&(cl.qcmsPub||[]).includes(id));
const qOuvertPour=(cl,id)=>!!(cl&&((cl.seanceJour&&cl.seanceJour.date===today()&&(cl.seanceJour.qcms||[]).includes(id))||qPubPour(cl,id)));
const qEssaisRest=(Q,rep)=>Q.essais===0?Infinity:Q.essais-((rep&&rep.essais)||0);

/* ---------- Prof : éditeur ---------- */
let QE=null;
async function openQcmEd(id,opt){opt=opt||{};RETRY=()=>openQcmEd(id,opt.banque?{banque:true}:{});go("loading",{msg:opt.files?"Préparation du QCM…":"Ouverture du QCM…"});
  try{if(!dossier)throw{code:"not-found"};await loadClasses();let q=null,c=null,B=null;
    if(id&&opt.banque){B=await fb.getQcmBanque(id);if(!B)throw{code:"not-found"}}
    else if(id){[q,c]=await Promise.all([fb.getQcm(id),fb.getQcmCle(id).catch(()=>null)]);if(!q)throw{code:"not-found"}}
    const car=((dossier.items||[]).find(x=>x.t==="carnet")||{}).id||"";
    const Q=B?qNorm({titre:B.titre,mode:"entrainement",questions:B.questions}):qNorm(q||{titre:(opt.banque?"Banque · ":opt.compose?"Examen · ":"QCM · ")+dossier.titre,mode:opt.compose?"examen":"entrainement",carnet:car});
    QE={id:id||null,kind:B||opt.banque?"banque":"qcm",bq:{qcms:clone((B&&B.qcms)||{})},Q,cle:clone((B?B.cle:c&&c.cle)||{}),expl:clone((B?B.expl:c&&c.expl)||{}),dirty:!id,tab:"q",res:{},ia:{busy:false,err:""},cls:classes.filter(cl=>(cl.dossiers||[]).includes(dossier.id)),newImgs:new Set(),src:{}};
    go("qcmEd");qImgsLoad(qImgIds(Q));
    // QCM créé directement depuis un document (bouton de la page de l'activité) : l'IA part tout de suite
    if(opt.files&&opt.files.length){QE.ia.files=opt.files;QE.ia.garder=true;if(opt.files[0].name)QE.Q.titre=(QE.kind==="banque"?"Banque · ":"QCM · ")+opt.files[0].name.replace(/\.[a-z0-9]+$/i,"").slice(0,60);qeIa()}
    if(opt.compose)qePick()}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
function qeAflInfo(){const Q=QE.Q,it=dossierItems.find(x=>x.id===Q.carnet);let p=Q.afl==="AFL1"?12:4;
  if(Q.afl==="AFL1"&&it){try{const M=it.M||normModele(it.doc.modele||it.doc.brouillon);const b=M.bareme&&M.bareme.afl1;if(b&&b.max)p=b.max}catch(e){}}
  const qp=Math.min(Q.sur,p);return`L'${Q.afl} vaut ${p} points${Q.afl!=="AFL1"?" (selon la répartition choisie par l'élève, 4 par défaut)":""} : le QCM en apporte ${fmtN(qp)}${p>qp?`, les ${fmtN(p-qp)} autres viennent du carnet`:""}.`}
function vQcmEd(){const Q=QE.Q,cars=dossierItems.filter(x=>x.t==="carnet"),fis=dossierItems.filter(x=>x.t==="fiche"),EX=Q.mode==="examen",BQ=QE.kind==="banque";
  const imgBtn=(i,k,id,lab)=>id?`<button class="qe-thumb" data-act="qeImg" data-i="${i}" data-k="${k}" aria-label="${esc(lab)} : modifier l'image">${qImg(id,lab)}</button>`:`<button class="btn ghost small qe-addimg" data-act="qeImg" data-i="${i}" data-k="${k}" aria-label="${esc(lab)} : ajouter une image" title="Ajouter une image">🖼</button>`;
  const qh=Q.questions.map((q,i)=>{const bon=QE.cle[q.id]||[],L=k=>String.fromCharCode(65+k);return`<section class="card stack qe-q" style="gap:8px">
    <div class="row" style="gap:6px">${BQ?`<label class="qe-num" title="Numéro du ou des QCM qui reprennent cette question (ex. 1 ou 1,3)"><span>QCM n°</span><input data-qe="nums" data-i="${i}" value="${esc((q.nums||[]).join(","))}" placeholder="–" inputmode="numeric" aria-label="Question ${i+1} : numéro(s) de QCM"></label>`:""}<b>Question ${i+1}</b><span class="spacer"></span><select data-qe="type" data-i="${i}" aria-label="Type"><option value="une" ${q.type==="une"?"selected":""}>Une bonne réponse</option><option value="plusieurs" ${q.type==="plusieurs"?"selected":""}>Plusieurs bonnes réponses</option><option value="vf" ${q.type==="vf"?"selected":""}>Vrai / faux</option></select>
      <label class="hint" style="display:flex;gap:4px;align-items:center">Points <input data-qe="points" data-i="${i}" value="${q.points}" inputmode="decimal" style="width:50px"></label>
      <button class="btn ghost small" data-act="qeUp" data-i="${i}" aria-label="Monter">↑</button><button class="btn ghost small" data-act="qeDown" data-i="${i}" aria-label="Descendre">↓</button><button class="btn ghost small danger" data-act="qeDelQ" data-i="${i}" aria-label="Supprimer la question">✕</button></div>
    <div class="row qe-st" style="gap:6px;flex-wrap:nowrap;align-items:flex-start"><textarea data-qe="texte" data-i="${i}" rows="2" placeholder="Énoncé de la question" style="flex:1">${esc(q.texte)}</textarea>${imgBtn(i,-1,q.img,"Énoncé")}</div>
    <div class="stack" style="gap:4px">${q.reponses.map((r,k)=>`<div class="row qe-r" style="gap:6px;flex-wrap:nowrap"><label class="qe-ok" title="Bonne réponse"><input type="${q.type==="plusieurs"?"checkbox":"radio"}" name="qe-ok-${i}" data-qe="ok" data-i="${i}" data-k="${k}" ${bon.includes(k)?"checked":""}> ✓</label>
      ${q.type==="vf"?`<span style="flex:1">${esc(r)}</span>`:`<span class="qe-l">${L(k)}</span>${imgBtn(i,k,(q.rimg||[])[k],"Réponse "+L(k))}<input data-qe="rep" data-i="${i}" data-k="${k}" value="${esc(r)}" placeholder="${(q.rimg||[])[k]?"Texte sous le schéma (facultatif)":"Réponse "+L(k)}" style="flex:1;min-width:0">${q.reponses.length>2?`<button class="btn ghost small" data-act="qeDelR" data-i="${i}" data-k="${k}" aria-label="Retirer la réponse">✕</button>`:""}`}</div>`).join("")}</div>
    ${q.type!=="vf"&&q.reponses.length<8?`<button class="btn ghost small" data-act="qeAddR" data-i="${i}" style="align-self:flex-start">+ Réponse</button>`:""}
    <textarea data-qe="expl" data-i="${i}" rows="2" class="qe-expl" placeholder="💡 Explication de la bonne réponse (montrée dans la correction, facultatif)">${esc(QE.expl[q.id]||"")}</textarea>
    ${bon.length?"":`<p class="err" style="margin:0">Cochez la ou les bonnes réponses (✓).</p>`}</section>`}).join("");
  const sel=(k,opts,v)=>`<select data-qe="${k}">${opts.map(([a,l])=>`<option value="${a}" ${String(v)===String(a)?"selected":""}>${l}</option>`).join("")}</select>`;
  const modeC=`<section class="card stack" style="gap:10px"><h3>Comment les élèves font ce QCM ?</h3>
    <div class="qe-modes"><label class="qe-mode${EX?"":" on"}"><input type="radio" name="qe-mode" data-qe="mode" value="entrainement" ${EX?"":"checked"}><b>🏋️ Entraînement</b><span>L'élève le refait autant de fois qu'il veut, tant que le QCM est publié pour sa classe. Correction après chaque essai.</span></label>
      <label class="qe-mode${EX?" on":""}"><input type="radio" name="qe-mode" data-qe="mode" value="examen" ${EX?"checked":""}><b>📝 Examen</b><span>Une seule fois. S'il quitte la page avant d'avoir validé, vous recevez une alerte et son QCM est bloqué jusqu'à ce que vous le laissiez reprendre.</span></label></div>
    ${EX?`<p class="hint" style="margin:0">🔔 Gardez l'appli ouverte sur votre téléphone pendant l'examen (n'importe quelle page) : l'alerte s'affiche, avec vibration et son.${"Notification" in window&&Notification.permission==="default"?` <button class="btn ghost small" data-act="qeNotif">Activer aussi les notifications</button>`:""}</p>`:""}</section>`;
  const reg=`<section class="card stack" style="gap:10px"><h3>Réglages</h3>
    <label class="f">Titre<input data-qe="titre" value="${esc(Q.titre)}" maxlength="80"></label>
    ${EX?`<div class="grid2"><label class="f">Compte pour${sel("afl",[["AFL1","AFL1"],["AFL2","AFL2"],["AFL3","AFL3"]],Q.afl)}</label>
      <label class="f">Noté sur (points)<input data-qe="sur" value="${fmtN(Q.sur)}" inputmode="decimal"></label></div>`
    :`<p class="hint" style="margin:0">🏋️ QCM d'entraînement : <b>il ne compte pas dans la note</b>. L'élève voit seulement son score. Seuls les QCM d'examen comptent.</p>
      <label class="f">Score affiché sur (points)<input data-qe="sur" value="${fmtN(Q.sur)}" inputmode="decimal"></label>`}
    <label class="f">${EX?"Carnet où la note est reportée":"Carnet où le QCM est proposé"}<select data-qe="carnet"><option value="">— Aucun (note seule)</option>${cars.map(c=>`<option value="${c.id}" ${Q.carnet===c.id?"selected":""}>${esc(c.titre)}</option>`).join("")}</select></label>
    ${Q.carnet&&EX?`<p class="hint" style="margin:0">${qeAflInfo()}</p>`:""}
    ${EX?"":`<label class="f">Score retenu dans Correction${sel("garder",[["meilleure","Le meilleur essai"],["derniere","Le dernier essai"]],Q.garder)}</label>`}
    <label class="chk"><input type="checkbox" data-qe="partiel" ${Q.partiel?"checked":""}> Plusieurs bonnes réponses : points partiels (bonnes − fausses), sinon tout ou rien</label>
    <label class="chk"><input type="checkbox" data-qe="montrer" ${Q.montrer?"checked":""}> Montrer la correction et les explications à l'élève ${EX?"une fois le QCM validé":"après chaque essai"}</label>
    <label class="chk"><input type="checkbox" data-qe="melange" ${Q.melange?"checked":""}> Mélanger les questions et les réponses (ordre différent pour chaque élève)</label></section>`;
  const nf=(QE.ia.files||[]).length;
  const iaC=`<section class="card stack qe-ia" style="gap:8px"><h3>✨ Créer les questions avec l'IA</h3><p class="hint" style="margin:0">L'IA lit le document et écrit les questions, les bonnes réponses et les explications. Si c'est déjà un QCM, elle reprend toutes ses questions, avec ses schémas (Word : images reprises telles quelles ; PDF ou photo : schémas découpés, à vérifier). Vous vérifiez et modifiez avant de publier.</p>
    <label class="qe-pdf"><input type="file" id="qe-file" accept="application/pdf,image/*,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple hidden><span class="btn">📄 Choisir un PDF, un Word ou une photo</span><span class="hint">${nf?esc(QE.ia.files.map(f=>f.name).join(", ")):"Aucun fichier choisi"}</span></label>
    ${nf&&!QE.ia.files.every(isDocx)?`<label class="chk"><input type="checkbox" id="qe-keep" ${QE.ia.garder!==false?"checked":""}> Ranger aussi ce document dans les fiches de l'activité (les élèves pourront le relire)</label>`:""}
    <label class="f">ou une fiche déjà dans l'activité<select id="qe-fi"><option value="">—</option>${fis.map(f=>`<option value="${f.id}">${esc(f.titre)}</option>`).join("")}</select></label>
    <label class="f">ou du texte<textarea id="qe-txt" rows="3" placeholder="Collez un cours, des règles…"></textarea></label>
    <div class="grid2"><label class="f">Nombre de questions<input id="qe-nb" value="${QE.ia.nb||10}" inputmode="numeric"></label><label class="f">Consignes (facultatif)<input id="qe-cons" placeholder="niveau 2nde, règles de sécurité…"></label></div>
    <button class="btn primary" data-act="qeIa" ${QE.ia.busy?"disabled":""}>${QE.ia.busy?esc(QE.ia.etape||"L'IA écrit les questions…"):"✨ Créer les questions"}</button>${QE.ia.busy?`<button type="button" class="btn ghost small" data-act="iaStop">✕ Annuler</button>`:""}<p class="err" id="qe-err" style="margin:0">${esc(QE.ia.err||"")}</p></section>`;
  const dispo=`<section class="card stack" style="gap:8px"><h3>Publier pour les classes</h3>
    <p class="hint" style="margin:0">${EX?"Examen : le QCM est ouvert seulement aujourd'hui, pour la classe choisie.":"Entraînement : le QCM reste disponible pour la classe jusqu'à ce que vous le retiriez."} Tant qu'il n'est pas publié, les élèves ne le voient pas.</p>
    ${QE.id?(QE.cls.length?QE.cls.map(cl=>{const o=EX?qOuvertPour(cl,QE.id):qPubPour(cl,QE.id),r=QE.res[cl.id];return`<div class="qe-cl"><div class="row"><b>${esc(cl.nom)}</b><span class="hint">${o?(EX?"🟢 Examen ouvert aujourd'hui":"🟢 Publié"):"Non publié"}</span><span class="spacer"></span>
      <button class="btn small ${o?"":"primary"}" data-act="${o?"qeFermer":"qeOuvrir"}" data-c="${cl.id}">${o?(EX?"Fermer":"Retirer"):(EX?"📢 Ouvrir l'examen aujourd'hui":"📢 Publier")}</button><button class="btn small" data-act="qeRes" data-c="${cl.id}">${r?"Masquer":"Résultats"}</button></div>${r?vQeRes(cl,r):""}</div>`}).join("")
      :`<p class="hint" style="margin:0">Activez d'abord cette activité dans une classe.</p>`):`<p class="hint" style="margin:0">Enregistrez le QCM pour pouvoir le publier.</p>`}</section>`;
  const vide=!Q.questions.length;
  const bqC=BQ?vQeBanqueCard():"",fromB=!BQ&&Q.banque?`<section class="card qe-from"><p style="margin:0">📚 Ces questions viennent d'une <b>banque de questions</b> (QCM n°${Q.bnum||"?"}). Modifiez-les plutôt dans la banque : à son prochain enregistrement, les questions de ce QCM sont remplacées (vos réglages et la publication sont gardés).</p>${dossierItems.some(x=>x.id===Q.banque)?`<button class="btn small" data-act="qeOpenB" data-id="${Q.banque}">Ouvrir la banque →</button>`:""}</section>`:"";
  const pick=`<div class="row" style="gap:6px"><button class="btn" data-act="qeAddQ">+ Question</button><button class="btn" data-act="qePick">➕ Reprendre des questions d'autres QCM</button>${!BQ&&!QE.id?`<button class="btn ghost" data-act="qeToBanque">📚 Faire plusieurs QCM avec ces questions</button>`:""}</div>`;
  return`<div class="stack"><input type="file" id="qe-imgf" accept="image/*" hidden><div class="row"><button class="btn ghost small" data-act="qeBack">← ${esc(dossier.titre)}</button><span class="spacer"></span>${QE.id?`<button class="btn danger small" data-act="qeDel">Supprimer</button>`:""}${BQ?"":`<button class="btn small" data-act="qeTry">▶ Essayer</button>`}<button class="btn primary small" data-act="qeSave" ${QE.dirty?"":"disabled"}>${QE.dirty?"Enregistrer":"Enregistré ✓"}</button></div>
  <section class="class-hero"><span class="eyebrow">${BQ?`📚 Banque de questions · ${esc(dossier.titre)}`:`📝 QCM · ${esc(dossier.titre)} · ${EX?"Examen":"Entraînement"}`}</span><h2>${esc(Q.titre)}</h2></section>
  ${fromB}${BQ?(vide?iaC+bqC:bqC):(vide?iaC+modeC:modeC)+reg+dispo}${vide?"":iaC}
  <div class="sec-h"><h3>Questions (${Q.questions.length})</h3><span class="spacer"></span><span class="hint">${BQ?"Numéro de QCM à gauche de chaque question":`Total : ${fmtN(Q.questions.reduce((a,q)=>a+q.points,0))} pts → ramené sur ${fmtN(Q.sur)}`}</span></div>
  ${qh||`<p class="hint">Aucune question : ajoutez-en, reprenez-en d'autres QCM ou créez-les avec l'IA.</p>`}
  ${pick}
  ${Q.questions.length?`<div class="row qe-bas"><span class="spacer"></span><button class="btn primary" data-act="qeSave" ${QE.dirty?"":"disabled"}>${QE.dirty?"Enregistrer":"Enregistré ✓"}</button></div>`:""}</div>`}
const QX_ETAT={"en cours":"✍️ en cours",bloque:"🔒 bloqué",autorise:"✅ autorisé à reprendre",termine:"terminé"};
function vQeRes(cl,r){if(r.load)return`<p class="hint">Chargement…</p>`;if(r.err)return`<p class="err">${esc(r.err)}</p>`;
  const Q=QE.Q,EX=Q.mode==="examen"||(r.exams||[]).length,rows=r.eleves.map(e=>{const rep=r.reps.find(x=>x.eleveUid===e.id),n=rep?qcmRetenue(Q,QE.cle,rep):null,x=(r.exams||[]).find(z=>z.eleveUid===e.id),ns=x?(x.sorties||[]).length:0;
    return`<tr><td><strong>N°${e.numero}</strong>${getReperes(cl.id)[e.id]?` ${esc(getReperes(cl.id)[e.id])}`:""} <code>${esc(e.login)}</code></td><td class="n">${n?`<strong>${fmtN(n.note)}</strong><span class="hint"> / ${fmtN(Q.sur)}</span>`:"–"}</td>
    ${EX?`<td>${x?`<span class="${x.etat==="bloque"?"err":""}">${rep?"terminé":QX_ETAT[x.etat]||""}</span>${ns?`<br><span class="hint">⚠️ ${ns} sortie${ns>1?"s":""}</span>`:""}${x.etat==="bloque"?` <button class="btn small primary" data-act="qxOk" data-id="${x.id}" data-c="${cl.id}">Laisser reprendre</button>`:""}`:"–"}</td>`:`<td class="n">${rep?rep.essais||1:"–"}</td>
    <td class="hint">${rep&&(rep.prec||[]).length?[...rep.prec.slice(-6).map(p=>qcmNote(Q,QE.cle,p.r).note),qcmNote(Q,QE.cle,rep.reponses).note].map(fmtN).join(" → "):""}</td>`}
    <td>${rep||x?`<button class="btn ghost small" data-act="qeZero" data-c="${cl.id}" data-id="${QE.id}__${e.id}">Remettre à zéro</button>`:""}</td></tr>`}).join("");
  return`<div class="scroll"><table class="suivi"><thead><tr><th>Élève</th><th class="n">Note</th>${EX?"<th>Surveillance</th>":`<th class="n">Essais</th><th>Historique</th>`}<th></th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="hint">Aucun élève.</td></tr>'}</tbody></table></div>
    <p class="hint" style="margin:4px 0 0">${r.reps.length} réponse${r.reps.length>1?"s":""}${EX?" · « sortie » = l'élève a quitté la page du QCM avant de valider":` · note ${Q.garder==="derniere"?"du dernier essai":"du meilleur essai"}`}. « Remettre à zéro » efface les réponses de l'élève (absence, problème technique) : il pourra refaire le QCM s'il est ouvert.</p>`}
async function qeLoadRes(cid){if(!QE.res[cid]||QE.res[cid].err)QE.res[cid]={load:true};rerenderKeep();
  try{const[el,reps,exams]=await Promise.all([fb.listEleves(cid),fb.listQcmReps(QE.id,me.uid,cid),fb.listQcmExams(QE.id,me.uid,cid).catch(()=>[])]);QE.res[cid]={eleves:el.sort((a,b)=>(a.numero||0)-(b.numero||0)),reps,exams}}
  catch(e){QE.res[cid]={err:authMsg(e)}}if(route.name==="qcmEd")rerenderKeep()}
async function qeSave(){if(QE.kind==="banque")return qeSaveBanque();const Q=QE.Q,bad=Q.questions.findIndex(q=>!q.texte.trim()||!(QE.cle[q.id]||[]).length);
  if(!Q.questions.length){toast("Ajoutez au moins une question");return false}
  if(bad>=0){toast(`Question ${bad+1} : énoncé ou bonne réponse manquant`);return false}
  const id=QE.id||"qcm_"+Math.random().toString(36).slice(2,10),cle={},expl={};Q.questions.forEach(q=>{cle[q.id]=(QE.cle[q.id]||[]).filter(k=>k<q.reponses.length);const e=String(QE.expl[q.id]||"").trim();if(e)expl[q.id]=e.slice(0,1500)});
  try{await qeSaveImgs();await fb.setQcm(id,{profId:me.uid,dossierId:dossier.id,...clone(Q)});await fb.setQcmCle(id,{profId:me.uid,cle,expl});
    if(!QE.id){QE.id=id;await dosItems([...(dossier.items||[]),{t:"qcm",id}]);dossierItems.push({t:"qcm",id,titre:Q.titre,q:Q,pub:true})}
    else{const it=dossierItems.find(x=>x.id===id);if(it){it.titre=Q.titre;it.q=Q}}
    // Passé en examen : il n'est plus publié en continu (il s'ouvre jour par jour)
    if(Q.mode==="examen")for(const cl of QE.cls)if(qPubPour(cl,id)){const pub=(cl.qcmsPub||[]).filter(x=>x!==id);await fb.updateClasse(cl.id,{qcmsPub:pub});cl.qcmsPub=pub}
    QE.dirty=false;toast("QCM enregistré");qEntrSync();rerenderKeep();return true}catch(e){toast(authMsg(e));return false}}
// Publie / retire le QCM pour une classe : entraînement = en continu (classes.qcmsPub) ; examen = aujourd'hui (séance d'aujourd'hui)
async function qeOuvrir(cid,ouvrir){const cl=QE.cls.find(c=>c.id===cid);if(!cl)return;if(QE.dirty&&!(await qeSave()))return;
  const EX=QE.Q.mode==="examen",patch={};
  if(!EX||!ouvrir){const pub=(cl.qcmsPub||[]).filter(x=>x!==QE.id);if(ouvrir)pub.push(QE.id);if(pub.length!==(cl.qcmsPub||[]).length)patch.qcmsPub=pub}
  if(EX||!ouvrir){let sj=cl.seanceJour&&cl.seanceJour.date===today()?clone(cl.seanceJour):{date:today(),dossierId:dossier.id,titre:dossier.titre,items:[],qcms:[]};
    const avant=(sj.qcms||[]).includes(QE.id);sj.items=(sj.items||[]).filter(x=>x.id!==QE.id);sj.qcms=(sj.qcms||[]).filter(x=>x!==QE.id);
    if(ouvrir){sj.items.push({id:QE.id,t:"qcm",titre:QE.Q.titre,...(sj.dossierId!==dossier.id?{d:dossier.id}:{})});sj.qcms.push(QE.id)}
    if(ouvrir||avant)patch.seanceJour=sj}
  if(!Object.keys(patch).length){rerenderKeep();return}
  try{await fb.updateClasse(cid,patch);Object.assign(cl,patch);const c2=classes.find(c=>c.id===cid);if(c2)Object.assign(c2,patch);toast(ouvrir?(EX?`Examen ouvert aujourd'hui pour ${cl.nom}`:`QCM publié pour ${cl.nom}`):"QCM retiré");rerenderKeep()}catch(e){toast(authMsg(e))}}
async function qeIa(){const err=t=>{QE.ia.err=t;QE.ia.busy=false;QE.ia.etape="";if(route.name==="qcmEd")rerenderKeep()};
  const el=id=>document.getElementById(id),fid=(el("qe-fi")||{}).value||"",files=QE.ia.files||[],texte=((el("qe-txt")||{}).value||"").trim(),nb=Math.max(1,Math.min(30,parseInt((el("qe-nb")||{}).value)||QE.ia.nb||10)),consignes=((el("qe-cons")||{}).value||"").trim();
  if(el("qe-keep"))QE.ia.garder=el("qe-keep").checked;
  if(!fid&&!files.length&&!texte){err("Choisissez un document, une fiche ou collez un texte.");return}
  QE.ia={...QE.ia,busy:true,err:"",nb,etape:"Lecture du document…"};rerenderKeep();
  const prog=t=>{QE.ia.etape=t;if(route.name==="qcmEd")rerenderKeep()};
  try{const fichiers=[],docImgs=[],pages=[];let txt=texte,nOcc=0;
    if(fid){const f=dossierItems.find(x=>x.id===fid).f;if(f.type==="texte")txt=(txt?txt+"\n\n":"")+(f.texte||"");
      else{const parts=await fb.getFicheParts(fid);
        if(f.type==="pdf"){const b64=parts.map(p=>p.data).join(""),bin=atob(b64),u8=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u8[k]=bin.charCodeAt(k);let pg=null;try{pg=await qePagesOf([new File([u8],"fiche.pdf",{type:"application/pdf"})],prog)}catch(e){console.warn(e)}
          if(pg&&pg.length)pages.push(...pg);else fichiers.push({mime:"application/pdf",base64:b64})}
        else parts.forEach(p=>pages.push({url:`data:${p.mime||"image/jpeg"};base64,${p.data}`,ia:`data:${p.mime||"image/jpeg"};base64,${p.data}`}))}}
    // 2026.11.28-4 : Word (.docx) : texte + images extraites telles quelles ; PDF / photos : pages en images (l'IA donne le cadre de chaque schéma)
    for(const f of files.filter(isDocx)){prog("Lecture du fichier Word…");const r=await docxLire(f);r.images.forEach(im=>docImgs.push({...im,n:im.n+nOcc}));txt=(txt?txt+"\n\n":"")+r.texte.replace(/\[IMAGE (\d+)\]/g,(m,n)=>`[IMAGE ${+n+nOcc}]`);nOcc+=r.nOcc}
    const autres=files.filter(f=>!isDocx(f));for(const f of autres)if(f.size>15e6)throw new Error(`« ${f.name} » est trop lourd (15 Mo au plus).`);
    if(autres.length){let pg=null;try{pg=await qePagesOf(autres,prog)}catch(e){console.warn(e)}if(pg&&pg.length)pages.push(...pg);else for(const f of autres)fichiers.push({mime:f.type||"application/pdf",base64:await fileToB64(f)})}
    // Word + PDF en même temps : les pages partent comme simples documents (les schémas viennent du Word)
    if(docImgs.length&&pages.length){pages.splice(0).forEach(g=>fichiers.push({mime:"image/jpeg",base64:g.ia.split(",")[1]}))}
    prog("L'IA écrit les questions…");
    const ia=await import("./ia.js?v=2026.12.07-13");
    const r=await ia.genererQcm({fichiers,texte:txt,nb,consignes,cle:IAKEY,images:docImgs.slice(0,160).map(x=>({n:x.n,mime:"image/jpeg",base64:x.thumb.split(",")[1]})),pages:pages.map((g,k)=>({p:k+1,mime:"image/jpeg",base64:g.ia.split(",")[1]}))});
    prog("Préparation des schémas…");
    const idOf={},ref=async x=>{if(x==null||x===""||x===false)return"";
      if(typeof x==="number"||/^\d+$/.test(String(x))){const im=docImgs.find(z=>z.n===+x);if(!im)return"";if(!idOf[im.path])idOf[im.path]=qImgAdd(im.url);return idOf[im.path]}
      if(typeof x==="object"&&Array.isArray(x.box)&&x.box.length===4){const pg=pages[(parseInt(x.page)||1)-1];if(!pg)return"";const box=qBoxPad(x.box);try{return qImgAdd(await qCropUrl(pg.url,box),{url:pg.url,box})}catch(e){return""}}
      return""};
    const raw=r.questions||[],add=qNorm({questions:raw}).questions,parties=(r.parties||[]).map(String).filter(Boolean);let nImg=0;
    for(let k=0;k<raw.length;k++){const x=raw[k],q=add[k];if(!q)continue;
      const im=await ref(x.img);if(im){q.img=im;nImg++}
      if(q.type!=="vf"&&Array.isArray(x.reponses_img)&&x.reponses_img.some(v=>v!=null&&v!=="")){while(q.reponses.length<Math.min(8,x.reponses_img.length))q.reponses.push("");const ri=[];for(let j=0;j<q.reponses.length;j++)ri.push(await ref(x.reponses_img[j]));if(ri.some(Boolean)){q.rimg=ri;nImg+=ri.filter(Boolean).length}}
      // réponses « A », « B »… seules à côté d'un schéma : inutiles (la lettre est affichée par l'appli)
      if(q.rimg)q.reponses=q.reponses.map((t,j)=>q.rimg[j]&&/^\s*(\(?[A-H][).]?|schéma [A-H]|[A-H] ?:?)\s*$/i.test(t)?"":t);
      QE.cle[q.id]=(x.bonnes||[]).map(Number).filter(n=>n>=0&&n<q.reponses.length);if(x.explication)QE.expl[q.id]=String(x.explication).slice(0,1500);q._p=Math.max(1,parseInt(x.partie)||1)}
    if(!add.length)throw new Error("Réponse de l'IA illisible.");
    // Plusieurs parties dans le document : la banque de questions est préparée (QCM 1 = partie 1…)
    const nParts=new Set(add.map(q=>q._p)).size,auto=QE.kind!=="banque"&&!QE.id&&!QE.Q.questions.length&&nParts>=2;
    if(auto)qeToBanque(parties.length>=nParts?parties:[...Array(Math.max(...add.map(q=>q._p)))].map((_,k)=>"Partie "+(k+1)));
    add.forEach(q=>{if(QE.kind==="banque"&&nParts>=2)q.nums=[q._p];delete q._p});
    QE.Q.questions.push(...add);QE.dirty=true;
    // Le document importé est rangé dans les fiches de l'activité (si la case est cochée ; pas les fichiers Word)
    const aRanger=QE.ia.garder!==false?files.filter(f=>!isDocx(f)):[];QE.ia={busy:false,err:"",nb,files:aRanger.length||files.every(isDocx)?[]:files,garder:QE.ia.garder};
    toast(auto?`${add.length} questions en ${nParts} parties : une banque de questions est prête (un QCM par partie). Vérifiez puis enregistrez`:`${add.length} question${add.length>1?"s":""} ajoutée${add.length>1?"s":""}${nImg?` (${nImg} schéma${nImg>1?"s":""})`:""} : vérifiez-les puis enregistrez`);if(route.name==="qcmEd")rerenderKeep();
    if(aRanger.length)qeRangerFiches(aRanger)}
  catch(e){console.error(e);let m=String(e&&e.message||e);try{const ia=await import("./ia.js?v=2026.12.07-13");m=ia.iaMessage(e)}catch(x){}err(m)}}
async function qeRangerFiches(files){const added=[];let ordre=dossierItems.filter(x=>x.t==="fiche").reduce((m,x)=>Math.max(m,(x.f&&x.f.ordre)||0),0);
  try{for(const f of files){const t=f.name.replace(/\.[a-z0-9]+$/i,"").slice(0,80)||"Document";
      const r=/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)?await pdfParts(f,()=>{}):{type:"images",parts:await imageParts(f)};
      const meta={profId:me.uid,activite:dossier.id,titre:t,type:r.type,ordre:++ordre},id=await fb.addFiche(meta,r.parts);added.push(id);dossierItems.push({t:"fiche",id,titre:t,f:{id,...meta,nb:r.parts.length}})}
    await dosItems([...(dossier.items||[]),...added.map(id=>({t:"fiche",id}))]);toast(`Document rangé dans les fiches de « ${dossier.titre} »`);if(route.name==="qcmEd")rerenderKeep()}
  catch(e){console.warn(e);toast("Le document n'a pas pu être rangé dans les fiches : "+(e&&e.code?authMsg(e):String(e&&e.message||e)))}}
function qeField(t){const k=t.dataset.qe,i=+t.dataset.i,Q=QE.Q,q=Q.questions[i];let re=false;
  if(k==="titre")Q.titre=t.value;
  else if(k==="nums"){q.nums=[...new Set(String(t.value).split(/[^0-9]+/).map(Number).filter(n=>n>0&&n<100))].sort((a,b)=>a-b);if(!q.nums.length)delete q.nums}
  else if(k==="bqt"){const n=t.dataset.n;QE.bq.qcms[n]={...(QE.bq.qcms[n]||{}),titre:t.value.slice(0,80)}}
  else if(k==="bqm"){const n=t.dataset.n;QE.bq.qcms[n]={...(QE.bq.qcms[n]||{}),mode:t.value==="examen"?"examen":"entrainement"}}
  else if(k==="sur"){const v=parseFloat(String(t.value).replace(",","."));if(v>0)Q.sur=v;re=true}
  else if(["afl","carnet","garder"].includes(k)){Q[k]=t.value;if(k==="afl")Q.sur=QAFL_DEF[t.value];re=true}
  else if(k==="mode"){Q.mode=t.value==="examen"?"examen":"entrainement";Q.essais=Q.mode==="examen"?1:0;re=true}else if(["partiel","montrer","melange"].includes(k))Q[k]=t.checked;
  else if(k==="expl")QE.expl[q.id]=t.value;
  else if(k==="texte")q.texte=t.value;else if(k==="rep")q.reponses[+t.dataset.k]=t.value;
  else if(k==="points"){const v=parseFloat(String(t.value).replace(",","."));if(v>0)q.points=v}
  else if(k==="type"){q.type=t.value;if(q.type==="vf"){q.reponses=["Vrai","Faux"];delete q.rimg}else if(q.reponses.join()==="Vrai,Faux")q.reponses=["",""];if(q.type!=="plusieurs")QE.cle[q.id]=(QE.cle[q.id]||[]).slice(0,1);re=true}
  else if(k==="ok"){const n=+t.dataset.k;if(q.type==="plusieurs"){const s=new Set(QE.cle[q.id]||[]);t.checked?s.add(n):s.delete(n);QE.cle[q.id]=[...s].sort()}else QE.cle[q.id]=[n];re=true}
  QE.dirty=true;if(re&&t.type!=="text"&&t.tagName!=="TEXTAREA")rerenderKeep();else{document.querySelectorAll('[data-act="qeSave"]').forEach(b=>{b.disabled=false;b.textContent="Enregistrer"})}}
function qeClick(a,b){if(!QE)return false;const i=+b.dataset.i,Q=QE.Q;
  if(a==="qeBack"){const go2=()=>openDossierEd(dossier.id);if(QE.dirty)confirmBox("Quitter sans enregistrer ?","Les modifications du QCM seront perdues.","Quitter",()=>{closeModal();go2()},true);else go2();return true}
  if(a==="qeAddQ"){Q.questions.push({id:qid(),type:"une",texte:"",reponses:["","",""],points:1});if(QE.kind==="banque"){const ns=qeBNums();if(ns.length===1)Q.questions[Q.questions.length-1].nums=[ns[0]]}QE.dirty=true;rerenderKeep();return true}
  if(a==="qeDelQ"){const q=Q.questions[i];Q.questions.splice(i,1);delete QE.cle[q.id];QE.dirty=true;rerenderKeep();return true}
  if(a==="qeUp"||a==="qeDown"){const j=a==="qeUp"?i-1:i+1;if(j<0||j>=Q.questions.length)return true;[Q.questions[i],Q.questions[j]]=[Q.questions[j],Q.questions[i]];QE.dirty=true;rerenderKeep();return true}
  if(a==="qeAddR"){Q.questions[i].reponses.push("");if(Q.questions[i].rimg)Q.questions[i].rimg.push("");QE.dirty=true;rerenderKeep();return true}
  if(a==="qeImg"){qeImgMenu(i,+b.dataset.k);return true}
  if(a==="qePick"){qePick();return true}
  if(a==="qeToBanque"){qeToBanque();rerenderKeep();toast("Écrivez le numéro de QCM à gauche de chaque question, puis enregistrez");return true}
  if(a==="qeOpenQ"||a==="qeOpenB"){const go2=()=>openQcmEd(b.dataset.id,a==="qeOpenB"?{banque:true}:{});if(QE.dirty)confirmBox("Quitter sans enregistrer ?","Les modifications seront perdues.","Quitter",()=>{closeModal();go2()},true);else go2();return true}
  if(a==="qeDelR"){const q=Q.questions[i],k=+b.dataset.k;q.reponses.splice(k,1);if(q.rimg){q.rimg.splice(k,1);if(!q.rimg.some(Boolean))delete q.rimg}QE.cle[q.id]=(QE.cle[q.id]||[]).filter(x=>x!==k).map(x=>x>k?x-1:x);QE.dirty=true;rerenderKeep();return true}
  if(a==="qeSave"){qeSave();return true}
  if(a==="qeIa"){if(!QE.ia.busy)qeIa();return true}
  if(a==="qeOuvrir"||a==="qeFermer"){qeOuvrir(b.dataset.c,a==="qeOuvrir");return true}
  if(a==="qeRes"){const c=b.dataset.c;if(QE.res[c]){delete QE.res[c];rerenderKeep()}else qeLoadRes(c);return true}
  if(a==="qeZero"){confirmBox("Remettre à zéro ?","Les réponses de cet élève (et son suivi d'examen) seront effacées : il pourra refaire le QCM s'il est ouvert.","Remettre à zéro",async()=>{try{await fb.deleteQcmRep(b.dataset.id).catch(x=>{if(x&&x.code!=="not-found")throw x});await fb.deleteQcmExam(b.dataset.id).catch(()=>{});closeModal();qeLoadRes(b.dataset.c)}catch(x){closeModal();toast(authMsg(x))}},true);return true}
  if(a==="qxOk"){qaAutoriser(b.dataset.id).then(()=>qeLoadRes(b.dataset.c));return true}
  if(a==="qeNotif"){try{Notification.requestPermission().then(()=>rerenderKeep())}catch(e){}return true}
  if(a==="qeTry"){if(QE.kind==="banque")return true;qImgsLoad(qImgIds(Q));QV={Q:clone(Q),cle:clone(QE.cle),rep:null,sel:{},prof:true,back:"qcmEd",ord:qcmOrdre(Q,"essai"),fini:false};go("qcm");return true}
  if(a==="qeDel"&&QE.kind==="banque"){confirmBox("Supprimer cette banque ?","Les questions de la banque sont supprimées. Les QCM déjà créés à partir d'elle sont gardés.","Supprimer",async()=>{
      try{await dosItems((dossier.items||[]).filter(y=>y.id!==QE.id));await fb.deleteQcmBanque(QE.id);dossierItems=dossierItems.filter(y=>y.id!==QE.id);closeModal();QE=null;openDossierEd(dossier.id)}catch(x){closeModal();toast(authMsg(x))}},true);return true}
  if(a==="qeDel"){confirmBox("Supprimer ce QCM ?","Les questions, le corrigé et sa place dans la séance d'aujourd'hui sont supprimés. Les réponses déjà données restent en base.","Supprimer",async()=>{
      try{for(const cl of QE.cls)if(qOuvertPour(cl,QE.id)||(cl.seanceJour&&(cl.seanceJour.items||[]).some(x=>x.id===QE.id))){const sj=clone(cl.seanceJour);sj.items=(sj.items||[]).filter(x=>x.id!==QE.id);sj.qcms=(sj.qcms||[]).filter(x=>x!==QE.id);await fb.updateClasse(cl.id,{seanceJour:sj});cl.seanceJour=sj}
        await dosItems((dossier.items||[]).filter(y=>y.id!==QE.id));await fb.deleteQcmCle(QE.id).catch(()=>{});await fb.deleteQcm(QE.id);closeModal();QE=null;openDossierEd(dossier.id)}catch(x){closeModal();toast(authMsg(x))}},true);return true}
  return false}

/* ---------- QCM avec images, banque de questions, examen composé (2026.11.28-4) ---------- */
// Images : qcmimgs/{id} (JPEG ≈ 600 px, < 80 Ko). Cache QIMG : id → data URL (ou "err").
const QIMG={},QIMG_P={};
const qImgId=()=>"im_"+rnd(12,"abcdefghijklmnopqrstuvwxyz0123456789");
function qImgIds(Q){const s=new Set();((Q&&Q.questions)||[]).forEach(q=>{if(q.img)s.add(q.img);(q.rimg||[]).forEach(x=>{if(x)s.add(x)})});return[...s]}
async function qImgsLoad(ids){const need=(ids||[]).filter(id=>id&&!QIMG[id]&&!QIMG_P[id]);if(!need.length)return;
  await Promise.all(need.map(id=>(QIMG_P[id]=fb.getQcmImg(id).then(d=>{QIMG[id]=d&&d.data?`data:${d.mime||"image/jpeg"};base64,${d.data}`:"err"}).catch(e=>{console.warn(e);QIMG[id]="err"}).finally(()=>{delete QIMG_P[id]}))));
  if(["qcm","qcmEd"].includes(route.name))rerenderKeep()}
const qImg=(id,alt,cls)=>{const u=QIMG[id];return u&&u!=="err"?`<img class="${cls||""}" src="${u}" alt="${esc(alt||"Schéma")}" draggable="false">`:`<span class="${cls||""} qimg-wait" role="img" aria-label="${u==="err"?"Image introuvable":"Chargement de l'image"}">${u==="err"?"🖼️ ?":"…"}</span>`};
const loadImg=url=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url});
// Réduit une zone d'image à ≈ 600 px de large, fond blanc, JPEG < 80 Ko
function qImgCompress(src,sx,sy,sw,sh,maxW,maxB){maxW=maxW||600;maxB=maxB||108000;const sc=Math.min(1,maxW/sw),cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(sw*sc));cv.height=Math.max(1,Math.round(sh*sc));
  const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(src,sx,sy,sw,sh,0,0,cv.width,cv.height);
  let q=.86,u;do{u=cv.toDataURL("image/jpeg",q);q-=.1}while(u.length>maxB&&q>.3);
  if(u.length>maxB){const c2=document.createElement("canvas");c2.width=Math.round(cv.width*.7);c2.height=Math.round(cv.height*.7);const x2=c2.getContext("2d");x2.fillStyle="#fff";x2.fillRect(0,0,c2.width,c2.height);x2.drawImage(cv,0,0,c2.width,c2.height);u=c2.toDataURL("image/jpeg",.6)}return u}
async function qImgFromFile(f){const url=URL.createObjectURL(f);try{const im=await loadImg(url);return qImgCompress(im,0,0,im.naturalWidth,im.naturalHeight)}finally{URL.revokeObjectURL(url)}}
// Découpe un cadre [ymin, xmin, ymax, xmax] (0 à 1000) d'une page
async function qCropUrl(url,box){const im=await loadImg(url),W=im.naturalWidth,H=im.naturalHeight;let[y0,x0,y1,x1]=box.map(Number);
  y0=Math.max(0,Math.min(1000,y0));y1=Math.max(0,Math.min(1000,y1));x0=Math.max(0,Math.min(1000,x0));x1=Math.max(0,Math.min(1000,x1));if(y1<y0)[y0,y1]=[y1,y0];if(x1<x0)[x0,x1]=[x1,x0];
  const sx=x0/1000*W,sy=y0/1000*H,sw=Math.max(8,(x1-x0)/1000*W),sh=Math.max(8,(y1-y0)/1000*H);return qImgCompress(im,sx,sy,Math.min(sw,W-sx),Math.min(sh,H-sy))}
const qBoxPad=b=>{const[y0,x0,y1,x1]=b.map(Number),py=Math.max(8,(y1-y0)*.04),px=Math.max(8,(x1-x0)*.04);return[Math.max(0,y0-py),Math.max(0,x0-px),Math.min(1000,y1+py),Math.min(1000,x1+px)]};
function qImgAdd(url,src){const id=qImgId();QIMG[id]=url;QE.newImgs.add(id);if(src)QE.src[id]=src;return id}
function qeSetImg(i,k,id){const q=QE.Q.questions[i];if(!q)return;if(k<0){if(id)q.img=id;else delete q.img}
  else{q.rimg=q.rimg||q.reponses.map(()=>"");while(q.rimg.length<q.reponses.length)q.rimg.push("");q.rimg[k]=id||"";if(!q.rimg.some(Boolean))delete q.rimg}QE.dirty=true}
async function qeSaveImgs(){const used=new Set(qImgIds(QE.Q));for(const id of [...QE.newImgs]){if(!used.has(id)){continue}const u=QIMG[id];if(!u||u==="err")continue;
  await fb.setQcmImg(id,{profId:me.uid,mime:"image/jpeg",data:u.split(",")[1]});QE.newImgs.delete(id)}}
// Menu d'une image : remplacer, recadrer, retirer
function qeImgMenu(i,k){const q=QE.Q.questions[i];if(!q)return;const id=k<0?q.img:(q.rimg||[])[k];const lab=k<0?"Image de l'énoncé":"Réponse "+String.fromCharCode(65+k);
  if(!id){QE.imgT={i,k};const f=$("#qe-imgf");if(f){f.value="";f.click()}return}
  openModal(`<h3>🖼 ${esc(lab)}</h3><div class="qe-imgprev">${qImg(id,lab)}</div><div class="grid2"><button class="btn" id="qim-rep">Choisir une autre image</button><button class="btn" id="qim-crop">✂️ Recadrer</button></div><div class="grid2"><button class="btn danger" id="qim-del">Retirer l'image</button><button class="btn primary" data-mact="close">Fermer</button></div>`);
  $("#qim-rep").onclick=()=>{closeModal();QE.imgT={i,k};const f=$("#qe-imgf");if(f){f.value="";f.click()}};
  $("#qim-del").onclick=()=>{closeModal();qeSetImg(i,k,"");rerenderKeep()};
  $("#qim-crop").onclick=()=>qeCrop(i,k,id)}
// Recadrage : 4 curseurs sur la page d'origine (import PDF) ou sur l'image elle-même
function qeCrop(i,k,id){const src=QE.src[id]||{url:QIMG[id],box:[0,0,1000,1000]};if(!src.url||src.url==="err")return;let box=src.box.slice();
  const sl=(n,l)=>`<label class="f qcr-s">${l}<input type="range" min="0" max="1000" step="2" value="${Math.round(box[n])}" data-qcr="${n}"></label>`;
  openModal(`<h3>✂️ Recadrer</h3><p class="hint" style="margin:0">Le cadre bleu montre la partie gardée${QE.src[id]?" (sur la page du document)":""}.</p><div class="qcr-w"><img src="${src.url}" alt="Image à recadrer"><i class="qcr-b"></i></div>
    <div class="grid2">${sl(0,"Haut")}${sl(2,"Bas")}${sl(1,"Gauche")}${sl(3,"Droite")}</div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" id="qcr-ok">Valider</button></div>`);
  const paint=()=>{const b=$(".qcr-b");if(!b)return;b.style.top=box[0]/10+"%";b.style.left=box[1]/10+"%";b.style.height=Math.max(0,box[2]-box[0])/10+"%";b.style.width=Math.max(0,box[3]-box[1])/10+"%"};paint();
  $("#sheet").querySelectorAll("[data-qcr]").forEach(r=>r.oninput=()=>{const n=+r.dataset.qcr;box[n]=+r.value;if(n===0&&box[0]>box[2]-20)box[0]=box[2]-20;if(n===2&&box[2]<box[0]+20)box[2]=box[0]+20;if(n===1&&box[1]>box[3]-20)box[1]=box[3]-20;if(n===3&&box[3]<box[1]+20)box[3]=box[1]+20;paint()});
  $("#qcr-ok").onclick=async()=>{try{const u=await qCropUrl(src.url,box);const nid=qImgAdd(u,{url:src.url,box:box.slice()});qeSetImg(i,k,nid);closeModal();rerenderKeep()}catch(e){toast("Recadrage impossible")}}}
document.addEventListener("change",async e=>{const t=e.target;if(t.id!=="qe-imgf"||!QE||!QE.imgT)return;const f=t.files&&t.files[0],T=QE.imgT;QE.imgT=null;t.value="";if(!f)return;
  try{const u=await qImgFromFile(f);qeSetImg(T.i,T.k,qImgAdd(u));rerenderKeep()}catch(x){toast("Image illisible (JPEG ou PNG)")}});

/* Lecture d'un fichier Word (.docx) sans bibliothèque : archive zip (DecompressionStream) puis word/document.xml.
   Texte dans l'ordre du document avec des marqueurs [IMAGE n] ; tableaux ligne par ligne ; case encadrée ou surlignée en vert → [encadré vert]. */
async function zipLire(buf){const u8=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder();let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}if(e<0)throw new Error("Fichier Word illisible.");
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
  for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
    files[td.decode(u8.subarray(p+46,p+46+nl))]={meth,csz,off};p+=46+nl+xl+cl}
  return{names:Object.keys(files),async get(name){const f=files[name];if(!f)return null;const st=f.off+30+dv.getUint16(f.off+26,true)+dv.getUint16(f.off+28,true),data=u8.slice(st,st+f.csz);
    if(f.meth===0)return data;if(f.meth!==8||typeof DecompressionStream==="undefined")throw new Error("Ce navigateur ne sait pas ouvrir ce fichier Word : enregistrez-le en PDF.");
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer())}}}
const vertHex=c=>{c=String(c||"").replace("#","");if(!/^[0-9a-f]{6}$/i.test(c))return false;const r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4,6),16);return g>90&&g>r+40&&g>b+15};
async function docxLire(file){const z=await zipLire(await file.arrayBuffer()),td=new TextDecoder(),P=new DOMParser(),x=await z.get("word/document.xml");
  if(!x)throw new Error("Ce fichier n'est pas un document Word (.docx).");
  const doc=P.parseFromString(td.decode(x),"application/xml"),rx=await z.get("word/_rels/document.xml.rels"),rels={};
  if(rx)[...P.parseFromString(td.decode(rx),"application/xml").getElementsByTagName("Relationship")].forEach(r=>rels[r.getAttribute("Id")]=r.getAttribute("Target"));
  const occ=[];// occurrences d'images, dans l'ordre : chemin dans l'archive
  const ln=el=>el.localName,attr=(el,n)=>{for(const a of el.attributes||[])if(a.localName===n)return a.value;return null};
  const inFallback=(el,stop)=>{for(let p=el.parentNode;p&&p!==stop;p=p.parentNode)if(p.localName==="Fallback")return true;return false};
  const para=p=>{let t="";for(const el of p.getElementsByTagName("*")){const n=ln(el);if(n==="t"&&!inFallback(el,p))t+=el.textContent;else if(n==="tab")t+=" ";else if(n==="br"||n==="cr")t+="\n";
      else if((n==="blip"||n==="imagedata")&&!inFallback(el,p)){const rid=attr(el,"embed")||attr(el,"id");let tg=rels[rid];if(tg){tg=tg.replace(/^\.?\//,"");tg=tg.startsWith("word/")?tg:"word/"+tg;occ.push(tg);t+=` [IMAGE ${occ.length}] `}}}return t};
  const cellVert=tc=>{const pr=[...tc.children].find(c=>ln(c)==="tcPr");if(!pr)return false;for(const el of pr.getElementsByTagName("*")){if(vertHex(attr(el,"color"))||vertHex(attr(el,"fill")))return true}return false};
  const out=[];const walk=node=>{for(const el of node.children){const n=ln(el);
      if(n==="p"){const t=para(el).replace(/[ \t]+/g," ").trim();if(t)out.push(t)}
      else if(n==="tbl"){for(const tr of [...el.children].filter(c=>ln(c)==="tr")){const cells=[...tr.children].filter(c=>ln(c)==="tc").map(tc=>{const ps=[...tc.getElementsByTagName("*")].filter(c=>ln(c)==="p"&&c.parentNode===tc);return(cellVert(tc)?"[encadré vert] ":"")+ps.map(para).join(" ").replace(/\s+/g," ").trim()});out.push("| "+cells.join(" | ")+" |")}}
      else if(n!=="sectPr")walk(el)}};
  const body=[...doc.getElementsByTagName("*")].find(e=>ln(e)==="body");if(body)walk(body);
  // Images : chaque fichier décodé une fois (les doublons gardent le même fichier) ; EMF / WMF ignorés
  const uniq={},images=[];for(const path of new Set(occ)){try{const b=await z.get(path);if(!b)continue;const ext=(path.split(".").pop()||"").toLowerCase(),mime={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",bmp:"image/bmp",webp:"image/webp"}[ext];if(!mime)continue;
      const url=URL.createObjectURL(new Blob([b],{type:mime}));try{const im=await loadImg(url);uniq[path]={url:qImgCompress(im,0,0,im.naturalWidth,im.naturalHeight),thumb:qImgCompress(im,0,0,im.naturalWidth,im.naturalHeight,260,30000)}}finally{URL.revokeObjectURL(url)}}catch(e){console.warn("image Word",path,e)}}
  occ.forEach((path,k)=>{const u=uniq[path];if(u)images.push({n:k+1,path,url:u.url,thumb:u.thumb})});
  return{texte:out.join("\n"),images,nOcc:occ.length}}
// Pages d'un PDF ou photos → images (pour que l'IA donne le cadre de chaque schéma, et pour les découper)
async function qePagesOf(files,prog){const pages=[];
  for(const f of files){if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)){const pdfjs=await import(PDFJS);pdfjs.GlobalWorkerOptions.workerSrc=PDFJS_W;const d=await pdfjs.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
      if(d.numPages+pages.length>20)return null;
      for(let i=1;i<=d.numPages;i++){if(prog)prog(`Lecture de la page ${i} / ${d.numPages}…`);const pg=await d.getPage(i),v0=pg.getViewport({scale:1}),vp=pg.getViewport({scale:Math.min(3,1600/v0.width)}),cv=document.createElement("canvas");cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);await pg.render({canvasContext:cx,viewport:vp}).promise;
        pages.push({url:cv.toDataURL("image/jpeg",.88),ia:qImgCompress(cv,0,0,cv.width,cv.height,1100,400000)})}}
    else if(/^image\//.test(f.type)){const url=URL.createObjectURL(f);try{const im=await loadImg(url),sc=Math.min(1,1800/im.naturalWidth),cv=document.createElement("canvas");cv.width=Math.round(im.naturalWidth*sc);cv.height=Math.round(im.naturalHeight*sc);const cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);
        pages.push({url:cv.toDataURL("image/jpeg",.88),ia:qImgCompress(cv,0,0,cv.width,cv.height,1100,400000)})}finally{URL.revokeObjectURL(url)}}}
  return pages}
const isDocx=f=>/\.docx$/i.test(f.name||"")||/wordprocessingml/.test(f.type||"");

/* Banque de questions : un QCM par numéro (case « QCM n° » à gauche de chaque question). Questions COPIÉES dans chaque QCM. */
function qeBNums(){const s=new Set();QE.Q.questions.forEach(q=>(q.nums||[]).forEach(n=>s.add(n)));Object.keys(QE.bq.qcms||{}).forEach(n=>{if(QE.bq.qcms[n].id)s.add(+n)});return[...s].sort((a,b)=>a-b)}
function vQeBanqueCard(){const Q=QE.Q,ns=qeBNums(),sans=Q.questions.filter(q=>!(q.nums||[]).length).length;
  return`<section class="card stack" style="gap:10px"><h3>📚 QCM créés à partir de cette banque</h3>
    <p class="hint" style="margin:0">Dans la petite case « QCM n° » à gauche de chaque question, écrivez le numéro du QCM qui la reprend (ex. <b>1</b> ; plusieurs : <b>1,3</b> ; vide = question gardée en réserve). « Enregistrer » crée ou met à jour un QCM par numéro, rangé dans l'activité ; ses réglages (entraînement / examen, AFL, publication) se font ensuite dans le QCM lui-même.</p>
    <label class="f">Nom de la banque<input data-qe="titre" value="${esc(Q.titre)}" maxlength="80"></label>
    ${ns.length?`<div class="qe-bqs">${ns.map(n=>{const m=QE.bq.qcms[n]||{},nb=Q.questions.filter(q=>(q.nums||[]).includes(n)).length;return`<div class="qe-bq"><span class="qe-bqn">${n}</span><div class="stack" style="gap:4px;flex:1;min-width:0">
      <input data-qe="bqt" data-n="${n}" value="${esc(m.titre||`QCM ${n} · ${Q.titre.replace(/^Banque · /,"")}`)}" maxlength="80" aria-label="Titre du QCM ${n}">
      <span class="hint">${nb} question${nb>1?"s":""}${m.id?(nb?" · QCM déjà créé : mis à jour à l'enregistrement":" · plus aucune question : ce QCM n'est pas modifié"):" · sera créé à l'enregistrement"}</span></div>
      ${m.id?`<button class="btn small" data-act="qeOpenQ" data-id="${m.id}">Ouvrir →</button>`:`<select data-qe="bqm" data-n="${n}" aria-label="Mode du QCM ${n}"><option value="entrainement" ${m.mode!=="examen"?"selected":""}>🏋️ Entraînement</option><option value="examen" ${m.mode==="examen"?"selected":""}>📝 Examen</option></select>`}</div>`}).join("")}</div>`:`<p class="hint" style="margin:0">Aucun numéro pour l'instant.</p>`}
    ${sans&&Q.questions.length?`<p class="hint" style="margin:0">${sans} question${sans>1?"s":""} sans numéro (en réserve).</p>`:""}</section>`}
async function qeSaveBanque(){const Q=QE.Q,bad=Q.questions.findIndex(q=>!q.texte.trim()||!(QE.cle[q.id]||[]).length);
  if(!Q.questions.length){toast("Ajoutez au moins une question");return false}if(bad>=0){toast(`Question ${bad+1} : énoncé ou bonne réponse manquant`);return false}
  const id=QE.id||"bq_"+rnd(10,"abcdefghijklmnopqrstuvwxyz0123456789"),cle={},expl={};Q.questions.forEach(q=>{cle[q.id]=(QE.cle[q.id]||[]).filter(k=>k<q.reponses.length);const e=String(QE.expl[q.id]||"").trim();if(e)expl[q.id]=e.slice(0,1500)});
  toast("Enregistrement de la banque et de ses QCM…");
  try{await qeSaveImgs();const B=QE.bq,qs=clone(Q.questions),car=((dossier.items||[]).find(x=>x.t==="carnet")||{}).id||"",nouveaux=[];let nC=0,nM=0;
    for(const n of qeBNums()){const sel=qs.filter(q=>(q.nums||[]).includes(n)).map(q=>{const c=clone(q);delete c.nums;return c});const m=B.qcms[n]=B.qcms[n]||{};
      if(!m.titre)m.titre=`QCM ${n} · ${Q.titre.replace(/^Banque · /,"")}`;if(!sel.length)continue;
      const q0=m.id?await fb.getQcm(m.id).catch(()=>null):null,qid2=q0?m.id:"qcm_"+rnd(8,"abcdefghijklmnopqrstuvwxyz0123456789");
      const base=q0?qNorm(q0):qNorm({titre:m.titre,mode:m.mode==="examen"?"examen":"entrainement",carnet:car}),Qn=qNorm({...base,titre:m.titre,questions:sel,banque:id,bnum:n});
      const c2={},e2={};sel.forEach(q=>{c2[q.id]=cle[q.id]||[];if(expl[q.id])e2[q.id]=expl[q.id]});
      await fb.setQcm(qid2,{profId:me.uid,dossierId:dossier.id,...clone(Qn)});await fb.setQcmCle(qid2,{profId:me.uid,cle:c2,expl:e2});
      const it=dossierItems.find(x=>x.id===qid2);if(it){it.titre=Qn.titre;it.q=Qn;nM++}else{m.id=qid2;nouveaux.push({t:"qcm",id:qid2});dossierItems.push({t:"qcm",id:qid2,titre:Qn.titre,q:Qn,pub:true});nC++}}
    await fb.setQcmBanque(id,{profId:me.uid,dossierId:dossier.id,titre:Q.titre,questions:qs,cle,expl,qcms:B.qcms});
    if(!QE.id){QE.id=id;nouveaux.unshift({t:"banque",id});dossierItems.push({t:"banque",id,titre:Q.titre,b:{titre:Q.titre,questions:qs}})}else{const it=dossierItems.find(x=>x.id===id);if(it){it.titre=Q.titre;it.b={titre:Q.titre,questions:qs}}}
    if(nouveaux.length)await dosItems([...(dossier.items||[]),...nouveaux]);
    QE.dirty=false;toast(`Banque enregistrée${nC?` · ${nC} QCM créé${nC>1?"s":""}`:""}${nM?` · ${nM} QCM mis à jour`:""}`);rerenderKeep();return true}
  catch(e){console.error(e);toast(authMsg(e));return false}}
// Passer un QCM neuf en banque de questions (numéros pré-remplis par partie du document)
function qeToBanque(parties){QE.kind="banque";QE.bq=QE.bq||{qcms:{}};QE.Q.titre=QE.Q.titre.replace(/^(QCM|Examen) · /,"Banque · ");if(!/^Banque · /.test(QE.Q.titre))QE.Q.titre="Banque · "+QE.Q.titre;
  (parties||[]).forEach((t,k)=>{const n=k+1;QE.bq.qcms[n]=QE.bq.qcms[n]||{titre:`QCM ${n} · ${String(t||"Partie "+n).slice(0,60)}`,mode:"entrainement"}});QE.dirty=true}

/* Reprendre des questions d'autres QCM (examen composé) : questions COPIÉES (nouvel identifiant, corrigé et explication repris) */
let QPK=null;
async function qePick(){toast("Chargement des QCM de l'activité…");
  try{const srcs=dossierItems.filter(x=>(x.t==="qcm"||x.t==="banque")&&x.id!==QE.id);
    const data=await Promise.all(srcs.map(async x=>{try{if(x.t==="banque"){const B=await fb.getQcmBanque(x.id);return B&&{titre:"📚 "+(B.titre||"Banque"),qs:qNorm({questions:B.questions}).questions,cle:B.cle||{},expl:B.expl||{}}}
      const[q,c]=await Promise.all([fb.getQcm(x.id),fb.getQcmCle(x.id).catch(()=>null)]);if(!q)return null;const N=qNorm(q);return{titre:(N.mode==="examen"?"📝 ":"🏋️ ")+N.titre,qs:N.questions,cle:(c&&c.cle)||{},expl:(c&&c.expl)||{}}}catch(e){console.warn(e);return null}}));
    QPK=data.filter(x=>x&&x.qs.length);if(!QPK.length){toast("Pas d'autre QCM avec des questions dans cette activité");return}
    await qImgsLoad(QPK.flatMap(s=>qImgIds({questions:s.qs})));
    openModal(`<h3>➕ Reprendre des questions</h3><p class="hint" style="margin:0">Cochez les questions à ajouter${QE.Q.mode==="examen"?" à l'examen":""}. Elles sont copiées avec leur corrigé et leur explication : modifier ce QCM ne change pas les autres.</p>
      <div class="qpk">${QPK.map((S,si)=>`<details ${QPK.length<4?"open":""}><summary><label class="qpk-all"><input type="checkbox" data-qpkall="${si}"> <b>${esc(S.titre)}</b></label><span class="hint"> · ${S.qs.length} question${S.qs.length>1?"s":""}</span></summary>
        ${S.qs.map((q,qi)=>`<label class="qpk-q"><input type="checkbox" class="qpk-c" value="${si}:${qi}" data-s="${si}"><span>${esc(q.texte||"(sans énoncé)")}${q.img||q.rimg?` <span class="qpk-im">🖼</span>`:""}</span></label>`).join("")}</details>`).join("")}</div>
      <div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" id="qpk-ok">Ajouter les questions cochées</button></div>`);
    $("#qpk-ok").onclick=()=>{const ch=[...document.querySelectorAll(".qpk-c:checked")].map(x=>x.value.split(":").map(Number));if(!ch.length){toast("Cochez au moins une question");return}
      const dej=new Set(QE.Q.questions.map(q=>q.texte.trim()));let n=0,dbl=0;
      ch.forEach(([si,qi])=>{const S=QPK[si],q=S.qs[qi];if(dej.has(q.texte.trim())){dbl++;return}const c=clone(q);delete c.nums;c.id=qid();QE.cle[c.id]=(S.cle[q.id]||[]).slice();if(S.expl[q.id])QE.expl[c.id]=S.expl[q.id];if(QE.kind==="banque"&&q.nums)c.nums=[];QE.Q.questions.push(c);dej.add(q.texte.trim());n++});
      QE.dirty=true;closeModal();rerenderKeep();toast(`${n} question${n>1?"s":""} ajoutée${n>1?"s":""}${dbl?` (${dbl} déjà présente${dbl>1?"s":""})`:""}`)}}
  catch(e){console.error(e);toast(authMsg(e))}}
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||t.dataset.qpkall===undefined)return;document.querySelectorAll(`.qpk-c[data-s="${t.dataset.qpkall}"]`).forEach(c=>c.checked=t.checked)});

/* ---------- Élève : passer le QCM ---------- */
let QV=null;
async function openQcmEleve(id,back,opt){RETRY=()=>openQcmEleve(id,back);go("loading",{msg:"Ouverture du QCM…"});
  try{const Q0=await fb.getQcm(id);if(!Q0)throw{code:"not-found"};const Q=qNorm(Q0);qImgsLoad(qImgIds(Q));
    if(VUE){let c={};try{c=(await fb.getQcmCle(id))||{}}catch(e){}QV={id,Q,cle:c.cle||{},expl:c.expl||{},rep:null,sel:{},prof:true,back:back||"dossier",ord:qcmOrdre(Q,me.uid),fini:false};go("qcm");return}
    const rid=id+"__"+me.uid,EX=Q.mode==="examen";
    const[rep,cl,xs]=await Promise.all([fb.getQcmRep(rid).catch(()=>null),fb.getClasse(me.classeId).catch(()=>eleveClasse),EX?fb.getQcmExam(rid).catch(()=>null):null]);if(cl)eleveClasse=cl;
    // 2026.11.28-8 : entraînement : corrigé chargé dès le début (correction question par question) ; examen : seulement une fois fait
    let cle=null,expl={};if(rep||!EX){try{const c=(await fb.getQcmCle(id))||{};cle=c.cle||null;expl=c.expl||{}}catch(e){}}
    QV={id,Q,cle,expl,rep,sel:{},prof:false,back:back||"dossier",ord:qcmOrdre(Q,me.uid),fini:!!rep};
    // Examen déjà commencé : on reprend là où il en était (s'il était « en cours », il a quitté la page : bloqué)
    if(EX&&!rep&&xs&&xs.etat!=="termine"){QV.sel=clone(xs.sel||{});QV.xs=xs;
      if(xs.etat==="autorise")await qxReprendre();
      else if(xs.etat==="en cours"&&!(QX&&QX.rid===rid&&QX.actif)){qxEcoute(rid);await qxSortie("a fermé puis rouvert le QCM",true)}
      else qxEcoute(rid)}
    go("qcm");
    // 2026.11.28-4 : lancé depuis le message plein écran « Examen » d'En classe : on commence tout de suite
    if(opt&&opt.start&&EX&&!rep&&!QV.xs&&qOuvertPour(eleveClasse,id))qxDemarrer()}
  catch(e){console.error(e);go("error",{msg:authMsg(e)})}}
function vQcm(){const{Q,rep}=QV,EX=Q.mode==="examen",ouvert=QV.prof||qOuvertPour(eleveClasse,QV.id),rest=QV.prof?Infinity:qEssaisRest(Q,rep);
  const fini=QV.fini,der=fini?(QV.prof?QV.sel:rep.reponses):QV.sel,can=fini&&!QV.prof&&ouvert&&rest>0,dernier=fini&&!can;
  const corr=fini&&QV.cle&&(QV.prof||(Q.montrer&&(dernier||!EX))),marks=fini&&QV.cle;
  const n=fini&&QV.cle?(QV.prof?qcmNote(Q,QV.cle,QV.sel):qcmRetenue(Q,QV.cle,rep)):null,nDer=fini&&QV.cle?qcmNote(Q,QV.cle,der):null;
  const qs=QV.ord.map((o,i)=>qvCard(Q,i,der[o.q.id],marks,corr,fini)).join("");
  const nb=Object.keys(QV.sel).filter(k=>(QV.sel[k]||[]).length).length;
  const top=`<div class="row"><button class="btn ghost small" data-act="qvBack">← Retour</button><span class="spacer"></span><span class="hint">📝 ${Q.questions.length} question${Q.questions.length>1?"s":""} · noté sur ${fmtN(Q.sur)}</span></div>
    <section class="class-hero"><span class="eyebrow">QCM ${EX?"· examen":"· entraînement"}${dossier?" · "+esc(dossier.titre):""}</span><h2>${esc(Q.titre)}</h2></section>`;
  // Examen surveillé (élève) : écran d'accueil, puis questions ; bloqué s'il a quitté la page
  const X=EX&&!QV.prof&&!fini&&ouvert;
  if(X&&QV.xs&&QV.xs.etat==="bloque")return`<div class="stack qv">${top}<section class="card qv-bloc"><div class="qv-bloc-ic">🔒</div><h3>QCM bloqué</h3><p>Tu as quitté la page du QCM avant de l'avoir validé. <b>Ton enseignant a reçu une alerte.</b></p><p>Attends qu'il te laisse reprendre sur son téléphone : cette page se débloquera toute seule. Tes réponses sont gardées.</p><p class="hint">${(QV.xs.sorties||[]).length} sortie${(QV.xs.sorties||[]).length>1?"s":""} enregistrée${(QV.xs.sorties||[]).length>1?"s":""}</p></section></div>`;
  if(X&&!QV.xs)return`<div class="stack qv">${top}<section class="card qv-exam"><h3>📝 Mode examen</h3><p>Tu ne peux faire ce QCM <b>qu'une seule fois</b>.</p><p><b>Ne quitte pas cette page</b> avant d'avoir validé tes réponses : pas d'autre application, pas d'autre onglet, pas de retour en arrière, ne verrouille pas ton téléphone. Sinon <b>ton enseignant reçoit une alerte</b> et ton QCM est <b>bloqué</b> jusqu'à ce qu'il te laisse reprendre.</p></section>
    <button class="btn primary big" data-act="qxStart">Commencer le QCM</button></div>`;
  const head=fini?`<section class="card qv-res"><div class="qv-note">${n?`<b>${fmtN(n.note)}</b><span> / ${fmtN(Q.sur)}</span>`:"✓"}</div><div>${QV.prof?"Essai du professeur (rien n'est enregistré)":n?`Note ${EX?"":Q.garder==="derniere"?"retenue (dernier essai)":"retenue (meilleur essai)"}${rep&&rep.essais>1&&nDer?` · dernier essai : ${fmtN(nDer.note)}`:""}`:"Réponses envoyées"}
      ${!QV.prof?`<div class="hint">${EX?"Examen terminé":`${rep.essais||1} essai${(rep.essais||1)>1?"s":""}${can?" · tu peux le refaire autant de fois que tu veux":""}`}</div>`:""}
      ${marks&&!corr?`<div class="hint">${Q.montrer?"Les ✓ / ✗ montrent tes réussites.":"Les bonnes réponses ne sont pas affichées."}</div>`:""}</div>
      ${can||QV.prof?`<button class="btn primary" data-act="qvRedo">↺ Refaire le QCM</button>`:""}</section>`
    :`<section class="card${X?" qv-live":""}"><p style="margin:0">${QV.prof?(EX?"Essai : vos réponses ne sont pas enregistrées. En mode examen, l'élève qui quitte la page est bloqué et vous recevez une alerte.":"Essai : vos réponses ne sont pas enregistrées."):!ouvert?"<b>Ce QCM n'est pas ouvert.</b> Ton enseignant le publie pour ta classe.":X?"🔴 <b>Examen en cours</b> : reste sur cette page jusqu'à « Valider ».":`🏋️ Entraînement : tu peux le refaire autant de fois que tu veux.`}</p></section>`;
  if(fini||!ouvert)return`<div class="stack qv">${top}${head}${fini?qs:""}</div>`;
  // Une question par écran
  const N=QV.ord.length,i=Math.max(0,Math.min(N-1,QV.i||0)),q=QV.ord[i]&&QV.ord[i].q;if(!q)return`<div class="stack qv">${top}${head}</div>`;
  const LIVE=!EX&&QV.cle&&Object.keys(QV.cle).length,vu=LIVE&&QV.vu&&QV.vu[q.id],der1=i===N-1;
  const card=qvCard(Q,i,QV.sel[q.id],!!vu,vu&&(Q.montrer||QV.prof),!!vu,true);
  const dots=LIVE?"":`<div class="qv-dots" role="tablist" aria-label="Questions">${QV.ord.map((o,j)=>`<button class="qv-dot${j===i?" cur":""}${(QV.sel[o.q.id]||[]).length?" rep":""}" data-act="qvGo" data-i="${j}" aria-label="Question ${j+1}${(QV.sel[o.q.id]||[]).length?" (répondue)":""}">${j+1}</button>`).join("")}</div>`;
  const nbVu=LIVE?QV.ord.filter(o=>QV.vu&&QV.vu[o.q.id]).length:nb,pct=Math.round(100*(LIVE?nbVu:i+1)/N);
  let btns;
  if(LIVE)btns=vu?`<button class="btn primary big" data-act="${der1?"qvFin":"qvNext"}">${der1?"🏁 Voir ma note":"Question suivante →"}</button>`
      :`<button class="btn primary big" data-act="qvRep">Valider ma réponse</button>`;
  else btns=`<div class="row qv-nav">${i>0?`<button class="btn" data-act="qvPrev">← Précédente</button>`:""}<span class="spacer"></span>${der1?`<button class="btn primary big" data-act="qvValider">Valider mes réponses (${nb} / ${N})</button>`:`<button class="btn primary" data-act="qvNext">Suivante →</button>`}</div>${!der1?`<button class="btn ghost small qv-fin" data-act="qvValider">Valider maintenant (${nb} / ${N})</button>`:""}`;
  return`<div class="stack qv">${top}${head}
    <div class="qv-prog"><span>Question <b>${i+1}</b> / ${N}</span><div class="qv-bar"><i style="width:${pct}%"></i></div></div>
    ${dots}${card}${btns}</div>`}
/* 2026.11.28-8 : une question par écran. Entraînement : « Valider ma réponse » → correction tout de suite
   (cadre vert + « Bonne réponse » ou cadre rouge + « Mauvaise réponse », bonne réponse toujours montrée), puis question suivante. */
function qvCard(Q,i,sel,marks,corr,lock,verdict){const{q,ord}=QV.ord[i],s=(sel||[]).map(Number),bon=(QV.cle&&QV.cle[q.id])||[],pts=marks?qScore(Q,QV.cle,q,s):0,ok=marks&&pts>=q.points,ex=corr&&QV.expl&&QV.expl[q.id];
    return`<section class="card stack qv-q${marks?(ok?" ok":pts>0?" mid":" ko"):""}" style="gap:8px"><div class="row" style="gap:6px;flex-wrap:nowrap"><b style="flex:1">${i+1}. ${esc(q.texte)}</b>${marks?`<span class="qv-m">${ok?"✓":pts>0?"½":"✗"}</span>`:""}<span class="hint">${fmtN(q.points)} pt${q.points>1?"s":""}</span></div>
      ${q.img?`<div class="qv-sti">${qImg(q.img,"Schéma de la question "+(i+1))}</div>`:""}
      ${q.type==="plusieurs"&&!lock?`<span class="hint">Plusieurs réponses possibles</span>`:""}
      ${q.rimg?`<div class="qv-reps qv-grid">${ord.map((k,j)=>{const on=s.includes(k),good=corr&&bon.includes(k),L=String.fromCharCode(65+j);return`<label class="qv-ri${on?" on":""}${good?" good":""}${corr&&on&&!bon.includes(k)?" bad":""}"><input type="${q.type==="plusieurs"?"checkbox":"radio"}" name="qv-${q.id}" data-qv="${q.id}" data-k="${k}" ${on?"checked":""} ${lock?"disabled":""} aria-label="Réponse ${L}${q.reponses[k]?" : "+esc(q.reponses[k]):""}"><span class="qv-rl">${L}</span>${q.rimg[k]?qImg(q.rimg[k],"Réponse "+L):""}${q.reponses[k]?`<span class="qv-rt">${esc(q.reponses[k])}</span>`:""}${good?"<em>✓</em>":""}</label>`}).join("")}</div>`
      :`<div class="qv-reps">${ord.map(k=>{const on=s.includes(k),good=corr&&bon.includes(k);return`<label class="qv-r${on?" on":""}${good?" good":""}${corr&&on&&!bon.includes(k)?" bad":""}"><input type="${q.type==="plusieurs"?"checkbox":"radio"}" name="qv-${q.id}" data-qv="${q.id}" data-k="${k}" ${on?"checked":""} ${lock?"disabled":""}><span>${esc(q.reponses[k])}</span>${good?"<em>✓</em>":""}</label>`}).join("")}</div>`}
      ${verdict&&marks?`<div class="qv-verdict ${ok?"ok":pts>0?"mid":"ko"}" role="status">${ok?"✅ Bonne réponse !":pts>0?"🟠 Réponse incomplète":"❌ Mauvaise réponse"}</div>`:""}
      ${ex?`<p class="qv-ex">💡 ${esc(ex)}</p>`:""}</section>`}
async function qvValider(direct){const{Q}=QV,EX=Q.mode==="examen",manq=Q.questions.length-Object.keys(QV.sel).filter(k=>(QV.sel[k]||[]).length).length;
  const go_=async()=>{closeModal();
    if(QV.prof){if(!Object.keys(QV.cle||{}).length){try{const c=(await fb.getQcmCle(QV.id))||{};QV.cle=c.cle||{};QV.expl=c.expl||{}}catch(e){}}QV.fini=true;QV.i=0;QV.vu={};rerenderKeep();window.scrollTo(0,0);return}
    const rid=QV.id+"__"+me.uid,rep0=QV.rep,reps=clone(QV.sel),d={qcmId:QV.id,profId:me.profId,classeId:me.classeId,eleveUid:me.uid,login:me.login,numero:me.numero||null,reponses:reps,date:new Date().toISOString()};
    if(EX&&QX)QX.envoi=true;
    try{if(!rep0){d.essais=1;d.prec=[];await fb.createQcmRep(rid,d)}
      else{const prec=[...(rep0.prec||[]),{r:rep0.reponses,date:rep0.date}].slice(-100);d.essais=(rep0.essais||1)+1;d.prec=prec;await fb.updateQcmRep(rid,d)}
      if(EX){qxStop();fb.updateQcmExam(rid,{etat:"termine",sel:reps,fin:new Date().toISOString()}).catch(e=>console.warn(e));if(QV.xs)QV.xs.etat="termine"}
      QV.rep=d;try{const c=(await fb.getQcmCle(QV.id))||{};QV.cle=c.cle||null;QV.expl=c.expl||{}}catch(e){QV.cle=null}QV.fini=true;QV.sel={};QV.i=0;QV.vu={};qRepsDos[QV.id]=d;toast("Réponses envoyées");rerenderKeep();window.scrollTo(0,0)}
    catch(e){if(QX)QX.envoi=false;toast(e&&e.code==="permission-denied"?(EX?"Ton QCM est bloqué ou n'est plus ouvert : demande à ton enseignant.":"Le QCM n'est plus ouvert."):authMsg(e))}};
  if(direct){go_();return}
  confirmBox("Valider le QCM ?",`${manq?`<b>${manq} question${manq>1?"s":""} sans réponse.</b><br>`:""}${QV.prof?"Essai : rien n'est enregistré.":EX?"Tu ne pourras plus modifier tes réponses.":"Cet essai sera compté ; tu pourras le refaire."}`,"Valider",go_)}
function qvClick(a,b){if(!QV)return false;
  if(a==="qvBack"){const bk=QV.back,sortir=()=>{if(QX&&QX.actif)qxSortie("a quitté la page du QCM");QV=null;if(bk==="qcmEd"&&QE){go("qcmEd")}else if(bk==="enclasse")go("enclasse");else if(dossier)openDossier(dossier.id);else go("home")};
    if(QX&&QX.actif&&QX.rid===QV.id+"__"+me.uid){confirmBox("Quitter le QCM ?","Tu n'as pas encore validé. <b>Si tu quittes, ton QCM sera bloqué et ton enseignant recevra une alerte.</b>","Quitter quand même",()=>{closeModal();sortir()},true);return true}
    sortir();return true}
  if(a==="qvValider"){qvValider();return true}
  if(a==="qvRedo"){QV.fini=false;QV.sel={};QV.i=0;QV.vu={};rerenderKeep();window.scrollTo(0,0);return true}
  if(a==="qvGo"||a==="qvNext"||a==="qvPrev"){QV.i=a==="qvGo"?+b.dataset.i:(QV.i||0)+(a==="qvNext"?1:-1);rerenderKeep();window.scrollTo(0,0);return true}
  if(a==="qvRep"){const o=QV.ord[QV.i||0];if(!o)return true;if(!(QV.sel[o.q.id]||[]).length){toast("Choisis d'abord une réponse");return true}QV.vu=QV.vu||{};QV.vu[o.q.id]=true;rerenderKeep();return true}
  if(a==="qvFin"){qvValider(true);return true}
  if(a==="qxStart"){qxDemarrer();return true}
  return false}
function qvField(t){if(!QV||QV.fini)return;const q=QV.Q.questions.find(x=>x.id===t.dataset.qv),k=+t.dataset.k;if(!q)return;
  if(q.type==="plusieurs"){const s=new Set(QV.sel[q.id]||[]);t.checked?s.add(k):s.delete(k);QV.sel[q.id]=[...s]}else QV.sel[q.id]=[k];
  t.closest(".qv-reps").querySelectorAll(".qv-r,.qv-ri").forEach(l=>l.classList.toggle("on",l.querySelector("input").checked));
  const bt=document.querySelector('[data-act="qvValider"]');if(bt)bt.textContent=`Valider mes réponses (${Object.keys(QV.sel).filter(x=>(QV.sel[x]||[]).length).length} / ${QV.Q.questions.length})`;
  if(QX&&QX.actif){clearTimeout(QX.t);QX.t=setTimeout(()=>{if(QX&&QX.actif)fb.updateQcmExam(QX.rid,{sel:clone(QV.sel)}).catch(e=>console.warn(e))},1200)}}

/* ---------- Examen surveillé (2026.11.28-2) ----------
   qcmexam/{qcmId__uid} : {qcmId, profId, classeId, eleveUid, login, numero, titre, etat, sel (réponses en cours), sorties[{date, raison}], debut}
   etat : "en cours" → "bloque" (l'élève a quitté la page) → "autorise" (le prof le laisse reprendre) → "en cours" … → "termine".
   L'élève ne peut pas se débloquer lui-même (règles Firestore) ; il ne peut valider que si l'état est « en cours ». */
let QX=null;
const vibrer=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function bip(n){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ac=bip.ac||(bip.ac=new C());ac.resume&&ac.resume();
  for(let i=0;i<(n||2);i++){const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+i*.32;o.type="square";o.frequency.value=880;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.25,t0+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+.25);o.connect(g).connect(ac.destination);o.start(t0);o.stop(t0+.27)}}catch(e){}}
function qxEcoute(rid){if(QX&&QX.rid===rid&&QX.unsub)return;qxStop();QX={rid,qcmId:rid.split("__")[0],actif:false,unsub:null};
  if(QV&&QV.xs)QX.doc=QV.xs;
  try{QX.unsub=fb.watchQcmExam(rid,d=>{if(!d||!QX||QX.rid!==rid)return;const avant=QX.doc&&QX.doc.etat;QX.doc=d;
    if(QV&&QV.id===QX.qcmId)QV.xs={...(QV.xs||{}),...d};
    if(d.etat==="autorise"&&avant!=="autorise"){vibrer([200,100,200]);
      if(route.name==="qcm"&&QV&&QV.id===QX.qcmId&&document.visibilityState==="visible")qxReprendre().then(()=>{toast("Ton enseignant t'a laissé reprendre");rerenderKeep()});
      else openModal(`<h3>✅ Tu peux reprendre ton QCM</h3><p style="margin:0">Ton enseignant t'a laissé reprendre « ${esc(d.titre||"QCM")} ».</p><div class="grid2"><button class="btn" data-mact="close">Plus tard</button><button class="btn primary" data-act="qxGo" data-id="${esc(QX.qcmId)}">Reprendre</button></div>`)}
    else if(route.name==="qcm"&&!QX.actif)rerenderKeep()})}catch(e){console.warn(e)}}
function qxStop(){if(QX){clearTimeout(QX.t);try{QX.unsub&&QX.unsub()}catch(e){}}QX=null}
async function qxDemarrer(){const rid=QV.id+"__"+me.uid,d={qcmId:QV.id,profId:me.profId,classeId:me.classeId,eleveUid:me.uid,login:me.login,numero:me.numero||null,titre:QV.Q.titre,etat:"en cours",sel:{},sorties:[],debut:new Date().toISOString()};
  try{await fb.setQcmExam(rid,d);QV.xs=d;qxEcoute(rid);QX.doc=d;QX.actif=true;rerenderKeep();window.scrollTo(0,0)}
  catch(e){toast(e&&e.code==="permission-denied"?"Ce QCM n'est plus ouvert ou tu l'as déjà fait.":authMsg(e))}}
async function qxReprendre(){const rid=QV.id+"__"+me.uid;qxEcoute(rid);
  try{await fb.updateQcmExam(rid,{etat:"en cours",repris:new Date().toISOString()});QV.xs={...(QV.xs||{}),etat:"en cours"};QX.doc={...(QX.doc||QV.xs),etat:"en cours"};QX.actif=true}catch(e){console.warn(e);toast(authMsg(e))}}
// L'élève quitte la page du QCM d'examen : bloqué tout de suite sur l'appareil, alerte chez le prof
async function qxSortie(raison,silencieux){if(!QX||(!QX.actif&&!silencieux)||QX.envoi)return;QX.actif=false;clearTimeout(QX.t);
  const s={date:new Date().toISOString(),raison},sorties=[...((QX.doc&&QX.doc.sorties)||(QV&&QV.xs&&QV.xs.sorties)||[]),s].slice(-30);
  QX.doc={...(QX.doc||{}),etat:"bloque",sorties};if(QV&&QV.id===QX.qcmId)QV.xs={...(QV.xs||{}),etat:"bloque",sorties};
  QX.alerte=!silencieux;vibrer([400,150,400]);
  try{await fb.updateQcmExam(QX.rid,{etat:"bloque",sorties,derniereSortie:s.date,raison,...(QV&&QV.id===QX.qcmId?{sel:clone(QV.sel)}:{})})}catch(e){console.warn(e)}
  if(route.name==="qcm")rerenderKeep();
  if(document.visibilityState==="visible")qxAlerteEleve()}
function qxAlerteEleve(){if(!QX||!QX.alerte)return;QX.alerte=false;vibrer([400,150,400]);
  openModal(`<h3>⚠️ Tu as quitté le QCM</h3><p style="margin:0">Ton QCM d'examen est <b>bloqué</b> et <b>ton enseignant a reçu une alerte</b>. Attends qu'il te laisse reprendre : tes réponses sont gardées.</p><div class="grid2"><button class="btn primary" data-act="qxGo" data-id="${esc(QX.qcmId)}">Voir mon QCM</button><button class="btn" data-mact="close">OK</button></div>`)}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){if(QX&&QX.actif&&route.name==="qcm")qxSortie("a quitté l'application ou changé d'onglet")}else if(QX&&QX.alerte)qxAlerteEleve()});
window.addEventListener("pagehide",()=>{if(QX&&QX.actif&&route.name==="qcm")qxSortie("a fermé la page")});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('[data-act="qxGo"]');if(!b)return;e.stopPropagation();closeModal();openQcmEleve(b.dataset.id,route.name==="enclasse"?"enclasse":"dossier")},true);

/* ---------- Alertes chez le prof : élèves bloqués pendant un examen ---------- */
let QA=null;
function qaStart(){qaStop();QA={list:[],vus:new Set(),cache:false,unsub:null};
  try{QA.unsub=fb.watchQcmExamsBloques(me.uid,list=>{if(!QA)return;const neufs=list.filter(x=>!QA.vus.has(x.id+"|"+(x.derniereSortie||"")));QA.list=list.sort((a,b)=>String(b.derniereSortie||"").localeCompare(String(a.derniereSortie||"")));
    list.forEach(x=>QA.vus.add(x.id+"|"+(x.derniereSortie||"")));
    if(neufs.length){QA.cache=false;vibrer([500,200,500,200,500]);bip(3);
      try{if("Notification" in window&&Notification.permission==="granted"&&document.visibilityState!=="visible")neufs.forEach(x=>new Notification("⚠️ Alerte QCM",{body:`${qaNom(x)} a quitté le QCM « ${x.titre||""} »`,tag:x.id,requireInteraction:true}))}catch(e){}}
    qaRender()})}catch(e){console.warn(e)}}
function qaStop(){if(QA){try{QA.unsub&&QA.unsub()}catch(e){}}QA=null;qaRender()}
function qaNom(x){const n=getReperes(x.classeId)[x.eleveUid],cl=(classes||[]).find(c=>c.id===x.classeId);return`N°${x.numero||"?"}${n?" "+n:""}${cl?" ("+cl.nom+")":""}`}
function qaRender(){let el=document.getElementById("qalerte");const L=QA?QA.list:[];
  if(!L.length){if(el)el.remove();return}
  if(!el){el=document.createElement("div");el.id="qalerte";document.body.appendChild(el)}
  const h=d=>{try{return new Date(d).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}catch(e){return""}};
  el.className=QA.cache?"mini":"";
  el.innerHTML=QA.cache?`<button data-qa="voir">⚠️ ${L.length} élève${L.length>1?"s":""} bloqué${L.length>1?"s":""} (QCM)</button>`
    :`<div class="qa-h"><b>⚠️ Alerte QCM</b><span class="spacer"></span><button class="qa-x" data-qa="cacher" aria-label="Réduire">–</button></div>${L.map(x=>`<div class="qa-it"><div><b>${esc(qaNom(x))}</b> a quitté le QCM « ${esc(x.titre||"")} »<br><small>${esc(x.raison||"")} · ${h(x.derniereSortie)} · ${(x.sorties||[]).length} sortie${(x.sorties||[]).length>1?"s":""}</small></div><button class="btn small primary" data-qa="ok" data-id="${esc(x.id)}">✅ Laisser reprendre</button></div>`).join("")}`}
async function qaAutoriser(id){try{await fb.updateQcmExam(id,{etat:"autorise",autoriseLe:new Date().toISOString()});toast("L'élève peut reprendre son QCM")}catch(e){toast(authMsg(e))}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-qa]");if(!b||!QA)return;const a=b.dataset.qa;
  if(a==="cacher"){QA.cache=true;qaRender()}else if(a==="voir"){QA.cache=false;qaRender()}else if(a==="ok"){b.disabled=true;qaAutoriser(b.dataset.id)}});
document.addEventListener("change",e=>{const t=e.target;
  if(t.id==="qe-file"&&QE){QE.ia.files=[...(t.files||[])];QE.ia.garder=true;rerenderKeep();return}
  if(t.id==="dos-qcm-pdf"){const fs=[...(t.files||[])];t.value="";if(fs.length)openQcmEd(null,{files:fs});return}
  if(t.id==="dos-bq-file"){const fs=[...(t.files||[])];t.value="";if(fs.length)openQcmEd(null,{files:fs,banque:true});return}
  if(t.dataset&&t.dataset.qe==="nums"&&QE&&route.name==="qcmEd"){qeField(t);rerenderKeep();return}
  if(t.dataset&&t.dataset.qe&&QE&&route.name==="qcmEd")qeField(t);else if(t.dataset&&t.dataset.qv&&route.name==="qcm")qvField(t)});
document.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.qe&&QE&&route.name==="qcmEd"&&(t.tagName==="TEXTAREA"||t.type==="text"||!t.type)&&t.tagName!=="SELECT")qeField(t)});

/* ---------- Report dans le tableau des carnets ---------- */
let QS=null;
async function qsLoad(act){QS=null;try{const all=(await fb.listQcms(me.uid)).filter(q=>q.carnet===act&&qNorm(q).mode==="examen");if(!all.length)return;/* 2026.12.07-4 : seuls les QCM d'examen comptent dans la note */
    const items=await Promise.all(all.map(async q=>{const[c,reps]=await Promise.all([fb.getQcmCle(q.id).catch(()=>null),fb.listQcmReps(q.id,me.uid,classe.id).catch(()=>[])]);return{Q:qNorm(q),id:q.id,cle:(c&&c.cle)||{},reps}}));
    const an=await fb.getAflNotes(classe.id+"__"+act).catch(()=>null);QS={act,items,notes:(an&&an.notes)||{}}}catch(e){console.warn(e)}}
// Valeur AFL retenue (QCM + carnet) pour un élève
function qsAfl(uid,afl,P,carnetVal){if(!QS)return null;const its=QS.items.filter(x=>x.Q.afl===afl);if(!its.length)return null;
  const ns=its.map(x=>{const rep=x.reps.find(r=>r.eleveUid===uid);const n=rep?qcmRetenue(x.Q,x.cle,rep):null;return n?n.note/x.Q.sur:null});
  const sur=its.reduce((a,x)=>a+x.Q.sur,0),done=ns.filter(v=>v!==null);
  const manuel=((QS.notes[uid]||{})[afl]);
  let auto=null;if(done.length&&P){const qp=Math.min(sur,P),r=done.reduce((a,b)=>a+b,0)/its.length,reste=P-qp;
    auto=reste>0?(carnetVal===null||carnetVal===undefined?null:qp*r+carnetVal*reste/P):qp*r;if(auto!==null)auto=Math.round(auto*100)/100}
  return{afl,P,auto,manuel:manuel===undefined?null:manuel,val:manuel!==undefined&&manuel!==null?manuel:auto,n:done.length,tot:its.length}}
const qsAfls=()=>QS?[...new Set(QS.items.map(x=>x.Q.afl))].sort():[];
async function qsSetNote(uid,afl,v){const n=JSON.parse(JSON.stringify(QS.notes));n[uid]={...(n[uid]||{})};if(v===null)delete n[uid][afl];else n[uid][afl]=v;
  try{await fb.setAflNotes(classe.id+"__"+QS.act,{profId:me.uid,classeId:classe.id,activite:QS.act,notes:n});QS.notes=n;toast("Note retenue enregistrée");rerenderKeep()}catch(e){toast(authMsg(e))}}
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||!t.dataset.qsn||route.name!=="suivi"||!QS)return;const[uid,afl]=t.dataset.qsn.split("|"),s=String(t.value).trim().replace(",",".");
  const v=s===""?null:parseFloat(s);if(v!==null&&!(v>=0)){toast("Note invalide");return}qsSetNote(uid,afl,v)});

/* ===================== Fiche d'observation cliquable « copie fidèle » (2026.11.21-2) =====================
   modele.gabarit = {html, css, ficheId} : mise en page de la fiche papier du prof, redessinée par l'IA.
   Chaque case à remplir y est un repère <span data-f="section.champ"></span>, remplacé à l'affichage par la case du moteur
   (mêmes valeurs, même correction, même coach, même note de juge). Le gabarit est nettoyé : ni script, ni lien, ni image externe. */
const FF_TAGS=new Set("div span p b strong i em u s br hr table thead tbody tfoot tr th td caption colgroup col h1 h2 h3 h4 h5 h6 ul ol li small sup sub mark section header footer label".split(" "));
const FF_ATTR=new Set(["class","style","colspan","rowspan","data-f","data-v","data-num","align","valign","width","height","title"]);
const ffBadCss=v=>/url\s*\(|expression|@import|javascript:|behavior|-moz-binding|position\s*:\s*(fixed|sticky)|<\//i.test(v);
function ffSanitize(html){const doc=new DOMParser().parseFromString(`<div id="ffr">${String(html||"").slice(0,120000)}</div>`,"text/html"),root=doc.getElementById("ffr");
  const walk=el=>{[...el.children].forEach(c=>{const t=c.tagName.toLowerCase();
    if(!FF_TAGS.has(t)){if(["script","style","iframe","object","embed","link","meta","img","svg","math","form","input","select","textarea","button","a","video","audio","template"].includes(t)){c.remove();return}
      const s=doc.createElement("span");while(c.firstChild)s.appendChild(c.firstChild);c.replaceWith(s);walk(s);return}
    [...c.attributes].forEach(a=>{const n=a.name.toLowerCase();if(!FF_ATTR.has(n)||(n==="style"&&ffBadCss(a.value)))c.removeAttribute(a.name)});
    if(c.hasAttribute("class"))c.setAttribute("class",c.getAttribute("class").split(/\s+/).filter(x=>/^[a-z][\w-]{0,40}$/i.test(x)).map(x=>"ff-"+x.replace(/^ff-/,"")).join(" "));
    walk(c)})};
  walk(root);return root.innerHTML}
// CSS du gabarit, limité au conteneur .ff-fiche (les classes du gabarit sont préfixées ff-)
function ffScopeCss(css){css=String(css||"").slice(0,30000).replace(/\/\*[\s\S]*?\*\//g,"").replace(/@[a-z-]+[^{;]*;/gi,"");
  let out="",i=0;const rules=[];let depth=0,start=0;
  for(;i<css.length;i++){if(css[i]==="{")depth++;else if(css[i]==="}"){depth--;if(depth<=0){rules.push(css.slice(start,i+1));start=i+1;depth=0}}}
  rules.forEach(r=>{const k=r.indexOf("{");let sel=r.slice(0,k).trim(),body=r.slice(k+1,-1);if(!sel||sel.startsWith("@")||body.includes("{"))return;if(ffBadCss(body))return;
    sel=sel.split(",").map(x=>x.trim()).filter(Boolean).map(x=>x.replace(/\.(?!ff-)([a-z][\w-]*)/gi,".ff-$1").replace(/^(html|body|:root)\b/i,"")).map(x=>".ff-fiche "+x.trim()).join(",");
    out+=sel+"{"+body.replace(/[<>]/g,"")+"}\n"});return out}
let FF_CACHE={};
function ffPrep(G){const key=G.html+"\u0000"+G.css;if(FF_CACHE.key===key)return FF_CACHE;
  const h=ffSanitize(G.html).replace(/<span data-f="([^"]+)"[^>]*>[\s\S]*?<\/span>/g,(m,p)=>`@@FF:${p}@@`);
  FF_CACHE={key,h,css:ffScopeCss(G.css),paths:[...h.matchAll(/@@FF:([^@]+)@@/g)].map(x=>x[1])};return FF_CACHE}
function normGabarit(g){if(!g||typeof g!=="object"||!g.html)return null;return{html:String(g.html).slice(0,120000),css:String(g.css||"").slice(0,30000),...(g.ficheId?{ficheId:String(g.ficheId)}:{})}}
// La fiche affichée : chaque repère devient la case du moteur, sans son intitulé (la fiche l'affiche déjà)
function ffHTML(M,s,base,lockFor,V,sm){const P=ffPrep(M.gabarit),done=new Set();
  const cell=path=>{const[a,b]=path.split(".");const S=gSec(M,a),f=S&&S.champs.find(c=>c.id===b);if(!f)return"";done.add(path);
    const f2={...f,label:"",aide:"",unite:"",ffTiles:f.type==="choix"&&(f.options||[]).length<=8};return`<span class="ff-cell ff-t-${f.type}${f.coach&&M.partage==="coach"?" ff-coach":""}" title="${esc(f.label)}">${gFieldHTML(M,s,S,f2,base,lockFor(f),V,sm&&sm[path])}</span>`};
  let h=(M.versions&&s?ffReorder(P.h,verOrdre(M,verN(M,s))):P.h).replace(/@@FF:([^@]+)@@/g,(m,p)=>cell(p));
  const rest=[];verSections(M,s).forEach(S=>S.champs.forEach(f=>{const p=S.id+"."+f.id;if(!done.has(p)&&f.type!=="resume")rest.push(`<div class="ff-rest">${gFieldHTML(M,s,S,f,base,lockFor(f),V,sm&&sm[p])}</div>`)}));
  return`<style>${P.css}</style><section class="card ff-wrap" id="gsec-ff"><div class="ff-scroll"><div class="ff-fiche">${h}</div></div>
    ${rest.length?`<div class="ff-more"><div class="hint" style="margin:6px 0">Autres cases de la fiche</div><div class="stack" style="gap:10px">${rest.join("")}</div></div>`:""}
    ${M.gabarit.ficheId&&me&&me.role!=="eleve"?`<button class="btn ghost small" data-act="ffOrig" style="margin-top:8px">📄 Voir la fiche d'origine</button>`:""}</section>`}
// Choix affiché en cases à cocher, comme sur la fiche papier (2026.11.21-7). Couleur automatique si l'option est une couleur.
const FF_COUL={jaune:"#fde68a",bleu:"#93c5fd",vert:"#86efac",rouge:"#fca5a5",orange:"#fdba74",violet:"#c4b5fd",rose:"#f9a8d4",gris:"#d1d5db",marron:"#d6b48a",noir:"#374151",blanc:"#ffffff",turquoise:"#99f6e4",or:"#fcd34d",argent:"#e5e7eb",bronze:"#e3b78a"};
const ffCoul=o=>{const n=String(o).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();return FF_COUL[n]||FF_COUL[n.split(/\s+/)[0]]||""};
function ffTiles(f,v,id,k,L){return`<div class="ff-tiles" role="radiogroup">${(f.options||[]).map((o,i)=>{const c=ffCoul(o),on=v===o;
  return`<label class="ff-tile${on?" on":""}${c?" coul":""}${c==="#374151"?" fonce":""}"${c?` style="background:${c}"`:""}><input type="radio" name="${id}" id="${id}-${i}" data-k="${k}" value="${esc(o)}" data-rerender ${on?"checked":""} ${L?"disabled":""}><span class="ff-box" aria-hidden="true">${on?"✓":""}</span><span class="ff-opt">${esc(o)}</span></label>`}).join("")}</div>`}
// Carte de l'éditeur (onglet Page)
/* 2026.11.30-8 : placer les cases à la main dans la copie fidèle (sans IA).
   On touche une case (pastille), puis la cellule où la mettre ; toucher une autre pastille les échange. */
let FFM={on:false,sel:null};
const FFM_T="td,th,li,p,dd,div:empty,span:empty";
function ffmDoc(html){const d=new DOMParser().parseFromString(`<div id="ffr">${ffSanitize(html)}</div>`,"text/html");return d.getElementById("ffr")}
const ffmTargets=root=>[...root.querySelectorAll(FFM_T)].filter(e=>!e.hasAttribute("data-f")&&!e.closest("[data-f]"));
function ffmView(M){const root=ffmDoc(M.gabarit.html),lab=q=>{const f=gField(M,q);return f?f.label:"(case supprimée)"};
  ffmTargets(root).forEach((e,k)=>{e.setAttribute("data-act","ffMT");e.setAttribute("data-ti",k);e.setAttribute("data-ffm","1")});
  const placed=new Set();root.querySelectorAll("[data-f]").forEach(e=>{const q=e.getAttribute("data-f");placed.add(q);const b=root.ownerDocument.createElement("span");
    b.className="ffm-k"+(FFM.sel===q?" on":"")+(gField(M,q)?"":" bad");b.setAttribute("data-act","ffMK");b.setAttribute("data-q",q);b.textContent=lab(q);e.replaceWith(b)});
  const out=[];M.sections.forEach(S=>S.champs.forEach(f=>{const q=S.id+"."+f.id;if(!placed.has(q)&&f.type!=="resume")out.push(`<span class="ffm-k${FFM.sel===q?" on":""}" data-act="ffMK" data-q="${esc(q)}">${esc(f.label)}</span>`)}));
  return`<div class="ffm-help">${FFM.sel?`<b>« ${esc(lab(FFM.sel))} »</b> : touchez la cellule où la placer, ou une autre case pour les échanger. <button class="btn ghost small" data-act="ffMOut">Sortir de la fiche</button> <button class="btn ghost small" data-act="ffMK" data-q="${esc(FFM.sel)}">Annuler</button>`:"Touchez une case (pastille), puis la cellule de la fiche où elle doit aller."}</div>
    <style>${ffPrep(M.gabarit).css}</style><div class="ff-scroll"><div class="ff-fiche ffm">${root.innerHTML}</div></div>
    <div class="ffm-out"><span class="hint">Cases hors de la fiche (affichées en dessous) :</span> ${out.join(" ")||'<span class="hint">aucune</span>'}</div>`}
function ffmApply(fn){mutDraft(M=>{const root=ffmDoc(M.gabarit.html);fn(root,M);M.gabarit={...M.gabarit,html:root.innerHTML}})}
function ffmClick(a,b){if(!modeleEdit||!modeleEdit.draft.gabarit)return true;
  if(a==="ffMOn"){FFM={on:!FFM.on,sel:null};rerenderKeep();return true}
  if(a==="ffMK"){const q=b.dataset.q;if(!FFM.sel||FFM.sel===q){FFM.sel=FFM.sel===q?null:q;rerenderKeep();return true}
    const x=FFM.sel;FFM.sel=null;ffmApply(root=>{const A=[...root.querySelectorAll("[data-f]")].filter(e=>e.getAttribute("data-f")===x),B=[...root.querySelectorAll("[data-f]")].filter(e=>e.getAttribute("data-f")===q);
      if(A.length){A.forEach(e=>e.setAttribute("data-f",q));B.forEach(e=>e.setAttribute("data-f",x))}else B.forEach(e=>{e.setAttribute("data-f",x)})});toast("Cases échangées");return true}
  if(a==="ffMT"){if(!FFM.sel){toast("Touchez d'abord une case (pastille)");return true}const x=FFM.sel,ti=+b.dataset.ti;FFM.sel=null;
    ffmApply((root,M)=>{root.querySelectorAll("[data-f]").forEach(e=>{if(e.getAttribute("data-f")===x)e.remove()});const t=ffmTargets(root)[ti];if(!t)return;
      const sp=root.ownerDocument.createElement("span");sp.setAttribute("data-f",x);sp.textContent=(gField(M,x)||{}).label||"";t.appendChild(sp)});toast("Case placée");return true}
  if(a==="ffMOut"){const x=FFM.sel;FFM.sel=null;if(x)ffmApply(root=>root.querySelectorAll("[data-f]").forEach(e=>{if(e.getAttribute("data-f")===x)e.remove()}));return true}
  return true}
function ffEdCard(M){const P=ffPrep(M.gabarit),all=[];M.sections.forEach(S=>S.champs.forEach(f=>all.push(S.id+"."+f.id)));const manq=all.filter(p=>!P.paths.includes(p)).length;
  return`<section class="card stack" style="gap:8px;border:2px solid #5b5bd6"><div class="sec-h"><h3>🖼️ Copie fidèle de votre fiche</h3></div>
    <p class="hint" style="margin:0">La page garde la mise en page de votre fiche papier. Les cases ci-dessous (types, coach, calculs) se placent dans la fiche ; leur intitulé sert d'aide. ${manq?`${manq} case${manq>1?"s":""} ne figure${manq>1?"nt":""} pas dans la fiche : elle${manq>1?"s":""} s'affiche${manq>1?"nt":""} en dessous.`:""} Pour placer une case ailleurs : « ✋ Placer les cases ». Pour changer le dessin de la fiche (lignes, colonnes, titres), utilisez « Modifier en parlant à l'IA ».</p>
    ${FFM.on?ffmView(M):""}
    <div class="row">${M.gabarit.ficheId?`<button class="btn small" data-act="ffOrig">📄 Voir la fiche d'origine</button>`:""}<button class="btn small" data-act="mTab" data-t="apercu">▶ Voir la fiche cliquable</button><button class="btn small${FFM.on?" primary":""}" data-act="ffMOn">${FFM.on?"✓ Terminer le placement":"✋ Placer les cases"}</button><button class="btn ghost small danger" data-act="ffDrop">Retirer la mise en page</button></div></section>`}
async function ffOrig(){const id=MOD&&MOD.gabarit&&MOD.gabarit.ficheId||modeleEdit&&modeleEdit.draft.gabarit&&modeleEdit.draft.gabarit.ficheId;if(!id)return;
  try{const f=await fb.getFiche(id);if(!f)throw{code:"not-found"};await loadFicheData(f);openModal(`<h3>Fiche d'origine</h3><div style="max-height:70vh;overflow:auto">${vFicheViewer(f)}</div><button class="btn" data-mact="close">Fermer</button>`)}catch(e){toast(authMsg(e))}}
function ffClick(a,b){
  if(/^ffM[A-Z]/.test(a))return ffmClick(a,b);
  if(a==="ffOrig"){ffOrig();return true}
  if(a==="ffDrop"&&modeleEdit){confirmBox("Retirer la mise en page ?","Le carnet garde ses cases, mais s'affichera comme un carnet classique (une partie sous l'autre).","Retirer",()=>{closeModal();mutDraft(M=>{delete M.gabarit})},true);return true}
  if(a==="ffVer"){verSet(b.dataset.n);return true}
  if(a==="ffVerU"||a==="ffVerMix")return verProfClick(a,b);
  if(a==="ffVerDrop"||a==="ffVerCree")return verEdClick(a);
  return false}

/* ===================== Versions d'une fiche (2026.11.21-8) =====================
   modele.versions = {nb, blocs:[{id,nom}], ordres?:[[id…]…]} : une seule fiche, plusieurs versions où seul l'ordre
   des ateliers change (par défaut : décalage d'un cran, la version 2 commence au 2e atelier…).
   bloc.id = id de la section de l'atelier ; dans le gabarit, le bloc de l'atelier porte data-v="id" et son numéro data-num.
   La version d'une page est dans valeurs._version = {n, par:"prof"|"coach"|"auto", t}. Les résultats restent rangés
   par atelier (mêmes cases) : correction et note inchangées.
   Lancement de la séance (prof) : seanceJour.versions[modeleId] = {nb, titre, t, par:{clé:{n,l,t}}} ; clé = id du carnet de groupe ou uid. */
function normVersions(v){if(!v||typeof v!=="object")return null;const ids=new Set();
  const blocs=(Array.isArray(v.blocs)?v.blocs:[]).map(b=>typeof b==="string"?{id:b,nom:b}:b).filter(b=>b&&b.id!=null&&String(b.id).trim())
    .map(b=>({id:String(b.id).trim().slice(0,60),nom:String(b.nom||b.id).slice(0,80)})).filter(b=>!ids.has(b.id)&&ids.add(b.id)).slice(0,20);
  if(blocs.length<2)return null;
  const ordres=(Array.isArray(v.ordres)?v.ordres:[]).map(o=>Array.isArray(o)?[...new Set(o.map(String).filter(x=>ids.has(x)))]:[]).filter(o=>o.length).slice(0,20);
  let nb=parseInt(v.nb);if(!(nb>=2))nb=ordres.length>=2?ordres.length:blocs.length;nb=Math.min(20,Math.max(2,nb));
  const out={nb,blocs};if(ordres.length&&ordres.some((o,i)=>o.join("|")!==verRot(blocs,i).join("|")))out.ordres=ordres;return out}
const verRot=(blocs,k)=>{const ids=blocs.map(b=>b.id),n=k%ids.length;return ids.slice(n).concat(ids.slice(0,n))};
function verOrdre(M,n){const V=M.versions,o=V.ordres&&V.ordres[n-1];if(!o)return verRot(V.blocs,n-1);return o.concat(V.blocs.map(b=>b.id).filter(x=>!o.includes(x)))}
const verN=(M,s)=>{const n=parseInt(s&&s.valeurs&&s.valeurs._version&&s.valeurs._version.n);return n>=1&&n<=M.versions.nb?n:1};
const verNom=(M,id)=>{const b=M.versions.blocs.find(x=>x.id===id);return b?b.nom:id};
const verHash=k=>{let h=7;for(const c of String(k))h=(h*31+c.charCodeAt(0))>>>0;return h};
// Version attribuée par le prof au lancement de la séance (élève ou groupe), sinon répartition automatique stable.
function gAutoVersion(M,s){if(!M.versions||!s||PREVIEW||RO||CORR||VUE||COACH||s.valide||!me||me.role!=="eleve")return;
  const sj=eleveClasse&&eleveClasse.seanceJour,key=isGroupe()?carnetId:me.uid;
  const e=sj&&sj.date===s.date&&sj.versions&&sj.versions[activite]&&sj.versions[activite].par&&sj.versions[activite].par[key];
  const cur=s.valeurs._version;let nv=null;
  if(e&&e.n>=1&&e.n<=M.versions.nb&&(!cur||(+e.t||0)>(+cur.t||0))&&(!cur||cur.n!==e.n))nv={n:e.n,par:"prof",t:+e.t||0};
  else if(!cur)nv={n:verHash(key+"|"+s.date)%M.versions.nb+1,par:"auto",t:0};
  if(nv){s.valeurs._version=nv;setTimeout(save,0)}}
// Bandeau en haut de la fiche : « Version 3 : commence par Farmer carry » + changement d'un clic (coach, aperçu)
function verBar(M,s,edit){if(!M.versions)return"";const n=verN(M,s),o=verOrdre(M,n),nb=M.versions.nb;
  return`<div class="ver-bar"><div class="ver-t"><b>Version ${n}</b> : commence par <b>${esc(verNom(M,o[0]))}</b></div>
    <div class="ver-o hint">${o.map((id,i)=>`${i+1}. ${esc(verNom(M,id))}`).join(" · ")}</div>
    ${edit?`<div class="ver-ch" role="group" aria-label="Changer de version">${Array.from({length:nb},(x,i)=>`<button type="button" data-act="ffVer" data-n="${i+1}" aria-pressed="${n===i+1}">V${i+1}</button>`).join("")}</div>`:""}</div>`}
// Réordonne les blocs data-v du gabarit (chaque parent garde ses emplacements) et renumérote data-num.
let VER_CACHE={};
function ffReorder(h,ordre){const key=h.length+"|"+ordre.join("|");if(VER_CACHE.h===h&&VER_CACHE.key===key)return VER_CACHE.out;
  const doc=new DOMParser().parseFromString(`<div id="vr">${h}</div>`,"text/html"),root=doc.getElementById("vr");
  const els=[...root.querySelectorAll("[data-v]")].filter(e=>!e.parentElement.closest("[data-v]"));
  const parents=[...new Set(els.map(e=>e.parentElement))];
  parents.forEach(p=>{const kids=[...p.children],slots=[],grp={},seen=[];
    kids.forEach((k,i)=>{const id=k.getAttribute("data-v");if(id==null||k.parentElement.closest("[data-v]"))return;slots.push(i);if(!grp[id]){grp[id]=[];seen.push(id)}grp[id].push(k)});
    const seq=ordre.filter(id=>grp[id]).concat(seen.filter(id=>!ordre.includes(id))),nw=seq.flatMap(id=>grp[id]);
    if(nw.length!==slots.length)return;const arr=kids.slice();slots.forEach((si,j)=>arr[si]=nw[j]);p.replaceChildren(...arr)});
  const pos={};ordre.forEach((id,i)=>pos[id]=i+1);
  root.querySelectorAll("[data-v]").forEach(b=>{const id=b.getAttribute("data-v");if(!pos[id])return;
    const nums=b.matches("[data-num]")?[b]:[...b.querySelectorAll("[data-num]")].filter(x=>x.closest("[data-v]")===b);nums.forEach(x=>x.textContent=String(pos[id]))});
  VER_CACHE={h,key,out:root.innerHTML};return VER_CACHE.out}
// Carnet classique : les sections des ateliers prennent l'ordre de la version (les autres restent à leur place)
function verSections(M,s,list){list=list||M.sections;if(!M.versions)return list;const o=verOrdre(M,verN(M,s)),ids=new Set(o);
  const slots=[],grp=list.filter((S,i)=>{if(ids.has(S.id)){slots.push(i);return true}return false});
  const nw=o.map(id=>grp.find(S=>S.id===id)).filter(Boolean);if(nw.length!==slots.length)return list;const arr=list.slice();slots.forEach((si,j)=>arr[si]=nw[j]);return arr}
function verSet(n){const s=curS&&data?curS():null;if(!s||!MOD||!MOD.versions)return;n=Math.max(1,Math.min(MOD.versions.nb,parseInt(n)||1));
  if(COACH){if(s.valide)return;s.valeurs._version={n,par:"coach",t:Date.now()};save();rerenderKeep();toast(`Version ${n} : commence par ${verNom(MOD,verOrdre(MOD,n)[0])}`);return}
  if(PREVIEW||VUE){s.valeurs._version={n,par:"prof",t:Date.now()};rerenderKeep()}}

/* --- Prof : répartition des versions au lancement de la séance, changement d'un clic --- */
function verShuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
async function verUnites(mid){const[el,cs]=await Promise.all([fb.listEleves(classe.id),fb.listCarnets(me.uid,classe.id,mid).catch(()=>[])]);
  const inG=new Set(),u=[];el.sort((a,b)=>(a.numero||0)-(b.numero||0));const num={};el.forEach(e=>num[e.id]=e.numero||0);
  cs.filter(c=>c.groupe&&(c.membres||[]).length).forEach(c=>{c.membres.forEach(x=>inG.add(x));u.push({k:c.id,l:"👥 "+(c.logins||[]).join(", "),o:Math.min(...c.membres.map(x=>num[x]??999))})});
  el.filter(e=>!inG.has(e.id)).forEach(e=>u.push({k:e.id,l:e.login||("n°"+(e.numero||"?")),o:e.numero||0}));
  return u.sort((a,b)=>a.o-b.o)}
async function verRepartir(sj,dd,seul){const old=sj.versions||{},out={};
  for(const it of (sj.items||[]).filter(x=>x.t==="carnet")){if(seul&&it.id!==seul){if(old[it.id])out[it.id]=old[it.id];continue}
    const x=(dd&&dd.all||[]).find(y=>y.id===it.id);let M0=x&&x.M;try{if(!M0&&x&&x.doc)M0=normModele(x.doc.modele||x.doc.brouillon)}catch(e){M0=null}
    if(!M0||!M0.versions)continue;const nb=M0.versions.nb,t=Date.now();
    const keep=!seul&&old[it.id]&&old[it.id].nb===nb&&sj.date===old[it.id].d?old[it.id]:null;if(keep){out[it.id]=keep;continue}
    const us=verShuffle(await verUnites(it.id)),par={};us.forEach((u,i)=>par[u.k]={n:i%nb+1,l:u.l.slice(0,120),t});
    out[it.id]={nb,titre:String(it.titre||M0.titre||"").slice(0,80),d:sj.date,t,par,noms:verOrdreNoms(M0)}}
  if(Object.keys(out).length)sj.versions=out;else delete sj.versions;return sj}
const verOrdreNoms=M=>Array.from({length:M.versions.nb},(x,i)=>verNom(M,verOrdre(M,i+1)[0]));
function vVersionsProf(sj){const vs=sj&&sj.date===today()&&sj.versions;if(!vs||!Object.keys(vs).length)return"";
  return Object.entries(vs).map(([mid,v])=>{const ents=Object.entries(v.par||{}).sort((a,b)=>a[1].l.localeCompare(b[1].l,"fr",{numeric:true}));
    const cnt=Array.from({length:v.nb},(x,i)=>ents.filter(e=>e[1].n===i+1).length);
    return`<div class="ver-prof stack" style="gap:6px"><div class="row" style="gap:8px"><strong>🔢 Versions · ${esc(v.titre||"Fiche")}</strong><span class="spacer"></span><button class="btn ghost small" data-act="ffVerMix" data-m="${esc(mid)}">🔀 Répartir à nouveau</button></div>
      <div class="hint">${cnt.map((c,i)=>`V${i+1}${v.noms&&v.noms[i]?" ("+esc(v.noms[i])+")":""} : ${c}`).join(" · ")} — touchez une version pour la changer.</div>
      <div class="ver-list">${ents.map(([k,e])=>`<div class="ver-u"><span class="ver-l">${esc(e.l)}</span><span class="ver-ch sm">${Array.from({length:v.nb},(x,i)=>`<button type="button" data-act="ffVerU" data-m="${esc(mid)}" data-k="${esc(k)}" data-n="${i+1}" aria-pressed="${e.n===i+1}">${i+1}</button>`).join("")}</span></div>`).join("")||'<span class="hint">Aucun élève dans la classe.</span>'}</div></div>`}).join("")}
async function verProfSave(sj,msg){try{await fb.updateClasse(classe.id,{seanceJour:sj});classe.seanceJour=sj;if(msg)toast(msg);rerenderKeep()}catch(x){toast(authMsg(x))}}
function verProfClick(a,b){const sj0=classe&&classe.seanceJour;if(!sj0||!sj0.versions)return true;const sj=clone(sj0),mid=b.dataset.m,v=sj.versions[mid];if(!v)return true;
  if(a==="ffVerU"){const e=v.par[b.dataset.k];if(!e)return true;const n=parseInt(b.dataset.n);if(e.n===n)return true;e.n=n;e.t=Date.now();verProfSave(sj,`${e.l} : version ${n}`);return true}
  if(a==="ffVerMix"){(async()=>{const dd=(classeDossiers||[]).find(x=>x.d.id===sj.dossierId);if(!dd){toast("Activité introuvable");return}await verRepartir(sj,dd,mid);verProfSave(sj,"Versions réparties à nouveau")})();return true}
  return true}

/* --- Éditeur : carte « Versions » (onglet Page) --- */
function verEdCard(M){const V=M.versions;
  if(!V){const ok=M.sections.filter(S=>S.champs.some(f=>f.type!=="resume"&&f.type!=="pseudo")).length>=2;if(!ok)return"";
    return`<details class="card madv"><summary>🔢 Versions de la fiche (ordre des ateliers décalé)</summary><p class="hint">Votre fiche papier existe en plusieurs versions où seul l'ordre des ateliers change ? L'appli garde une seule fiche et en tire les versions : au lancement de la séance, elle les répartit entre les élèves ou les groupes. Chaque partie du carnet = un atelier.${M.gabarit?" Pour que la mise en page suive l'ordre, demandez-le aussi à l'IA (« Modifier en parlant à l'IA » : « ma fiche a des versions où l'ordre des ateliers change »).":""}</p>
      <button class="btn small" data-act="ffVerCree">Créer les versions à partir des parties</button></details>`}
  const nbMax=Math.min(20,V.ordres?Math.max(V.ordres.length,V.blocs.length):V.blocs.length);
  return`<section class="card stack" style="gap:8px;border:2px solid #0f766e"><div class="sec-h"><h3>🔢 ${V.nb} versions de la fiche</h3></div>
    <p class="hint" style="margin:0">${V.ordres?"Ordre des ateliers propre à chaque version (lu sur votre fiche).":"La version 2 commence au 2e atelier, la version 3 au 3e… (décalage d'un cran)."} Au lancement de la séance (« Séance d'aujourd'hui »), l'appli répartit les versions entre les élèves ou les groupes ; vous pouvez en changer d'un clic, et le coach aussi sur sa fiche. Les résultats restent rangés par atelier : correction et note inchangées.</p>
    <div class="hint">${Array.from({length:V.nb},(x,i)=>`<div><b>V${i+1}</b> : ${verOrdre(M,i+1).map(id=>esc(verNom(M,id))).join(" → ")}</div>`).join("")}</div>
    <div class="row" style="align-items:end">${mSel("versions.nb",V.nb,Array.from({length:nbMax-1},(x,i)=>[i+2,`${i+2} versions`]),"Nombre de versions",'data-mt="num"')}<button class="btn ghost small danger" data-act="ffVerDrop">Supprimer les versions</button></div></section>`}
function verEdClick(a){if(!modeleEdit)return true;
  if(a==="ffVerDrop"){mutDraft(M=>{delete M.versions});return true}
  if(a==="ffVerCree"){mutDraft(M=>{const ss=M.sections.filter(S=>S.champs.some(f=>f.type!=="resume"&&f.type!=="pseudo"));M.versions={nb:ss.length,blocs:ss.map(S=>({id:S.id,nom:S.titre||S.id}))}});return true}
  return true}

/* ====================================================================
   Établissements, actualités et défis d'établissement, inscriptions,
   noms des élèves (liste locale + chiffrement par phrase secrète) — 2026.11.21-2
   ==================================================================== */
let ET={etab:null,dem:null,loaded:false,loading:null,demandes:[],sugg:null,form:{nom:"",commune:""}};
const ET_STOP=new Set("college lycee cite scolaire de du des la le les l d et en au aux a polyvalent polyvalente general generale technologique professionnel professionnelle prive privee public publique lp lgt lpo clg ensemble etablissement ecole groupe".split(" "));
const etTok=s=>norm(s).replace(/['’`\-_.,;:()"/«»]/g," ").split(" ").filter(w=>w&&!ET_STOP.has(w)).map(w=>w==="saint"?"st":w==="sainte"?"ste":w);
const etNorm=s=>etTok(s).join(" ");
const etNormCom=s=>norm(s).replace(/['’`\-_.,;:()"/]/g," ").split(" ").filter(Boolean).map(w=>w==="saint"?"st":w==="sainte"?"ste":w).join(" ");
function etLev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return m||n;let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
const etSim=(a,b)=>!a||!b?0:a===b?1:1-etLev(a,b)/Math.max(a.length,b.length);
// Score tolérant aux fautes : nom (texte entier ou mot à mot) 75 %, commune 25 %
function etScore(nom,commune,E){const a=etNorm(nom),b=E.nomNorm||etNorm(E.nom),ta=a.split(" ").filter(Boolean),tb=b.split(" ").filter(Boolean);
  let s=etSim(a,b);if(ta.length&&tb.length){const t=ta.reduce((m,w)=>m+Math.max(...tb.map(v=>etSim(w,v))),0)/Math.max(ta.length,tb.length);s=Math.max(s,t)}
  const c=etSim(etNormCom(commune),E.communeNorm||etNormCom(E.commune));return{nom:s,com:c,tot:s*.75+c*.25}}
const estAdmin=()=>!!(ET.etab&&(ET.etab.admins||[]).includes(me.uid));
async function etLoad(){if(!me||me.role==="eleve")return;if(ET.loading)return ET.loading;
  ET.loading=(async()=>{try{const[L,D]=await Promise.all([fb.listMesEtabs(me.uid),fb.listMesEtabDemandes(me.uid).catch(()=>[])]);
    ET.etab=L[0]||null;ET.dem=D[0]||null;if(ET.etab&&ET.dem){fb.deleteEtabDemande(ET.dem.id).catch(()=>{});ET.dem=null}
    ET.demandes=ET.etab&&estAdmin()?await fb.listEtabDemandes(ET.etab.id).catch(()=>[]):[];ET.loaded=true;etSyncClasses();etPullNoms()}
    catch(e){console.warn("établissement",e);ET.loaded=true}finally{ET.loading=null}})();return ET.loading}
// Les classes du prof portent l'établissement : ses élèves voient ainsi les actualités et défis communs.
async function etSyncClasses(){const id=ET.etab?ET.etab.id:"";for(const c of classes||[]){if((c.etabId||"")===id)continue;try{await fb.updateClasse(c.id,{etabId:id});c.etabId=id}catch(e){console.warn(e)}}}
function etRefresh(){if(["compte","classes","classe","profAccueil"].includes(route.name))rerenderKeep()}
/* --- Carte « Mon établissement » (onglet Compte) --- */
function vEtabCard(){if(!ET.loaded){etLoad().then(etRefresh);return`<section class="card"><h3>🏫 Mon établissement</h3><p class="hint" style="margin:0">Chargement…</p></section>`}
  const E=ET.etab;
  if(E){const adm=estAdmin(),em=E.emails||{},cle=etCleLocale(E.id);
    return`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>🏫 ${esc(E.nom)}</h3><span class="hint">${esc(E.commune||"")}</span><span class="spacer"></span><span class="chip">${adm?"Administrateur":"Membre"}</span></div>
    ${adm&&ET.demandes.length?`<div class="et-dem"><b>Demandes pour rejoindre l'établissement</b>${ET.demandes.map(d=>`<div class="dem"><div><strong>${esc(d.email||"")}</strong> <span class="hint">· ${esc(tsDate(d.createdAt))}</span></div><div class="row"><button class="btn primary small" data-et="etAccept" data-id="${d.id}">Accepter</button><button class="btn ghost small" data-et="etRefuse" data-id="${d.id}">Refuser</button></div></div>`).join("")}</div>`:""}
    <details${adm?" open":""}><summary><strong>Professeurs (${(E.profs||[]).length})</strong></summary><div class="list-s" style="margin-top:8px">${(E.profs||[]).map(u=>{const a=(E.admins||[]).includes(u);return`<div class="s-item" style="cursor:default"><div><strong>${esc(em[u]||"Professeur")}</strong>${u===me.uid?' <span class="hint">(vous)</span>':""}<div class="hint">${a?"Administrateur":"Membre"}</div></div>
      ${adm&&u!==me.uid?`<div class="row" style="gap:6px;flex-wrap:nowrap">${a?`<button class="btn ghost small" data-et="etAdmin" data-u="${u}" data-v="0">Retirer admin</button>`:`<button class="btn ghost small" data-et="etAdmin" data-u="${u}" data-v="1">Nommer admin</button>`}<button class="btn ghost small danger" data-et="etRetirer" data-u="${u}" aria-label="Retirer de l'établissement">✕</button></div>`:""}</div>`}).join("")}</div>
      ${adm?`<p class="hint" style="margin:6px 0 0">Nommez au moins un autre administrateur : si vous partez, il pourra valider les nouvelles demandes.</p>`:""}</details>
    <div class="et-key"><b>🔑 Phrase secrète de l'établissement</b>
      <p class="hint" style="margin:4px 0 8px">Elle chiffre les noms de vos élèves sur cet appareil avant tout envoi : le serveur ne voit jamais les noms. Elle se transmet de vive voix ou par l'ENT, jamais par l'appli.</p>
      ${!E.verif?(adm?`<button class="btn small primary" data-et="etPhraseSet">Choisir la phrase secrète</button>`:`<p class="hint" style="margin:0">L'administrateur n'a pas encore choisi de phrase secrète. Les noms restent seulement sur cet appareil.</p>`)
        :cle?`<div class="row"><span class="chip" style="border-color:var(--d4);color:var(--d4)">✓ Phrase saisie sur cet appareil</span><button class="btn ghost small" data-et="etSyncNoms">↻ Synchroniser les noms</button><button class="btn ghost small" data-et="etOublier">Oublier sur cet appareil</button>${adm?`<button class="btn ghost small" data-et="etPhraseSet">Changer la phrase</button>`:""}</div>`
        :`<div class="row"><button class="btn small primary" data-et="etPhraseAsk">Saisir la phrase secrète</button><span class="hint">Une seule fois par appareil.</span></div>`}</div>
    <div class="row"><button class="btn small" data-et="etRgpd">📄 Information des familles (RGPD)</button><span class="spacer"></span><button class="btn ghost small danger" data-et="etQuitter">Quitter l'établissement</button></div></section>`}
  if(ET.dem)return`<section class="card stack" style="gap:8px"><h3>🏫 Mon établissement</h3><p style="margin:0">Demande envoyée pour rejoindre <b>${esc(ET.dem.nom||"l'établissement")}</b>${ET.dem.commune?` (${esc(ET.dem.commune)})`:""}.</p>
    <p class="hint" style="margin:0">Un administrateur de l'établissement doit la valider. En attendant, les fonctions d'établissement (actualités et défis communs, noms partagés) ne sont pas disponibles.</p>
    <div class="row"><button class="btn ghost small" data-et="etRecharger">↻ Vérifier</button><button class="btn ghost small danger" data-et="etAnnulerDem">Annuler la demande</button></div></section>`;
  const S=ET.sugg;
  return`<section class="card stack" style="gap:10px"><h3>🏫 Mon établissement</h3><p class="hint" style="margin:0">Indiquez votre établissement pour partager avec vos collègues des actualités et des défis communs à tous vos élèves, et les inscriptions aux compétitions.</p>
    <div class="grid2"><label class="f">Nom de l'établissement<input id="et-nom" maxlength="80" placeholder="ex. Lycée Raymond Poincaré" value="${esc(ET.form.nom)}"></label><label class="f">Commune<input id="et-com" maxlength="60" placeholder="ex. Bar-le-Duc" value="${esc(ET.form.commune)}"></label></div>
    <div class="err" id="et-err"></div>
    ${S?`<div class="et-sugg">${S.length?`<b>Vouliez-vous dire…</b>${S.map(x=>`<div class="s-item" style="cursor:default"><div><strong>${esc(x.nom)}</strong><div class="hint">${esc(x.commune||"")} · ${(x.profs||[]).length} prof${(x.profs||[]).length>1?"s":""}</div></div><button class="btn primary small" data-et="etRejoindre" data-id="${x.id}">Rejoindre</button></div>`).join("")}`:`<p class="hint" style="margin:0">Aucun établissement ressemblant n'est encore inscrit.</p>`}
      <button class="btn small" data-et="etCreer">${S.length?"Non, ":""}Créer « ${esc(ET.form.nom)}${ET.form.commune?` (${esc(ET.form.commune)})`:""} »</button>
      <p class="hint" style="margin:0">Rejoindre : votre demande est validée par un administrateur de l'établissement. Créer : vous en devenez l'administrateur.</p></div>`
    :`<button class="btn primary" data-et="etChercher" style="justify-self:start">Continuer</button>`}</section>`}
function vEtabNudge(){if(!ET.loaded||ET.etab||ET.dem||load("etNudgeOff"))return"";
  return`<section class="card"><div class="row"><div><strong>🏫 Indiquez votre établissement</strong><div class="hint">Actualités et défis communs avec vos collègues, inscriptions aux compétitions.</div></div><span class="spacer"></span><button class="btn small" data-nav="compte">Indiquer</button><button class="btn ghost small" data-et="etNudgeOff" aria-label="Masquer">✕</button></div></section>`}
async function etChercher(){const nom=($("#et-nom")||{}).value||"",com=($("#et-com")||{}).value||"",err=$("#et-err");ET.form={nom:nom.trim(),commune:com.trim()};
  if(etNorm(nom).length<2||!com.trim()){if(err)err.textContent="Indiquez le nom de l'établissement et la commune.";return}
  try{const L=await fb.listEtabs();ET.sugg=L.map(x=>({...x,_s:etScore(nom,com,x)})).filter(x=>x._s.tot>=.6||(x._s.nom>=.8)||(x._s.com>=.9&&x._s.nom>=.45)).sort((a,b)=>b._s.tot-a._s.tot).slice(0,4);rerenderKeep()}
  catch(e){if(err)err.textContent=authMsg(e)}}
async function etClick(a,b){
  if(a==="etNudgeOff"){store("etNudgeOff",1);rerenderKeep();return}
  if(a==="etChercher"){etChercher();return}
  if(a==="etRecharger"){ET.loaded=false;await etLoad();rerenderKeep();if(!ET.etab&&ET.dem)toast("Toujours en attente de validation");return}
  if(a==="etCreer"){const{nom,commune}=ET.form;if(!nom)return;b.disabled=true;
    try{const d={nom:nom.slice(0,80),nomNorm:etNorm(nom),commune:commune.slice(0,60),communeNorm:etNormCom(commune),createur:me.uid,admins:[me.uid],profs:[me.uid],emails:{[me.uid]:me.email||""}};
      const id=await fb.createEtab(d);ET.etab={id,...d};ET.sugg=null;etSyncClasses();toast("Établissement créé : vous en êtes l'administrateur");rerenderKeep()}catch(e){b.disabled=false;toast(authMsg(e))}return}
  if(a==="etRejoindre"){const x=(ET.sugg||[]).find(y=>y.id===b.dataset.id);if(!x)return;b.disabled=true;
    try{await fb.setEtabDemande(x.id,me.uid,{email:me.email||"",nom:x.nom,commune:x.commune||""});ET.dem={id:x.id+"__"+me.uid,etabId:x.id,nom:x.nom,commune:x.commune};ET.sugg=null;toast("Demande envoyée à l'administrateur");rerenderKeep()}catch(e){b.disabled=false;toast(authMsg(e))}return}
  if(a==="etAnnulerDem"){try{await fb.deleteEtabDemande(ET.dem.id);ET.dem=null;rerenderKeep()}catch(e){toast(authMsg(e))}return}
  const E=ET.etab;
  if(a==="etAccept"&&E){const d=ET.demandes.find(x=>x.id===b.dataset.id);if(!d)return;b.disabled=true;
    try{const profs=[...new Set([...(E.profs||[]),d.uid])],emails={...(E.emails||{}),[d.uid]:d.email||""};await fb.updateEtab(E.id,{profs,emails});E.profs=profs;E.emails=emails;
      await fb.deleteEtabDemande(d.id).catch(()=>{});ET.demandes=ET.demandes.filter(x=>x.id!==d.id);toast("Professeur ajouté");rerenderKeep()}catch(e){b.disabled=false;toast(authMsg(e))}return}
  if(a==="etRefuse"&&E){try{await fb.deleteEtabDemande(b.dataset.id);ET.demandes=ET.demandes.filter(x=>x.id!==b.dataset.id);rerenderKeep()}catch(e){toast(authMsg(e))}return}
  if(a==="etAdmin"&&E){const u=b.dataset.u,on=b.dataset.v==="1";let ad=(E.admins||[]).filter(x=>x!==u);if(on)ad.push(u);if(!ad.length)return;
    try{await fb.updateEtab(E.id,{admins:ad});E.admins=ad;toast(on?"Administrateur nommé":"Droits d'administrateur retirés");rerenderKeep()}catch(e){toast(authMsg(e))}return}
  if(a==="etRetirer"&&E){const u=b.dataset.u;confirmBox("Retirer ce professeur ?",`${esc((E.emails||{})[u]||"Ce professeur")} n'aura plus accès aux fonctions de l'établissement.`,"Retirer",async()=>{
    const emails={...(E.emails||{})};delete emails[u];const p={profs:(E.profs||[]).filter(x=>x!==u),admins:(E.admins||[]).filter(x=>x!==u),emails};
    try{await fb.updateEtab(E.id,p);Object.assign(E,p);closeModal();rerenderKeep()}catch(e){closeModal();toast(authMsg(e))}},true);return}
  if(a==="etQuitter"&&E){const seul=(E.profs||[]).length<=1,ad=estAdmin(),autresAd=(E.admins||[]).filter(x=>x!==me.uid);
    if(ad&&!seul&&!autresAd.length){toast("Nommez d'abord un autre administrateur");return}
    confirmBox(seul?"Supprimer l'établissement ?":"Quitter l'établissement ?",seul?"Vous êtes le seul professeur inscrit : l'établissement sera supprimé.":"Vos classes ne verront plus les actualités et défis de l'établissement.",seul?"Supprimer":"Quitter",async()=>{
      try{if(seul)await fb.deleteEtab(E.id);else{const emails={...(E.emails||{})};delete emails[me.uid];await fb.updateEtab(E.id,{profs:(E.profs||[]).filter(x=>x!==me.uid),admins:(E.admins||[]).filter(x=>x!==me.uid),emails})}
        ET.etab=null;ET.demandes=[];closeModal();await etSyncClasses();rerenderKeep()}catch(e){closeModal();toast(authMsg(e))}},true);return}
  if(a==="etPhraseSet"&&E){const chg=!!E.verif;openModal(`<h3>${chg?"Changer":"Choisir"} la phrase secrète</h3>
    <p style="margin:0" class="hint">Au moins 12 caractères, par exemple une petite phrase facile à dire (« les pingouins courent le 800 m »). Majuscules et accents comptent. Transmettez-la à vos collègues de vive voix ou par l'ENT : elle n'est jamais envoyée au serveur.</p>
    ${chg?`<p class="hint" style="margin:0">Les noms déjà chiffrés seront re-chiffrés avec la nouvelle phrase. Vos collègues devront la saisir à nouveau.</p>`:""}
    <label class="f">Phrase secrète<input id="ph-1" type="password" autocomplete="off" minlength="12"></label><label class="f">Confirmer<input id="ph-2" type="password" autocomplete="off"></label>
    <div class="err" id="ph-err"></div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-et="etPhraseOk">Enregistrer</button></div>`);return}
  if(a==="etPhraseOk"&&E){const p1=$("#ph-1").value,p2=$("#ph-2").value,err=$("#ph-err");if(p1.trim().length<12){err.textContent="12 caractères minimum.";return}if(p1!==p2){err.textContent="Les deux saisies sont différentes.";return}
    if(E.verif&&!etCleLocale(E.id)){err.textContent="Saisissez d'abord l'ancienne phrase sur cet appareil (pour re-chiffrer les noms).";return}
    b.disabled=true;b.textContent="Chiffrement…";try{await etChangerPhrase(p1);closeModal();toast("Phrase secrète enregistrée");rerenderKeep()}catch(e){console.error(e);b.disabled=false;b.textContent="Enregistrer";err.textContent=authMsg(e)}return}
  if(a==="etPhraseAsk"&&E){openModal(`<h3>Phrase secrète de l'établissement</h3><p class="hint" style="margin:0">Demandez-la à l'administrateur (${esc((E.admins||[]).map(u=>(E.emails||{})[u]).filter(Boolean).join(", ")||"un collègue")}).</p>
    <label class="f">Phrase secrète<input id="ph-1" type="password" autocomplete="off"></label><div class="err" id="ph-err"></div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-et="etPhraseTry">Valider</button></div>`);return}
  if(a==="etPhraseTry"&&E){const err=$("#ph-err");b.disabled=true;
    try{const k=await etDerive($("#ph-1").value,E.sel);const ok=await etDec(k,E.verif).then(v=>v==="carnet-eps").catch(()=>false);
      if(!ok){b.disabled=false;err.textContent="Phrase incorrecte (attention aux majuscules et aux accents).";return}
      await etGarderCle(E.id,k);closeModal();toast("Phrase enregistrée sur cet appareil");await etPullNoms(true);etPushTout();rerenderKeep()}catch(e){b.disabled=false;err.textContent=authMsg(e)}return}
  if(a==="etOublier"&&E){localStorage.removeItem("etabKey_"+E.id);ET._k=null;toast("Phrase oubliée sur cet appareil (les noms restent affichés ici)");rerenderKeep();return}
  if(a==="etSyncNoms"){await etPullNoms(true);await etPushTout();toast("Noms synchronisés");rerenderKeep();return}
  if(a==="etRgpd"){etRgpd();return}
  if(a==="etPrintRgpd"){$("#print").innerHTML=`<div class="rgpd-p">${$("#rgpd-txt").innerHTML}</div>`;window.print();return}
  // Noms des élèves (liste Pronote)
  if(a==="etColler"){openModal(`<h3>Coller la liste des élèves · ${esc(classe.nom)}</h3>
    <p class="hint" style="margin:0">Copiez la liste depuis Pronote (ou un tableur) et collez-la ici : une ligne par élève, dans l'ordre des numéros (N°1 sur la première ligne). Vous pouvez aussi commencer chaque ligne par le numéro (« 12 DUPONT Léa »).</p>
    <textarea id="nl-txt" style="min-height:200px" placeholder="DUPONT Léa&#10;MARTIN Hugo&#10;…"></textarea>
    <p class="hint" style="margin:0">🔒 Les noms restent sur cet appareil. Ils ne sont envoyés que chiffrés avec la phrase secrète de l'établissement, si elle a été saisie.</p>
    <div class="err" id="nl-err"></div><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-et="etCollerOk">Placer les noms</button></div>`);return}
  if(a==="etCollerOk"){const r=etParseListe($("#nl-txt").value);if(!r.length){$("#nl-err").textContent="Aucun nom trouvé.";return}
    const rep=getReperes(classe.id),byN={};eleves.forEach(e=>byN[e.numero]=e.id);let n=0;r.forEach(x=>{const id=byN[x.n];if(id){rep[id]=x.nom;n++}});
    store(reperesKey(classe.id),rep);etPushSoon(classe.id);closeModal();toast(`${n} nom${n>1?"s":""} placé${n>1?"s":""}${r.length>n?` · ${r.length-n} sans compte élève (créez d'autres comptes)`:""}`);rerenderKeep();return}
  if(a==="etExport"){const o={app:"carnet-eps-noms",v:1,date:today(),classes:{}};(classes||[]).forEach(c=>{const r=getReperes(c.id);if(Object.keys(r).length)o.classes[c.id]={nom:c.nom,noms:r}});
    const el=document.createElement("a");el.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:"application/json"}));el.download=`noms-eleves-${today()}.json`;document.body.appendChild(el);el.click();el.remove();
    toast("Fichier enregistré : gardez-le en lieu sûr (il contient les noms)");return}
  if(a==="etImport"){const inp=document.createElement("input");inp.type="file";inp.accept=".json,application/json";inp.onchange=async()=>{try{const o=JSON.parse(await inp.files[0].text());if(o.app!=="carnet-eps-noms")throw new Error("Ce fichier n'est pas un export des noms.");
    let n=0;Object.entries(o.classes||{}).forEach(([cid,x])=>{if(!(classes||[]).some(c=>c.id===cid))return;const r={...getReperes(cid),...(x.noms||{})};store(reperesKey(cid),r);n++;etPushSoon(cid)});toast(`Noms importés pour ${n} classe${n>1?"s":""}`);rerenderKeep()}catch(e){toast(e.message||"Fichier illisible")}};inp.click();return}
  // Inscriptions (élève)
  if(a==="etIns"||a==="etDesins"){etInscrire(b.dataset.id,a==="etIns",b);return}
  // Prof : inscrits, défis et actualités d'établissement
  if(a==="etInscrits"){etVoirInscrits(b.dataset.id);return}
  if(a==="etInsCopy"){try{await navigator.clipboard.writeText(ETI.txt);toast("Liste copiée")}catch(e){toast("Copie impossible")}return}
  if(a==="etInsPdf"){$("#print").innerHTML=ETI.html;window.print();return}
  if(a==="etDefiAdd"){etDefiAdd();return}
  if(a==="etDefiDel"){try{await fb.deleteEtabDefi(b.dataset.id);PA.edefis=PA.edefis.filter(x=>x.id!==b.dataset.id);toast("Défi supprimé");rerenderKeep()}catch(e){toast(authMsg(e))}return}
  if(a==="etDefiRel"){try{await fb.updateEtabDefi(b.dataset.id,{semaine:semaineId()});const d=PA.edefis.find(x=>x.id===b.dataset.id);if(d)d.semaine=semaineId();toast("Défi relancé cette semaine");rerenderKeep()}catch(e){toast(authMsg(e))}return}
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-et]");if(!b||b.disabled)return;e.preventDefault();etClick(b.dataset.et,b)});
function etParseListe(txt){const L=String(txt||"").split(/\r?\n/).map(l=>l.replace(/ /g," ").trim()).filter(Boolean);
  // ignore une ligne d'en-tête (Nom, Prénom, Élève…)
  if(L.length&&/^(n[°o]?\s|nom|élève|eleve|prénom|prenom)/i.test(L[0])&&!/\d/.test(L[0]))L.shift();
  let auto=0;return L.map(l=>{const c=l.split(/\t|;/).map(x=>x.trim()).filter(Boolean);let n=null;
    if(/^\d{1,2}$/.test(c[0]||"")){n=+c.shift()}else{const m=l.match(/^(\d{1,2})[\s.)-]+(.+)$/);if(m&&c.length===1){n=+m[1];c[0]=m[2]}}
    if(n==null)n=++auto;else auto=n;const nom=c.join(" ").replace(/\s+/g," ").slice(0,40);return nom?{n,nom}:null}).filter(Boolean)}
/* --- Chiffrement des noms (Web Crypto : PBKDF2 → AES-GCM 256) --- */
const etB64=u8=>{let s="";for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)};
const etUb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function etDerive(phrase,sel){const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(String(phrase||"").normalize("NFC").trim()),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt:etUb64(sel),iterations:250000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},true,["encrypt","decrypt"])}
async function etEnc(k,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},k,new TextEncoder().encode(JSON.stringify(obj))));return{iv:etB64(iv),data:etB64(ct)}}
async function etDec(k,x){const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:etUb64(x.iv)},k,etUb64(x.data));return JSON.parse(new TextDecoder().decode(pt))}
const etCleLocale=id=>{try{return localStorage.getItem("etabKey_"+id)||""}catch(e){return""}};
async function etGarderCle(id,k){const raw=new Uint8Array(await crypto.subtle.exportKey("raw",k));try{localStorage.setItem("etabKey_"+id,etB64(raw))}catch(e){}ET._k={id,k}}
async function etCle(){const E=ET.etab;if(!E||!E.verif)return null;if(ET._k&&ET._k.id===E.id)return ET._k.k;const s=etCleLocale(E.id);if(!s)return null;
  /* La clé gardée sur l'appareil n'est effacée que si elle est vraiment fausse (phrase changée par l'administrateur),
     jamais sur une erreur passagère (2026.11.21-7). */
  let k;try{k=await crypto.subtle.importKey("raw",etUb64(s),{name:"AES-GCM"},true,["encrypt","decrypt"])}catch(e){console.warn("clé locale illisible",e);return null}
  let v=null,faux=false;try{v=await etDec(k,E.verif)}catch(e){faux=e&&e.name==="OperationError"}
  if(v==="carnet-eps"){ET._k={id:E.id,k};return k}
  if(faux||v!=null){try{localStorage.removeItem("etabKey_"+E.id)}catch(e){}}return null}
async function etChangerPhrase(p){const E=ET.etab,old=await etCle(),sel=etB64(crypto.getRandomValues(new Uint8Array(16))),k=await etDerive(p,sel),verif=await etEnc(k,"carnet-eps");
  let docs=[];if(old){docs=await fb.listNomsChiffres(E.id).catch(()=>[]);for(const d of docs){try{d._clair=await etDec(old,d)}catch(e){d._clair=null}}}
  await fb.updateEtab(E.id,{sel,verif});E.sel=sel;E.verif=verif;await etGarderCle(E.id,k);
  for(const d of docs){if(!d._clair)continue;try{await fb.setNomsChiffres(d.id,{etabId:E.id,profId:d.profId,classeId:d.classeId||d.id,...(await etEnc(k,d._clair))})}catch(e){console.warn("re-chiffrement",d.id,e)}}
  await etPushTout()}
const ETP={};
function etPushSoon(cid){clearTimeout(ETP[cid]);ETP[cid]=setTimeout(()=>etPush(cid),1500);nvPushSoon(cid)}
/* ---------- Noms visibles par les élèves de la classe (2026.11.26-1) ----------
   Activé par le prof : logins/{login}.nom = nom et prénom (colonne « Nom »), lisible par les élèves de la classe, écrit par le prof seul. */
let NV_T=null;
function nvPushSoon(cid){if(!classe||classe.id!==cid)return;clearTimeout(NV_T);NV_T=setTimeout(()=>nvPush(true).catch(e=>console.warn("noms visibles",e)),1500)}
/* 2026.12.07-8 : les noms sont TOUJOURS visibles par les élèves de la classe (plus de réglage). On compare avec ce qui est déjà en ligne :
   seuls les noms changés sont réécrits, et un appareil qui n'a pas les noms (autre navigateur, ex. Chrome) n'efface JAMAIS ceux déjà envoyés. */
async function nvPush(on){const cid=classe.id,rep=getReperes(cid),el=eleves;let n=0;if(on)await cleNomsClasse(cid,true);
  if(!el._nvLu){el._nvLu=true;try{const L=await fb.listLoginsClasse(me.uid,cid);for(const x of L){const e=el.find(y=>y.login===x.id);if(e&&e._nomEnvoye===undefined)e._nomEnvoye=await nomDechiffre(x.nom,cid)}}catch(e){}}
  for(const e of el){const v=on?String(rep[e.id]||"").trim().slice(0,60):"";if(v)n++;if(on&&!v)continue;if(e._nomEnvoye===v)continue;await fb.updateLogin(e.login,{nom:v?await nomChiffre(cid,v):""});e._nomEnvoye=v}return n}
const NV_OK={};
async function nvAuto(c){if(!c||NV_OK[c.id])return;NV_OK[c.id]=true;if(!c.cleNoms)await cleNomsClasse(c.id,true);
  if(!Object.values(getReperes(c.id)).some(v=>String(v||"").trim()))return;await nvPush(true);
  if(!c.nomsVisibles){await fb.updateClasse(c.id,{nomsVisibles:true});c.nomsVisibles=true}}
function vNomsVisCard(){const on=!!classe.nomsVisibles;
  return`<section class="card stack" style="gap:8px"><div class="sec-h"><h3>👀 Noms visibles par les élèves</h3><span class="spacer"></span><span class="chip">${on?"Activé":"Désactivé"}</span></div>
    <p class="hint" style="margin:0">${on?"Les élèves de la classe voient le nom et prénom de leurs camarades quand ils choisissent un coach, un juge, un arbitre ou un joueur. Un nom modifié dans la colonne « Nom » est mis à jour automatiquement. Les noms sont enregistrés chiffrés (AES-256) avec une clé propre à la classe.":"Les élèves ne voient que les identifiants. Activez pour qu'ils voient le nom et prénom (colonne « Nom ») de leurs camarades quand ils choisissent un coach, un juge, un arbitre ou un joueur. Les noms sont alors enregistrés en ligne chiffrés (AES-256) : seuls les élèves de cette classe et vous pouvez les lire dans l'appli."}</p>
    <div class="row"><button class="btn small ${on?"":"primary"}" data-act="nvToggle">${on?"Masquer les noms":"Montrer les noms aux élèves"}</button></div></section>`}
async function etPush(cid){const k=await etCle();if(!k)return;const r=getReperes(cid);try{await fb.setNomsChiffres(cid,{etabId:ET.etab.id,profId:me.uid,classeId:cid,...(await etEnc(k,r))})}catch(e){console.warn("noms",e)}}
async function etPushTout(){for(const c of classes||[])if(Object.keys(getReperes(c.id)).length)await etPush(c.id)}
// Récupère les noms chiffrés de mes classes (nouvel appareil) : complète ce qui manque sur cet appareil.
async function etPullNoms(force){const k=await etCle();if(!k)return;for(const c of classes||[]){try{const d=await fb.getNomsChiffres(c.id);if(!d)continue;const r=await etDec(k,d),loc=getReperes(c.id);let ch=false;
  Object.entries(r||{}).forEach(([u,v])=>{if(v&&!loc[u]){loc[u]=v;ch=true}});if(ch)store(reperesKey(c.id),loc)}catch(e){if(force)console.warn("noms",c.id,e)}}}
// Noms d'une classe d'un collègue (organisateur d'une compétition)
const ETN={};
async function etNomsClasse(cid){if((classes||[]).some(c=>c.id===cid))return getReperes(cid);if(ETN[cid])return ETN[cid];const k=await etCle();if(!k)return{};
  try{const d=await fb.getNomsChiffres(cid);ETN[cid]=d?await etDec(k,d):{}}catch(e){ETN[cid]={}}return ETN[cid]}
function vNomsCard(){const rep=getReperes(classe.id),n=eleves.filter(e=>rep[e.id]).length,E=ET.etab,cle=E&&E.verif&&etCleLocale(E.id);
  return`<section class="card stack" style="gap:8px"><div class="sec-h"><h3>👤 Noms des élèves</h3><span class="spacer"></span><span class="hint">${n} / ${eleves.length}</span></div>
    <p class="hint" style="margin:0">Les élèves de la classe voient toujours le nom et prénom de leurs camarades (coach, observateur, juge, arbitre, joueurs), enregistré chiffré (AES-256). Les noms restent sur cet appareil et s'affichent à côté des identifiants (carnets, QCM, inscrits). ${cle?"Ils sont aussi enregistrés chiffrés avec la phrase secrète de l'établissement : vous les retrouvez sur vos autres appareils et l'organisateur d'une compétition voit les noms des inscrits.":E?"Saisissez la phrase secrète de l'établissement (onglet Compte) pour les retrouver sur vos autres appareils.":"Exportez-les dans un fichier pour changer d'appareil."}</p>
    <div class="row"><button class="btn small primary" data-et="etColler">📋 Coller la liste Pronote</button><button class="btn small" data-et="etExport">⇩ Exporter (toutes mes classes)</button><button class="btn small" data-et="etImport">⇧ Importer</button></div></section>`}
/* --- Information des familles (modèle) --- */
function etRgpd(){const E=ET.etab||{},nom=esc(E.nom||"l'établissement");
  const t=`<h2>Information des familles — Carnet d'entraînement EPS</h2>
  <p>En éducation physique et sportive, les élèves de ${nom}${E.commune?` (${esc(E.commune)})`:""} utilisent une application web, le « Carnet d'entraînement EPS », pour remplir leurs carnets d'entraînement, répondre à des QCM, consulter les actualités sportives de l'établissement et s'inscrire aux compétitions.</p>
  <h3>Quelles données ?</h3><ul><li>Un identifiant de connexion anonyme (ex. « 1g2-07-k4m ») attribué par l'enseignant, la classe et un numéro dans la classe.</li><li>Un pseudo et un avatar choisis par l'élève (il lui est demandé de ne pas utiliser son vrai nom).</li><li>Les réponses aux carnets d'entraînement et aux QCM, les corrections et notes de l'enseignant.</li><li>Si l'élève la saisit : son activité physique de la semaine (temps d'activité, jours actifs, temps assis et temps d'écran déclarés).</li><li>Les inscriptions aux compétitions (identifiant et classe).</li></ul>
  <p><b>Aucun nom ni prénom d'élève n'est enregistré en clair sur le serveur.</b> Les enseignants gardent la correspondance identifiant ↔ nom sur leur appareil ; lorsqu'elle est partagée entre enseignants de l'établissement, elle est chiffrée sur l'appareil avec une phrase secrète connue des seuls enseignants d'EPS. Il s'agit néanmoins d'un traitement de données personnelles pseudonymisées.</p>
  <h3>Pourquoi ?</h3><p>Apprentissages et évaluation en EPS, suivi de l'activité physique, organisation des compétitions et de l'association sportive.</p>
  <h3>Qui y a accès ?</h3><p>L'élève, son enseignant d'EPS et, pour les inscriptions à une compétition, l'enseignant qui l'organise. Les données ne sont ni vendues ni utilisées à des fins publicitaires. Aucune donnée d'élève n'est envoyée à l'outil d'intelligence artificielle de l'application.</p>
  <h3>Où et combien de temps ?</h3><p>Hébergement Google Firebase, base de données située dans l'Union européenne. Les comptes et les données sont supprimés à la fin de l'année scolaire (ou à la demande).</p>
  <h3>Vos droits</h3><p>Vous pouvez demander l'accès, la rectification ou l'effacement des données de votre enfant, ou vous opposer à leur utilisation, auprès de l'enseignant d'EPS ou du chef d'établissement, responsable du traitement. Vous pouvez aussi contacter le délégué à la protection des données (DPO) de l'académie, ou adresser une réclamation à la CNIL (cnil.fr).</p>`;
  openModal(`<h3>Information des familles (RGPD)</h3><p class="hint" style="margin:0">Modèle à relire et adapter avec votre chef d'établissement. Pensez à faire inscrire l'application au <b>registre des traitements</b> de l'établissement (chef d'établissement / DPO académique).</p>
    <div id="rgpd-txt" class="rgpd-box">${t}</div><div class="grid2"><button class="btn" data-mact="close">Fermer</button><button class="btn primary" data-et="etPrintRgpd">🖨 Imprimer / PDF</button></div>`)}
/* --- Inscriptions aux compétitions --- */
async function etInscrire(id,on,b){if(apercuBloque())return;const x=(H.actus||[]).find(y=>y.id===id);if(!x)return;const rid=id+"__"+me.uid;if(b)b.disabled=true;
  try{if(on){await fb.setInscription(rid,{actuId:id,uid:me.uid,login:me.login,numero:me.numero||null,classeId:me.classeId,classeNom:(eleveClasse&&eleveClasse.nom)||"",profId:me.profId,organisateur:x.profId,etabId:x.etabId||""});H.ins=[...new Set([...(H.ins||[]),id])];toast("Tu es inscrit ! 🏆")}
    else{await fb.deleteInscription(rid);H.ins=(H.ins||[]).filter(y=>y!==id);toast("Inscription annulée")}rerenderKeep()}catch(e){if(b)b.disabled=false;toast(authMsg(e))}}
const etInsBtn=x=>{if(!x.inscription||x.type!=="competition")return"";const ok=(H.ins||[]).includes(x.id);
  return ok?`<button class="et-ins ok" data-et="etDesins" data-id="${x.id}" aria-label="Annuler mon inscription">✓ Inscrit</button>`:`<button class="et-ins" data-et="etIns" data-id="${x.id}">Je m'inscris</button>`};
let ETI={txt:"",html:""};
async function etVoirInscrits(id){const x=(PA.actus||[]).concat(PA.etActus||[]).find(y=>y.id===id);if(!x)return;const orga=x.profId===me.uid;
  openModal(`<h3>👥 Inscrits · ${esc(x.titre)}</h3><p class="hint">Chargement…</p>`);
  try{const L=orga?await fb.listInscritsOrga(id,me.uid):await fb.listInscritsProf(id,me.uid);const parC={};L.forEach(i=>(parC[i.classeId]=parC[i.classeId]||[]).push(i));
    const noms={};for(const cid of Object.keys(parC))noms[cid]=await etNomsClasse(cid);
    const cls=Object.keys(parC).sort((a,b)=>String(parC[a][0].classeNom).localeCompare(String(parC[b][0].classeNom),"fr",{numeric:true}));
    const ligne=i=>({c:i.classeNom||"",n:i.numero||"",l:i.login,nom:(noms[i.classeId]||{})[i.uid]||""});
    const rows=cls.flatMap(cid=>parC[cid].sort((a,b)=>(a.numero||0)-(b.numero||0)).map(ligne));
    const manque=rows.some(r=>!r.nom),E=ET.etab;
    ETI.txt=`${x.titre} — ${dLong(x.date)}${x.lieu?" — "+x.lieu:""}\n${rows.length} inscrit${rows.length>1?"s":""}\n\n`+rows.map(r=>`${r.c}\tN°${r.n}\t${r.nom||r.l}${r.nom?"\t"+r.l:""}`).join("\n");
    ETI.html=`<div class="ins-p"><h2>${esc(x.titre)}</h2><p>${esc(dLong(x.date))}${x.lieu?" · "+esc(x.lieu):""} · ${rows.length} inscrit${rows.length>1?"s":""}</p><table><thead><tr><th>Classe</th><th>N°</th><th>Nom</th><th>Identifiant</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.c)}</td><td>${r.n}</td><td>${esc(r.nom)}</td><td>${esc(r.l)}</td></tr>`).join("")}</tbody></table></div>`;
    openModal(`<h3>👥 Inscrits · ${esc(x.titre)}</h3><p class="hint" style="margin:0">${orga?"Vous organisez : vous voyez tous les inscrits de l'établissement.":"Inscrits de vos classes."} ${rows.length} inscrit${rows.length>1?"s":""}.</p>
      ${rows.length?`<div class="scroll" style="max-height:50vh"><table class="ids"><thead><tr><th>Classe</th><th>N°</th><th>Nom</th><th>Identifiant</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.c)}</td><td>${r.n}</td><td>${esc(r.nom)||'<span class="hint">—</span>'}</td><td><code>${esc(r.l)}</code></td></tr>`).join("")}</tbody></table></div>`:'<p class="hint">Aucun inscrit pour l\'instant.</p>'}
      ${manque&&orga&&E&&E.verif&&!etCleLocale(E.id)?`<p class="hint" style="margin:0">Saisissez la phrase secrète (onglet Compte) pour voir les noms des élèves de vos collègues.</p>`:manque?`<p class="hint" style="margin:0">Certains noms manquent : le professeur de la classe ne les a pas encore collés ou partagés.</p>`:""}
      <div class="grid3"><button class="btn" data-mact="close">Fermer</button><button class="btn" data-et="etInsCopy" ${rows.length?"":"disabled"}>Copier</button><button class="btn primary" data-et="etInsPdf" ${rows.length?"":"disabled"}>🖨 PDF</button></div>`)}
  catch(e){openModal(`<h3>Inscrits</h3><p class="err">${esc(authMsg(e))}</p><button class="btn" data-mact="close">Fermer</button>`)}}
/* --- Défis d'établissement (prof) --- */
async function etDefiAdd(){const E=ET.etab;if(!E)return;const v=($("#edf-v")||{}).value||"",t=($("#edf-t")||{}).value||"";if(!v.trim()&&!t.trim()){toast("Indiquez l'objectif du défi");return}
  const d={etabId:E.id,profId:me.uid,valeur:v.trim().slice(0,20),texte:t.trim().slice(0,60),semaine:semaineId()};
  try{d.id=await fb.createEtabDefi(d);PA.edefis.push(d);toast("Défi d'établissement ajouté");rerenderKeep()}catch(e){toast(authMsg(e))}}
function vEtabAccueil(){const E=ET.etab;if(!E)return ET.dem?`<section class="card"><p class="hint" style="margin:0">🏫 Demande en attente pour rejoindre ${esc(ET.dem.nom||"votre établissement")} : les défis et actualités d'établissement seront disponibles après validation.</p></section>`
  :`<section class="card"><div class="row"><div><strong>🏫 Défis et actualités d'établissement</strong><div class="hint">Indiquez votre établissement pour en publier avec vos collègues.</div></div><span class="spacer"></span><button class="btn small" data-nav="compte">Indiquer</button></div></section>`;
  const sem=semaineId(),em=E.emails||{},L=(PA.edefis||[]).slice().sort((x,y)=>(y.semaine===sem)-(x.semaine===sem));
  return`<section class="card stack" style="gap:10px"><div class="sec-h"><h3>🏫 Défis de l'établissement</h3><span class="spacer"></span><span class="hint">${esc(E.nom)}</span></div>
    <p class="hint" style="margin:0">Proposés à tous les élèves de l'établissement, avec l'étiquette 🏫. Seul l'auteur d'un défi peut le modifier ou le supprimer.</p>
    ${L.length?`<div class="list-s">${L.map(d=>{const mien=d.profId===me.uid;return`<div class="s-item" style="cursor:default"><div><strong>🏫 ${esc(d.valeur)}</strong> ${esc(d.texte)}<div class="hint">${d.semaine===sem?"Cette semaine":`Semaine ${esc(String(d.semaine).split("-S")[1]||d.semaine)} · terminé`}${mien?"":` · ${esc(em[d.profId]||"un collègue")}`}</div></div>${mien?`<div class="row" style="gap:6px;flex-wrap:nowrap">${d.semaine!==sem?`<button class="btn ghost small" data-et="etDefiRel" data-id="${d.id}">Relancer</button>`:""}<button class="btn ghost small danger" data-et="etDefiDel" data-id="${d.id}" aria-label="Supprimer">✕</button></div>`:""}</div>`}).join("")}</div>`:""}
    <div class="grid2" style="border-top:1px solid var(--line);padding-top:10px"><label class="f">Objectif<input id="edf-v" maxlength="20" placeholder="ex. 10 000 pas"></label><label class="f">Défi<input id="edf-t" maxlength="60" placeholder="ex. chaque jour cette semaine"></label></div>
    <button class="btn primary" data-et="etDefiAdd" style="justify-self:start">＋ Ajouter pour tout l'établissement</button></section>
  ${(PA.etActus||[]).length?`<section class="card stack" style="gap:8px"><div class="sec-h"><h3>🏫 Actualités de vos collègues</h3></div><div class="list-s">${PA.etActus.map(x=>`<div class="s-item" style="cursor:default"><div><strong>${(ACTU_T[x.type]||ACTU_T.info).ic} ${esc(x.titre)}</strong><div class="hint">${esc(dLong(x.date))}${x.lieu?" · "+esc(x.lieu):""} · ${esc(em[x.profId]||"un collègue")}${String(x.date)<today()?" · passée":""}</div></div>${x.inscription?`<button class="btn ghost small" data-et="etInscrits" data-id="${x.id}">👥 Mes inscrits</button>`:""}</div>`).join("")}</div></section>`:""}`}


/* ====================================================================
   Feuille de match (2026.11.21-3) : joueurs en liste déroulante, séances préparées
   à l'avance, résumé des classements avec montées / descentes, détail des poules
   ==================================================================== */
/* --- Outil libre (élève) : choisir les joueurs dans la liste de la classe --- */
const flListeOK=()=>me&&me.role==="eleve"&&me.classeId&&me.profId;
const flNomR=r=>r.pseudo||r.login;
function flHintListe(){return flListeOK()?`<p class="hint" style="margin:-4px 0 0">Touche chaque case pour choisir un joueur dans la liste de ta classe.</p>`:""}
function flJoueurField(n,i){const src=(FL.src||[])[i];
  if(!flListeOK()||src==="libre")return`<input data-flj="${i}" value="${esc(n)}" maxlength="20" placeholder="Joueur ${i+1} (pseudo)" aria-label="Joueur ${i+1}" style="flex:1;min-width:0">${flListeOK()?`<button class="btn ghost small" data-fm="flListe" data-i="${i}" aria-label="Revenir à la liste">📋</button>`:""}`;
  if(!ROSTER){loadRoster().then(()=>{if(route.name==="feuilleLocale")rerenderKeep()});return`<select disabled style="flex:1;min-width:0"><option>Chargement de la classe…</option></select>`}
  const pris=FL.joueurs.filter((x,j)=>j!==i&&x),moi={...(ROSTER.find(r=>r.login===me.login)||{login:me.login}),...(me.pseudo?{pseudo:me.pseudo}:{})};
  const L=[moi,...ROSTER.filter(r=>r.login!==me.login)].filter(r=>!pris.includes(flNomR(r)));
  const inL=!n||L.some(r=>flNomR(r)===n);
  return`<select data-fmj="${i}" aria-label="Joueur ${i+1}" style="flex:1;min-width:0"><option value="">— Joueur ${i+1} : choisir —</option>
    ${inL?"":`<option value="${esc(n)}" selected>${esc(n)}</option>`}
    ${L.map(r=>`<option value="${esc(flNomR(r))}" ${flNomR(r)===n?"selected":""}>${r.login===me.login?"Moi · ":""}${esc(r.pseudo&&r.pseudo!==r.login?`${nomUnique(r.pseudo)} (${r.login})`:r.login)}</option>`).join("")}
    <option value="__autre">✏️ Autre joueur (écrire)</option></select>`}
/* --- Prof : noms des élèves (pseudo + nom gardé sur cet appareil) --- */
function fmNomProf(uid){const e=(OP&&OP.eleves||[]).find(x=>x.id===uid),r=OP?getReperes(OP.cls.id)[uid]:"";
  const base=/^x_/.test(uid)?(pseudoCache[uid]||(FE&&FE.S?nomDe(uid,FE.S.noms):"?")):(repAny(uid)||(e?`N°${e.numero}`:"")||pseudoCache[uid]||(FE&&FE.S?nomDe(uid,FE.S.noms):"?"));return nomUnique(r||base)}
/* 2026.11.27-4 : un nom n'apparaît qu'une fois (avant : « pseudo · nom », soit deux fois le nom quand le pseudo est le nom) */
function nomUnique(t){t=String(t||"").trim();const m=t.split(/\s*·\s*/);if(m.length===2&&m[0].toLowerCase()===m[1].toLowerCase())return m[0];
  const w=t.split(/\s+/),h=w.length/2;if(w.length>1&&w.length%2===0&&w.slice(0,h).join(" ").toLowerCase()===w.slice(h).join(" ").toLowerCase())return w.slice(0,h).join(" ");return t}
const fmNom=uid=>OP&&me.role!=="eleve"?fmNomProf(uid):nomDe(uid,FE&&FE.S&&FE.S.noms);
/* --- Préparation des poules : ajout des élèves par liste déroulante --- */
function vPoulesEdit(P){const dr=OP.draft,ab=dr.arb||{},sans=OP.eleves.filter(e=>!(dr.aff[e.id]>=1&&dr.aff[e.id]<=dr.nbP)&&!(ab[e.id]>=1&&ab[e.id]<=dr.nbP));
  const opt=sans.map(e=>`<option value="${e.id}">N°${e.numero} · ${esc(fmNomProf(e.id))}</option>`).join("");
  return`<p class="hint" style="margin:0">Poule 1 = la plus forte. Ajoutez les élèves avec la liste déroulante de chaque poule, ou utilisez « Répartir automatiquement ».</p>
  <div class="fm-poules">${P.map((p,i)=>{const ko=p.joueurs.length<3||p.joueurs.length>8;
    return`<div class="fm-pb${ko?" ko":""}"><div class="fm-pbh"><b>${esc(p.nom)}</b><span class="hint">${p.joueurs.length} joueur${p.joueurs.length>1?"s":""}</span></div>
      <div class="fm-chips">${p.joueurs.map(u=>`<span class="fm-chip">${esc(fmNomProf(u))}<button data-fm="unaff" data-u="${u}" aria-label="Retirer ${esc(fmNomProf(u))} de la poule">✕</button></span>`).join("")||'<span class="hint">Aucun joueur</span>'}</div>
      ${sans.length&&p.joueurs.length<8?`<select data-fmadd="${i+1}" aria-label="Ajouter un élève à ${esc(p.nom)}"><option value="">+ Ajouter un élève…</option>${opt}</select>`:""}
      <div class="fm-arb">${(p.arbitres||[]).length?`<div class="fm-chips">${p.arbitres.map(u=>`<span class="fm-chip">⚖️ ${esc(fmNomProf(u))} <small>arbitre</small><button data-fm="unarb" data-u="${u}" aria-label="Retirer l'arbitre ${esc(fmNomProf(u))}">✕</button></span>`).join("")}</div>`:""}
      ${sans.length?`<select data-fmarbp="${i+1}" aria-label="Ajouter un arbitre dispensé à ${esc(p.nom)}"><option value="">+ Arbitre dispensé (ne compte pas)…</option>${opt}</select>`:""}</div></div>`}).join("")}</div>
  ${sans.length?`<p class="hint" style="margin:0"><b>Sans poule (${sans.length}) :</b> ${sans.map(e=>esc(fmNomProf(e.id))).join(", ")}</p>`:`<p class="hint" style="margin:0">✓ Tous les élèves sont placés.</p>`}`}
/* --- Séances préparées à l'avance --- */
function vPrepList(){const L=(OP.sessions||[]).filter(s=>s.prep&&!s.active).sort((a,b)=>String(a.date).localeCompare(String(b.date)));if(!L.length)return"";
  return`<section class="card stack" style="gap:8px"><div class="sec-h"><h3>📅 Séances préparées</h3><span class="hint">invisibles pour les élèves</span></div>
    ${L.map(s=>`<div class="s-item" style="cursor:default"><div><strong>${fmtDate(s.date)}</strong><div class="hint">${s.groupesLibres?`${(s.poules||[]).length} poule(s) · les élèves forment leur groupe`:(s.poules||[]).map(p=>`${esc(p.nom)} : ${p.joueurs.length}`).join(" · ")||"Pas de poule"}</div></div>
      <div class="row" style="gap:6px"><button class="btn ghost small" data-fm="prepEdit" data-id="${s.id}">Modifier</button><button class="btn small primary" data-fm="prepOpen" data-id="${s.id}">Ouvrir</button><button class="btn ghost small danger" data-fm="prepDel" data-id="${s.id}" aria-label="Supprimer">✕</button></div></div>`).join("")}</section>`}
function draftFromSession(s,prepId){const aff={},arb={};(s.poules||[]).forEach((p,i)=>{p.joueurs.forEach(u=>aff[u]=i+1);(p.arbitres||[]).forEach(u=>arb[u]=i+1)});
  return{date:s.date||today(),reglages:normCfg(clone(s.reglages||OP.cfgCls)),nbP:Math.max(1,(s.poules||[]).length),aff,arb,mode:s.groupesLibres?"eleves":"prof",...(prepId?{prepId}:{})}}
function fmLeaveSession(){if(matchUnsub){matchUnsub();matchUnsub=null}FE=null}
async function savePrep(){const it=OP.item,dr=OP.draft;dr.date=($("#op-date")||{value:dr.date}).value||today();
  const poules=it.kind==="feuille"?poulesOf(dr):[];const noms={};OP.eleves.forEach(e=>{if(dansPoule(poules,e.id))noms[e.id]={login:e.login,pseudo:PSEUDO_RAW[e.id]||""}});
  const S={profId:me.uid,classeId:OP.cls.id,dossierId:OP.d.id,outilId:it.id,kind:it.kind,titre:it.titre||OUTILS[it.kind].nom,date:dr.date,active:false,prep:true,reglages:normCfg(dr.reglages),poules,noms,groupesLibres:it.kind==="feuille"&&grpLibres(dr)};
  try{if(dr.prepId){await fb.updateSession(dr.prepId,S);S.id=dr.prepId;OP.sessions=OP.sessions.map(x=>x.id===S.id?S:x)}else{S.id=await fb.createSession(S);OP.sessions.unshift(S)}
    toast(`Séance du ${fmtDate(S.date)} enregistrée : ouvrez-la le jour venu`);OP.draft=newDraft();render();window.scrollTo(0,0)}catch(e){toast(authMsg(e))}}
/* --- Résumé des classements + montées / descentes --- */
function fmMv(S,M){if(!OP.mv||OP.mv.sid!==S.id)OP.mv={sid:S.id,m:{},add:{},touched:false};const mv=OP.mv;
  if(!mv.touched){const m={},n=S.poules.length;S.poules.forEach((P,pi)=>{const cl=classement(P.joueurs,pi,M,arOf(S,M,pi));if(!cl.some(r=>r.j))return;if(pi>0)m[cl[0].u]="up";if(pi<n-1&&cl.length>1)m[cl[cl.length-1].u]="down"});mv.m=m}
  return mv}
function fmMoves(S,M){return fmMv(S,M).m}
/* poule de la séance suivante (index) ou -1 (absent / retiré) */
function fmCible(v,pi,n){if(v==="out")return-1;if(/^p\d+$/.test(v||""))return Math.max(0,Math.min(n-1,+v.slice(1)-1));return Math.max(0,Math.min(n-1,pi+(v==="up"?-1:v==="down"?1:0)))}
function vResumePoules(S,M){if(!S.poules||!S.poules.length)return"";const m=fmMoves(S,M),n=S.poules.length,cfg=cfgFor({},null,S),bo=cfg.bonus.length;
  const nu=Object.values(m).filter(v=>v==="up").length,nd=Object.values(m).filter(v=>v==="down").length,nx=Object.values(m).filter(v=>v==="out"||/^p\d+$/.test(v)).length;
  return`<section class="card stack fm-res" style="gap:10px"><div class="sec-h"><h3>📊 Résumé des classements</h3><span class="spacer"></span><span class="hint">Poule 1 = la plus forte</span></div>
  <p class="hint" style="margin:0">${S.active?"🟢 En direct : les classements se mettent à jour à chaque score. ":""}Choisissez les élèves qui montent ⬆ ou descendent ⬇ (proposition : le 1er monte, le dernier descend), envoyez-en un dans une autre poule ou marquez-le absent, ajoutez les absents du jour, puis préparez la séance suivante.</p>
  ${S.poules.map((P,pi)=>{const ar=arOf(S,M,pi),cl=classement(P.joueurs,pi,M,ar),T=Math.max(1,Math.min(4,parseInt((M["cfg_"+pi]||{}).terrains)||cfg.terrains)),pl=planning(P.joueurs,T,ar),faits=pl.filter(x=>scoresOf(M,pi,x.a,x.b,x.leg)).length;
    return`<div class="fm-rp"><div class="fm-pbh"><b>${esc(P.nom)}</b><span class="hint">${faits} / ${pl.length} matchs</span><span class="spacer"></span><button class="btn ghost small" data-fm="detail" data-pi="${pi}">🔍 Détail</button></div>
    <div class="scroll"><table class="classt"><thead><tr><th>#</th><th>Joueur</th><th>V</th><th>N</th><th>D</th><th>Diff</th>${bo?"<th>Bonus</th>":""}<th>Poule suivante</th></tr></thead><tbody>
    ${cl.map((r,i)=>{const v=m[r.u]||"";return`<tr class="${v==="up"||v==="down"?"fm-"+v:v==="out"?"fm-down":/^p\d+$/.test(v)?"fm-up":""}"><td>${i+1}</td><td>${esc(fmNom(r.u))}</td><td>${r.v}</td><td>${r.n}</td><td>${r.d}</td><td>${r.pm-r.pe>0?"+":""}${r.pm-r.pe}</td>${bo?`<td>${r.bo}</td>`:""}
      <td><div class="row" style="gap:6px;flex-wrap:nowrap"><div class="fm-seg" role="group" aria-label="Poule suivante de ${esc(fmNom(r.u))}"><button data-fm="mv" data-u="${r.u}" data-v="up" class="${v==="up"?"on":""}" ${pi===0?"disabled":""} aria-label="Monte">⬆</button><button data-fm="mv" data-u="${r.u}" data-v="" class="${!v?"on":""}" aria-label="Reste">=</button><button data-fm="mv" data-u="${r.u}" data-v="down" class="${v==="down"?"on":""}" ${pi===n-1?"disabled":""} aria-label="Descend">⬇</button></div>
        <select data-fmmv="${r.u}" aria-label="Autre choix pour ${esc(fmNom(r.u))}" style="height:34px;max-width:130px"><option value="${v==="up"||v==="down"?v:""}">${/^p\d+$/.test(v)||v==="out"?"= Reste":"Autre…"}</option>${S.poules.map((q,k)=>`<option value="p${k+1}" ${v==="p"+(k+1)?"selected":""}>→ ${esc(q.nom)}</option>`).join("")}<option value="out" ${v==="out"?"selected":""}>Absent / retirer</option></select></div></td></tr>`}).join("")}
    </tbody></table></div>${fmArbs(P).length?`<p class="hint" style="margin:6px 0 0">⚖️ Arbitre${fmArbs(P).length>1?"s":""} dispensé${fmArbs(P).length>1?"s":""} : ${fmArbs(P).map(u=>esc(fmNom(u))).join(", ")} (gardé${fmArbs(P).length>1?"s":""} comme arbitre${fmArbs(P).length>1?"s":""} dans cette poule)</p>`:""}</div>`}).join("")}
  ${(()=>{const hors=OP.eleves.filter(e=>!dansPoule(S.poules,e.id)),add=fmMv(S,M).add;return hors.length?`<div class="fm-rp"><div class="fm-pbh"><b>➕ Élèves absents de cette séance</b><span class="hint">${hors.length}</span></div>
    <p class="hint" style="margin:0 0 6px">Choisissez une poule pour les faire jouer à la séance suivante.</p><div class="fm-chips">${hors.map(e=>`<label class="fm-chip" style="gap:6px">${esc(fmNomProf(e.id))}<select data-fmaddn="${e.id}" aria-label="Poule suivante de ${esc(fmNomProf(e.id))}" style="height:30px"><option value="">—</option>${S.poules.map((q,k)=>`<option value="${k+1}" ${+add[e.id]===k+1?"selected":""}>${esc(q.nom)}</option>`).join("")}</select></label>`).join("")}</div></div>`:""})()}
  <div class="row" style="align-items:center"><button class="btn primary" data-fm="next">➡️ Préparer la séance suivante</button><span class="hint">${nu} montée${nu>1?"s":""} · ${nd} descente${nd>1?"s":""}${nx?` · ${nx} autre${nx>1?"s":""} choix`:""}</span></div></section>`}
function fmNext(){const S=FE&&FE.S;if(!S)return;const mv=fmMv(S,FE.M),m=mv.m,n=S.poules.length,aff={},arb={};
  S.poules.forEach((P,pi)=>{P.joueurs.forEach(u=>{const t=fmCible(m[u],pi,n);if(t>=0)aff[u]=t+1});fmArbs(P).forEach(u=>arb[u]=pi+1)});
  Object.entries(mv.add||{}).forEach(([u,k])=>{if(+k>=1&&+k<=n){aff[u]=+k;delete arb[u]}});
  fmLeaveSession();OP.draft={date:today(),reglages:normCfg(clone(S.reglages||OP.cfgCls)),nbP:n,aff,arb,mode:"prof"};OP.mv=null;render();window.scrollTo(0,0);
  toast("Poules de la séance suivante prêtes : vérifiez-les, puis ouvrez ou enregistrez pour plus tard")}
/* --- Détail d'une poule : points, bonus, matchs --- */
function fmDetail(pi){if(!FE)return;const S=FE.S,M=FE.M,P=S.poules[pi];if(!P)return;const cfg=cfgFor({},null,S),ids=P.joueurs;
  const labs=[...cfg.bonus.map(b=>b.label)];const t={};ids.forEach(u=>t[u]={u,j:0,v:0,n:0,d:0,pm:0,pe:0,b:{},arb:0});const mt=[];
  const ar=arOf(S,M,pi);for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)for(const leg of ar?[0,1]:[0]){const a=ids[i],b=ids[j],s=scoresOf(M,pi,a,b,leg);if(!s)continue;const A=t[a],B=t[b],dt=s.d.detail||{},ba=s.d.a===a?dt.ba:dt.bb,bb=s.d.a===a?dt.bb:dt.ba;
    [[A,ba],[B,bb]].forEach(([X,o])=>Object.entries(o||{}).forEach(([l,c])=>{X.b[l]=(X.b[l]||0)+(+c||0);if(!labs.includes(l))labs.push(l)}));
    A.j++;B.j++;A.pm+=s.sa;A.pe+=s.sb;B.pm+=s.sb;B.pe+=s.sa;if(s.sa>s.sb){A.v++;B.d++}else if(s.sa<s.sb){B.v++;A.d++}else{A.n++;B.n++}mt.push({a:s.d.a===a?a:b,b:s.d.a===a?b:a,s:s.d.a===a?s:{...s,sa:s.sb,sb:s.sa},sc:!!s.d.detail,leg})}
  const cl=classement(ids,pi,M,ar).map(r=>t[r.u]),val=l=>(cfg.bonus.find(b=>b.label===l)||{}).val,ev=cfg.bonusMode==="eval";
  const tot=X=>labs.reduce((x,l)=>x+(X.b[l]||0),0),sansSc=mt.filter(x=>!x.sc).length;
  openModal(`<h3>🔍 ${esc(P.nom)} · détail</h3>
  <div class="scroll"><table class="classt fm-det"><thead><tr><th>#</th><th>Joueur</th><th>J</th><th>V</th><th>N</th><th>D</th><th>Pour</th><th>Contre</th><th>Diff</th>${labs.map(l=>`<th>${esc(l)}${val(l)&&!ev?` <small>(+${val(l)})</small>`:""}</th>`).join("")}${labs.length?"<th>Bonus</th>":""}</tr></thead><tbody>
  ${cl.map((X,i)=>`<tr><td>${i+1}</td><td>${esc(fmNom(X.u))}</td><td>${X.j}</td><td>${X.v}</td><td>${X.n}</td><td>${X.d}</td><td>${X.pm}</td><td>${X.pe}</td><td>${X.pm-X.pe>0?"+":""}${X.pm-X.pe}</td>${labs.map(l=>`<td>${X.b[l]||0}</td>`).join("")}${labs.length?`<td><b>${tot(X)}</b>${!ev&&tot(X)?` <small class="hint">(${labs.reduce((x,l)=>x+(X.b[l]||0)*(val(l)||0),0)} pts)</small>`:""}</td>`:""}</tr>`).join("")}</tbody></table></div>
  ${labs.length?`<p class="hint" style="margin:0">Bonus : nombre de fois obtenu${ev?" (comptés pour l'évaluation, hors score)":" (déjà inclus dans le score)"}.${sansSc?` ${sansSc} match${sansSc>1?"s":""} saisi${sansSc>1?"s":""} sans le scoreur : bonus inconnus.`:""}</p>`:""}
  <h4 style="margin:6px 0 0">Matchs (${mt.length})</h4>
  ${fmProf()?'<p class="hint" style="margin:0">✏️ Touchez un match pour corriger son score ou ses bonus.</p>':""}
  <div class="fm-mlist">${mt.length?mt.map(x=>{const inner=`<span>${esc(fmNom(x.a))}</span><b>${x.s.sa} – ${x.s.sb}${x.leg?" <small>(retour)</small>":""}</b><span>${esc(fmNom(x.b))}</span>${x.s.d.arbitre||x.s.d.corrige?`<small class="hint">${x.s.d.arbitre?`⚖️ ${esc(x.s.d.arbitreL?nomL(x.s.d.arbitreL):x.s.d.arbitre)}`:""}${x.s.d.corrige?" · ✏️ corrigé":""}</small>`:""}`;
    return fmProf()?`<button class="fm-medit" data-fm2="score" data-pi="${pi}" data-a="${x.a}" data-b="${x.b}" data-leg="${x.leg}" aria-label="Corriger ${esc(fmNom(x.a))} contre ${esc(fmNom(x.b))}">${inner}<em aria-hidden="true">✏️</em></button>`:`<div>${inner}</div>`}).join(""):'<p class="hint" style="margin:0">Aucun match joué.</p>'}</div>
  ${(()=>{if(!fmProf())return"";const T=fmTer(S,M,pi),rest=planning(ids,T,ar).filter(x=>!scoresOf(M,pi,x.a,x.b,x.leg));return rest.length?`<h4 style="margin:6px 0 0">Matchs sans score (${rest.length})</h4><div class="fm-mlist">${rest.map(x=>`<button class="fm-medit" data-fm2="score" data-pi="${pi}" data-a="${x.a}" data-b="${x.b}" data-leg="${x.leg}"><span>${esc(fmNom(x.a))}</span><b>—${x.leg?" <small>(retour)</small>":""}</b><span>${esc(fmNom(x.b))}</span><em aria-hidden="true">+</em></button>`).join("")}</div>`:""})()}
  <button class="btn" data-mact="close">Fermer</button>`,{type:"fmDetail"})}
/* --- Actions --- */
document.addEventListener("click",e=>{const b=e.target.closest("[data-fm]");if(!b||b.disabled)return;const a=b.dataset.fm;
  if(a==="detail"){e.preventDefault();fmDetail(+b.dataset.pi);return}
  if(a==="flListe"){FL.src=FL.src||[];FL.src[+b.dataset.i]="liste";FL.joueurs[+b.dataset.i]="";lsSet("feuilleLocale",FL);rerenderKeep();return}
  if(!OP)return;
  if(a==="unaff"){if(OP.draft){OP.draft.aff[b.dataset.u]=0;rerenderKeep()}return}
  if(a==="unarb"){if(OP.draft){(OP.draft.arb=OP.draft.arb||{})[b.dataset.u]=0;rerenderKeep()}return}
  if(a==="savePrep"){if(apercuBloque())return;savePrep();return}
  if(a==="prepEdit"){const s=OP.sessions.find(x=>x.id===b.dataset.id);if(!s)return;fmLeaveSession();OP.draft=draftFromSession(s,s.id);render();window.scrollTo(0,0);return}
  if(a==="prepOpen"){const s=OP.sessions.find(x=>x.id===b.dataset.id);if(!s)return;fmLeaveSession();OP.draft=draftFromSession(s,s.id);OP.draft.date=today();render();
    const bad=OP.item.kind==="feuille"&&!grpLibres(OP.draft)&&poulesOf(OP.draft).some(p=>p.joueurs.length<3||p.joueurs.length>8);if(bad){toast("Vérifiez les poules (3 à 8 joueurs) puis ouvrez la séance");return}opOpen();return}
  if(a==="prepDel"){confirmBox("Supprimer cette séance préparée ?","Les poules préparées seront perdues.","Supprimer",async()=>{try{await fb.deleteSession(b.dataset.id);OP.sessions=OP.sessions.filter(x=>x.id!==b.dataset.id);if(OP.draft&&OP.draft.prepId===b.dataset.id)OP.draft=newDraft();closeModal();rerenderKeep()}catch(x){closeModal();toast(authMsg(x))}},true);return}
  if(a==="mv"){if(!FE)return;const mv=fmMv(FE.S,FE.M);mv.touched=true;if(b.dataset.v)mv.m[b.dataset.u]=b.dataset.v;else delete mv.m[b.dataset.u];rerenderKeep();return}
  if(a==="next"){fmNext();return}});
document.addEventListener("change",e=>{const el=e.target;
  if(el.dataset&&el.dataset.fm2insc!==undefined){if(el.value)fmInscrire(el.value,+el.dataset.fm2insc);return}
  if(el.dataset&&el.dataset.fm2arb!==undefined){if(el.value)fmInscrire(el.value,+el.dataset.fm2arb,true);return}
  if(el.dataset&&el.dataset.fmplace!==undefined){if(el.value)fmPlacer(el.value,+el.dataset.fmplace);return}
  if(el.dataset&&el.dataset.fmarbs!==undefined){if(el.value)fmArbSet(el.value,+el.dataset.fmarbs,true);return}
  if(el.dataset&&el.dataset.fmadd!==undefined){if(OP&&OP.draft&&el.value){OP.draft.aff[el.value]=+el.dataset.fmadd;if(OP.draft.arb)OP.draft.arb[el.value]=0;rerenderKeep()}return}
  if(el.dataset&&el.dataset.fmarbp!==undefined){if(OP&&OP.draft&&el.value){(OP.draft.arb=OP.draft.arb||{})[el.value]=+el.dataset.fmarbp;OP.draft.aff[el.value]=0;rerenderKeep()}return}
  if(el.dataset&&el.dataset.fmmv!==undefined){if(FE&&OP){const mv=fmMv(FE.S,FE.M);mv.touched=true;if(el.value)mv.m[el.dataset.fmmv]=el.value;else delete mv.m[el.dataset.fmmv];rerenderKeep()}return}
  if(el.dataset&&el.dataset.fmaddn!==undefined){if(FE&&OP){const mv=fmMv(FE.S,FE.M);if(el.value)mv.add[el.dataset.fmaddn]=el.value;else delete mv.add[el.dataset.fmaddn];rerenderKeep()}return}
  if(el.dataset&&el.dataset.fmj!==undefined&&FL){const i=+el.dataset.fmj;FL.src=FL.src||[];if(el.value==="__autre"){FL.src[i]="libre";FL.joueurs[i]=""}else{FL.src[i]="liste";FL.joueurs[i]=el.value.slice(0,20)}lsSet("feuilleLocale",FL);rerenderKeep();return}});


/* ====================================================================
   Feuille de match (2026.11.27-3) : aller-retour, nouvelle feuille sur la même séance,
   feuilles partagées en direct avec la classe, noms et prénoms chiffrés
   ==================================================================== */
/* --- Noms visibles par les élèves : chiffrés AES-GCM 256 bits avec une clé propre à la classe (classes/{cid}.cleNoms) --- */
const b64e=u=>{let t="";new Uint8Array(u).forEach(c=>t+=String.fromCharCode(c));return btoa(t)};
const b64d=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const CLE_NOMS={};
async function cleNomsClasse(cid,creer){if(!cid)return null;if(CLE_NOMS[cid])return CLE_NOMS[cid];
  let c=(typeof eleveClasse!=="undefined"&&eleveClasse&&eleveClasse.id===cid&&eleveClasse.cleNoms&&eleveClasse)||(classe&&classe.id===cid&&classe.cleNoms&&classe)||null;
  if(!c){try{c=await fb.getClasse(cid)}catch(e){c=null}}
  let raw=c&&c.cleNoms;
  if(!raw){if(!creer)return null;raw=b64e(crypto.getRandomValues(new Uint8Array(32)));await fb.updateClasse(cid,{cleNoms:raw});if(classe&&classe.id===cid)classe.cleNoms=raw}
  const k=await crypto.subtle.importKey("raw",b64d(raw),"AES-GCM",false,["encrypt","decrypt"]);CLE_NOMS[cid]=k;return k}
async function nomChiffre(cid,v){const k=await cleNomsClasse(cid,true),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},k,new TextEncoder().encode(v));return"c1:"+b64e(iv)+":"+b64e(ct)}
async function nomDechiffre(v,cid){if(!v)return"";v=String(v);if(!v.startsWith("c1:"))return v;/* ancien format (en clair), remplacé à la prochaine ouverture de la classe par le prof */
  try{const[,iv,ct]=v.split(":"),k=await cleNomsClasse(cid||me.classeId,false);if(!k)return"";
    return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:b64d(iv)},k,b64d(ct)))}catch(e){return""}}

/* --- Feuilles ouvertes de la classe, suivies en direct (élève) --- */
const fmClasseMode=()=>flListeOK()&&!me.apercu;
let SESS_W=null,SESS_WK="",SESS_W0=false;
function sessWatchEleve(){if(!me||me.role!=="eleve"||!me.classeId)return;const k=me.uid+"|"+me.classeId;if(SESS_W&&SESS_WK===k)return;
  if(SESS_W){try{SESS_W()}catch(e){}}SESS_WK=k;SESS_W0=false;
  SESS_W=fb.watchSessionsActives(me.classeId,me.profId,async list=>{if(SESS_WK!==me.uid+"|"+me.classeId)return;
    list=sessEleve(list);const avant=new Set((eleveSessions||[]).map(x=>x.id));eleveSessions=list;
    await Promise.all(list.filter(x=>x.kind==="feuille").map(x=>chargerPseudos(x.noms)));
    if(SESS_W0){const n=list.find(x=>x.kind==="feuille"&&!avant.has(x.id)&&x.par!==me.uid&&(x.poules||[]).some(p=>p.joueurs.includes(me.uid)));
      if(n)toast(`🏆 Nouvelle feuille de match : tu joues dans « ${n.titre||"Feuille de match"} »`)}
    SESS_W0=true;if(["enclasse","home","dossier","feuilleLocale"].includes(route.name))rerenderKeep()})}
const fmJoueursTxt=x=>(x.poules||[]).map(p=>p.joueurs.map(u=>u===me.uid?"toi":nomDe(u,x.noms)).join(", ")).join(" | ");
function vFmOuvertes(){const L=(eleveSessions||[]).filter(x=>x.kind==="feuille"&&x.active).sort((a,b)=>((b.poules||[]).some(p=>p.joueurs.includes(me.uid)))-((a.poules||[]).some(p=>p.joueurs.includes(me.uid))));
  return`<section class="card stack" style="gap:8px"><div class="sec-h"><h3>🟢 Feuilles en cours dans ta classe</h3><span class="spacer"></span><span class="hint">en direct</span></div>
  ${L.length?`<div class="list-s">${L.map(x=>{const j=(x.poules||[]).some(p=>p.joueurs.includes(me.uid));return`<button class="s-item" data-fm2="open" data-id="${x.id}"><div><strong>${esc(x.titre||"Feuille de match")}</strong><div class="hint">${x.groupesLibres?"Les élèves forment leur groupe":esc(fmJoueursTxt(x))}${x.parLogin?` · par ${esc(x.par===me.uid?"toi":x.parL?nomL(x.parL):x.parLogin)}`:x.libre?"":" · ton prof"}</div></div><span class="chip${j||x.groupesLibres?" on":""}">${j?"Tu joues →":x.groupesLibres?"Forme ton groupe →":"Ouvrir →"}</span></button>`}).join("")}</div>`
  :`<p class="hint" style="margin:0">Aucune feuille pour l'instant. Prépare-la ci-dessous : elle s'affichera tout de suite chez tes camarades.</p>`}</section>`}
/* --- Choix aller simple / aller-retour --- */
function vArChoix(v,k){return`<div class="f"><span>Matchs</span><div class="fm-seg fm2-seg" role="group" aria-label="Type de matchs">${[["auto","Automatique"],["non","Aller simple"],["oui","⇄ Aller-retour"]].map(([x,l])=>`<button type="button" data-fm2="arChoix" data-k="${k}" data-v="${x}" class="${v===x?"on":""}" aria-pressed="${v===x}">${l}</button>`).join("")}</div>
  <small class="hint">Automatique : aller-retour à 3 joueurs (6 matchs), aller simple à partir de 4 (6 matchs à 4). Modifiable ensuite sur la feuille.</small></div>`}
const arVal=v=>v==="oui"?{ar:true}:v==="non"?{ar:false}:{};
/* --- Création d'une feuille partagée depuis l'outil --- */
async function fmCreerDepuisOutil(){if(apercuBloque())return;await loadRoster();const joueurs=[],noms={},vus=new Set();
  FL.joueurs.forEach((n,i)=>{n=String(n||"").trim();if(!n||vus.has(n.toLowerCase()))return;vus.add(n.toLowerCase());const src=(FL.src||[])[i];
    const r=src!=="libre"&&(n===(me.pseudo||me.login)||n===me.login?{uid:me.uid,login:me.login,ps:me.pseudo||""}:(ROSTER||[]).find(r=>flNomR(r)===n));
    if(r&&r.uid){joueurs.push(r.uid);noms[r.uid]={login:r.login,pseudo:r.ps||""}}else{const id="x_"+i+"_"+Math.random().toString(36).slice(2,6);joueurs.push(id);noms[id]={_clair:n.slice(0,40)}}});
  if(joueurs.length<3||joueurs.length>8){toast("Il faut entre 3 et 8 joueurs différents");return}
  if(!(await chiffrerLibres(noms)))return;
  const S={profId:me.profId,classeId:me.classeId,kind:"feuille",libre:true,par:me.uid,parLogin:me.pseudo||me.login,parL:me.login,parId:"",outilId:"",dossierId:"",titre:`Feuille de ${me.pseudo||me.login}`,date:today(),active:true,prep:false,
    reglages:normCfg(FL.cfg),poules:[{nom:"Poule 1",joueurs,...arVal(FL.ar)}],noms};
  try{const id=await fb.createSession(S);toast("Feuille créée : elle s'affiche chez tes camarades");openFeuille(id,openFeuilleLocale)}catch(e){toast(authMsg(e))}}
/* --- Nouvelle feuille sur la même séance (on peut changer les joueurs) --- */
let FM_NV=null;
async function fmNouvelle(){if(!FE)return;if(me.apercu&&apercuBloque())return;const S=FE.S,pi=fmPi(S),P=S.poules[pi];
  let L=[];if(me.role==="eleve"){await loadRoster();L=[{uid:me.uid,login:me.login,ps:me.pseudo||"",lab:"Moi"},...(ROSTER||[]).filter(r=>r.uid&&r.uid!==me.uid).map(r=>({uid:r.uid,login:r.login,ps:r.ps||"",lab:r.pseudo&&r.pseudo!==r.login?`${nomUnique(r.pseudo)} (${r.login})`:r.login}))]}
  else{let el=OP&&OP.cls&&OP.cls.id===S.classeId?OP.eleves:null;if(!el){try{el=(await fb.listEleves(S.classeId)).sort((a,b)=>(a.numero||0)-(b.numero||0))}catch(e){el=[]}}
    L=el.map(e=>({uid:e.id,login:e.login,ps:PSEUDO_RAW[e.id]||"",lab:`N°${e.numero} · ${fmNomProf(e.id)}`}))}
  P.joueurs.filter(u=>!L.some(x=>x.uid===u)).forEach(u=>L.push({uid:u,login:(S.noms[u]||{}).login||u,ps:(S.noms[u]||{}).pseudo||"",lab:fmNom(u)}));
  L.sort((a,b)=>(P.joueurs.includes(b.uid))-(P.joueurs.includes(a.uid)));FM_NV={L,S,pi};
  openModal(`<h3>＋ Nouvelle feuille</h3><p class="hint" style="margin:0">Même séance, nouvelle poule : coche les joueurs (3 à 8). La feuille s'affiche en direct chez les autres.</p>
  <div class="fm2-pick">${L.map((x,i)=>`<label><input type="checkbox" data-nvj="${i}" ${P.joueurs.includes(x.uid)?"checked":""}><span>${esc(x.lab)}</span></label>`).join("")}</div>
  <label class="f">Matchs<select id="fm2-nvar"><option value="auto">Automatique (aller-retour à 3 joueurs)</option><option value="non">Aller simple</option><option value="oui">Aller-retour</option></select></label>
  <div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-fm2="nouvOk">Créer la feuille</button></div>`,{type:"fmNouv"})}
async function fmNouvelleOk(){if(!FM_NV)return;const{L,S,pi}=FM_NV,P=S.poules[pi],sel=[...document.querySelectorAll("[data-nvj]")].filter(x=>x.checked).map(x=>L[+x.dataset.nvj]);
  if(sel.length<3||sel.length>8){toast(`Coche entre 3 et 8 joueurs (${sel.length} pour l'instant)`);return}
  const parId=S.parId||S.id,base=String(P.nom||"Poule").replace(/ · feuille \d+$/,""),freres=(me.role==="eleve"?eleveSessions:(OP&&OP.kids)||[]).filter(x=>x.parId===parId&&(x.poules||[]).some(p=>String(p.nom).startsWith(base))).length;
  const nom=`${base} · feuille ${freres+2}`,noms={};sel.forEach(x=>noms[x.uid]=x.uid.startsWith("x_")?{...(S.noms[x.uid]||{login:x.login})}:{login:x.login,pseudo:x.ps||""});
  const N={profId:me.role==="eleve"?me.profId:me.uid,classeId:S.classeId,kind:"feuille",libre:true,par:me.uid,parLogin:me.role==="eleve"?(me.pseudo||me.login):"le prof",parL:me.role==="eleve"?me.login:"",parId,outilId:S.outilId||"",dossierId:S.dossierId||"",
    titre:S.libre?nom:`${S.titre||"Feuille de match"} · ${nom}`,date:today(),active:true,prep:false,reglages:normCfg(S.reglages),poules:[{nom,joueurs:sel.map(x=>x.uid),...arVal(($("#fm2-nvar")||{}).value)}],noms};
  try{const id=await fb.createSession(N);closeModal();FM_NV=null;const back=me.role!=="eleve"&&OP?()=>openOutilProf(OP.cls.id,OP.d.id,OP.item.id):(FE&&FE.back)||null;
    if(me.role!=="eleve"&&OP)OP.kids=[...(OP.kids||[]),{id,...N}];toast("Nouvelle feuille créée");openFeuille(id,back)}catch(e){toast(authMsg(e))}}
/* --- Prof : feuilles ajoutées pendant la séance (par les élèves ou par vous) --- */
let KIDS_W=null,KIDS_WK="";
function fmKidsWatch(){if(!OP||!OP.cls)return;const k=OP.cls.id;if(KIDS_W&&KIDS_WK===k)return;if(KIDS_W){try{KIDS_W()}catch(e){}}KIDS_WK=k;
  KIDS_W=fb.watchSessionsActives(k,me.uid,async list=>{if(!OP||!OP.cls||OP.cls.id!==k)return;OP.kids=list.filter(x=>x.libre);await Promise.all(OP.kids.map(x=>chargerPseudos(x.noms)));if(route.name==="outilProf")rerenderKeep()})}
function vFmKids(S){const L=(OP.kids||[]).filter(x=>x.active&&(x.parId===S.id||(!x.parId&&x.date===S.date)));
  return`<section class="card stack" style="gap:8px"><div class="sec-h"><h3>🗂️ Autres feuilles de la séance</h3><span class="spacer"></span><span class="hint">en direct</span></div>
  ${L.length?`<div class="list-s">${L.map(x=>`<div class="s-item" style="cursor:default"><div><strong>${esc(x.titre||"Feuille de match")}</strong><div class="hint">${(x.poules||[]).map(p=>p.joueurs.map(u=>esc(fmNomProf(u))).join(", ")).join(" | ")}${x.parLogin?` · par ${esc(x.parLogin)}`:""}${x.parId?"":" · outil libre"}</div></div>
    <div class="row" style="gap:6px"><button class="btn small primary" data-fm2="kidOpen" data-id="${x.id}">Ouvrir</button><button class="btn ghost small danger" data-fm2="kidFin" data-id="${x.id}">Terminer</button></div></div>`).join("")}</div>`
  :`<p class="hint" style="margin:0">Les feuilles créées pendant la séance (« Nouvelle feuille » ou outil Feuille de match des élèves) apparaissent ici.</p>`}</section>`}
/* --- Saisie du score sans le scoreur --- */
let FM_SC=null;
/* 2026.11.28-1 : le prof corrige les résultats (même séance clôturée) : score, bonus, effacement ; l'arbitre d'origine est gardé */
const fmProf=()=>me&&me.role!=="eleve"&&!VUE&&FE&&FE.S&&FE.S.id!=="local";
function fmDetOf(d,a){const t=(d&&d.detail)||{};return d&&d.a&&d.a!==a?{a:t.b||[],b:t.a||[],ba:t.bb||{},bb:t.ba||{}}:{a:t.a||[],b:t.b||[],ba:t.ba||{},bb:t.bb||{}}}
function fmScoreModal(pi,a,b,leg){if(!FE)return;const s=scoresOf(FE.M,pi,a,b,leg);FM_SC={pi,a,b,leg};
  const cfg=cfgFor({},null,FE.S),pr=fmProf()&&cfg.bonus.length,dt=fmDetOf(FE.M[mKey(pi,a,b,leg)],a);
  const bon=pr?`<div class="stack" style="gap:6px"><span class="hint">Bonus obtenus (nombre de fois)${cfg.bonusMode==="eval"?" · comptés pour l'évaluation":" · déjà inclus dans le score ci-dessus"}</span>${cfg.bonus.map((x,i)=>`<div class="fm2-sm" style="margin:0"><label><span>${esc(x.label)}</span><input id="fm2-ba${i}" inputmode="numeric" value="${+(dt.ba[x.label]||0)}" aria-label="${esc(x.label)} : ${esc(fmNom(a))}"></label><b aria-hidden="true">·</b><label><span>${esc(x.label)}</span><input id="fm2-bb${i}" inputmode="numeric" value="${+(dt.bb[x.label]||0)}" aria-label="${esc(x.label)} : ${esc(fmNom(b))}"></label></div>`).join("")}</div>`:"";
  openModal(`<h3>${fmProf()&&s?"✏️ Corriger le score":"Score du match"}${leg?" retour":""}</h3>${fmProf()&&s&&s.d.arbitre?`<p class="hint" style="margin:0">Saisi par ${esc(s.d.arbitreL?nomL(s.d.arbitreL):s.d.arbitre)}${s.d.corrige?" · déjà corrigé par le prof":""}</p>`:""}<div class="fm2-sm"><label><span>${esc(fmNom(a))}</span><input id="fm2-sa" inputmode="numeric" value="${s?s.sa:""}" aria-label="Score de ${esc(fmNom(a))}"></label><b aria-hidden="true">–</b><label><span>${esc(fmNom(b))}</span><input id="fm2-sb" inputmode="numeric" value="${s?s.sb:""}" aria-label="Score de ${esc(fmNom(b))}"></label></div>${bon}
  <div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-fm2="scoreOk">Enregistrer</button></div>${s?`<button class="btn ghost small danger" data-fm2="scoreDel" style="justify-self:center">Effacer ce score</button>`:""}`,{type:"fmScore"})}
async function fmScoreSave(del){if(!FE||!FM_SC)return;const{pi,a,b,leg}=FM_SC,k=mKey(pi,a,b,leg);let data;
  const old=FE.M[k],pr=fmProf(),now=new Date().toISOString();
  if(del)data={a,b,pi,leg,sa:null,sb:null,arbitre:null,arbitreL:null,detail:null,corrige:null,maj:now};
  else{const va=String(($("#fm2-sa")||{}).value||"").trim(),vb=String(($("#fm2-sb")||{}).value||"").trim();if(va===""||vb===""||!/^\d+$/.test(va)||!/^\d+$/.test(vb)){toast("Écris les deux scores (nombres)");return}
    data={a,b,pi,leg,sa:parseInt(va),sb:parseInt(vb),arbitre:FE.S.id==="local"?"":(me.role==="eleve"?(me.pseudo||me.login):"le prof"),arbitreL:me.role==="eleve"?me.login:"",corrige:null,maj:now};
    const dejaSaisi=old&&old.sa!=null&&old.sb!=null;
    if(pr&&dejaSaisi){data.arbitre=old.arbitre||"";data.arbitreL=old.arbitreL||"";data.corrige="prof";data.corrigeLe=now}
    if(old&&old.detail||pr){const dt=fmDetOf(old,a),cfg=cfgFor({},null,FE.S);
      if(pr)cfg.bonus.forEach((x,i)=>{const na=Math.max(0,parseInt(($("#fm2-ba"+i)||{}).value)||0),nb=Math.max(0,parseInt(($("#fm2-bb"+i)||{}).value)||0);dt.ba={...dt.ba,[x.label]:na};dt.bb={...dt.bb,[x.label]:nb}});
      if(old&&old.detail||pr&&cfg.bonus.length)data.detail=dt}}
  try{await matchSet(FE.S.id,k,data);closeModal();FM_SC=null;toast(del?"Score effacé":"Score enregistré")}catch(e){toast(authMsg(e))}}
/* --- Actions --- */
document.addEventListener("click",e=>{const b=e.target.closest("[data-fm2]");if(!b||b.disabled)return;const a=b.dataset.fm2;
  if(a==="insc"&&FE){fmInscrire(b.dataset.u,fmPi(FE.S));return}
  if(a==="inscArb"&&FE){fmInscrire(b.dataset.u,fmPi(FE.S),true);return}
  if(a==="arbDel"&&FE){fmArbSet(b.dataset.u,+b.dataset.pi,false);return}
  if(a==="desinsc"&&FE){fmDesinscrire(b.dataset.u);return}
  if(a==="poule"&&FE){if(fmMaPoule(FE.S)>=0)return;FM_PI[FE.S.id||"x"]=+b.dataset.pi;if(FL&&FE.local)FL.pi=+b.dataset.pi;rerenderKeep();return}
  if(a==="score"){if(FE&&fmMaPoule(FE.S)>=0&&+b.dataset.pi!==fmMaPoule(FE.S)){toast("Tu ne peux modifier que les matchs de ta poule");return}fmScoreModal(+b.dataset.pi,b.dataset.a,b.dataset.b,+b.dataset.leg||0);return}
  if(a==="scoreOk"){fmScoreSave(false);return}
  if(a==="scoreDel"){fmScoreSave(true);return}
  if(a==="ar"&&FE){const v=b.dataset.v==="1";matchSet(FE.S.id,"cfg_"+b.dataset.pi,{ar:v}).then(()=>toast(v?"Matchs aller-retour":"Matchs aller simple")).catch(x=>toast(authMsg(x)));return}
  if(a==="arChoix"){if(b.dataset.k==="flAr"&&FL){FL.ar=b.dataset.v;lsSet("feuilleLocale",FL);rerenderKeep()}return}
  if(a==="create"){fmCreerDepuisOutil();return}
  if(a==="open"){openFeuille(b.dataset.id,openFeuilleLocale);return}
  if(a==="nouv"){fmNouvelle();return}
  if(a==="nouvOk"){fmNouvelleOk();return}
  if(a==="fin"&&FE){confirmBox("Terminer cette feuille ?","Elle disparaît des feuilles en cours. Les scores sont gardés.","Terminer",async()=>{try{await fb.updateSession(FE.S.id,{active:false});FE.S.active=false;closeModal();toast("Feuille terminée");render()}catch(x){closeModal();toast(authMsg(x))}});return}
  if(a==="kidOpen"&&OP){const k=(OP.kids||[]).find(x=>x.id===b.dataset.id);if(k){fmLeaveSession();openFeuilleProf(k)}else openFeuille(b.dataset.id,()=>openOutilProf(OP.cls.id,OP.d.id,OP.item.id));return}
  if(a==="kidFin"&&OP){fb.updateSession(b.dataset.id,{active:false}).then(()=>{OP.kids=(OP.kids||[]).filter(x=>x.id!==b.dataset.id);toast("Feuille terminée");rerenderKeep()}).catch(x=>toast(authMsg(x)));return}});

/* ---------- Noms chiffrés partout (2026.11.27-3) ----------
   En base : seulement des identifiants (logins, uid) ou des noms chiffrés avec la clé de la classe.
   À l'écran : nom et prénom déchiffrés (si le prof les montre), sinon l'identifiant. */
let NOML_LOAD=false;
function nomL(l){if(!l)return"";if(me&&me.role==="eleve"&&!ROSTER&&!NOML_LOAD){NOML_LOAD=true;loadRoster().then(()=>{NOML_LOAD=false;rerenderKeep()}).catch(()=>{NOML_LOAD=false})}
  if(me&&me.role!=="eleve"&&typeof classe!=="undefined"&&classe){const e=(typeof eleves!=="undefined"&&eleves||[]).find(x=>x.login===l),r=e&&getReperes(classe.id)[e.id];if(r)return r}
  if(me&&me.role!=="eleve"){const e=(typeof eleves!=="undefined"&&eleves||[]).find(x=>x.login===l);if(e)return profNom(e.id,l);return l}
  const r=(ROSTER||[]).find(x=>x.login===l);return r&&r.pseudo?r.pseudo:l}
/* Joueurs écrits à la main sur une feuille : nom chiffré (clé de la classe) ; sans clé, remplacé par « Invité n » */
async function chiffrerLibres(noms){const L=Object.entries(noms).filter(([u,n])=>n._clair!=null);if(!L.length)return true;let k=null;try{k=await cleNomsClasse(me.classeId,false)}catch(e){}
  let i=0;for(const[u,n]of L){i++;const v=n._clair;delete n._clair;if(k){n.nomC=await nomChiffre(me.classeId,v);n.cid=me.classeId}else n.login=`Invité ${i}`}
  if(!k)toast("Les noms écrits à la main sont remplacés par « Invité » (ton prof n'a pas encore activé les noms chiffrés)");return true}

/* ====================================================================
   2026.11.30-12 : dupliquer une activité · note /20 depuis la feuille de match
   ==================================================================== */
const fnRnd=n=>Math.random().toString(36).slice(2,2+n);
let FN_DUP=false;
async function dupliquerDossier(srcArg,intoId){if((!srcArg&&!dossier)||FN_DUP)return;FN_DUP=true;const src=srcArg||dossier,its=src.items||[];toast(intoId?"Copie de l'activité…":"Duplication de l'activité…");
  try{const nid=intoId||await fb.createDossier({profId:me.uid,titre:(src.titre+" (copie)").slice(0,60),ca:src.ca||"",desc:src.desc||"",items:[],...(src.principe?{principe:src.principe}:{}),...(src.signature?{signature:src.signature}:{})});
    const map={},items=[];
    for(const it of its){if(it.t!=="carnet")continue;if(it.id===CA5_ID){map[it.id]=it.id;continue}
      try{const m=await fb.getModele(it.id);if(!m)continue;const{id,createdAt,updatedAt,dossier:_d,...r}=m;map[it.id]=await fb.createModele({...r,profId:me.uid})}catch(e){console.warn("dup carnet",e)}}
    for(const it of its){if(it.t==="qcm")map[it.id]="qcm_"+fnRnd(8);if(it.t==="banque")map[it.id]="bq_"+fnRnd(10)}
    for(const it of its){try{
      if(it.t==="carnet"){if(map[it.id])items.push({...it,id:map[it.id]});continue}
      if(it.t==="fiche"){const f=await fb.getFiche(it.id);if(!f)continue;items.push({...it,id:await copyFiche(f,{activite:nid,...(f.ordre!=null?{ordre:f.ordre}:{})})});continue}
      if(it.t==="outil"){const oid="o_"+fnRnd(7);if(it.kind==="co"){const o=await fb.getOrient(it.id).catch(()=>null);const{id,...r}=o||{};await fb.setOrient(oid,o?{...r,profId:me.uid}:{profId:me.uid,...normCo(CO_DEF)})}items.push({...clone(it),id:oid});continue}
      if(it.t==="qcm"){const[q,c]=await Promise.all([fb.getQcm(it.id),fb.getQcmCle(it.id).catch(()=>null)]);if(!q)continue;const{id,maj,...r}=q;
        if(r.carnet)r.carnet=map[r.carnet]||r.carnet;if(r.banque){if(map[r.banque])r.banque=map[r.banque];else{delete r.banque;delete r.bnum}}
        await fb.setQcm(map[it.id],{...r,profId:me.uid,dossierId:nid});if(c){const{id:_i,maj:_m,...rc}=c;await fb.setQcmCle(map[it.id],{...rc,profId:me.uid})}
        items.push({...it,id:map[it.id]});continue}
      if(it.t==="banque"){const b=await fb.getQcmBanque(it.id);if(!b)continue;const{id,maj,...r}=b,qcms={};
        Object.entries(r.qcms||{}).forEach(([n,x])=>{const{id:qi,...y}=x||{};qcms[n]={...y,...(qi&&map[qi]?{id:map[qi]}:{})}});
        await fb.setQcmBanque(map[it.id],{...r,qcms,profId:me.uid,dossierId:nid});items.push({...it,id:map[it.id]});continue}
      items.push(clone(it))}catch(e){console.warn("dup",it,e)}}
    await fb.updateDossier(nid,{items,...(intoId?{ca:src.ca||"",desc:src.desc||"",...(src.apsa?{apsa:src.apsa}:{})}:{})});FN_DUP=false;toast(intoId?"Activité copiée : vérifiez le champ, le niveau et le type d'évaluation":"Activité dupliquée : activez-la pour une classe, puis remplacez ce qui change");openDossierEd(nid)}
  catch(e){console.error(e);FN_DUP=false;toast(authMsg(e))}}

/* --- Note depuis la feuille de match ---
   item.note (outil feuille) = {on, mode:"total"|"moyenne", grille:{lignes:points, colonnes:degrés 1-4, notes}, afl1:{degres[4]}, afl2:{sur,degres[4]}, afl3:{sur,degres[4]}}
   AFL1 = tableau points (marqués + bonus) × degré de maîtrise ; le degré du prof l'emporte sur l'autoévaluation de l'élève. */
const FN_AFL={afl1:"AFL1",afl2:"AFL2",afl3:"AFL3"};
const FN_DEF={on:true,mode:"total",
  grille:{lignes:{titre:"Points (marqués + bonus)",seuils:[0,20,40,60]},notes:[[1,2,3,4],[2,4,5,6],[4,6,8,9],[6,8,10,12]]},
  afl1:{degres:["Je renvoie le volant sans intention : je subis le jeu de l'adversaire.","Je cherche à faire bouger l'adversaire mais je perds souvent l'échange en attaquant.","Je construis mes points en déplaçant l'adversaire et j'attaque quand le volant est haut.","Je varie mes frappes et je change de tactique pendant le match pour gagner."]},
  afl2:{sur:4,degres:["Je m'entraîne sans objectif précis.","Je travaille le point donné par le prof sans le relier à mes matchs.","Je choisis à partir de mes matchs un point à travailler et je m'entraîne dessus.","J'analyse mes matchs, je travaille mes points faibles et je mesure mes progrès."]},
  afl3:{sur:4,degres:["J'arbitre ou j'observe seulement quand on me le demande, avec des erreurs.","J'arbitre et je compte les points correctement avec de l'aide.","J'arbitre seul, j'annonce le score et je fais respecter les règles.","J'arbitre ou je coache avec sûreté et j'aide mes camarades à progresser."]}};
function fnNorm(n){n=n&&typeof n==="object"?n:{};const D=FN_DEF,g=n.grille||{};
  const deg=(x,d)=>{const a=Array.isArray(x&&x.degres)?x.degres:[];return[0,1,2,3].map(i=>String(a[i]??d.degres[i]).slice(0,400))};
  const sur=(x,d)=>{const v=parseFloat(String(x&&x.sur!=null?x.sur:d.sur).replace(",","."));return Number.isFinite(v)&&v>=0?Math.min(20,v):d.sur};
  const G=normGrille({lignes:{...(g.lignes||D.grille.lignes)},colonnes:{titre:"Degré de maîtrise",seuils:[1,2,3,4],labels:["Degré 1","Degré 2","Degré 3","Degré 4"]},notes:g.notes||D.grille.notes});
  return{on:n.on!==false,mode:n.mode==="moyenne"?"moyenne":"total",grille:G,afl1:{degres:deg(n.afl1,D.afl1)},afl2:{sur:sur(n.afl2,D.afl2),degres:deg(n.afl2,D.afl2),src:n.afl2&&["qcm","ae"].includes(n.afl2.src)?n.afl2.src:""},afl3:{sur:sur(n.afl3,D.afl3),degres:deg(n.afl3,D.afl3)}}}
const fnMax1=N=>grilleMax(N.grille);
/* Points d'un joueur sur la feuille : points marqués (sans les bonus) + points bonus (nombre × valeur du bonus) */
function fnStats(S,M,u){let pts=0,bon=0,j=0;const cfg=cfgFor({},null,S),val={};cfg.bonus.forEach(b=>val[b.label]=b.val);
  (S.poules||[]).forEach((P,pi)=>{if(!P.joueurs.includes(u))return;const ar=arOf(S,M,pi);
    P.joueurs.forEach(o=>{if(o===u)return;for(const leg of ar?[0,1]:[0]){const d=M[mKey(pi,u,o,leg)];if(!d||d.sa==null||d.sb==null)continue;
      const mine=d.a===u?d.sa:d.sb,dt=fmDetOf(d,u);let bp=0;Object.entries(dt.ba||{}).forEach(([l,n])=>bp+=(+n||0)*(val[l]||1));
      j++;bon+=bp;pts+=Math.max(0,mine-(cfg.bonusMode==="eval"?0:bp))}})});
  return{j,pts,bon,u}}
const fnDegOf=(ae,k)=>{const p=ae&&ae.prof&&+ae.prof[k],e=ae&&+ae[k];return p>=1&&p<=4?{d:p,par:"prof"}:e>=1&&e<=4?{d:e,par:"eleve"}:{d:0,par:""}};
function fnCalc(N,st,ae){const G=N.grille,mx=fnMax1(N),x=st.j?(N.mode==="moyenne"?(st.pts+st.bon)/st.j:st.pts+st.bon):NaN;
  const d1=fnDegOf(ae,"afl1"),d2=fnDegOf(ae,"afl2"),d3=fnDegOf(ae,"afl3");
  const r=Number.isFinite(x)?gIdx(G.lignes.seuils,x,false):-1,a1=r>=0&&d1.d?gCell(G,r,d1.d-1):null;
  /* 2026.12.07-13 : AFL2 donnée par le QCM d'examen (N.q2 chargé par fnQ2Load) au lieu de l'autoévaluation */
  const q2=!!(N.q2&&N.q2.src==="qcm"),f2=q2&&st.u!=null?N.q2.notes[st.u]:null;
  const a2=q2?(f2!=null?N.afl2.sur*f2:null):d2.d?N.afl2.sur*d2.d/4:null,a3=d3.d?N.afl3.sur*d3.d/4:null,sur=mx+N.afl2.sur+N.afl3.sur;
  const tot=a1!=null&&a2!=null&&a3!=null?a1+a2+a3:null;
  /* note provisoire tant que le QCM d'examen n'est pas passé */
  const prov=q2&&a2==null&&a1!=null&&a3!=null?{tot:a1+a3,sur:mx+N.afl3.sur}:null;
  return{x,r,d1,d2,d3,a1,a2,a3,mx,sur,tot,q2,prov,sur20:tot!=null&&sur?Math.round(tot/sur*40)/2:null}}
/* Source effective de l'AFL2 : réglage du prof, sinon QCM d'examen dès qu'un QCM de l'activité est relié à l'AFL2 */
function fnSrc2(N,its){if(N.afl2.src)return N.afl2.src;return(its||[]).some(i=>i.t==="qcm"&&qNorm(i.q||{afl:i.afl}).afl==="AFL2")?"qcm":"ae"}
/* Charge les notes des QCM d'examen reliés à l'AFL2 (élève : la sienne ; prof : toute la classe). Fraction 0..1, moyenne s'il y en a plusieurs */
async function fnQ2Load(N,did,cid){N.q2={src:"ae",notes:{},nex:0};
  try{const d=await fb.getDossier(did),qs=(await Promise.all((d&&d.items||[]).filter(i=>i.t==="qcm").map(async i=>{try{const q=await fb.getQcm(i.id);return q?{id:i.id,t:"qcm",q}:null}catch(e){return null}}))).filter(Boolean);
    const src=fnSrc2(N,qs);if(src!=="qcm")return;
    const ex=qs.filter(x=>{const Q=qNorm(x.q);return Q.afl==="AFL2"&&Q.mode==="examen"}),acc={};
    const add=(u,Q,cle,r)=>{const n=qcmRetenue(Q,cle,r);if(n&&n.max){(acc[u]=acc[u]||[]).push(n.pts/n.max)}};
    if(me.role==="eleve"){if(!VUE)await Promise.all(ex.map(async x=>{const r=await fb.getQcmRep(x.id+"__"+me.uid).catch(()=>null);if(!r)return;const c=await fb.getQcmCle(x.id).catch(()=>null);add(me.uid,qNorm(x.q),(c&&c.cle)||{},r)}))}
    else if(cid)await Promise.all(ex.map(async x=>{const[c,rs]=await Promise.all([fb.getQcmCle(x.id).catch(()=>null),fb.listQcmReps(x.id,me.uid,cid).catch(()=>[])]);rs.forEach(r=>add(r.eleveUid,qNorm(x.q),(c&&c.cle)||{},r))}));
    N.q2={src:"qcm",nex:ex.length,notes:Object.fromEntries(Object.entries(acc).map(([u,a])=>[u,a.reduce((s,v)=>s+v,0)/a.length]))}}
  catch(e){console.warn("AFL2 QCM",e)}}
/* Chargement du barème (dossier) et des évaluations quand une feuille s'ouvre */
async function fnLoad(){const F=FE;if(!F||!F.S||!F.S.dossierId||!F.S.outilId||F.S.id==="local")return;
  try{const d=await fb.getDossier(F.S.dossierId),it=d&&(d.items||[]).find(x=>x.id===F.S.outilId);if(FE!==F)return;
    F.note=it&&it.note&&it.note.on!==false?fnNorm(it.note):null;if(!F.note){F.noNote=true;if(["feuille","outilProf"].includes(route.name))rerenderKeep();return}
    await fnQ2Load(F.note,F.S.dossierId,F.S.classeId||me.classeId);if(FE!==F)return;
    if(me.role==="eleve"){F.ae=EVA.ae[F.S.outilId]=VUE?(EVA.ae[F.S.outilId]||{}):(await fb.getAutoeval(F.S.outilId+"__"+me.uid).catch(()=>null))||{}}
    else{const L=await fb.listAutoevals(me.uid,F.S.outilId).catch(e=>{console.warn(e);return[]});F.aes=Object.fromEntries(L.map(x=>[x.eleveUid,x]))}
    if(FE===F&&["feuille","outilProf"].includes(route.name))rerenderKeep()}catch(e){console.warn("note feuille",e)}}
const fnN=v=>v==null||!Number.isFinite(v)?"–":fmtN(Math.round(v*100)/100);
function fnGrilleHTML(N,c){const G=N.grille;
  return`<div class="scroll"><table class="grille"><thead><tr><th class="gc">${esc(G.lignes.titre)} ↓ · Degré →</th>${[1,2,3,4].map(d=>`<th${c.d1.d===d?' class="on"':""}>D${d}</th>`).join("")}</tr></thead>
  <tbody>${axS(G.lignes).map(r=>`<tr><th${c.r===r?' class="on"':""}>${esc(gAxLab(G.lignes,r))}</th>${[0,1,2,3].map(k=>{const v=gCell(G,r,k);return`<td class="${c.r===r&&c.d1.d===k+1?"hit":""}">${v==null?"":fmtN(v)}</td>`}).join("")}</tr>`).join("")}</tbody></table></div>`}
function vFnBox(){if(FE&&FE.S&&FE.noNote&&me.role!=="eleve")return`<section class="card"><p class="hint" style="margin:0">🎯 La note /20 n'est pas réglée pour cet outil : les élèves ne voient pas « Mon évaluation ». Réglez-la dans Activités › l'activité › Feuille de match › « 🎯 Note /20 ».</p></section>`;
  if(!FE||!FE.note||!FE.S)return"";return me.role==="eleve"?vFnEleve():vFnProf()}
function vFnEleve(){const N=FE.note,S=FE.S,ae=FE.ae||{},J=(S.poules||[]).flatMap(p=>p.joueurs);
  /* Vue élève (aperçu prof) : le faux élève n'est pas dans la feuille, on prend les points du 1er joueur pour montrer le calcul */
  /* 2026.11.30-14 : tout élève de la classe qui ouvre la feuille (joueur, arbitre…) peut s'autoévaluer ; ses points viennent des matchs qu'il a joués sur cette feuille */
  const U=VUE&&!J.includes(me.uid)?J[0]:me.uid;if(!U)return"";
  let note="";if(FE.voir){const c=fnCalc(N,fnStats(S,FE.M,U),ae),st=fnStats(S,FE.M,U);
    const lig=(k,v,sur,deg)=>`<div class="fn-l"><span>${FN_AFL[k]}${deg.d?` <small>degré ${deg.d}${deg.par==="prof"?" (retenu par ton prof)":" (ton choix)"}</small>`:` <small>à compléter</small>`}</span><b>${fnN(v)} / ${fmtN(sur)}</b></div>`;
    note=`<div class="fn-note" role="region" aria-label="Ma note"><p class="hint" style="margin:0">${st.j} match${st.j>1?"s":""} joué${st.j>1?"s":""} · ${fmtN(st.pts)} point${st.pts>1?"s":""} marqué${st.pts>1?"s":""} + ${fmtN(st.bon)} bonus = <b>${fnN(c.x)}</b>${N.mode==="moyenne"?" par match":""}</p>
      ${fnGrilleHTML(N,c)}${lig("afl1",c.a1,c.mx,c.d1)}${c.q2?`<div class="fn-l"><span>${FN_AFL.afl2} <small>${c.a2==null?"QCM d'examen pas encore passé":"QCM d'examen"}</small></span><b>${fnN(c.a2)} / ${fmtN(N.afl2.sur)}</b></div>`:lig("afl2",c.a2,N.afl2.sur,c.d2)}${lig("afl3",c.a3,N.afl3.sur,c.d3)}
      <div class="fn-tot"><span>Ma note</span><b>${c.tot==null?"–":fnN(c.tot)} / ${fmtN(c.sur)}</b>${c.sur!==20&&c.tot!=null?`<small>soit ${fnN(c.sur20)} / 20</small>`:""}</div>
      ${c.prov?`<p class="hint" style="margin:0">En attendant le QCM d'examen (AFL2) : <b>${fnN(c.prov.tot)} / ${fmtN(c.prov.sur)}</b> sur l'AFL1 et l'AFL3.</p>`:c.tot==null?`<p class="hint" style="margin:0">${st.j?"Complète ton autoévaluation (bouton ✍️) pour voir ta note complète.":"Ta note s'affichera dès que tu auras joué un match."}</p>`:""}
      <p class="hint" style="margin:0">Note calculée sur cette feuille de match. Elle n'est visible que sur ton compte.</p></div>`}
  const Q2=!!(N.q2&&N.q2.src==="qcm"),KS=Q2?["afl1","afl3"]:["afl1","afl2","afl3"];
  const deg=k=>{const x=fnDegOf(ae,k);return x.d?`${FN_AFL[k]} D${x.d}${x.par==="prof"?" 👩‍🏫":""}`:`${FN_AFL[k]} –`},complet=KS.every(k=>fnDegOf(ae,k).d);
  return`<section class="card stack fn-box" style="gap:10px"><h2 style="margin:0">Mon évaluation</h2>${U!==me.uid?`<p class="hint" style="margin:0">👁️ Aperçu : calcul fait avec les points de ${esc(fmNom(U))}. Rien n'est enregistré.</p>`:""}
    <p class="hint" style="margin:0">${complet?"Ton autoévaluation : ":"Autoévaluation à compléter : "}${KS.map(deg).join(" · ")}${Q2?` · ${FN_AFL.afl2} : QCM d'examen`:""}</p>
    <div class="grid2"><button class="btn" data-fn="goEval">✍️ ${complet?"Modifier mon autoévaluation":"Complète ton autoévaluation"}</button>${noteOffAuj()?`<span class="hint" style="align-self:center">📊 Pas de note pendant cette leçon</span>`:`<button class="btn primary" data-fn="${FE.voir?"cacher":"voir"}">👁️ ${FE.voir?"Cacher ma note":"Voir ma note"}</button>`}</div>
    ${FE.voir&&!noteOffAuj()?note:""}</section>`}
function vFnProf(){const N=FE.note,S=FE.S,aes=FE.aes||{},J=(S.poules||[]).flatMap(p=>p.joueurs);if(!J.length)return"";
  const sel=(u,k,ae)=>{const p=ae&&ae.prof&&+ae.prof[k]||0,e=ae&&+ae[k]||0;return`<select data-fnp="${u}|${k}" aria-label="${FN_AFL[k]} : degré du prof pour ${esc(fmNom(u))}" ${VUE?"disabled":""}><option value="0">${e?`élève D${e}`:"–"}</option>${[1,2,3,4].map(d=>`<option value="${d}" ${p===d?"selected":""}>D${d}${e===d?" ✓":""}</option>`).join("")}</select>`};
  return`<details class="card fn-prof" ${FE.profOpen?"open":""} data-fn-det="1"><summary><b>🎯 Notes /20 de cette feuille</b> <span class="hint">· AFL1 points × degré, AFL2 et AFL3</span></summary>
    <p class="hint">Le degré « élève » est son autoévaluation. Choisissez D1 à D4 pour retenir le vôtre : il remplace celui de l'élève dans sa note. Chaque élève ne voit que sa propre note.</p>
    <div class="scroll"><table class="grille fn-t"><thead><tr><th>Élève</th><th>Pts + bonus</th><th>AFL1 degré</th><th>AFL1 /${fmtN(fnMax1(N))}</th><th>AFL2</th><th>AFL3</th><th>Total /${fmtN(fnMax1(N)+N.afl2.sur+N.afl3.sur)}</th></tr></thead><tbody>
    ${J.map(u=>{const ae=aes[u],st=fnStats(S,FE.M,u),c=fnCalc(N,st,ae);return`<tr><th>${esc(fmNom(u))}</th><td>${st.j?`${fnN(c.x)}<small> (${fmtN(st.pts)}+${fmtN(st.bon)})</small>`:"–"}</td><td>${sel(u,"afl1",ae)}</td><td>${fnN(c.a1)}</td><td>${c.q2?`${c.a2==null?"QCM à venir":fnN(c.a2)} <small>QCM</small>`:`${sel(u,"afl2",ae)} ${fnN(c.a2)}`}</td><td>${sel(u,"afl3",ae)} ${fnN(c.a3)}</td><td><b>${fnN(c.tot)}</b></td></tr>`}).join("")}</tbody></table></div>
    <button class="btn ghost small" data-fn="recharger">↻ Actualiser les autoévaluations</button></details>`}
/* 2026.11.30-13 : en vue élève (aperçu prof), le choix s'affiche et compte dans « Voir ma note » mais n'est pas enregistré ; en cas d'échec d'enregistrement, on revient au choix précédent */
/* « Voir ma note » relit l'autoévaluation (onglet Mon évaluation) puis recalcule sur cette feuille */
async function fnRelireAe(){const F=FE;if(!F||!F.S||!F.S.outilId||me.role!=="eleve")return;const oid=F.S.outilId;
  if(VUE){F.ae=EVA.ae[oid]||F.ae||{};rerenderKeep();return}
  try{const ae=(await fb.getAutoeval(oid+"__"+me.uid))||{};if(FE!==F)return;F.ae=EVA.ae[oid]=ae;rerenderKeep()}catch(e){console.warn(e)}}
async function fnSetDeg(k,d){const F=FE;if(!F||!F.note)return;const ae=F.ae=F.ae||{},avant=ae[k];ae[k]=d;rerenderKeep();
  if(VUE){if(!F.vueToast){F.vueToast=1;toast("Vue élève : tes choix s'affichent mais ne sont pas enregistrés")}return}
  try{await fb.setAutoeval(F.S.outilId+"__"+me.uid,{eleveUid:me.uid,profId:me.profId,classeId:me.classeId||F.S.classeId,outilId:F.S.outilId,dossierId:F.S.dossierId,[k]:d})}
  catch(e){console.warn("autoeval",e);if(FE===F){if(avant==null)delete ae[k];else ae[k]=avant;rerenderKeep()}toast("Ton choix n'a pas pu être enregistré : "+authMsg(e))}}
async function fnSetProf(u,k,d){const F=FE;if(!F||!F.note||VUE)return;const aes=F.aes=F.aes||{},ae=aes[u]=aes[u]||{eleveUid:u};ae.prof={...(ae.prof||{}),[k]:d||null};
  try{await fb.setAutoeval(F.S.outilId+"__"+u,{eleveUid:u,profId:me.uid,classeId:F.S.classeId,outilId:F.S.outilId,dossierId:F.S.dossierId,prof:ae.prof});toast("Degré enregistré");rerenderKeep()}catch(e){toast(authMsg(e))}}
/* --- Réglage du barème (éditeur d'activité) --- */
let FN=null;
function fnOpen(oid){const it=(dossier.items||[]).find(x=>x.id===oid);if(!it)return;FN={oid,n:fnNorm(it.note||{...FN_DEF,on:false}),busy:"",err:""};if(!it.note)FN.n.on=true;openModal(vFnEd())}
function fnRedraw(){const sh=$("#sheet"),y=sh?sh.scrollTop:0;if(sh){sh.innerHTML=vFnEd();sh.scrollTop=y}}
function vFnEd(){const N=FN.n,G=N.grille,mx=fnMax1(N),tot=mx+N.afl2.sur+N.afl3.sur;
  const degs=k=>N[k].degres.map((t,i)=>`<label class="f">Degré ${i+1}<textarea rows="2" data-fnd="${k}|${i}">${esc(t)}</textarea></label>`).join("");
  return`<h3>🎯 Note /20 depuis la feuille de match</h3>
  <label class="chk"><input type="checkbox" data-fnk="on" ${N.on?"checked":""}> Afficher l'évaluation et « Voir ma note » sous la feuille de match</label>
  <section class="stack" style="gap:8px"><b>Lire mon référentiel avec l'IA</b><p class="hint" style="margin:0">PDF ou photo : l'IA recopie le tableau de l'AFL1 (points × degré de maîtrise), les comportements types de chaque degré et les degrés de l'AFL2 et de l'AFL3. Vous vérifiez ensuite.</p>
    <label class="btn" style="cursor:pointer">📄 Choisir le référentiel<input type="file" id="fn-file" accept="application/pdf,image/*" hidden ${FN.busy?"disabled":""}></label>${FN.busy?`<p class="hint" style="margin:0">⏳ ${esc(FN.busy)}</p>`:""}${FN.err?`<p class="err" style="margin:0">${esc(FN.err)}</p>`:""}</section>
  <section class="stack" style="gap:8px"><b>AFL1 · tableau à double entrée (sur ${fmtN(mx)})</b>
    <label class="f">Points comptés<select data-fnk="mode"><option value="total" ${N.mode==="total"?"selected":""}>Total de la feuille (points marqués + bonus)</option><option value="moyenne" ${N.mode==="moyenne"?"selected":""}>Moyenne par match</option></select></label>
    <label class="f">Paliers de points (minimum de chaque ligne, ex. 0, 20, 40, 60)<input data-fnk="seuils" value="${esc(G.lignes.seuils.join(", "))}"></label>
    <label class="f">Intitulés des lignes (facultatif, séparés par ;)<input data-fnk="labels" value="${esc(G.lignes.labels.join(" ; "))}"></label>
    <div class="scroll"><table class="grille"><thead><tr><th class="gc">Points ↓ · Degré →</th>${[1,2,3,4].map(d=>`<th>D${d}</th>`).join("")}</tr></thead><tbody>
    ${axS(G.lignes).map(r=>`<tr><th>${esc(gAxLab(G.lignes,r))}</th>${[0,1,2,3].map(k=>`<td><input class="fn-cell" inputmode="decimal" data-fnc="${r}|${k}" value="${gCell(G,r,k)??""}" aria-label="Note ${esc(gAxLab(G.lignes,r))}, degré ${k+1}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <details><summary class="hint">Comportements types de chaque degré de maîtrise (vus par l'élève)</summary>${degs("afl1")}</details></section>
  ${["afl2","afl3"].map(k=>`<section class="stack" style="gap:8px"><b>${FN_AFL[k]}${k==="afl2"&&fnSrc2(N,dossierItems)==="qcm"?" · QCM d'examen":" · autoévaluation"}</b>${k==="afl2"?`<label class="f">Note donnée par<select data-fnk="afl2src"><option value="" ${!N.afl2.src?"selected":""}>Automatique (QCM d'examen si un QCM de l'activité est relié à l'AFL2)</option><option value="qcm" ${N.afl2.src==="qcm"?"selected":""}>Le QCM d'examen</option><option value="ae" ${N.afl2.src==="ae"?"selected":""}>L'autoévaluation (degré)</option></select></label>`:""}<label class="f">Points (fixes)<input data-fnk="${k}" inputmode="decimal" value="${fmtN(N[k].sur)}" style="max-width:120px"></label><details><summary class="hint">Degrés (vus par l'élève)</summary>${degs(k)}</details></section>`).join("")}
  <p id="fn-tot" class="${tot===20?"hint":"err"}" style="margin:0">Total : AFL1 ${fmtN(mx)} + AFL2 ${fmtN(N.afl2.sur)} + AFL3 ${fmtN(N.afl3.sur)} = ${fmtN(tot)} points${tot===20?"":" (la note sera aussi ramenée sur 20)"}.</p>
  <div class="grid2"><button class="btn" data-fn="annuler">Annuler</button><button class="btn primary" data-fn="enreg" ${FN.busy?"disabled":""}>Enregistrer</button></div>`}
function fnField(t){if(!FN)return;const N=FN.n;
  if(t.dataset.fnk){const k=t.dataset.fnk;
    if(k==="on")N.on=t.checked;else if(k==="mode")N.mode=t.value;else if(k==="afl2src"){N.afl2.src=["qcm","ae"].includes(t.value)?t.value:"";fnRedraw()}
    else if(k==="seuils"||k==="labels"){const L={...N.grille.lignes};if(k==="seuils")L.seuils=t.value;else L.labels=t.value.split(";").map(x=>x.trim()).filter((x,i,a)=>x||i<a.length-1);
      N.grille=normGrille({lignes:L,colonnes:N.grille.colonnes,notes:N.grille.notes});fnRedraw()}
    else if(k==="afl2"||k==="afl3"){const v=parseFloat(String(t.value).replace(",","."));N[k].sur=Number.isFinite(v)&&v>=0?Math.min(20,v):N[k].sur;fnRedraw()}return}
  if(t.dataset.fnc){const[r,c]=t.dataset.fnc.split("|").map(Number),v=parseFloat(String(t.value).replace(",","."));const row=N.grille.notes[r];if(row){row.v[c]=Number.isFinite(v)?v:null;fnTotUpd()}return}
  if(t.dataset.fnd){const[k,i]=t.dataset.fnd.split("|");N[k].degres[+i]=t.value.slice(0,400)}}
function fnTotUpd(){const el=$("#fn-tot");if(!el||!FN)return;const N=FN.n,mx=fnMax1(N),tot=mx+N.afl2.sur+N.afl3.sur;el.className=tot===20?"hint":"err";el.textContent=`Total : AFL1 ${fmtN(mx)} + AFL2 ${fmtN(N.afl2.sur)} + AFL3 ${fmtN(N.afl3.sur)} = ${fmtN(tot)} points${tot===20?"":" (la note sera aussi ramenée sur 20)"}.`}
async function fnIA(f){if(!FN||!f)return;FN.busy="L'IA lit votre référentiel (30 secondes à 2 minutes)…";FN.err="";fnRedraw();const ia=await import("./ia.js?v=2026.12.07-13");
  try{const mime=f.type||(/\.pdf$/i.test(f.name)?"application/pdf":"image/jpeg"),r=await ia.lireBaremeMatch({fichiers:[{mime,base64:await fileToB64(f)}],cle:IAKEY});if(!FN)return;
    const a=(r&&r.afl1)||{};FN.n=fnNorm({on:true,mode:a.mode,grille:{lignes:{...(a.lignes||{}),titre:"Points (marqués + bonus)"},notes:a.notes},afl1:{degres:a.degres},afl2:r.afl2,afl3:r.afl3});
    FN.busy="";toast("Référentiel lu : vérifiez le tableau et les degrés")}
  catch(e){console.error(e);if(FN){FN.busy="";FN.err=ia.iaMessage(e)}}
  if(FN&&!$("#modal").hidden)fnRedraw()}
async function fnSave(){if(!FN)return;const n=clone(FN.n),oid=FN.oid;
  try{await dosItems((dossier.items||[]).map(x=>x.id===oid?{...x,note:n}:x));const it=dossierItems.find(x=>x.id===oid);if(it)it.note=n;FN=null;closeModal();toast(n.on?"Note de la feuille de match enregistrée":"Évaluation masquée pour les élèves");rerenderKeep()}catch(e){toast(authMsg(e))}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-fn]");if(!b||b.disabled)return;const a=b.dataset.fn;
  if(a==="dup"){confirmBox("Dupliquer cette activité ?",`Une copie « ${esc(dossier.titre)} (copie) » est créée avec ses carnets, fiches, outils (et leur barème) et QCM. Les classes, les séances et les résultats des élèves ne sont pas copiés : activez la copie pour une autre classe, puis remplacez ce qui change (référentiel, QCM…).`,"Dupliquer",async()=>{closeModal();await dupliquerDossier()});return}
  if(a==="open"){fnOpen(b.dataset.id);return}
  if(a==="annuler"){FN=null;closeModal();return}
  if(a==="enreg"){fnSave();return}
  if(a==="deg"){fnSetDeg(b.dataset.k,+b.dataset.d);return}
  if(a==="evdeg"){evSetDeg(b.dataset.o,b.dataset.dos,b.dataset.k,+b.dataset.d);return}
  if(a==="goEval"){ecTab="eval";EVA.focus=FE&&FE.S?FE.S.dossierId:"";openActs();return}
  if(a==="voir"){if(FE){FE.voir=true;rerenderKeep();fnRelireAe()}return}
  if(a==="cacher"){if(FE){FE.voir=false;rerenderKeep()}return}
  if(a==="recharger"){if(FE){FE.profOpen=true;fnLoad()}return}});
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset)return;
  if(t.id==="fn-file"){const f=t.files&&t.files[0];t.value="";fnIA(f);return}
  if(t.dataset.fnk||t.dataset.fnc||t.dataset.fnd){fnField(t);return}
  if(t.dataset.fnp){const[u,k]=t.dataset.fnp.split("|");if(FE)FE.profOpen=true;fnSetProf(u,k,+t.value);return}});
document.addEventListener("toggle",e=>{if(e.target&&e.target.dataset&&e.target.dataset.fnDet&&FE)FE.profOpen=e.target.open},true);

/* ====================================================================
   2026.12.05-5 : QCM d'entraînement toujours ouverts · pause de la classe · note désactivable par leçon ·
   mode « un écran » des feuilles de match · feuille de match d'évaluation · fiche expliquée (IA)
   ==================================================================== */
/* --- QCM d'entraînement : toujours disponibles pour les classes qui ont l'activité (ajoutés à qcmsPub par l'appli du prof) --- */
let QENTR_T=0;
async function qEntrSync(){if(!me||me.role==="eleve"||Date.now()-QENTR_T<20000)return;QENTR_T=Date.now();let qs;try{qs=await fb.listQcms(me.uid)}catch(e){return}
  const E=qs.filter(q=>q&&q.dossierId&&qNorm(q).mode!=="examen");
  for(const c of classes||[]){const ds=new Set(c.dossiers||[]),pub=c.qcmsPub||[],miss=E.filter(q=>ds.has(q.dossierId)&&!pub.includes(q.id)).map(q=>q.id);if(!miss.length)continue;
    const np=[...pub,...miss];try{await fb.updateClasse(c.id,{qcmsPub:np});c.qcmsPub=np;if(typeof classe!=="undefined"&&classe&&classe.id===c.id)classe.qcmsPub=np}catch(e){console.warn("QCM entraînement",e)}}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('[data-act="openClasse"]');if(b&&me&&me.role!=="eleve")setTimeout(qEntrSync,1500)},true);

/* --- Pause de la classe et note de la leçon --- */
const pauseOn=cl=>{const p=cl&&cl.pause;return!!(p&&p.on&&Date.now()-(+p.t||0)<3*3600e3)};
const noteOffAuj=()=>{const sj=eleveClasse&&eleveClasse.seanceJour;return!!(me&&me.role==="eleve"&&!VUE&&sj&&sj.date===today()&&sj.noteOff)};
const noteOffPour=s=>noteOffAuj()&&!PREVIEW&&(!s||!s.date||s.date===today());
function vPauseNote(c,on){const P=pauseOn(c),sj=c.seanceJour,isT=!!(sj&&sj.date===today());
  return`${P?`<div class="pz-prof" role="status"><b>⏸ Classe en pause</b><span>Les écrans des élèves sont recouverts.</span><button class="btn primary" data-act="pzOff">▶ Reprendre</button></div>`:""}
  <div class="pz-row"><button class="btn${P?"":" pz-btn"}" data-act="${P?"pzOff":"pzOn"}">${P?"▶ Reprendre la classe":"⏸ Pause : attirer l'attention"}</button>${isT?`<button class="btn ${sj.noteOff?"":"ghost"}" data-act="noteTog" aria-pressed="${!sj.noteOff}">📊 Note de la leçon : <b>${sj.noteOff?"désactivée":"activée"}</b></button>`:""}</div>`}
async function pzSet(on,msg){const c=classe;if(!c)return;const patch={pause:on?{on:true,t:Date.now(),msg:String(msg||"").slice(0,140)}:{on:false,t:Date.now()}};
  try{await fb.updateClasse(c.id,patch);Object.assign(c,patch);const cc=(classes||[]).find(x=>x.id===c.id);if(cc)Object.assign(cc,patch);toast(on?"⏸ Pause envoyée aux élèves":"▶ Les élèves reprennent");rerenderKeep()}catch(e){toast(authMsg(e))}}
async function noteTog(){const c=classe,sj=c&&c.seanceJour;if(!sj||sj.date!==today())return;const patch={seanceJour:{...sj,noteOff:!sj.noteOff}};
  try{await fb.updateClasse(c.id,patch);Object.assign(c,patch);const cc=(classes||[]).find(x=>x.id===c.id);if(cc)Object.assign(cc,patch);toast(patch.seanceJour.noteOff?"Les élèves ne voient pas de note pendant cette leçon":"Note de la leçon réactivée");rerenderKeep()}catch(e){toast(authMsg(e))}}
let PZ_T=0;
function pauseApply(cl){let ov=document.getElementById("pause-ov");const on=me&&me.role==="eleve"&&!VUE&&pauseOn(cl);
  if(!on){if(ov)ov.remove();document.body.classList.remove("pz");return}
  const p=cl.pause,nouveau=!ov||PZ_T!==p.t;PZ_T=p.t;
  if(!ov){ov=document.createElement("div");ov.id="pause-ov";ov.setAttribute("role","alertdialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-label","Pause");document.body.appendChild(ov)}
  ov.innerHTML=`<div class="pz-in"><div class="pz-ic" aria-hidden="true">⏸</div><h2>Pause !</h2><p>Pose ton téléphone et regarde ton enseignant.</p>${p.msg?`<p class="pz-msg">${esc(p.msg)}</p>`:""}<small>L'écran se libère quand ton enseignant relance la séance. Rien n'est perdu.</small></div>`;
  document.body.classList.add("pz");if(nouveau)try{navigator.vibrate&&navigator.vibrate([300,120,300])}catch(e){}}
function pzAsk(){openModal(`<h3>⏸ Mettre la classe en pause</h3><p class="hint" style="margin:0">Un écran « Pause » recouvre tout de suite les téléphones des élèves connectés (les chronos continuent, rien n'est perdu).</p>
  <label class="f">Message affiché (facultatif)<input id="pz-msg" maxlength="140" placeholder="ex. Regroupement au centre du gymnase"></label>
  <div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-act="pzGo">⏸ Pause</button></div>`,{type:"pz"})}

/* --- Mode « un écran » : toute la feuille de match remplie sur une seule tablette (compte prof) --- */
var UE=null;
function ueOn(){return !!(UE&&FE&&FE.S&&FE.S.id===UE.sid&&me&&me.role!=="eleve"&&["feuille","outilProf"].includes(route.name))}
function ueStartAsk(){if(!FE||!FE.S)return;openModal(`<h3>📱 Mode un écran</h3><p class="hint" style="margin:0">Toute la feuille s'affiche sur cette tablette : les élèves touchent un score pour l'écrire à la main, sans leur téléphone. Le reste de l'appli est bloqué.</p>
  <label class="f">Code pour quitter (facultatif, 4 chiffres)<input id="ue-code" inputmode="numeric" maxlength="4" autocomplete="off"></label>
  <div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-act="ueStart">Démarrer</button></div>`,{type:"ue"})}
function ueStart(){const v=String(($("#ue-code")||{}).value||"").replace(/\D/g,"").slice(0,4);UE={sid:FE.S.id,code:v.length===4?v:""};closeModal();try{const d=document.documentElement;d.requestFullscreen&&d.requestFullscreen().catch(()=>{})}catch(e){}render();window.scrollTo(0,0)}
function ueExitAsk(){if(!UE)return;if(!UE.code){ueExit();return}openModal(`<h3>Quitter le mode un écran</h3><label class="f">Code<input id="ue-x" inputmode="numeric" maxlength="4" autocomplete="off"></label><p class="err" id="ue-err" style="margin:0"></p><div class="grid2"><button class="btn" data-mact="close">Annuler</button><button class="btn primary" data-act="ueExitOk">Quitter</button></div>`,{type:"uex"})}
function ueExit(){UE=null;closeModal();try{document.fullscreenElement&&document.exitFullscreen()}catch(e){}render()}
function vUnEcran(){const S=FE.S,M=FE.M,cfg=cfgFor({},null,S);if(!S.poules||!S.poules.length)return`<section class="card"><p>Aucune poule sur cette feuille.</p><button class="btn" data-act="ueExit">Quitter</button></section>`;
  const nm=u=>esc(fmNom(u)).replace(/-/g,"‑");
  const poule=(P,pi)=>{const T=fmTer(S,M,pi),ar=arOf(S,M,pi),pl=planning(P.joueurs,T,ar),cl=classement(P.joueurs,pi,M,ar),f=pl.filter(x=>scoresOf(M,pi,x.a,x.b,x.leg)).length;
    const rots=[];pl.forEach(x=>(rots[x.rot-1]=rots[x.rot-1]||[]).push(x));
    return`<section class="ue-p"><div class="ue-ph"><h2>${esc(P.nom)}</h2><span>${f} / ${pl.length} matchs</span></div>
      <div class="ue-ms">${rots.map((L,k)=>`<div class="ue-rot"><small>Rotation ${k+1}</small>${L.map(x=>{const s=scoresOf(M,pi,x.a,x.b,x.leg);return`<div class="ue-m${s?" done":""}">${L.length>1?`<i>T${x.ter}</i>`:""}<b>${nm(x.a)}</b><button class="ue-sc" data-fm2="score" data-pi="${pi}" data-a="${x.a}" data-b="${x.b}" data-leg="${x.leg}" aria-label="Score : ${esc(fmNom(x.a))} contre ${esc(fmNom(x.b))}">${s?`${s.sa} – ${s.sb}`:"Score"}</button><b>${nm(x.b)}</b>${x.leg?`<i class="r">retour</i>`:""}</div>`}).join("")}</div>`).join("")}</div>
      <table class="ue-t"><thead><tr><th>#</th><th>Joueur</th><th>V</th><th>N</th><th>D</th><th>Diff</th></tr></thead><tbody>${cl.map((r,i)=>`<tr><td>${i+1}</td><td>${nm(r.u)}</td><td>${r.v}</td><td>${r.n}</td><td>${r.d}</td><td>${r.pm-r.pe>0?"+":""}${r.pm-r.pe}</td></tr>`).join("")}</tbody></table></section>`};
  return`<div class="ue"><div class="ue-h"><div><h1>🏆 ${esc(S.titre||"Feuille de match")}</h1><p>Touchez « Score » pour écrire le résultat d'un match${cfg.bonus.length?" (et les bonus)":""}. Les classements se calculent tout seuls.</p></div><button class="btn ghost small" data-act="ueExit">🔒 Quitter</button></div>
    <div class="ue-g">${S.poules.map(poule).join("")}</div></div>`}

/* --- Feuille de match d'évaluation : tableau cliquable des degrés AFL et de la note --- */
let EVF={note:{},aes:{},load:{},pou:null};
async function evfmSet(id){const s=CXF&&CXF.list.find(x=>x.id===id);if(!s)return;const v=!s.evalFm;
  try{await fb.updateSession(id,{evalFm:v,evalLe:v?new Date().toISOString():null});s.evalFm=v;toast(v?"🎯 Feuille choisie pour l'évaluation":"Ce n'est plus une évaluation");if(v)cxfWatch(s);rerenderKeep();if(v)setTimeout(()=>{const el=document.getElementById("evfm-"+id);if(el)el.scrollIntoView({behavior:"smooth",block:"start"})},150)}catch(e){toast(authMsg(e))}}
async function evfOutil(s){if(s.outilId&&s.dossierId)return{oid:s.outilId,did:s.dossierId};
  for(const did of (classe&&classe.dossiers)||[]){try{const d=await fb.getDossier(did);const it=d&&(d.items||[]).find(x=>x.t==="outil"&&x.kind==="feuille"&&x.note&&x.note.on!==false);if(it)return{oid:it.id,did}}catch(e){}}return null}
async function evfLoad(s,force){const k=s.id;if(EVF.load[k]==="busy"||(EVF.load[k]&&!force))return;EVF.load[k]="busy";
  try{const o=await evfOutil(s);if(!o){EVF.note[k]={err:"Cette feuille n'est reliée à aucune activité avec une note /20. Réglez « 🎯 Note /20 » sur la feuille de match de l'activité."};return}
    const d=await fb.getDossier(o.did),it=d&&(d.items||[]).find(x=>x.id===o.oid);
    if(!it||!it.note||it.note.on===false){EVF.note[k]={err:"La note /20 n'est pas réglée pour cette feuille de match (Activités › l'activité › Feuille de match › « 🎯 Note /20 »)."};return}
    EVF.note[k]={N:fnNorm(it.note),oid:o.oid,did:o.did};await fnQ2Load(EVF.note[k].N,o.did,classe.id);const L=await fb.listAutoevals(me.uid,o.oid).catch(e=>{console.warn(e);return[]});EVF.aes[o.oid]=Object.fromEntries(L.map(x=>[x.eleveUid,x]))}
  catch(e){console.warn(e);EVF.note[k]={err:authMsg(e)}}
  finally{EVF.load[k]=true;cxfRe()}}
function vEvFm(){if(!CXF||CXF.cid!==classe.id)return"";const L=CXF.list.filter(s=>s.evalFm&&!s.active);if(!L.length)return"";const rep=getReperes(classe.id);
  return L.map(s=>{if(!CXF.M[s.id])cxfWatch(s);if(!EVF.load[s.id])evfLoad(s);const E=EVF.note[s.id],M=CXF.M[s.id];
    const head=`<div class="sec-h"><h3>🎯 Évaluation · ${esc(s.titre||"Feuille de match")}</h3><span class="spacer"></span><span class="hint">${fmtDate(s.date)}</span><button class="btn ghost small" data-act="evfRe" data-id="${esc(s.id)}" aria-label="Actualiser">↻</button></div>`;
    if(!E||!M)return`<section class="card stack evf" id="evfm-${esc(s.id)}">${head}<p class="hint" style="margin:0">Chargement des résultats et des autoévaluations…</p></section>`;
    if(E.err)return`<section class="card stack evf" id="evfm-${esc(s.id)}">${head}<p class="err" style="margin:0">${esc(E.err)}</p></section>`;
    const S=cxfS(s),N=E.N,aes=EVF.aes[E.oid]||{},J=[...new Set((S.poules||[]).flatMap(p=>p.joueurs))].filter(u=>!/^x_/.test(u));
    const nmU=u=>{const e=eleves.find(x=>x.id===u);return esc(nomUnique(rep[u]||(e?`N°${e.numero}`:nomDe(u,S.noms))))};
    const chips=(u,k,ae)=>{const pr=ae&&ae.prof&&+ae.prof[k]||0,el=ae&&+ae[k]||0;return`<div class="evf-ch" role="group" aria-label="${FN_AFL[k]}">${[1,2,3,4].map(d=>`<button class="evf-d${pr===d?" pr":""}${el===d?" el":""}${!pr&&el===d?" ret":""}" data-act="evfDeg" data-s="${esc(s.id)}" data-u="${u}" data-k="${k}" data-d="${d}" aria-pressed="${pr===d}" title="${el===d?"Autoévaluation de l'élève":""}">${d}</button>`).join("")}</div>`};
    const rows=J.map(u=>{const e=eleves.find(x=>x.id===u),ae=aes[u],st=fnStats(S,M,u),c=fnCalc(N,st,ae);return{u,o:e?e.numero:999,h:`<tr><th><button class="evf-n" data-act="evfPoule" data-s="${esc(s.id)}" data-u="${u}">${nmU(u)}</button></th><td>${st.j?`${fnN(c.x)}<small> · ${st.j} m.</small>`:"–"}</td><td>${chips(u,"afl1",ae)}<small>${fnN(c.a1)}/${fmtN(c.mx)}</small></td><td>${c.q2?`<small>QCM d'examen : ${c.a2==null?"à venir":fnN(c.a2)+"/"+fmtN(N.afl2.sur)}</small>`:`${chips(u,"afl2",ae)}<small>${fnN(c.a2)}/${fmtN(N.afl2.sur)}</small>`}</td><td>${chips(u,"afl3",ae)}<small>${fnN(c.a3)}/${fmtN(N.afl3.sur)}</small></td><td class="evf-tot"><b>${c.tot==null?"–":fnN(c.sur!==20&&c.sur20!=null?c.sur20:c.tot)}</b><small>/20</small></td></tr>`}}).sort((a,b)=>a.o-b.o);
    return`<section class="card stack evf" id="evfm-${esc(s.id)}">${head}
      <p class="hint" style="margin:0">Contour = autoévaluation de l'élève · plein = votre degré (il remplace celui de l'élève). Touchez un chiffre pour le retenir, retouchez-le pour l'enlever. Touchez un nom pour voir sa poule.</p>
      <div class="scroll"><table class="evf-t"><thead><tr><th>Élève</th><th>Points</th><th>AFL1</th><th>AFL2</th><th>AFL3</th><th>Note</th></tr></thead><tbody>${rows.map(r=>r.h).join("")||`<tr><td colspan="6" class="hint">Aucun joueur sur cette feuille.</td></tr>`}</tbody></table></div>
      <div class="row"><button class="btn small" data-act="evfCsv" data-id="${esc(s.id)}">⬇️ Exporter (CSV)</button><span class="hint">Vos degrés valent pour tout le cycle de cette activité.</span></div></section>`}).join("")}
async function evfDeg(sid,u,k,d){const E=EVF.note[sid];if(!E||!E.N)return;const aes=EVF.aes[E.oid]=EVF.aes[E.oid]||{},ae=aes[u]=aes[u]||{eleveUid:u},avant=clone(ae.prof||{});
  const cur=ae.prof&&+ae.prof[k]||0;ae.prof={...(ae.prof||{}),[k]:cur===d?null:d};rerenderKeep();
  try{await fb.setAutoeval(E.oid+"__"+u,{eleveUid:u,profId:me.uid,classeId:classe.id,outilId:E.oid,dossierId:E.did,prof:ae.prof})}catch(e){ae.prof=avant;rerenderKeep();toast(authMsg(e))}}
function evfPoule(sid,u){const s=CXF&&CXF.list.find(x=>x.id===sid),M=s&&CXF.M[sid];if(!s||!M)return;const S=cxfS(s),pi=S.poules.findIndex(p=>p.joueurs.includes(u));if(pi<0)return;
  const P=S.poules[pi],ar=arOf(S,M,pi),pl=planning(P.joueurs,fmTer(S,M,pi),ar),cl=classement(P.joueurs,pi,M,ar),rep=getReperes(classe.id),nm=x=>esc(nomUnique(rep[x]||nomDe(x,S.noms)));
  const E=EVF.note[sid],N=E&&E.N,ae=E&&(EVF.aes[E.oid]||{})[u],c=N?fnCalc(N,fnStats(S,M,u),ae):null;
  openModal(`<h3>${nm(u)} · ${esc(P.nom)}</h3><p class="hint" style="margin:0">${esc(s.titre||"Feuille de match")} · ${fmtDate(s.date)}</p>
  <div class="scroll"><table class="classt"><thead><tr><th>#</th><th>Joueur</th><th>V</th><th>N</th><th>D</th><th>Pts</th><th>Diff</th></tr></thead><tbody>${cl.map((r,i)=>`<tr${r.u===u?' class="evf-me"':""}><td>${i+1}</td><td>${nm(r.u)}</td><td>${r.v}</td><td>${r.n}</td><td>${r.d}</td><td>${r.pm}</td><td>${r.pm-r.pe>0?"+":""}${r.pm-r.pe}</td></tr>`).join("")}</tbody></table></div>
  <div class="stack" style="gap:4px">${pl.filter(x=>x.a===u||x.b===u).map(x=>{const o=x.a===u?x.b:x.a,sc=scoresOf(M,pi,u,o,x.leg);return`<div class="evf-mt${sc?(sc.sa>sc.sb?" v":sc.sa<sc.sb?" d":""):""}"><span>${x.leg?"Retour · ":""}contre ${nm(o)}</span><b>${sc?`${sc.sa} – ${sc.sb}`:"pas joué"}</b></div>`}).join("")}</div>
  ${c?`<div class="fn-tot"><span>Note</span><b>${c.tot==null?"–":fnN(c.tot)} / ${fmtN(c.sur)}</b>${c.sur!==20&&c.tot!=null?`<small>soit ${fnN(c.sur20)} / 20</small>`:""}</div>${fnGrilleHTML(N,c)}`:""}
  <div class="grid2"><button class="btn" data-mact="close">Fermer</button><button class="btn primary" data-act="evfOpenF" data-id="${esc(sid)}">Ouvrir la feuille</button></div>`,{type:"evf"})}
function evfCsv(sid){const s=CXF&&CXF.list.find(x=>x.id===sid),M=s&&CXF.M[sid],E=EVF.note[sid];if(!s||!M||!E||!E.N)return;const S=cxfS(s),N=E.N,aes=EVF.aes[E.oid]||{},rep=getReperes(classe.id);
  const L=[["N°","Nom","Matchs","Points","AFL1 degré","AFL1","AFL2 degré","AFL2","AFL3 degré","AFL3","Total","Sur 20"]];
  [...new Set(S.poules.flatMap(p=>p.joueurs))].filter(u=>!/^x_/.test(u)).forEach(u=>{const e=eleves.find(x=>x.id===u)||{},ae=aes[u],st=fnStats(S,M,u),c=fnCalc(N,st,ae),n=v=>v==null||!Number.isFinite(v)?"":String(Math.round(v*100)/100).replace(".",",");
    L.push([e.numero||"",rep[u]||"",st.j,n(c.x),c.d1.d||"",n(c.a1),c.q2?"QCM":c.d2.d||"",n(c.a2),c.d3.d||"",n(c.a3),n(c.tot),n(c.sur20)])});
  const csv="﻿"+L.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(";")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`Evaluation_${slug(classe.nom)}_${s.date||""}.csv`;document.body.appendChild(a);a.click();a.remove()}

/* --- Fiche expliquée (IA) : la fiche remplie par un élève fictif + flèches vers les explications, à projeter, imprimer ou ranger dans le cycle --- */
let FXE=null;
function fxModel(id){const x=(dossierItems||[]).find(y=>y.id===id&&y.t==="carnet");if(!x)return null;const m=x.M||(x.doc&&(x.doc.modele||x.doc.brouillon));return m?{x,M:normModele(m)}:null}
function fxCases(M){const out=[];(M.sections||[]).forEach(S=>(S.champs||[]).forEach(f=>{if(f.type==="resume")return;const c={id:S.id+"."+f.id,section:S.titre||"",label:String(f.label||f.titre||f.id).slice(0,80),type:f.type};
  if(Array.isArray(f.options)&&f.options.length)c.options=f.options.slice(0,8).map(o=>typeof o==="string"?o:(o&&(o.label||o.v))||"");if(Array.isArray(f.colonnes))c.colonnes=f.colonnes.slice(0,6).map(o=>typeof o==="string"?o:(o&&(o.label||o.titre))||"");out.push(c)}));return out.slice(0,70)}
function fxOpen(id){const m=fxModel(id);if(!m){toast("Carnet introuvable");return}const c=load("fx_"+id);FXE={id,titre:m.x.titre||m.M.titre,M:m.M,R:c&&c.R||null,busy:"",err:"",consignes:c&&c.consignes||"",url:""};
  openModal(vFx(),{type:"fx"});if(FXE.R)fxRender()}
function vFx(){const F=FXE;return`<h3>🖼️ Fiche expliquée · ${esc(F.titre)}</h3>
  <p class="hint" style="margin:0">L'IA remplit la fiche comme un élève et relie les cases importantes à une explication. Projetez-la, imprimez-la ou rangez-la dans les documents du cycle.</p>
  <label class="f">Ce que l'IA doit expliquer en priorité (facultatif)<textarea id="fx-cons" rows="2" placeholder="ex. insister sur le temps de passage et l'autoévaluation">${esc(F.consignes)}</textarea></label>
  <button class="btn primary" data-act="fxGen" ${F.busy?"disabled":""}>${F.R?"🔄 Refaire avec l'IA":"✨ Créer la fiche expliquée"}</button>
  ${F.busy?`<p class="hint" style="margin:0">⏳ ${esc(F.busy)}</p>`:""}${F.err?`<p class="err" style="margin:0">${esc(F.err)}</p>`:""}
  ${F.url?`<img class="fx-img" src="${F.url}" alt="Fiche remplie avec les explications">
  <div class="grid2"><button class="btn" data-act="fxPdf">🖨️ Imprimer / PDF</button><button class="btn" data-act="fxImg">🖼️ Enregistrer l'image</button></div>
  <button class="btn primary" data-act="fxDoc">📁 Ajouter aux documents du cycle</button>`:""}
  <div class="grid2"><button class="btn" data-mact="close">Fermer</button></div>`}
const fxRedraw=()=>{const sh=$("#sheet");if(sh&&modalCtx&&modalCtx.type==="fx"){const y=sh.scrollTop;sh.innerHTML=vFx();sh.scrollTop=y}};
async function fxGen(){const F=FXE;if(!F||F.busy)return;F.consignes=String(($("#fx-cons")||{}).value||"").trim();F.busy="L'IA remplit la fiche et rédige les explications…";F.err="";fxRedraw();
  try{const ia=await import("./ia.js?v=2026.12.07-13");const R=await ia.expliquerFiche({fiche:fxCases(F.M),consignes:F.consignes,cle:IAKEY});
    if(!R||typeof R!=="object"||!R.exemple)throw new Error("Réponse de l'IA incomplète : réessayez.");F.R=R;lsSet("fx_"+F.id,{R,consignes:F.consignes});F.busy="";fxRender()}
  catch(e){console.error(e);let m=String(e&&e.message||e);try{const ia=await import("./ia.js?v=2026.12.07-13");m=ia.iaMessage(e)}catch(x){}if(FXE===F){F.busy="";F.err=m;fxRedraw()}}}
function fxWrap(cx,t,w){const out=[];String(t||"").split(/\n/).forEach(par=>{let l="";par.split(/\s+/).forEach(m=>{const k=l?l+" "+m:m;if(cx.measureText(k).width>w&&l){out.push(l);l=m}else l=k});out.push(l)});return out}
function fxFit(cx,t,w){t=String(t||"");if(cx.measureText(t).width<=w)return t;while(t.length>1&&cx.measureText(t+"…").width>w)t=t.slice(0,-1);return t+"…"}
function fxDraw(M,R){const W=2339,H=1654,cv=document.createElement("canvas");cv.width=W;cv.height=H;const cx=cv.getContext("2d"),F="Barlow, Arial, sans-serif",AC="#e2561a",INK="#161a1d";
  cx.fillStyle="#fff";cx.fillRect(0,0,W,H);
  cx.fillStyle=AC;cx.fillRect(0,0,W,14);cx.fillStyle=INK;cx.font=`800 56px ${F}`;cx.fillText(fxFit(cx,R.titre||M.titre||"Fiche expliquée",W-120),60,92);
  cx.font=`500 30px ${F}`;cx.fillStyle="#555";cx.fillText(fxFit(cx,R.consigne||"",W-120),60,140);
  const SX=60,SW=1400,CX0=SX+SW+90,CW=W-CX0-50,TOP=185,BOT=H-50;
  const rows=[];(M.sections||[]).forEach(S=>{const ch=(S.champs||[]).filter(f=>f.type!=="resume");if(!ch.length)return;rows.push({h:1,t:S.titre||""});ch.forEach(f=>rows.push({id:S.id+"."+f.id,t:f.label||f.titre||f.id}))});
  const nc=rows.length>30?2:1,per=Math.ceil(rows.length/nc),rh=Math.max(30,Math.min(64,Math.floor((BOT-TOP)/Math.max(1,per)))),colW=(SW-(nc-1)*30)/nc,fs=Math.round(rh*.46);
  cx.strokeStyle="#cfd6dc";cx.lineWidth=3;cx.strokeRect(SX-14,TOP-14,SW+28,Math.min(BOT-TOP,per*rh)+28);
  const pos={};rows.forEach((r,i)=>{const c=Math.floor(i/per),x=SX+c*(colW+30),y=TOP+(i%per)*rh;
    if(r.h){cx.fillStyle="#f1f3f5";cx.fillRect(x,y+3,colW,rh-6);cx.fillStyle=AC;cx.font=`800 ${fs+2}px ${F}`;cx.fillText(fxFit(cx,String(r.t).toUpperCase(),colW-20),x+12,y+rh/2+fs*.36);return}
    const lw=colW*.46,bx=x+lw+10,bw=colW-lw-10;cx.fillStyle=INK;cx.font=`600 ${fs}px ${F}`;cx.fillText(fxFit(cx,r.t,lw-10),x+8,y+rh/2+fs*.36);
    cx.strokeStyle="#9aa5ae";cx.lineWidth=2;cx.strokeRect(bx,y+5,bw,rh-10);const v=(R.exemple||{})[r.id];
    if(v!=null&&v!==""){cx.fillStyle="#1f4fd8";cx.font=`italic 600 ${fs}px "Comic Sans MS","Segoe Print",${F}`;cx.fillText(fxFit(cx,String(v),bw-20),bx+10,y+rh/2+fs*.36)}
    pos[r.id]={x:bx,y:y+5,w:bw,h:rh-10}});
  const B=(R.bulles||[]).filter(b=>b&&pos[b.id]&&b.texte).slice(0,8).sort((a,b)=>pos[a.id].y-pos[b.id].y);
  cx.font=`500 28px ${F}`;const lh=36,items=B.map(b=>{const L=fxWrap(cx,b.texte,CW-90).slice(0,5);return{b,L,h:L.length*lh+34,y:0}});
  const gap=18,tot=items.reduce((s,i)=>s+i.h,0)+gap*Math.max(0,items.length-1),avail=BOT-TOP;
  let y=TOP;items.forEach(it=>{const p=pos[it.b.id],want=p.y+p.h/2-it.h/2;it.y=Math.max(y,want);y=it.y+it.h+gap});
  let over=(items.length?items[items.length-1].y+items[items.length-1].h:0)-BOT;for(let i=items.length-1;i>=0&&over>0;i--){const lim=i?items[i-1].y+items[i-1].h+gap:TOP,mv=Math.min(over,items[i].y-lim);items[i].y-=mv;over-=mv;if(i<items.length-1&&items[i+1].y<items[i].y+items[i].h+gap)items[i+1].y=items[i].y+items[i].h+gap}
  if(tot>avail){const k=avail/tot;let yy=TOP;items.forEach(it=>{it.y=yy;yy+=it.h*k+gap*k})}
  items.forEach((it,n)=>{const p=pos[it.b.id],ax=p.x+p.w,ay=p.y+p.h/2,bx=CX0,by=it.y+Math.min(it.h,46)/2+4;
    cx.strokeStyle=AC;cx.lineWidth=5;cx.strokeRect(p.x-3,p.y-3,p.w+6,p.h+6);
    cx.beginPath();cx.moveTo(bx,by);cx.bezierCurveTo(bx-60,by,ax+60,ay,ax+8,ay);cx.stroke();
    const ang=Math.atan2(0,1);cx.fillStyle=AC;cx.beginPath();cx.moveTo(ax+6,ay);cx.lineTo(ax+30,ay-12);cx.lineTo(ax+30,ay+12);cx.closePath();cx.fill();
    cx.fillStyle="#fff4ec";cx.strokeStyle=AC;cx.lineWidth=3;const r=16,x=CX0,w=CW,h=it.h,yy=it.y;cx.beginPath();cx.moveTo(x+r,yy);cx.arcTo(x+w,yy,x+w,yy+h,r);cx.arcTo(x+w,yy+h,x,yy+h,r);cx.arcTo(x,yy+h,x,yy,r);cx.arcTo(x,yy,x+w,yy,r);cx.closePath();cx.fill();cx.stroke();
    cx.fillStyle=AC;cx.beginPath();cx.arc(x+34,yy+34,22,0,Math.PI*2);cx.fill();cx.fillStyle="#fff";cx.font=`800 26px ${F}`;cx.textAlign="center";cx.fillText(String(n+1),x+34,yy+43);cx.textAlign="left";
    cx.fillStyle=INK;cx.font=`500 28px ${F}`;it.L.forEach((l,k)=>cx.fillText(l,x+70,yy+44+k*lh))});
  return cv}
async function fxRender(){const F=FXE;if(!F||!F.R)return;try{await document.fonts.ready}catch(e){}const cv=fxDraw(F.M,F.R);F.cv=cv;F.url=cv.toDataURL("image/jpeg",.9);fxRedraw()}
function fxPdfBlob(jpg,w,h){const PW=841.89,PH=595.28,k=Math.min((PW-40)/w,(PH-40)/h),iw=w*k,ih=h*k,ix=(PW-iw)/2,iy=(PH-ih)/2,enc=new TextEncoder(),chunks=[],offs=[];let n=0;
  const push=x=>{const b=typeof x==="string"?enc.encode(x):x;chunks.push(b);n+=b.length};const obj=(i,body,stream)=>{offs[i]=n;push(`${i} 0 obj\n${body}\n`);if(stream){push("stream\n");push(stream);push("\nendstream\n")}push("endobj\n")};
  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n".replace(/[^\x00-\x7f]/g,"x"));const content=`q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${ix.toFixed(2)} ${iy.toFixed(2)} cm /Im1 Do Q`;
  obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4,`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`,jpg);obj(5,`<< /Length ${content.length} >>`,enc.encode(content));
  const xr=n;push(`xref\n0 6\n0000000000 65535 f \n${[1,2,3,4,5].map(i=>String(offs[i]).padStart(10,"0")+" 00000 n \n").join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);return new Blob(chunks,{type:"application/pdf"})}
const fxJpg=()=>new Promise((ok,ko)=>FXE.cv.toBlob(b=>b?b.arrayBuffer().then(a=>ok(new Uint8Array(a))):ko(new Error("image")),"image/jpeg",.9));
async function fxPdf(){if(!FXE||!FXE.cv)return;try{const b=fxPdfBlob(await fxJpg(),FXE.cv.width,FXE.cv.height),u=URL.createObjectURL(b),nom=`Fiche expliquee - ${slug(FXE.titre)}.pdf`;
  const f=new File([b],nom,{type:"application/pdf"});if(navigator.canShare&&navigator.canShare({files:[f]})&&tactile()){try{await navigator.share({files:[f],title:nom});return}catch(e){if(e&&e.name==="AbortError")return}}
  const w=window.open(u,"_blank");if(!w){const a=document.createElement("a");a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove()}}catch(e){toast("PDF impossible : "+(e.message||e))}}
function fxImg(){if(!FXE||!FXE.url)return;const a=document.createElement("a");a.href=FXE.url;a.download=`Fiche expliquee - ${slug(FXE.titre)}.jpg`;document.body.appendChild(a);a.click();a.remove()}
async function fxDoc(){if(!FXE||!FXE.cv||!dossier)return;const F=FXE;F.busy="Ajout aux documents du cycle…";fxRedraw();
  try{const ordre=(fiches||[]).reduce((m,f)=>Math.max(m,f.ordre||0),0)+1;const id=await fb.addFiche({profId:me.uid,activite:dossier.id,titre:("Fiche expliquée · "+F.titre).slice(0,80),type:"images",ordre},[{mime:"image/jpeg",data:canvasJpeg(F.cv)}]);
    await dosItems([...(dossier.items||[]),{t:"fiche",id}]);F.busy="";toast("📁 Ajoutée aux documents du cycle");closeModal();openDossierEd(dossier.id)}
  catch(e){console.error(e);F.busy="";F.err=authMsg(e);fxRedraw()}}

/* --- Actions des nouveautés 2026.12.05-5 --- */
document.addEventListener("click",e=>{
  if(ueOn()&&!e.target.closest("#modal")){const b0=e.target.closest("[data-act],[data-fm2],[data-fm],[data-fn],a,select");if(b0&&!(b0.dataset.act==="ueExit"||b0.dataset.fm2==="score")){e.preventDefault();e.stopPropagation();return}}
  const b=e.target.closest&&e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act,H={
    pzOn:()=>pzAsk(),pzGo:()=>{const m=($("#pz-msg")||{}).value;closeModal();pzSet(true,m)},pzOff:()=>pzSet(false),noteTog:()=>noteTog(),
    ueGo:()=>ueStartAsk(),ueStart:()=>ueStart(),ueExit:()=>ueExitAsk(),ueExitOk:()=>{const v=String(($("#ue-x")||{}).value||"");if(UE&&v===UE.code)ueExit();else{const er=$("#ue-err");if(er)er.textContent="Code incorrect."}},
    ueOpen:()=>{const s=CXF&&CXF.list.find(x=>x.id===b.dataset.id);if(!s)return;cxfStop();const cid=classe.id;openFeuille(s.id,()=>openClasse(cid).then(()=>openCorrTab())).then(()=>{if(FE&&FE.S&&FE.S.id===s.id)ueStartAsk()})},
    evfmSet:()=>evfmSet(b.dataset.id),evfRe:()=>{const s=CXF&&CXF.list.find(x=>x.id===b.dataset.id);if(s){EVF.load[s.id]=false;evfLoad(s,true)}},evfDeg:()=>evfDeg(b.dataset.s,b.dataset.u,b.dataset.k,+b.dataset.d),evfPoule:()=>evfPoule(b.dataset.s,b.dataset.u),evfCsv:()=>evfCsv(b.dataset.id),evfOpenF:()=>{closeModal();const cid=classe.id;cxfStop();openFeuille(b.dataset.id,()=>openClasse(cid).then(()=>openCorrTab()))},
    fxOpen:()=>fxOpen(b.dataset.id),fxGen:()=>fxGen(),fxPdf:()=>fxPdf(),fxImg:()=>fxImg(),fxDoc:()=>fxDoc()}[a];
  if(!H)return;e.preventDefault();e.stopPropagation();H()},true);

/* ====================================================================
   2026.12.07-8 : bandeau observateur + écran toujours allumé pendant le chrono
   ==================================================================== */
/* --- Bandeau « … t'a choisi en tant qu'observateur » : en direct, impossible à fermer tant que la mission n'est pas remplie --- */
/* (OBS_W, OBS_L, WL… déclarées en haut du fichier : 2026.12.07-9) */
const obsDoneK=id=>"obsDone:"+id;
function obsWatch(){if(!me||me.role!=="eleve"||me.apercu||VUE||!fb.watchCoachings){if(OBS_W){try{OBS_W()}catch(e){}OBS_W=null;OBS_WK="";OBS_L=[]}return}
  if(OBS_W&&OBS_WK===me.uid)return;if(OBS_W){try{OBS_W()}catch(e){}}OBS_WK=me.uid;
  OBS_W=fb.watchCoachings(me.uid,list=>{const avant=new Set(OBS_L.map(x=>x.id));OBS_L=list;
    list.forEach(c=>{const j=coachings.findIndex(x=>x.id===c.id);if(j<0)coachings.push(c);else coachings[j]=c});
    coachings=coachings.filter(x=>list.some(c=>c.id===x.id));
    if(list.some(c=>!avant.has(c.id)&&obsActif(c))&&navigator.vibrate)try{navigator.vibrate([200,100,200])}catch(e){}
    obsBand();if(["acts","enclasse","home"].includes(route.name))rerenderKeep()})}
function obsActif(c){if(!c||c.date&&c.date!==today())return false;try{if(localStorage.getItem(obsDoneK(c.id)))return false}catch(e){}return true}
/* Mission remplie : le temps d'arrivée (s'il existe) ou toutes les cases de l'observateur sont remplies, ou la page est validée */
function obsMissionFaite(M,s){if(!M||!M.sections||!s)return false;if(s.valide)return true;const P=coachPaths(M);if(!P.length)return false;
  const plein=p=>{const v=gVal(s,p);if(Array.isArray(v))return v.length>0&&v.every(r=>!r||Object.values(r).some(x=>String(x??"").trim()));return String(v??"").trim()!==""};
  const fin=P.filter(p=>{const f=gField(M,p);return f&&f.type==="temps"&&obsFinal(f)});return(fin.length?fin:P).every(plein)}
function obsBand(){obsWatch();
  if(route.name==="coach"&&COACH&&coachCtx&&MOD){const s=curS();if(s&&obsMissionFaite(MOD,s))try{localStorage.setItem(obsDoneK(coachCtx.id),"1")}catch(e){}}
  let b=document.getElementById("obs-band");
  const L=me&&me.role==="eleve"&&!VUE?OBS_L.filter(c=>obsActif(c)&&!(route.name==="coach"&&coachCtx&&coachCtx.id===c.id)):[];
  if(!L.length){if(b)b.remove();return}
  if(!b){b=document.createElement("div");b.id="obs-band";b.className="obs-band";b.setAttribute("role","alert");document.body.prepend(b)}
  const h=L.map(c=>`<div class="obs-band-r"><span>👀 <b>${esc(nomL(c.eleveLogin)||"Un camarade")}</b> t'a choisi en tant qu'observateur</span><button class="btn small" data-obsgo="${esc(c.id)}">Observer →</button></div>`).join("");
  if(b.innerHTML!==h)b.innerHTML=h}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-obsgo]");if(!t)return;e.preventDefault();e.stopPropagation();
  const id=t.dataset.obsgo;if(!coachings.some(x=>x.id===id)){const c=OBS_L.find(x=>x.id===id);if(c)coachings.push(c)}openCoach(id)},true);
/* --- Écran toujours allumé (verrouillage automatique du téléphone désactivé) tant que le chrono de l'observateur tourne --- */
async function wlSync(force){const want=!!(chrono&&chrono.run&&document.visibilityState==="visible"&&["coach","carnet"].includes(route.name)&&("wakeLock" in navigator));
  if(want&&(!WL||WL.released)&&(!WL_REQ||force)){WL_REQ=true;try{WL=await navigator.wakeLock.request("screen");WL.addEventListener("release",()=>{WL=null})}catch(e){WL=null}WL_REQ=false}
  else if(!want&&WL){try{await WL.release()}catch(e){}WL=null}}
document.addEventListener("visibilitychange",()=>wlSync());
setInterval(()=>{if(chrono&&chrono.run)wlSync()},10000);
