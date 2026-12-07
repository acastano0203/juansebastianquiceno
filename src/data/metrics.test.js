import { describe, expect, it } from 'vitest';
import { metricasMes, ultimosMeses } from './metrics';

const now = new Date(2026, 11, 7, 12);
const lead = (over) => ({ id: Math.random().toString(36), nombre: 'X', lugar: '', answers: { area: 'comex' }, stage: 0, createdAt: new Date(2026, 11, 2).toISOString(), activity: [], ...over });

describe('resultados reales', () => {
  it('sin prospectos todo queda en cero', () => {
    const d = metricasMes([], 2026, 11, 'es', now);
    expect([d.leads, d.calificados, d.llamadas, d.propuestas, d.cierres, d.valor]).toEqual([0, 0, 0, 0, 0, 0]);
    expect(d.respuesta).toBeNull();
  });

  it('cuenta la cohorte del mes, los cierres del mes y el tiempo de respuesta', () => {
    const leads = [
      lead({ stage: 1, activity: [{ k: 'calificado', at: new Date(2026, 11, 2, 2).toISOString() }] }),
      lead({ stage: 4, valor: 1000, activity: [{ k: 'cerrado', at: new Date(2026, 11, 5).toISOString() }] }),
      lead({ createdAt: new Date(2026, 10, 20).toISOString() }), // noviembre: no cuenta en diciembre
    ];
    const d = metricasMes(leads, 2026, 11, 'es', now);
    expect(d.leads).toBe(2);
    expect(d.calificados).toBe(2);
    expect(d.cierres).toBe(1);
    expect(d.valor).toBe(1000);
    expect(d.respuesta).toBe('37 h 0 min'); // promedio de 2 h y 72 h
    expect(d.cerrado).toBe(false);
  });

  it('últimos 6 meses terminan en el actual', () => {
    const serie = ultimosMeses([], 6, 'es', now);
    expect(serie).toHaveLength(6);
    expect(serie.at(-1).id).toBe('2026-12');
    expect(serie[0].id).toBe('2026-07');
  });
});
