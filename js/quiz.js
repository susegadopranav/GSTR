let run,order
function start(mode,level){task(async()=>round(await play('start',{mode,level})))}
function round(r,feedback){
 run=r
 if(!feedback&&r.pos===r.ids.length)return summary()
 let i=r.pos-Number(!!feedback),q=bank[r.ids[i]-1]
 if(!feedback){
 order=[0,1,2,3]
 for(let j=3;j;j--){let k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
 }
 show(`<article><div class="row"><button onclick="hub()">← Home</button><b>${sum(ranked())} XP</b><b>🔥 ${r.streak}</b></div>
 <div class="row"><b>${r.mode} · Level ${q.level}</b><span>${i+1} / ${r.ids.length}</span></div>
 <progress value="${r.pos}" max="${r.ids.length}"></progress>
 <section class="card"><small>Q${q.id} · ${esc(q.topic)} · ${q.difficulty}</small><h2>${esc(q.question)}</h2>
 ${/both a and b|of the above/i.test(q.options.join(' '))?'<p>References use the original letters. “Above” means the other options.</p>':''}
 ${order.map(j=>`<button class="option ${feedback?j===feedback.key?'right':j===feedback.choice?'wrong':'':''}" ${feedback?'disabled':''} onclick="submitChoice(${j})"><b>${'abcd'[j]}</b> ${esc(q.options[j])} ${feedback&&j===feedback.key?'✓':feedback&&j===feedback.choice?'✕':''}</button>`).join('')}
 ${feedback?`<div role="status"><h3>${feedback.ok?'Correct':'Review the highlighted answer'} · +${feedback.xp} XP</h3>${feedback.flag?'<b class="warn">Check the source • Scored using the PDF key</b>':''}<p>${esc(feedback.note)}</p></div>
 <button class="primary" onclick="round(run)">${r.pos===r.ids.length?'See results':'Next question'} →</button>`:''}</section></article>`)
 if(feedback)$('.primary').scrollIntoView({block:'nearest'})
}
function submitChoice(choice){
 let q=run.ids[run.pos],id=run.id
 task(async()=>{
 let old=player.badges
 player=await play('answer',{run:id,q,choice})
 let e=player.events.find(x=>x.run===id&&x.q===q)
 round(player.runs.find(r=>r.id===id),e)
 let fresh=player.badges.filter(x=>!old.includes(x))
 if(fresh.length)notify('🏆 '+fresh.join(' • '))
 chime(e.ok)
 })
}
function review(list){
 return list.map(e=>{let q=bank[e.q-1];return `<details><summary>${e.ok?'✓':'✕'} Q${q.id} · ${esc(q.question)}</summary><p>Your answer — ${esc(q.options[e.choice])}<br>PDF key — ${esc(q.options[e.key])}</p>${e.flag?'⚠ ':''}${esc(e.note)}</details>`}).join('')
}
function summary(){
 let list=player.events.filter(e=>e.run===run.id),l=bank[run.ids[0]-1].level
 show(`<article class="card"><small>${run.mode} COMPLETE</small><h1 class="win">${pct(run.hits,run.pos)}</h1>
 <h2>${run.hits} correct · ${run.pos-run.hits} missed</h2><p>+${sum(list)} XP · Best streak ${run.peak}</p>
 ${run.mode==='Campaign'&&l*10<bank.length?`<button class="primary" onclick="start('Campaign',${l+1})">Play Level ${l+1} →</button>`:''}
 <button onclick="hub()">Back to home</button><h3>Answer review</h3>${review(list)}</article>`)
}
