import { useState } from 'react';

import { CAMPOS, NUEVAS, conCapas, type Capa } from '../core/capas';
import { traducir } from '../core/i18n';
import { Sonidos } from '../core/motor';
import type { Idioma, Receta } from '../core/recetas';
import { DE_SALA } from './estilos';
import { Cerrar } from './iconos';

interface Props {
  receta: Receta;
  idioma: Idioma;
  alCerrar: () => void;
  alGuardar: (r: Receta) => void;
}

/**
 * Editor de capas: retocar una receta pieza a pieza (volumen, timbre, frecuencias, quitar o
 * añadir capas). Al guardar, la receta entera pasa por la validación del núcleo; si algo se
 * sale de sus límites, se dice cuál es el problema y no se guarda.
 */
export function Retocar({ receta, idioma, alCerrar, alGuardar }: Props) {
  const t = (c: string) => traducir(idioma, c);
  const s = DE_SALA.propio;
  const [nombre, setNombre] = useState(receta.nombre[idioma]);
  const [capas, setCapas] = useState<Capa[]>(() => receta.capas.map((c) => ({ ...c })));
  const [motivo, setMotivo] = useState<string | null>(null);

  const cambiar = (i: number, cambio: Capa) => setCapas((cs) => cs.map((c, k) => (k === i ? { ...c, ...cambio } : c)));
  const quitar = (i: number) => setCapas((cs) => cs.filter((_, k) => k !== i));
  const sinClave = (i: number, clave: string) =>
    setCapas((cs) => cs.map((c, k) => (k === i ? Object.fromEntries(Object.entries(c).filter(([q]) => q !== clave)) : c)));

  const guardar = async () => {
    const nueva = conCapas(receta, nombre, capas);
    const r = await Sonidos.validar({ receta: JSON.stringify(nueva) });
    if (r.motivo) return setMotivo(r.motivo);
    alGuardar(nueva);
  };

  const campo = 'mt-1 block min-h-11 w-full rounded-xl border border-borde bg-fondo px-3 text-base text-texto';
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/60 sm:items-center" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('retocar')}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-borde bg-panel p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl"
      >
        <div className="flex items-center gap-3">
          <h2 className={`flex-1 text-2xl font-semibold ${s.texto}`}>{t('retocar')}</h2>
          <button type="button" onClick={alCerrar} aria-label={t('cerrar')} className="flex h-11 w-11 items-center justify-center rounded-full text-tenue">
            <Cerrar className="h-6 w-6" />
          </button>
        </div>
        <p className="mt-1 text-sm text-tenue">{t('retocarQue')}</p>

        <label className="mt-4 block text-sm font-semibold text-tenue">
          {t('nombre')}
          <input type="text" maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} className={`${campo} font-normal`} />
        </label>

        {capas.map((c, i) => {
          const tipo = String(c.tipo);
          const nivel = Number(c.nivel_db ?? -20);
          return (
            <fieldset key={i} className="mt-4 rounded-2xl border border-borde p-4">
              <legend className="px-1 text-sm font-semibold">
                {i + 1}. {t(`capa.${tipo}`)}
              </legend>
              <label className="block text-sm text-tenue">
                {t('capa.volumen')} · <span className="tabular-nums">{nivel} dB</span>
                <input type="range" min={-48} max={-6} step={1} value={nivel} onChange={(e) => cambiar(i, { nivel_db: Number(e.target.value) })} className="mt-1 block w-full accent-[rgb(130,190,255)]" />
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(CAMPOS[tipo] ?? []).map((f) =>
                  f.tipo === 'opcion' ? (
                    <label key={f.clave} className="text-sm text-tenue">
                      {t(`capa.${f.clave}`)}
                      <select
                        value={String(c[f.clave] ?? f.vacio ?? '')}
                        onChange={(e) => (f.vacio && e.target.value === f.vacio ? sinClave(i, f.clave) : cambiar(i, { [f.clave]: e.target.value }))}
                        className={campo}
                      >
                        {[...(f.vacio ? [f.vacio] : []), ...f.opciones].map((o) => (
                          <option key={o} value={o}>
                            {t(`o.${o}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label key={f.clave} className="text-sm text-tenue">
                      {t(`capa.${f.clave}`)}
                      <input
                        type="number"
                        inputMode="decimal"
                        min={f.min}
                        max={f.max}
                        step={f.paso}
                        value={c[f.clave] === undefined || c[f.clave] === null ? '' : Number(c[f.clave])}
                        placeholder={f.opcional ? '—' : ''}
                        onChange={(e) => (e.target.value === '' && f.opcional ? sinClave(i, f.clave) : cambiar(i, { [f.clave]: Number(e.target.value) }))}
                        className={campo}
                      />
                    </label>
                  ),
                )}
                <label className="text-sm text-tenue">
                  {t('capa.reverb')}
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={1}
                    step={0.1}
                    value={Number(c.reverb ?? 0)}
                    onChange={(e) => cambiar(i, { reverb: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })}
                    className={campo}
                  />
                </label>
                <label className="text-sm text-tenue">
                  {t('capa.desde_s')}
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={5}
                    value={Number(c.desde_s ?? 0)}
                    onChange={(e) => cambiar(i, { desde_s: Math.max(0, Number(e.target.value) || 0) })}
                    className={campo}
                  />
                </label>
              </div>
              <button type="button" onClick={() => quitar(i)} disabled={capas.length <= 1} className="mt-3 min-h-10 rounded-full border border-red-400/40 px-4 text-sm text-red-200 disabled:opacity-40">
                {t('capa.quitar')}
              </button>
            </fieldset>
          );
        })}

        <label className="mt-4 block text-sm font-semibold text-tenue">
          {t('capa.anadir')}
          <select
            value=""
            onChange={(e) => e.target.value && setCapas((cs) => [...cs, { ...NUEVAS[e.target.value] }])}
            disabled={capas.length >= 10}
            className={`${campo} font-normal`}
          >
            <option value="">—</option>
            {Object.keys(NUEVAS).map((k) => (
              <option key={k} value={k}>
                {t(`capa.${k}`)}
              </option>
            ))}
          </select>
        </label>

        {motivo && (
          <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-200">
            {t('capa.rechazada')} {motivo}
          </p>
        )}
        <button type="button" onClick={() => void guardar()} className={`mt-6 flex min-h-14 w-full items-center justify-center rounded-full text-lg font-semibold ${s.boton}`}>
          {t('guardar')}
        </button>
      </div>
    </div>
  );
}
