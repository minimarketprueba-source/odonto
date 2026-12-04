/**
 * Copia descargable de las imágenes: radiografías y PDF de la ficha, y las
 * placas y fotos de cefalometría. Una carpeta por paciente y un índice.
 *
 * Va en partes: todo en un solo archivo no entra en la memoria de un celular.
 * Un archivo que no se puede bajar NO se calla: queda anotado en el índice y se
 * informa al final. Si fallara toda la copia por uno roto, no habría copia nunca.
 */
import { supabase } from "@/lib/supabase";
import { traerTodo } from "@/lib/paginar";
import { armarZip, type ArchivoZip } from "@/lib/zip";
import { armarCsv } from "@/lib/respaldo";

export const BYTES_POR_PARTE = 150 * 1024 * 1024;

interface Persona {
  apellidos: string | null;
  nombres: string | null;
  documento: string | null;
}

interface Fila {
  id: number | string;
  fecha: string | null;
  tipo?: string | null;
  url?: string | null;
  archivo_path?: string | null;
  descripcion?: string | null;
  titulo?: string | null;
  imagen_url?: string | null;
  imagenes?: Record<string, string> | null;
  paciente: Persona | null;
}

interface Referencia {
  deposito: "radiografias" | "cefalometria";
  /** Ruta en el depósito, o data URL / enlace en los registros viejos. */
  origen: string;
  paciente: Persona | null;
  /** Nombre del archivo sin extensión. */
  nombre: string;
  fecha: string;
  descripcion: string;
}

function limpiar(texto: string): string {
  // Caracteres que Windows no admite en nombres de archivos o carpetas.
  return texto.replace(/[\\/:*?"<>|\r\n\t]+/g, "-").trim().replace(/\.+$/, "").slice(0, 80);
}

function carpeta(p: Persona | null): string {
  const nombre = [p?.apellidos, p?.nombres].filter(Boolean).join(" ");
  return limpiar([nombre || "Sin nombre", p?.documento].filter(Boolean).join(" - "));
}

const EXTENSIONES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function extension(origen: string, tipo: string): string {
  const deLaRuta = origen.startsWith("data:") ? "" : (origen.split("?")[0].match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? "");
  return deLaRuta.toLowerCase() || EXTENSIONES[tipo] || "bin";
}

async function leer(tabla: string): Promise<Fila[]> {
  const { data, error } = await traerTodo((de, a) =>
    supabase
      .from(tabla)
      .select("*, paciente:pacientes(apellidos, nombres, documento)")
      .order("id")
      .range(de, a)
  );
  if (error) throw new Error(`No se pudo leer la lista de imágenes: ${error.message}`);
  return (data ?? []) as Fila[];
}

async function listar(): Promise<Referencia[]> {
  const lista: Referencia[] = [];
  for (const f of await leer("paciente_imagenes")) {
    const origen = f.archivo_path || f.url;
    if (!origen) continue;
    lista.push({
      deposito: "radiografias",
      origen,
      paciente: f.paciente,
      nombre: `${f.fecha ?? ""} ${f.tipo ?? "imagen"} ${f.id}`,
      fecha: f.fecha ?? "",
      descripcion: f.descripcion ?? "",
    });
  }
  for (const e of await leer("cefalometria_estudios")) {
    const casilleros: Record<string, string> = { teleradiografia: e.imagen_url ?? "", ...(e.imagenes ?? {}) };
    for (const [casillero, origen] of Object.entries(casilleros)) {
      if (!origen) continue;
      lista.push({
        deposito: "cefalometria",
        origen,
        paciente: e.paciente,
        nombre: `${e.fecha ?? ""} ${casillero} ${String(e.id).slice(0, 8)}`,
        fecha: e.fecha ?? "",
        descripcion: e.titulo ?? "",
      });
    }
  }
  return lista;
}

async function bajar(ref: Referencia): Promise<Blob> {
  if (/^(data:|https?:)/.test(ref.origen)) {
    const respuesta = await fetch(ref.origen);
    if (!respuesta.ok) throw new Error(`respuesta ${respuesta.status}`);
    return respuesta.blob();
  }
  const { data, error } = await supabase.storage.from(ref.deposito).download(ref.origen);
  if (error || !data) throw new Error(error?.message || "sin contenido");
  return data;
}

export interface ResumenImagenes {
  total: number;
  descargadas: number;
  fallidas: number;
  partes: number;
}

export async function respaldarImagenes(
  entregar: (parte: { nombre: string; contenido: Uint8Array<ArrayBuffer> }) => void,
  avance: (hechas: number, total: number) => void = () => {},
  ahora = new Date(),
  limite = BYTES_POR_PARTE
): Promise<ResumenImagenes> {
  const lista = await listar();
  const resumen = { total: lista.length, descargadas: 0, fallidas: 0, partes: 0 };
  if (!lista.length) return resumen;

  const dos = (n: number) => String(n).padStart(2, "0");
  const dia = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
  const indice: Record<string, unknown>[] = [];
  let parte: ArchivoZip[] = [];
  let peso = 0;

  const cerrarParte = () => {
    resumen.partes += 1;
    entregar({ nombre: `imagenes-${dia}-parte-${resumen.partes}.zip`, contenido: armarZip(parte, ahora) });
    parte = [];
    peso = 0;
  };

  for (const [i, ref] of lista.entries()) {
    avance(i, lista.length);
    const fila = {
      paciente: carpeta(ref.paciente),
      fecha: ref.fecha,
      seccion: ref.deposito,
      descripcion: ref.descripcion,
      archivo: "",
      parte: "" as number | string,
      estado: "",
    };
    indice.push(fila);
    try {
      const blob = await bajar(ref);
      const datos = new Uint8Array(await blob.arrayBuffer());
      if (parte.length && peso + datos.length > limite) cerrarParte();
      fila.archivo = `${fila.paciente}/${ref.deposito}/${limpiar(ref.nombre)}.${extension(ref.origen, blob.type)}`;
      fila.parte = resumen.partes + 1;
      fila.estado = "descargada";
      parte.push({ nombre: fila.archivo, datos });
      peso += datos.length;
      resumen.descargadas += 1;
    } catch (error) {
      fila.estado = `NO SE PUDO DESCARGAR: ${error instanceof Error ? error.message : "error"}`;
      resumen.fallidas += 1;
    }
  }
  avance(lista.length, lista.length);

  // Sin ninguna imagen no hay copia que entregar: es la conexión o un permiso.
  if (!resumen.descargadas) {
    throw new Error("No se pudo descargar ninguna imagen. Revise la conexión e intente de nuevo.");
  }
  parte.push({ nombre: "indice.csv", texto: armarCsv(indice) });
  cerrarParte();
  return resumen;
}
