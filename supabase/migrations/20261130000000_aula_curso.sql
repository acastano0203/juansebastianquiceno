-- Aula del Curso de Exportación de Café: lecciones en video (Vimeo), materiales, tests intermedios,
-- progreso de cada alumno y comentarios.
--
-- · Alumnos: cuentas de Supabase Auth que compraron el curso. Las crea la función "alumno-acceso" después del pago
--   (la persona define su contraseña en la página de "gracias"). Una cuenta del panel NO es alumno, pero quien tenga
--   el permiso "curso" puede ver el aula (vista previa) y responder comentarios como equipo.
-- · El panel (/admin/curso, permiso "curso") administra lecciones, materiales y tests.
-- · Las respuestas correctas de los tests nunca llegan al navegador del alumno: el alumno lee los tests con
--   aula_tests() (sin la respuesta) y los califica aula_enviar_test() en la base.

-- ── Nuevo módulo del panel: "curso" ─────────────────────────────────────────────
create or replace function public.modulos_panel() returns text[]
language sql immutable as $$
  select array['pipeline', 'briefs', 'propuestas', 'resultados', 'inscripciones', 'curso', 'cubicaje', 'usuarios']
$$;
update roles set permisos = public.modulos_panel() where sistema;

-- ── Tablas ─────────────────────────────────────────────────────────────────────
create table if not exists alumnos (
  id uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  correo text not null,
  inscripcion_id uuid references inscripciones_curso (id) on delete set null,
  -- false: reembolsado o retirado por el equipo (ya no ve el curso)
  activo boolean not null default true
);
create index if not exists alumnos_correo on alumnos (lower(correo));

alter table inscripciones_curso add column if not exists alumno_id uuid references auth.users (id) on delete set null;

create table if not exists curso_lecciones (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  orden int not null default 0,
  titulo text not null check (char_length(titulo) between 2 and 160),
  descripcion text check (char_length(descripcion) <= 4000),
  -- Enlace de Vimeo tal como lo copia el equipo (vimeo.com/123 o vimeo.com/123/hash o player.vimeo.com/video/123?h=hash)
  vimeo_url text check (char_length(vimeo_url) <= 300),
  duracion_min int check (duracion_min between 0 and 600),
  -- Solo las publicadas las ve el alumno
  publicada boolean not null default false
);
create index if not exists curso_lecciones_orden on curso_lecciones (orden);

create table if not exists curso_materiales (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  leccion_id uuid not null references curso_lecciones (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 160),
  tipo text not null check (tipo in ('archivo', 'enlace')),
  ruta text,          -- archivo: ruta dentro del bucket curso-materiales
  url text,           -- enlace externo
  tamano bigint,
  check ((tipo = 'archivo' and ruta is not null) or (tipo = 'enlace' and url ~ '^https?://'))
);
create index if not exists curso_materiales_leccion on curso_materiales (leccion_id);

create table if not exists curso_tests (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  -- Ubicación: el test aparece justo después de esta lección (si la lección se borra, el test también)
  despues_de uuid not null references curso_lecciones (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 2 and 160),
  descripcion text check (char_length(descripcion) <= 2000),
  nota_minima int not null default 70 check (nota_minima between 0 and 100),
  -- true: las lecciones siguientes quedan bloqueadas hasta aprobar el test
  obligatorio boolean not null default true,
  publicado boolean not null default false,
  -- [{ "texto": "...", "opciones": ["...", "..."], "correcta": 0 }]
  preguntas jsonb not null default '[]' check (jsonb_typeof(preguntas) = 'array')
);
create index if not exists curso_tests_ubicacion on curso_tests (despues_de);

create table if not exists curso_progreso (
  alumno_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  leccion_id uuid not null references curso_lecciones (id) on delete cascade,
  completada_en timestamptz not null default now(),
  primary key (alumno_id, leccion_id)
);

create table if not exists curso_intentos (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  alumno_id uuid not null references auth.users (id) on delete cascade,
  test_id uuid not null references curso_tests (id) on delete cascade,
  puntaje int not null,
  aprobado boolean not null,
  respuestas jsonb not null
);
create index if not exists curso_intentos_alumno on curso_intentos (alumno_id, test_id);

create table if not exists curso_comentarios (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  leccion_id uuid not null references curso_lecciones (id) on delete cascade,
  respuesta_a uuid references curso_comentarios (id) on delete cascade,
  autor_id uuid references auth.users (id) on delete set null,
  autor_nombre text not null,
  es_equipo boolean not null default false,
  texto text not null check (char_length(texto) between 1 and 2000)
);
create index if not exists curso_comentarios_leccion on curso_comentarios (leccion_id, creado_en);

-- ── Funciones de acceso ────────────────────────────────────────────────────────
create or replace function public.es_alumno() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from alumnos where id = auth.uid() and activo)
$$;

-- Alumno activo o equipo con permiso "curso" (vista previa del aula)
create or replace function public.puede_ver_curso() returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_alumno() or public.tiene_permiso('curso')
$$;

revoke all on function public.es_alumno() from public, anon;
revoke all on function public.puede_ver_curso() from public, anon;
grant execute on function public.es_alumno() to authenticated;
grant execute on function public.puede_ver_curso() to authenticated;

-- Para la función alumno-acceso: id de la cuenta de Auth con ese correo (solo service role)
create or replace function public.id_usuario_por_correo(c text) returns uuid
language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(c) limit 1
$$;
revoke all on function public.id_usuario_por_correo(text) from public, anon, authenticated;
grant execute on function public.id_usuario_por_correo(text) to service_role;

-- Fecha de actualización
create or replace function public.tocar_actualizado() returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;
drop trigger if exists curso_lecciones_tocar on curso_lecciones;
create trigger curso_lecciones_tocar before update on curso_lecciones for each row execute function public.tocar_actualizado();
drop trigger if exists curso_tests_tocar on curso_tests;
create trigger curso_tests_tocar before update on curso_tests for each row execute function public.tocar_actualizado();

-- El autor de un comentario lo pone la base (nadie puede escribir a nombre de otro ni hacerse pasar por el equipo)
create or replace function public.comentario_autor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.autor_id := auth.uid();
  new.es_equipo := public.tiene_permiso('curso');
  new.autor_nombre := coalesce(
    (select nombre from perfiles where id = auth.uid() and new.es_equipo),
    (select nombre from alumnos where id = auth.uid()),
    'Alumno'
  );
  new.creado_en := now();
  return new;
end $$;
drop trigger if exists curso_comentarios_autor on curso_comentarios;
create trigger curso_comentarios_autor before insert on curso_comentarios for each row execute function public.comentario_autor();

-- Tests para el alumno: sin la respuesta correcta
create or replace function public.aula_tests() returns table (
  id uuid, despues_de uuid, titulo text, descripcion text, nota_minima int, obligatorio boolean, preguntas jsonb
)
language sql stable security definer set search_path = public as $$
  select t.id, t.despues_de, t.titulo, t.descripcion, t.nota_minima, t.obligatorio,
         coalesce((select jsonb_agg(p - 'correcta' order by n) from jsonb_array_elements(t.preguntas) with ordinality as x(p, n)), '[]'::jsonb)
  from curso_tests t
  join curso_lecciones l on l.id = t.despues_de
  where public.puede_ver_curso() and t.publicado and l.publicada
  order by t.creado_en
$$;

-- Califica un intento y lo guarda. Devuelve puntaje (0-100), si aprobó y qué preguntas acertó (sin revelar la correcta).
create or replace function public.aula_enviar_test(p_test uuid, p_respuestas int[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t curso_tests;
  total int;
  buenas int := 0;
  aciertos jsonb := '[]'::jsonb;
  ok boolean;
  pje int;
  i int;
begin
  if not public.puede_ver_curso() then raise exception 'sin_acceso' using errcode = '42501'; end if;
  select * into t from curso_tests where id = p_test and publicado;
  if not found then raise exception 'no_existe'; end if;
  total := jsonb_array_length(t.preguntas);
  if total = 0 then raise exception 'sin_preguntas'; end if;
  for i in 0 .. total - 1 loop
    ok := coalesce(p_respuestas[i + 1] = (t.preguntas -> i ->> 'correcta')::int, false);
    if ok then buenas := buenas + 1; end if;
    aciertos := aciertos || to_jsonb(ok);
  end loop;
  pje := round(buenas * 100.0 / total);
  insert into curso_intentos (alumno_id, test_id, puntaje, aprobado, respuestas)
  values (auth.uid(), t.id, pje, pje >= t.nota_minima, to_jsonb(p_respuestas));
  return jsonb_build_object('puntaje', pje, 'aprobado', pje >= t.nota_minima, 'buenas', buenas, 'total', total, 'aciertos', aciertos);
end $$;

revoke all on function public.aula_tests() from public, anon;
revoke all on function public.aula_enviar_test(uuid, int[]) from public, anon;
grant execute on function public.aula_tests() to authenticated;
grant execute on function public.aula_enviar_test(uuid, int[]) to authenticated;

-- ── Políticas ──────────────────────────────────────────────────────────────────
alter table alumnos enable row level security;
alter table curso_lecciones enable row level security;
alter table curso_materiales enable row level security;
alter table curso_tests enable row level security;
alter table curso_progreso enable row level security;
alter table curso_intentos enable row level security;
alter table curso_comentarios enable row level security;

-- Alumnos: cada uno se ve a sí mismo; el equipo (curso o inscripciones) los ve a todos. Solo el equipo de curso los activa/desactiva.
create policy "alumnos_leer" on alumnos for select to authenticated
  using (id = auth.uid() or public.tiene_permiso('curso') or public.tiene_permiso('inscripciones'));
create policy "alumnos_editar" on alumnos for update to authenticated
  using (public.tiene_permiso('curso')) with check (public.tiene_permiso('curso'));

-- Lecciones: el alumno ve las publicadas; el equipo las ve y edita todas
create policy "lecciones_leer" on curso_lecciones for select to authenticated
  using (public.tiene_permiso('curso') or (publicada and public.es_alumno()));
create policy "lecciones_gestionar" on curso_lecciones for all to authenticated
  using (public.tiene_permiso('curso')) with check (public.tiene_permiso('curso'));

create policy "materiales_leer" on curso_materiales for select to authenticated
  using (public.tiene_permiso('curso') or (public.es_alumno() and exists (select 1 from curso_lecciones l where l.id = leccion_id and l.publicada)));
create policy "materiales_gestionar" on curso_materiales for all to authenticated
  using (public.tiene_permiso('curso')) with check (public.tiene_permiso('curso'));

-- Tests: tabla solo para el equipo (tiene las respuestas). El alumno usa aula_tests() / aula_enviar_test().
create policy "tests_gestionar" on curso_tests for all to authenticated
  using (public.tiene_permiso('curso')) with check (public.tiene_permiso('curso'));

-- Progreso: cada alumno marca y desmarca lo suyo; el equipo lo lee
create policy "progreso_leer" on curso_progreso for select to authenticated
  using (alumno_id = auth.uid() or public.tiene_permiso('curso'));
create policy "progreso_marcar" on curso_progreso for insert to authenticated
  with check (alumno_id = auth.uid() and public.puede_ver_curso());
create policy "progreso_desmarcar" on curso_progreso for delete to authenticated
  using (alumno_id = auth.uid());

-- Intentos: se escriben solo con aula_enviar_test()
create policy "intentos_leer" on curso_intentos for select to authenticated
  using (alumno_id = auth.uid() or public.tiene_permiso('curso'));

-- Comentarios: todos los alumnos del curso ven la conversación; cada quien borra lo suyo, el equipo modera
create policy "comentarios_leer" on curso_comentarios for select to authenticated using (public.puede_ver_curso());
create policy "comentarios_crear" on curso_comentarios for insert to authenticated with check (public.puede_ver_curso());
create policy "comentarios_borrar" on curso_comentarios for delete to authenticated
  using (autor_id = auth.uid() or public.tiene_permiso('curso'));

-- ── Archivos de material adicional (bucket privado: se descargan con enlace firmado) ──
insert into storage.buckets (id, name, public, file_size_limit)
values ('curso-materiales', 'curso-materiales', false, 52428800)
on conflict (id) do nothing;

create policy "curso_materiales_descargar" on storage.objects for select to authenticated
  using (bucket_id = 'curso-materiales' and public.puede_ver_curso());
create policy "curso_materiales_subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'curso-materiales' and public.tiene_permiso('curso'));
create policy "curso_materiales_cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'curso-materiales' and public.tiene_permiso('curso'));
create policy "curso_materiales_borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'curso-materiales' and public.tiene_permiso('curso'));
