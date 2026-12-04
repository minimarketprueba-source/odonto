/**
 * Ajuste del trazado a la radiografía, como hacen los programas comerciales:
 *
 * 1. La plantilla completa se DEFORMA para pasar por todos los puntos que
 *    detectó el modelo (thin-plate spline). Antes se alineaba solo con S, Na y
 *    Me, y los puntos de la plantilla (R1-R4, molares, ANS) no coincidían con
 *    los del modelo: de ahí el pico en la rama de la mandíbula.
 * 2. Las líneas del perfil y de la mandíbula se PEGAN al borde que se ve en la
 *    placa (contorno activo): cada nodo busca, sobre la perpendicular a la
 *    línea, el paso de claro (tejido) a oscuro (afuera).
 */
import {
  generarContornosAnatomicosSvg,
  generarPlantillaWebCeph,
  sentidoPerfil,
} from "@/lib/cefalometria-calculos";
import type { CoordenadaPunto, PuntosCefalometricosMap } from "@/types/cefalometria";

// ─── 1. Deformación de la plantilla ──────────────────────────────────────────

/** Resuelve A·x = b por eliminación con pivoteo. Devuelve null si es singular. */
function resolver(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((fila, i) => [...fila, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let f = c + 1; f < n; f++) if (Math.abs(M[f][c]) > Math.abs(M[piv][c])) piv = f;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let f = 0; f < n; f++) {
      if (f === c) continue;
      const k = M[f][c] / M[c][c];
      for (let j = c; j <= n; j++) M[f][j] -= k * M[c][j];
    }
  }
  return M.map((fila, i) => fila[n] / fila[i]);
}

const U = (r2: number) => (r2 < 1e-12 ? 0 : r2 * Math.log(r2));

/** Función que lleva cada punto de `origen` a su par de `destino`, doblando el plano lo mínimo. */
export function crearDeformacion(
  origen: CoordenadaPunto[],
  destino: CoordenadaPunto[],
  suavizado = 0
): ((p: CoordenadaPunto) => CoordenadaPunto) | null {
  const n = origen.length;
  if (n < 3 || destino.length !== n) return null;
  // Se trabaja en unidades normalizadas para que la cuenta sea estable.
  const cx = origen.reduce((s, p) => s + p.x, 0) / n;
  const cy = origen.reduce((s, p) => s + p.y, 0) / n;
  const esc = Math.max(1, ...origen.map((p) => Math.hypot(p.x - cx, p.y - cy)));
  const nor = (p: CoordenadaPunto) => ({ x: (p.x - cx) / esc, y: (p.y - cy) / esc });
  const o = origen.map(nor);

  const A: number[][] = [];
  for (let i = 0; i < n; i++) {
    const fila: number[] = [];
    for (let j = 0; j < n; j++) {
      fila.push(U((o[i].x - o[j].x) ** 2 + (o[i].y - o[j].y) ** 2) + (i === j ? suavizado : 0));
    }
    fila.push(1, o[i].x, o[i].y);
    A.push(fila);
  }
  for (const k of [0, 1, 2]) {
    A.push([...o.map((p) => (k === 0 ? 1 : k === 1 ? p.x : p.y)), 0, 0, 0]);
  }
  const wx = resolver(A, [...destino.map((p) => p.x), 0, 0, 0]);
  const wy = resolver(A, [...destino.map((p) => p.y), 0, 0, 0]);
  if (!wx || !wy) return null;

  return (p) => {
    const q = nor(p);
    let x = wx[n] + wx[n + 1] * q.x + wx[n + 2] * q.y;
    let y = wy[n] + wy[n + 1] * q.x + wy[n + 2] * q.y;
    for (let i = 0; i < n; i++) {
      const u = U((q.x - o[i].x) ** 2 + (q.y - o[i].y) ** 2);
      x += wx[i] * u;
      y += wy[i] * u;
    }
    return { x, y };
  };
}

/**
 * Completa los puntos que el modelo no da (R1-R4, Xi, molares, ANS…) deformando la
 * plantilla para que pase por TODOS los detectados. Los detectados no se mueven.
 */
export function completarConPlantillaDeformada(
  detectados: PuntosCefalometricosMap,
  ancho: number,
  alto: number
): PuntosCefalometricosMap | null {
  const base = generarPlantillaWebCeph(ancho, alto);
  // El modelo puede ver el perfil hacia el otro lado: la plantilla mira a la derecha.
  const espejo = sentidoPerfil(detectados) === -1;
  const plantilla: PuntosCefalometricosMap = {};
  for (const [id, p] of Object.entries(base)) plantilla[id] = espejo ? { x: ancho - p.x, y: p.y } : p;

  const ids = Object.keys(detectados).filter((id) => plantilla[id]);
  const deformar = crearDeformacion(
    ids.map((id) => plantilla[id]),
    ids.map((id) => detectados[id]),
    0.002
  );
  if (!deformar) return null;

  const resultado: PuntosCefalometricosMap = {};
  for (const [id, p] of Object.entries(plantilla)) {
    const q = detectados[id] ?? deformar(p);
    resultado[id] = {
      x: Math.round(Math.max(0, Math.min(ancho, q.x))),
      y: Math.round(Math.max(0, Math.min(alto, q.y))),
    };
  }
  return { ...resultado, ...detectados };
}

// ─── 2. Pegar las líneas al borde de la placa ────────────────────────────────

export interface ImagenGris {
  datos: Float32Array;
  ancho: number;
  alto: number;
}

/** Desenfoque de caja separable: borra el grano para que el borde sea el de la anatomía. */
function desenfocar(g: ImagenGris, radio: number): ImagenGris {
  const { ancho: w, alto: h } = g;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const lado = 2 * radio + 1;
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -radio; x <= radio; x++) s += g.datos[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = s / lado;
      s += g.datos[y * w + Math.min(w - 1, x + radio + 1)] - g.datos[y * w + Math.max(0, x - radio)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -radio; y <= radio; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = s / lado;
      s += tmp[Math.min(h - 1, y + radio + 1) * w + x] - tmp[Math.max(0, y - radio) * w + x];
    }
  }
  return { datos: out, ancho: w, alto: h };
}

function muestra(g: ImagenGris, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  if (x0 < 0 || y0 < 0 || x0 >= g.ancho - 1 || y0 >= g.alto - 1) return NaN;
  const fx = x - x0;
  const fy = y - y0;
  const i = y0 * g.ancho + x0;
  const d = g.datos;
  return (
    d[i] * (1 - fx) * (1 - fy) +
    d[i + 1] * fx * (1 - fy) +
    d[i + g.ancho] * (1 - fx) * fy +
    d[i + g.ancho + 1] * fx * fy
  );
}

/** Punto medio de la curva suave entre b y c (Catmull-Rom, la misma que dibuja la app). */
const medio = (a: CoordenadaPunto, b: CoordenadaPunto, c: CoordenadaPunto, d: CoordenadaPunto) => ({
  x: (-a.x + 9 * b.x + 9 * c.x - d.x) / 16,
  y: (-a.y + 9 * b.y + 9 * c.y - d.y) / 16,
});

function mediana(v: number[]): number {
  const o = [...v].sort((a, b) => a - b);
  return o[Math.floor(o.length / 2)];
}

/** Perpendicular a la línea en el nodo `i`, apuntando hacia afuera de la estructura. */
function normalHaciaAfuera(
  lista: CoordenadaPunto[],
  i: number,
  interior: CoordenadaPunto
): CoordenadaPunto | null {
  const a = lista[Math.max(0, i - 1)];
  const b = lista[Math.min(lista.length - 1, i + 1)];
  const largo = Math.hypot(b.x - a.x, b.y - a.y);
  if (largo < 1e-6) return null;
  const n = { x: -(b.y - a.y) / largo, y: (b.x - a.x) / largo };
  const p = lista[i];
  return (p.x - interior.x) * n.x + (p.y - interior.y) * n.y < 0 ? { x: -n.x, y: -n.y } : n;
}

/** Tono de la piel por dentro y del aire por fuera, medidos en la placa. */
export interface TonosDePiel {
  tejido: number;
  aire: number;
}

/**
 * Lleva los nodos libres de una línea al borde claro→oscuro más cercano.
 * `fijo[i]` = el nodo es un punto detectado y no se toca.
 *
 * Con `piel`, solo vale un borde con tejido blando adentro y aire afuera. Sin
 * eso, la línea de la piel se iba al borde del hueso (frente, debajo del
 * mentón), que contrasta más que la piel con el aire. Y vale el PRIMERO que se
 * encuentra saliendo desde adentro: más afuera puede estar el apoyo nasal del
 * cefalostato, que es de plástico y se ve del mismo tono que la piel.
 */
export function pegarAlBorde(
  g: ImagenGris,
  nodos: CoordenadaPunto[],
  fijo: boolean[],
  interior: CoordenadaPunto,
  alcance: number,
  opciones: {
    piel?: TonosDePiel;
    /** Límite anatómico: dónde puede caer el nodo `i`. */
    permitido?: (p: CoordenadaPunto, i: number) => boolean;
    /** Cuánto puede salir hacia afuera (por defecto, lo mismo que hacia adentro). */
    alcanceAfuera?: number;
  } = {}
): CoordenadaPunto[] {
  const { piel, permitido } = opciones;
  const afueraMax = Math.min(alcance, opciones.alcanceAfuera ?? alcance);
  const rango = piel ? piel.tejido - piel.aire : 0;
  let actual = nodos.map((p) => ({ ...p }));
  for (let vuelta = 0; vuelta < 2; vuelta++) {
    const desplaz: (number | null)[] = actual.map((p, i) => {
      if (fijo[i]) return 0;
      const n = normalHaciaAfuera(actual, i, interior);
      if (!n) return null;
      let mejor: number | null = null;
      let mejorNota = 0;
      for (let s = -alcance; s <= afueraMax; s++) {
        const adentro = muestra(g, p.x + (s - 2) * n.x, p.y + (s - 2) * n.y);
        const afuera = muestra(g, p.x + (s + 2) * n.x, p.y + (s + 2) * n.y);
        if (Number.isNaN(adentro) || Number.isNaN(afuera)) continue;
        if (piel) {
          const lejosAdentro = muestra(g, p.x + (s - 5) * n.x, p.y + (s - 5) * n.y);
          const lejosAfuera = muestra(g, p.x + (s + 5) * n.x, p.y + (s + 5) * n.y);
          const esPiel =
            (!permitido || permitido({ x: p.x + s * n.x, y: p.y + s * n.y }, i)) &&
            adentro - afuera >= 6 &&
            lejosAfuera <= piel.aire + 0.35 * rango &&
            lejosAdentro >= piel.aire + 0.5 * rango &&
            lejosAdentro <= piel.tejido + 0.6 * rango;
          // Terminado el primer borde piel-aire, no se sigue buscando más afuera.
          if (!esPiel) {
            if (mejor !== null) break;
            continue;
          }
        }
        // Claro adentro, oscuro afuera; a igual contraste gana el más cercano.
        const nota = (adentro - afuera) * (1 - 0.5 * (s / alcance) ** 2);
        if (nota > mejorNota) {
          mejorNota = nota;
          mejor = s;
        }
      }
      // Un salto de menos de 6 niveles de gris es ruido, no un borde.
      return mejorNota >= 6 ? mejor : null;
    });
    // Un nodo que se aparta mucho de sus vecinos se fue a otro borde: sigue a los vecinos.
    actual = actual.map((p, i) => {
      if (fijo[i]) return p;
      const vecinos = [i - 1, i, i + 1]
        .map((j) => desplaz[j])
        .filter((v): v is number => typeof v === "number");
      const n = normalHaciaAfuera(actual, i, interior);
      if (!vecinos.length || !n) return p;
      const m = mediana(vecinos);
      const propio = desplaz[i];
      const s = Math.min(afueraMax, propio !== null && Math.abs(propio - m) <= alcance / 3 ? propio : m);
      const q = { x: p.x + s * n.x, y: p.y + s * n.y };
      // Seguir a los vecinos tampoco puede sacarlo de su límite.
      return !permitido || permitido(q, i) ? q : p;
    });
  }
  return actual.map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }));
}

const LINEAS_DE_PIEL = new Set(["perfil_blando", "perfil_blando_inf"]);

/**
 * Mide el tono de la piel y del aire justo a los lados de los puntos de piel que
 * encontró el modelo (punta de la nariz, labios, mentón blando).
 */
export function medirTonosDePiel(
  g: ImagenGris,
  lineas: { nodos: CoordenadaPunto[]; interior: CoordenadaPunto; deteccion: boolean[] }[]
): TonosDePiel | undefined {
  const tejido: number[] = [];
  const aire: number[] = [];
  for (const { nodos, interior, deteccion } of lineas) {
    nodos.forEach((p, i) => {
      const n = deteccion[i] ? normalHaciaAfuera(nodos, i, interior) : null;
      if (!n) return;
      const t = muestra(g, p.x - 8 * n.x, p.y - 8 * n.y);
      const a = muestra(g, p.x + 8 * n.x, p.y + 8 * n.y);
      if (!Number.isNaN(t) && !Number.isNaN(a)) {
        tejido.push(t);
        aire.push(a);
      }
    });
  }
  if (tejido.length < 2) return undefined;
  const tonos = { tejido: mediana(tejido), aire: mediana(aire) };
  // Sin diferencia clara entre piel y aire, mejor no exigir nada.
  return tonos.tejido - tonos.aire >= 10 ? tonos : undefined;
}

/** Líneas que se pegan al borde y desde qué punto interior se mira "afuera". */
const LINEAS_A_PEGAR: Record<string, (p: PuntosCefalometricosMap) => CoordenadaPunto | undefined> = {
  perfil_blando: (p) => p.S,
  perfil_blando_inf: (p) => p.S,
  mandibula: (p) =>
    p.Go && p.Me && (p.Co ?? p.Ar) && p.B
      ? {
          x: (p.Go.x + p.Me.x + (p.Co ?? p.Ar)!.x + p.B.x) / 4,
          y: (p.Go.y + p.Me.y + (p.Co ?? p.Ar)!.y + p.B.y) / 4,
        }
      : undefined,
};

/**
 * Devuelve las líneas del perfil y de la mandíbula pegadas a la placa, en el
 * formato de las líneas corregidas a mano (`calibracion.contornos`), y los
 * puntos de la plantilla que están sobre esas líneas llevados con ellas
 * (G', Na', R2, R4…): si no, el punto quedaría separado de su línea.
 */
export function ajustarLineasALaPlaca(
  g: ImagenGris,
  puntos: PuntosCefalometricosMap,
  idsFijos: Set<string>,
  idsMuestraPiel?: Set<string>
): { contornos: Record<string, CoordenadaPunto[]>; puntos: PuntosCefalometricosMap } {
  const suave = desenfocar(g, 2);
  const alcance = Math.max(8, Math.round(Math.hypot(g.ancho, g.alto) * 0.025));
  const contornosBase = generarContornosAnatomicosSvg(puntos).filter(
    (c) => LINEAS_A_PEGAR[c.id] && c.nodos && c.nodos.length >= 3
  );
  const sobre = (p: CoordenadaPunto, q?: CoordenadaPunto) => !!q && Math.hypot(q.x - p.x, q.y - p.y) < 0.5;
  // Un punto que está en dos líneas (Em) no se mueve: cada una lo llevaría a otro lado.
  const enCuantas = (id: string) => contornosBase.filter((c) => c.nodos!.some((n) => sobre(n, puntos[id]))).length;
  const fijos = Object.keys(puntos).filter((id) => idsFijos.has(id) || enCuantas(id) > 1);
  const idDelNodo = (p: CoordenadaPunto) => Object.keys(puntos).find((id) => sobre(p, puntos[id]));

  const muestraPiel = idsMuestraPiel ?? idsFijos;
  const tonos = medirTonosDePiel(
    suave,
    contornosBase
      .filter((c) => LINEAS_DE_PIEL.has(c.id) && LINEAS_A_PEGAR[c.id](puntos))
      .map((c) => ({
        nodos: c.nodos ?? [],
        interior: LINEAS_A_PEGAR[c.id](puntos)!,
        deteccion: (c.nodos ?? []).map((p) => [...muestraPiel].some((id) => sobre(p, puntos[id]))),
      }))
  );

  const resultado: Record<string, CoordenadaPunto[]> = {};
  const movidos: PuntosCefalometricosMap = { ...puntos };
  for (const c of contornosBase) {
    const interior = LINEAS_A_PEGAR[c.id](puntos);
    if (!interior) continue;
    // Se agrega un nodo entre cada par para que la línea pueda seguir la forma real.
    const n = c.nodos ?? [];
    const densos: CoordenadaPunto[] = [];
    for (let i = 0; i < n.length; i++) {
      densos.push(n[i]);
      if (i < n.length - 1) {
        densos.push(medio(n[Math.max(0, i - 1)], n[i], n[i + 1], n[Math.min(n.length - 1, i + 2)]));
      }
    }
    const esFijo = (p: CoordenadaPunto) => fijos.some((id) => sobre(p, puntos[id]));
    // Frente y nasion: la piel no está a más de 13 mm por delante del nasion óseo
    // (S-Na mide unos 70 mm). Si no, el apoyo nasal del cefalostato apoyado sobre
    // la piel se toma por piel: en una prueba dejó Na' a 20 mm.
    let permitido: ((p: CoordenadaPunto, i: number) => boolean) | undefined;
    const iNa = densos.findIndex((p) => sobre(p, puntos.Na_b));
    if (c.id === "perfil_blando" && puntos.S && puntos.N && iNa >= 0) {
      const { S, N } = puntos;
      const sn = Math.hypot(N.x - S.x, N.y - S.y);
      const u = { x: (N.x - S.x) / sn, y: (N.y - S.y) / sn };
      const maximo = (13 / 70) * sn;
      permitido = (p, i) => i > iNa || (p.x - N.x) * u.x + (p.y - N.y) * u.y <= maximo;
    }
    const esPiel = LINEAS_DE_PIEL.has(c.id);
    const sn = puntos.S && puntos.N ? Math.hypot(puntos.N.x - puntos.S.x, puntos.N.y - puntos.S.y) : 0;
    const pegados = pegarAlBorde(suave, densos, densos.map(esFijo), interior, alcance, {
      piel: esPiel ? tonos : undefined,
      permitido,
      // La piel se corrige unos milímetros; más que eso es otro objeto (el apoyo nasal).
      alcanceAfuera: esPiel && sn ? (6 / 70) * sn : undefined,
    });
    resultado[c.id] = pegados;
    densos.forEach((p, i) => {
      const id = esFijo(p) ? undefined : idDelNodo(p);
      if (id) movidos[id] = { x: Math.round(pegados[i].x), y: Math.round(pegados[i].y) };
    });
  }
  return { contornos: resultado, puntos: movidos };
}

/** Lee la radiografía en grises (la misma escala de píxeles que los puntos). */
export function leerGrises(img: HTMLImageElement): ImagenGris | null {
  const ancho = img.naturalWidth;
  const alto = img.naturalHeight;
  if (!ancho || !alto) return null;
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  try {
    const { data } = ctx.getImageData(0, 0, ancho, alto);
    const datos = new Float32Array(ancho * alto);
    for (let i = 0; i < datos.length; i++) {
      datos[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    }
    return { datos, ancho, alto };
  } catch {
    // Imagen de otro origen sin permiso: no se puede leer, se deja la plantilla.
    return null;
  }
}
