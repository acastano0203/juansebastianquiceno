-- La agenda de la sesión (pie de todas las páginas) también recibe la compra de café verde:
-- nuevo tema 'cafe' y los datos del lote pedido. Reemplaza al formulario de cotización aparte de /cafe-verde.

alter table agendas_diagnostico drop constraint if exists agendas_diagnostico_tema_check;
alter table agendas_diagnostico add constraint agendas_diagnostico_tema_check
  check (tema in ('comex', 'estrategia', 'inversion', 'formacion', 'cafe'));

alter table agendas_diagnostico
  add column if not exists lote_id text check (lote_id is null or char_length(lote_id) between 1 and 80),
  add column if not exists lote_nombre text check (lote_nombre is null or char_length(lote_nombre) between 1 and 160),
  add column if not exists sacos integer check (sacos is null or sacos between 1 and 1000),
  add column if not exists valor_referencia numeric(12, 2),
  -- Dónde quiere recibir el café: en Colombia (FOB), puerto de EE. UU. (CIF), bodega en Miami o aún no sabe
  add column if not exists entrega text check (entrega is null or entrega in ('fob', 'cif', 'miami', 'nose'));

-- Si el tema es café, el lote y los sacos son obligatorios
alter table agendas_diagnostico drop constraint if exists agendas_diagnostico_cafe_completo;
alter table agendas_diagnostico add constraint agendas_diagnostico_cafe_completo
  check (tema <> 'cafe' or (lote_id is not null and sacos is not null));
