const vault=()=>[...new Map(player.events.map(e=>[e.q,e])).values()].filter(e=>!e.ok)
const correct=list=>list.filter(e=>e.ok).length
function dashboard(){
 let list=ranked(),n=list.length,c=correct(list),miss=vault(),runs=player.runs.filter(r=>r.mode==='Campaign')
 let topics=[...new Set(list.map(e=>bank[e.q-1].topic))].map(t=>{
 let a=list.filter(e=>bank[e.q-1].topic===t);return [t,correct(a),a.length]
 }).sort((a,b)=>b[1]/b[2]-a[1]/a[2])
 show(`<button onclick="hub()">← Home</button><h2>My performance</h2><p>Campaign totals • Accuracy and XP count first attempts only.</p>
 <div class="levels">${Object.entries({'XP':sum(list),Completion:pct(n,bank.length),Attempted:n,Remaining:bank.length-n,Correct:c,Incorrect:n-c,Accuracy:pct(c,n),'Best streak':Math.max(0,...runs.map(r=>r.peak)),Levels:runs.filter(r=>r.pos===r.ids.length).length,'Mastered¹':new Set(player.events.map(e=>e.q)).size-miss.length}).map(([k,v])=>`<section class="card"><small>${k}</small><h2>${v}</h2></section>`).join('')}</div>
 <p>¹ Latest attempt correct, across all modes.</p>
 <h3>Achievements · ${player.badges.length}/8</h3><div class="grid">${['First Blood','Getting Started','Sharpshooter','Unstoppable','Halfway Hero','Comeback King','The Scholar','Final Boss Slayer'].map((b,i)=>`<section class="card">${player.badges.includes(b)?'🏆':'○'} ${b}<p>${['Ace the first campaign question','Finish Level 1','Perfect full level','10 in a row in campaign','Finish half the questions','Recover 10 different mistakes','Finish the campaign','Score 90% on Final Boss'][i]}</p></section>`).join('')}</div>
 <h3>Topics · strongest to weakest</h3>${topics.map(([t,h,a])=>`${esc(t)} · ${h}/${a}<progress value="${h}" max="${a}"></progress>`).join('')}
 <h3>Campaign review</h3>${runs.map(r=>`<details><summary>Level ${bank[r.ids[0]-1].level} · ${r.hits}/${r.pos} correct</summary>${review(list.filter(e=>e.run===r.id))}</details>`).join('')}
 <h3>Mistake Vault · ${miss.length}</h3>${review(miss)}
 <h3>Recent activity</h3>${player.events.slice(-10).reverse().map(e=>`<p>${new Date(e.at).toLocaleString()} · ${player.runs.find(r=>r.id===e.run).mode} · Q${e.q} ${e.ok?'✓':'✕'} · +${e.xp} XP</p>`).join('')}`)
}
