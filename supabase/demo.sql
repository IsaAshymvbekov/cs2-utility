-- DEMO CONTENT for development and design work. Do not run on production. Safe to run again.
-- Every row is a labelled placeholder: names, callouts, positions, steps and key sequences are
-- made up, and verification = 'demo' means the database refuses to mark it verified.
delete from lineups where verification = 'demo';
delete from map_callouts where slug like 'demo-%';

insert into map_callouts (map_id, slug, name, alt_names, description)
select m.id, a.slug, a.name, a.alt, a.description
from maps m, (values
  ('demo-start-1', '{"en": "Demo spot 1", "ru": "Демо-точка 1"}'::jsonb, '{}'::text[], null::jsonb),
  ('demo-start-2', '{"en": "Demo spot 2", "ru": "Демо-точка 2"}', '{}', null),
  ('demo-landing', '{"en": "Demo ledge", "ru": "Демо-карниз"}', '{}', '{"en": "Where the grenade physically stops.", "ru": "Место, где граната физически останавливается."}'),
  ('demo-target',  '{"en": "Demo window", "ru": "Демо-окно"}', '{"Demo sniper spot","Демо-снайперская"}', '{"en": "The spot this throw is meant for.", "ru": "Точка, ради которой делается бросок."}'),
  ('demo-side',    '{"en": "Demo stairs", "ru": "Демо-лестница"}', '{}', null),
  ('demo-rotate',  '{"en": "Demo passage", "ru": "Демо-проход"}', '{}', null)) as a (slug, name, alt, description)
where m.slug in ('mirage', 'inferno', 'dust2');

-- Ids end in the row number, which the statements below read back. Row 0 is the complete
-- example with pictures, coverage and a second throw.
insert into lineups (id, map_id, grenade_id, side, bombsite, difficulty, name, description, tip,
  start_callout_id, landing_callout_id, target_callout_id, start_level_id, landing_level_id, target_level_id,
  start_x, start_y, landing_x, landing_y, target_x, target_y, verification, created_at)
select d.id, d.map_id, d.grenade_id,
  (array['t', 'ct'])[1 + n % 2]::team_side,
  (array['a', 'b', null])[1 + (n / 3) % 3]::bombsite,
  (case when n = 0 then 'medium' else (array['easy', 'medium', 'hard'])[1 + (n / 4) % 3] end)::difficulty,
  case when n = 0 then '{"en": "Demo: full example smoke", "ru": "Демо: полный пример смока"}'::jsonb
       else jsonb_build_object('en', 'Demo ' || (d.grenade_name ->> 'en') || ' ' || n, 'ru', 'Демо: ' || (d.grenade_name ->> 'ru') || ' ' || n) end,
  '{"en": "Placeholder. A real lineup says here what it blocks and when to use it.", "ru": "Заглушка. В настоящей раскидке здесь написано, что она закрывает и когда её бросать."}',
  case when n = 0 then '{"en": "Demo tip: a real lineup explains the most common mistake here.", "ru": "Демо-совет: в настоящей раскидке здесь описана самая частая ошибка."}'::jsonb end,
  s.id, l.id, e.id, lv.id, lv.id, lv.id,
  0.2 + (n % 7) * 0.08, 0.3 + (n % 5) * 0.09, 0.52, 0.48, 0.5, 0.5, 'demo', now() - n * interval '1 hour'
from (
  select ('00000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid as id, n,
         m.id as map_id, g.id as grenade_id, g.name as grenade_name
  from generate_series(0, 36) n
  join maps m on m.slug = case when n = 0 then 'mirage' else (array['mirage', 'inferno', 'dust2'])[1 + n % 3] end
  join grenades g on g.slug = (array['smoke', 'molotov', 'flash', 'he'])[1 + n % 4]
) d
join map_callouts s on s.map_id = d.map_id and s.slug = 'demo-start-' || (1 + n % 2)
join map_callouts l on l.map_id = d.map_id and l.slug = 'demo-landing'
join map_callouts e on e.map_id = d.map_id and e.slug = 'demo-target'
join map_levels lv on lv.map_id = d.map_id;

insert into lineup_coverage_areas (lineup_id, map_id, callout_id, role)
select d.id, d.map_id, c.id, r.role::coverage_role
from (select id, map_id, right(id::text, 12)::int as n from lineups where verification = 'demo') d
join (values ('demo-target', 'primary', false), ('demo-side', 'secondary', true), ('demo-rotate', 'blocks', true)) r (slug, role, example_only)
  on not r.example_only or d.n = 0
join map_callouts c on c.map_id = d.map_id and c.slug = r.slug;

insert into lineup_steps (lineup_id, position, stage, instruction)
select d.id, s.position, s.stage::step_stage, s.instruction
from (select id, map_id, right(id::text, 12)::int as n from lineups where verification = 'demo') d, (values
  (1, 'start_position', '{"en": "Stand in the marked spot and press against the crates.", "ru": "Встаньте в отмеченную точку и прижмитесь к ящикам."}'::jsonb),
  (2, 'crosshair',      '{"en": "Aim at the circled corner of the window.", "ru": "Наведите прицел на обведённый угол окна."}'),
  (3, 'throw',          '{"en": "Follow the key sequence without moving the crosshair.", "ru": "Повторите последовательность клавиш, не сдвигая прицел."}'),
  (4, 'result',         '{"en": "The grenade stops on the ledge and covers the window.", "ru": "Граната останавливается на карнизе и закрывает окно."}')) as s (position, stage, instruction);

-- Original drawings served with the web preview, not game screenshots.
insert into lineup_screenshots (lineup_id, step_id, storage_path, description, annotations, verification, width_px, height_px)
select d.id, st.id, 'demo/' || i.file, i.description, i.annotations, 'demo', 1280, 720
from (select id, map_id, right(id::text, 12)::int as n from lineups where verification = 'demo') d
join lineup_steps st on st.lineup_id = d.id
join (values
  ('start_position', 'position.webp',  '{"en": "Demo drawing: where to stand", "ru": "Демо-рисунок: где стоять"}'::jsonb,
   '[{"type": "circle", "x": 0.27, "y": 0.8, "r": 0.07}]'::jsonb),
  ('crosshair', 'crosshair.webp', '{"en": "Demo drawing: where to aim", "ru": "Демо-рисунок: куда целиться"}',
   '[{"type": "circle", "x": 0.414, "y": 0.417, "r": 0.05}, {"type": "crosshair", "x": 0.414, "y": 0.417}]'),
  ('throw', 'throw.webp', '{"en": "Demo drawing: direction of movement", "ru": "Демо-рисунок: направление движения"}',
   '[{"type": "arrow", "x": 0.36, "y": 0.93, "x2": 0.47, "y2": 0.66}]'),
  ('result', 'result.webp', '{"en": "Demo drawing: where the smoke lands", "ru": "Демо-рисунок: где встаёт смок"}',
   '[]')) as i (stage, file, description, annotations) on i.stage = st.stage::text
where d.n = 0;

insert into lineup_throw_mechanics (lineup_id, position, throw_technique_id, movement, direction, requires_jump, requires_crouch, release_timing)
select d.id, v.position, t.id, v.movement::throw_movement, v.direction::throw_direction, v.jump, v.crouch, v.timing
from (select id, map_id, right(id::text, 12)::int as n from lineups where verification = 'demo') d
join (values
  ('w-jump-throw', 1, 'run',  'forward', true,  false, '{"en": "Not measured: this is demo content.", "ru": "Не измерено: это демо-контент."}'::jsonb),
  ('left-click',   1, 'none', null,      false, false, null),
  ('crouch-throw', 1, 'none', null,      false, true,  null)) as v (technique, position, movement, direction, jump, crouch, timing)
  on v.technique = case when d.n = 0 then 'w-jump-throw' else (array['left-click', 'w-jump-throw', 'crouch-throw'])[1 + (d.n / 3) % 3] end
join throw_techniques t on t.slug = v.technique
union all
select d.id, 2, t.id, 'none', null, false, true, null
from (select id, map_id, right(id::text, 12)::int as n from lineups where verification = 'demo') d join throw_techniques t on t.slug = 'crouch-throw' where d.n = 0;

insert into lineup_actions (lineup_id, mechanics_id, beat, sort_order, input, action)
select m.lineup_id, m.id, a.beat, a.sort_order, a.input::throw_input, a.action::throw_action
from lineup_throw_mechanics m
join lineups d on d.id = m.lineup_id and d.verification = 'demo'
join throw_techniques t on t.id = m.throw_technique_id
join (values
  ('w-jump-throw', 1, 0, 'primary_attack', 'hold'),
  ('w-jump-throw', 2, 0, 'forward', 'hold'),
  ('w-jump-throw', 2, 1, 'jump', 'press'),
  ('w-jump-throw', 3, 0, 'primary_attack', 'release'),
  ('w-jump-throw', 4, 0, 'forward', 'release'),
  ('left-click',   1, 0, 'primary_attack', 'hold'),
  ('left-click',   2, 0, 'primary_attack', 'release'),
  ('crouch-throw', 1, 0, 'crouch', 'hold'),
  ('crouch-throw', 2, 0, 'primary_attack', 'hold'),
  ('crouch-throw', 3, 0, 'primary_attack', 'release'),
  ('crouch-throw', 4, 0, 'crouch', 'release')) as a (technique, beat, sort_order, input, action) on a.technique = t.slug;

update lineups set status = 'published', published_at = created_at where verification = 'demo';
