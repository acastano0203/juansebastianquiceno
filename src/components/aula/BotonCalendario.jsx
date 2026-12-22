import { useSyncExternalStore } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CalendarAdd01Icon, CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { useI18n } from '../../i18n/LanguageContext';
import { claveAgendada, enlaceGoogleCalendar } from '../../lib/cohortes';

// Sesiones que el alumno ya llevó a su calendario. Se recuerda en este navegador: Google no avisa si el evento
// se guardó, así que cuenta desde que se abre el enlace (o se descarga el .ics).
const CLAVE = 'aula.sesiones-agendadas';
const oyentes = new Set();
let memoria = '[]'; // respaldo si el navegador no deja usar localStorage

const leer = () => {
  try {
    return localStorage.getItem(CLAVE) ?? memoria;
  } catch {
    return memoria;
  }
};
const lista = (texto) => {
  try {
    const v = JSON.parse(texto);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const suscribir = (f) => {
  oyentes.add(f);
  window.addEventListener('storage', f);
  return () => {
    oyentes.delete(f);
    window.removeEventListener('storage', f);
  };
};

export function marcarAgendadas(sesiones) {
  memoria = JSON.stringify([...new Set([...lista(leer()), ...sesiones.map(claveAgendada)])].slice(-300));
  try {
    localStorage.setItem(CLAVE, memoria);
  } catch {
    /* queda en memoria hasta recargar */
  }
  oyentes.forEach((f) => f());
}

/** «Agregar a mi calendario»; cuando ya se agregó, el botón se cambia por un aviso. */
export default function BotonCalendario({ s, cohorte, className, claseAgendada, icono = 16 }) {
  const { t } = useI18n();
  const agendada = lista(useSyncExternalStore(suscribir, leer)).includes(claveAgendada(s));
  if (agendada) {
    return (
      <span className={'inline-flex items-center gap-1.5 ' + claseAgendada}>
        <HugeiconsIcon icon={CheckmarkCircle02Icon} size={icono} aria-hidden="true" />
        {t('aula.cohortes.enCalendario')}
      </span>
    );
  }
  return (
    // El cambio espera a que el navegador abra Google Calendar: si el enlace desaparece antes, podría no abrirse
    <a href={enlaceGoogleCalendar(s, cohorte)} target="_blank" rel="noreferrer" onClick={() => setTimeout(() => marcarAgendadas([s]), 300)} className={className}>
      <HugeiconsIcon icon={CalendarAdd01Icon} size={icono} aria-hidden="true" />
      {t('aula.cohortes.agregarCalendario')}
    </a>
  );
}
