-- Apuntes personales del alumno por lección (privados: solo los ve quien los escribe).
-- Se exportan a PDF desde el aula (/aula/apuntes o desde cada lección).

create table if not exists curso_apuntes (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  leccion_id uuid not null references curso_lecciones (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 5000),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists curso_apuntes_alumno on curso_apuntes (alumno_id, leccion_id, creado_en);

create or replace function public.curso_apuntes_tocar() returns trigger
language plpgsql set search_path = public as $$
begin
  new.actualizado_en := now();
  new.alumno_id := old.alumno_id;   -- el dueño no cambia
  new.leccion_id := old.leccion_id;
  return new;
end $$;

drop trigger if exists curso_apuntes_tocar on curso_apuntes;
create trigger curso_apuntes_tocar before update on curso_apuntes
  for each row execute function public.curso_apuntes_tocar();

alter table curso_apuntes enable row level security;

drop policy if exists "apuntes_leer" on curso_apuntes;
drop policy if exists "apuntes_crear" on curso_apuntes;
drop policy if exists "apuntes_editar" on curso_apuntes;
drop policy if exists "apuntes_borrar" on curso_apuntes;

create policy "apuntes_leer" on curso_apuntes for select to authenticated
  using (alumno_id = auth.uid());
create policy "apuntes_crear" on curso_apuntes for insert to authenticated
  with check (alumno_id = auth.uid() and public.puede_ver_curso());
create policy "apuntes_editar" on curso_apuntes for update to authenticated
  using (alumno_id = auth.uid()) with check (alumno_id = auth.uid());
create policy "apuntes_borrar" on curso_apuntes for delete to authenticated
  using (alumno_id = auth.uid());

grant select, insert, update, delete on curso_apuntes to authenticated;
