'use strict';
/* ---------- 1. Eigene Aufnahmen (IndexedDB, nur auf diesem Gerät) ---------- */
let recs={},player=new Audio(),recorder=null;
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('diktat-audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function store(mode,fn){const db=await idb();return new Promise((ok,no)=>{const tx=db.transaction('a',mode),q=fn(tx.objectStore('a'));tx.oncomplete=()=>{db.close();ok(q.result)};tx.onerror=tx.onabort=()=>{db.close();no(tx.error)}})}
async function loadRecs(t){for(const s of sentences(t.text)){const k=t.id+'|'+s;if(recs[s])continue;try{const b=await store('readonly',o=>o.get(k));if(b)recs[s]=URL.createObjectURL(b)}catch(e){}}}
function playRec(s){if(!recs[s])return false;speechSynthesisStop();player.src=recs[s];player.play().catch(()=>{});return true}
function stopRec(){player.pause();if(recorder&&recorder.state==='recording'){recorder.onstop=null;recorder.stop();recorder.stream.getTracks().forEach(x=>x.stop())}recorder=null}
function recordView(t,back){
 const list=sentences(t.text);
 const draw=()=>{view('Selbst einsprechen',`<p class="mute">Lies jeden Satz langsam vor, die Satzzeichen mit. Beim Diktat spielt die App dann deine Stimme. Die Aufnahmen bleiben nur auf diesem Gerät.</p>
  ${list.map((s,i)=>`<div class="card"><p>${esc(s)}</p><button data-rec="${i}">🎙️ ${recs[s]?'Neu aufnehmen':'Aufnehmen'}</button>${recs[s]?`<button class="sec" data-play="${i}">▶️</button><button class="sec" data-del="${i}" aria-label="Löschen">🗑️</button>`:''}</div>`).join('')}`,back);
  on('[data-play]',el=>playRec(list[el.dataset.play]));
  on('[data-del]',async el=>{const s=list[el.dataset.del];if(!confirm('Aufnahme löschen?'))return;await store('readwrite',o=>o.delete(t.id+'|'+s));delete recs[s];draw()});
  on('[data-rec]',async el=>{
   if(recorder){if(recorder.button===el)recorder.stop();return}
   const s=list[el.dataset.rec];player.pause();
   let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){alert('Das Mikrofon ist nicht verfügbar. Bitte den Zugriff erlauben.');return}
   if(!el.isConnected||recorder){stream.getTracks().forEach(x=>x.stop());return}
   const chunks=[],r=new MediaRecorder(stream);recorder=r;r.button=el;el.textContent='⏹️ Stopp';
   r.ondataavailable=e=>chunks.push(e.data);
   r.onstop=async()=>{stream.getTracks().forEach(x=>x.stop());recorder=null;const b=new Blob(chunks,{type:r.mimeType});
    try{await store('readwrite',o=>o.put(b,t.id+'|'+s));recs[s]=URL.createObjectURL(b)}catch(e){alert('Die Aufnahme konnte nicht gespeichert werden.')}if(el.isConnected)draw()};
   r.start();
  });
 };
 loadRecs(t).then(draw);
}

/* ---------- 2. Fehleranalyse ---------- */
const CATS={case:['Groß- und Kleinschreibung','n1','gross'],s:['s, ss, ß','s1','sss'],long:['Dehnung (h, ie, aa)','d1','dehn'],double:['Doppelkonsonanten, ck, tz','k1','doppel'],umlaut:['ä/e und äu/eu','a1','umlaut'],punct:['Satzzeichen','w1',null],other:['Sonstiges','m1',null]};
function category(want,got){
 if(!isWord(want||got))return'punct';
 if(!got)return'other';
 const a=want.toLowerCase(),b=got.toLowerCase(),same=f=>f(a)===f(b);
 if(a===b)return'case';
 if(same(x=>x.replace(/ß|ss/g,'s')))return's';
 if(same(x=>x.replace(/ck/g,'k').replace(/tz/g,'z').replace(/([b-df-hj-np-tv-z])\1/g,'$1')))return'double';
 if(same(x=>x.replace(/ie/g,'i').replace(/([aeiouäöü])h/g,'$1').replace(/([aeo])\1/g,'$1')))return'long';
 if(same(x=>x.replace(/äu/g,'eu').replace(/ä/g,'e')))return'umlaut';
 return'other';
}
function note(want,got){const c=category(want,got);S.errors[c]=(Number(S.errors[c])||0)+1}
/* ordnet falsche Wörter den getippten an derselben Stelle zu */
function analyse(r){let i=0,j=0;while(i<r.a.length||j<r.b.length){const w=[],g=[];
 while(i<r.a.length&&!r.hit[i])w.push(r.a[i++]);while(j<r.b.length&&!r.used[j])g.push(r.b[j++]);
 for(let k=0;k<Math.max(w.length,g.length);k++)note(w[k],g[k]);i++;j++}}
const ranked=()=>Object.keys(CATS).map(c=>[c,Number(S.errors[c])||0]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
function analysis(){
 const r=ranked(),max=r.length?r[0][1]:1;
 view('Fehleranalyse',r.length?`<p class="mute">Gezählt werden getippte Fehler. Beim Papierdiktat landen die Wörter nur im Fehlerkasten.</p>${r.map(([c,n])=>`<div class="card"><b>${CATS[c][0]}</b> · ${n}<div class="meter"><i style="width:${n/max*100}%"></i></div>
  <button data-text="${CATS[c][1]}">Passender Text</button>${CATS[c][2]?`<button class="sec" data-game="${CATS[c][2]}">Regel-Spiel</button>`:''}</div>`).join('')}<button class="sec" id="clear">Zählung neu beginnen</button>`:'<div class="card">Noch keine Fehler gezählt. Mach ein Diktat.</div>',home);
 on('[data-text]',el=>detail(el.dataset.text));on('[data-game]',el=>game(el.dataset.game,analysis));
 if($('#clear'))$('#clear').onclick=()=>{S.errors={};save();analysis()};
}

/* ---------- 3. Regel-Spiele: [Satz mit ___, richtig, falsch, Erklärung] ---------- */
const GAMES={
das:['das oder dass?','Ersatzprobe: Passt „dieses“ oder „welches“, schreibt man das.',['das','dass'],[
 ['Ich hoffe, ___ du kommst.','dass'],['___ Buch liegt auf dem Tisch.','das'],['Er sagt, ___ er müde ist.','dass'],['Das Kind, ___ dort spielt, ist meine Schwester.','das'],['Es ist schön, ___ die Sonne scheint.','dass'],['Ich glaube, ___ war ein Fuchs.','das'],['Sie weiß, ___ wir warten.','dass'],['Das Fahrrad, ___ ich bekam, ist blau.','das'],['Pass auf, ___ du nicht fällst!','dass'],['Hast du ___ gesehen?','das'],['Wir freuen uns, ___ Ferien sind.','dass'],['___ macht großen Spaß.','das']]],
gross:['groß oder klein?','Artikel, „beim“, „zum“, „etwas“ oder „nichts“ davor machen ein Wort oft zum Nomen.',null,[
 ['Beim ___ braucht man Ruhe.','Lesen','lesen'],['Ich will heute noch ___.','lesen','Lesen'],['Er erzählt etwas ___.','Neues','neues'],['Sie hat ein ___ Fahrrad.','neues','Neues'],['Das ___ macht mir Spaß.','Tanzen','tanzen'],['Wir gehen am ___ spazieren.','Abend','abend'],['Er kommt ___ spät heim.','abends','Abends'],['Heute ___ regnet es.','Morgen','morgen'],['Zum ___ gibt es Suppe.','Essen','essen'],['Es gibt nichts ___.','Besonderes','besonderes'],['Wir wollen gleich ___.','essen','Essen'],['Das ist ein ___ Tag.','schöner','Schöner']]],
sss:['ss oder ß?','Nach kurzem Vokal ss. Nach langem Vokal oder Doppellaut ß, wenn der s-Laut stimmlos ist.',null,[
 ['der Flu___','ss','ß'],['die Stra___e','ß','ss'],['wir mü___en','ss','ß'],['drau___en','ß','ss'],['das Wa___er','ss','ß'],['der Fu___','ß','ss'],['die Ta___e','ss','ß'],['wei___ wie Schnee','ß','ss'],['der Schlü___el','ss','ß'],['der Spa___','ß','ss'],['ein bi___chen','ss','ß'],['flei___ig','ß','ss']]],
umlaut:['ä/e und äu/eu','Such ein verwandtes Wort mit a oder au. Gibt es eins, schreibst du ä oder äu.',null,[
 ['die H___nde','ä','e'],['die B___me','äu','eu'],['h___te','eu','äu'],['die M___se','äu','eu'],['die W___lder','ä','e'],['die F___er','eu','äu'],['er l___ft','äu','eu'],['die ___pfel','Ä','E'],['die L___te','eu','äu'],['das Geb___de','äu','eu'],['die K___lte','ä','e']]],
dehn:['Dehnung','Manche Wörter musst du dir merken. Verlängern hilft beim h: die Rehe.',null,[
 ['der Za___n','h',''],['die Bl___me','u','uh'],['das B___t (zum Fahren)','oo','o'],['die St___le','üh','ü'],['das M___r (Ozean)','ee','e'],['die Fam___lie','i','ie'],['der Br___f','ie','i'],['die U___r','h',''],['der Sa___l','a','h'],['ich w___ne','oh','o'],['der T___ger','i','ie'],['wir sp___len','ie','i']]],
doppel:['Doppelkonsonanten, ck, tz','Nach kurzem Vokal folgen zwei Konsonanten: doppelt, ck oder tz.',null,[
 ['die Ka___e (Tier)','tz','z'],['der Ha___en','k','ck'],['die Ja___e','ck','k'],['der So___er','mm','m'],['die Hei___ung','z','tz'],['das Be___','tt','t'],['wir ba___en','ck','k'],['die Schau___el','k','ck'],['der Pla___','tz','z'],['der Ba___ (zum Spielen)','ll','l'],['das Kreu___','z','tz'],['die So___e','nn','n']]]
};
function game(id,back){
 const [title,rule,opts,all]=GAMES[id],list=shuffle(all).slice(0,8);let i=0,right=0;
 const show=()=>{const [q,sol,other]=list[i],choice=shuffle(opts||[sol,other]);
  view(title,`<p class="mute">${i+1} von ${list.length} · ${rule}</p><div class="card big" style="font-size:28px">${esc(q)}</div>
  <div class="choices">${choice.map(c=>`<button data-c="${esc(c)}">${c===''?'nichts':esc(c)}</button>`).join('')}</div><div id="res"></div>`,back);
  on('[data-c]',el=>{const ok=el.dataset.c===sol;if(ok)right++;app.querySelectorAll('[data-c]').forEach(b=>{b.disabled=true;if(b.dataset.c===sol)b.style.background='var(--ok)'});if(!ok)el.style.background='var(--bad)';
   $('#res').innerHTML=`<p class="${ok?'ok':'bad'}"><b>${ok?'Richtig!':'Richtig ist: '+esc(q.replace('___',sol))}</b></p><button id="next">Weiter</button>`;
   $('#next').onclick=()=>{++i<list.length?show():(S.games++,done(right,list.length,back))}})};
 show();
}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function games(){view('Regel-Spiele',Object.entries(GAMES).map(([k,g])=>`<button class="row" data-g="${k}"><b>${g[0]}</b></button>`).join(''),home);on('[data-g]',el=>game(el.dataset.g,games))}

/* ---------- 4. Tagesplan ---------- */
const daysLeft=()=>Math.round((new Date(S.examDate+'T00:00')-new Date(today()+'T00:00'))/864e5);
function makePlan(){
 const left=daysLeft(),weak=ranked().find(([c])=>CATS[c][2]),ids=Object.keys(GAMES);
 const count=id=>Number(S.practised[id])||0;
 const list=texts().filter(t=>Object.keys(t.words).length);
 /* eigene Texte zuerst, dann selten geübte, dann der Schwachpunkt */
 const t=[...list].sort((a,b)=>count(a.id)-count(b.id)||S.custom.includes(b)-S.custom.includes(a)||(b.id===(weak&&CATS[weak[0]][1]))-(a.id===(weak&&CATS[weak[0]][1])))[0];
 const steps=[];
 if(Object.keys(S.box).length)steps.push({type:'box'});
 steps.push({type:'game',id:weak?CATS[weak[0]][2]:ids[S.days.length%ids.length]});
 if(left>7)steps.push({type:'blitz',id:t.id},{type:'cloze',id:t.id});
 else if(left>2)steps.push({type:'cloze',id:t.id},{type:'type',id:t.id});
 else steps.push({type:'paper',id:t.id});
 return{date:today(),steps,done:0};
}
function planView(){
 const valid=S.plan&&S.plan.date===today()&&S.plan.steps.every(s=>s.type==='box'||(s.type==='game'?GAMES[s.id]:texts().some(t=>t.id===s.id)));
 if(!valid){S.plan=makePlan();save()}
 const p=S.plan,name=s=>s.type==='box'?'📦 Fehlerkasten':s.type==='game'?'🎯 '+GAMES[s.id][0]:({blitz:'⚡ Blitzwörter',cloze:'✏️ Lückentext',type:'🎧 Diktat tippen',paper:'📝 Diktat auf Papier'})[s.type]+': '+texts().find(t=>t.id===s.id).title;
 view('Heute üben',`${p.steps.map((s,i)=>`<div class="card">${i<p.done?'✅':i===p.done?'▶️':'⬜'} ${esc(name(s))}</div>`).join('')}
 ${p.done<p.steps.length?`<button id="go">${p.done?'Weiter':'Los geht’s'}</button>`:'<div class="card big">Für heute fertig! 🎉</div>'}`,home);
 const s=p.steps[p.done];if(!s)return;
 const t=texts().find(x=>x.id===s.id),advance=()=>{p.done++;save()};
 if(t)loadRecs(t);
 $('#go').onclick=()=>{
  if(s.type==='box'){const list=Object.entries(S.box).slice(0,6).map(([w,e])=>({w,...e}));if(!list.length){advance();return planView()}finishHook=advance;return blitz('Fehlerkasten',list,planView)}
  finishHook=advance;
  if(s.type==='game')return game(s.id,planView);
  ({blitz:()=>blitz(t.title,blitzList(t),planView),cloze:()=>cloze(t,planView),type:()=>typing(t,planView),paper:()=>paper(t,planView)})[s.type]();
 };
}

/* ---------- 5. Belohnungen ---------- */
function streak(){const d=new Date();const key=()=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 if(!S.days.includes(key()))d.setDate(d.getDate()-1);let n=0;while(S.days.includes(key())){n++;d.setDate(d.getDate()-1)}return n}
const PETS=[[0,'🥚','Ei'],[10,'🐣','Küken'],[30,'🐥','Flauschi'],[60,'🦉','Schlaue Eule'],[100,'🐉','Wörterdrache']];
const pet=()=>[...PETS].reverse().find(p=>S.stars>=p[0]);
const BADGES=[
 ['first','🌱','Los geht’s','Erste Übung',()=>S.days.length>0],
 ['s3','🔥','Dranbleiben','3 Tage in Folge',()=>streak()>=3],
 ['s7','🌟','Wochenheld','7 Tage in Folge',()=>streak()>=7],
 ['clean','💯','Fehlerfrei','Eine ganze Runde ohne Fehler',()=>S.perfect>0],
 ['games','🎯','Regelprofi','5 Regel-Spiele',()=>S.games>=5],
 ['texts','📚','Vielleser','5 verschiedene Diktate geübt',()=>Object.keys(S.practised).length>=5],
 ['stars','⭐','Sternensammler','50 Sterne',()=>S.stars>=50]];
function checkBadges(){const neu=BADGES.filter(b=>!S.badges.includes(b[0])&&b[4]());if(!neu.length)return;neu.forEach(b=>S.badges.push(b[0]));save();toast(neu.map(b=>b[1]+' '+b[2]).join(' · '))}
function toast(text){const d=document.createElement('div');d.className='toast';d.textContent='Neues Abzeichen: '+text;document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}
const THEMES={konfetti:['🎉','Konfetti',['🎉','⭐','✨','🎈']],fussball:['⚽','Fußball',['⚽','⚽','🥅','🏆']],pferd:['🐴','Pferde',['🐴','🥕','🏇','🎀']]};
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const set=(THEMES[S.theme]||THEMES.konfetti)[2];
 for(let i=0;i<28;i++){const d=document.createElement('span');d.className='fly';d.textContent=set[i%set.length];d.style.left=Math.random()*95+'vw';d.style.animationDelay=Math.random()*.7+'s';document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}}
function rewards(){
 const p=pet(),next=PETS.find(x=>x[0]>S.stars);
 view('Belohnungen',`<div class="card" style="text-align:center"><div style="font-size:80px">${p[1]}</div><b>${p[2]}</b><p class="mute">${next?'Noch '+(next[0]-S.stars)+' Sterne bis zur nächsten Verwandlung.':'Ganz ausgewachsen!'}</p><p>🔥 ${streak()} ${streak()===1?"Tag":"Tage"} in Folge</p></div>
 <h2>Mein Jubel</h2>${Object.entries(THEMES).map(([k,t])=>`<button class="${S.theme===k?'':'sec'}" data-th="${k}">${t[0]} ${t[1]}</button>`).join('')}
 <h2>Abzeichen</h2>${BADGES.map(b=>`<div class="card" style="${S.badges.includes(b[0])?'':'opacity:.45'}">${S.badges.includes(b[0])?b[1]:'🔒'} <b>${b[2]}</b><br><small>${b[3]}</small></div>`).join('')}`,home);
 on('[data-th]',el=>{S.theme=el.dataset.th;save();rewards();celebrate()});
}
save();home();checkBadges();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
