import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { traerTodo } from "@/lib/paginar";
import { generarUuid } from '@/lib/uuid';
import { toast } from "sonner";
import { esColumnaInexistente, esTablaInexistente, type ErrorSupabase } from "@/lib/esquema";
import { logger } from "@/lib/logger";

// ---------------------------------------------------------------------------
// Interfaces y Tipos
// ---------------------------------------------------------------------------

export interface OdontoPrecio {
  id: number;
  codigo: string;
  nombre: string;
  costo: number;
  activo: boolean;
  created_at?: string;
}

export interface PacienteAnamnesis {
  paciente_id: string;
  alergias: string | null;
  alergia_latex: boolean;
  alergia_anestesia: boolean;
  problemas_cardiacos: boolean;
  presion_arterial: string | null;
  medicamentos: string | null;
  enfermedades_sistemicas: string | null;
  observaciones: string | null;
  updated_at?: string;
}

export interface OdontogramaRegistro {
  id?: number;
  paciente_id: string;
  pieza: number; // 11-48, 51-85
  cara: string; // vestibular, palatina, oclusal, mesial, distal, completo
  diagnostico: string | null; // caries, fractura, etc.
  tratamiento: string | null; // empaste, endodoncia, etc.
  estado: "pendiente" | "realizado";
  color: string | null;
  notas: string | null;
  registrado_por?: string | null;
  created_at?: string;
}

export interface Presupuesto {
  id: number;
  paciente_id: string;
  titulo: string;
  estado: "borrador" | "aprobado" | "rechazado" | "finalizado";
  total: number;
  saldo_pendiente: number;
  creado_por: string | null;
  created_at: string;
  updated_at: string;
  pacientes?: {
    nombres: string;
    apellidos: string;
    documento: string | null;
  };
}

export interface PresupuestoDetalle {
  id: number;
  presupuesto_id: number;
  tratamiento_id: number;
  pieza: number | null;
  cara: string | null;
  costo: number;
  descuento: number;
  estado: "pendiente" | "realizado";
  /** Fecha en que se realizó el tratamiento; no es la fecha de cotización. */
  fecha_realizado?: string | null;
  realizado_por?: string | null;
  created_at: string;
  odontologia_precios?: OdontoPrecio;
}

/** Procedimiento de un plan que ya fue marcado como realizado. */
export interface ProcedimientoRealizado {
  id: number;
  fecha: string;
  nombre: string;
  pieza: number | null;
  cara: string | null;
  plan: string | null;
}

export interface PagoPresupuesto {
  id: number;
  presupuesto_id: number;
  monto: number;
  tipo_pago: "efectivo" | "tarjeta" | "transferencia" | string;
  comentario: string | null;
  fecha: string;
  recibido_por: string | null;
  created_at: string;
}

export interface PacienteImagen {
  id: number;
  paciente_id: string;
  url: string;
  /** Ruta interna del depósito privado; `url` se convierte en enlace temporal. */
  archivo_path?: string | null;
  nombre_archivo?: string | null;
  mime_type?: string | null;
  tipo: "panoramica" | "periapical" | "clinica" | "otra" | string;
  descripcion: string | null;
  fecha: string;
  registrado_por: string | null;
  created_at: string;
}

export interface ConsentimientoPaciente {
  id: number;
  paciente_id: string;
  titulo: string;
  contenido: string;
  firma: string; // Base64 de la firma
  firmado_at: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Query Keys
// ---------------------------------------------------------------------------
export const odontoKeys = {
  all: ["odontologia"] as const,
  precios: () => [...odontoKeys.all, "precios"] as const,
  anamnesis: (pacienteId: string) => [...odontoKeys.all, "anamnesis", pacienteId] as const,
  odontograma: (pacienteId: string) => [...odontoKeys.all, "odontograma", pacienteId] as const,
  presupuestos: (pacienteId?: string) => [...odontoKeys.all, "presupuestos", pacienteId].filter(Boolean) as string[],
  presupuestoDetalles: (presupuestoId: number) => [...odontoKeys.all, "presupuesto_detalles", presupuestoId] as const,
  pagos: (presupuestoId: number) => [...odontoKeys.all, "pagos", presupuestoId] as const,
  imagenes: (pacienteId: string) => [...odontoKeys.all, "imagenes", pacienteId] as const,
  consentimientos: (pacienteId: string) => [...odontoKeys.all, "consentimientos", pacienteId] as const,
  pagosPaciente: (pacienteId: string) => [...odontoKeys.all, "pagos-paciente", pacienteId] as const,
};

// Traduce los errores de la base a un mensaje que diga qué hacer.
// OJO: tabla faltante y columna faltante son cosas distintas (PGRST205 vs
// PGRST204, un dígito). Antes las dos decían "la tabla no existe" y mandaban a
// ejecutar odontologia_setup.sql, que ya está aplicada, cuando lo que faltaba
// era una columna de esquema_completo.sql.
function handleDbError(error: ErrorSupabase | null, tabla: string): never {
  logger.error(`Error en tabla ${tabla}:`, error);
  if (esTablaInexistente(error)) {
    throw new Error(
      `La tabla '${tabla}' no existe en la base de datos. ` +
      `Falta aplicar 'supabase/migrations/odontologia_setup.sql' en el SQL Editor de Supabase.`
    );
  }
  if (esColumnaInexistente(error)) {
    throw new Error(
      `A la tabla '${tabla}' le falta una columna (${error?.message ?? "sin detalle"}). ` +
      `Falta aplicar 'supabase/migrations/esquema_completo.sql' en el SQL Editor de Supabase.`
    );
  }
  throw new Error(error?.message || "Error de base de datos desconocido");
}

// ---------------------------------------------------------------------------
// 1. API: Lista de Precios
// ---------------------------------------------------------------------------
export async function fetchOdontoPrecios(): Promise<OdontoPrecio[]> {
  const { data, error } = await supabase
    .from("odontologia_precios")
    .select("*")
    .order("nombre", { ascending: true });
  if (error) handleDbError(error, "odontologia_precios");
  return data || [];
}

export async function saveOdontoPrecio(precio: Partial<OdontoPrecio>): Promise<OdontoPrecio> {
  const isNew = !precio.id;
  const query = isNew
    ? supabase.from("odontologia_precios").insert(precio).select().single()
    : supabase.from("odontologia_precios").update(precio).eq("id", precio.id).select().single();
  const { data, error } = await query;
  if (error) handleDbError(error, "odontologia_precios");
  return data;
}

export function useOdontoPrecios() {
  return useQuery({
    queryKey: odontoKeys.precios(),
    queryFn: fetchOdontoPrecios,
  });
}

export function useSaveOdontoPrecio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveOdontoPrecio,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.precios() });
    },
  });
}

// ---------------------------------------------------------------------------
// 2. API: Anamnesis
// ---------------------------------------------------------------------------
export async function fetchPacienteAnamnesis(pacienteId: string): Promise<PacienteAnamnesis | null> {
  const { data, error } = await supabase
    .from("paciente_anamnesis")
    .select("*")
    .eq("paciente_id", pacienteId)
    .maybeSingle();
  if (error) handleDbError(error, "paciente_anamnesis");
  return data;
}

export async function savePacienteAnamnesis(anamnesis: PacienteAnamnesis): Promise<PacienteAnamnesis> {
  const { data, error } = await supabase
    .from("paciente_anamnesis")
    .upsert(anamnesis, { onConflict: "paciente_id" })
    .select()
    .single();
  if (error) handleDbError(error, "paciente_anamnesis");
  return data;
}

export function usePacienteAnamnesis(pacienteId: string) {
  return useQuery({
    queryKey: odontoKeys.anamnesis(pacienteId),
    queryFn: () => fetchPacienteAnamnesis(pacienteId),
    enabled: !!pacienteId,
  });
}

export function useSavePacienteAnamnesis() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savePacienteAnamnesis,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.anamnesis(variables.paciente_id) });
    },
  });
}

// ---------------------------------------------------------------------------
// 3. API: Odontograma
// ---------------------------------------------------------------------------
export async function fetchOdontograma(pacienteId: string): Promise<OdontogramaRegistro[]> {
  const { data, error } = await supabase
    .from("odontograma_registros")
    .select("*")
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });
  if (error) handleDbError(error, "odontograma_registros");
  return data || [];
}

export async function saveOdontogramaRegistro(registro: OdontogramaRegistro): Promise<OdontogramaRegistro> {
  const { data, error } = await supabase
    .from("odontograma_registros")
    .insert(registro)
    .select()
    .single();
  if (error) handleDbError(error, "odontograma_registros");
  return data;
}

export function useOdontograma(pacienteId: string) {
  return useQuery({
    queryKey: odontoKeys.odontograma(pacienteId),
    queryFn: () => fetchOdontograma(pacienteId),
    enabled: !!pacienteId,
  });
}

export function useSaveOdontogramaRegistro() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveOdontogramaRegistro,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.odontograma(variables.paciente_id) });
    },
  });
}

// ---------------------------------------------------------------------------
// 4. API: Presupuestos y Planes de Tratamiento
// ---------------------------------------------------------------------------
export async function fetchPresupuestos(pacienteId?: string): Promise<Presupuesto[]> {
  const { data, error } = await traerTodo((de, a) => {
    let query = supabase.from("presupuestos").select("*, pacientes(nombres, apellidos, documento)");
    if (pacienteId) {
      query = query.eq("paciente_id", pacienteId);
    }
    return query.order("created_at", { ascending: false }).order("id").range(de, a);
  });
  if (error) handleDbError(error, "presupuestos");
  return (data as Presupuesto[]) || [];
}

export async function createPresupuesto(pacienteId: string, titulo: string): Promise<Presupuesto> {
  const { data, error } = await supabase
    .from("presupuestos")
    .insert({
      paciente_id: pacienteId,
      titulo,
      estado: "borrador",
      total: 0,
      saldo_pendiente: 0,
    })
    .select()
    .single();
  if (error) handleDbError(error, "presupuestos");
  return data;
}

export async function updatePresupuesto(id: number, cambios: Partial<Presupuesto>): Promise<Presupuesto> {
  const { data, error } = await supabase
    .from("presupuestos")
    .update(cambios)
    .eq("id", id)
    .select()
    .single();
  if (error) handleDbError(error, "presupuestos");
  return data;
}

export async function deletePresupuesto(id: number): Promise<void> {
  const { error } = await supabase.from("presupuestos").delete().eq("id", id);
  if (error) handleDbError(error, "presupuestos");
}

export function usePresupuestos(pacienteId?: string) {
  return useQuery({
    queryKey: odontoKeys.presupuestos(pacienteId),
    queryFn: () => fetchPresupuestos(pacienteId),
  });
}

export function useCreatePresupuesto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ pacienteId, titulo }: { pacienteId: string; titulo: string }) => createPresupuesto(pacienteId, titulo),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos(data.paciente_id) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
    },
  });
}

export function useUpdatePresupuesto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cambios }: { id: number; cambios: Partial<Presupuesto> }) => updatePresupuesto(id, cambios),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos(data.paciente_id) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
    },
  });
}

export function useDeletePresupuesto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: number; pacienteId: string }) => deletePresupuesto(variables.id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos(variables.pacienteId) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
    },
  });
}

// ---------------------------------------------------------------------------
// Detalles de Presupuesto
// ---------------------------------------------------------------------------
export async function fetchPresupuestoDetalles(presupuestoId: number): Promise<PresupuestoDetalle[]> {
  const { data, error } = await supabase
    .from("presupuesto_detalles")
    .select("*, odontologia_precios(*)")
    .eq("presupuesto_id", presupuestoId);
  if (error) handleDbError(error, "presupuesto_detalles");
  return data || [];
}

/**
 * Vuelve a calcular el total y el saldo del plan a partir de sus procedimientos
 * y sus pagos, y los guarda.
 *
 * Hace falta porque `presupuestos.total` y `presupuestos.saldo_pendiente` son
 * columnas guardadas: si nadie las actualiza, quedan en 0. Eso es lo que hacía
 * que un pago de 250.000 ₲ apareciera en el historial y "Total Abonado"
 * siguiera mostrando 0 ₲.
 *
 * Se recalcula desde cero (no se suma ni resta sobre lo anterior) para que un
 * borrado, una edición o un guardado a medias no dejen el saldo desfasado para
 * siempre.
 */
export async function recalcularTotalesPresupuesto(presupuestoId: string | number): Promise<void> {
  const [
    { data: detalles, error: errorDetalles },
    { data: pagos, error: errorPagos },
  ] = await Promise.all([
    supabase.from("presupuesto_detalles").select("costo, descuento").eq("presupuesto_id", presupuestoId),
    supabase.from("pagos_presupuesto").select("monto").eq("presupuesto_id", presupuestoId),
  ]);

  // Si alguna lectura falló NO se escribe nada. Antes el error se ignoraba,
  // la lista llegaba vacía y se grababa total 0 y saldo 0 encima del plan:
  // bastaba un corte de internet en ese segundo para borrar la cuenta.
  if (errorDetalles) handleDbError(errorDetalles, "presupuesto_detalles");
  if (errorPagos) handleDbError(errorPagos, "pagos_presupuesto");

  const total = (detalles ?? []).reduce(
    (suma, d: Pick<PresupuestoDetalle, "costo" | "descuento">) =>
      suma + (Number(d.costo) || 0) - (Number(d.descuento) || 0),
    0
  );
  const abonado = (pagos ?? []).reduce((suma, p: Pick<PagoPresupuesto, "monto">) => suma + (Number(p.monto) || 0), 0);

  // Si el paciente pagó de más (una seña mayor al plan todavía sin cargar), el
  // saldo es 0 y no un número negativo, que se leería como deuda al revés.
  const saldoPendiente = Math.max(0, total - abonado);

  const { error } = await supabase
    .from("presupuestos")
    .update({ total, saldo_pendiente: saldoPendiente })
    .eq("id", presupuestoId);
  if (error) handleDbError(error, "presupuestos");
}

/**
 * Recalcula después de un cambio que YA quedó guardado, sin hacer fallar la
 * operación si el recálculo falla.
 *
 * Por qué: si el pago se grababa pero el recálculo tiraba error, la pantalla
 * decía "error" y lo natural era apretar de nuevo: el pago quedaba DOBLE.
 * El cambio ya está en la base; lo único atrasado es el total guardado, y el
 * próximo recálculo lo corrige porque cuenta desde cero.
 */
async function recalcularTrasGuardar(presupuestoId: string | number): Promise<void> {
  try {
    await recalcularTotalesPresupuesto(presupuestoId);
  } catch (error) {
    logger.error("No se pudo recalcular el presupuesto", { presupuestoId, error });
    toast.warning("Se guardó, pero el saldo del plan no se pudo actualizar.", {
      description: "No lo cargue de nuevo. Recargue la página para ver el saldo correcto.",
    });
  }
}

export async function addPresupuestoDetalle(detalle: Partial<PresupuestoDetalle>): Promise<PresupuestoDetalle> {
  const { data, error } = await supabase
    .from("presupuesto_detalles")
    .insert(detalle)
    .select()
    .single();
  if (error) handleDbError(error, "presupuesto_detalles");
  if (data?.presupuesto_id) await recalcularTrasGuardar(data.presupuesto_id);
  return data;
}

export async function updatePresupuestoDetalle(id: number, cambios: Partial<PresupuestoDetalle>): Promise<PresupuestoDetalle> {
  const { data, error } = await supabase
    .from("presupuesto_detalles")
    .update(cambios)
    .eq("id", id)
    .select()
    .single();
  if (error) handleDbError(error, "presupuesto_detalles");
  if (data?.presupuesto_id) await recalcularTrasGuardar(data.presupuesto_id);
  return data;
}

export async function deletePresupuestoDetalle(id: number): Promise<void> {
  // Se lee a qué plan pertenece ANTES de borrarlo: después ya no hay forma de
  // saber qué totales hay que recalcular.
  const { data: previo } = await supabase
    .from("presupuesto_detalles")
    .select("presupuesto_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("presupuesto_detalles").delete().eq("id", id);
  if (error) handleDbError(error, "presupuesto_detalles");
  if (previo?.presupuesto_id) await recalcularTrasGuardar(previo.presupuesto_id);
}

export function usePresupuestoDetalles(presupuestoId: number) {
  return useQuery({
    queryKey: odontoKeys.presupuestoDetalles(presupuestoId),
    queryFn: () => fetchPresupuestoDetalles(presupuestoId),
    enabled: !!presupuestoId,
  });
}

export function useAddPresupuestoDetalle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addPresupuestoDetalle,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestoDetalles(data.presupuesto_id) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
      queryClient.invalidateQueries({ queryKey: [...odontoKeys.all, "procedimientos-realizados"] });
    },
  });
}

export function useUpdatePresupuestoDetalle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cambios }: { id: number; cambios: Partial<PresupuestoDetalle> }) => updatePresupuestoDetalle(id, cambios),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestoDetalles(data.presupuesto_id) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
      queryClient.invalidateQueries({ queryKey: [...odontoKeys.all, "procedimientos-realizados"] });
    },
  });
}

/**
 * Tratamientos efectivamente realizados, separados de los que solamente fueron
 * presupuestados. La fecha es la de realización y nunca la fecha del plan.
 */
/** "2026-08-15" del día LOCAL de una marca de tiempo (no el día UTC). */
function diaLocal(marca: string): string {
  const d = new Date(marca);
  if (Number.isNaN(d.getTime())) return "";
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Fila de presupuesto_detalles con el tratamiento y el plan anidados. */
type DetalleRealizadoFila = Pick<PresupuestoDetalle, "id" | "pieza" | "cara" | "fecha_realizado" | "created_at"> & {
  odontologia_precios?: { nombre?: string | null } | null;
  presupuesto?: { titulo?: string | null } | null;
};

export async function fetchProcedimientosRealizadosPaciente(
  pacienteId: string
): Promise<ProcedimientoRealizado[]> {
  const { data, error } = await supabase
    .from("presupuesto_detalles")
    .select(
      "id, pieza, cara, fecha_realizado, created_at, odontologia_precios(nombre), presupuesto:presupuestos!inner(paciente_id, titulo)"
    )
    .eq("estado", "realizado")
    .eq("presupuesto.paciente_id", pacienteId)
    .order("fecha_realizado", { ascending: false });

  if (error) handleDbError(error, "presupuesto_detalles");

  // PostgREST devuelve las relaciones de a una como objeto; el tipo que infiere
  // supabase-js sin el esquema generado las da como lista.
  return ((data ?? []) as unknown as DetalleRealizadoFila[]).map((detalle) => ({
    id: detalle.id,
    // Los marcados como realizados antes de existir fecha_realizado no la
    // tienen: sin esto el historial mostraba "Invalid Date" y se desordenaba.
    fecha: detalle.fecha_realizado || diaLocal(detalle.created_at),
    nombre: detalle.odontologia_precios?.nombre ?? "Procedimiento sin nombre",
    pieza: detalle.pieza ?? null,
    cara: detalle.cara ?? null,
    plan: detalle.presupuesto?.titulo ?? null,
  }));
}

export function useProcedimientosRealizadosPaciente(pacienteId: string) {
  return useQuery({
    queryKey: [...odontoKeys.all, "procedimientos-realizados", pacienteId],
    queryFn: () => fetchProcedimientosRealizadosPaciente(pacienteId),
    enabled: !!pacienteId,
  });
}

export function useDeletePresupuestoDetalle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: { id: number; presupuestoId: number }) => deletePresupuestoDetalle(variables.id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestoDetalles(variables.presupuestoId) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
    },
  });
}

// ---------------------------------------------------------------------------
// Pagos de Presupuesto
// ---------------------------------------------------------------------------
export async function fetchPagosPresupuesto(presupuestoId: number): Promise<PagoPresupuesto[]> {
  const { data, error } = await supabase
    .from("pagos_presupuesto")
    .select("*")
    .eq("presupuesto_id", presupuestoId)
    .order("fecha", { ascending: false });
  if (error) handleDbError(error, "pagos_presupuesto");
  return data || [];
}

export async function addPagoPresupuesto(pago: Partial<PagoPresupuesto>): Promise<PagoPresupuesto> {
  const { data, error } = await supabase
    .from("pagos_presupuesto")
    .insert(pago)
    .select()
    .single();
  if (error) handleDbError(error, "pagos_presupuesto");
  // Sin esto el pago quedaba registrado pero el saldo no bajaba.
  if (data?.presupuesto_id) await recalcularTrasGuardar(data.presupuesto_id);
  return data;
}

export async function deletePagoPresupuesto(id: string | number): Promise<void> {
  const { data: previo } = await supabase
    .from("pagos_presupuesto")
    .select("presupuesto_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("pagos_presupuesto").delete().eq("id", id);
  if (error) handleDbError(error, "pagos_presupuesto");
  if (previo?.presupuesto_id) await recalcularTrasGuardar(previo.presupuesto_id);
}

/**
 * Todos los pagos del paciente, de cualquiera de sus planes.
 *
 * `usePagosPresupuesto` trae los de UN plan; para la planilla del historial
 * hacen falta todos juntos, con el nombre del plan al que corresponden.
 */
export async function fetchPagosPaciente(pacienteId: string): Promise<(PagoPresupuesto & { plan?: string | null })[]> {
  const { data, error } = await supabase
    .from("pagos_presupuesto")
    .select("*, presupuesto:presupuestos!inner(titulo, paciente_id)")
    .eq("presupuesto.paciente_id", pacienteId)
    .order("fecha", { ascending: true });
  if (error) handleDbError(error, "pagos_presupuesto");
  return (data ?? []).map((p: PagoPresupuesto & { presupuesto?: { titulo?: string | null } | null }) => ({
    ...p,
    plan: p.presupuesto?.titulo ?? null,
  }));
}

export function usePagosPaciente(pacienteId: string) {
  return useQuery({
    queryKey: odontoKeys.pagosPaciente(pacienteId),
    queryFn: () => fetchPagosPaciente(pacienteId),
    enabled: !!pacienteId,
  });
}

export function usePagosPresupuesto(presupuestoId: number) {
  return useQuery({
    queryKey: odontoKeys.pagos(presupuestoId),
    queryFn: () => fetchPagosPresupuesto(presupuestoId),
    enabled: !!presupuestoId,
  });
}

export function useAddPagoPresupuesto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addPagoPresupuesto,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.pagos(data.presupuesto_id) });
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
      queryClient.invalidateQueries({ queryKey: ["odontologia", "pagos-paciente"] });
    },
  });
}

export function useDeletePagoPresupuesto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePagoPresupuesto,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.presupuestos() });
      queryClient.invalidateQueries({ queryKey: ["odontologia", "pagos"] });
      queryClient.invalidateQueries({ queryKey: ["odontologia", "pagos-paciente"] });
    },
  });
}

// ---------------------------------------------------------------------------
// 5. API: Imágenes Clínicas / Radiografías
// ---------------------------------------------------------------------------
export async function fetchPacienteImagenes(pacienteId: string): Promise<PacienteImagen[]> {
  const { data, error } = await supabase
    .from("paciente_imagenes")
    .select("*")
    .eq("paciente_id", pacienteId)
    .order("fecha", { ascending: false });
  if (error) handleDbError(error, "paciente_imagenes");
  const imagenes = (data || []) as PacienteImagen[];

  // Los archivos nuevos viven en un depósito privado. Cada vez que se carga la
  // ficha se genera un enlace temporal; no se expone una radiografía por URL
  // pública. Los registros antiguos sin `archivo_path` siguen mostrándose tal
  // como fueron guardados antes de esta mejora.
  return Promise.all(
    imagenes.map(async (imagen) => {
      if (!imagen.archivo_path) return imagen;
      const { data: enlace, error: errorEnlace } = await supabase.storage
        .from("radiografias")
        .createSignedUrl(imagen.archivo_path, 3600);
      // Si UN archivo no se puede abrir, se marca ese solo: antes un error acá
      // dejaba sin mostrar toda la galería del paciente.
      if (errorEnlace || !enlace?.signedUrl) {
        console.warn(`No se pudo abrir ${imagen.archivo_path}:`, errorEnlace?.message);
        return { ...imagen, url: "" };
      }
      return { ...imagen, url: enlace.signedUrl };
    })
  );
}

export async function createPacienteImagen(imagen: Partial<PacienteImagen>): Promise<PacienteImagen> {
  const { data, error } = await supabase
    .from("paciente_imagenes")
    .insert(imagen)
    .select()
    .single();
  if (error) handleDbError(error, "paciente_imagenes");
  return data;
}

/* Implementación anterior retirada: guardaba archivos en el navegador. */
/*
async function uploadImagenFileLegacy(file: File, pacienteId: string): Promise<string> {
  // Intentar subir al bucket 'radiografias' de Supabase
  const fileExt = file.name.split(".").pop();
  const fileName = `${pacienteId}/${Date.now()}.${fileExt}`;
  
  const { error } = await supabase.storage
    .from("radiografias")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: true
    });
  
  if (error) {
    console.warn("Storage upload error (using data URL fallback):", error);
    // Fallback: Si no está creado el bucket o no hay permisos, lo leemos como Base64 (DataURL) para demostración local.
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Devolver URL pública de Supabase
  const { data: publicUrlData } = supabase.storage
    .from("radiografias")
    .getPublicUrl(fileName);

  return publicUrlData.publicUrl;
}
*/

const TIPOS_ARCHIVO_RADIOGRAFIA = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const TAMANO_MAXIMO_ARCHIVO_RADIOGRAFIA = 15 * 1024 * 1024;

export interface ArchivoRadiografiaSubido {
  ruta: string;
  nombre: string;
  mimeType: string;
}

/** Sube una radiografía o documento clínico al depósito privado. */
export async function uploadImagenFile(
  file: File,
  pacienteId: string
): Promise<ArchivoRadiografiaSubido> {
  if (!TIPOS_ARCHIVO_RADIOGRAFIA.has(file.type)) {
    throw new Error("Seleccione una imagen JPG, PNG o WEBP, o un archivo PDF.");
  }
  if (file.size > TAMANO_MAXIMO_ARCHIVO_RADIOGRAFIA) {
    throw new Error("El archivo supera el límite de 15 MB.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "archivo";
  const nombreSeguro = file.name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80) || "radiografia";
  const ruta = `${pacienteId}/${Date.now()}-${generarUuid()}.${extension}`;

  const { error } = await supabase.storage.from("radiografias").upload(ruta, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    if (/bucket not found/i.test(error.message)) {
      throw new Error(
        "Falta habilitar el depósito de radiografías. Aplique la migración «historial_procedimientos_y_archivos.sql» en Supabase."
      );
    }
    throw new Error(`No se pudo subir el archivo: ${error.message}`);
  }

  return { ruta, nombre: `${nombreSeguro}.${extension}`, mimeType: file.type };
}

export function usePacienteImagenes(pacienteId: string) {
  return useQuery({
    queryKey: odontoKeys.imagenes(pacienteId),
    queryFn: () => fetchPacienteImagenes(pacienteId),
    enabled: !!pacienteId,
  });
}

export function useCreatePacienteImagen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPacienteImagen,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.imagenes(data.paciente_id) });
    },
  });
}

// ---------------------------------------------------------------------------
// 6. API: Consentimientos Informados
// ---------------------------------------------------------------------------
export async function fetchConsentimientos(pacienteId: string): Promise<ConsentimientoPaciente[]> {
  const { data, error } = await supabase
    .from("consentimientos_paciente")
    .select("*")
    .eq("paciente_id", pacienteId)
    .order("firmado_at", { ascending: false });
  if (error) handleDbError(error, "consentimientos_paciente");
  return data || [];
}

export async function createConsentimiento(consentimiento: Partial<ConsentimientoPaciente>): Promise<ConsentimientoPaciente> {
  const { data, error } = await supabase
    .from("consentimientos_paciente")
    .insert(consentimiento)
    .select()
    .single();
  if (error) handleDbError(error, "consentimientos_paciente");
  return data;
}

export function useConsentimientos(pacienteId: string) {
  return useQuery({
    queryKey: odontoKeys.consentimientos(pacienteId),
    queryFn: () => fetchConsentimientos(pacienteId),
    enabled: !!pacienteId,
  });
}

export function useCreateConsentimiento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createConsentimiento,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: odontoKeys.consentimientos(data.paciente_id) });
    },
  });
}
