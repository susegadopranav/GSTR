const vault=()=>[...new Map(player.events.map(e=>[e.q,e])).values()].filter(e=>e.ok===false)
const correct=list=>list.filter(e=>e.ok).length
function dashboard(){
 let list=ranked(),n=list.length,scored=list.filter(e=>e.ok!==null).length,c=correct(list),miss=vault(),runs=player.runs.filter(r=>r.mode==='Campaign')
 let topics=[...new Set(list.filter(e=>e.ok!==null).map(e=>byId[e.q].topic))].map(t=>{
 let a=list.filter(e=>e.ok!==null&&byId[e.q].topic===t);return [t,correct(a),a.length]
 }).sort((a,b)=>b[1]/b[2]-a[1]/a[2])
 show(`<button onclick="hub()">← Home</button><h2>${esc(title(paper))}</h2><p>Campaign totals • Accuracy and XP count first attempts only.</p>
 <div class="levels">${Object.entries({'XP':sum(list),Completion:pct(n,bank.length),Attempted:n,Remaining:bank.length-n,Correct:c,Incorrect:scored-c,Accuracy:pct(c,scored),'Best streak':Math.max(0,...runs.map(r=>r.peak)),Levels:runs.filter(r=>r.pos===r.ids.length).length,'Mastered¹':new Set(player.events.filter(e=>e.ok!==null).map(e=>e.q)).size-miss.length}).map(([k,v])=>`<section class="card"><small>${k}</small><h2>${v}</h2></section>`).join('')}</div>
 <p>¹ Latest attempt correct, across all modes.</p>
 <h3>Goan achievements · ${player.badges.length}/8</h3><div class="grid badge-grid">${goaBadges.map(b=>{let earned=player.badges.includes(b.id);return `<section class="card achievement ${earned?'earned':'locked'}"><div class="achievement-top"><span class="badge-icon" aria-hidden="true">${b.icon}</span><small>${earned?'✓ Unlocked':'Locked'}</small></div><h3>${esc(b.name)}</h3><p>${esc(b.hint)}</p></section>`}).join('')}</div>
 <h3>Topics · strongest to weakest</h3>${topics.map(([t,h,a])=>`${esc(t)} · ${h}/${a}<progress value="${h}" max="${a}"></progress>`).join('')}
 <h3>Campaign review</h3>${runs.map(r=>`<details><summary>Level ${byId[r.ids[0]].level} · ${r.hits}/${r.pos} correct</summary>${review(list.filter(e=>e.run===r.id))}</details>`).join('')}
 <h3>Mistake Vault · ${miss.length}</h3>${review(miss)}
 <h3>Recent activity</h3>${player.events.slice(-10).reverse().map(e=>`<p>${new Date(e.at).toLocaleString()} · ${player.runs.find(r=>r.id===e.run).mode} · Q${byId[e.q].number} ${e.ok===null?'○':e.ok?'✓':'✕'} · +${e.xp} XP</p>`).join('')}`)
}
