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
const count=c=>{S.errors[c]=num(S.errors[c])+1};
function note(want,got){count(category(want,got))}
/* ordnet falsche Wörter den getippten an derselben Stelle zu */
function analyse(r){let i=0,j=0;while(i<r.a.length||j<r.b.length){const w=[],g=[];
 while(i<r.a.length&&!r.hit[i])w.push(r.a[i++]);while(j<r.b.length&&!r.used[j])g.push(r.b[j++]);
 for(let k=0;k<Math.max(w.length,g.length);k++)note(w[k],g[k]);i++;j++}}
const ranked=()=>Object.keys(CATS).map(c=>[c,Number(S.errors[c])||0]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
function analysis(){
 const r=ranked(),max=r.length?r[0][1]:1;
 view('Fehleranalyse',r.length?`<p class="mute">Gezählt werden Fehler aus allen Übungen, auch vom Papier.</p>${r.map(([c,n])=>`<div class="card"><b>${CATS[c][0]}</b> · ${n}<div class="meter"><i style="width:${n/max*100}%"></i></div>
  <button data-text="${CATS[c][1]}">Passender Text</button>${CATS[c][2]?`<button class="sec" data-game="${CATS[c][2]}">Regel-Spiel</button>`:''}</div>`).join('')}<button class="sec" id="clear">Zählung neu beginnen</button>`:'<div class="card">Noch keine Fehler gezählt. Mach ein Diktat.</div>',home);
 on('[data-text]',el=>detail(el.dataset.text));on('[data-game]',el=>game(el.dataset.game,analysis));
 if($('#clear'))$('#clear').onclick=()=>{S.errors={};save();analysis()};
}

/* ---------- 3. Regel-Spiele: [Satz mit ___, richtig, falsch, Erklärung] ---------- */
const GAMES={
das:['das oder dass?','Ersatzprobe: Passt „dieses“ oder „welches“, schreibt man das.',['das','dass'],[
 ['Ich hoffe, ___ du kommst.','dass'],['___ Buch liegt auf dem Tisch.','das'],['Er sagt, ___ er müde ist.','dass'],['Das Kind, ___ dort spielt, ist meine Schwester.','das'],['Es ist schön, ___ die Sonne scheint.','dass'],['Ich glaube, ___ war ein Fuchs.','das'],['Sie weiß, ___ wir warten.','dass'],['Das Fahrrad, ___ ich bekam, ist blau.','das'],['Pass auf, ___ du nicht fällst!','dass'],['Hast du ___ gesehen?','das'],['Wir freuen uns, ___ Ferien sind.','dass'],['___ macht großen Spaß.','das'],['Er merkt, ___ es spät ist.','dass'],['___ Pferd steht im Stall.','das'],['Ich wünsche mir, ___ du bleibst.','dass'],['Das Tor, ___ er schoss, war toll.','das'],['Sie ruft, ___ das Essen fertig ist.','dass'],['Wer hat ___ getan?','das'],['Wir hoffen, ___ es schneit.','dass'],['Ein Spiel, ___ alle mögen.','das'],['Denk daran, ___ du übst.','dass'],['Ist ___ dein Heft?','das']]],
gross:['groß oder klein?','Artikel, „beim“, „zum“, „etwas“ oder „nichts“ davor machen ein Wort oft zum Nomen.',null,[
 ['Beim ___ braucht man Ruhe.','Lesen','lesen'],['Ich will heute noch ___.','lesen','Lesen'],['Er erzählt etwas ___.','Neues','neues'],['Sie hat ein ___ Fahrrad.','neues','Neues'],['Das ___ macht mir Spaß.','Tanzen','tanzen'],['Wir gehen am ___ spazieren.','Abend','abend'],['Er kommt ___ spät heim.','abends','Abends'],['Heute ___ regnet es.','Morgen','morgen'],['Zum ___ gibt es Suppe.','Essen','essen'],['Es gibt nichts ___.','Besonderes','besonderes'],['Wir wollen gleich ___.','essen','Essen'],['Das ist ein ___ Tag.','schöner','Schöner'],['Vom vielen ___ bin ich müde.','Laufen','laufen'],['Wir können gut ___.','laufen','Laufen'],['Er hat viel ___ erlebt.','Schönes','schönes'],['Sie trägt eine ___ Jacke.','rote','Rote'],['Beim ___ lache ich oft.','Spielen','spielen'],['Am ___ frühstücken wir lange.','Sonntag','sonntag'],['Ich lese gern ___ im Bett.','abends','Abends'],['Gestern ___ war es kalt.','Nacht','nacht'],['Das laute ___ stört mich.','Singen','singen'],['Sie will mit mir ___.','singen','Singen']]],
sss:['ss oder ß?','Nach kurzem Vokal ss. Nach langem Vokal oder Doppellaut ß, wenn der s-Laut stimmlos ist.',null,[
 ['der Flu___','ss','ß'],['die Stra___e','ß','ss'],['wir mü___en','ss','ß'],['drau___en','ß','ss'],['das Wa___er','ss','ß'],['der Fu___','ß','ss'],['die Ta___e','ss','ß'],['wei___ wie Schnee','ß','ss'],['der Schlü___el','ss','ß'],['der Spa___','ß','ss'],['ein bi___chen','ss','ß'],['flei___ig','ß','ss'],['die Kla___e','ss','ß'],['der Gru___','ß','ss'],['sie la___en','ss','ß'],['die Fü___e','ß','ss'],['der Ku___','ss','ß'],['hei___en','ß','ss'],['die Nu___','ss','ß'],['gie___en','ß','ss'],['pa___en','ss','ß'],['der Strau___','ß','ss']]],
umlaut:['ä/e und äu/eu','Such ein verwandtes Wort mit a oder au. Gibt es eins, schreibst du ä oder äu.',null,[
 ['die H___nde','ä','e'],['die B___me','äu','eu'],['h___te','eu','äu'],['die M___se','äu','eu'],['die W___lder','ä','e'],['die F___er','eu','äu'],['er l___ft','äu','eu'],['die ___pfel','Ä','E'],['die L___te','eu','äu'],['das Geb___de','äu','eu'],['die K___lte','ä','e'],['die Z___hne','ä','e'],['die H___ser','äu','eu'],['n___n','eu','äu'],['die Bl___tter','ä','e'],['die Tr___me','äu','eu'],['das Feuerz___g','eu','äu'],['er f___hrt','ä','e'],['die Z___ne (am Garten)','äu','eu'],['die Fr___nde','eu','äu'],['die N___chte','ä','e']]],
dehn:['Dehnung','Manche Wörter musst du dir merken. Verlängern hilft beim h: die Rehe.',null,[
 ['der Za___n','h',''],['die Bl___me','u','uh'],['das B___t (zum Fahren)','oo','o'],['die St___le','üh','ü'],['das M___r (Ozean)','ee','e'],['die Fam___lie','i','ie'],['der Br___f','ie','i'],['die U___r','h',''],['der Sa___l','a','h'],['ich w___ne','oh','o'],['der T___ger','i','ie'],['wir sp___len','ie','i'],['der St___l (zum Sitzen)','uh','u'],['die Ba___n (Zug)','h',''],['der Schn___','ee','e'],['der Tig___r','e','eh'],['die W___se','ie','i'],['f___len (Gefühl)','üh','ü'],['der Z___ (Tiergarten)','oo','o'],['die Masch___ne','i','ie'],['der L___rer','eh','e'],['das Pa___r (zwei)','a','h']]],
doppel:['Doppelkonsonanten, ck, tz','Kurzer Vokal und du hörst danach nur einen Konsonanten? Dann wird er verdoppelt (statt kk: ck, statt zz: tz).',null,[
 ['die Ka___e (Tier)','tz','z'],['der Ha___en','k','ck'],['die Ja___e','ck','k'],['der So___er','mm','m'],['die Hei___ung','z','tz'],['das Be___','tt','t'],['wir ba___en','ck','k'],['die Schau___el','k','ck'],['der Pla___','tz','z'],['der Ba___ (zum Spielen)','ll','l'],['das Kreu___','z','tz'],['die So___e','nn','n'],['der Bä___er','ck','k'],['das Zi___er','mm','m'],['die Pfü___e','tz','z'],['der Schra___k','n','nn'],['die Bri___e','ll','l'],['der Zu___er','ck','k'],['das Hol___','z','tz'],['die Ta___e (Trinken)','ss','s'],['schwi___en','tz','z'],['die Ban___','k','ck']]]
};
/* falsch beantwortete Fragen kommen noch einmal; der Stern folgt am Ende */
function game(id,back,ok){
 const [title,rule,opts,all]=GAMES[id],list=shuffle(all).slice(0,8),total=list.length;let i=0,right=0,fixed=0;
 const show=()=>{const [q,sol,other]=list[i],choice=shuffle(opts||[sol,other]);
  view(title,`<p class="mute">${i+1} von ${list.length}${i>=total?' · Noch einmal':''} · ${rule}</p><div class="card big" style="font-size:28px">${esc(q)}</div>
  <div class="choices">${choice.map(c=>`<button data-c="${esc(c)}">${c===''?'nichts':esc(c)}</button>`).join('')}</div><div id="res"></div>`,back);
  on('[data-c]',el=>{const good=el.dataset.c===sol;if(good){if(i<total)right++;else{fixed++;S.fixed++}}else list.push(list[i]);
   app.querySelectorAll('[data-c]').forEach(b=>{b.disabled=true;if(b.dataset.c===sol)b.style.background='var(--ok)'});if(!good)el.style.background='var(--bad)';
   $('#res').innerHTML=`<p class="${good?'ok':'bad'}"><b>${good?'Richtig!':'Richtig ist: '+esc(q.replace('___',sol))}</b></p><button id="next">Weiter</button>`;
   $('#next').onclick=()=>{++i<list.length?show():(S.games++,finish({right,total,back,ok,fixed,key:'game:'+id}))}})};
 show();
}
function games(){view('Regel-Spiele',Object.entries(GAMES).map(([k,g])=>`<button class="row" data-g="${k}"><b>${g[0]}</b></button>`).join(''),home);on('[data-g]',el=>game(el.dataset.g,games))}

/* ---------- 4. Tagesplan ---------- */
function makePlan(){
 const left=daysLeft(),weak=ranked().find(([c])=>CATS[c][2]),ids=Object.keys(GAMES),gameId=weak?CATS[weak[0]][2]:ids[S.days.length%ids.length];
 const list=texts().filter(t=>Object.keys(t.words).length);
 /* eigene Texte zuerst, dann selten geübte, dann der Schwachpunkt */
 const score=t=>num(S.practised[t.id])*10-(S.custom.includes(t)?2:0)-(weak&&CATS[weak[0]][1]===t.id?1:0);
 const sorted=[...list].sort((a,b)=>score(a)-score(b)),t=sorted[0];
 const box=dueWords().length?[{type:'box'}]:[];
 let steps;
 if(left!==null&&left>=0&&left<=1)steps=Object.keys(S.box).length?[{type:'box',all:true}]:[{type:'game',id:gameId}];
 else if(left===2||left===3){const unseen=sorted.find(x=>!num(S.practised[x.id]))||t;steps=[{type:'paper',id:unseen.id,proof:true}]}
 else if(left>3&&left<=7)steps=[...box,{type:'run',id:t.id},{type:'paper',id:(sorted[1]||t).id}];
 else steps=[...box,{type:'game',id:gameId},{type:'words',id:t.id}];
 return{date:today(),steps,done:0};
}
function planView(){
 const valid=S.plan&&S.plan.date===today()&&S.plan.steps.every(s=>s.type==='box'||(s.type==='game'?GAMES[s.id]:texts().some(t=>t.id===s.id)));
 if(!valid){S.plan=makePlan();save()}
 const p=S.plan,title=id=>texts().find(t=>t.id===id).title;
 const name=s=>s.type==='box'?'📦 Fehlerkasten':s.type==='game'?'🎯 '+GAMES[s.id][0]:s.proof?'🏁 Generalprobe: '+title(s.id):({words:'⚡ Wörter einprägen',run:'🏃 Laufdiktat',paper:'📝 Diktat auf Papier'})[s.type]+': '+title(s.id);
 view('Heute üben',`${p.steps.map((s,i)=>`<div class="card">${i<p.done?'✅':i===p.done?'▶️':'⬜'} ${esc(name(s))}</div>`).join('')}
 ${p.done<p.steps.length?`<button id="go">${p.done?'Weiter':'Los geht’s'}</button>`:'<div class="card big">Für heute fertig! 🎉</div>'}`,home);
 const s=p.steps[p.done];if(!s)return;
 const t=texts().find(x=>x.id===s.id),advance=()=>{p.done++;save()};
 if(t)loadRecs(t);
 $('#go').onclick=()=>{
  if(s.type==='box'){const list=(s.all?Object.entries(S.box).map(([w,e])=>({w,...e})):dueWords()).slice(0,6);if(!list.length){advance();return planView()}return quiz('Fehlerkasten',list,planView,advance,true)}
  if(s.type==='game')return game(s.id,planView,advance);
  activity(s.type,t,planView,advance);
 };
}

/* ---------- 5. Abzeichen ---------- */
const BADGES=[
 ['first','🌱','Los geht’s','Erste Übung',()=>S.days.length>0],
 ['w1','🔥','Wochenziel','Einmal 4 Tage in einer Woche',()=>S.weeks.length>=1],
 ['w4','🌟','Dranbleiber','4 Wochenziele',()=>S.weeks.length>=4],
 ['fix','🛠️','Fehlerprofi','20 Fehler berichtigt',()=>S.fixed>=20],
 ['box','📦','Gelernt','10 Wörter aus dem Fehlerkasten gelernt',()=>S.learned>=10],
 ['clean','💯','Fehlerfrei','Eine ganze Runde ohne Fehler',()=>S.perfect>0],
 ['texts','📚','Vielleser','5 verschiedene Diktate geübt',()=>Object.keys(S.practised).length>=5]];
function checkBadges(){const neu=BADGES.filter(b=>!S.badges.includes(b[0])&&b[4]());if(!neu.length)return;neu.forEach(b=>S.badges.push(b[0]));save();toast('Neues Abzeichen: '+neu.map(b=>b[1]+' '+b[2]).join(' · '))}
function rewards(){view('Abzeichen',BADGES.map(b=>`<div class="card" style="${S.badges.includes(b[0])?'':'opacity:.45'}">${S.badges.includes(b[0])?b[1]:'🔒'} <b>${b[2]}</b><br><small>${b[3]}</small></div>`).join(''),home)}

save();profiles();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
