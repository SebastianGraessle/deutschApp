'use strict';
/* ---------- Zustand und Profile ---------- */
const KEY='deutsch-state-v1', OLDKEY='diktat-state-v1', $=s=>document.querySelector(s), app=$('#app');
const AVATARS=['🐴','kicker','🦊','🐼','🦉','🐬','🦁','🐸'];
/* Fußballer als eigene Zeichnung, dafür gibt es kein passendes Emoji */
const KICKER='<svg class="kicker" viewBox="0 0 48 48" role="img" aria-label="Fußballer"><circle cx="22" cy="8" r="6" fill="#c98a5e"/><path d="M15 16h14l5 9-5 2-3-5v10H18V22l-5 6-4-3z" fill="#d5362f"/><path d="M18 32h8v5h-8z" fill="#22336b"/><path d="M20 36l-5 10M25 36l8 6" stroke="#c98a5e" stroke-width="4.5" stroke-linecap="round" fill="none"/><circle cx="41" cy="41" r="6" fill="#fff" stroke="#222" stroke-width="1.5"/><path d="M41 38l3 2-1 3h-4l-1-3z" fill="#222"/></svg>';
const ava=a=>a==='kicker'?KICKER:a;
const SHOE='<svg class="shoe" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21C3 15 3 3 12 3s9 12 5 18" fill="none" stroke="currentColor" stroke-width="4"/></svg>';
const THEMES={
 pferd:{name:'Pferdehof',icon:'🐴',fly:['🐴','🥕','🌾','🎀'],round:'Dein Pferd ist gefüttert und gepflegt.',one:'Hufeisen',many:'Hufeisen',mark:SHOE,world:'Dein Pferdehof',base:'🐴',parts:['🌾','🪣','🐴','🌳','🏇','🐴','🏡','🐴']},
 fussball:{name:'Fußball',icon:'⚽',fly:['⚽','⚽','🥅','🏆'],round:'Training geschafft.',one:'Tor',many:'Tore',mark:'⚽',world:'Dein Stadion',base:'⚽',parts:['🥅','🚩','🪑','💡','📣','🚌','🏟️','🏆']},
 konfetti:{name:'Konfetti',icon:'🎉',fly:['🎉','⭐','✨','🎈'],round:'Runde geschafft.',one:'Treffer',many:'Treffer',mark:'✨',world:'Deine Sammlung',base:'🎈',parts:['⭐','🎁','🎨','🧩','🚀','🌈','🔭','👑']}};
const fresh=o=>Object.assign({id:'p'+Date.now()+Math.floor(Math.random()*1e4),name:'',avatar:AVATARS[0],klasse:5,theme:'konfetti',examDate:'',commas:'auto',days:[],stars:0,box:{},custom:[],errors:{},practised:{},badges:[],fixed:0,learned:0,weeks:[],games:0,perfect:0,plan:null,sound:true,goal:null,starred:null,records:{},waiting:[]},o);
const num=x=>Math.max(0,Number(x)||0);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const arr=x=>Array.isArray(x)?x:[];
const today=()=>ymd(new Date());
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDays(s,n){const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return ymd(d)}
/* prüft gespeicherte oder geladene Daten; alte Spielstände werden umgewandelt */
function clean(p){
 const q=fresh(obj(p));
 for(const k of['stars','fixed','learned','games','perfect'])q[k]=num(q[k]);
 q.id=String(q.id);q.name=String(q.name||'').slice(0,20);
 if(!AVATARS.includes(q.avatar))q.avatar=AVATARS[0];
 if(!Object.hasOwn(THEMES,q.theme))q.theme='konfetti';
 if(!['auto','on','off'].includes(q.commas))q.commas='auto';
 q.klasse=num(q.klasse)||5;
 if(!/^\d{4}-\d\d-\d\d$/.test(q.examDate))q.examDate='';
 q.days=arr(q.days).map(String);q.weeks=arr(q.weeks).map(String);q.badges=arr(q.badges).map(String);
 q.custom=arr(q.custom).filter(t=>t&&typeof t.text==='string').map(t=>({id:String(t.id),title:String(t.title),topic:'Eigener Text',text:t.text,words:Object.fromEntries(Object.entries(obj(t.words)).map(([w,x])=>[w,String(x)]))}));
 q.errors=obj(q.errors);q.practised=obj(q.practised);
 q.box=Object.fromEntries(Object.entries(obj(q.box)).map(([w,e])=>{e=obj(e);const level=Math.min(2,num('level'in e?e.level:arr(e.days).length));
  return[w,{textId:String(e.textId||''),sentence:String(e.sentence||''),tip:String(e.tip||''),level,due:e.due||today()}]}));
 q.sound=q.sound!==false;
 q.starred=q.starred&&Array.isArray(q.starred.keys)?{date:String(q.starred.date),keys:q.starred.keys.map(String)}:null;
 q.records=Object.fromEntries(Object.entries(obj(q.records)).map(([k,v])=>[k,num(v)]));
 q.waiting=arr(q.waiting).map(String).slice(0,20);
 const g=obj(q.goal);q.goal=g.text&&num(g.need)?{text:String(g.text).slice(0,80),need:num(g.need),from:num(g.from)}:null;
 q.plan=null;return q;
}
function load(){
 let r=null;
 try{r=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(r&&Array.isArray(r.profiles))return{pin:String(r.pin||''),voice:String(r.voice||''),rate:Number(r.rate)||0.9,profiles:r.profiles.map(p=>Object.assign(clean(p),{plan:p.plan||null}))};
 r={pin:'',voice:'',rate:0.9,profiles:[]};
 try{const o=JSON.parse(localStorage.getItem(OLDKEY));
  if(o){r.voice=String(o.voice||'');if(o.rate&&!(o.rate===0.8&&!o.v))r.rate=Number(o.rate)||0.9;
   r.profiles.push(clean(Object.assign({},o,{id:'p1',name:'Profil 1',commas:o.punct===false?'off':'auto'})))}}catch(e){}
 return r;
}
let R=load(),S=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(R))}catch(e){alert('Speichern nicht möglich. Ist der private Modus aktiv?')}header()}
function header(){$('#stars').innerHTML=S?ava(S.avatar)+' ⭐ '+num(S.stars):''}

/* ---------- Hilfen ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NOFIX='autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';
const texts=()=>TEXTS.concat(S.custom);
const sentences=t=>(t.match(/[^.!?]+(?:[.!?]+[“"]?|$)/g)||[]).map(s=>s.trim()).filter(Boolean);
const tokens=s=>s.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu)||[];
const norm=t=>/^[„“”«»"]$/.test(t)?'"':/^[–—-]$/.test(t)?'-':t.normalize('NFC');
const isWord=t=>/[\p{L}\p{N}]/u.test(t);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const daysLeft=()=>S.examDate?Math.round((new Date(S.examDate+'T12:00')-new Date(today()+'T12:00'))/864e5):null;
function view(title,html,back){speechSynthesisStop();stopRec();$('#title').textContent=title;app.innerHTML=html;$('#back').style.visibility=back?'visible':'hidden';$('#back').onclick=back||null;header();window.scrollTo(0,0)}
function on(sel,fn){app.querySelectorAll(sel).forEach(el=>el.onclick=()=>fn(el))}
function toast(text){const d=document.createElement('div');d.className='toast';d.textContent=text;document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}
const join=(toks,cls)=>{let out='',open=false,prev='';toks.forEach((t,i)=>{const n=norm(t);let space=i>0;
 if(/^[,.:;!?]$/.test(t))space=false;
 if(n==='"'){if(open)space=false;open=!open}
 if(prev==='"'&&open)space=false;
 out+=(space?' ':'')+(cls[i]?'<span class="wrong">'+esc(t)+'</span>':esc(t));prev=n});return out};
function compare(expected,typed){
 const a=tokens(expected),b=tokens(typed),A=a.map(norm),B=b.map(norm);
 const L=Array.from({length:a.length+1},()=>new Array(b.length+1).fill(0));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)L[i][j]=A[i]===B[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 const hit=new Array(a.length).fill(false),used=new Array(b.length).fill(false);
 for(let i=0,j=0;i<a.length&&j<b.length;){if(A[i]===B[j]){hit[i]=used[j]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
 return{a,b,hit,used,ok:hit.every(Boolean)&&used.every(Boolean)};
}

/* ---------- Vorlesen ---------- */
function speechSynthesisStop(){if(window.speechSynthesis)speechSynthesis.cancel()}
if(window.speechSynthesis)speechSynthesis.getVoices();
function voiceScore(v){const n=v.name+' '+v.voiceURI;let p=0;
 if(/premium|natural|neural/i.test(n))p+=40;if(/enhanced|erweitert|verbessert/i.test(n))p+=30;
 if(/google|siri/i.test(n))p+=20;if(/anna|petra|markus|viktor|helena|katja|conrad/i.test(n))p+=10;
 if(/eloquence|eddy|flo\b|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley/i.test(n))p-=50;
 if(/de[-_]DE/i.test(v.lang))p+=5;return p}
function germanVoices(){return window.speechSynthesis?speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang)).sort((a,b)=>voiceScore(b)-voiceScore(a)):[]}
function speak(text){
 if(!window.speechSynthesis){alert('Dieses Gerät kann nicht vorlesen. Bitte lass dir den Satz vorlesen.');return}
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=R.rate;
 const v=germanVoices(),pick=v.find(x=>x.voiceURI===R.voice)||v[0];
 if(pick)u.voice=pick;
 speechSynthesis.speak(u);
}
/* Kommas ansagen? Automatisch: nur solange noch mehr als 7 Tage Zeit sind */
const commasOn=()=>S.commas==='on'||(S.commas==='auto'&&(daysLeft()===null||daysLeft()<0||daysLeft()>7));
function dictate(s){
 if(playRec(s))return;
 const names={',':'Komma','.':'Punkt',':':'Doppelpunkt','?':'Fragezeichen','!':'Ausrufezeichen','„':'Anführungszeichen unten','“':'Anführungszeichen oben'};
 const all=commasOn();
 speak(s.replace(/[,.:?!„“]/g,c=>c===','&&!all?c:', '+names[c]+', '));
}

/* ---------- Fehlerkasten: Wiederholung nach 1, 3 und 7 Tagen ---------- */
const gaps=()=>{const l=daysLeft();return l!==null&&l>=0&&l<=7?[1,1,2]:[1,3,7]};
function addError(word,textId,sentence,tip){S.box[word]={textId,sentence,tip:tip||(S.box[word]||{}).tip||'',level:0,due:addDays(today(),gaps()[0])}}
function credit(word){const e=S.box[word];if(!e||e.due>today())return;e.level++;if(e.level>=3){delete S.box[word];S.learned++}else e.due=addDays(today(),gaps()[e.level])}
const dueWords=()=>Object.entries(S.box).filter(([,e])=>e.due<=today()).map(([w,e])=>({w,...e}));

/* ---------- Töne: im Gerät erzeugt, nur bei Erfolg ---------- */
let audio=null,sessionTimer=null;
/* iPad/iPhone: Ton beim Antippen freischalten, auch nach Unterbrechungen */
function unlockAudio(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
 try{
  if(!audio||audio.state==='closed')audio=new AC();
  if(audio.state!=='running'){const p=audio.resume();if(p&&p.catch)p.catch(()=>{});
   const s=audio.createBufferSource();s.buffer=audio.createBuffer(1,1,22050);s.connect(audio.destination);s.start(0)}
  return true;
 }catch(e){return false}
}
for(const ev of['touchend','click','keydown'])document.addEventListener(ev,unlockAudio,{capture:true,passive:true});
/* "playback" spielt auch im Stumm-Modus; danach zurück, damit die Aufnahme weiter geht */
function playbackSession(){
 if(!navigator.audioSession)return;
 try{navigator.audioSession.type='playback';clearTimeout(sessionTimer);sessionTimer=setTimeout(()=>{navigator.audioSession.type='auto'},3000)}catch(e){}
}
function tone(freq,start,len,type='sine',vol=.18){
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+start;
 o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+len+.02);
}
function jingle(theme){
 if(!S||!S.sound)return;
 playbackSession();if(!unlockAudio())return;
 try{
  if(theme==='pferd'){for(let i=0;i<4;i++){tone(190,i*.22,.07,'triangle',.4);tone(150,i*.22+.08,.07,'triangle',.3)}[659,784,1047].forEach((f,i)=>tone(f,.9+i*.12,.3))}
  else if(theme==='fussball'){tone(2300,0,.18,'square',.06);tone(2300,.26,.6,'square',.06);[523,659,784].forEach((f,i)=>tone(f,.95+i*.1,.35,'triangle'))}
  else [523,659,784,1047].forEach((f,i)=>tone(f,i*.12,.3));
 }catch(e){}
}

/* ---------- Begleiter wächst mit den Sternen ---------- */
const LEVELS=[0,10,30,60,100];
const PALS={pferd:[['🐴','Fohlen'],['🐴','Pony'],['🐎','Reitpferd'],['🏇','Turnierpferd'],['🦄','Traumpferd']],
 fussball:[['kicker','Bambini'],['kicker','Nachwuchsspieler'],['kicker','Stammspieler'],['kicker','Kapitän'],['🏆','Weltmeister']],
 konfetti:[['🥚','Ei'],['🐣','Küken'],['🐥','Flauschi'],['🦉','Schlaue Eule'],['🐉','Wörterdrache']]};
const level=stars=>LEVELS.filter(n=>stars>=n).length-1;
function palCard(){
 const l=level(S.stars),[pic,name]=PALS[S.theme][l],next=LEVELS[l+1];
 return `<div class="pal"><span style="font-size:${40+l*10}px">${ava(pic)}</span><div><b>${name}</b><br><small>${next?'Noch '+(next-S.stars)+' Sterne bis: '+PALS[S.theme][l+1][1]:'Ganz ausgewachsen!'}</small></div></div>`;
}
/* Familienbelohnung: von den Eltern festgelegt */
const goalLeft=(p=S)=>p.goal?Math.max(0,p.goal.need-(p.stars-p.goal.from)):null;
function goalCard(){
 if(!S.goal)return '';const left=goalLeft();
 return `<div class="card goal"><b>🎁 ${esc(S.goal.text)}</b><p>${left?'Noch '+left+(left===1?' Stern':' Sterne'):'Geschafft! Zeig das deinen Eltern.'}</p><div class="meter"><i style="width:${(S.goal.need-left)/S.goal.need*100}%"></i></div></div>`;
}

/* ---------- Belohnung, Wochenziel, Rundenende ---------- */
const GOAL=4;
const monday=(s=today())=>addDays(s,-((new Date(s+'T12:00').getDay()+6)%7));
const weekDays=(p=S)=>p.days.filter(d=>d>=monday()&&d<=addDays(monday(),6)).length;
function reward(n){
 const before=level(S.stars),open=goalLeft();
 S.stars+=n;
 if(level(S.stars)>before)toast('Gewachsen: '+PALS[S.theme][level(S.stars)][1]+'!');
 if(open&&!goalLeft())toast('Belohnung erreicht: '+S.goal.text);if(!S.days.includes(today()))S.days.push(today());
 if(weekDays()>=GOAL&&!S.weeks.includes(monday())){S.weeks.push(monday());toast('Wochenziel erreicht! '+THEMES[S.theme].world+' wächst.')}
 save();checkBadges();
}
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const set=THEMES[S.theme].fly;
 for(let i=0;i<24;i++){const d=document.createElement('span');d.className='fly';d.textContent=set[i%set.length];d.style.left=Math.random()*95+'vw';d.style.animationDelay=Math.random()*.6+'s';document.body.appendChild(d);setTimeout(()=>d.remove(),3100)}}
/* Jede Runde endet hier: erst berichtigen, dann gibt es den Stern. Je Übung höchstens ein Stern am Tag. */
function claim(key){
 if(!S.starred||S.starred.date!==today())S.starred={date:today(),keys:[]};
 if(S.starred.keys.includes(key))return false;S.starred.keys.push(key);return true;
}
function finish({right,total,wrong=[],back,ok,fixed,key,pending}){
 const finishNow=n=>{
  const star=claim(key),wait=star&&pending;
  if(!pending&&!wrong.length&&!fixed&&right===total)S.perfect++;
  if(wait)S.waiting.push(today()+' · '+labelFor(key));
  /* Rekord: Vergleich mit dem letzten Mal bei derselben Übung */
  let record='';
  if(!pending&&key!=='box'&&!key.startsWith('teach:')){const last=S.records[key],miss=total-right;
   if(last!==undefined)record=miss<last?`🚀 Besser als beim letzten Mal: ${last} Fehler, jetzt ${miss}.`:miss===0?'Wieder ohne Fehler!':`Beim letzten Mal ${last} Fehler, jetzt ${miss}.`;
   S.records[key]=miss}
  reward(star&&!pending?1:0);if(ok)ok();celebrate();jingle(S.theme);const th=THEMES[S.theme];
  view('Geschafft',`<div class="card big">${key.startsWith('teach:')?'👩‍🏫':'⭐ '+right+' von '+total}</div><p>${esc(th.round)}</p>
  ${record?`<p><b>${record}</b></p>`:''}${n?`<p>${th.mark} <b>${n} ${n>1?th.many:th.one}</b> für das Berichtigen.</p>`:''}
  <p class="mute">${wait?'Dein Stern wartet, bis ein Erwachsener dein Heft gesehen hat.':star?'+1 Stern':'Für diese Übung gab es heute schon einen Stern. Probier eine andere!'}</p><button id="ok">Weiter</button>`,back);$('#ok').onclick=back};
 if(!wrong.length)return finishNow(fixed||0);
 view('Berichtigen',`<div class="card big">${right} von ${total}</div><p>Jetzt holst du dir die Fehler zurück.</p><button id="go">Berichtigen</button>`,back);
 $('#go').onclick=()=>fix(wrong,back,finishNow);
}
function labelFor(key){const[type,id]=key.split(':'),t=texts().find(x=>x.id===id);
 return({paper:'Diktat auf Papier',run:'Laufdiktat',teach:'Eltern-Diktat'})[type]+(t?': '+t.title:'')}
/* Bestätigung durch Erwachsene, mit PIN, falls eine gesetzt ist */
function confirmAdult(yes,back){
 if(!R.pin)return yes();
 view('Erwachsene bestätigen',`<form><label>Eltern-PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off"></label><button>Bestätigen</button></form>`,back);
 app.querySelector('form').onsubmit=e=>{e.preventDefault();$('#pin').value===R.pin?yes():alert('Die PIN stimmt nicht.')};
}
const STRATS=['Verlängern','Ableiten','In Silben sprechen','Ersatzprobe (das/dass)','Artikelprobe (groß?)','Merkwort','Zeichenregel'];
function fix(list,back,then){
 let i=0;
 const show=()=>{const x=list[i];
  view('Berichtigen',`<p class="mute">${i+1} von ${list.length}: Schau genau hin.</p><div class="card big">${esc(x.w)}</div>${x.tip?`<p>💡 ${esc(x.tip)}</p>`:''}<button id="go">Verdecken und schreiben</button>`,back);$('#go').onclick=ask};
 const ask=()=>{const x=list[i];
  view('Berichtigen',`<p class="mute">Schreibe aus dem Kopf.</p><form><input id="in" aria-label="Wort" ${NOFIX} enterkeyhint="done"><button>Prüfen</button></form><button class="sec" id="again">Noch mal ansehen</button><p id="res" class="bad"></p>`,back);
  $('#again').onclick=show;$('#in').focus();
  app.querySelector('form').onsubmit=e=>{e.preventDefault();if($('#in').value.trim().normalize('NFC')!==x.w){$('#res').textContent='Noch nicht. Schau es dir noch einmal an.';return}strategy()}};
 const strategy=()=>{view('Berichtigen',`<div class="card big ok">${esc(list[i].w)} ✔</div><p>Was hilft dir bei diesem Wort?</p><div class="choices">${STRATS.map(s=>`<button class="sec" data-s="1">${s}</button>`).join('')}</div>`,back);
  on('[data-s]',()=>{S.fixed++;save();++i<list.length?show():then(list.length)})};
 show();
}

/* ---------- Wörter einprägen und abrufen ---------- */
const wordList=t=>Object.keys(t.words).map(w=>({w,tip:t.words[w],textId:t.id,sentence:sentences(t.text).find(s=>tokens(s).includes(w))||''}));
/* recall=true (Fehlerkasten): erst abrufen, die Lösung kommt danach */
function quiz(title,list,back,ok,recall){
 let i=0,right=0;const wrong=[];list=shuffle(list);
 const show=()=>{const x=list[i];if(recall)return ask();
  view(title,`<p class="mute">Wort ${i+1} von ${list.length}: genau ansehen, dann verdecken.</p><div class="card big">${esc(x.w)}</div>${x.tip?`<p>💡 ${esc(x.tip)}</p>`:''}<button id="go">Verdecken und schreiben</button>`,back);$('#go').onclick=ask};
 const ask=()=>{const x=list[i];
  const ctx=x.sentence?tokens(x.sentence).map(t=>t===x.w?'_____':t):null;
  view(title,`<p class="mute">${i+1} von ${list.length}: Hör das Wort und schreibe es.</p>${ctx?`<div class="card">${join(ctx,[])}</div>`:''}
  <button class="sec" id="say">🔊 Wort hören</button><form><input id="in" aria-label="Wort" ${NOFIX} enterkeyhint="done"><button>Prüfen</button></form>`,back);
  $('#say').onclick=()=>speak(x.w);$('#in').focus();
  if(recall)speak(x.w);
  app.querySelector('form').onsubmit=e=>{e.preventDefault();const v=$('#in').value.trim().normalize('NFC');if(!v)return;
   const good=v===x.w;if(good){right++;credit(x.w)}else{addError(x.w,x.textId,x.sentence,x.tip);note(x.w,v);wrong.push(x)}save();
   view(title,`<div class="card big ${good?'ok':'bad'}">${good?'Richtig! ✔':esc(x.w)}</div>${good?'':`<p>Du hast geschrieben: <b>${esc(v)}</b></p><p>${esc(x.tip||'')}</p>`}<button id="next">Weiter</button>`,back);
   $('#next').onclick=()=>{++i<list.length?show():finish({right,total:list.length,wrong,back,ok,key:recall?'box':'words:'+list[0].textId})};$('#next').focus()}};
 show();
}
function boxView(){
 const all=Object.entries(S.box),due=dueWords();
 view('Fehlerkasten',`<p>Ein Wort kommt nach ein paar Tagen wieder. Nach 3 richtigen Abrufen ist es gelernt.</p>
 <p class="mute">Heute dran: ${due.length} · Später: ${all.length-due.length} · Gelernt: ${S.learned}</p>
 ${all.length?due.length?'<button id="go">Jetzt üben</button>':'<div class="card">Heute ist nichts dran. Morgen wieder!</div>':'<div class="card">Der Kasten ist leer.</div>'}`,home);
 if($('#go'))$('#go').onclick=()=>quiz('Fehlerkasten',due.slice(0,10),boxView,null,true);
}

/* ---------- Übungen zum Text ---------- */
function detail(id){
 const t=texts().find(x=>x.id===id),w=Object.keys(t.words).length;loadRecs(t);
 view(t.title,`<p class="mute">Am besten in dieser Reihenfolge, nicht alles an einem Tag.</p>
 <button class="row" data-m="read">1 · 👀 <b>Lesen und verstehen</b></button>
 ${w?'<button class="row" data-m="words">2 · ⚡ <b>Wörter einprägen</b></button><button class="row" data-m="cloze">3 · ✏️ <b>Lückentext</b></button>':''}
 <button class="row" data-m="run">4 · 🏃 <b>Laufdiktat</b><br><small>merken, dann auf Papier schreiben</small></button>
 <button class="row" data-m="paper">5 · 📝 <b>Diktat auf Papier</b></button>
 <button class="row" data-m="type">⌨️ <b>Diktat tippen</b></button>
 <button class="row" data-m="teach">👩‍🏫 <b>Eltern-Diktat</b><br><small>Du diktierst und korrigierst</small></button>
 <button class="row" data-m="rec">🎙️ <b>Selbst einsprechen</b></button>`,home);
 const back=()=>detail(id);
 on('[data-m]',el=>activity(el.dataset.m,t,back));
}
function activity(type,t,back,ok){
 ({read:()=>read(t,back),words:()=>quiz(t.title,wordList(t),back,ok),cloze:()=>cloze(t,back,ok),run:()=>runDictation(t,back,ok),
  paper:()=>paper(t,back,ok),type:()=>typing(t,back,ok),rec:()=>recordView(t,back),teach:()=>teach(t,back)})[type]();
}
function read(t,back){
 view('Lesen',`<div class="card">${esc(t.text)}</div><button id="say">🔊 Vorlesen</button>
 ${Object.keys(t.words).length?'<h2>Schwierige Wörter</h2>'+Object.entries(t.words).map(([w,tip])=>`<div class="card"><b>${esc(w)}</b><br><small>${esc(tip)}</small></div>`).join(''):''}`,back);
 $('#say').onclick=()=>{const l=sentences(t.text);if(!l.every(x=>recs[x]))return speak(t.text);let i=0;const n=()=>{if(i<l.length&&$('#say')){playRec(l[i++]);player.onended=n}else player.onended=null};n()};
}
function practise(t){S.practised[t.id]=num(S.practised[t.id])+1}
function cloze(t,back,ok){
 const sol=[];
 const body=sentences(t.text).map(s=>{const tk=tokens(s),g={};
  return join(tk.map((w,i)=>{if(Object.hasOwn(t.words,w)){g[i]=sol.length;sol.push({w,s});return '§'+g[i]+'§'}return w}),[])
   .replace(/§ ?(\d+) ?§/g,(m,k)=>`<input class="gap" data-g="${k}" aria-label="Lücke ${+k+1}" ${NOFIX}>`)}).join(' ');
 view('Lückentext',`<p class="mute">Höre den Text und fülle die Lücken.</p><button class="sec" id="say">🔊 Vorlesen</button><div class="card" style="line-height:2.6">${body}</div><button id="check">Prüfen</button>`,back);
 $('#say').onclick=()=>speak(t.text);
 $('#check').onclick=()=>{const fields=[...app.querySelectorAll('.gap')];
  if(fields.filter(e=>e.value.trim()).length<sol.length/2)return alert('Fülle zuerst mindestens die Hälfte der Lücken aus.');
  player.pause();speechSynthesisStop();let right=0;const wrong=[];
  fields.forEach(el=>{const x=sol[el.dataset.g],v=el.value.trim().normalize('NFC'),good=v===x.w;el.style.borderColor=good?'var(--ok)':'var(--bad)';el.disabled=true;
   if(good){right++;credit(x.w)}else{addError(x.w,t.id,x.s,t.words[x.w]);if(v)note(x.w,v);wrong.push({w:x.w,tip:t.words[x.w]})}});
  practise(t);save();$('#check').textContent='Weiter';$('#check').onclick=()=>finish({right,total:sol.length,wrong,back,ok,key:'cloze:'+t.id})};
}
function typing(t,back,ok){
 const list=sentences(t.text);let i=0,clean=0;const wrong=new Map();
 const step=()=>{view('Diktat tippen',`<p class="mute">Satz ${i+1} von ${list.length}. Erst den ganzen Satz hören, dann schreiben.</p>
  <button id="say">🔊 Satz hören</button><button class="sec" id="plain">🔊 ohne Satzzeichen</button>
  <textarea id="in" rows="4" aria-label="Dein Satz" ${NOFIX}></textarea><button id="check">Prüfen</button>`,back);
  $('#say').onclick=()=>dictate(list[i]);$('#plain').onclick=()=>speak(list[i]);
  $('#check').onclick=()=>{const v=$('#in').value.trim();if(!v)return;const r=compare(list[i],v);
   r.a.forEach((w,k)=>{if(!isWord(w))return;if(!r.hit[k]){addError(w,t.id,list[i],t.words[w]);wrong.set(w,{w,tip:t.words[w]||''})}else if(r.ok)credit(w)});
   if(r.ok)clean++;else analyse(r);save();
   view('Diktat tippen',`${r.ok?'<div class="card big ok">Fehlerfrei! ✔</div>':`<h2>So ist es richtig</h2><div class="card">${join(r.a,r.hit.map(h=>!h))}</div><h2>Das hast du geschrieben</h2><div class="card">${join(r.b,r.used.map(u=>!u))}</div>`}<button id="next">Weiter</button>`,back);
   $('#next').onclick=()=>{++i<list.length?step():(practise(t),finish({right:clean,total:list.length,wrong:[...wrong.values()],back,ok,key:'type:'+t.id}))}}};
 step();
}
/* Rollentausch: das Kind diktiert, ein Erwachsener schreibt, das Kind korrigiert und erklärt */
function teach(t,back){
 const list=sentences(t.text);let i=0;
 const intro=()=>{view('Eltern-Diktat',`<div class="card"><p>Heute bist <b>du</b> die Lehrkraft. Hol dir einen Erwachsenen mit Stift und Papier.</p><p>Er darf nicht auf den Bildschirm schauen und darf heimlich Fehler einbauen.</p></div><button id="go">Los</button>`,back);$('#go').onclick=step};
 const step=()=>{view('Eltern-Diktat',`<p class="mute">Satz ${i+1} von ${list.length}: Lies laut und deutlich vor.</p><div class="card" style="font-size:24px">${esc(list[i])}</div><button id="next">${i<list.length-1?'Nächster Satz':'Fertig, ich korrigiere'}</button>`,back);$('#next').onclick=()=>{++i<list.length?step():mark()}};
 const mark=()=>{view('Du korrigierst',`<p>Vergleiche das Blatt mit dem Text. Streiche Fehler an und <b>erkläre jeden</b>.</p><div class="card">${esc(t.text)}</div>
  ${Object.entries(t.words).map(([w,tip])=>`<details class="card"><summary>${esc(w)}</summary><small>${esc(tip)}</small></details>`).join('')}<button id="ok">Alles erklärt</button><button class="sec" id="later">Niemand kann bestätigen</button>`,back);
  $('#ok').onclick=()=>confirmAdult(()=>end(false),mark);$('#later').onclick=()=>end(true)};
 const end=pending=>finish({right:1,total:1,back,key:'teach:'+t.id,pending});
 intro();
}
/* antippbare Wörter und Satzzeichen; marks merkt sich "Satz:Position" */
const tapLine=(s,n,marks)=>tokens(s).map((w,i)=>`<span class="tok${marks.has(n+':'+i)?' mark':''}" role="button" tabindex="0" data-k="${n}:${i}">${esc(w)}</span>`).join(' ');
function tappable(marks){on('.tok',el=>{const k=el.dataset.k;marks.has(k)?marks.delete(k):marks.add(k);el.classList.toggle('mark')})}
function paper(t,back,ok){
 const list=sentences(t.text);let i=0;
 const step=()=>{view('Diktat auf Papier',`<p>Nimm Heft und Füller. Satz <b>${i+1} von ${list.length}</b>.</p><button id="say">🔊 Satz hören</button><br>
  <button class="sec" id="prev">‹ Zurück</button><button id="next">${i<list.length-1?'Nächster Satz ›':'Fertig, kontrollieren'}</button>`,back);
  $('#say').onclick=()=>dictate(list[i]);$('#prev').onclick=()=>{if(i){i--;step()}};$('#next').onclick=()=>{if(i<list.length-1){i++;step();dictate(list[i])}else control(t,list,new Set(),back,ok,'paper')}};
 step();
}
function runDictation(t,back,ok){
 const list=sentences(t.text),marks=new Set();let i=0;
 const look=()=>{view('Laufdiktat',`<p class="mute">Satz ${i+1} von ${list.length}: Lies und merke dir, wie die Wörter aussehen.</p><div class="card" style="font-size:24px">${esc(list[i])}</div><button id="go">Gemerkt, ausblenden</button>`,back);$('#go').onclick=write};
 const write=()=>{view('Laufdiktat',`<p>Schreibe den Satz jetzt auswendig auf Papier.</p><button id="go">Fertig, nachsehen</button><button class="sec" id="again">Noch mal ansehen</button>`,back);$('#go').onclick=check;$('#again').onclick=look};
 const check=()=>{view('Laufdiktat',`<p>Vergleiche. Tippe an, was bei dir anders ist.</p><div class="card">${tapLine(list[i],i,marks)}</div><button id="go">Weiter</button>`,back);tappable(marks);$('#go').onclick=()=>{++i<list.length?look():control(t,list,marks,back,ok,'run')}};
 look();
}
/* Kontrolle in zwei Durchgängen, danach schaut ein Erwachsener drüber */
function control(t,list,marks,back,ok,type){
 const screen=(title,help,buttons)=>{view(title,`<p>${help}</p><div class="card">${list.map((s,n)=>tapLine(s,n,marks)).join(' ')}</div>${buttons}`,back);tappable(marks)};
 const first=()=>{screen('Kontrolle 1 von 2','Achte <b>nur auf groß und klein</b>. Tippe jeden Fehler an.','<button id="go">Weiter</button>');$('#go').onclick=second};
 const second=()=>{screen('Kontrolle 2 von 2','Jetzt <b>Buchstabe für Buchstabe</b> und die <b>Satzzeichen</b>. Fehlt ein Zeichen, tippe das Zeichen an.','<button id="go">Fertig</button>');$('#go').onclick=adult};
 const adult=()=>{screen('Erwachsene prüfen','Gib Heft und Gerät einem Erwachsenen. Er tippt an, was noch übersehen wurde.','<button id="yes">Geprüft</button><button class="sec" id="no">Gerade niemand da</button><p class="mute">Ohne Prüfung wartet der Stern.</p>');$('#yes').onclick=()=>confirmAdult(()=>kinds(true),adult);$('#no').onclick=()=>kinds(false)};
 const kinds=checked=>{
  const found=[...marks].map(k=>{const[n,i]=k.split(':').map(Number);return{w:tokens(list[n])[i],n}});
  const words=[...new Map(found.filter(x=>isWord(x.w)).map(x=>[x.w,x])).values()],signs=found.length-found.filter(x=>isWord(x.w)).length;
  const done=()=>{
   const chosen=[...app.querySelectorAll('select[data-i]')].map(e=>e.value);
   if(chosen.includes(''))return alert('Wähle bei jedem Wort, was falsch war.');
   words.forEach((x,i)=>{addError(x.w,t.id,list[x.n],t.words[x.w]);count(chosen[i])});
   for(let i=0;i<signs;i++)count('punct');
   if(checked){const bad=new Set(words.map(x=>x.w));list.forEach(s=>tokens(s).forEach(w=>{if(!bad.has(w))credit(w)}))}
   practise(t);save();
   const all=list.reduce((n,s)=>n+tokens(s).filter(isWord).length,0);
   finish({right:all-words.length,total:all,wrong:words.map(x=>({w:x.w,tip:t.words[x.w]||''})),back,ok,key:type+':'+t.id,pending:!checked})};
  if(!words.length){view('Kontrolle',`<p>${signs?signs+' Satzzeichen waren falsch. Schau sie dir im Heft an und ergänze sie.':'Kein Fehler markiert.'}</p><button id="go">Weiter</button>`,back);$('#go').onclick=done;return}
  view('Was war falsch?',`<p class="mute">So merkt sich die App, woran du noch üben kannst.</p>${words.map((x,i)=>`<label class="card" style="display:block"><b>${esc(x.w)}</b><select data-i="${i}"><option value="">Bitte wählen</option>${Object.entries(CATS).filter(([c])=>c!=='punct').map(([c,v])=>`<option value="${c}">${v[0]}</option>`).join('')}</select></label>`).join('')}<button id="go">Weiter</button>`,back);
  $('#go').onclick=done};
 first();
}

/* ---------- Start und Profile ---------- */
function profiles(){
 S=null;document.body.dataset.theme='';
 if(!R.profiles.length)return editProfile(null,profiles);
 view('Wer lernt?',`${R.profiles.map(p=>`<button class="row who" data-p="${esc(p.id)}"><span>${ava(p.avatar)}</span> <b>${esc(p.name)}</b><br><small>Klasse ${p.klasse} · ${THEMES[p.theme].name}</small></button>`).join('')}
 <p><button class="sec" id="parents">🔒 Elternbereich</button></p><p class="mute">Version 2.5</p>`);
 on('[data-p]',el=>{S=R.profiles.find(p=>p.id===el.dataset.p);document.body.dataset.theme=S.theme;home();checkBadges()});
 $('#parents').onclick=()=>gate(parents);
}
function editProfile(p,back){
 const d=p||fresh({theme:'pferd'});let theme=d.theme,avatar=d.avatar,sound=d.sound;
 const draw=(name,klasse)=>{view(p?'Profil ändern':'Neues Profil',`<div class="card"><label>Spitzname<input id="name" maxlength="20" value="${esc(name)}"></label>
  <label>Klasse<select id="klasse">${[5,6].map(k=>`<option ${k===klasse?'selected':''}>${k}</option>`).join('')}</select></label>
  <p class="mute">Die mitgelieferten Texte sind für Klasse 5.</p></div>
  <h2>Dein Bild</h2><div class="choices">${AVATARS.map(a=>`<button class="${a===avatar?'':'sec'}" data-a="${a}" style="font-size:30px">${ava(a)}</button>`).join('')}</div>
  <h2>Motto</h2><div class="choices">${Object.entries(THEMES).map(([k,t])=>`<button class="${k===theme?'':'sec'}" data-th="${k}">${t.icon} ${t.name}</button>`).join('')}</div>
  <label class="card" style="display:block"><input type="checkbox" id="sound" ${sound?'checked':''}>Töne bei Erfolg</label><button class="sec" id="try">🔔 Ton testen</button>
  <p><button id="ok">Speichern</button></p>`,R.profiles.length?back:null);
  const again=()=>{sound=$('#sound').checked;draw($('#name').value,+$('#klasse').value)};
  on('[data-a]',el=>{avatar=el.dataset.a;again()});on('[data-th]',el=>{theme=el.dataset.th;again()});
  $('#try').onclick=()=>{const before=S;S={sound:true};jingle(theme);S=before};
  $('#ok').onclick=()=>{const n=$('#name').value.trim();if(!n)return alert('Bitte einen Spitznamen eintragen.');
   Object.assign(d,{name:n,klasse:+$('#klasse').value,avatar,theme,sound:$('#sound').checked});if(!p)R.profiles.push(d);if(S===d)document.body.dataset.theme=theme;save();back()}};
 draw(d.name,d.klasse);
}
function worldCard(){
 const th=THEMES[S.theme],n=weekDays(),grown=S.weeks.length;
 return `<div class="card world"><b>${th.world}</b><div class="scene">${th.base}${th.parts.slice(0,grown).join('')}</div>
 ${palCard()}
 <p>${th.mark} ${S.fixed} ${S.fixed===1?th.one:th.many}</p>
 <p>Diese Woche: <span aria-label="${n} von ${GOAL} Übungstagen">${'●'.repeat(Math.min(n,GOAL))}${'○'.repeat(Math.max(0,GOAL-n))}</span> ${n>=GOAL?'Wochenziel erreicht!':n+' von '+GOAL+' Tagen'}</p></div>`;
}
function home(){
 const left=daysLeft(),due=dueWords().length;
 const head=left===null?'Noch kein Diktat-Termin eingetragen':left>1?'Noch '+left+' Tage bis zum Diktat':left===1?'Morgen ist das Diktat!':left===0?'Heute ist das Diktat. Viel Erfolg!':'Trag den nächsten Termin ein';
 view('Hallo '+S.name,`<div class="card"><b>${head}</b></div>
 <button class="row hero" id="plan">▶️ <b>Heute üben</b><br><small>Dein Plan für etwa 10 Minuten</small></button>
 ${goalCard()}
 ${worldCard()}
 <button class="row" id="box">📦 <b>Fehlerkasten</b><br><small>${due?due+' Wörter heute dran':'Heute nichts dran'}</small></button>
 <button class="row" id="games">🎯 <b>Regel-Spiele</b></button>
 <button class="row" id="ana">🔍 <b>Fehleranalyse</b></button>
 <button class="row" id="rew">🏅 <b>Abzeichen</b></button>
 <h2>Diktate</h2>${texts().map(t=>`<button class="row" data-t="${esc(t.id)}"><b>${esc(t.title)}</b><br><small>${esc(t.topic)}</small></button>`).join('')}
 <p><button class="sec" id="me">Mein Profil ändern</button><button class="sec" id="switch">Profil wechseln</button></p>`);
 on('[data-t]',el=>detail(el.dataset.t));$('#plan').onclick=planView;$('#box').onclick=boxView;$('#games').onclick=games;$('#ana').onclick=analysis;$('#rew').onclick=rewards;
 $('#me').onclick=()=>editProfile(S,home);$('#switch').onclick=profiles;
}

/* ---------- Elternbereich ---------- */
function gate(then){
 if(!R.pin)return then();
 view('Elternbereich',`<form><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off"></label><button>Öffnen</button></form>
 <p><button class="sec" id="lost">PIN vergessen</button></p>`,profiles);
 app.querySelector('form').onsubmit=e=>{e.preventDefault();$('#pin').value===R.pin?then():alert('Die PIN stimmt nicht.')};
 $('#lost').onclick=()=>{if(prompt('Die PIN wird entfernt. Tippe dazu das Wort ELTERN ein.')==='ELTERN'){R.pin='';save();then()}};
}
function parents(){
 S=null;document.body.dataset.theme='';
 view('Elternbereich',`${R.profiles.map((p,i)=>{const top=Object.entries(p.errors).sort((a,b)=>num(b[1])-num(a[1]))[0];
  return `<div class="card"><b>${ava(p.avatar)} ${esc(p.name)}</b><p class="mute">Diese Woche ${weekDays(p)} von ${GOAL} Tagen · ${Object.keys(p.box).length} Wörter im Fehlerkasten · ${p.learned} gelernt${top&&CATS[top[0]]?' · häufigste Fehler: '+CATS[top[0]][0]:''}</p>
  ${p.waiting.length?`<div class="card goal"><b>${p.waiting.length} ${p.waiting.length>1?'Sterne warten':'Stern wartet'}</b><p class="mute">${p.waiting.map(esc).join('<br>')}<br>Bitte vorher das Heft ansehen.</p><button data-give="${i}">Gesehen, Sterne geben</button><button class="sec" data-drop="${i}">Verwerfen</button></div>`:''}
  <label>Termin des Diktats<input type="date" data-date="${i}" value="${esc(p.examDate)}"></label>
  <label>Kommas beim Diktieren<select data-commas="${i}">${[['auto','automatisch (letzte 7 Tage ohne)'],['on','immer ansagen'],['off','nie ansagen']].map(([v,l])=>`<option value="${v}" ${p.commas===v?'selected':''}>${l}</option>`).join('')}</select></label>
  ${p.goal?`<p>🎁 ${esc(p.goal.text)}: ${goalLeft(p)?'noch '+goalLeft(p)+' Sterne':'<b>erreicht!</b>'}</p>`:''}
  <button class="sec" data-goal="${i}">${p.goal?'Belohnung ändern':'🎁 Belohnung festlegen'}</button><button class="sec" data-text="${i}">Texte</button><button class="sec" data-edit="${i}">Profil ändern</button><button class="sec" data-del="${i}">Löschen</button></div>`}).join('')}
 <button id="new">+ Kind hinzufügen</button>
 <h2>Vorlesen</h2><div class="card"><label>Stimme<select id="voice"></select></label><label>Sprechtempo<input type="range" id="rate" min="0.5" max="1.1" step="0.1" value="${R.rate}"></label><button class="sec" id="test">🔊 Probe</button><p class="mute">Selbst eingesprochene Sätze klingen am besten. Sie werden so abgespielt, wie ihr sie aufgenommen habt.</p></div>
 <h2>PIN</h2><div class="card"><p class="mute">${R.pin?'Eine PIN ist gesetzt.':'Keine PIN gesetzt. Mit PIN kann nur ein Erwachsener Papierdiktate bestätigen.'} Sie hält nur Neugierige ab und ist kein echter Datenschutz.</p><button class="sec" id="pinset">PIN ${R.pin?'ändern oder entfernen':'festlegen'}</button></div>
 <h2>App installieren</h2><div class="card"><p><b>iPad / iPhone:</b> in Safari öffnen, Teilen-Symbol, „Zum Home-Bildschirm“.</p><p><b>Android:</b> in Chrome öffnen, Menü ⋮, „App installieren“.</p><p class="mute">Erst installieren, dann üben. Auto-Korrektur und Wortvorschläge der Tastatur ausschalten.</p></div>
 <h2>Sicherung</h2><p class="mute">Enthält alle Profile, aber keine Tonaufnahmen.</p><button class="sec" id="exp">Sicherung speichern</button><label class="btn">Sicherung laden<input type="file" id="imp" accept=".json,application/json" hidden></label>`,profiles);
 const P=el=>R.profiles[el];
 app.querySelectorAll('[data-date]').forEach(e=>e.onchange=()=>{const p=P(e.dataset.date);p.examDate=e.value;p.plan=null;save()});
 app.querySelectorAll('[data-commas]').forEach(e=>e.onchange=()=>{P(e.dataset.commas).commas=e.value;save()});
 on('[data-give]',el=>{const p=P(el.dataset.give);p.stars+=p.waiting.length;p.waiting=[];save();parents()});
 on('[data-drop]',el=>{P(el.dataset.drop).waiting=[];save();parents()});
 on('[data-goal]',el=>goalView(P(el.dataset.goal)));
 on('[data-edit]',el=>editProfile(P(el.dataset.edit),parents));
 on('[data-text]',el=>ownTexts(P(el.dataset.text)));
 on('[data-del]',el=>{const p=P(el.dataset.del);if(confirm('Profil „'+p.name+'“ mit allem Lernstand löschen?')){R.profiles.splice(el.dataset.del,1);save();R.profiles.length?parents():profiles()}});
 $('#new').onclick=()=>editProfile(null,parents);
 const fill=()=>{const el=$('#voice');if(!el)return;el.innerHTML='<option value="">Automatisch</option>'+germanVoices().map(x=>`<option value="${esc(x.voiceURI)}">${esc(x.name)} (${esc(x.lang)})</option>`).join('');el.value=R.voice;if(el.selectedIndex<0)el.value=''};
 fill();if(window.speechSynthesis)speechSynthesis.onvoiceschanged=fill;
 $('#voice').onchange=e=>{R.voice=e.target.value;save();speak('So klingt diese Stimme.')};
 $('#rate').onchange=e=>{R.rate=+e.target.value;save()};
 $('#test').onclick=()=>speak('Heute üben wir, und das macht Spaß.');
 $('#pinset').onclick=()=>{const v=prompt('Neue PIN mit 4 Ziffern. Leer lassen entfernt die PIN.');if(v===null)return;if(v&&!/^\d{4}$/.test(v))return alert('Bitte genau 4 Ziffern.');R.pin=v;save();parents()};
 $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(R)],{type:'application/json'}));a.download='deutsch-app-sicherung.json';a.click()};
 $('#imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
   if(d&&Array.isArray(d.profiles)){if(!confirm('Alle Profile auf diesem Gerät durch die Sicherung ersetzen?'))return;R.profiles=d.profiles.map(clean);R.pin=String(d.pin||'')}
   else if(d&&d.box&&Array.isArray(d.days))R.profiles.push(clean(Object.assign({},d,{id:'p'+Date.now(),name:'Aus Sicherung'})));
   else throw 0;
   save();alert('Sicherung geladen.');parents()}catch(x){alert('Diese Datei ist keine gültige Sicherung.')}};
}
function goalView(p){
 view('Belohnung für '+p.name,`<p class="mute">Zum Beispiel „Zusammen Eis essen“. Pro Runde gibt es einen Stern, 15 bis 20 Sterne sind etwa zwei Wochen Üben. Mit einer PIN kann nur ihr das ändern.</p>
 <div class="card"><label>Belohnung<input id="gt" maxlength="80" value="${p.goal?esc(p.goal.text):''}"></label><label>Sterne ab heute<input id="gn" type="number" inputmode="numeric" min="1" max="500" value="${p.goal?goalLeft(p)||20:20}"></label></div>
 <button id="ok">Speichern</button>${p.goal?'<button class="sec" id="none">Eingelöst oder entfernen</button>':''}`,parents);
 $('#ok').onclick=()=>{const text=$('#gt').value.trim(),need=Math.floor(num($('#gn').value));if(!text||!need)return alert('Bitte Belohnung und Sterne eintragen.');p.goal={text,need,from:p.stars};save();parents()};
 if($('#none'))$('#none').onclick=()=>{p.goal=null;save();parents()};
}
function ownTexts(p){
 view('Texte für '+p.name,`<p class="mute">Lernwörter oder Übungstext aus der Schule. Alles bleibt auf diesem Gerät.</p>
 ${p.custom.map((t,i)=>`<div class="card"><b>${esc(t.title)}</b><br><button class="sec" data-del="${i}">Löschen</button></div>`).join('')}
 <input id="name" placeholder="Titel"><textarea id="text" rows="7" placeholder="Text mit ganzen Sätzen" ${NOFIX}></textarea><button id="next">Weiter</button>`,parents);
 on('[data-del]',el=>{if(!confirm('Diesen Text löschen?'))return;const[t]=p.custom.splice(el.dataset.del,1);for(const w in p.box)if(p.box[w].textId===t.id)delete p.box[w];p.plan=null;save();ownTexts(p)});
 $('#next').onclick=()=>{const name=$('#name').value.trim()||'Mein Text',text=$('#text').value.trim().replace(/\s+/g,' ').replace(/"([^"]*)"/g,'„$1“');if(!text)return;
  const uniq=[...new Set(tokens(text).filter(isWord))];
  view('Schwierige Wörter',`<p>Tippe die Wörter an, die geübt werden sollen.</p><div class="card">${uniq.map(w=>`<span class="tok" role="button" tabindex="0">${esc(w)}</span>`).join(' ')}</div><button id="ok">Speichern</button>`,()=>ownTexts(p));
  on('.tok',el=>el.classList.toggle('mark'));
  $('#ok').onclick=()=>{p.custom.push({id:'c'+Date.now(),title:name,topic:'Eigener Text',text,words:Object.fromEntries([...app.querySelectorAll('.mark')].map(e=>[e.textContent,'']))});p.plan=null;save();ownTexts(p)}};
}
