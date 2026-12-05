import { llamarGeminiServidor } from '@/api/claves-api';
import {
  alinearPlantillaASNaMe,
  calcularBolton,
  calcularNance,
  detectarContornoAnatomicoEnCanvas,
  generarPlantillaWebCeph,
  SintesisRicketts,
} from '@/lib/cefalometria-calculos';
import { completarConPlantillaDeformada } from '@/lib/cefalometria-ajuste';
import {
  CalibracionRegla,
  MedicionResultado,
  PuntosCefalometricosMap,
} from '@/types/cefalometria';

const STORAGE_KEY_GEMINI = 'odonto_gemini_api_key';
const GEMINI_DIRECT_MODEL = 'gemini-3.5-flash';

function safeStorageGet(key: string): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key) || '';
    }
  } catch {
    // Entornos sin acceso a storage (tests o privacidad estricta)
  }
  return '';
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (value.trim()) {
        window.localStorage.setItem(key, value.trim());
      } else {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignorar en entornos sin localStorage
  }
}

/** Obtiene la API Key de Gemini desde localStorage o variable de entorno `VITE_GEMINI_API_KEY`. */
export function obtenerGeminiApiKey(): string {
  const local = safeStorageGet(STORAGE_KEY_GEMINI);
  if (local.trim()) return local.trim();
  const envVal =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)
      : undefined;
  return (envVal || '').trim();
}

/** Guarda o limpia la API Key de Gemini en localStorage del navegador. */
export function guardarGeminiApiKey(apiKey: string): void {
  safeStorageSet(STORAGE_KEY_GEMINI, apiKey);
}

/**
 * Valida coherencia geométrica/fisiológica de los puntos devueltos por IA, descarta
 * valores atípicos y completa todos los hitos restantes manteniendo proporción WebCeph.
 */
export function validarYCompletarPuntosIA(
  puntosDetectados: PuntosCefalometricosMap,
  imgW: number,
  imgH: number,
  esFrontal = false,
  plantillaRespaldo?: PuntosCefalometricosMap
): PuntosCefalometricosMap {
  const w = Math.max(100, imgW || 1005);
  const h = Math.max(100, imgH || 803);
  const plantillaBase =
    plantillaRespaldo && Object.keys(plantillaRespaldo).length > 0
      ? plantillaRespaldo
      : generarPlantillaWebCeph(w, h, esFrontal);

  const limpios: PuntosCefalometricosMap = {};
  for (const [id, pt] of Object.entries(puntosDetectados || {})) {
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    if (pt.x < 0 || pt.x > w || pt.y < 0 || pt.y > h) continue;
    limpios[id] = { x: Math.round(pt.x), y: Math.round(pt.y) };
  }

  if (esFrontal) {
    return { ...plantillaBase, ...limpios };
  }

  const s = limpios.S;
  const n = limpios.N;
  const me = limpios.Me;

  if (!s || !n || !me) {
    return { ...plantillaBase, ...limpios };
  }

  const distSN = Math.hypot(n.x - s.x, n.y - s.y);
  const distNMe = Math.hypot(me.x - n.x, me.y - n.y);
  const ratio = distNMe > 1 ? distSN / distNMe : 0;

  const anclasValidas =
    me.y - n.y >= h * 0.22 &&
    me.y - n.y <= h * 0.8 &&
    distSN >= w * 0.12 &&
    distSN <= w * 0.55 &&
    ratio >= 0.35 &&
    ratio <= 1.05;

  if (!anclasValidas) {
    return plantillaBase;
  }

  // Proyectar plantilla WebCeph al triángulo anatómico (S, N, Me) detectado por IA,
  // tolerando morfologías extremas (Clase II/III, dolico/braquifacial) sin dejar
  // que el detector local básico sobreescriba las coordenadas de Gemini.
  const baseAlineada = alinearPlantillaASNaMe({}, w, h, { S: s, N: n, Me: me });
  const tolPx = Math.min(w, h) * 0.22;
  const resultado: PuntosCefalometricosMap = { ...baseAlineada, S: s, N: n, Me: me };
  const validadosIA: PuntosCefalometricosMap = { S: s, N: n, Me: me };

  for (const [id, pt] of Object.entries(limpios)) {
    if (id === 'S' || id === 'N' || id === 'Me') continue;
    const ref = baseAlineada[id];
    if (!ref || Math.hypot(pt.x - ref.x, pt.y - ref.y) <= tolPx) {
      resultado[id] = pt;
      validadosIA[id] = pt;
    }
  }

  if (Object.keys(validadosIA).length >= 6) {
    const deformados = completarConPlantillaDeformada(validadosIA, w, h);
    if (deformados) {
      return { ...resultado, ...deformados };
    }
  }

  return resultado;
}

/**
 * Detector anatómico local basado en análisis dual (tejido blando + cortical ósea)
 * en Canvas con rechazo de cadenas metálicas y reglas verticales.
 */
export function detectarPuntosVisionLocal(
  img: HTMLImageElement | null,
  imgW = 1005,
  imgH = 803,
  esFrontal = false
): PuntosCefalometricosMap {
  const naturalW = img?.naturalWidth || imgW || 1005;
  const naturalH = img?.naturalHeight || imgH || 803;

  if (!img) {
    return generarPlantillaWebCeph(naturalW, naturalH, esFrontal);
  }
  return detectarContornoAnatomicoEnCanvas(img, esFrontal);
}

export interface ZonaMascara {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Rectángulos de privacidad (franja superior con nombre/CI/fecha, esquina
 * inferior izquierda con logo de clínica y esquina inferior derecha con foto)
 * calculados solo sobre la copia temporal enviada a Gemini.
 */
export function calcularZonasMascaraPrivacidad(w: number, h: number): ZonaMascara[] {
  const ancho = Math.max(1, Math.round(w));
  const alto = Math.max(1, Math.round(h));
  const yInfIzq = Math.round(alto * 0.84);
  const xInfDer = Math.round(ancho * 0.78);
  const yInfDer = Math.round(alto * 0.82);

  return [
    { x: 0, y: 0, w: ancho, h: Math.round(alto * 0.13) },
    { x: 0, y: yInfIzq, w: Math.round(ancho * 0.22), h: alto - yInfIzq },
    { x: xInfDer, y: yInfDer, w: ancho - xInfDer, h: alto - yInfDer },
  ];
}

export function aplicarMascaraPrivacidadEnCanvas(
  ctx: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect'>,
  w: number,
  h: number
): void {
  ctx.fillStyle = '#000000';
  for (const zona of calcularZonasMascaraPrivacidad(w, h)) {
    ctx.fillRect(zona.x, zona.y, zona.w, zona.h);
  }
}

function convertirImagenABase64(img: HTMLImageElement, ladoMax = 1024): string | null {
  try {
    const w = img.naturalWidth || 1005;
    const h = img.naturalHeight || 803;
    const escala = Math.min(1, ladoMax / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * escala));
    canvas.height = Math.max(1, Math.round(h * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (typeof ctx.fillRect === 'function') {
      aplicarMascaraPrivacidadEnCanvas(ctx, canvas.width, canvas.height);
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const coma = dataUrl.indexOf(',');
    return coma >= 0 ? dataUrl.slice(coma + 1) : null;
  } catch {
    return null;
  }
}

export interface ResultadoDeteccionIA {
  puntos: PuntosCefalometricosMap;
  metodo: 'gemini-vision' | 'vision-local';
  detalle: string;
}

export function extraerMapaPuntosGemini(texto: string): Record<string, { x: number; y: number }> {
  let limpio = (texto || '').trim();
  if (!limpio) {
    throw new Error('Respuesta vacía');
  }
  limpio = limpio.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const ini = limpio.indexOf('{');
  const fin = limpio.lastIndexOf('}');
  if (ini >= 0 && fin > ini) {
    limpio = limpio.slice(ini, fin + 1);
  }
  const crudo = JSON.parse(limpio) as unknown;
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) {
    throw new Error('Objeto JSON inválido');
  }

  let fuente = crudo as Record<string, unknown>;
  for (const wrapper of ['landmarks', 'puntos', 'points', 'hitos']) {
    const sub = fuente[wrapper];
    if (sub && typeof sub === 'object' && !Array.isArray(sub) && Object.keys(fuente).length <= 2) {
      fuente = sub as Record<string, unknown>;
      break;
    }
  }

  const mapa: Record<string, { x: number; y: number }> = {};
  for (const [id, val] of Object.entries(fuente)) {
    if (!val) continue;
    if (Array.isArray(val) && val.length >= 2) {
      const x = Number(val[0]);
      const y = Number(val[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        mapa[id] = { x, y };
      }
      continue;
    }
    if (typeof val === 'object') {
      const obj = val as { x?: unknown; y?: unknown };
      const x = typeof obj.x === 'number' || typeof obj.x === 'string' ? Number(obj.x) : NaN;
      const y = typeof obj.y === 'number' || typeof obj.y === 'string' ? Number(obj.y) : NaN;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        mapa[id] = { x, y };
      }
    }
  }

  if (Object.keys(mapa).length === 0) {
    throw new Error('Sin coordenadas válidas');
  }
  return mapa;
}

function mapearRespuestaPuntosGemini(
  texto: string,
  img: HTMLImageElement,
  imgW: number,
  imgH: number,
  puntosLocales: PuntosCefalometricosMap
): PuntosCefalometricosMap {
  const parsed = extraerMapaPuntosGemini(texto);
  const pxMap: PuntosCefalometricosMap = {};
  const naturalW = img.naturalWidth || imgW;
  const naturalH = img.naturalHeight || imgH;
  for (const [id, coord] of Object.entries(parsed)) {
    pxMap[id] = {
      x: (coord.x / 1000) * naturalW,
      y: (coord.y / 1000) * naturalH,
    };
  }
  return validarYCompletarPuntosIA(pxMap, naturalW, naturalH, false, puntosLocales);
}

/**
 * Motor híbrido de autodigitalización cefalométrica:
 * 1) Si se autorizó enviar la placa (`usarGemini`), solicita coordenadas normalizadas a Gemini 3.5 Flash Vision
 *    primero a través del servidor (`gemini-proxy` en Supabase, con clave compartida) y, si no está disponible,
 *    con la clave local del navegador si existiera. Valida los puntos con `validarYCompletarPuntosIA`.
 * 2) Si no hay API key, está sin conexión o la placa bloquea lectura Canvas, aplica el detector local WebCeph.
 */
export async function detectarPuntosConIA(
  img: HTMLImageElement | null,
  imgW: number,
  imgH: number,
  esFrontal = false,
  // La radiografía solo sale del equipo si quien la usa lo aceptó en pantalla.
  usarGemini = false
): Promise<ResultadoDeteccionIA> {
  const puntosLocales = detectarPuntosVisionLocal(img, imgW, imgH, esFrontal);
  const apiKey = obtenerGeminiApiKey();
  let errorGemini: string | null = null;

  if (usarGemini && img && !esFrontal) {
    const b64 = convertirImagenABase64(img);
    if (b64) {
      const prompt = [
        'Actúa como especialista en ortodoncia y radiología cefalométrica.',
        'Localiza con precisión milimétrica los hitos anatómicos en esta telerradiografía lateral de cráneo.',
        'Sistema de coordenadas obligatorio: devuelve {"ID": {"x": numero_0_a_1000, "y": numero_0_a_1000}}, donde "x" es horizontal (0=borde izquierdo, 1000=borde derecho) e "y" es vertical (0=borde superior, 1000=borde inferior). NO uses formato [y, x].',
        'Definiciones anatómicas exactas:',
        'S: centro geométrico de la silla turca; N: nasion óseo en sutura frontonasal; Po: borde superior del meato auditivo externo / anillo metálico de oliva auricular; Or: punto más inferior del reborde orbitario; Ba: basion en borde anterior del foramen magnum;',
        'ANS: espina nasal anterior; PNS: espina nasal posterior; A: punto más profundo de concavidad anterior maxilar; B: punto más profundo de concavidad anterior mandibular; Pog: punto más anterior de sínfisis; Gn: punto más anteroinferior del mentón óseo; Me: punto más inferior de sínfisis mandibular; Go: gonion en ángulo mandibular; Ar: articular; Co: condilion en cima del cóndilo;',
        'U1I/U1A: borde incisal y ápice del incisivo superior; L1I/L1A: borde incisal y ápice del incisivo inferior; U6C/L6C: cúspide oclusal mesial de primeros molares superior e inferior;',
        'Perfil blando (sobre el borde externo real entre piel y aire oscuro, nunca sobre hueso ni en el aire vacío): G_b (glabela blanda), Na_b (nasion blando), Pn (punta de la nariz), Sn (subnasal), UL (borde más anterior del labio superior), Em (estomion entre ambos labios), LL (borde más anterior del labio inferior), B_b (surco labiomentoniano), Pog_b (pogonion blando), Me_b (menton blando inferior).',
        'Devuelve ÚNICAMENTE un objeto JSON válido con esas claves. Ignora los rectángulos negros de privacidad en el borde superior y las esquinas inferiores.',
      ].join(' ');

      const resServidor = await llamarGeminiServidor({
        accion: 'cefalometria_puntos',
        prompt,
        imagenBase64: b64,
      });

      if (resServidor.ok) {
        try {
          const validados = mapearRespuestaPuntosGemini(
            resServidor.texto,
            img,
            imgW,
            imgH,
            puntosLocales
          );
          return {
            puntos: validados,
            metodo: 'gemini-vision',
            detalle:
              'Puntos localizados con Gemini Vision (servidor) y validados sobre contornos anatómicos.',
          };
        } catch {
          errorGemini =
            'Gemini en el servidor devolvió un formato inesperado; se aplicó el detector anatómico local.';
        }
      } else if (resServidor.motivo === 'error_http' || resServidor.motivo === 'error_red') {
        errorGemini = `${resServidor.detalle || 'No respondió Gemini en el servidor.'} Se aplicó el detector anatómico local.`;
      }

      const puedeUsarRespaldoLocal =
        !resServidor.ok &&
        (resServidor.motivo === 'sin_sesion' ||
          resServidor.motivo === 'no_desplegada' ||
          resServidor.motivo === 'sin_clave');

      if (apiKey && puedeUsarRespaldoLocal) {
        let resp: Response | null = null;
        try {
          resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DIRECT_MODEL}:generateContent?key=${encodeURIComponent(
              apiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { text: prompt },
                      { inline_data: { mime_type: 'image/jpeg', data: b64 } },
                    ],
                  },
                ],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: 0.1,
                  maxOutputTokens: 4096,
                },
              }),
            }
          );
        } catch {
          errorGemini =
            'Error de conexión con Gemini desde este navegador (guardá la clave en Supabase para usar el servidor); se aplicó el detector anatómico local.';
        }

        if (resp) {
          if (resp.ok) {
            try {
              const json = await resp.json();
              const texto: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
              if (texto) {
                const validados = mapearRespuestaPuntosGemini(
                  texto,
                  img,
                  imgW,
                  imgH,
                  puntosLocales
                );
                return {
                  puntos: validados,
                  metodo: 'gemini-vision',
                  detalle:
                    'Puntos localizados con Gemini Vision y validados sobre contornos anatómicos.',
                };
              }
              errorGemini =
                'Gemini devolvió una respuesta vacía; se aplicó el detector anatómico local.';
            } catch {
              errorGemini =
                'Gemini devolvió un formato inesperado; se aplicó el detector anatómico local.';
            }
          } else {
            const errJson = (await resp.json().catch(() => null)) as {
              error?: { message?: unknown };
            } | null;
            const rawMsg =
              typeof errJson?.error?.message === 'string' ? errJson.error.message.trim() : '';
            const safeMsg = rawMsg
              ? rawMsg.split(apiKey).join('***').slice(0, 140)
              : '';
            errorGemini = safeMsg
              ? `No respondió Gemini (HTTP ${resp.status}: ${safeMsg}); se aplicó el detector anatómico local.`
              : `No respondió Gemini (HTTP ${resp.status}); se aplicó el detector anatómico local.`;
          }
        }
      }
    }
  }

  return {
    puntos: puntosLocales,
    metodo: 'vision-local',
    detalle:
      errorGemini ??
      (apiKey
        ? 'Respaldo aplicado con detector anatómico local.'
        : 'Sin clave Gemini configurada: se usó el detector local básico (cargá la clave en Empresas → Claves de API del sistema).'),
  };
}

/**
 * Redacta un informe clínico ortodóncico estructurado de forma determinística
 * a partir de las mediciones activas (Ricketts 33, VERT, Steiner, McNamara, Wits, Bolton, Nance).
 */
export function generarInformeClinicoExpertoLocal(
  mediciones: MedicionResultado[],
  sintesis: SintesisRicketts,
  calibracion?: CalibracionRegla
): string {
  const buscar = (sigla: string) => mediciones.find((m) => m.sigla === sigla);
  const fmt = (sigla: string) => {
    const m = buscar(sigla);
    return m ? `${m.sigla}: ${m.valor}${m.unidad} (${m.interpretacion || 'Norma ' + m.norma})` : null;
  };

  const bloqueEsqueletico = [
    `• Biotipo facial (VERT ${sintesis.vert ?? '—'}): ${sintesis.biotipo}`,
    `• Relación esquelética: ${sintesis.claseEsqueletica}`,
    fmt('SNA'),
    fmt('SNB'),
    fmt('ANB'),
    fmt('Wits'),
    fmt('McNamara-A'),
    fmt('McNamara-Pog'),
    fmt('FMA'),
    fmt('Eje Facial'),
  ].filter(Boolean);

  const bloqueDental = [
    fmt('Interincisivo'),
    fmt('L1-APog (mm)'),
    fmt('L1-APog (°)'),
    fmt('1-NA (°)'),
    fmt('1-NB (°)'),
    fmt('IMPA'),
    fmt('Overjet'),
    fmt('Overbite'),
    fmt('Relación molar'),
    fmt('A6-PTV'),
  ].filter(Boolean);

  const bloqueEstetico = [
    fmt('LL-E (mm)'),
    fmt('UL-E (mm)'),
  ].filter(Boolean);

  const secciones: string[] = [
    '1. BIOTIPO Y PATRÓN ESQUELÉTICO',
    bloqueEsqueletico.length ? bloqueEsqueletico.join('\n') : '• Pendiente de calibración/hitos.',
    '',
    '2. ANÁLISIS DENTO-ALVEOLAR',
    bloqueDental.length ? bloqueDental.join('\n') : '• Marque puntos incisivos y molares para completar.',
  ];

  if (bloqueEstetico.length) {
    secciones.push('', '3. PERFIL ESTÉTICO Y TEJIDOS BLANDOS', bloqueEstetico.join('\n'));
  }

  if (calibracion?.bolton) {
    const b = calcularBolton(calibracion.bolton);
    if (b.relacion12 !== null || b.relacion6 !== null) {
      const bLines: string[] = [];
      if (b.relacion12 !== null) {
        bLines.push(
          `• Bolton Total (12): ${b.relacion12}% (${
            b.exceso12Tipo === 'normal' ? 'Armónico' : `Exceso ${b.exceso12Tipo} de ${b.exceso12Mm} mm`
          })`
        );
      }
      if (b.relacion6 !== null) {
        bLines.push(
          `• Bolton Anterior (6): ${b.relacion6}% (${
            b.exceso6Tipo === 'normal' ? 'Armónico' : `Exceso ${b.exceso6Tipo} de ${b.exceso6Mm} mm`
          })`
        );
      }
      secciones.push('', '4. ANÁLISIS DE MODELOS (BOLTON / NANCE)', ...bLines);
    }
  }

  if (calibracion?.nance) {
    const n = calcularNance(calibracion.nance);
    if (n.dmInferior !== null || n.dt !== null) {
      const nLine = `• Nance: DM Inf ${n.dmInferior ?? '—'} mm · Discrepancia Total ${n.totalNeto} mm · DT ${
        n.dt ?? '—'
      } mm · EF ${n.ef ?? '—'} mm`;
      if (secciones.includes('4. ANÁLISIS DE MODELOS (BOLTON / NANCE)')) {
        secciones.push(nLine);
      } else {
        secciones.push('', '4. ANÁLISIS DE MODELOS (BOLTON / NANCE)', nLine);
      }
    }
  }

  const sugerencias = [...sintesis.sugerenciasPlan];
  if (!calibracion?.pixelesPorMm) {
    sugerencias.push('Calibrar la regla milimetrada sobre la placa para habilitar todas las mediciones lineales en mm.');
  }

  secciones.push(
    '',
    '5. ORIENTACIÓN TERAPÉUTICA SUGERIDA',
    sugerencias.length
      ? sugerencias.map((s) => `• ${s}`).join('\n')
      : '• Caso dentro de parámetros cefalométricos armónicos; definir objetivos según motivos de consulta y análisis de modelos.'
  );

  return secciones.join('\n');
}

export interface ResultadoInformeIA {
  texto: string;
  metodo: 'gemini' | 'experto-local';
}

/**
 * Redacta diagnóstico clínico y plan de tratamiento usando Gemini 3.5 Flash cuando
 * hay API key disponible, con respaldo inmediato al sistema experto local.
 */
export async function generarInformeClinicoIA(
  mediciones: MedicionResultado[],
  sintesis: SintesisRicketts,
  calibracion?: CalibracionRegla
): Promise<ResultadoInformeIA> {
  const informeBase = generarInformeClinicoExpertoLocal(mediciones, sintesis, calibracion);
  const apiKey = obtenerGeminiApiKey();

  if (mediciones.length === 0) {
    return { texto: informeBase, metodo: 'experto-local' };
  }

  const resumenDatos = mediciones
    .map((m) => `${m.analisis || 'Ricketts'} | ${m.sigla}: ${m.valor}${m.unidad} (Norma ${m.norma}) -> ${m.interpretacion || ''}`)
    .join('\n');

  const prompt = [
    `Eres un ortodoncista especialista redactando un informe cefalométrico clínico conciso para una historia clínica. No incluyas nombres ni datos personales.`,
    'Usa exclusivamente los valores numéricos provistos (no inventes mediciones que no estén en la lista).',
    'Organiza el texto en español claro con las secciones: BIOTIPO Y PATRÓN ESQUELÉTICO, DIAGNÓSTICO DENTO-ALVEOLAR, PERFIL ESTÉTICO Y PLAN DE TRATAMIENTO ORIENTATIVO.',
    `\nSíntesis VERT: ${sintesis.biotipo} (VERT ${sintesis.vert ?? '—'}), ${sintesis.claseEsqueletica}`,
    `\nMediciones calculadas:\n${resumenDatos}`,
  ].join('\n');

  const resServidor = await llamarGeminiServidor({
    accion: 'cefalometria_informe',
    prompt,
  });
  if (resServidor.ok && resServidor.texto.trim().length > 40) {
    return { texto: resServidor.texto.trim(), metodo: 'gemini' };
  }

  const puedeUsarRespaldoLocal =
    !resServidor.ok &&
    (resServidor.motivo === 'sin_sesion' ||
      resServidor.motivo === 'no_desplegada' ||
      resServidor.motivo === 'sin_clave');

  if (!apiKey || !puedeUsarRespaldoLocal) {
    return { texto: informeBase, metodo: 'experto-local' };
  }

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DIRECT_MODEL}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 2048 },
        }),
      }
    );

    if (resp.ok) {
      const json = await resp.json();
      const texto: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (texto && texto.trim().length > 40) {
        return { texto: texto.trim(), metodo: 'gemini' };
      }
    }
  } catch {
    // Respaldo experto local ante fallos de red/clave
  }

  return { texto: informeBase, metodo: 'experto-local' };
}
