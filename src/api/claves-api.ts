// ============================================================================
// Capa de datos: claves de API centralizadas en Supabase
// ============================================================================
// Las claves se guardan UNA SOLA VEZ en `public.sistema_claves_api` (cerrada a
// los navegadores) y se usan desde Edge Functions (`gemini-proxy`). Ningún
// navegador recibe la clave cruda.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabaseAnonKey, getSupabaseUrl, supabase } from "@/lib/supabase";

export interface EstadoClaveApi {
  clave: string;
  configurada: boolean;
  pista: string | null;
  descripcion: string | null;
  updated_at: string | null;
}

export type PayloadGeminiServidor =
  | { accion: "cefalometria_puntos"; prompt: string; imagenBase64: string }
  | { accion: "cefalometria_informe"; prompt: string };

export type RespuestaGeminiServidor =
  | { ok: true; texto: string }
  | {
      ok: false;
      motivo: "sin_sesion" | "no_desplegada" | "sin_clave" | "error_http" | "error_red";
      detalle?: string;
    };

const QUERY_KEY = ["sistema-claves-api"] as const;

export function faltaMigracionClavesApi(code?: string): boolean {
  return code === "PGRST202" || code === "42883";
}

export async function listarEstadoClavesApi(): Promise<EstadoClaveApi[]> {
  if (!supabase) throw new Error("Supabase no está configurado.");
  const { data, error } = await supabase.rpc("estado_claves_api");
  if (faltaMigracionClavesApi(error?.code)) {
    throw new Error(
      "Falta aplicar supabase/migrations/claves_api_sistema.sql en Supabase para administrar las claves."
    );
  }
  if (error) throw new Error(`No se pudieron consultar las claves: ${error.message}`);
  return (data as EstadoClaveApi[]) ?? [];
}

/**
 * Consulta liviana para saber si Gemini está configurada en Supabase para la
 * sesión actual. Nunca arroja errores: si no hay sesión o falta la migración,
 * devuelve `false` para no interrumpir el trabajo sin conexión/local.
 */
export async function consultarGeminiEnServidor(): Promise<boolean> {
  try {
    if (!supabase?.auth?.getSession) return false;
    const { data: sesion } = await supabase.auth.getSession();
    if (!sesion?.session?.access_token) return false;

    const { data, error } = await supabase.rpc("estado_claves_api");
    if (error || !Array.isArray(data)) return false;
    return (data as EstadoClaveApi[]).some(
      (item) => item.clave === "gemini" && Boolean(item.configurada)
    );
  } catch {
    return false;
  }
}

export async function guardarClaveApi(input: {
  clave: string;
  valor: string;
  descripcion?: string;
}): Promise<void> {
  if (!supabase) throw new Error("Supabase no está configurado.");
  const claveLimpia = input.clave.trim().toLowerCase();
  const { error } = await supabase.rpc("guardar_clave_api", {
    p_clave: claveLimpia,
    p_valor: input.valor.trim(),
    p_descripcion: input.descripcion?.trim() || null,
  });
  if (faltaMigracionClavesApi(error?.code)) {
    throw new Error(
      "Falta aplicar supabase/migrations/claves_api_sistema.sql en Supabase para guardar la clave."
    );
  }
  if (error) throw new Error(error.message);
}

/**
 * Invoca la Edge Function `gemini-proxy` usando únicamente el token de sesión
 * del usuario. La API Key de Google vive exclusivamente en Supabase.
 */
export async function llamarGeminiServidor(
  payload: PayloadGeminiServidor
): Promise<RespuestaGeminiServidor> {
  let token: string | undefined;
  try {
    if (!supabase?.auth?.getSession) {
      return { ok: false, motivo: "sin_sesion" };
    }
    const { data: sesion } = await supabase.auth.getSession();
    token = sesion?.session?.access_token;
  } catch {
    return { ok: false, motivo: "sin_sesion" };
  }

  if (!token) {
    return { ok: false, motivo: "sin_sesion" };
  }

  try {
    const res = await fetch(`${getSupabaseUrl()}/functions/v1/gemini-proxy`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        apikey: getSupabaseAnonKey(),
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 404) {
      return {
        ok: false,
        motivo: "no_desplegada",
        detalle: "Falta publicar la función gemini-proxy en Supabase.",
      };
    }

    const cuerpo = (await res.json().catch(() => ({}))) as {
      texto?: unknown;
      error?: unknown;
      codigo?: unknown;
    };

    if (res.status === 503 && cuerpo?.codigo === "SIN_CLAVE") {
      return {
        ok: false,
        motivo: "sin_clave",
        detalle: typeof cuerpo.error === "string" ? cuerpo.error : undefined,
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        motivo: "error_http",
        detalle:
          typeof cuerpo?.error === "string"
            ? cuerpo.error
            : `No respondió Gemini en el servidor (HTTP ${res.status}).`,
      };
    }

    if (typeof cuerpo?.texto !== "string" || !cuerpo.texto.trim()) {
      return {
        ok: false,
        motivo: "error_http",
        detalle: "Gemini devolvió una respuesta vacía.",
      };
    }

    return { ok: true, texto: cuerpo.texto };
  } catch {
    return {
      ok: false,
      motivo: "error_red",
      detalle: "Error de conexión al consultar Gemini en el servidor.",
    };
  }
}

export function useEstadoClavesApi(habilitado = true) {
  return useQuery({
    queryKey: QUERY_KEY,
    enabled: habilitado,
    queryFn: listarEstadoClavesApi,
  });
}

export function useGuardarClaveApi() {
  const qc = useQueryClient();
  return useMutation({
    retry: 0,
    mutationFn: guardarClaveApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}
