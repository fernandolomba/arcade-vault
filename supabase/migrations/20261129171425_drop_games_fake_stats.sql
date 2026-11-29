-- SPEC 06: "Partidas" y "Mejor global" se calculan en public.game_stats.
alter table public.games
  drop column best,
  drop column plays;
