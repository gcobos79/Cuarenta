-- CUARENTA — JUEGOS ACTUALES con partidas de 4 (Amigos V2.59): en una sala de 4, «jugador1» y «jugador2» son las dos parejas
-- («Ana y Carla», asientos 0 y 2; «Beto y Dani», asientos 1 y 3) y se agrega la clave «maximo» (2 o 4) para mostrar «sección x/2».
-- Con salas de 2 el resultado es exactamente el mismo que con 010 (más la clave «maximo»). La firma y los permisos no cambian.
-- Cómo deshacerlo: volver a ejecutar la definición de historial_listar de 010_historial_modo_admin_creada.sql.
create or replace function public.historial_listar(p_h text, p_desde date, p_sin_admin boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare actuales jsonb; terminadas jsonb;
begin
  if not public.historial_es_admin(p_h, true) then raise exception 'acceso denegado' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'codigo', s.codigo,
           'jugador1', coalesce((select string_agg(j->>'nombre', ' y ' order by (j->>'asiento')::int) from jsonb_array_elements(s.jugadores) j
                                  where (j->>'asiento')::int in (0, 2) and (s.maximo = 4 or (j->>'asiento')::int = 0)), 'Jugador 1'),
           'jugador2', coalesce((select string_agg(j->>'nombre', ' y ' order by (j->>'asiento')::int) from jsonb_array_elements(s.jugadores) j
                                  where (j->>'asiento')::int in (1, 3) and (s.maximo = 4 or (j->>'asiento')::int = 1)), 'Jugador 2'),
           'maximo', s.maximo,
           'puntaje1', coalesce((s.estado->'score'->>0)::int, 0),
           'puntaje2', coalesce((s.estado->'score'->>1)::int, 0),
           'ciclo', s.estado->'cycle', 'seccion', s.estado->'section') order by s.actualizada desc), '[]'::jsonb)
    into actuales
    from public.salas s
   where s.fase = 'jugando' and s.estado is not null and s.actualizada > now() - interval '45 minutes'
     and (not coalesce(p_sin_admin, false)
          or not exists (select 1 from jsonb_array_elements(s.jugadores) j where coalesce((j->>'adm')::boolean, false)));
  select coalesce(jsonb_agg(to_jsonb(t) order by t.fecha desc, t.hora desc), '[]'::jsonb)
    into terminadas
    from (select id, fecha, to_char(hora, 'HH24:MI') as hora, modo, admin,
                 to_char(creada at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as creada,
                 jugador1, jugador2, puntaje1, puntaje2, ganador, nivel
            from public.partidas
           where not oculta and (p_desde is null or fecha >= p_desde) and (not coalesce(p_sin_admin, false) or not admin)
           order by fecha desc, hora desc limit 500) t;
  return jsonb_build_object('actuales', actuales, 'partidas', terminadas);
end $$;
