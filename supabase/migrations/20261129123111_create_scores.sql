-- SPEC 06: puntuaciones y estadísticas por juego.
create table public.scores (
  id bigint generated always as identity primary key,
  game_id text not null references public.games (id),
  player_name text not null check (
    char_length(player_name) between 1 and 10
    and player_name = upper(player_name)
    and player_name !~ '^\s|\s$'
  ),
  score integer not null check (score between 0 and 10000000),
  created_at timestamptz not null default now()
);

create index scores_game_rank_idx on public.scores (game_id, score desc, created_at, id);
create index scores_rank_idx on public.scores (score desc, created_at, id);
create index scores_recent_idx on public.scores (created_at desc);

-- Los roles públicos leen e insertan; solo pueden fijar estas tres columnas.
alter table public.scores enable row level security;

revoke all on table public.scores from anon, authenticated;
grant select on table public.scores to anon, authenticated;
grant insert (game_id, player_name, score) on table public.scores to anon, authenticated;

create policy "scores: lectura pública"
  on public.scores
  for select
  to anon, authenticated
  using (true);

create policy "scores: inserción pública"
  on public.scores
  for insert
  to anon, authenticated
  with check (score between 0 and 10000000);

-- security_invoker: la vista respeta la RLS de quien la consulta.
create view public.game_stats
  with (security_invoker = true) as
select
  g.id as game_id,
  count(s.id)::integer as plays,
  max(s.score) as best
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

revoke all on table public.game_stats from anon, authenticated;
grant select on table public.game_stats to anon, authenticated;
