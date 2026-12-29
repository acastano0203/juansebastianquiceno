import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useProximoLead } from './data/LeadsContext';
import ScrollAlNavegar from './components/ui/ScrollAlNavegar';
import MetaPixelRutas from './components/ui/MetaPixelRutas';
import Seo from './components/ui/Seo';
import Landing from './pages/public/Landing';
import SobreMi from './pages/public/SobreMi';
import CasosExito from './pages/public/CasosExito';
import Servicios from './pages/public/Servicios';
import Criterios from './pages/public/Criterios';
import Programas from './pages/public/Programas';
import VideosPodcast from './pages/public/VideosPodcast';
import Sedes from './pages/public/Sedes';
import Blog from './pages/public/Blog';
import BlogArticulo from './pages/public/BlogArticulo';
import Legal from './pages/public/Legal';
import { RUTA_PRIVACIDAD, RUTA_TERMINOS } from './config/legal';
import CafeVerde from './pages/public/CafeVerde';
import CursoCafe from './pages/public/CursoCafe';
import CursoCafeGracias from './pages/public/CursoCafeGracias';
import Inscripciones from './pages/admin/Inscripciones';
import Curso from './pages/admin/Curso';
import AulaLayout from './pages/aula/AulaLayout';
import AulaInicio from './pages/aula/Inicio';
import AulaLeccion from './pages/aula/Leccion';
import AulaTest from './pages/aula/Test';
import AulaApuntes from './pages/aula/Apuntes';
import AulaSimulador from './pages/aula/Simulador';
import AulaCubicaje from './pages/aula/Cubicaje';
import AulaCohortes from './pages/aula/Cohortes';
import AulaIngresar from './pages/aula/Ingresar';
import AulaNuevaClave from './pages/aula/NuevaClave';
import { RUTA_CURSO_CAFE } from './config/cursoCafe';
import { RUTA_CAFE_VERDE } from './config/cafeVerde';
import Academia from './pages/public/academia/Academia';
import AcademiaMasterclass from './pages/public/academia/Masterclass';
import AcademiaGracias from './pages/public/academia/Gracias';
import AcademiaInscripcion from './pages/public/academia/Inscripcion';
import Login from './pages/admin/Login';
import AdminLayout, { Permiso } from './components/admin/AdminLayout';
import { PROPUESTAS_ACTIVAS } from './config/permisos';
import Usuarios from './pages/admin/Usuarios';
import Pipeline from './pages/admin/Pipeline';
import Brief from './pages/admin/Brief';
import Propuesta from './pages/admin/Propuesta';
import Resultados from './pages/admin/Resultados';
import Reservas from './pages/admin/Reservas';
import Cohortes from './pages/admin/Cohortes';
import Cohorte from './pages/admin/Cohorte';
import BlogPanel from './pages/admin/Blog';
import DashboardCubicaje from './pages/admin/cubicaje/Dashboard';
import ListaCubicajes from './pages/admin/cubicaje/Lista';
import EditarCubicaje from './pages/admin/cubicaje/Editar';
import DetalleCubicaje from './pages/admin/cubicaje/Detalle';

// El editor de texto pesa: se descarga solo al escribir un artículo, no con el sitio
const EditarArticulo = lazy(() => import('./pages/admin/BlogEditar'));
const Editor = (props) => (
  <Permiso modulo="blog">
    <Suspense fallback={null}>
      <EditarArticulo {...props} />
    </Suspense>
  </Permiso>
);

// "Briefs" y "Propuestas" del menú abren el prospecto con la próxima llamada
function ProximoLead({ to }) {
  const lead = useProximoLead();
  return <Navigate to={lead ? `${to}/${lead.id}` : '/admin'} replace />;
}

export default function App() {
  return (
    <>
      <ScrollAlNavegar />
      <Seo />
      <MetaPixelRutas />
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/sobre-mi" element={<SobreMi />} />
      <Route path="/casos-de-exito" element={<CasosExito />} />
      <Route path="/servicios" element={<Servicios />} />
      <Route path="/criterios" element={<Criterios />} />
      <Route path="/programas" element={<Programas />} />
      <Route path="/videos-podcast" element={<VideosPodcast />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogArticulo />} />
      <Route path="/sedes" element={<Sedes />} />
      <Route path={RUTA_PRIVACIDAD} element={<Legal key="privacidad" doc="privacidad" />} />
      <Route path={RUTA_TERMINOS} element={<Legal key="terminos" doc="terminos" />} />
      <Route path={RUTA_CAFE_VERDE} element={<CafeVerde />} />
      <Route path={RUTA_CURSO_CAFE} element={<CursoCafe />} />
      <Route path={`${RUTA_CURSO_CAFE}/gracias`} element={<CursoCafeGracias />} />
      {/* Misma dirección que tenía en el sitio anterior, para no romper enlaces ni anuncios existentes */}
      <Route path="/presentacion-del-curso" element={<Navigate to={RUTA_CURSO_CAFE} replace />} />
      {/* El simulador y el cubicaje ya no son públicos: están en el aula, para quienes compraron el curso */}
      <Route path="/simulador" element={<Navigate to={`${RUTA_CURSO_CAFE}?herramientas=1`} replace />} />
      <Route path="/diagnostico" element={<Navigate to={`${RUTA_CURSO_CAFE}?herramientas=1`} replace />} />
      <Route path="/cubicaje" element={<Navigate to={`${RUTA_CURSO_CAFE}?herramientas=1`} replace />} />
      <Route path="/academia" element={<Academia />} />
      <Route path="/academia/masterclass" element={<AcademiaMasterclass />} />
      <Route path="/academia/gracias" element={<AcademiaGracias />} />
      <Route path="/academia/inscripcion" element={<AcademiaInscripcion />} />
      {/* Aula del curso: solo alumnos que pagaron y crearon su contraseña (o el equipo con permiso "curso") */}
      <Route path="/aula/ingresar" element={<AulaIngresar />} />
      <Route path="/aula/nueva-clave" element={<AulaNuevaClave />} />
      <Route path="/aula" element={<AulaLayout />}>
        <Route index element={<AulaInicio />} />
        <Route path="leccion/:id" element={<AulaLeccion />} />
        <Route path="test/:id" element={<AulaTest />} />
        <Route path="apuntes" element={<AulaApuntes />} />
        <Route path="simulador" element={<AulaSimulador />} />
        <Route path="cubicaje" element={<AulaCubicaje />} />
        <Route path="cohortes" element={<AulaCohortes />} />
      </Route>
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        {/* Cada página exige el permiso de su módulo (roles.permisos); sin él, se redirige a la primera permitida */}
        <Route index element={<Permiso modulo="pipeline"><Pipeline /></Permiso>} />
        <Route path="prospectos/:id" element={<Permiso modulo="briefs"><Brief /></Permiso>} />
        <Route path="briefs" element={<Permiso modulo="briefs"><ProximoLead to="/admin/prospectos" /></Permiso>} />
        {/* Propuestas apagadas por ahora (config/permisos.js → PROPUESTAS_ACTIVAS): sus enlaces vuelven al tablero */}
        <Route path="propuestas" element={PROPUESTAS_ACTIVAS ? <Permiso modulo="propuestas"><ProximoLead to="/admin/propuestas" /></Permiso> : <Navigate to="/admin" replace />} />
        <Route path="propuestas/:id" element={PROPUESTAS_ACTIVAS ? <Permiso modulo="propuestas"><Propuesta /></Permiso> : <Navigate to="/admin" replace />} />
        <Route path="resultados" element={<Permiso modulo="resultados"><Resultados /></Permiso>} />
        <Route path="inscripciones" element={<Permiso modulo="inscripciones"><Inscripciones /></Permiso>} />
        <Route path="curso" element={<Permiso modulo="curso"><Curso /></Permiso>} />
        <Route path="reservas" element={<Permiso modulo="reservas"><Reservas /></Permiso>} />
        <Route path="cafe-verde" element={<Permiso modulo="cafe"><Reservas key="cafe" soloCafe /></Permiso>} />
        <Route path="cohortes" element={<Permiso modulo="cohortes"><Cohortes /></Permiso>} />
        <Route path="cohortes/:id" element={<Permiso modulo="cohortes"><Cohorte /></Permiso>} />
        <Route path="blog" element={<Permiso modulo="blog"><BlogPanel /></Permiso>} />
        <Route path="blog/nuevo" element={<Editor key="nuevo" />} />
        <Route path="blog/:id" element={<Editor key="editar" />} />
        <Route path="cubicaje" element={<Permiso modulo="cubicaje"><DashboardCubicaje /></Permiso>} />
        <Route path="cubicaje/lista" element={<Permiso modulo="cubicaje"><ListaCubicajes /></Permiso>} />
        <Route path="cubicaje/nuevo" element={<Permiso modulo="cubicaje"><EditarCubicaje key="nuevo" /></Permiso>} />
        <Route path="cubicaje/:id" element={<Permiso modulo="cubicaje"><DetalleCubicaje /></Permiso>} />
        <Route path="cubicaje/:id/editar" element={<Permiso modulo="cubicaje"><EditarCubicaje key="editar" /></Permiso>} />
        <Route path="usuarios" element={<Permiso modulo="usuarios"><Usuarios /></Permiso>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
