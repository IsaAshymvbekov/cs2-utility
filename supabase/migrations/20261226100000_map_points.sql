-- Exact start and landing points, chosen on the plan in the editor.
-- save_lineup() keeps its name; the previous version now does the part it always did.
alter function save_lineup(jsonb) rename to save_lineup_content;

create function save_lineup(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id     uuid := (p ->> 'id')::uuid;
  v_points jsonb := p -> 'points';
begin
  -- A client that knows nothing about points leaves them as they are, unless the map changes.
  if v_points is null and exists (
    select 1 from public.lineups where id = v_id and map_id = (p ->> 'map_id')::uuid) then
    return public.save_lineup_content(p);
  end if;

  -- Levels belong to a map, so they go before the map can change.
  update public.lineups set start_level_id = null, landing_level_id = null, target_level_id = null,
    start_x = null, start_y = null, landing_x = null, landing_y = null, target_x = null, target_y = null
  where id = v_id;
  perform public.save_lineup_content(p);

  if jsonb_typeof(v_points -> 'start') = 'object' then
    update public.lineups set start_level_id = (v_points ->> 'level_id')::uuid,
      start_x = (v_points #>> '{start,x}')::real, start_y = (v_points #>> '{start,y}')::real
    where id = v_id;
  end if;
  if jsonb_typeof(v_points -> 'landing') = 'object' then
    update public.lineups set landing_level_id = (v_points ->> 'level_id')::uuid,
      landing_x = (v_points #>> '{landing,x}')::real, landing_y = (v_points #>> '{landing,y}')::real
    where id = v_id;
  end if;
  return v_id;
end $$;

revoke execute on function save_lineup from public, anon;
grant execute on function save_lineup to authenticated, service_role;
