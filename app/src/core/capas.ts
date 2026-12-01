// El editor de capas: qué se puede retocar de cada tipo de capa de una receta. Sirve para las
// copias del catálogo ("Usar como base") y para lo que llega por un código largo. Los rangos
// son los del núcleo, que valida la receta entera antes de guardarla.

import banco from '../../../assets/audio/banco.json';
import type { Receta } from './recetas';

export type Capa = Record<string, unknown>;

type Campo =
  | { clave: string; tipo: 'numero'; min: number; max: number; paso: number; opcional?: boolean }
  | { clave: string; tipo: 'opcion'; opciones: string[]; vacio?: string };

const instrumentos = Object.keys(banco.instrumentos);
const sostenidos = instrumentos.filter((i) => (banco.instrumentos as Record<string, { sostenido: boolean }>)[i].sostenido);
const MODOS = ['re_pentatonico', 'menor', 'quintas'];
const nota = { clave: 'raiz_hz', tipo: 'numero', min: 40, max: 400, paso: 0.01, opcional: true } as const;

/** Lo que se puede cambiar de cada tipo de capa, además del volumen, la reverberación y la entrada. */
export const CAMPOS: Record<string, Campo[]> = {
  ruido: [{ clave: 'color', tipo: 'opcion', opciones: ['rosa', 'marron', 'blanco'] }, { clave: 'oleaje_s', tipo: 'numero', min: 4, max: 60, paso: 1, opcional: true }],
  tono: [{ clave: 'hz', tipo: 'numero', min: 20, max: 16000, paso: 0.01 }],
  pulso: [
    { clave: 'forma', tipo: 'opcion', opciones: ['binaural', 'isocronico', 'am'] },
    { clave: 'portadora_hz', tipo: 'numero', min: 60, max: 1000, paso: 0.01 },
    { clave: 'beat_hz', tipo: 'numero', min: 0.5, max: 45, paso: 0.01 },
    { clave: 'beat_hz_final', tipo: 'numero', min: 0.5, max: 45, paso: 0.01, opcional: true },
  ],
  colchon: [{ clave: 'timbre', tipo: 'opcion', opciones: sostenidos, vacio: 'sintetico' }, { clave: 'modo', tipo: 'opcion', opciones: MODOS }, nota],
  instrumento: [
    { clave: 'instrumento', tipo: 'opcion', opciones: instrumentos },
    { clave: 'notas_por_minuto', tipo: 'numero', min: 0.5, max: 30, paso: 0.5 },
    { clave: 'modo', tipo: 'opcion', opciones: MODOS },
    nota,
  ],
  ambiente: [{ clave: 'ambiente', tipo: 'opcion', opciones: Object.keys(banco.ambientes) }],
  naturaleza: [{ clave: 'clase', tipo: 'opcion', opciones: ['viento', 'lluvia', 'aves'] }],
  eventos: [{ clave: 'evento', tipo: 'opcion', opciones: Object.keys(banco.eventos) }, { clave: 'cada_s', tipo: 'numero', min: 15, max: 900, paso: 5 }],
  respiracion: [{ clave: 'inhalar_s', tipo: 'numero', min: 1, max: 20, paso: 0.5 }, { clave: 'exhalar_s', tipo: 'numero', min: 1, max: 20, paso: 0.5 }],
  serie: [{ clave: 'base_hz', tipo: 'numero', min: 1, max: 200, paso: 0.01 }],
  barrido: [
    { clave: 'desde_hz', tipo: 'numero', min: 20, max: 16000, paso: 1 },
    { clave: 'hasta_hz', tipo: 'numero', min: 20, max: 16000, paso: 1 },
    { clave: 'periodo_s', tipo: 'numero', min: 2, max: 600, paso: 1 },
  ],
};

/** Capas que se pueden añadir, con valores que suenan bien de entrada. */
export const NUEVAS: Record<string, Capa> = {
  ruido: { tipo: 'ruido', color: 'rosa', paso_bajo_hz: 1800, nivel_db: -20 },
  ambiente: { tipo: 'ambiente', ambiente: 'hidrofono', nivel_db: -26 },
  naturaleza: { tipo: 'naturaleza', clase: 'lluvia', nivel_db: -20 },
  colchon: { tipo: 'colchon', modo: 're_pentatonico', timbre: 'cuerdas', voces: 5, ciclo_s: 200, nivel_db: -18, reverb: 0.5 },
  instrumento: { tipo: 'instrumento', instrumento: 'arpa', modo: 're_pentatonico', ciclo_s: 200, notas_por_minuto: 5, nivel_db: -24, reverb: 0.7 },
  tono: { tipo: 'tono', hz: 432, armonicos: 2, nivel_db: -28 },
  pulso: { tipo: 'pulso', forma: 'isocronico', portadora_hz: 200, beat_hz: 6, nivel_db: -32 },
  eventos: { tipo: 'eventos', evento: 'carillon', cada_s: 60, nivel_db: -28, reverb: 0.8 },
  respiracion: { tipo: 'respiracion', inhalar_s: 4, exhalar_s: 6, hz: 196, nivel_db: -17, transicion_s: 2 },
};

/** Las advertencias que exigen las capas, conservando las que la receta ya traía. */
export function advertenciasPara(capas: Capa[], previas: string[]): string[] {
  const pulsos = capas.filter((c) => c.tipo === 'pulso');
  const propias = previas.filter((a) => a !== 'auriculares' && a !== 'no_conducir');
  return [...(pulsos.some((c) => c.forma === 'binaural') ? ['auriculares'] : []), ...(pulsos.length ? ['no_conducir'] : []), ...propias];
}

/** La receta con sus capas retocadas, lista para validar con el núcleo. */
export function conCapas(receta: Receta, nombre: string, capas: Capa[]): Receta {
  const limpio = nombre.trim().slice(0, 60) || receta.nombre.es;
  const usaReverb = capas.some((c) => typeof c.reverb === 'number' && c.reverb > 0);
  return {
    ...receta,
    nombre: { es: limpio, en: limpio },
    capas,
    advertencias: advertenciasPara(capas, receta.advertencias),
    ...(usaReverb && !receta.espacio ? { espacio: { rt60_s: 6, amortiguacion_hz: 3500 } } : {}),
    diseno: undefined,
  };
}
