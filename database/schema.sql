begin;
create schema game;
revoke all on schema game from public,anon,authenticated;
create table game.bank(q int primary key, key int check(key between 0 and 3), note text, flag boolean);
create table game.players(uid uuid primary key references auth.users on delete cascade, nickname text not null check(length(trim(nickname)) between 1 and 24), face int not null check(face between 0 and 5));
create table game.runs(id uuid primary key default gen_random_uuid(), player uuid references game.players on delete cascade, mode text not null, ids int[] not null, pos int default 0, hits int default 0, streak int default 0, peak int default 0, milestones int[] default '{}',created timestamptz default clock_timestamp());
create index on game.runs(player,created);
create table game.events(seq bigint generated always as identity primary key, player uuid references game.players on delete cascade, run uuid references game.runs on delete cascade,q int references game.bank, choice int not null check(choice between 0 and 3),ok boolean, ranked boolean,xp int,at timestamptz default clock_timestamp(),unique(run,q));
create unique index first_attempt on game.events(player,q) where ranked;
create index on game.events(player,seq);
create index on game.events(at) where ranked;
create table game.badges(player uuid references game.players on delete cascade, title text,primary key(player,title));
alter table game.bank enable row level security;
alter table game.players enable row level security;
alter table game.runs enable row level security;
alter table game.events enable row level security;
alter table game.badges enable row level security;
create table public.pulse(id uuid primary key default gen_random_uuid(), stamp timestamptz default clock_timestamp());
alter table public.pulse enable row level security;
revoke all on public.pulse from public,anon,authenticated;
grant select on public.pulse to anon,authenticated;
create policy watch on public.pulse for select to anon,authenticated using(true);
alter publication supabase_realtime add table public.pulse;

create function public.play(action text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,game as $$
declare
 u uuid:=auth.uid(); p players; r runs; b bank; n int; total int; lvl int; m text; pool int[]; hit boolean; gain int:=0; a int; badges_new text[]:='{}'; recovered int;
begin
 if u is null then raise exception 'Sign in first'; end if;
 if action='join' then
 insert into players values(u,trim(payload->>'name'),(payload->>'face')::int);
 insert into public.pulse default values;
 end if;
 select * into p from players where uid=u for update;
 if not found then return null; end if;
 select count(*) into total from bank;
 if total=0 then raise exception 'Import the answer key first'; end if;
 select count(*) into n from events where player=u and ranked;
 if action='start' then
 m:=payload->>'mode'; lvl:=(payload->>'level')::int;
 if m in ('Campaign','Replay') and lvl between 1 and (total+9)/10 then
 if (m='Campaign' and (n/10+1<>lvl or n=total)) or (m='Replay' and least(total,lvl*10)>n) then raise exception 'Level unavailable'; end if;
 select array_agg(q order by q) into pool from bank where (q-1)/10+1=lvl;
 if m='Campaign' then
 select * into r from runs where player=u and mode=m and ids=pool;
 if found then return to_jsonb(r); end if;
 end if;
 elsif m='Quick Practice' then
 pool:=array(select q from bank where q<=(n/10+1)*10 order by random() limit 10);
 elsif m='Mistake Vault' then
 pool:=array(select q from (select distinct on(q) q,ok from events where player=u order by q,seq desc) t where not ok order by random());
 elsif m='Final Boss' and n=total then
 pool:=array(select q from bank order by random() limit 30);
 else raise exception 'Mode unavailable'; end if;
 if coalesce(cardinality(pool),0)=0 then raise exception 'No questions available'; end if;
 insert into runs(player,mode,ids) values(u,m,pool) returning * into r;
 return to_jsonb(r);
 elsif action='answer' then
 select * into strict r from runs where player=u and id=(payload->>'run')::uuid;
 if (payload->>'q')::int is distinct from r.ids[r.pos+1] or r.pos>=cardinality(r.ids) then raise exception 'Already submitted. Resume your game.'; end if;
 select * into strict b from bank where q=r.ids[r.pos+1];
 a:=(payload->>'choice')::int; hit:=a=b.key;
 r.pos:=r.pos+1; r.hits:=r.hits+hit::int;
 r.streak:=case when hit then r.streak+1 else 0 end;
 r.peak:=greatest(r.peak,r.streak);
 if r.mode='Campaign' then
 if b.q<>n+1 then raise exception 'Out of sequence'; end if;
 n:=n+1;
 gain:=100*hit::int;
 if r.streak in (3,5,10) and not r.streak=any(r.milestones) then
 gain:=gain+case r.streak when 3 then 50 when 5 then 100 else 250 end;
 r.milestones:=array_append(r.milestones,r.streak);
 end if;
 if r.hits=10 then gain:=gain+200; end if;
 if n=1 and hit then badges_new:=array_append(badges_new,'First Blood'); end if;
 if n=10 then badges_new:=array_append(badges_new,'Getting Started'); end if;
 if r.hits=10 then badges_new:=badges_new||array['Sharpshooter','Unstoppable']; end if;
 if n*2>=total then badges_new:=array_append(badges_new,'Halfway Hero'); end if;
 if n=total then badges_new:=array_append(badges_new,'The Scholar'); end if;
 insert into public.pulse default values;
 delete from public.pulse where stamp<now()-interval '1 day';
 elsif r.mode='Final Boss' and r.pos=cardinality(r.ids) and r.hits*10>=r.pos*9 then
 badges_new:=array_append(badges_new,'Final Boss Slayer');
 end if;
 update runs set pos=r.pos,hits=r.hits,peak=r.peak,streak=r.streak,milestones=r.milestones where id=r.id;
 insert into events(player,run,q,choice,ok,ranked,xp) values(u,r.id,b.q,a,hit,r.mode='Campaign',gain);
 select count(distinct e.q) into recovered from events e where e.player=u and e.ok and exists(select from events f where f.player=u and f.q=e.q and not f.ok and f.seq<e.seq);
 if recovered>=10 then badges_new:=array_append(badges_new,'Comeback King'); end if;
 insert into badges select u,unnest(badges_new) on conflict do nothing;
 end if;
 return jsonb_build_object('name',p.nickname,'face',p.face,
 'badges',coalesce((select jsonb_agg(title) from badges where player=u),'[]'),
 'runs',coalesce((select jsonb_agg(to_jsonb(t) order by created desc) from runs t where player=u and (pos>0 or mode='Campaign')),'[]'),
 'events',coalesce((select jsonb_agg(jsonb_build_object('q',e.q,'choice',choice,'ok',ok,'xp',xp,'at',at,'run',run,'ranked',ranked,'key',k.key,'note',note,'flag',flag) order by seq) from events e join bank k using(q) where player=u),'[]'));
end $$;
revoke all on function public.play(text,jsonb) from public,anon;
grant execute on function public.play(text,jsonb) to authenticated;

create function public.board(period text) returns jsonb language sql stable security definer set search_path=pg_catalog,game as $$
with stats as (
select uid,nickname,face,count(e.q)::int attempts,
coalesce(sum(xp) filter(where at>=case period when 'Today' then date_trunc('day',now(),'UTC') when 'Weekly' then date_trunc('week',now(),'UTC') else '-infinity'::timestamptz end),0) points,
coalesce(avg(ok::int)*100,0) accuracy,
coalesce((select max(peak) from runs where player=uid and mode='Campaign'),0) peak,
(select count(*) from runs where player=uid and mode='Campaign' and pos=cardinality(ids)) completed
from players left join events e on player=uid and ranked group by uid),
ordered as (select nickname,face,uid=auth.uid() as mine,points,accuracy,peak,completed,least(attempts/10+1,(select (count(*)+9)/10 from bank)) as level,
row_number() over(order by points desc,accuracy desc,completed desc,uid) as rank from stats)
select coalesce(jsonb_agg(ordered order by rank),'[]') from ordered
$$;
grant execute on function public.board(text) to anon,authenticated;
commit;
