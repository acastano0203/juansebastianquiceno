-- Se puede ejecutar más de una vez sin error (si ya se aplicó en parte, completa lo que falte).
--
-- Blog del sitio (/blog), administrado desde el panel (/admin/blog, permiso nuevo "blog").
--
-- · Los visitantes leen solo los artículos publicados; los borradores los ve únicamente el equipo.
-- · El contenido se guarda como JSON del editor (no HTML): el sitio lo dibuja con sus propios estilos.
-- · Las imágenes van al bucket público "blog", en una carpeta por artículo.

-- ── Nuevo módulo del panel: "blog" ────────────────────────────────────────────
-- Debe coincidir con src/config/permisos.js. Los demás roles se habilitan en /admin/usuarios.
create or replace function public.modulos_panel() returns text[]
language sql immutable as $$
  select array['pipeline', 'briefs', 'propuestas', 'resultados', 'inscripciones', 'curso', 'reservas', 'cafe', 'cubicaje', 'cohortes', 'blog', 'usuarios']
$$;

update roles set permisos = public.modulos_panel() where sistema;

-- ── Artículos ─────────────────────────────────────────────────────────────────
create table if not exists blog_articulos (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  -- Primera vez que se publicó (la pone la base). No cambia al editar ni al retirar y volver a publicar.
  publicado_en timestamptz,
  estado text not null default 'borrador' check (estado in ('borrador', 'publicado')),
  -- Dirección: /blog/<slug>
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  titulo text not null check (char_length(titulo) between 3 and 160),
  resumen text not null default '' check (char_length(resumen) <= 320),
  contenido jsonb not null default '{"type":"doc","content":[]}',
  portada_url text check (portada_url ~ '^https://' and char_length(portada_url) <= 600),
  portada_alt text check (char_length(portada_alt) <= 200),
  categoria text check (char_length(categoria) between 2 and 40),
  minutos int not null default 1 check (minutos between 1 and 240),
  -- Título y descripción para Google; vacíos: se usan el título y el resumen
  seo_titulo text check (char_length(seo_titulo) <= 90),
  seo_descripcion text check (char_length(seo_descripcion) <= 200)
);
create index if not exists blog_articulos_publicados on blog_articulos (publicado_en desc) where estado = 'publicado';

create or replace function public.blog_fechar() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then new.publicado_en := old.publicado_en; else new.publicado_en := null; end if;
  if new.estado = 'publicado' and new.publicado_en is null then new.publicado_en := now(); end if;
  new.actualizado_en := now();
  return new;
end $$;
drop trigger if exists blog_articulos_fechar on blog_articulos;
create trigger blog_articulos_fechar before insert or update on blog_articulos for each row execute function public.blog_fechar();

-- ── Acceso ────────────────────────────────────────────────────────────────────
alter table blog_articulos enable row level security;
grant select on blog_articulos to anon;
grant select, insert, update, delete on blog_articulos to authenticated;

drop policy if exists "blog_leer_publicados" on blog_articulos;
create policy "blog_leer_publicados" on blog_articulos for select to anon, authenticated using (estado = 'publicado');
drop policy if exists "blog_gestionar" on blog_articulos;
create policy "blog_gestionar" on blog_articulos for all to authenticated
  using (public.tiene_permiso('blog')) with check (public.tiene_permiso('blog'));

-- ── Imágenes ──────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog', 'blog', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Verlas es público (por su dirección); listarlas, subirlas y borrarlas es del equipo
drop policy if exists "blog_imagenes_listar" on storage.objects;
create policy "blog_imagenes_listar" on storage.objects for select to authenticated
  using (bucket_id = 'blog' and public.tiene_permiso('blog'));
drop policy if exists "blog_imagenes_subir" on storage.objects;
create policy "blog_imagenes_subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'blog' and public.tiene_permiso('blog'));
drop policy if exists "blog_imagenes_borrar" on storage.objects;
create policy "blog_imagenes_borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'blog' and public.tiene_permiso('blog'));
