-- Cohortes: grupos de estudiantes del curso con sesiones presenciales o en vivo programadas.
--
-- · El equipo (permiso nuevo "cohortes") crea la cohorte, le programa sesiones (fecha y hora, tema, modalidad,
--   lugar o enlace) y le agrega estudiantes del aula (tabla alumnos).
-- · Al agregar estudiantes, la función "cohortes-admin" les envía un correo con el horario y los temas.
-- · Cada estudiante ve en el aula (/aula/cohortes) solo las cohortes en las que está y sus sesiones.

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

create table if not exists cohorte_alumnos (
  cohorte_id uuid not null references cohortes (id) on delete cascade,
  alumno_id uuid not null references alumnos (id) on delete cascade,
  agregado_en timestamptz not null default now(),
  -- Último correo con el horario enviado a este estudiante (null: aún no se le ha enviado)
  notificado_en timestamptz,
  primary key (cohorte_id, alumno_id)
);
create index if not exists cohorte_alumnos_alumno on cohorte_alumnos (alumno_id);

create trigger cohortes_tocar before update on cohortes for each row execute function public.tocar_actualizado();

-- ── Acceso ─────────────────────────────────────────────────────────────────────
-- ¿El usuario conectado es un estudiante activo de esta cohorte?
create or replace function public.en_cohorte(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from cohorte_alumnos ca join alumnos a on a.id = ca.alumno_id
    where ca.cohorte_id = c and ca.alumno_id = auth.uid() and a.activo
  )
$$;
revoke all on function public.en_cohorte(uuid) from public, anon;
grant execute on function public.en_cohorte(uuid) to authenticated;

alter table cohortes enable row level security;
alter table cohorte_sesiones enable row level security;
alter table cohorte_alumnos enable row level security;

create policy "cohortes_leer" on cohortes for select to authenticated
  using (public.tiene_permiso('cohortes') or public.en_cohorte(id));
create policy "cohortes_gestionar" on cohortes for all to authenticated
  using (public.tiene_permiso('cohortes')) with check (public.tiene_permiso('cohortes'));

create policy "cohorte_sesiones_leer" on cohorte_sesiones for select to authenticated
  using (public.tiene_permiso('cohortes') or public.en_cohorte(cohorte_id));
create policy "cohorte_sesiones_gestionar" on cohorte_sesiones for all to authenticated
  using (public.tiene_permiso('cohortes')) with check (public.tiene_permiso('cohortes'));

-- El estudiante ve solo sus propias filas; agregar y quitar estudiantes es del equipo
create policy "cohorte_alumnos_leer" on cohorte_alumnos for select to authenticated
  using (alumno_id = auth.uid() or public.tiene_permiso('cohortes'));
create policy "cohorte_alumnos_gestionar" on cohorte_alumnos for all to authenticated
  using (public.tiene_permiso('cohortes')) with check (public.tiene_permiso('cohortes'));

-- El equipo de cohortes necesita ver la lista de estudiantes para elegir a quién agregar
drop policy if exists "alumnos_leer" on alumnos;
create policy "alumnos_leer" on alumnos for select to authenticated
  using (id = auth.uid() or public.tiene_permiso('curso') or public.tiene_permiso('inscripciones') or public.tiene_permiso('cohortes'));
