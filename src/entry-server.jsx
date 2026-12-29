import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AuthProvider } from './lib/AuthContext';
import { LeadsProvider } from './data/LeadsContext';
import { LanguageProvider } from './i18n/LanguageContext';
import App from './App';

export { PAGINAS_SEO, SITIO, seoDe } from './config/seo';
export { armarHtml, revisarPlantilla } from './lib/htmlPagina';

// Solo se usa al compilar (scripts/prerender.mjs): devuelve el HTML de una página pública, en español.
// Mismos proveedores que main.jsx.
export const renderizar = (ruta) =>
  renderToString(
    <StaticRouter location={ruta}>
      <LanguageProvider>
        <AuthProvider>
          <LeadsProvider>
            <App />
          </LeadsProvider>
        </AuthProvider>
      </LanguageProvider>
    </StaticRouter>,
  );
