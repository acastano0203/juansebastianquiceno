-- Tablero de prospectos del panel en Supabase (antes vivía solo en el navegador de cada persona y por eso
-- las reservas hechas desde el celular de un cliente nunca aparecían como tarjeta en el panel).
--
-- datos: el prospecto completo tal como lo usa el panel (etapa, notas, brief, propuesta, actividad...).
-- agendas: reservas de la web (agendas_diagnostico) que ya se convirtieron en esta tarjeta, para no repetirlas.
-- eliminado: la tarjeta se borró del tablero; la fila se conserva para que su reserva no vuelva a crear la tarjeta.

create table if not exists prospectos (
  id text primary key check (char_length(id) between 1 and 160),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  datos jsonb not null,
  agendas uuid[] not null default '{}',
  eliminado boolean not null default false
);

create index if not exists prospectos_agendas on prospectos using gin (agendas);

alter table prospectos enable row level security;

drop policy if exists "prospectos_panel" on prospectos;
create policy "prospectos_panel" on prospectos for all to authenticated
  using (public.tiene_permiso('pipeline') or public.tiene_permiso('briefs') or public.tiene_permiso('propuestas'))
  with check (public.tiene_permiso('pipeline') or public.tiene_permiso('briefs') or public.tiene_permiso('propuestas'));

-- Para convertir las reservas en tarjetas, quien ve el tablero necesita leer las reservas
drop policy if exists "agendas_diagnostico_leer_prospectos" on agendas_diagnostico;
create policy "agendas_diagnostico_leer_prospectos" on agendas_diagnostico for select to authenticated
  using (public.tiene_permiso('pipeline'));
