-- SPEC game-jam/frogger/01-frogger-core: alta de FROGGER en el catálogo.
-- La spec pedía el color `lime`, que la restricción de `games.color` no admite:
-- se usa `green`, el verde del tema.
insert into public.games
  (id, title, short_description, long_description, category, cover, color, sort_order)
values
  (
    'frogger',
    'FROGGER',
    'Cruza la carretera y el río sin convertirte en papilla.',
    'Guía a tu rana a través de una carretera repleta de coches y un río de troncos y tortugas flotantes. Llena las cinco bocas del otro lado para completar la ronda; cada nivel acelera el tráfico y acorta el tiempo. Tres vidas y mucho asfalto por delante.',
    'ARCADE',
    'cover-frogger',
    'green',
    9
  );
