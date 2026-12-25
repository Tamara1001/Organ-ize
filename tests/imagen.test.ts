import { describe, expect, it } from 'vitest';
import { cambiar, conEfectos, conPreajuste, PREAJUSTES, rebajada, sanear } from '../src/escena/imagen';

describe('calidad de imagen', () => {
  it('un guardado viejo pasa a Web, y sin gráficos completos, a Rendimiento', () => {
    expect(sanear(undefined, true).preajuste).toBe('web'); expect(sanear(undefined, false).preajuste).toBe('rendimiento'); expect(sanear('roto').preajuste).toBe('web');
  });
  it('tocar algo suelto pasa a «medida», y volver atrás recupera el preajuste', () => {
    const o = cambiar(conPreajuste('ultra'), 'reflejos', '0'); expect(o.preajuste).toBe('medida'); expect(cambiar(o, 'reflejos', '1').preajuste).toBe('ultra');
  });
  it('lo guardado a medida vuelve igual y lo inválido se ignora', () => {
    const o = cambiar(conPreajuste('web'), 'oclusion', 2); expect(sanear(JSON.parse(JSON.stringify(o)))).toEqual(o);
    expect(sanear({ preajuste: 'medida', oclusion: 9, sombras: 'x' }).preajuste).toBe('web'); expect(cambiar(o, 'oclusion', '7')).toBe(o); expect(cambiar(o, 'toString', '1')).toBe(o);
  });
  it('Rendimiento dibuja derecho a la pantalla y los demás no', () => {
    for (const k of Object.keys(PREAJUSTES) as (keyof typeof PREAJUSTES)[]) expect(conEfectos(conPreajuste(k))).toBe(k !== 'rendimiento');
    expect(rebajada(conPreajuste('web'), 2).resolucion).toBe(0); expect(rebajada(conPreajuste('web'), 0).preajuste).toBe('web');
  });
});
