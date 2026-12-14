-- Agenda del pie: además de reservar una sesión, el visitante puede dejar una pregunta (p. ej. sobre el curso antes
-- de inscribirse) y un asesor lo contacta en 20 a 30 minutos. Va en la misma tabla para no tener otro formulario:
-- tipo 'pregunta' + el texto. En esas filas «cita» guarda el mismo instante que «contactar_antes» (no hay sesión).

alter table agendas_diagnostico
  add column if not exists tipo text not null default 'sesion',
  add column if not exists pregunta text;

alter table agendas_diagnostico drop constraint if exists agendas_diagnostico_tipo_check;
alter table agendas_diagnostico add constraint agendas_diagnostico_tipo_check check (tipo in ('sesion', 'pregunta'));

alter table agendas_diagnostico drop constraint if exists agendas_diagnostico_pregunta_check;
alter table agendas_diagnostico add constraint agendas_diagnostico_pregunta_check
  check (tipo <> 'pregunta' or char_length(btrim(coalesce(pregunta, ''))) between 3 and 1000);
