import { describe, expect, it } from 'vitest';

import { CAMPOS, NUEVAS, advertenciasPara, conCapas } from '../src/core/capas';
import { copiaDe } from '../src/core/diseno';
import { RECETAS } from '../src/core/recetas';

describe('editor de capas', () => {
  it('sabe retocar todos los tipos de capa que usa el catálogo', () => {
    const tipos = new Set(RECETAS.flatMap((e) => e.receta.capas.map((c) => String(c.tipo))));
    tipos.delete('mando'); // el tono en vivo es del laboratorio
    for (const t of tipos) expect(CAMPOS[t], t).toBeTruthy();
  });

  it('las advertencias siguen a las capas', () => {
    expect(advertenciasPara([{ tipo: 'pulso', forma: 'binaural' }], [])).toEqual(['auriculares', 'no_conducir']);
    expect(advertenciasPara([{ tipo: 'pulso', forma: 'isocronico' }], ['auriculares', 'epilepsia'])).toEqual(['no_conducir', 'epilepsia']);
    expect(advertenciasPara([{ tipo: 'ruido' }], ['auriculares', 'no_conducir'])).toEqual([]);
  });

  it('retocar conserva la receta y solo cambia lo retocado', () => {
    const copia = copiaDe(RECETAS.find((e) => e.receta.id === 'dormir.rosa-colchon')!.receta, '(copia)');
    const capas = copia.capas.filter((c) => c.tipo !== 'pulso').concat({ ...NUEVAS.instrumento });
    const r = conCapas(copia, 'Mi lluvia', capas);
    expect(r.nombre.es).toBe('Mi lluvia');
    expect(r.id).toBe(copia.id);
    expect(r.sala).toBe('propio');
    expect(r.techo_db).toBe(copia.techo_db);
    expect(r.advertencias).toEqual([]); // ya no hay binaural: sin auriculares
    expect(r.capas.at(-1)!.instrumento).toBe('arpa');
  });
});
