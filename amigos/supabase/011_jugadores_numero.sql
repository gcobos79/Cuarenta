-- CUARENTA — número de jugador (Solo V1.03.163). Cada jugador de Solo recibe su primer nombre con un número: «Juan (1)», «Juan (2)», «Sin nombre (1)»…
-- Sirve para distinguir en el histórico a jugadores con el mismo nombre. El número lo da el servidor y el jugador no lo ve: solo viaja en sus resultados y comentarios.
-- Mayúsculas y minúsculas cuentan igual («juan» y «Juan» comparten la numeración). Las partidas del administrador no llevan número.
-- La tabla no se puede leer ni cambiar directamente: solo se agrega una fila mediante jugador_numero(). No guarda nada más que el primer nombre y su número.
-- Cómo deshacerlo: drop function public.jugador_numero(text); drop table public.jugadores; (el juego sigue funcionando: sin respuesta, envía el nombre sin número).
create table public.jugadores (
  id      uuid primary key default gen_random_uuid(),
  creado  timestamptz not null default now(),
  clave   text not null check (char_length(clave) between 1 and 20),   -- primer nombre en minúsculas («sin nombre» si no dio nombre)
  numero  integer not null check (numero >= 1),
  unique (clave, numero)
);
alter table public.jugadores enable row level security;
revoke all on public.jugadores from anon, authenticated;

-- Devuelve el primer nombre con el número siguiente para ese nombre, p. ej. 'Juan (2)'. Sin nombre: 'Sin nombre (n)'.
create function public.jugador_numero(p_nombre text) returns text
language plpgsql security definer set search_path = '' as $$
declare base text; k text; n integer;
begin
  base := split_part(btrim(regexp_replace(translate(coalesce(p_nombre, ''), '«»', '  '), '\s+', ' ', 'g')), ' ', 1);
  base := left(base, 20);
  if base = '' then base := 'Sin nombre'; end if;
  k := lower(base);
  perform pg_advisory_xact_lock(hashtext('jugador_numero:' || k));   -- dos jugadores con el mismo nombre a la vez no reciben el mismo número
  select coalesce(max(numero), 0) + 1 into n from public.jugadores where clave = k;
  insert into public.jugadores (clave, numero) values (k, n);
  return base || ' (' || n || ')';
end $$;
revoke execute on function public.jugador_numero(text) from public;
grant execute on function public.jugador_numero(text) to anon, authenticated;
