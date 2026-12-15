-- Tablero de prospectos: además de las reservas de la agenda (agendas_diagnostico), cada solicitud de un cliente
-- crea su tarjeta: inscripciones al curso, registros a la masterclass, llamadas de 15 minutos de la Academia y
-- cubicajes generados desde la landing o el diagnóstico.
--
-- Esas tablas tienen su propio permiso (inscripciones, cubicaje). Para que quien maneja el tablero las vea todas sin
-- abrirle esos módulos, esta función devuelve solo los datos de contacto de cada solicitud a quien tiene el
-- permiso del tablero. El panel convierte cada una en tarjeta y guarda su id en prospectos.agendas para no repetirla.
-- Las inscripciones manuales del panel (origen 'manual') no entran: no son solicitudes de un cliente.

create or replace function public.prospectos_fuentes()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (public.tiene_permiso('pipeline') or public.tiene_permiso('briefs') or public.tiene_permiso('propuestas')) then
    return '[]'::jsonb;
  end if;

  return coalesce((
    select jsonb_agg(f order by f->>'creado_en')
    from (
      select jsonb_build_object(
        'fuente', 'inscripcion', 'id', i.id, 'creado_en', i.creado_en,
        'nombre', i.nombre, 'telefono', i.telefono, 'correo', i.correo,
        'estado', i.estado, 'ciudad', i.ciudad, 'pais', i.pais,
        'monto', i.monto, 'moneda', i.moneda, 'pagado_en', i.pagado_en
      ) as f
      from inscripciones_curso i
      where coalesce(i.origen, '') <> 'manual'

      union all
      select jsonb_build_object(
        'fuente', 'masterclass', 'id', r.id, 'creado_en', r.creado_en,
        'nombre', r.nombre, 'telefono', '+' || r.indicativo || r.whatsapp, 'correo', r.correo,
        'pais', r.pais, 'perfil', r.perfil, 'volumen', r.volumen, 'exporto', r.exporto
      )
      from academia_registros r

      union all
      select jsonb_build_object(
        'fuente', 'academia', 'id', a.id, 'creado_en', a.creado_en,
        'nombre', a.nombre, 'telefono', a.whatsapp,
        'plan', a.plan, 'fecha', a.fecha, 'hora', a.hora
      )
      from academia_agendas a

      union all
      -- «contacto» se lee como JSON de la fila: así funciona aunque falte la migración 20261029000000_cubicajes_landing
      select jsonb_build_object(
        'fuente', 'cubicaje', 'id', c.id, 'creado_en', c.created_at,
        'nombre', coalesce(nullif(c.j->'contacto'->>'nombre', ''), c.nombre), 'telefono', c.j->'contacto'->>'whatsapp',
        'correo', c.j->'contacto'->>'correo', 'prospecto_id', c.prospecto_id, 'origen', c.origen,
        'cubicaje', c.nombre, 'contenedor', c.tipo_contenedor, 'ocupacion', c.ocupacion
      )
      from (select cu.*, to_jsonb(cu) as j from cubicajes cu) c
      where c.origen in ('landing', 'diagnostico') and jsonb_typeof(c.j->'contacto') = 'object'
    ) s
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.prospectos_fuentes() from public, anon;
grant execute on function public.prospectos_fuentes() to authenticated;
