'use strict';
const KEY='diktat-state-v1', $=s=>document.querySelector(s), app=$('#app');
const fresh=()=>({examDate:'2027-01-11',stars:0,days:[],box:{},custom:[],punct:true,rate:0.9,voice:'',v:2,errors:{},practised:{},badges:[],theme:'konfetti',games:0,perfect:0,plan:null});
let finishHook=null;
let S=fresh();
try{const o=JSON.parse(localStorage.getItem(KEY))||{};if(o.days&&!o.v&&o.rate===0.8)delete o.rate;S=Object.assign(fresh(),o)}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Speichern nicht möglich. Ist der private Modus aktiv?')}$('#stars').textContent='⭐ '+S.stars}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const NOFIX='autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
const texts=()=>TEXTS.concat(S.custom);
const sentences=t=>(t.match(/[^.!?]+(?:[.!?]+[“"]?|$)/g)||[]).map(s=>s.trim()).filter(Boolean);
const tokens=s=>s.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu)||[];
const norm=t=>/^[„“”«»"]$/.test(t)?'"':/^[–—-]$/.test(t)?'-':t.normalize('NFC');
const isWord=t=>/[\p{L}\p{N}]/u.test(t);
function view(title,html,back){speechSynthesisStop();stopRec();$('#title').textContent=title;app.innerHTML=html;$('#back').style.visibility=back?'visible':'hidden';$('#back').onclick=back||null;window.scrollTo(0,0)}
function on(sel,fn){app.querySelectorAll(sel).forEach(el=>el.onclick=()=>fn(el))}
function reward(n){S.stars+=n;if(!S.days.includes(today()))S.days.push(today());save();checkBadges()}

/* Vorlesen */
function speechSynthesisStop(){if(window.speechSynthesis)speechSynthesis.cancel()}
if(window.speechSynthesis)speechSynthesis.getVoices();
/* Natürlich klingende Stimmen zuerst, Spaß- und Roboterstimmen zuletzt */
function voiceScore(v){const n=v.name+' '+v.voiceURI;let p=0;
 if(/premium|natural|neural/i.test(n))p+=40;if(/enhanced|erweitert|verbessert/i.test(n))p+=30;
 if(/google|siri/i.test(n))p+=20;if(/anna|petra|markus|viktor|helena|katja|conrad/i.test(n))p+=10;
 if(/eloquence|eddy|flo\b|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley/i.test(n))p-=50;
 if(/de[-_]DE/i.test(v.lang))p+=5;return p}
function germanVoices(){return window.speechSynthesis?speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang)).sort((a,b)=>voiceScore(b)-voiceScore(a)):[]}
function speak(text){
 if(!window.speechSynthesis){alert('Dieses Gerät kann nicht vorlesen. Lies den Satz bitte selbst vor.');return}
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=S.rate;
 const v=germanVoices(),pick=v.find(x=>x.voiceURI===S.voice)||v[0];
 if(pick)u.voice=pick;
 speechSynthesis.speak(u);
}
/* Diktieren, auf Wunsch mit Satzzeichen */
function dictate(s){
 if(playRec(s))return;
 if(!S.punct)return speak(s);
 const names={',':'Komma','.':'Punkt',':':'Doppelpunkt','?':'Fragezeichen','!':'Ausrufezeichen','„':'Anführungszeichen unten','“':'Anführungszeichen oben'};
 speak(s.replace(/[,.:?!„“]/g,c=>', '+names[c]+', '));
}

/* Fehlerkasten */
function addError(word,textId,sentence,tip){S.box[word]={textId,sentence,tip:tip||(S.box[word]||{}).tip||'',days:[],added:today()}}
function credit(word){const e=S.box[word];if(!e||e.added===today())return;if(!e.days.includes(today()))e.days.push(today());if(e.days.length>=3)delete S.box[word]}

/* Vergleich (längste gemeinsame Teilfolge) */
function compare(expected,typed){
 const a=tokens(expected),b=tokens(typed),A=a.map(norm),B=b.map(norm);
 const L=Array.from({length:a.length+1},()=>new Array(b.length+1).fill(0));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)L[i][j]=A[i]===B[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 const hit=new Array(a.length).fill(false),used=new Array(b.length).fill(false);
 for(let i=0,j=0;i<a.length&&j<b.length;){if(A[i]===B[j]){hit[i]=used[j]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
 return{a,b,hit,used,ok:hit.every(Boolean)&&used.every(Boolean)};
}
const join=(toks,cls)=>{let out='',open=false,prev='';toks.forEach((t,i)=>{const n=norm(t);let space=i>0;
 if(/^[,.:;!?]$/.test(t))space=false;
 if(n==='"'){if(open)space=false;open=!open}
 if(prev==='"'&&open)space=false;
 out+=(space?' ':'')+(cls[i]?'<span class="wrong">'+esc(t)+'</span>':esc(t));prev=n});return out};

/* Start */
function home(){
 finishHook=null;
 const left=Math.round((new Date(S.examDate+'T00:00')-new Date(today()+'T00:00'))/864e5),n=Object.keys(S.box).length;
 view('Diktat-Trainer',`
 <div class="card"><b>${left>1?'Noch '+left+' Tage bis zum Diktat':left===1?'Morgen ist das Diktat!':left===0?'Heute ist das Diktat. Viel Erfolg!':'Neuen Termin eintragen'}</b>
 <p class="mute">Übungstage: ${S.days.length} ${S.days.includes(today())?'· heute schon geübt ✔':''}</p></div>
 <button class="row hero" id="plan">▶️ <b>Heute üben</b><br><small>Dein Plan für etwa 10 Minuten</small></button>
 <button class="row" id="box">📦 <b>Fehlerkasten</b><br><small>${n?n+' Wörter warten':'Noch leer'}</small></button>
 <button class="row" id="games">🎯 <b>Regel-Spiele</b></button>
 <button class="row" id="ana">🔍 <b>Fehleranalyse</b></button>
 <button class="row" id="rew">${pet()[1]} <b>Belohnungen</b><br><small>🔥 ${streak()} ${streak()===1?"Tag":"Tage"} in Folge</small></button>
 <h2>Diktate</h2>${texts().map(t=>`<button class="row" data-t="${esc(t.id)}"><b>${esc(t.title)}</b><br><small>${esc(t.topic)}</small></button>`).join('')}
 <p><button class="sec" id="add">+ Eigener Text</button><button class="sec" id="set">Einstellungen</button></p>`);
 on('[data-t]',el=>detail(el.dataset.t));$('#plan').onclick=planView;$('#games').onclick=games;$('#ana').onclick=analysis;$('#rew').onclick=rewards;$('#box').onclick=box;$('#add').onclick=addText;$('#set').onclick=settings;
}
function detail(id){
 const t=texts().find(x=>x.id===id),words=Object.keys(t.words);
 finishHook=null;loadRecs(t);
 view(t.title,`<p class="mute">Am besten in dieser Reihenfolge, 10–15 Minuten am Tag.</p>
 <button class="row" data-m="read">1 · 👀 <b>Lesen und verstehen</b></button>
 ${words.length?'<button class="row" data-m="blitz">2 · ⚡ <b>Blitzwörter</b></button><button class="row" data-m="cloze">3 · ✏️ <b>Lückentext</b></button>':''}
 <button class="row" data-m="type">4 · 🎧 <b>Diktat tippen</b></button>
 <button class="row" data-m="paper">5 · 📝 <b>Diktat auf Papier</b></button>
 <button class="row" data-m="rec">🎙️ <b>Selbst einsprechen</b></button>
 ${S.custom.includes(t)?'<p><button class="sec" id="del">Text löschen</button></p>':''}`,home);
 const back=()=>detail(id);
 on('[data-m]',el=>({read:()=>read(t,back),blitz:()=>blitz(t.title,blitzList(t),back),rec:()=>recordView(t,back),
  cloze:()=>cloze(t,back),type:()=>typing(t,back),paper:()=>paper(t,back)}[el.dataset.m]()));
 if($('#del'))$('#del').onclick=()=>{if(confirm('Diesen Text löschen?')){S.custom=S.custom.filter(x=>x!==t);for(const w in S.box)if(S.box[w].textId===id)delete S.box[w];save();home()}};
}
const blitzList=t=>Object.keys(t.words).map(w=>({w,tip:t.words[w],textId:t.id,sentence:sentences(t.text).find(s=>tokens(s).includes(w))||''}));
function read(t,back){
 view('Lesen',`<div class="card">${esc(t.text)}</div><button id="say">🔊 Vorlesen</button>
 ${Object.keys(t.words).length?'<h2>Schwierige Wörter</h2>'+Object.entries(t.words).map(([w,tip])=>`<div class="card"><b>${esc(w)}</b><br><small>${esc(tip)}</small></div>`).join(''):''}`,back);
 $('#say').onclick=()=>{const l=sentences(t.text);if(!l.every(x=>recs[x]))return speak(t.text);let i=0;const n=()=>{if(i<l.length&&$('#say')){playRec(l[i++]);player.onended=n}else player.onended=null};n()};
}

/* Blitzwörter und Fehlerkasten */
function blitz(title,list,back){
 let i=0,right=0;list=[...list].sort(()=>Math.random()-.5);
 const show=()=>{const x=list[i];
  view(title,`<p class="mute">Wort ${i+1} von ${list.length}: genau ansehen, dann verdecken.</p><div class="card big">${esc(x.w)}</div>
  ${x.tip?`<p>💡 ${esc(x.tip)}</p>`:''}<button id="go">Verdecken und schreiben</button>`,back);$('#go').onclick=ask};
 const ask=()=>{const x=list[i];
  const ctx=x.sentence?tokens(x.sentence).map(t=>t===x.w?'_____':t):null;
  view(title,`<p class="mute">Schreibe das Wort.</p>${ctx?`<div class="card">${join(ctx,[])}</div>`:''}
  <button class="sec" id="say">🔊 Wort hören</button><form><input id="in" ${NOFIX} enterkeyhint="done"><button>Prüfen</button></form>`,back);
  $('#say').onclick=()=>speak(x.w);$('#in').focus();
  app.querySelector('form').onsubmit=e=>{e.preventDefault();const v=$('#in').value.trim().normalize('NFC');if(!v)return;
   const ok=v===x.w;if(ok){right++;credit(x.w)}else{addError(x.w,x.textId,x.sentence,x.tip);note(x.w,v)}save();
   view(title,`<div class="card big ${ok?'ok':'bad'}">${ok?'Richtig! ✔':esc(x.w)}</div>
   ${ok?'':`<p>Du hast geschrieben: <b>${esc(v)}</b></p><p>${esc(x.tip||'')}</p>`}<button id="next">Weiter</button>`,back);
   $('#next').onclick=()=>{++i<list.length?show():done(right,list.length,back)};$('#next').focus()}};
 show();
}
function done(right,total,back){if(right===total)S.perfect++;reward(1+(right===total?1:0));if(finishHook){finishHook();finishHook=null}celebrate();
 view('Geschafft',`<div class="card big">⭐ ${right} von ${total}</div><p>${right===total?'Alles richtig. Extra-Stern!':'Die Fehlerwörter liegen jetzt im Fehlerkasten.'}</p><button id="ok">Weiter</button>`,back);$('#ok').onclick=back}
function box(){
 const list=Object.entries(S.box).map(([w,e])=>({w,...e}));
 view('Fehlerkasten',`<p>Ein Wort verlässt den Kasten, wenn es an 3 verschiedenen Tagen richtig war.</p>
 ${list.map(x=>`<div class="card"><b>${esc(x.w)}</b> <small>${'●'.repeat(x.days.length)}${'○'.repeat(3-x.days.length)}</small></div>`).join('')}
 ${list.length?'<button id="go">Üben</button>':'<div class="card">Der Kasten ist leer.</div>'}`,home);
 if($('#go'))$('#go').onclick=()=>blitz('Fehlerkasten',list,box);
}
function cloze(t,back){
 const solutions=[];
 const body=sentences(t.text).map(s=>{const tk=tokens(s),gaps={};
  let out=join(tk.map((w,i)=>{if(Object.hasOwn(t.words,w)){gaps[i]=solutions.length;solutions.push({w,s});return '§'+gaps[i]+'§'}return w}),[]);
  return out.replace(/§ ?(\d+) ?§/g,(m,k)=>`<input class="gap" data-g="${k}" aria-label="Lücke ${+k+1}" ${NOFIX}>`)}).join(' ');
 view('Lückentext',`<p class="mute">Höre den Text und fülle die Lücken.</p><button class="sec" id="say">🔊 Vorlesen</button><div class="card" style="line-height:2.6">${body}</div><button id="check">Prüfen</button><div id="res"></div>`,back);
 $('#say').onclick=()=>speak(t.text);
 $('#check').onclick=()=>{player.pause();let right=0;const wrong=[];app.querySelectorAll('.gap').forEach(el=>{const x=solutions[el.dataset.g],ok=el.value.trim().normalize('NFC')===x.w;el.style.borderColor=ok?'var(--ok)':'var(--bad)';el.disabled=true;
   if(ok){right++;credit(x.w)}else{wrong.push(x.w);addError(x.w,t.id,x.s,t.words[x.w]);if(el.value.trim())note(x.w,el.value.trim())}});
  practise(t);if(finishHook){finishHook();finishHook=null}
  reward(1);$('#check').remove();
  $('#res').innerHTML=`<p><b>${right} von ${solutions.length} richtig.</b></p>`+wrong.map(w=>`<div class="card"><b class="bad">${esc(w)}</b><br><small>${esc(t.words[w])}</small></div>`).join('')+'<button id="on">Weiter</button>';$('#on').onclick=back};
}
function typing(t,back){
 const list=sentences(t.text);let i=0,clean=0;
 const step=()=>{view('Diktat tippen',`<p class="mute">Satz ${i+1} von ${list.length}. Erst den ganzen Satz hören, dann schreiben.</p>
  <button id="say">🔊 Satz hören</button><button class="sec" id="plain">🔊 ohne Satzzeichen</button>
  <textarea id="in" rows="4" ${NOFIX}></textarea><button id="check">Prüfen</button>`,back);
  $('#say').onclick=()=>dictate(list[i]);$('#plain').onclick=()=>speak(list[i]);
  $('#check').onclick=()=>{const v=$('#in').value.trim();if(!v)return;const r=compare(list[i],v);
   r.a.forEach((w,k)=>{if(!isWord(w))return;if(!r.hit[k])addError(w,t.id,list[i],t.words[w]);else if(r.ok)credit(w)});
   if(r.ok)clean++;else analyse(r);save();
   view('Diktat tippen',`${r.ok?'<div class="card big ok">Fehlerfrei! ✔</div>':`<h2>So ist es richtig</h2><div class="card">${join(r.a,r.hit.map(h=>!h))}</div><h2>Das hast du geschrieben</h2><div class="card">${join(r.b,r.used.map(u=>!u))}</div>`}<button id="next">Weiter</button>`,back);
   $('#next').onclick=()=>{++i<list.length?step():(practise(t),done(clean,list.length,back))}}};
 step();
}
function paper(t,back){
 const list=sentences(t.text);let i=0;
 const step=()=>{view('Diktat auf Papier',`<p>Nimm Heft und Füller. Satz <b>${i+1} von ${list.length}</b>.</p><button id="say">🔊 Satz hören</button><br>
  <button class="sec" id="prev">‹ Zurück</button><button id="next">${i<list.length-1?'Nächster Satz ›':'Fertig, kontrollieren'}</button>`,back);
  $('#say').onclick=()=>dictate(list[i]);$('#prev').onclick=()=>{if(i){i--;step()}};$('#next').onclick=()=>{if(i<list.length-1){i++;step();dictate(list[i])}else check()}};
 const check=()=>{view('Kontrollieren',`<p>Vergleiche Wort für Wort. Tippe jedes Wort an, das du falsch geschrieben hast.</p>
  <div class="card">${list.map((s,n)=>tokens(s).map(w=>isWord(w)?`<span class="tok" data-s="${n}">${esc(w)}</span>`:esc(w)).join(' ')).join(' ')}</div><button id="ok">Speichern</button>`,back);
  on('.tok',el=>el.classList.toggle('mark'));
  $('#ok').onclick=()=>{const all=app.querySelectorAll('.tok'),bad=app.querySelectorAll('.mark'),miss=new Set([...bad].map(e=>e.textContent));
   all.forEach(el=>{const w=el.textContent;if(!miss.has(w)&&Object.hasOwn(t.words,w))credit(w)});
   bad.forEach(el=>addError(el.textContent,t.id,list[el.dataset.s],t.words[el.textContent]));
   practise(t);done(all.length-bad.length,all.length,back)}};
 step();
}
function practise(t){S.practised[t.id]=(Number(S.practised[t.id])||0)+1}
function addText(){
 view('Eigener Text',`<p class="mute">Zum Beispiel Lernwörter oder Übungstext aus der Schule. Er bleibt nur auf diesem Gerät.</p>
 <input id="name" placeholder="Titel"><textarea id="text" rows="7" placeholder="Text mit ganzen Sätzen" ${NOFIX}></textarea><button id="next">Weiter</button>`,home);
 $('#next').onclick=()=>{const name=$('#name').value.trim()||'Mein Text',text=$('#text').value.trim().replace(/\s+/g,' ').replace(/"([^"]*)"/g,'„$1“');if(!text)return;
  const uniq=[...new Set(tokens(text).filter(isWord))];
  view('Schwierige Wörter',`<p>Tippe die Wörter an, die geübt werden sollen.</p><div class="card">${uniq.map(w=>`<span class="tok">${esc(w)}</span>`).join(' ')}</div><button id="ok">Speichern</button>`,addText);
  on('.tok',el=>el.classList.toggle('mark'));
  $('#ok').onclick=()=>{const words=Object.fromEntries([...app.querySelectorAll('.mark')].map(e=>[e.textContent,'']));S.custom.push({id:'c'+Date.now(),title:name,topic:'Eigener Text',text,words});save();home()}};
}
function settings(){
 view('Einstellungen',`<div class="card"><label>Termin des Diktats<input type="date" id="date" value="${esc(S.examDate)}"></label>
 <label><input type="checkbox" id="punct" ${S.punct?'checked':''}>Satzzeichen mitdiktieren</label><br>
 <label>Stimme<select id="voice"></select></label><br>
 <label>Sprechtempo<input type="range" id="rate" min="0.5" max="1.1" step="0.1" value="${S.rate}"></label><button class="sec" id="test">🔊 Probe</button></div>
 <h2>App installieren</h2><div class="card"><p><b>iPad / iPhone:</b> in Safari öffnen, Teilen-Symbol, „Zum Home-Bildschirm“.</p><p><b>Android:</b> in Chrome öffnen, Menü ⋮, „App installieren“.</p><p class="mute">Erst installieren, dann üben: Die installierte App kann einen eigenen Spielstand haben.</p></div>
 <h2>Ohne Schummelhilfe</h2><div class="card">In den Tastatur-Einstellungen des Geräts „Auto-Korrektur“ und Wortvorschläge ausschalten.</div>
 <h2>Spielstand sichern</h2><button class="sec" id="exp">Sicherung speichern</button><label class="btn">Sicherung laden<input type="file" id="imp" accept=".json,application/json" hidden></label><br><button class="sec" id="reset">Alles zurücksetzen</button>`,home);
 $('#date').onchange=e=>{if(e.target.value){S.examDate=e.target.value;save()}};
 $('#punct').onchange=e=>{S.punct=e.target.checked;save()};$('#rate').onchange=e=>{S.rate=+e.target.value;save()};
 const fill=()=>{const el=$('#voice');if(!el)return;const v=germanVoices();el.innerHTML='<option value="">Automatisch</option>'+v.map(x=>`<option value="${esc(x.voiceURI)}">${esc(x.name)} (${esc(x.lang)})</option>`).join('');el.value=S.voice;if(el.selectedIndex<0)el.value=''};
 fill();if(window.speechSynthesis)speechSynthesis.onvoiceschanged=fill;
 $('#voice').onchange=e=>{S.voice=e.target.value;save();dictate('So klingt diese Stimme.')};
 $('#test').onclick=()=>dictate('Heute üben wir, und das macht Spaß.');
 $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='diktat-spielstand.json';a.click()};
 $('#imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!d||typeof d.box!=='object'||!Array.isArray(d.custom)||!Array.isArray(d.days))throw 0;S=Object.assign(fresh(),d,{stars:Number(d.stars)||0,badges:Array.isArray(d.badges)?d.badges:[],plan:null});save();alert('Spielstand geladen.');home()}catch(x){alert('Diese Datei ist keine gültige Sicherung.')}};
 $('#reset').onclick=()=>{if(confirm('Wirklich alles löschen?')){S=fresh();save();home()}};
}
