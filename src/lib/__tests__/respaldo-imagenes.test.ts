import { describe, it, expect, vi, beforeEach } from "vitest";

const TABLAS: Record<string, unknown[]> = {};
const ROTAS = new Set<string>();
vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: (tabla: string) => {
      const api: any = { select: () => api, order: () => api };
      api.range = async () => ({ data: TABLAS[tabla] ?? [], error: null });
      return api;
    },
    storage: {
      from: () => ({
        download: async (ruta: string) =>
          ROTAS.has(ruta)
            ? { data: null, error: { message: "no existe" } }
            : { data: { type: "image/jpeg", arrayBuffer: async () => new ArrayBuffer(100) }, error: null },
      }),
    },
  },
}));

import { respaldarImagenes } from "@/lib/respaldo-imagenes";

const paciente = { apellidos: "Núñez", nombres: "José", documento: "123" };
const texto = (z: Uint8Array) => new TextDecoder().decode(z);

describe("copia de imágenes", () => {
  beforeEach(() => {
    ROTAS.clear();
    TABLAS.paciente_imagenes = [
      { id: 1, archivo_path: "p/a.jpg", tipo: "panoramica", fecha: "2026-10-01", paciente },
      { id: 2, archivo_path: "p/b.jpg", tipo: "periapical", fecha: "2026-10-02", paciente },
    ];
    TABLAS.cefalometria_estudios = [
      { id: "abcdef123456", imagen_url: "p/c.jpg", imagenes: { foto_perfil: "p/d.jpg" }, paciente },
    ];
  });

  it("ordena por paciente y reparte en partes", async () => {
    const partes: { nombre: string; contenido: Uint8Array }[] = [];
    const r = await respaldarImagenes((p) => partes.push(p), undefined, new Date("2026-12-04T10:00:00"), 250);
    expect(r).toEqual({ total: 4, descargadas: 4, fallidas: 0, partes: 2 });
    expect(partes.map((p) => p.nombre)).toEqual([
      "imagenes-2026-12-04-parte-1.zip",
      "imagenes-2026-12-04-parte-2.zip",
    ]);
    expect(texto(partes[0].contenido)).toContain("Núñez José - 123/radiografias/2026-10-01 panoramica 1.jpg");
    expect(texto(partes[1].contenido)).toContain("indice.csv");
  });

  it("un archivo roto no frena la copia, pero queda anotado", async () => {
    ROTAS.add("p/b.jpg");
    const partes: { contenido: Uint8Array }[] = [];
    const r = await respaldarImagenes((p) => partes.push(p));
    expect(r.fallidas).toBe(1);
    expect(texto(partes[0].contenido)).toContain("NO SE PUDO DESCARGAR: no existe");
  });

  it("si no baja ninguna no entrega un archivo vacío", async () => {
    ["p/a.jpg", "p/b.jpg", "p/c.jpg", "p/d.jpg"].forEach((x) => ROTAS.add(x));
    const entregar = vi.fn();
    await expect(respaldarImagenes(entregar)).rejects.toThrow("ninguna imagen");
    expect(entregar).not.toHaveBeenCalled();
  });
});
