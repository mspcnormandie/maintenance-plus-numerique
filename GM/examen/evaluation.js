'use strict';
/* L'adresse de l'appli est réglée une seule fois, dans le fichier config.js à la racine du dépôt. */
const CONFIG={endpoint:(window.GM_CONFIG||{}).endpoint||'',code:'GM-EX',classes:['2MPIA1','2MPIA2','1MSPC1','1MSPC2','TMSPC1','TMSPC2'],successThreshold:10};
const SECTIONS=["Métiers et formes de maintenance", "Fiabilité et défaillances", "Documentation et contrats", "Temps, coûts et GMAO", "Robotique et maintenance connectée", "Cybersécurité et réseaux industriels", "Qualité", "Cycle de vie et réglementation", "Prévention des risques et PRAP", "Habilitation électrique"];
/* Les questions viennent de l'appli : les bonnes réponses ne sont jamais dans cette page. Correction après la remise. */
const main=document.getElementById('main'), KEY='maintenance_plus_examen_v1';
let state=null, reportState=null, N=0;
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const btn=(txt,fn,cls='')=>{let b=el('button',txt,'btn '+cls);b.type='button';b.onclick=fn;return b};
const p=(str,cls)=>el('p',str,cls);
function api(data){if(!CONFIG.endpoint)return Promise.reject(new Error('L’examen n’est pas encore relié à l’appli (fichier config.js).'));return fetch(CONFIG.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data)}).then(r=>{if(!r.ok)throw new Error('Problème de réseau ('+r.status+'). Réessaie.');return r.json()}).then(r=>{if(!r.ok)throw new Error(r.erreur||'Erreur inconnue.');return r})}
function safeRead(){try{const x=JSON.parse(sessionStorage.getItem(KEY));if(!x||!x.person||!x.tentative||!Array.isArray(x.questions)||x.answers.length!==x.questions.length)return null;return x}catch{return null}}
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function clear(){try{sessionStorage.removeItem(KEY)}catch{}}
const sectionOf=q=>(Number(q.mission)||1)-1;
function nextFocus(heading){heading.tabIndex=-1;requestAnimationFrame(()=>{heading.focus({preventScroll:true});window.scrollTo(0,0)})}
function home(){
 main.replaceChildren(el('h1','Examen du guide de la maintenance'),p('100 questions en 10 thèmes. Tu peux revenir sur tes réponses avant de remettre l’évaluation. Les corrections apparaissent après la remise.'),p('Connecte-toi : ta note sera enregistrée dans ton espace élève et chez ton professeur. Tu ne peux la remettre qu’une seule fois.','muted'));
 const draft=safeRead();
 if(draft){
  const row=el('div',undefined,'actions');
  row.append(btn('Reprendre mon évaluation ('+draft.person.prenom+' '+draft.person.nom+')',()=>{state=draft;N=state.questions.length;question()}),btn('Effacer la tentative',()=>{if(confirm('Effacer cette tentative ? Tes réponses seront perdues.')){clear();home()}},'secondary'));main.append(row);return
 }
 const form=el('form'),fields=el('div',undefined,'fields');
 const mk=(label,input,id)=>{const box=el('div'),lab=el('label',label);lab.htmlFor=id;input.id=id;box.append(lab,input);fields.append(box)};
 const groupe=el('select');groupe.append(el('option','— Choisis ton groupe —'));groupe.options[0].value='';for(const c of CONFIG.classes)groupe.append(el('option',c));
 const nom=el('select');nom.disabled=true;nom.append(el('option','— Choisis d’abord ton groupe —'));nom.options[0].value='';
 const date=el('input');date.placeholder='jj/mm/aaaa';date.inputMode='numeric';date.autocomplete='off';
 mk('Groupe',groupe,'groupe');mk('Nom',nom,'nom');mk('Date de naissance',date,'date');
 const sb=el('button','COMMENCER L’ÉVALUATION','btn');sb.type='submit';const info=p('','muted');form.append(fields,sb,info);
 let eleves=[];
 groupe.onchange=()=>{nom.replaceChildren(el('option','Chargement…'));nom.disabled=true;eleves=[];if(!groupe.value){nom.replaceChildren(el('option','— Choisis d’abord ton groupe —'));return}
  api({action:'eleves',groupe:groupe.value}).then(r=>{eleves=r.eleves;nom.replaceChildren(el('option',eleves.length?'— Choisis ton nom —':'Aucun élève dans ce groupe'));nom.options[0].value='';eleves.forEach((e,i)=>{const o=el('option',e.nom+' '+e.prenom);o.value=String(i);nom.append(o)});nom.disabled=!eleves.length}).catch(err=>{nom.replaceChildren(el('option','—'));info.textContent='⚠️ '+err.message})};
 form.onsubmit=e=>{e.preventDefault();const pe=eleves[nom.value];if(!groupe.value||!pe||!date.value.trim()){info.textContent='Choisis ton groupe, ton nom et écris ta date de naissance.';return}
  sb.disabled=true;info.textContent='Connexion…';
  api({action:'demarrer',code:CONFIG.code,groupe:groupe.value,nom:pe.nom,prenom:pe.prenom,date:date.value.trim()}).then(r=>{
   N=r.questions.length;state={person:{nom:r.nom,prenom:r.prenom,classe:groupe.value},tentative:r.tentative,questions:r.questions,answers:Array(N).fill(null),index:0,start:new Date().toISOString()};save();question()
  }).catch(err=>{sb.disabled=false;info.textContent='⚠️ '+err.message})};
 main.append(form)
}
function goto(i){state.index=Math.max(0,Math.min(N-1,i));save();question()}
function answered(){return state.answers.filter(x=>x!==null).length}
function firstOf(sec){const k=state.questions.findIndex(q=>sectionOf(q)===sec);return k<0?0:k}
function question(){
 const i=state.index,q=state.questions[i],sec=sectionOf(q);
 const head=el('h1',q.prompt),progress=el('progress');progress.max=N;progress.value=answered();progress.setAttribute('aria-label','Questions répondues');
 const top=el('div',undefined,'topline');top.append(el('span',SECTIONS[sec]||'','eyebrow'),el('span',`Question ${i+1} / ${N}`,'number'));
 const progressline=el('div',undefined,'progressline'), count=el('span',`${answered()} / ${N} réponses enregistrées`);count.id='answer-count';progressline.append(count,el('span',`Thème ${sec+1} sur ${SECTIONS.length}`));
 const sections=el('nav',undefined,'sections');sections.setAttribute('aria-label','Aller à un thème');
 SECTIONS.forEach((name,j)=>{const b=el('button',`T${j+1}`,'section');b.type='button';b.title=name;b.setAttribute('aria-label',`Thème ${j+1} : ${name}`);if(sec===j)b.setAttribute('aria-current','true');b.onclick=()=>goto(firstOf(j));sections.append(b)});
 const group=el('div',undefined,'choices');group.setAttribute('aria-label','Choix de réponse');
 const status=p('','qstatus muted');status.id='qstatus';status.setAttribute('aria-live','polite');
 const sync=()=>{count.textContent=`${answered()} / ${N} réponses enregistrées`;progress.value=answered();status.textContent=state.answers[i]===null?'Aucune réponse enregistrée.':'Choix enregistré. Tu peux le modifier avant la remise.';for(const b of group.children)b.setAttribute('aria-pressed',String(Number(b.dataset.value)===state.answers[i]))};
 q.options.forEach((opt,j)=>{const b=el('button',undefined,'choice');b.type='button';b.dataset.value=j;b.append(el('span',String.fromCharCode(65+j)+'.'),document.createTextNode(opt));b.onclick=()=>{state.answers[i]=j;save();sync()};group.append(b)});
 const grid=el('div',undefined,'qgrid'),medias=el('div');grid.append(group);
 const media=(src,alt)=>{const img=el('img',undefined,'qimg');img.src=src;img.alt=alt;img.style.marginBottom='8px';const a=el('a');a.href=src;a.target='_blank';a.rel='noopener';a.append(img);medias.append(a)};
 if(q.reference)media(q.reference,'Document à lire pour répondre.');if(q.illustration)media(q.illustration,q.alt||'');
 if(medias.children.length)grid.append(medias);else grid.style.gridTemplateColumns='1fr';
 const actions=el('div',undefined,'actions'), previous=btn('← Précédent',()=>goto(i-1),'secondary');previous.disabled=i===0;actions.append(previous);
 if('speechSynthesis' in window)actions.append(btn('Lire la question',()=>{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(q.prompt+' '+q.options.map((v,j)=>'Réponse '+String.fromCharCode(65+j)+' : '+v).join('. '));u.lang='fr-FR';speechSynthesis.speak(u)},'secondary'));
 if(i<N-1)actions.append(btn('Suivant →',()=>goto(i+1),'next'));
 else actions.append(btn('REMETTRE ET VOIR LE BILAN',submit,'next'));
 main.replaceChildren(top,progressline,progress,sections,head,grid,status,actions);sync();nextFocus(head);
}
function submit(e){
 const missing=state.answers.indexOf(null);
 if(missing>=0){const n=N-answered();goto(missing);document.getElementById('qstatus').textContent=`Il reste ${n} question${n>1?'s':''} sans réponse. Voici la première.`;return}
 if(!confirm('Remettre cette évaluation ? Tu ne pourras plus modifier tes réponses.'))return;
 const b=e&&e.currentTarget;if(b){b.disabled=true;b.textContent='Envoi…'}
 api({action:'remettre',tentative:state.tentative,choix:state.answers}).then(r=>{
  const rows=state.questions.map((q,i)=>({q,choice:state.answers[i],correct:r.corrections[i].correct,why:r.corrections[i].why,ok:r.corrections[i].bon}));
  const scores=SECTIONS.map((_,j)=>rows.filter(x=>sectionOf(x.q)===j&&x.ok).length), totals=SECTIONS.map((_,j)=>rows.filter(x=>sectionOf(x.q)===j).length);
  reportState={person:state.person,rows,scores,totals,total:r.bilan?r.bilan.bonnes:scores.reduce((a,c)=>a+c,0),note:r.bilan?r.bilan.note:null,saved:!!r.bilan,date:new Date().toISOString()};state=null;clear();report()
 }).catch(err=>{if(b){b.disabled=false;b.textContent='REMETTRE ET VOIR LE BILAN'}const s=document.getElementById('qstatus');s.textContent='⚠️ '+err.message+' Tes réponses sont gardées : réessaie.'})
}
const csvSafe=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
function exportCSV(r){
 const header=['évaluation','date','nom','prénom','classe','score /100','note /20','thème','question','réponse','bonne réponse','juste'];
 const data=r.rows.map(({q,choice,correct,ok})=>['Examen guide de la maintenance',r.date,r.person.nom,r.person.prenom,r.person.classe,r.total,String(r.note??r.total/5).replace('.',','),SECTIONS[sectionOf(q)],q.prompt,q.options[choice],q.options[correct],ok?'oui':'non']);
 const file=new Blob(['﻿'+[header,...data].map(line=>line.map(csvSafe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(file),a=el('a');a.href=url;a.download='maintenance_plus_examen.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function report(){
 const r=reportState,head=el('h1','Bilan de l’évaluation'),note=r.note??Math.round(r.total/N*20*100)/100,score=el('p',`${note.toLocaleString('fr-FR')} / 20`,'note'), grid=el('div',undefined,'scoregrid');
 main.replaceChildren(head,p(`${r.person.prenom} ${r.person.nom} · ${r.person.classe}`),score,p(`${r.total} bonnes réponses sur ${N}.`),p(r.saved?'✅ Ta note est enregistrée : tu la retrouves dans ton espace élève et chez ton professeur.':'⚠️ La note n’a pas pu être enregistrée. Exporte le CSV et montre-le à ton professeur.','muted'));
 SECTIONS.forEach((name,j)=>{const card=el('div',undefined,'scorecard');card.append(el('span',name),el('strong',`${r.scores[j]} / ${r.totals[j]}`));grid.append(card)});main.append(grid);
 const actions=el('div',undefined,'actions');actions.append(btn('Exporter le CSV',()=>exportCSV(r)),btn('Imprimer le bilan',()=>window.print(),'secondary'),btn('Retour à l’accueil',()=>{if(confirm('Revenir à l’accueil ? Pense à exporter le bilan si tu veux le conserver.')){reportState=null;home()}},'secondary'));main.append(actions);
 const review=el('section');review.append(el('h2','Corrections','no-print'));
 SECTIONS.forEach((name,j)=>{
  const d=el('details'),list=el('ol');d.append(el('summary',`${name} : ${r.scores[j]} / ${r.totals[j]}`));
  for(const {q,choice,correct,why,ok} of r.rows.filter(x=>sectionOf(x.q)===j)){const li=el('li');li.append(el('strong',q.prompt),p(`Ta réponse : ${q.options[choice]}`,ok?'answer correct':'answer wrong'),p(`Bonne réponse : ${q.options[correct]}`,'answer correct'),p(why,'answer muted'));list.append(li)}
  d.append(list);review.append(d)
 });main.append(review);nextFocus(head)
}
home();
