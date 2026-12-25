-- Reference data only. No lineups, coordinates or radar images are seeded.
-- is_active_duty reflects the pool reported in December 2026; change it in the admin, not in code.
insert into maps (slug, name, is_active_duty, status, sort_order) values
  ('ancient',  'Ancient',  true,  'published', 10),
  ('anubis',   'Anubis',   true,  'published', 20),
  ('cache',    'Cache',    true,  'published', 30),
  ('dust2',    'Dust2',    true,  'published', 40),
  ('inferno',  'Inferno',  true,  'published', 50),
  ('mirage',   'Mirage',   true,  'published', 60),
  ('nuke',     'Nuke',     true,  'published', 70),
  ('overpass', 'Overpass', false, 'published', 80),
  ('train',    'Train',    false, 'published', 90),
  ('vertigo',  'Vertigo',  false, 'published', 100);

insert into map_levels (map_id, name, sort_order)
select id, '{"en": "Main", "ru": "Основной"}'::jsonb, 0 from maps where slug not in ('nuke', 'vertigo')
union all
select id, '{"en": "Upper", "ru": "Верхний"}'::jsonb, 0 from maps where slug in ('nuke', 'vertigo')
union all
select id, '{"en": "Lower", "ru": "Нижний"}'::jsonb, 1 from maps where slug in ('nuke', 'vertigo');

insert into grenades (slug, name, sort_order) values
  ('smoke',   '{"en": "Smoke", "ru": "Смок"}', 10),
  ('molotov', '{"en": "Molotov / Incendiary", "ru": "Молотов / Зажигательная"}', 20),
  ('flash',   '{"en": "Flashbang", "ru": "Флешка"}', 30),
  ('he',      '{"en": "HE Grenade", "ru": "Осколочная"}', 40);

insert into throw_techniques (slug, name, sort_order) values
  ('left-click',      '{"en": "Left click", "ru": "Левая кнопка"}', 10),
  ('right-click',     '{"en": "Right click", "ru": "Правая кнопка"}', 20),
  ('both-clicks',     '{"en": "Left + right click", "ru": "Обе кнопки"}', 30),
  ('jump-throw',      '{"en": "Jump throw", "ru": "Бросок в прыжке"}', 40),
  ('run-throw',       '{"en": "Run throw", "ru": "Бросок с разбега"}', 50),
  ('walk-throw',      '{"en": "Walk throw", "ru": "Бросок шагом"}', 60),
  ('run-jump-throw',  '{"en": "Run + jump throw", "ru": "Бросок с разбега в прыжке"}', 70),
  ('crouch-throw',    '{"en": "Crouch throw", "ru": "Бросок сидя"}', 80);
