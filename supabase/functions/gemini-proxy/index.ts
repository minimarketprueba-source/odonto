// @ts-nocheck — Este archivo NO es parte de la app: corre en Deno, dentro de
// Supabase (Edge Function). No entra en `tsconfig.json` ni en el build de Vite.
// ============================================================================
// Proxy seguro hacia Google Gemini 3.5 Flash (Cefalometría e informes IA)
// ============================================================================
// Lee la clave `gemini` guardada en `public.sistema_claves_api` (o la variable
// GEMINI_API_KEY si estuviera configurada en Secrets) usando la clave de
// servidor (`service_role`). Así la API Key NUNCA viaja al navegador ni queda
// visible en DevTools, y todos los usuarios activos la comparten desde
// cualquier computadora o celular.
//
// ---------------------------------------------------------------------------
// CÓMO SE PUBLICA (no hace falta instalar nada)
// ---------------------------------------------------------------------------
//   1. Entrar a https://supabase.com/dashboard/project/othuhgapvnpdjhartrut/functions
//   2. "Deploy a new function" → "Via Editor"
//   3. Nombre EXACTO: gemini-proxy   (así la busca la app)
//   4. BORRAR TODO el ejemplo que trae el editor y pegar este archivo entero.
//   5. IMPORTANTE: desactivar el interruptor "Verify JWT" (--no-verify-jwt), porque
//      el proyecto firma los tokens de usuario con ES256 y esta función verifica la
//      sesión y los permisos directamente con `admin.auth.getUser(token)`.
//   6. Deploy.
// ============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite"];
const geminiEndpoint = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

const MAX_IMAGEN_BASE64_CHARS = 8_000_000;

function responder(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405);

  const url = Deno.env.get("SUPABASE_URL") ?? Deno.env.get("SB_URL");
  const serviceKey =
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY");
  if (!url || !serviceKey) {
    return responder(
      {
        error:
          "La función no encuentra la clave del servidor. En el panel: " +
          "Edge Functions → gemini-proxy → Secrets, agregar SUPABASE_SERVICE_ROLE_KEY.",
      },
      500
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    // --- 1. Verificar sesión del usuario que llama --------------------------
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) {
      return responder({ error: "Falta la sesión. Volvé a iniciar sesión." }, 401);
    }

    const { data: authData, error: errAuth } = await admin.auth.getUser(token);
    if (errAuth || !authData?.user) {
      return responder({ error: "Sesión no válida. Volvé a iniciar sesión." }, 401);
    }

    const callerId = authData.user.id;

    // --- 2. Verificar que sea dueño del sistema o miembro activo ------------
    const [{ data: duenoRow }, { data: callerRoles }] = await Promise.all([
      admin.from("sistema_duenos").select("user_id").eq("user_id", callerId).maybeSingle(),
      admin.from("user_roles").select("status").eq("user_id", callerId),
    ]);

    const esDueno = !!duenoRow?.user_id;
    const tieneRolActivo = (callerRoles ?? []).some(
      (r: { status?: string | null }) =>
        !r.status ||
        ["activo", "active", "habilitado", "enabled"].includes(String(r.status).toLowerCase())
    );

    if (!esDueno && !tieneRolActivo) {
      return responder(
        { error: "No tenés permisos activos para usar la IA del sistema." },
        403
      );
    }

    // --- 3. Leer payload y validar acción -----------------------------------
    const cuerpo = await req.json().catch(() => null);
    if (!cuerpo || typeof cuerpo !== "object") {
      return responder({ error: "No se recibieron los datos." }, 400);
    }

    const accion = String(cuerpo.accion ?? "");
    const prompt = typeof cuerpo.prompt === "string" ? cuerpo.prompt.trim() : "";
    const imagenBase64 =
      typeof cuerpo.imagenBase64 === "string" ? cuerpo.imagenBase64.trim() : "";

    if (accion !== "cefalometria_puntos" && accion !== "cefalometria_informe") {
      return responder({ error: "Acción no válida." }, 400);
    }

    if (!prompt) {
      return responder({ error: "Falta el prompt para la consulta." }, 400);
    }

    if (accion === "cefalometria_puntos") {
      if (!imagenBase64) {
        return responder({ error: "Falta la imagen en base64." }, 400);
      }
      if (imagenBase64.length > MAX_IMAGEN_BASE64_CHARS) {
        return responder({ error: "La imagen excede el tamaño máximo permitido." }, 413);
      }
    }

    // --- 4. Obtener clave Gemini desde Supabase (o Secret de respaldo) ------
    const { data: claveRow, error: errClave } = await admin
      .from("sistema_claves_api")
      .select("valor")
      .eq("clave", "gemini")
      .maybeSingle();

    if (errClave) {
      return responder(
        { error: "No se pudo consultar la configuración de claves en la base." },
        500
      );
    }

    const geminiKey = String(
      claveRow?.valor ?? Deno.env.get("GEMINI_API_KEY") ?? ""
    ).trim();

    if (!geminiKey) {
      return responder(
        {
          error: "No hay clave de Gemini configurada en Supabase.",
          codigo: "SIN_CLAVE",
        },
        503
      );
    }

    // --- 5. Llamar a Google Gemini desde el servidor (primario + respaldo) ---
    const bodyGemini =
      accion === "cefalometria_puntos"
        ? {
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: "image/jpeg", data: imagenBase64 } },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.1,
              maxOutputTokens: 4096,
            },
          }
        : {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: 2048 },
          };

    let ultimoStatus = 502;
    let ultimoDetalle = "";

    for (let i = 0; i < GEMINI_MODELS.length; i++) {
      const modelo = GEMINI_MODELS[i];
      const resp = await fetch(geminiEndpoint(modelo), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        body: JSON.stringify(bodyGemini),
      });

      if (resp.ok) {
        const json = await resp.json().catch(() => null);
        const texto = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof texto === "string" && texto.trim()) {
          return responder({ texto, modelo });
        }
        ultimoStatus = 502;
        ultimoDetalle = "Gemini devolvió una respuesta vacía.";
        continue;
      }

      const errJson = await resp.json().catch(() => null);
      const rawDetalle =
        typeof errJson?.error?.message === "string" ? errJson.error.message.trim() : "";
      const detalleGoogle = rawDetalle
        ? rawDetalle.split(geminiKey).join("***").slice(0, 160)
        : "";

      ultimoStatus = resp.status;
      ultimoDetalle = detalleGoogle;

      // Reintentar con modelo de respaldo ante cuota, saturación o modelo no habilitado
      if ([404, 429, 500, 502, 503].includes(resp.status) && i < GEMINI_MODELS.length - 1) {
        continue;
      }

      const statusSalida = resp.status === 429 ? 429 : 502;
      return responder(
        {
          error:
            resp.status === 429
              ? "Se alcanzó el límite temporal de consultas de Gemini."
              : detalleGoogle
                ? `Google Gemini devolvió un error (HTTP ${resp.status}): ${detalleGoogle}`
                : `Google Gemini devolvió un error (HTTP ${resp.status}).`,
          statusGoogle: resp.status,
          ...(detalleGoogle ? { detalleGoogle } : {}),
        },
        statusSalida
      );
    }

    return responder(
      {
        error:
          ultimoDetalle || `No se pudo obtener respuesta de Gemini (HTTP ${ultimoStatus}).`,
        statusGoogle: ultimoStatus,
      },
      ultimoStatus === 429 ? 429 : 502
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return responder({ error: `Error interno en gemini-proxy: ${msg}` }, 500);
  }
});
