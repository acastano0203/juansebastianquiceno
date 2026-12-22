-- Se puede ejecutar más de una vez sin error (si ya se aplicó en parte, completa lo que falte).
--
-- Cohortes: grupos de estudiantes del curso con sesiones presenciales o en vivo programadas.
--
-- · El equipo (permiso nuevo "cohortes") crea la cohorte, le programa sesiones (fecha y hora, tema, modalidad,
--   lugar o enlace) y le agrega estudiantes: los inscritos al curso de café (inscripciones_curso), en cualquier
--   estado de pago, tengan o no cuenta en el aula todavía.
-- · Al agregarlos, la función "cohortes-admin" les envía al correo de la inscripción el horario y los temas.
-- · Cada estudiante ve en el aula (/aula/cohortes) solo las cohortes de su inscripción (la enlazada a su cuenta o
--   la de su mismo correo) y sus sesiones.

-- ── Nuevo módulo del panel: "cohortes" ─────────────────────────────────────────
create or replace function public.modulos_panel() returns text[]
language sql immutable as $$
  select array['pipeline', 'briefs', 'propuestas', 'resultados', 'inscripciones', 'curso', 'reservas', 'cafe', 'cubicaje', 'cohortes', 'usuarios']
$$;

update roles set permisos = public.modulos_panel() where sistema;

-- Quien ya gestiona los estudiantes (inscripciones) también puede programarlos en cohortes
update roles
set permisos = array(select distinct unnest(permisos || array['cohortes']))
where not sistema and 'inscripciones' = any (permisos);

-- Una versión anterior de esta migración guardaba los estudiantes en cohorte_alumnos (cuentas del aula).
-- Ahora son inscripciones (cohorte_inscritos): si quedó esa tabla y está vacía, se quita.
do $$
begin
  if to_regclass('public.cohorte_alumnos') is not null and not exists (select 1 from public.cohorte_alumnos) then
    drop table public.cohorte_alumnos;
  end if;
end $$;

-- ── Tablas ─────────────────────────────────────────────────────────────────────
create table if not exists cohortes (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  descripcion text check (char_length(descripcion) <= 2000),
  -- Zona en la que el equipo programa los horarios y en la que salen en el correo
  zona_horaria text not null default 'America/Bogota',
  -- false: archivada (ya terminó); el estudiante la sigue viendo en su historial
  activa boolean not null default true
);

create table if not exists cohorte_sesiones (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  cohorte_id uuid not null references cohortes (id) on delete cascade,
  inicia_en timestamptz not null,
  duracion_min int not null default 90 check (duracion_min between 15 and 720),
  tema text not null check (char_length(tema) between 2 and 160),
  descripcion text check (char_length(descripcion) <= 2000),
  modalidad text not null default 'en_vivo' check (modalidad in ('presencial', 'en_vivo')),
  -- Presencial: dirección. En vivo: enlace de la reunión (Zoom, Meet…)
  lugar text check (char_length(lugar) <= 300),
  enlace text check (char_length(enlace) <= 500)
);
create index if not exists cohorte_sesiones_cohorte on cohorte_sesiones (cohorte_id, inicia_en);

create table if not exists cohorte_inscritos (
  cohorte_id uuid not null references cohortes (id) on delete cascade,
  inscripcion_id uuid not null references inscripciones_curso (id) on delete cascade,
  agregado_en timestamptz not null default now(),
  -- Último correo con el horario enviado a este estudiante (null: aún no se le ha enviado)
  notificado_en timestamptz,
  primary key (cohorte_id, inscripcion_id)
);
create index if not exists cohorte_inscritos_inscripcion on cohorte_inscritos (inscripcion_id);

drop trigger if exists cohortes_tocar on cohortes;
create trigger cohortes_tocar before update on cohortes for each row execute function public.tocar_actualizado();

-- ── Acceso ─────────────────────────────────────────────────────────────────────
-- ¿Esta inscripción es del alumno conectado? (enlazada a su cuenta, la de su compra o con su mismo correo)
create or replace function public.es_mi_inscripcion(i uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from inscripciones_curso ic join alumnos a on a.id = auth.uid() and a.activo
    where ic.id = i and (ic.alumno_id = a.id or ic.id = a.inscripcion_id or lower(ic.correo) = lower(a.correo))
  )
$$;

-- ¿El alumno conectado está en esta cohorte?
create or replace function public.en_cohorte(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from cohorte_inscritos ci where ci.cohorte_id = c and public.es_mi_inscripcion(ci.inscripcion_id))
$$;

-- Cohortes del alumno conectado (el aula las pide así para que el equipo, que puede leerlas todas, vea solo las suyas)
create or replace function public.aula_mis_cohortes() returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct ci.cohorte_id from cohorte_inscritos ci where public.es_mi_inscripcion(ci.inscripcion_id)
$$;

revoke all on function public.es_mi_inscripcion(uuid) from public, anon;
revoke all on function public.en_cohorte(uuid) from public, anon;
revoke all on function public.aula_mis_cohortes() from public, anon;
grant execute on function public.es_mi_inscripcion(uuid) to authenticated;
grant execute on function public.en_cohorte(uuid) to authenticated;
grant execute on function public.aula_mis_cohortes() to authenticated;

alter table cohortes enable row level security;
alter table cohorte_sesiones enable row level security;
alter table cohorte_inscritos enable row level security;

drop policy if exists "cohortes_leer" on cohortes;
create policy "cohortes_leer" on cohortes for select to authenticated
  using (public.tiene_permiso('cohortes') or public.en_cohorte(id));
drop policy if exists "cohortes_gestionar" on cohortes;
create policy "cohortes_gestionar" on cohortes for all to authenticated
  using (public.tiene_permiso('cohortes')) with check (public.tiene_permiso('cohortes'));

drop policy if exists "cohorte_sesiones_leer" on cohorte_sesiones;
create policy "cohorte_sesiones_leer" on cohorte_sesiones for select to authenticated
  using (public.tiene_permiso('cohortes') or public.en_cohorte(cohorte_id));
drop policy if exists "cohorte_sesiones_gestionar" on cohorte_sesiones;
create policy "cohorte_sesiones_gestionar" on cohorte_sesiones for all to authenticated
  using (public.tiene_permiso('cohortes')) with check (public.tiene_permiso('cohortes'));

-- El estudiante ve solo sus propias filas; agregar y quitar estudiantes es del equipo
drop policy if exists "cohorte_inscritos_leer" on cohorte_inscritos;
create policy "cohorte_inscritos_leer" on cohorte_inscritos for select to authenticated
  using (public.tiene_permiso('cohortes') or public.es_mi_inscripcion(inscripcion_id));
drop policy if exists "cohorte_inscritos_gestionar" on cohorte_inscritos;
create policy "cohorte_inscritos_gestionar" on cohorte_inscritos for all to authenticated
  using (public.tiene_permiso('cohortes')) with check (public.tiene_permiso('cohortes'));

-- El equipo de cohortes necesita leer las inscripciones del curso para elegir a quién agregar (solo leer)
drop policy if exists "inscripciones_curso_leer_cohortes" on inscripciones_curso;
create policy "inscripciones_curso_leer_cohortes" on inscripciones_curso for select to authenticated
  using (public.tiene_permiso('cohortes'));
