-- Prueba del consentimiento de cada formulario que recoge datos (Ley 1581 de 2012 y requisitos de SMS de EE. UU.):
--   acepto_terminos_en: cuándo aceptó la Política de Privacidad y los Términos y Condiciones
--   version_terminos:   qué versión de los textos aceptó (src/config/legal.js → VERSION_LEGAL)
--   acepto_sms:         si aceptó recibir WhatsApp y SMS (casilla opcional)
-- Los formularios funcionan aunque esta migración aún no esté aplicada (guardan sin estas columnas).

alter table agendas_diagnostico
  add column if not exists acepto_terminos_en timestamptz,
  add column if not exists version_terminos text check (version_terminos is null or char_length(version_terminos) <= 20),
  add column if not exists acepto_sms boolean not null default false;

alter table inscripciones_curso
  add column if not exists acepto_terminos_en timestamptz,
  add column if not exists version_terminos text check (version_terminos is null or char_length(version_terminos) <= 20),
  add column if not exists acepto_sms boolean not null default false;

alter table academia_registros
  add column if not exists acepto_terminos_en timestamptz,
  add column if not exists version_terminos text check (version_terminos is null or char_length(version_terminos) <= 20),
  add column if not exists acepto_sms boolean not null default false;

alter table academia_agendas
  add column if not exists acepto_terminos_en timestamptz,
  add column if not exists version_terminos text check (version_terminos is null or char_length(version_terminos) <= 20),
  add column if not exists acepto_sms boolean not null default false;
