import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import { LeadsProvider } from './data/LeadsContext';
import { LanguageProvider } from './i18n/LanguageContext';
import { BlogInicial, leerDatosIniciales } from './components/blog/datosBlog';
import App from './App';
import './index.css';

// Enlaces de invitación o de recuperación de Supabase Auth: si llegan a otra página (p. ej. la portada,
// cuando la URL de destino no está en la lista de Redirect URLs de Supabase), se llevan a crear la contraseña.
if (/[#&]type=(invite|recovery)\b/.test(window.location.hash) && window.location.pathname !== '/aula/nueva-clave') {
  window.history.replaceState(null, '', '/aula/nueva-clave' + window.location.hash);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <LeadsProvider>
            <BlogInicial.Provider value={leerDatosIniciales()}>
              <App />
            </BlogInicial.Provider>
          </LeadsProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
);
