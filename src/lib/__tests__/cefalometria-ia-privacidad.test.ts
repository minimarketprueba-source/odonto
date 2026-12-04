import { describe, it, expect, vi, afterEach } from "vitest";
import * as clavesApi from "@/api/claves-api";
import { detectarPuntosConIA, guardarGeminiApiKey } from "@/lib/cefalometria-ia";

describe("la radiografía no sale del equipo sin permiso", () => {
  afterEach(() => {
    guardarGeminiApiKey("");
    vi.unstubAllGlobals();
  });

  it("con clave cargada pero sin autorización no llama a Google", async () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal("fetch", fetchFalso);
    guardarGeminiApiKey("clave-de-prueba");

    const r = await detectarPuntosConIA(null, 1005, 803);

    expect(fetchFalso).not.toHaveBeenCalled();
    expect(r.metodo).toBe("vision-local");
  });

  it("con autorización y clave llama a la API de Gemini sin depender de 127.0.0.1:8765", async () => {
    const fetchFalso = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    S: { x: 500, y: 220 },
                    N: { x: 760, y: 160 },
                    Me: { x: 750, y: 710 },
                    A: { x: 790, y: 425 },
                    B: { x: 775, y: 635 },
                    Pn: { x: 870, y: 345 },
                    Sn: { x: 830, y: 405 },
                  }),
                },
              ],
            },
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchFalso);
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      if (tag === "canvas") {
        return {
          width: 1005,
          height: 803,
          getContext: () => ({
            drawImage: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray(240 * 240 * 4) }),
          }),
          toDataURL: () => "data:image/jpeg;base64,ZmFrZQ==",
        } as unknown as HTMLCanvasElement;
      }
      return origCreate(tag);
    }) as typeof document.createElement);
    guardarGeminiApiKey("clave-de-prueba");

    try {
      const fakeImg = { naturalWidth: 1005, naturalHeight: 803 } as HTMLImageElement;
      const r = await detectarPuntosConIA(fakeImg, 1005, 803, false, true);

      expect(fetchFalso).toHaveBeenCalledTimes(1);
      const urlLlamada = String(fetchFalso.mock.calls[0]?.[0] ?? "");
      expect(urlLlamada).toContain("https://generativelanguage.googleapis.com/");
      expect(urlLlamada).not.toContain("127.0.0.1:8765");
      expect(r.metodo).toBe("gemini-vision");
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("sin clave local y con autorización usa gemini-proxy del servidor sin llamar directo a Google", async () => {
    const fetchDirecto = vi.fn();
    vi.stubGlobal("fetch", fetchDirecto);
    const proxySpy = vi.spyOn(clavesApi, "llamarGeminiServidor").mockResolvedValue({
      ok: true,
      texto: JSON.stringify({
        S: { x: 500, y: 220 },
        N: { x: 760, y: 160 },
        Me: { x: 750, y: 710 },
        A: { x: 790, y: 425 },
        B: { x: 775, y: 635 },
        Pn: { x: 870, y: 345 },
        Sn: { x: 830, y: 405 },
      }),
    });
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      if (tag === "canvas") {
        return {
          width: 1005,
          height: 803,
          getContext: () => ({
            drawImage: () => {},
            getImageData: () => ({ data: new Uint8ClampedArray(240 * 240 * 4) }),
          }),
          toDataURL: () => "data:image/jpeg;base64,ZmFrZQ==",
        } as unknown as HTMLCanvasElement;
      }
      return origCreate(tag);
    }) as typeof document.createElement);

    try {
      const fakeImg = { naturalWidth: 1005, naturalHeight: 803 } as HTMLImageElement;
      const r = await detectarPuntosConIA(fakeImg, 1005, 803, false, true);

      expect(proxySpy).toHaveBeenCalledTimes(1);
      expect(fetchDirecto).not.toHaveBeenCalled();
      expect(r.metodo).toBe("gemini-vision");
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("sin autorización no llama a gemini-proxy aunque exista sesión en el servidor", async () => {
    const proxySpy = vi.spyOn(clavesApi, "llamarGeminiServidor");
    try {
      const fakeImg = { naturalWidth: 1005, naturalHeight: 803 } as HTMLImageElement;
      const r = await detectarPuntosConIA(fakeImg, 1005, 803, false, false);
      expect(proxySpy).not.toHaveBeenCalled();
      expect(r.metodo).toBe("vision-local");
    } finally {
      vi.restoreAllMocks();
    }
  });
});
