import { describe, it, expect, vi, afterEach } from "vitest";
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
});
