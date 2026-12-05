import AccesoHerramientas from '../../components/aula/AccesoHerramientas';
import SimuladorApp from '../../components/simulador/SimuladorApp';

// /aula/simulador: el simulador de costos, incluido con el curso (3 meses desde la compra)
export default function Simulador() {
  return (
    <AccesoHerramientas>
      <SimuladorApp />
    </AccesoHerramientas>
  );
}
