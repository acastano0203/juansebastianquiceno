-- Notas del equipo en cada prospecto (/admin, doble clic en la tarjeta): lo que se habló en las llamadas, por qué no
-- completó el pago, próximos pasos… Cada nota guarda en qué etapa del tablero se escribió, quién y cuándo.
-- Va en su propia tabla (no en prospectos.datos) porque la tarjeta se guarda entera: con dos personas escribiendo a
-- la vez, la última en guardar borraría la nota de la otra.

create table if not exists prospecto_notas (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  editado_en timestamptz,
  prospecto_id text not null references prospectos (id) on delete cascade,
  etapa int not null check (etapa between 0 and 4),
  tipo text not null check (tipo in ('llamada', 'no_pago', 'seguimiento', 'nota')),
  -- Solo en 'no_pago': causa por la que no completó el pago
  motivo text check (motivo in ('precio', 'fallo_pago', 'desconfianza', 'dudas', 'tiempo', 'otra_opcion', 'no_responde', 'otro')),
  texto text not null default '' check (char_length(texto) <= 4000),
  autor_id uuid references auth.users (id) on delete set null,
  autor_nombre text not null default '',
  check ((tipo = 'no_pago') = (motivo is not null)),
  -- Con la causa elegida el texto es opcional (salvo «otro»); en las demás notas es obligatorio
  check (char_length(trim(texto)) > 0 or (tipo = 'no_pago' and motivo <> 'otro'))
);
create index if not exists prospecto_notas_prospecto on prospecto_notas (prospecto_id, creado_en desc);

-- El autor y las fechas los pone la base, no el navegador
create or replace function public.prospecto_notas_autor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.autor_id := auth.uid();
    new.autor_nombre := coalesce((select nombre from perfiles where id = auth.uid()), '');
    new.creado_en := now();
    new.editado_en := null;
  -- Al borrar la cuenta del autor la base pone autor_id en null: la nota y su nombre se conservan
  elsif auth.uid() is not null then
    new.id := old.id;
    new.prospecto_id := old.prospecto_id;
    new.autor_id := old.autor_id;
    new.autor_nombre := old.autor_nombre;
    new.creado_en := old.creado_en;
    new.editado_en := now();
  end if;
  return new;
end;
$$;
revoke all on function public.prospecto_notas_autor() from public, anon, authenticated;

drop trigger if exists prospecto_notas_autor on prospecto_notas;
create trigger prospecto_notas_autor before insert or update on prospecto_notas
  for each row execute function public.prospecto_notas_autor();

alter table prospecto_notas enable row level security;

-- Las lee y escribe quien maneja el tablero; cada quien corrige o borra las suyas (el administrador, todas)
drop policy if exists prospecto_notas_leer on prospecto_notas;
create policy prospecto_notas_leer on prospecto_notas for select to authenticated
  using (tiene_permiso('pipeline') or tiene_permiso('briefs') or tiene_permiso('propuestas'));

drop policy if exists prospecto_notas_crear on prospecto_notas;
create policy prospecto_notas_crear on prospecto_notas for insert to authenticated
  with check (tiene_permiso('pipeline') or tiene_permiso('briefs') or tiene_permiso('propuestas'));

drop policy if exists prospecto_notas_editar on prospecto_notas;
create policy prospecto_notas_editar on prospecto_notas for update to authenticated
  using ((tiene_permiso('pipeline') or tiene_permiso('briefs') or tiene_permiso('propuestas')) and (autor_id = auth.uid() or es_admin()))
  with check ((tiene_permiso('pipeline') or tiene_permiso('briefs') or tiene_permiso('propuestas')) and (autor_id = auth.uid() or es_admin()));

drop policy if exists prospecto_notas_borrar on prospecto_notas;
create policy prospecto_notas_borrar on prospecto_notas for delete to authenticated
  using ((tiene_permiso('pipeline') or tiene_permiso('briefs') or tiene_permiso('propuestas')) and (autor_id = auth.uid() or es_admin()));

revoke all on prospecto_notas from anon;
grant select, insert, update, delete on prospecto_notas to authenticated;
