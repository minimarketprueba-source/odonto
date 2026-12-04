// ============================================================================
// Capa de datos: Pacientes de la clínica
// ============================================================================
// Tabla `pacientes`. Cada persona tiene UNA sola ficha, que es la que reúne su
// odontograma, sus citas y sus presupuestos: por eso el alta avisa de posibles
// duplicados y la cédula tiene un índice único en la base.
// Escritura protegida por RLS: solo personal activo de la clínica.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { traerTodo } from "@/lib/paginar";
import { queryKeys } from "@/lib/query-client";

// Única institución; heredado del esquema multi-clínica de Laravel.
//
// OJO: en esta base `clinica_id` es UUID, no un número. Hasta el 2026-08-04 acá
// decía `= 1` y la base rechazaba TODO intento de guardar con
// "invalid input syntax for type uuid: 1": no se podía registrar un paciente,
// agendar una cita ni cargar un horario. El UUID de abajo es el de la clínica
// que crea `supabase/migrations/esquema_completo.sql`; si se cambia allá, hay
// que cambiarlo acá.
/**
 * La empresa de una base que todavía NO tiene multiempresa.sql: la única que
 * había. Con multiempresa la empresa sale de la sesión (mi_clinica_id() en la
 * base) y la completa la base al guardar: NO usar esto en un insert, que
 * mandaría todo a esta empresa sin importar quién está trabajando.
 */
export const CLINICA_ID_UNICA_LEGADO = "00000000-0000-4000-a000-000000000001";

export const TIPOS_PACIENTE = [
  { value: "cadete", label: "Cadete" },
  { value: "oficial", label: "Oficial" },
  { value: "suboficial", label: "Suboficial" },
  { value: "funcionario", label: "Funcionario / Personal Administrativo" },
  { value: "medico", label: "Profesional / Personal de la clínica" },
  { value: "policia", label: "Policía" },
  { value: "familiar", label: "Familiar" },
  { value: "civil", label: "Civil" },
] as const;

/** Tipos que pueden existir en fichas legacy o personalizadas. */
const TIPOS_PACIENTE_LEGACY: Record<string, string> = {
  oficial: "Oficial",
  suboficial: "Suboficial",
  funcionario: "Funcionario",
  medico: "Médico",
  personal: "Personal",
};

/** Etiqueta legible de un tipo de paciente (nunca muestra el valor crudo). */
export function labelTipoPaciente(tipo: string): string {
  return (
    TIPOS_PACIENTE.find((t) => t.value === tipo)?.label ??
    TIPOS_PACIENTE_LEGACY[tipo] ??
    tipo
  );
}

/** Pacientes de afuera de la institución: no se les piden curso ni sección. */
export function esPacienteExterno(tipo: string): boolean {
  return tipo === "familiar" || tipo === "civil";
}

export type TipoPaciente = (typeof TIPOS_PACIENTE)[number]["value"];

export interface Paciente {
  id: string;
  clinica_id: string;
  nombres: string;
  apellidos: string;
  /** Puede ser null: un familiar menor de edad todavía no tiene cédula propia. */
  documento: string | null;
  tipo: TipoPaciente | string;
  grado: string | null;
  promocion: string | null;
  unidad: string | null;
  /** Solo para tipo "familiar": nombre y CI del policía o cadete titular. */
  familiar_de: string | null;
  fecha_nacimiento: string | null; // yyyy-mm-dd
  sexo: "M" | "F" | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  activo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreatePacienteInput {
  nombres: string;
  apellidos: string;
  documento?: string | null;
  tipo: string;
  grado?: string | null;
  promocion?: string | null;
  unidad?: string | null;
  familiar_de?: string | null;
  fecha_nacimiento?: string | null;
  sexo?: "M" | "F" | null;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  activo?: boolean;
}

/** Traduce los errores de la base a algo que se entienda sin ser programador. */
function mensajeError(error: { code?: string; message: string }, accion: string): Error {
  if (error.code === "23505") {
    return new Error(
      "Ya existe un paciente con esa cédula. Búsquelo en el listado (puede estar dado de baja) y use esa ficha."
    );
  }
  // La columna familiar_de se agrega en una actualización aparte de la base.
  if (error.code === "PGRST204" && error.message.includes("familiar_de")) {
    return new Error(
      "Falta aplicar la actualización de la base para guardar «Familiar de». " +
      "Registre al paciente sin ese dato y avise al administrador."
    );
  }
  return new Error(`${accion}: ${error.message}`);
}

export async function fetchPacientes(): Promise<Paciente[]> {
  const { data, error } = await traerTodo((de, a) =>
    supabase
      .from("pacientes")
      .select("*")
      .order("apellidos", { ascending: true })
      .order("nombres", { ascending: true })
      .order("id")
      .range(de, a)
  );
  if (error) throw new Error(`Error al cargar pacientes: ${error.message}`);
  return (data as Paciente[]) || [];
}

export async function fetchPaciente(id: string): Promise<Paciente> {
  const { data, error } = await supabase
    .from("pacientes")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw new Error(`Error al cargar paciente: ${error.message}`);
  return data;
}

export async function createPaciente(input: CreatePacienteInput): Promise<Paciente> {
  const { data, error } = await supabase
    .from("pacientes")
    .insert({ ...input, activo: input.activo ?? true })
    .select()
    .single();
  if (error) throw mensajeError(error, "No se pudo registrar el paciente");
  return data;
}

export async function updatePaciente(id: string, cambios: Partial<CreatePacienteInput>): Promise<Paciente> {
  const { data, error } = await supabase
    .from("pacientes")
    .update(cambios)
    .eq("id", id)
    .select()
    .single();
  if (error) throw mensajeError(error, "No se pudo actualizar el paciente");
  return data;
}

/** Soft-delete: el paciente queda inactivo, nunca se borra (tiene historia clínica). */
export async function desactivarPaciente(id: string): Promise<void> {
  const { error } = await supabase.from("pacientes").update({ activo: false }).eq("id", id);
  if (error) throw new Error(`No se pudo desactivar el paciente: ${error.message}`);
}

export async function reactivarPaciente(id: string): Promise<void> {
  const { error } = await supabase.from("pacientes").update({ activo: true }).eq("id", id);
  if (error) throw new Error(`No se pudo reactivar el paciente: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Hooks React Query
// ---------------------------------------------------------------------------

export function usePacientes() {
  return useQuery({
    queryKey: queryKeys.pacientes.list(),
    queryFn: fetchPacientes,
  });
}

export function usePaciente(id: string) {
  return useQuery({
    queryKey: ["pacientes", "detail", id],
    queryFn: () => fetchPaciente(id),
    enabled: !!id,
  });
}

export function useCreatePaciente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPaciente,
    // Sin reintento: si la respuesta se pierde con el alta ya hecha, el reintento
    // del cliente crearía una segunda ficha de la misma persona.
    retry: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.pacientes.all }),
  });
}

export function useUpdatePaciente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cambios }: { id: string; cambios: Partial<CreatePacienteInput> }) =>
      updatePaciente(id, cambios),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.pacientes.all }),
  });
}

export function useCambiarEstadoPaciente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      activo ? reactivarPaciente(id) : desactivarPaciente(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.pacientes.all }),
  });
}
