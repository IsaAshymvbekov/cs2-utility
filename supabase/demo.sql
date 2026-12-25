-- DEMO CONTENT for local development and design work. Do not run on production.
-- Every row is a labelled placeholder: names, callouts, positions and steps are made up,
-- and verification = 'demo' means the database refuses to mark it verified.
insert into map_areas (map_id, slug, name)
select m.id, a.slug, a.name
from maps m, (values
  ('demo-start-1', '{"en": "Demo spot 1", "ru": "Демо-точка 1"}'::jsonb),
  ('demo-start-2', '{"en": "Demo spot 2", "ru": "Демо-точка 2"}'::jsonb),
  ('demo-target',  '{"en": "Demo target", "ru": "Демо-цель"}'::jsonb)) as a (slug, name)
where m.slug in ('mirage', 'inferno', 'dust2');

with inserted as (
  insert into lineups (map_id, grenade_id, throw_technique_id, side, bombsite, difficulty, name, aim_description,
    start_area_id, target_area_id, start_level_id, target_level_id,
    start_x, start_y, target_x, target_y, verification, created_at)
  select m.id, g.id, tt.id,
    (array['t', 'ct'])[1 + n % 2]::team_side,
    (array['a', 'b', null])[1 + (n / 3) % 3]::bombsite,
    (array['easy', 'medium', 'hard'])[1 + (n / 4) % 3]::difficulty,
    jsonb_build_object('en', 'Demo ' || (g.name ->> 'en') || ' ' || n, 'ru', 'Демо: ' || (g.name ->> 'ru') || ' ' || n),
    '{"en": "Placeholder text. A real lineup describes the exact reference point here.", "ru": "Текст-заглушка. В настоящей раскидке здесь описан точный ориентир."}',
    s.id, e.id, lv.id, lv.id,
    0.2 + (n % 7) * 0.08, 0.3 + (n % 5) * 0.09, 0.5, 0.5, 'demo', now() - n * interval '1 hour'
  from generate_series(1, 36) n
  join maps m on m.slug = (array['mirage', 'inferno', 'dust2'])[1 + n % 3]
  join grenades g on g.slug = (array['smoke', 'molotov', 'flash', 'he'])[1 + n % 4]
  join throw_techniques tt on tt.slug = (array['left-click', 'jump-throw', 'run-throw'])[1 + (n / 3) % 3]
  join map_areas s on s.map_id = m.id and s.slug = 'demo-start-' || (1 + n % 2)
  join map_areas e on e.map_id = m.id and e.slug = 'demo-target'
  join map_levels lv on lv.map_id = m.id
  returning id
)
insert into lineup_steps (lineup_id, position, instruction)
select i.id, s.position, s.instruction
from inserted i, (values
  (1, '{"en": "Stand in the starting position.", "ru": "Встаньте на исходную позицию."}'::jsonb),
  (2, '{"en": "Align your crosshair with the reference point.", "ru": "Наведите прицел на ориентир."}'::jsonb),
  (3, '{"en": "Perform the movement shown for this throw.", "ru": "Выполните указанное движение."}'::jsonb),
  (4, '{"en": "Throw the grenade.", "ru": "Бросьте гранату."}'::jsonb)) as s (position, instruction);

update lineups set status = 'published', published_at = created_at where verification = 'demo';
