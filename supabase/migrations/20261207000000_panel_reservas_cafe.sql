-- Panel: las sesiones agendadas desde la web (agendas_diagnostico) se ven en dos módulos nuevos:
--   reservas → todas las sesiones agendadas (cualquier tema)
--   cafe     → solo las solicitudes de compra de lotes de café verde (tema 'cafe')
-- El menú «Briefs» sale del panel, pero el permiso 'briefs' se conserva: abre la ficha de cada prospecto desde el tablero.

create or replace function public.modulos_panel() returns text[]
language sql immutable as $$
  select array['pipeline', 'briefs', 'propuestas', 'resultados', 'inscripciones', 'curso', 'reservas', 'cafe', 'cubicaje', 'usuarios']
$$;

-- El rol de sistema (Administrador) siempre tiene todo
update roles set permisos = public.modulos_panel() where sistema;

-- Quien veía los briefs (seguimiento de clientes) pasa a ver también reservas y café verde
update roles
set permisos = array(select distinct unnest(permisos || array['reservas', 'cafe']))
where not sistema and 'briefs' = any (permisos);

-- Antes cualquier usuario autenticado podía leer y cambiar las agendas, incluidos los alumnos del aula.
-- Ahora solo el equipo con el módulo correspondiente.
drop policy if exists "agendas_diagnostico_leer_panel" on agendas_diagnostico;
drop policy if exists "agendas_diagnostico_actualizar_panel" on agendas_diagnostico;

create policy "agendas_diagnostico_leer_panel" on agendas_diagnostico for select to authenticated
  using (public.tiene_permiso('reservas') or (tema = 'cafe' and public.tiene_permiso('cafe')));

create policy "agendas_diagnostico_actualizar_panel" on agendas_diagnostico for update to authenticated
  using (public.tiene_permiso('reservas') or (tema = 'cafe' and public.tiene_permiso('cafe')))
  with check (public.tiene_permiso('reservas') or (tema = 'cafe' and public.tiene_permiso('cafe')));
