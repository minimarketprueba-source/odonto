import { describe, it, expect, vi } from "vitest";

const RESPUESTAS: Record<string, { data: unknown; error: unknown }> = {};
vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: (tabla: string) => {
      const api: any = { select: () => api, order: () => api };
      api.range = async () => RESPUESTAS[tabla] ?? { data: [], error: null };
      return api;
    },
  },
}));

import { armarCsv, generarRespaldo } from "@/lib/respaldo";

describe("copia de seguridad", () => {
  it("arma una planilla que Excel entiende", () => {
    const csv = armarCsv([
      { id: "a", nombres: 'José "Pepe"; Núñez', monto: 1.5, clinica_id: "x", paciente: { documento: "123" } },
    ]);
    expect(csv.startsWith("﻿id;nombres;monto;paciente_documento\r\n")).toBe(true);
    expect(csv).toContain('a;"José ""Pepe""; Núñez";1,5;123');
  });

  it("no deja pasar fórmulas, pero conserva los teléfonos", () => {
    const csv = armarCsv([{ a: "=1+1", b: "+595 983 559700" }]);
    expect(csv).toContain("'=1+1;+595 983 559700");
  });

  it("trae todas las planillas con sus cantidades", async () => {
    RESPUESTAS.pacientes = { data: [{ id: "1" }, { id: "2" }], error: null };
    const r = await generarRespaldo(new Date("2026-12-04T10:00:00"));
    expect(r.nombre).toBe("copia-de-seguridad-2026-12-04.zip");
    expect(r.cantidades).toEqual({
      pacientes: 2,
      presupuestos: 0,
      procedimientos_de_presupuestos: 0,
      pagos: 0,
      anamnesis: 0,
      historia_clinica: 0,
      odontogramas: 0,
      periodontogramas: 0,
      recetas: 0,
      medicamentos_recetados: 0,
    });
  });

  it("si una tabla falla no entrega una copia incompleta", async () => {
    RESPUESTAS.pagos_presupuesto = { data: null, error: { message: "sin red" } };
    await expect(generarRespaldo()).rejects.toThrow("No se pudo leer pagos: sin red");
  });
});
