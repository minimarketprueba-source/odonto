import { afterEach, describe, expect, it, vi } from "vitest";

const { getSessionMock, rpcMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  rpcMock: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseUrl: () => "https://ejemplo.supabase.co",
  getSupabaseAnonKey: () => "anon-key-publica",
  supabase: {
    auth: { getSession: getSessionMock },
    rpc: rpcMock,
  },
}));

import { consultarGeminiEnServidor, guardarClaveApi, llamarGeminiServidor } from "@/api/claves-api";

describe("claves-api en Supabase", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("consultarGeminiEnServidor devuelve false si no hay sesión abierta", async () => {
    getSessionMock.mockResolvedValue({ data: { session: null } });

    const ok = await consultarGeminiEnServidor();

    expect(ok).toBe(false);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("consultarGeminiEnServidor devuelve true cuando estado_claves_api reporta gemini configurada", async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: "tok-123" } } });
    rpcMock.mockResolvedValue({
      data: [{ clave: "gemini", configurada: true, pista: "AIza••••9999", descripcion: null, updated_at: null }],
      error: null,
    });

    const ok = await consultarGeminiEnServidor();

    expect(rpcMock).toHaveBeenCalledWith("estado_claves_api");
    expect(ok).toBe(true);
  });

  it("llamarGeminiServidor invoca la Edge Function gemini-proxy con Bearer token sin mandar clave de Gemini", async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: "tok-jwt" } } });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ texto: '{"S":{"x":500,"y":200}}' }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await llamarGeminiServidor({
      accion: "cefalometria_informe",
      prompt: "Redacta informe con SNA 82",
    });

    expect(res).toEqual({ ok: true, texto: '{"S":{"x":500,"y":200}}' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://ejemplo.supabase.co/functions/v1/gemini-proxy");
    expect(url).not.toContain("generativelanguage.googleapis.com");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok-jwt");
  });

  it("mapea 404 a no_desplegada y 503 SIN_CLAVE a sin_clave", async () => {
    getSessionMock.mockResolvedValue({ data: { session: { access_token: "tok-jwt" } } });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) })
    );
    const r404 = await llamarGeminiServidor({ accion: "cefalometria_informe", prompt: "test" });
    expect(r404).toMatchObject({ ok: false, motivo: "no_desplegada" });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ codigo: "SIN_CLAVE", error: "No hay clave" }),
      })
    );
    const r503 = await llamarGeminiServidor({ accion: "cefalometria_informe", prompt: "test" });
    expect(r503).toMatchObject({ ok: false, motivo: "sin_clave" });
  });

  it("guardarClaveApi normaliza clave y llama al RPC guardar_clave_api", async () => {
    rpcMock.mockResolvedValue({ error: null });

    await guardarClaveApi({ clave: " GEMINI ", valor: " AIzaTest ", descripcion: " IA " });

    expect(rpcMock).toHaveBeenCalledWith("guardar_clave_api", {
      p_clave: "gemini",
      p_valor: "AIzaTest",
      p_descripcion: "IA",
    });
  });
});
