import { Fragment, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/LanguageContext';
import PaginaSeccion from '../../components/public/PaginaSeccion';
import { RESPONSABLE, URL_PRIVACIDAD, URL_TERMINOS, VERSION_LEGAL } from '../../config/legal';

// Páginas legales: /politica-de-privacidad y /terminos-y-condiciones (textos en src/i18n/legal.js).
// Las direcciones que aparecen en el texto se convierten en enlaces.

const URL = /(https?:\/\/[^\s),]+[^\s).,])/g;

function ConEnlaces({ texto }) {
  const partes = texto.split(URL);
  return partes.map((p, i) =>
    i % 2 ? (
      <a key={i} href={p} className="break-all text-clay-ink underline underline-offset-2">
        {p}
      </a>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}

export default function Legal({ doc }) {
  const { t, lang } = useI18n();
  const x = t(`legal.${doc}`);
  const vars = {
    nombre: RESPONSABLE.nombre,
    documento: RESPONSABLE.documento ? ` (${RESPONSABLE.documento})` : '',
    marca: RESPONSABLE.marcaSms,
    correo: RESPONSABLE.correo,
    whatsapp: RESPONSABLE.whatsapp,
    ciudad: RESPONSABLE.ciudad,
    sitio: RESPONSABLE.sitio,
    privacidad: URL_PRIVACIDAD,
    terminos: URL_TERMINOS,
  };
  const r = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  const fecha = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(VERSION_LEGAL + 'T12:00:00'));

  useEffect(() => {
    document.title = `${x.titulo} · Juan Sebastián Quiceno`;
  }, [x.titulo]);

  return (
    <PaginaSeccion>
      <article className="mx-auto flex max-w-[820px] flex-col gap-8 px-[22px] py-12 md:px-10 md:py-16">
        <header className="flex flex-col gap-3">
          <h1 className="m-0 font-serif text-[32px] leading-[1.1] font-semibold text-balance md:text-[44px]">{x.titulo}</h1>
          <p className="m-0 text-sm text-muted">{t('legal.actualizado', { fecha })}</p>
          <p className="m-0 text-[16px] leading-[1.7] text-ink/85">
            <ConEnlaces texto={r(x.intro)} />
          </p>
        </header>
        {x.secciones.map((s) => (
          <section key={s.t} className="flex flex-col gap-3">
            <h2 className="m-0 font-serif text-[22px] leading-[1.2] font-semibold md:text-[26px]">{s.t}</h2>
            {(s.p || []).map((p) => (
              <p key={p} className="m-0 text-[15.5px] leading-[1.7] text-ink/85">
                <ConEnlaces texto={r(p)} />
              </p>
            ))}
            {s.lista && (
              <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[15.5px] marker:text-clay leading-[1.65] text-ink/85">
                {s.lista.map((li) => (
                  <li key={li}>
                    <ConEnlaces texto={r(li)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <Link to="/" className="self-start text-sm font-semibold text-ink underline underline-offset-4">
          {t('legal.volver')}
        </Link>
      </article>
    </PaginaSeccion>
  );
}
