/**
 * Carga los puntos que genera el programa de análisis que corre aparte, en la
 * computadora (modelo CephTrace, licencia SOLO NO COMERCIAL: por eso ni el
 * modelo ni su código están en este proyecto y el botón es solo del dueño).
 */
import { alinearPlantillaASNaMe } from "@/lib/cefalometria-calculos";
import { completarConPlantillaDeformada } from "@/lib/cefalometria-ajuste";
import type { PuntosCefalometricosMap } from "@/types/cefalometria";

/** Nombre del punto en la app → nombre en el archivo. */
const EQUIVALENCIAS: Record<string, string> = {
  S: "S", N: "N", Or: "Or", Po: "Po", PNS: "PNS", A: "A", B: "B", Pog: "Pog", Gn: "Gn",
  Me: "Me", Go: "Go", Ar: "Ar", Co: "Co", Ba: "Ba",
  U1I: "U1_tip", U1A: "U1_root", L1I: "L1_tip", L1A: "L1_root",
  UL: "UL", LL: "LL", Sn: "Sn", Pn: "Prn", Pog_b: "Pog_soft",
};
// ANS y Pm no se importan: en la prueba salieron mal ubicados.

export function leerPuntosImportados(
  texto: string,
  anchoImagen: number,
  altoImagen: number
): { puntos: PuntosCefalometricosMap; dudoso: boolean; detectados: string[] } {
  let datos: {
    formato?: string;
    ancho?: number;
    alto?: number;
    dudoso?: boolean;
    puntos?: Record<string, { x?: unknown; y?: unknown }>;
  };
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error("El archivo no es un archivo de puntos.");
  }
  const { ancho, alto } = datos ?? {};
  if (datos?.formato !== "odonto-puntos-v1" || !datos.puntos || !(Number(ancho) > 0) || !(Number(alto) > 0)) {
    throw new Error("El archivo no es un archivo de puntos.");
  }
  // La app achica las imágenes al guardarlas: se escala, pero la forma debe ser la misma.
  const escalaX = anchoImagen / Number(ancho);
  const escalaY = altoImagen / Number(alto);
  if (Math.abs(escalaX / escalaY - 1) > 0.01) {
    throw new Error("Esos puntos son de otra radiografía: no coinciden las proporciones.");
  }

  const propios: PuntosCefalometricosMap = {};
  for (const [idApp, idArchivo] of Object.entries(EQUIVALENCIAS)) {
    const p = datos.puntos[idArchivo];
    const x = Number(p?.x) * escalaX;
    const y = Number(p?.y) * escalaY;
    if (x >= 0 && x <= anchoImagen && y >= 0 && y <= altoImagen) {
      propios[idApp] = { x: Math.round(x), y: Math.round(y) };
    }
  }
  const { S, N, Me } = propios;
  if (!S || !N || !Me) throw new Error("Al archivo le faltan los puntos S, Na o Me.");

  // El resto sale de la plantilla deformada para pasar por TODOS los puntos
  // importados; si la cuenta no sale, se alinea solo con S, Na y Me.
  const puntos =
    completarConPlantillaDeformada(propios, anchoImagen, altoImagen) ??
    alinearPlantillaASNaMe(propios, anchoImagen, altoImagen, { S, N, Me }, new Set(Object.keys(propios)));
  return { puntos, dudoso: Boolean(datos.dudoso), detectados: Object.keys(propios) };
}
