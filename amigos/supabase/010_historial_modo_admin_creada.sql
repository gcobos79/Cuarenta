-- CUARENTA — historial_listar devuelve ahora, de cada partida terminada, también «modo», «admin» y «creada» (hora real, UTC, en que llegó al servidor).
-- Es aditivo: solo se agregan tres claves al JSON de cada partida; las que ya existían no cambian, la firma de la función tampoco y los permisos se conservan.
-- Para qué (histórico por pestañas, Solo V1.03.155): separar Solo y Amigos con certeza, poder ocultar las partidas del administrador y corregir la hora
-- de las partidas guardadas sin conexión (la «fecha/hora» que guarda cada jugador es la de su propio reloj; «creada» es la del servidor).
-- Cómo deshacerlo: volver a ejecutar la definición de historial_listar de 009_volver_atras_registro_motivo.sql (el juego funciona igual sin estas tres claves).
create or replace function public.historial_listar(p_h text, p_desde date, p_sin_admin boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare actuales jsonb; terminadas jsonb;
begin
  if not public.historial_es_admin(p_h, true) then raise exception 'acceso denegado' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'codigo', s.codigo,
           'jugador1', coalesce((select j->>'nombre' from jsonb_array_elements(s.jugadores) j where (j->>'asiento')::int = 0), 'Jugador 1'),
           'jugador2', coalesce((select j->>'nombre' from jsonb_array_elements(s.jugadores) j where (j->>'asiento')::int = 1), 'Jugador 2'),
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
