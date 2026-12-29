let run,order
function start(mode,level){task(async()=>round(await play('start',{mode,level,paper})))}
function round(r,feedback){
 run=r
 if(!feedback&&r.pos===r.ids.length)return summary()
 let i=r.pos-Number(!!feedback),q=byId[r.ids[i]]
 if(!feedback){
 order=q.options.map((_,j)=>j)
 for(let j=order.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
 }
 show(`<article><div class="row"><button onclick="hub()">← Home</button><b>${paper?sum(ranked()):(player.overview||[]).reduce((s,x)=>s+x.xp,0)} XP</b><b>🔥 ${r.streak}</b></div>
 <div class="row"><b>${r.mode} · Level ${q.level}</b><span>${i+1} / ${r.ids.length}</span></div>
 <progress value="${r.pos}" max="${r.ids.length}"></progress>
 <section class="card"><small>P${label(q.paper)} · Q${q.number} · ${esc(q.topic)} · ${q.difficulty}</small><h2>${esc(q.question)}</h2>
 ${/both a and b|of the above|both|these|neither|either|only [abc]/i.test(q.options.join(' '))?'<p>References use the original letters. “Above” means the other options.</p>':''}
 ${q.review&&!feedback?'<p>Source mismatch · This review card carries no XP and won’t affect accuracy or streak.</p><button class="primary" onclick="submitChoice(0)">Show source note</button>':''}
 ${order.map(j=>`<button class="option ${feedback?feedback.keys.includes(j)?'right':!q.review&&j===feedback.choice?'wrong':'':''}" ${feedback||q.review?'disabled':''} onclick="submitChoice(${j})"><b>${'abcd'[j] + ' · ' + (j+1)}</b> ${esc(q.options[j])} ${feedback&&feedback.keys.includes(j)?'✓':feedback&&!q.review&&j===feedback.choice?'✕':''}</button>`).join('')}
 ${feedback?`<div role="status"><h3>${q.review?'Review only':feedback.ok?'Correct':'Review the highlighted answer'} · +${feedback.xp} XP</h3>${feedback.flag?'<b class="warn">Check the source • Ambiguous printed choices</b>':''}<p>${esc(feedback.note)}</p></div>
 <button class="primary" onclick="round(run)">${r.pos===r.ids.length?'See results':'Next question'} →</button>`:''}</section></article>`)
 if(feedback)$('.primary').scrollIntoView({block:'nearest'})
}
function submitChoice(choice){
 let q=run.ids[run.pos],id=run.id
 task(async()=>{
 let old=player.badges
 player=await play('answer',{run:id,q,choice,paper})
 let e=player.events.find(x=>x.run===id&&x.q===q)
 round(player.runs.find(r=>r.id===id),e)
 let fresh=player.badges.filter(x=>!old.includes(x))
 if(fresh.length)notify('🏆 '+fresh.map(badgeName).join(' • '))
 if(e.ok!==null)chime(e.ok)
 })
}
function review(list){
 return list.map(e=>{let q=byId[e.q];return `<details><summary>${q.review?'○':e.ok?'✓':'✕'} P${label(q.paper)} · Q${q.number} · ${esc(q.question)}</summary><p>Your answer — ${q.review?"Unscored":esc(q.options[e.choice])}<br>PDF key — ${q.review?"See note":esc(q.options[e.keys[0]])}</p>${e.flag?'⚠ ':''}${esc(e.note)}</details>`}).join('')
}
function summary(){
 let list=player.events.filter(e=>e.run===run.id),l=byId[run.ids[0]].level,scored=list.filter(e=>e.ok!==null).length
 show(`<article class="card"><small>${run.mode} COMPLETE</small><h1 class="win">${pct(run.hits,scored)}</h1>
 <h2>${run.hits} correct · ${scored-run.hits} missed</h2><p>+${sum(list)} XP · Best streak ${run.peak}</p>
 ${run.mode==='Campaign'&&l*10<bank.length?`<button class="primary" onclick="start('Campaign',${l+1})">Play Level ${l+1} →</button>`:''}
 <button onclick="hub()">Back to home</button><h3>Answer review</h3>${review(list)}</article>`)
}
