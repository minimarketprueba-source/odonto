/**
 * Copia de seguridad descargable: pacientes, historia clínica, odontogramas,
 * recetas, presupuestos y pagos en planillas que abren en Excel. Es para CONSERVAR y consultar los datos; no hay una
 * pantalla que los vuelva a cargar.
 *
 * Trae solo lo de la empresa activa (lo garantiza la base) y TODO o nada: una
 * copia a la que le faltan filas sin avisar es peor que no tenerla.
 */
import { supabase } from "@/lib/supabase";
import { traerTodo } from "@/lib/paginar";
import { armarZip } from "@/lib/zip";

type Fila = Record<string, unknown>;

const PACIENTE = "paciente:pacientes(apellidos, nombres, documento)";
const ODONTOLOGO = "odontologo:medicos(apellidos, nombres)";

/** `orden` es la columna única de la tabla (casi siempre `id`): sin ella las tandas se pisan. */
const PLANILLAS: { archivo: string; tabla: string; select: string; orden?: string }[] = [
  { archivo: "pacientes", tabla: "pacientes", select: "*" },
  {
    archivo: "presupuestos",
    tabla: "presupuestos",
    select: "*, paciente:pacientes(apellidos, nombres, documento)",
  },
  {
    archivo: "procedimientos_de_presupuestos",
    tabla: "presupuesto_detalles",
    select:
      "*, tratamiento:odontologia_precios(nombre), presupuesto:presupuestos(titulo, paciente:pacientes(apellidos, nombres, documento))",
  },
  {
    archivo: "pagos",
    tabla: "pagos_presupuesto",
    select: "*, presupuesto:presupuestos(titulo, paciente:pacientes(apellidos, nombres, documento))",
  },
  {
    archivo: "anamnesis",
    tabla: "paciente_anamnesis",
    select: `*, ${PACIENTE}`,
    orden: "paciente_id",
  },
  {
    archivo: "historia_clinica",
    tabla: "evoluciones_clinicas",
    select: `*, ${PACIENTE}, ${ODONTOLOGO}`,
  },
  { archivo: "odontogramas", tabla: "odontograma_registros", select: `*, ${PACIENTE}` },
  { archivo: "periodontogramas", tabla: "periodontogramas", select: `*, ${PACIENTE}, ${ODONTOLOGO}` },
  { archivo: "recetas", tabla: "recetas", select: `*, ${PACIENTE}, ${ODONTOLOGO}` },
  {
    archivo: "medicamentos_recetados",
    tabla: "receta_items",
    select: `*, receta:recetas(numero, fecha, anulada_at, ${PACIENTE})`,
  },
];

/** Convierte lo anidado en columnas: presupuesto.paciente.nombres → presupuesto_paciente_nombres. */
function aplanar(fila: Fila, prefijo = "", salida: Fila = {}): Fila {
  for (const [clave, valor] of Object.entries(fila)) {
    if (clave === "clinica_id") continue;
    const nombre = prefijo + clave;
    if (valor && typeof valor === "object" && !Array.isArray(valor)) {
      aplanar(valor as Fila, `${nombre}_`, salida);
    } else {
      salida[nombre] = valor;
    }
  }
  return salida;
}

function celda(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  let texto: string;
  if (typeof valor === "number") {
    texto = String(valor).replace(".", ","); // Excel en español usa coma decimal
  } else if (typeof valor === "boolean") {
    texto = valor ? "sí" : "no";
  } else if (typeof valor === "object") {
    texto = JSON.stringify(valor);
  } else {
    texto = String(valor);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(texto)) {
      // Marca de tiempo: se muestra en la hora de acá, no en la de Londres.
      const d = new Date(texto);
      const dos = (n: number) => String(n).padStart(2, "0");
      texto = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
    } else if (/^[=@\t\r]|^[+-](?![\d\s()-]*$)/.test(texto)) {
      // Que Excel no ejecute como fórmula algo escrito en un campo de texto.
      texto = `'${texto}`;
    }
  }
  return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function armarCsv(filas: Fila[]): string {
  const planas = filas.map((f) => aplanar(f));
  const columnas = [...new Set(planas.flatMap((f) => Object.keys(f)))];
  const lineas = columnas.length
    ? [columnas.map(celda).join(";"), ...planas.map((f) => columnas.map((c) => celda(f[c])).join(";"))]
    : ["sin registros"];
  // La marca del principio hace que Excel lea bien los acentos y la ñ.
  return "﻿" + lineas.join("\r\n") + "\r\n";
}

export interface Respaldo {
  nombre: string;
  contenido: Uint8Array<ArrayBuffer>;
  cantidades: Record<string, number>;
}

export async function generarRespaldo(ahora = new Date()): Promise<Respaldo> {
  const archivos: { nombre: string; texto: string }[] = [];
  const cantidades: Record<string, number> = {};

  for (const p of PLANILLAS) {
    const { data, error } = await traerTodo((de, a) =>
      supabase
        .from(p.tabla)
        .select(p.select)
        .order(p.orden ?? "id")
        .range(de, a)
    );
    if (error) throw new Error(`No se pudo leer ${p.archivo.replace(/_/g, " ")}: ${error.message}`);
    const filas = (data ?? []) as Fila[];
    cantidades[p.archivo] = filas.length;
    archivos.push({ nombre: `${p.archivo}.csv`, texto: armarCsv(filas) });
  }

  const dos = (n: number) => String(n).padStart(2, "0");
  const dia = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
  return { nombre: `copia-de-seguridad-${dia}.zip`, contenido: armarZip(archivos, ahora), cantidades };
}

export function descargarRespaldo({ nombre, contenido }: Pick<Respaldo, "nombre" | "contenido">): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: "application/zip" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  // Con demora: algunos celulares todavía no empezaron a guardar.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
