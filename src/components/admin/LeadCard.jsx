import { Link } from 'react-router-dom';
import { Bean, Compass, CreditCard, GraduationCap, MessageSquarePlus, Ship, Sprout, StickyNote } from 'lucide-react';
import { TIPOS, getArea, tipoDeLead } from '../../data/catalog';
import { useI18n } from '../../i18n/LanguageContext';
import { fechaCorta, haceCuanto, hora, money } from '../../lib/format';
import { Cubo } from '../cubicaje/PaqueteIcono';
import { pagoSinCompletar, ultimoMotivo } from '../../lib/notasProspecto';
import { Trash } from '../ui/Icons';

// Servicio del que viene cada prospecto: ícono y color propios para reconocerlo de un vistazo en el tablero
const SERVICIOS = {
  comex: { Icono: Ship, tono: 'bg-[#E3EEF0] text-ink' },
  estrategia: { Icono: Compass, tono: 'bg-[#E9E6F4] text-[#3B2F6B]' },
  inversion: { Icono: Sprout, tono: 'bg-[#E4F0DF] text-[#2F5A22]' },
  formacion: { Icono: GraduationCap, tono: 'bg-[#FBEFD5] text-clay-ink' },
  cafe: { Icono: Bean, tono: 'bg-ink text-gold' },
};

function Servicio({ lead }) {
  const { t, lang } = useI18n();
  const cafe = lead.solicitudCafe;
  const { Icono, tono } = cafe ? SERVICIOS.cafe : SERVICIOS[lead.answers?.area] || SERVICIOS.comex;
  const nombre = cafe ? t('card.servicioCafe') : getArea(lead.answers?.area, lang).nombre;
  return (
    <div className={'-mx-4 -mt-4 flex items-start gap-2 rounded-t-[16px] px-4 py-2.5 ' + tono}>
      <Icono size={16} className="mt-px flex-none" aria-hidden="true" />
      <span className="flex min-w-0 flex-col">
        <span className="sr-only">{t('card.servicio')}: </span>
        <span className="text-[13px] leading-[1.3] font-semibold">{nombre}</span>
        {cafe && (
          <span className="text-xs opacity-85">
            {cafe.sacos} × {cafe.lote}
          </span>
        )}
        {lead.fuente && <span className="text-[11px] opacity-70">{t('card.via', { f: lead.fuente })}</span>}
      </span>
    </div>
  );
}

export function ScoreBadge({ score }) {
  const { t } = useI18n();
  const tone = score >= 8 ? 'bg-ink text-white' : score >= 6 ? 'bg-sage text-ink' : 'bg-[#ECEFEA] text-muted';
  return (
    <span aria-label={t('card.score', { s: score })} className={'box-border flex h-[26px] min-w-[38px] flex-none items-center justify-center rounded-full px-2 text-[13px] font-semibold ' + tone}>
      {score}/10
    </span>
  );
}

function meta(lead, t, lang) {
  // Las sesiones agendadas desde el pie ya traen la fecha de la llamada
  if (lead.stage === 0 && lead.cita && lead.fuente === 'Agenda web') return t('card.cita', { f: fechaCorta(lead.cita, lang) + ' · ' + hora(lead.cita, lang) });
  if (lead.stage === 0) return haceCuanto(lead.createdAt, lang);
  if (lead.stage === 1) return t('card.waiting');
  if (lead.stage === 2) return lead.cita ? fechaCorta(lead.cita, lang) + ' · ' + hora(lead.cita, lang) : t('card.noTime');
  return lead.valor ? money(lead.valor) : t('card.noValue');
}

// Promesa de la agenda del pie: "un asesor te contacta en 15–20 minutos". Se ve mientras el prospecto sigue en «Nuevo».
function PlazoContacto({ lead }) {
  const { t, lang } = useI18n();
  if (lead.stage !== 0 || !lead.contactarAntes) return null;
  const vencido = new Date(lead.contactarAntes) < new Date();
  const h = fechaCorta(lead.contactarAntes, lang) + ' ' + hora(lead.contactarAntes, lang);
  const canal = lead.canalContacto === 'llamada' ? 'llamada' : 'whatsapp';
  return (
    <span className={'rounded-full px-2.5 py-1 text-xs font-semibold ' + (vencido ? 'bg-[#FBE4E2] text-[#8C1D18]' : 'bg-ink text-gold')}>
      {t(vencido ? `card.contactoVencido.${canal}` : `card.contactarAntes.${canal}`, { h })}
    </span>
  );
}

export default function LeadCard({ lead, destacado, cubicajes = [], notas = [], onOpen, onNotas, onDelete, onDragStart, onDragEnd }) {
  const { t, lang } = useI18n();
  const tipo = TIPOS[lead.answers.perfil] || TIPOS.empresario;
  const motivo = pagoSinCompletar(lead) ? ultimoMotivo(notas) : null;

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', lead.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart?.(lead.id);
      }}
      onDragEnd={onDragEnd}
      // Doble clic (o Enter con el foco en la tarjeta) abre la ficha con los detalles
      onDoubleClick={(e) => {
        if (!e.target.closest('a, button')) onOpen?.();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === e.currentTarget) onOpen?.();
      }}
      tabIndex={0}
      title={t('ficha.hint')}
      aria-label={`${lead.nombre}. ${t('ficha.hint')}`}
      className={
        'flex cursor-grab flex-col gap-3 rounded-[18px_18px_18px_4px] border-[1.5px] bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(18,54,56,.10)] active:cursor-grabbing ' +
        (destacado ? 'border-gold' : 'border-transparent')
      }
    >
      <Servicio lead={lead} />
      <div className="flex items-start justify-between gap-2.5">
        <span className="flex min-w-0 flex-col gap-[3px]">
          <Link to={`/admin/prospectos/${lead.id}`} className="text-[15px] leading-[1.3] font-semibold text-ink no-underline hover:underline">
            {lead.nombre}
          </Link>
          <span className="text-xs text-muted">{lead.lugar || t('card.noCity')}</span>
        </span>
        <ScoreBadge score={lead.score} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-1 text-xs font-medium">
          <span aria-hidden="true" className="size-[7px] rounded-full" style={{ background: tipo.dot }} />
          {tipoDeLead(lead, lang)}
        </span>
        {lead.nuevo && <span className="rounded-full bg-gold/30 px-2.5 py-1 text-xs font-medium">{t('card.fromLanding')}</span>}
        <PlazoContacto lead={lead} />
        {motivo && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBE4E2] px-2.5 py-1 text-xs font-semibold text-[#8C1D18]">
            <CreditCard size={13} className="flex-none" aria-hidden="true" />
            {t(`notas.motivos.${motivo}`)}
          </span>
        )}
        {cubicajes.length > 0 && (
          <Link
            to={`/admin/cubicaje/${cubicajes[0].id}`}
            title={t('cub.marca.tarjetaT', { n: cubicajes.length })}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white no-underline hover:bg-ink-2"
          >
            <Cubo size={13} />
            {t('cub.marca.tarjeta')}
            {cubicajes.length > 1 && ` · ${cubicajes.length}`}
          </Link>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line-2 pt-2.5 text-xs text-muted">
        <span>{meta(lead, t, lang)}</span>
        <span className="flex items-center gap-1.5">
          {lead.stage === 2 && (
            <Link to={`/admin/prospectos/${lead.id}`} className="inline-flex min-h-8 items-center rounded-full bg-gold px-3 font-semibold text-ink no-underline">
              {t('card.brief')}
            </Link>
          )}
          {onNotas && (
            <button
              type="button"
              onClick={onNotas}
              aria-label={t('notas.ver', { n: lead.nombre }) + (notas.length ? ` (${notas.length})` : '')}
              title={notas.length ? t('notas.n', { n: notas.length }) : t('notas.agregar')}
              className={
                'flex h-8 min-w-8 flex-none cursor-pointer items-center justify-center gap-1 rounded-full border-0 px-2 text-xs font-semibold transition-colors ' +
                (notas.length ? 'bg-[#E9E6F4] text-[#3B2F6B] hover:bg-[#DAD4EE]' : 'bg-transparent text-muted hover:bg-mist hover:text-ink')
              }
            >
              {notas.length ? <StickyNote size={14} aria-hidden="true" /> : <MessageSquarePlus size={16} aria-hidden="true" />}
              {notas.length > 0 && notas.length}
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={t('card.eliminar', { n: lead.nombre })}
              title={t('card.eliminarT')}
              className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted transition-colors hover:bg-[#FBE4E2] hover:text-[#8C1D18]"
            >
              <Trash size={15} />
            </button>
          )}
        </span>
      </div>
    </article>
  );
}
