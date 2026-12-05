-- Simulador y Cubicaje dentro del aula: cada alumno los tiene incluidos 3 meses desde la compra del curso.
-- Por ahora no hay mensualidad: al vencer, el equipo (permiso «curso») puede extender la fecha a mano
-- (la política alumnos_editar ya lo permite). Cuando exista la suscripción, Stripe moverá esta misma fecha.

alter table alumnos add column if not exists herramientas_hasta timestamptz;

-- Al crear la ficha del alumno (función alumno-acceso), la fecha sale del pago de su inscripción
create or replace function public.alumno_herramientas_hasta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.herramientas_hasta is null then
    select coalesce(i.pagado_en, i.creado_en) + interval '3 months' into new.herramientas_hasta
    from inscripciones_curso i where i.id = new.inscripcion_id;
    new.herramientas_hasta := coalesce(new.herramientas_hasta, coalesce(new.creado_en, now()) + interval '3 months');
  end if;
  return new;
end $$;

drop trigger if exists alumnos_herramientas_hasta on alumnos;
create trigger alumnos_herramientas_hasta before insert or update on alumnos
  for each row execute function public.alumno_herramientas_hasta();

-- Alumnos que ya compraron: 3 meses desde su fecha de compra original
update alumnos a set herramientas_hasta = coalesce(i.pagado_en, i.creado_en, a.creado_en) + interval '3 months'
from inscripciones_curso i
where i.id = a.inscripcion_id and a.herramientas_hasta is null;

update alumnos set herramientas_hasta = creado_en + interval '3 months' where herramientas_hasta is null;
