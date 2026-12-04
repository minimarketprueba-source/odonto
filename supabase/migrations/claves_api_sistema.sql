-- ============================================================================
-- CLAVES DE API DEL SISTEMA (centralizadas y ocultas en Supabase)
-- ============================================================================
-- Pegar en el SQL Editor y ejecutar (botón Run):
--   https://supabase.com/dashboard/project/othuhgapvnpdjhartrut/sql/new
--
-- Qué hace:
--   * Crea `public.sistema_claves_api` para guardar claves de API (por ejemplo
--     `gemini`) UNA SOLA VEZ en Supabase, disponibles para todos los usuarios y
--     consultorios activos desde cualquier computadora o celular.
--   * La tabla queda CERRADA para `anon` y `authenticated` (RLS activado sin
--     políticas directas + REVOKE ALL): ningún navegador puede leer las claves
--     crudas ni robarlas desde la red. Solo las Edge Functions (`service_role`)
--     y las funciones seguras de abajo acceden a ella.
--   * `guardar_clave_api`: solo el dueño del sistema (`es_dueno_sistema()`)
--     puede cargar, cambiar o borrar claves.
--   * `estado_claves_api`: devuelve solo si cada clave está configurada (y una
--     pista enmascarada `AIza••••1234` únicamente al dueño).
--
-- Va DESPUÉS de multiempresa.sql. Idempotente.
-- ============================================================================

BEGIN;

DO $$
BEGIN
    IF to_regprocedure('public.es_dueno_sistema()') IS NULL THEN
        RAISE EXCEPTION 'Falta aplicar multiempresa.sql antes que este archivo.';
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.sistema_claves_api (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    descripcion TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.sistema_claves_api ENABLE ROW LEVEL SECURITY;

-- Eliminar cualquier política heredada si se re-ejecuta el script.
DO $$
DECLARE pol RECORD;
BEGIN
    FOR pol IN SELECT polname FROM pg_policy WHERE polrelid = 'public.sistema_claves_api'::regclass LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.sistema_claves_api', pol.polname);
    END LOOP;
END $$;

-- Ningún navegador (anon ni authenticated) puede leer ni escribir la tabla directo.
REVOKE ALL ON TABLE public.sistema_claves_api FROM PUBLIC, anon, authenticated;

-- Guardar, actualizar o borrar (si p_valor queda vacío) una clave de API.
CREATE OR REPLACE FUNCTION public.guardar_clave_api(
    p_clave TEXT,
    p_valor TEXT,
    p_descripcion TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_clave TEXT;
    v_valor TEXT;
    v_desc TEXT;
BEGIN
    IF NOT public.es_dueno_sistema() THEN
        RAISE EXCEPTION 'Solo el dueño del sistema puede administrar claves de API.'
            USING ERRCODE = '42501';
    END IF;

    v_clave := lower(trim(COALESCE(p_clave, '')));
    IF v_clave !~ '^[a-z0-9_-]{2,64}$' THEN
        RAISE EXCEPTION 'Nombre de clave inválido. Usa entre 2 y 64 letras, números, guiones o guion bajo.'
            USING ERRCODE = '22023';
    END IF;

    v_valor := trim(COALESCE(p_valor, ''));
    v_desc := NULLIF(trim(COALESCE(p_descripcion, '')), '');

    IF v_valor = '' THEN
        DELETE FROM public.sistema_claves_api WHERE clave = v_clave;
        RETURN;
    END IF;

    INSERT INTO public.sistema_claves_api (clave, valor, descripcion, updated_at, updated_by)
    VALUES (v_clave, v_valor, v_desc, NOW(), auth.uid())
    ON CONFLICT (clave) DO UPDATE
    SET valor = EXCLUDED.valor,
        descripcion = COALESCE(EXCLUDED.descripcion, public.sistema_claves_api.descripcion),
        updated_at = NOW(),
        updated_by = auth.uid();
END;
$$;

-- Devuelve qué claves están cargadas sin exponer jamás el valor secreto.
CREATE OR REPLACE FUNCTION public.estado_claves_api()
RETURNS TABLE (
    clave TEXT,
    configurada BOOLEAN,
    pista TEXT,
    descripcion TEXT,
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_es_dueno BOOLEAN;
BEGIN
    IF NOT (public.es_odonto_activo() OR public.es_dueno_sistema()) THEN
        RETURN;
    END IF;

    v_es_dueno := public.es_dueno_sistema();

    RETURN QUERY
    SELECT
        s.clave,
        length(trim(s.valor)) > 0 AS configurada,
        CASE
            WHEN NOT v_es_dueno THEN NULL
            WHEN length(trim(s.valor)) >= 10 THEN
                left(trim(s.valor), 4) || '••••' || right(trim(s.valor), 4)
            ELSE '••••••••'
        END AS pista,
        s.descripcion,
        s.updated_at
    FROM public.sistema_claves_api s
    ORDER BY s.clave;
END;
$$;

REVOKE ALL ON FUNCTION public.guardar_clave_api(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guardar_clave_api(TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.estado_claves_api() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.estado_claves_api() TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
