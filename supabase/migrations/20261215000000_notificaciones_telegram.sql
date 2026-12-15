-- Avisos a Telegram de cada solicitud de un cliente: el bot manda nombre, teléfono y motivo al chat del equipo.
-- Se hace con triggers en la base (y no desde el navegador) para que:
--   · el token del bot nunca llegue al navegador ni al repositorio (vive en el Vault de Supabase);
--   · ninguna solicitud se escape, venga del formulario, de la función de Stripe o de la de cubicaje.
--
-- Qué avisa:
--   · agendas_diagnostico (agenda del pie): sesiones de cualquier tema, compra de café verde y «Tengo una pregunta».
--   · inscripciones_curso: cuando la persona llena el formulario y va a pagar, y cuando Stripe confirma el pago.
--     Las inscripciones manuales del panel (origen 'manual') no avisan: no son solicitudes de un cliente.
--   · academia_registros (masterclass) y academia_agendas (llamada de 15 minutos).
--   · cubicajes generados por clientes desde la landing o el diagnóstico.
--
-- Configuración (una vez, en el SQL Editor de Supabase; NO se guarda en este archivo):
--   select vault.create_secret('<TOKEN DEL BOT>', 'telegram_bot_token');
--   select vault.create_secret('<CHAT ID>', 'telegram_chat_id');   -- varios chats: separados por coma
-- Mientras falte alguno de los dos, los formularios funcionan igual y simplemente no se avisa.
-- Si un aviso falla, la solicitud se guarda de todas formas: el aviso nunca bloquea al cliente.

create extension if not exists pg_net;

-- Envía el texto a cada chat configurado. Solo la usan los triggers (no se puede llamar desde la web).
create or replace function public.notificar_telegram(texto text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  token text;
  chats text;
  chat text;
begin
  select decrypted_secret into token from vault.decrypted_secrets where name = 'telegram_bot_token' limit 1;
  select decrypted_secret into chats from vault.decrypted_secrets where name = 'telegram_chat_id' limit 1;
  if coalesce(btrim(token), '') = '' or coalesce(btrim(chats), '') = '' then
    return;
  end if;
  foreach chat in array string_to_array(chats, ',') loop
    chat := btrim(chat);
    continue when chat = '';
    perform net.http_post(
      url := 'https://api.telegram.org/bot' || btrim(token) || '/sendMessage',
      body := jsonb_build_object('chat_id', chat, 'text', left(texto, 4000), 'disable_web_page_preview', true),
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  end loop;
exception when others then
  raise warning '[telegram] no se pudo enviar el aviso: %', sqlerrm;
end;
$$;

revoke all on function public.notificar_telegram(text) from public, anon, authenticated;

-- Fecha y hora en Colombia, p. ej. «16/12/2026 3:30 p. m.»
create or replace function public.telegram_fecha(t timestamptz)
returns text
language sql
stable
as $$
  select case when t is null then '—' else
    to_char(t at time zone 'America/Bogota', 'DD/MM/YYYY ')
    || ltrim(to_char(t at time zone 'America/Bogota', 'HH12:MI'), '0')
    || case when extract(hour from t at time zone 'America/Bogota') < 12 then ' a. m.' else ' p. m.' end
  end
$$;

-- ── Agenda del pie (todas las páginas) ─────────────────────────────────────────
create or replace function public.telegram_agenda_diagnostico()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  -- Se lee como JSON para no depender de que las migraciones de café (20261204) y preguntas (20261214) ya estén aplicadas
  j jsonb := to_jsonb(new);
  es_pregunta boolean := coalesce(j->>'tipo', 'sesion') = 'pregunta';
  motivo text;
  detalle text := '';
begin
  if es_pregunta then
    motivo := 'Pregunta: ' || coalesce(j->>'pregunta', '');
    detalle := E'\nContactar antes de: ' || telegram_fecha(new.contactar_antes);
  else
    motivo := case new.tema
      when 'comex' then 'Sesión de comercio exterior'
      when 'estrategia' then 'Sesión de estrategia comercial'
      when 'inversion' then 'Sesión de café, agroindustria e inversión'
      when 'formacion' then 'Sesión de formación'
      when 'cafe' then 'Compra de café verde'
      else coalesce(new.tema, 'Sesión')
    end;
    if new.tema = 'cafe' then
      motivo := motivo || ' — ' || coalesce(j->>'lote_nombre', j->>'lote_id', 'lote')
        || ', ' || coalesce(j->>'sacos', '?') || ' sacos'
        || coalesce(' (≈ USD ' || to_char((j->>'valor_referencia')::numeric, 'FM999G999G990D00') || ')', '')
        || case j->>'entrega' when 'fob' then ', entrega FOB Colombia' when 'cif' then ', entrega CIF puerto EE. UU.' when 'miami' then ', entrega bodega Miami' else '' end;
    end if;
    detalle := E'\nCita: ' || telegram_fecha(new.cita)
      || E'\nContactar antes de: ' || telegram_fecha(new.contactar_antes)
      || E'\nPrefiere: ' || case new.canal_contacto when 'llamada' then 'llamada' else 'WhatsApp' end;
  end if;

  perform notificar_telegram(
    case when es_pregunta then '❓ Nueva pregunta' else '📅 Nueva solicitud en la agenda' end
    || E'\n\nNombre: ' || new.nombre
    || E'\nTeléfono: ' || new.whatsapp
    || E'\nMotivo: ' || motivo
    || detalle
    || E'\nCorreo: ' || new.correo
    || coalesce(E'\nPágina: ' || new.pagina, '')
  );
  return new;
exception when others then
  raise warning '[telegram] agenda: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists telegram_aviso on agendas_diagnostico;
create trigger telegram_aviso after insert on agendas_diagnostico
  for each row execute function public.telegram_agenda_diagnostico();

-- ── Inscripciones al curso ───────────────────────────────────────────────────────
create or replace function public.telegram_inscripcion_curso()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  titulo text;
  motivo text;
begin
  if coalesce(new.origen, '') = 'manual' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    titulo := '🎓 Nueva inscripción al curso';
    motivo := 'Inscripción al Curso de Exportación de Café (fue a pagar con Stripe, pago pendiente)';
  elsif new.estado = 'pagado' and old.estado is distinct from 'pagado' then
    titulo := '✅ Pago confirmado del curso';
    motivo := 'Pagó el Curso de Exportación de Café'
      || case when new.monto is not null then ' — ' || new.monto::text || ' ' || upper(coalesce(new.moneda, '')) else '' end;
  else
    return new;
  end if;

  perform notificar_telegram(
    titulo
    || E'\n\nNombre: ' || new.nombre
    || E'\nTeléfono: ' || new.telefono
    || E'\nMotivo: ' || motivo
    || E'\nCorreo: ' || new.correo
    || E'\nCiudad: ' || new.ciudad || ', ' || new.pais
  );
  return new;
exception when others then
  raise warning '[telegram] inscripcion_curso: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists telegram_aviso on inscripciones_curso;
create trigger telegram_aviso after insert or update of estado on inscripciones_curso
  for each row execute function public.telegram_inscripcion_curso();

-- ── Academia: masterclass y llamada de 15 minutos ───────────────────────────────
create or replace function public.telegram_academia()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'academia_registros' then
    perform notificar_telegram(
      '🎥 Nuevo registro a la masterclass'
      || E'\n\nNombre: ' || new.nombre
      || E'\nTeléfono: +' || new.indicativo || ' ' || new.whatsapp
      || E'\nMotivo: Masterclass gratis de la Academia (' || new.perfil || ', volumen ' || new.volumen || ')'
      || E'\nCorreo: ' || new.correo
      || E'\nPaís: ' || new.pais
    );
  else
    perform notificar_telegram(
      '📞 Nueva llamada de 15 minutos (Academia)'
      || E'\n\nNombre: ' || new.nombre
      || E'\nTeléfono: ' || new.whatsapp
      || E'\nMotivo: Plan ' || case new.plan when 'pregrabado' then 'Pregrabado' when 'vivo' then 'Personalizado en vivo' when 'pro' then 'PRO con inventario' else new.plan end
      || E'\nFecha: ' || to_char(new.fecha, 'DD/MM/YYYY') || ' ' || new.hora
    );
  end if;
  return new;
exception when others then
  raise warning '[telegram] academia: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists telegram_aviso on academia_registros;
create trigger telegram_aviso after insert on academia_registros
  for each row execute function public.telegram_academia();

drop trigger if exists telegram_aviso on academia_agendas;
create trigger telegram_aviso after insert on academia_agendas
  for each row execute function public.telegram_academia();

-- ── Cubicajes que genera un cliente desde la landing o el diagnóstico ──────────
create or replace function public.telegram_cubicaje()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  -- Como JSON: funciona aunque la columna «contacto» (migración 20261029000000) aún no exista
  contacto jsonb := to_jsonb(new)->'contacto';
begin
  if new.origen not in ('landing', 'diagnostico') or jsonb_typeof(contacto) is distinct from 'object' then
    return new;
  end if;
  perform notificar_telegram(
    '📦 Nuevo cubicaje de un cliente'
    || E'\n\nNombre: ' || coalesce(contacto->>'nombre', '—')
    || E'\nTeléfono: ' || coalesce(contacto->>'whatsapp', '—')
    || E'\nMotivo: Cubicaje generado desde ' || case new.origen when 'landing' then 'la landing' else 'el diagnóstico' end
    || coalesce(E'\nCorreo: ' || nullif(contacto->>'correo', ''), '')
  );
  return new;
exception when others then
  raise warning '[telegram] cubicaje: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists telegram_aviso on cubicajes;
create trigger telegram_aviso after insert on cubicajes
  for each row execute function public.telegram_cubicaje();

-- Las funciones de los triggers tampoco se pueden llamar desde la web
revoke all on function public.telegram_agenda_diagnostico() from public, anon, authenticated;
revoke all on function public.telegram_inscripcion_curso() from public, anon, authenticated;
revoke all on function public.telegram_academia() from public, anon, authenticated;
revoke all on function public.telegram_cubicaje() from public, anon, authenticated;
