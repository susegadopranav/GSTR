const $=s=>document.querySelector(s), main=$('main'), faces=['🦊','🐼','🐸','🐯','🐨','🐙']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const goaBadges = [
 {id:'First Blood',name:'Borem!',icon:'☀',hint:'Ace the first campaign question'},
 {id:'Getting Started',name:'Poi & Chai',icon:'🥖',hint:'Finish Level 1'},
 {id:'Sharpshooter',name:'Bebinca Boss',icon:'🍰',hint:'Perfect full level'},
 {id:'Unstoppable',name:'Feni Fire',icon:'🔥',hint:'10 in a row in campaign'},
 {id:'Halfway Hero',name:'Halfway to Anjuna',icon:'🏖️',hint:'Finish half the questions'},
 {id:'Comeback King',name:'Vindaloo Comeback',icon:'🌶️',hint:'Recover 10 different mistakes'},
 {id:'The Scholar',name:'Susegad Scholar',icon:'🥥',hint:'Finish the campaign'},
 {id:'Final Boss Slayer',name:'Urrak Patrao',icon:'🏆',hint:'Score 90% on Final Boss'}
]
const badgeName=id=>goaBadges.find(b=>b.id===id)?.name||id
let db,bank=[],player,face=0,room,timer,toastTimer,busy=false,screen=0
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'0%', sum=list=>list.reduce((v,e)=>v+e.xp,0)
const ranked=()=>player.events.filter(e=>e.ranked)
function notify(message){let el=$('aside');el.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',5500)}
function show(html){
 screen++;clearInterval(timer)
 if(room){db.removeChannel(room);room=null}
 main.innerHTML=html;main.focus();window.scrollTo(0,0)
}
for(let key of ['dusk','still','sound']){
 let input=$('#'+key)
 input.checked=localStorage[key]==='1'||(key==='still'&&!localStorage[key]&&matchMedia('(prefers-reduced-motion: reduce)').matches)
 input.onchange=()=>{localStorage[key]=+input.checked;document.body.classList.toggle(key,input.checked)}
 input.onchange()
}
function chime(ok){
 if(!$('#sound').checked||!window.AudioContext)return
 let c=new AudioContext(),o=c.createOscillator(),v=c.createGain()
 o.frequency.value=ok?690:210;v.gain.value=.06;v.gain.exponentialRampToValueAtTime(.001,c.currentTime+.21)
 o.connect(v).connect(c.destination);o.start();o.stop(c.currentTime+.22);o.onended=()=>c.close()
}
async function task(fn){
 if(busy)return
 if(!db)return notify('Connect Supabase in js/supabase-config.js first.')
 busy=true;document.body.classList.add('busy')
 try{await fn()}catch(e){notify(e.message||String(e))}
 finally{busy=false;document.body.classList.remove('busy')}
}
async function play(action,payload={}){
 let {data,error}=await db.rpc('play',{action,payload})
 if(error)throw error
 return data
}
function home(){player?choose(0):welcome()}
function welcome(){
 show(`<div class="landing"><section class="intro"><div class="tag">CMA FINAL &nbsp; / &nbsp; 8 PAPERS</div><h1>the susegad<br><em>study.</em></h1><p>A little sunshine, a little study. Pick a paper, take ten questions at a time and compete with friends.</p>
 <div class="goa-line" aria-hidden="true"><span>☀</span><span>~ ~ ~</span><span>GOA</span></div></section>
 <form class="card" onsubmit="join(event)"><small>PLAYER SETUP</small><h2>Borem! Choose your player</h2>
 <label for="nickname">Display name</label><input id="nickname" required maxlength="24" placeholder="Enter a name" autocomplete="nickname">
 <label>Pick an avatar</label><div class="faces">${faces.map((f,i)=>`<button type="button" aria-pressed="${face===i}" onclick="pick(${i})">${f}</button>`).join('')}</div>
 <button class="primary">Start new game &nbsp; →</button><button type="button" onclick="resume()">Resume game</button>
 <p class="hint">No password needed. Your player stays linked to this browser.</p></form></div>
 ${db?'':'<p>Setup required • Add your project URL and public key in js/supabase-config.js.</p>'}`)
}
function pick(i){face=i;document.querySelectorAll('.faces button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
async function ensure(){
 let {data,error}=await db.auth.getSession()
 if(error)throw error
 return data.session
}
function join(e){
 e.preventDefault();let name=$('#nickname').value.trim()
 if(!name)return notify('Enter a display name.')
 task(async()=>{
 if(await ensure() && await play('state')){if(!confirm('Starting over removes access to the current anonymous player on this browser. Cancel to keep it.'))return;let {error}=await db.auth.signOut({scope:'local'});if(error)throw error;player=null}
 if(!await ensure()){let {error}=await db.auth.signInAnonymously();if(error)throw error}
 paper=0;bank=all;player=await play('state')||await play('join',{name,face});hub()
 })
}
function resume(){task(async()=>{
 paper=0;bank=all;if(await ensure())player=await play('state')
 if(player)hub();else notify('No saved player in this browser yet.')
})}
function hub(){
 if(!paper)return subjects()
 let list=ranked(),n=list.length,levels=Math.ceil(bank.length/10),current=Math.min(levels,1+Math.floor(n/10)),done=n===bank.length
 let saved=player.runs.find(r=>r.paper===paper&&r.mode!=='Campaign'&&r.pos<r.ids.length)
 show(`<button onclick="choose(0)">← Subjects</button><h2>Paper ${label(paper)} · ${esc(title(paper))}</h2><div class="row"><h2>${faces[player.face]} ${esc(player.name)}</h2><button onclick="dashboard()">My stats ↗</button></div>
 <section class="card banner"><small>CAMPAIGN &nbsp; / &nbsp; ${sum(list)} XP</small><h2>${done?'Campaign complete':'Level '+current+' · '+esc(bank[n].topic)}</h2><progress max="${bank.length}" value="${n}"></progress><p>${n} of ${bank.length} questions • ${pct(n,bank.length)} complete</p>
 <button class="primary" onclick="${done?"start('Final Boss')":"start('Campaign',"+current+")"}">${done?'Challenge the Final Boss':n?'Resume campaign →':'Play Level 1 →'}</button></section>
 <h3>Training</h3><div class="grid">${['Mistake Vault','Quick Practice','Final Boss'].map((m,i)=>`<button ${i===2&&!done?'disabled':''} onclick="start('${m}')">${m}<small>${[vault().length+' to revisit','10 random questions',done?'30 questions':'Finish campaign to unlock'][i]}</small></button>`).join('')}</div>
 ${saved?`<button onclick="round(player.runs.find(r=>r.id==='${saved.id}'))">Resume ${saved.mode} · ${saved.pos}/${saved.ids.length}</button>`:''}
 <h3>Campaign levels</h3><div class="levels">${Array.from({length:levels},(_,i)=>{
 let l=i+1,end=Math.min(l*10,bank.length)
 return `<button ${l>current?'disabled':''} onclick="start('${n>=end?'Replay':'Campaign'}',${l})">Level ${l}<small>${n>=end?'✓ Replay':l===current?'Play':'Locked'} · ${end-i*10} Q</small></button>`}).join('')}</div><button onclick="welcome()">Player screen</button>`)
}
window.addEventListener('load',async()=>{
 try{
 let res=await fetch('data/questions.json');all=bank=await res.json();papers=[...new Set(all.map(q=>q.paper))];byId=Object.fromEntries(all.map(q=>[q.id,q]))
 if(PROJECT_URL&&PUBLIC_KEY)db=supabase.createClient(PROJECT_URL,PUBLIC_KEY)
 if(db&&await ensure())player=await play('state')
 player?hub():welcome()
 }catch(e){welcome();notify('Setup or connection error. '+e.message)}
})

let paper=0,all=[],papers=[],byId={}
const label=p=>p===20?'20A':String(p)
const title=p=>all.find(q=>q.paper===p)?.subject||'All subjects'
function choose(p){
 task(async()=>{
 const next=await play('state',{paper:p})
 paper=p;player=next;bank=p?all.filter(q=>q.paper===p):all
 hub()
 })
}
function subjects(){
 let stats=player.overview||[],n=stats.reduce((s,x)=>s+x.attempts,0),xp=stats.reduce((s,x)=>s+x.xp,0)
 let saved=player.runs.find(r=>r.paper===0&&r.pos<r.ids.length)
 show(`<div class="row"><b>${faces[player.face]} &nbsp; ${esc(player.name)}</b><button onclick="welcome()">Player screen</button></div>
 <div class="shelf"><small>CMA FINAL &nbsp; / &nbsp; ${xp.toLocaleString()} XP</small><h1>Pick your <em>paper.</em></h1>
 <p>${n} of ${all.length.toLocaleString()} cards complete · ${pct(n,all.length)} overall</p>
 <progress max="${all.length}" value="${n}"></progress></div>
 <div class="books">${papers.map((p,i)=>{
 const a=stats.find(x=>x.paper===p)||{attempts:0,xp:0},total=all.filter(q=>q.paper===p).length
 return `<button class="book" onclick="choose(${p})" style="--accent:${['#007d78','#a64a32','#397140','#a36508'][i%4]}"><small>PAPER ${label(p)} <span>↗</span></small><h3>${esc(title(p))}</h3><div>${Math.ceil(total/10)} levels · ${a.attempts}/${total} complete</div><progress max="${total}" value="${a.attempts}"></progress>${a.xp} XP · ${a.scored?pct(a.hits,a.scored)+' accuracy':'Start studying'}</button>`
 }).join('')}</div>
 <h3>Across all subjects</h3><div class="grid"><button onclick="start('Mixed Practice')">Mixed Practice<small>10 unlocked questions</small></button><button ${n===all.length?'':'disabled'} onclick="start('Ultimate Boss')">Ultimate Boss<small>${n===all.length?'30 questions':'Complete all 8 subjects'}</small></button><button onclick="leader()">Global rankings ↗</button></div>
 ${saved?`<button onclick="round(player.runs.find(r=>r.id==='${saved.id}'))">Resume ${saved.mode}</button>`:''}`)
}
