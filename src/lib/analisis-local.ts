/**
 * Pide los puntos al programa de análisis abierto en esta misma computadora
 * (uso no comercial, ver importar-puntos.ts). La imagen no sale del equipo.
 */
const DIRECCION = "http://127.0.0.1:8765/analizar";

/** Devuelve el contenido del archivo de puntos, o null si el programa no respondió. */
export async function pedirAnalisisLocal(img: HTMLImageElement): Promise<string | null> {
  try {
    const lienzo = document.createElement("canvas");
    lienzo.width = img.naturalWidth;
    lienzo.height = img.naturalHeight;
    lienzo.getContext("2d")?.drawImage(img, 0, 0);
    const foto = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/jpeg", 0.95));
    if (!foto) return null;
    const respuesta = await fetch(DIRECCION, {
      method: "POST",
      headers: { "Content-Type": "image/jpeg" },
      body: foto,
      signal: AbortSignal.timeout(90_000),
    });
    return respuesta.ok ? await respuesta.text() : null;
  } catch {
    return null;
  }
}
