-- Textos de SERPENTINA según el juego real (spec 09).
update public.games
set
  short_description = 'Crece sin morder tu cola ni tocar los bordes.',
  long_description = 'Una serpiente de luz recorre la grilla en busca de fruta de neón. Cada bocado la alarga y cada cinco sube el nivel y la velocidad. Si toca un borde o su cuerpo, se acabó.'
where id = 'serpentina';
