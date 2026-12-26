-- Fills in the "Top Mid smoke" draft on Mirage. It stays a draft, not verified, until staff publish it.
-- Throw facts agree across several public guides; the wording and drawings are our own.
-- Safe to run again: a draft that already has steps is left alone.
do $$
declare
  v_id    uuid := '00000000-0000-4000-b000-000000000003';
  v_map   uuid;
  v_start uuid;
  v_top   uuid;
  v_step  uuid;
  v_throw uuid;
  r       record;
begin
  select map_id into v_map from lineups where id = v_id;
  if v_map is null then
    raise exception 'The Mirage drafts are not installed';
  end if;
  if exists (select 1 from lineup_steps where lineup_id = v_id) or exists (select 1 from lineup_throw_mechanics where lineup_id = v_id) then
    raise notice 'This draft already has content. Nothing was changed.';
    return;
  end if;
  select id into strict v_start from map_callouts where map_id = v_map and slug = 't-spawn';
  select id into strict v_top from map_callouts where map_id = v_map and slug = 'top-mid';

  update lineups set difficulty = 'easy', start_callout_id = v_start, landing_callout_id = v_top, target_callout_id = v_top,
    name = '{"ru": "Топ мид со спавна T", "en": "Top Mid from T Spawn"}',
    description = '{"ru": "Помогает команде выйти на топ мид: CT хуже видят, кто переходит.", "en": "Helps your team reach Top Mid: CTs have a harder time seeing who crosses."}',
    tip = '{"ru": "Смок закрывает обзор и вам: CT могут подойти за ним.", "en": "The smoke blocks your view too: CTs can move up behind it."}'
  where id = v_id;
  insert into lineup_coverage_areas (lineup_id, map_id, callout_id, role) values (v_id, v_map, v_top, 'primary') on conflict do nothing;

  for r in select * from (values
    (1, 'start_position', '{"ru": "Запрыгните на урну в углу спавна T и прижмитесь к углу.", "en": "Jump onto the bin in the corner of T Spawn and press into the corner."}',
      'position', '{"ru": "Рисунок: урна в углу", "en": "Drawing: the bin in the corner"}', '[{"type": "circle", "x": 0.5, "y": 0.5, "r": 0.09}]'),
    (2, 'crosshair', '{"ru": "Найдите правую антенну над красным домом. Наведите прицел на нижний правый конец её длинной планки.", "en": "Find the right-hand antenna above the red house. Aim at the lower right end of its long bar."}',
      'aim', '{"ru": "Рисунок: точка прицела на антенне", "en": "Drawing: the aiming point on the antenna"}', '[{"type": "crosshair", "x": 0.602, "y": 0.542}]'),
    (3, 'throw', '{"ru": "Стойте на месте. Зажмите левую кнопку мыши и отпустите. Прыгать не нужно.", "en": "Stand still. Hold the left mouse button and release it. No jump needed."}', null, null, null),
    (4, 'result', '{"ru": "Смок встаёт на топ миде.", "en": "The smoke lands on Top Mid."}',
      'result', '{"ru": "Схема: откуда и куда летит смок", "en": "Plan: where the smoke starts and lands"}',
      '[{"type": "arrow", "x": 0.87, "y": 0.379, "x2": 0.53, "y2": 0.546}, {"type": "circle", "x": 0.469, "y": 0.576, "r": 0.06}]')
  ) as s (position, stage, instruction, picture, description, annotations) loop
    insert into lineup_steps (lineup_id, position, stage, instruction)
    values (v_id, r.position, r.stage::step_stage, r.instruction::jsonb) returning id into v_step;
    if r.picture is not null then
      insert into lineup_screenshots (lineup_id, step_id, storage_path, description, annotations, width_px, height_px)
      values (v_id, v_step, 'art/lineups/top-mid-' || r.picture || '.webp', r.description::jsonb, r.annotations::jsonb, 1280, 720);
    end if;
  end loop;

  insert into lineup_throw_mechanics (lineup_id, position, throw_technique_id, movement, direction, requires_jump, requires_crouch)
  select v_id, 1, id, 'none', null, false, false from throw_techniques where slug = 'left-click' returning id into strict v_throw;
  insert into lineup_actions (lineup_id, mechanics_id, beat, sort_order, input, action) values
    (v_id, v_throw, 1, 1, 'primary_attack', 'hold'), (v_id, v_throw, 2, 2, 'primary_attack', 'release');
end $$;

select name ->> 'ru' as lineup, status, verification, (select count(*) from lineup_steps where lineup_id = l.id) as steps
from lineups l where id = '00000000-0000-4000-b000-000000000003';
