import HeroConsultoria from '../../components/public/HeroConsultoria';
import BannerCursoCafe from '../../components/public/BannerCursoCafe';
import CafeVerdeDestacado from '../../components/public/CafeVerdeDestacado';
import UltimosArticulos from '../../components/blog/UltimosArticulos';
import SiteFooter from '../../components/public/SiteFooter';
import { Animaciones } from '../../components/ui/Aparecer';

// Portada: la consultoría (hero migrado del sitio oficial), el banner del curso de café (va después del hero, como en el original)
// y el bloque de café verde (lotes destacados → /cafe-verde) y los últimos artículos del blog (si hay). Las herramientas (simulador y cubicaje) pasaron al aula.
export default function Landing() {
  return (
    // Animaciones: el contenido aparece suavemente al hacer scroll (solo en la portada)
    <Animaciones>
      <div className="min-w-0 bg-white text-ink">
        <HeroConsultoria />
        <BannerCursoCafe />
        <CafeVerdeDestacado />
        <UltimosArticulos />
        <SiteFooter />
      </div>
    </Animaciones>
  );
}
