function leader(period='All time'){
 if(!db)return notify('Configure Supabase to view shared rankings.')
 show(`<button onclick="home()">← Home</button><h2>Rankings</h2><div class="grid">${['All time','Weekly','Today'].map(p=>`<button aria-pressed="${period===p}" onclick="leader('${p}')">${p}</button>`).join('')}</div><p>XP for this period • Other stats are lifetime campaign records. UTC, weeks start Monday.</p><section id="scores">Loading…</section>`)
 let view=screen,serial=0
 async function refresh(){
 let request=++serial
 let {data,error}=await db.rpc('board',{period})
 if(view!==screen||request!==serial)return
 $('#scores').innerHTML=error?esc(error.message):data.length?data.map(x=>`<section class="card ${x.mine?'mine':''}"><div class="row"><b>#${x.rank} &nbsp; ${faces[x.face]} ${esc(x.nickname)} ${x.mine?'(you)':''}</b><b>${x.points} XP</b></div>Level ${x.level} · ${Number(x.accuracy).toFixed(1)}% accuracy · ${x.completed} completed · Best streak ${x.peak}</section>`).join(''):'No players yet.'
 }
 room=db.channel('scores-'+view).on('postgres_changes',{event:'INSERT',schema:'public',table:'pulse'},refresh).subscribe(status=>{if(status==='SUBSCRIBED')refresh()})
 timer=setInterval(refresh,30000);refresh()
}
