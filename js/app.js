const $=s=>document.querySelector(s), main=$('main'), faces=['🦊','🐼','🐸','🐯','🐨','🐙']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let db,bank=[],player,face=0,room,timer,toastTimer,busy=false,screen=0
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'0%', sum=list=>list.reduce((v,e)=>v+e.xp,0)
const ranked=()=>player.events.filter(e=>e.ranked)
function notify(message){let el=$('aside');el.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',5500)}
function show(html){
 screen++;clearInterval(timer)
 if(room){db.removeChannel(room);room=null}
 main.innerHTML=html;main.focus();window.scrollTo(0,0)
}
for(let key of ['light','still','sound']){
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
function home(){player?hub():welcome()}
function welcome(){
 show(`<div class="landing"><section class="intro"><div class="tag">GST E-FILING • INDIA</div><h1>Level up<br>your <em>GST.</em></h1><p>Master 127 questions, build your streak and climb the rankings with friends.</p>
 <div class="art" aria-hidden="true"><div class="orbit"></div><div class="tile"><b>ϟ</b></div><strong>✦</strong><strong>✦</strong><strong>✧</strong></div></section>
 <form class="card" onsubmit="join(event)"><small>PLAYER SETUP</small><h2>Choose your player</h2>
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
 player=await play('state')||await play('join',{name,face});hub()
 })
}
function resume(){task(async()=>{
 if(await ensure())player=await play('state')
 if(player)hub();else notify('No saved player in this browser yet.')
})}
function hub(){
 let list=ranked(),n=list.length,levels=Math.ceil(bank.length/10),current=Math.min(levels,1+Math.floor(n/10)),done=n===bank.length
 let saved=player.runs.find(r=>r.mode!=='Campaign'&&r.pos<r.ids.length)
 show(`<div class="row"><h2>${faces[player.face]} ${esc(player.name)}</h2><button onclick="dashboard()">My stats ↗</button></div>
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
 let res=await fetch('data/questions.json');bank=await res.json()
 if(PROJECT_URL&&PUBLIC_KEY)db=supabase.createClient(PROJECT_URL,PUBLIC_KEY)
 if(db&&await ensure())player=await play('state')
 home()
 }catch(e){welcome();notify('Setup or connection error. '+e.message)}
})

