-- Panel: el equipo puede eliminar filas de sus grillas (reservas de la web, café verde e inscripciones del curso).
-- Mismo permiso que para verlas y cambiarlas.

drop policy if exists "agendas_diagnostico_eliminar_panel" on agendas_diagnostico;
create policy "agendas_diagnostico_eliminar_panel" on agendas_diagnostico for delete to authenticated
  using (public.tiene_permiso('reservas') or (tema = 'cafe' and public.tiene_permiso('cafe')));

-- Si la inscripción ya tenía alumno, el alumno conserva su acceso (alumnos.inscripcion_id queda en null).
drop policy if exists "inscripciones_curso_eliminar_panel" on inscripciones_curso;
create policy "inscripciones_curso_eliminar_panel" on inscripciones_curso for delete to authenticated
  using (public.tiene_permiso('inscripciones'));
