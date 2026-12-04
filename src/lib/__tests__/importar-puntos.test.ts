import { describe, it, expect } from "vitest";
import { leerPuntosImportados } from "@/lib/importar-puntos";

const archivo = (extra: object = {}) =>
  JSON.stringify({
    formato: "odonto-puntos-v1",
    ancho: 1000,
    alto: 800,
    puntos: { S: { x: 500, y: 250 }, N: { x: 780, y: 200 }, Me: { x: 770, y: 640 }, Prn: { x: 900, y: 380 }, ANS: { x: 1, y: 1 } },
    ...extra,
  });

describe("importar puntos", () => {
  it("respeta los puntos del archivo, escalados, y completa el resto", () => {
    const { puntos } = leerPuntosImportados(archivo(), 500, 400);
    expect(puntos.S).toEqual({ x: 250, y: 125 });
    expect(puntos.Pn).toEqual({ x: 450, y: 190 });
    expect(puntos.PNS).toBeDefined();
    // ANS salió mal en la prueba: no se toma del archivo.
    expect(puntos.ANS).not.toEqual({ x: 1, y: 1 });
  });

  it("rechaza archivos ajenos o de otra radiografía", () => {
    expect(() => leerPuntosImportados("hola", 500, 400)).toThrow("no es un archivo de puntos");
    expect(() => leerPuntosImportados('{"a":1}', 500, 400)).toThrow("no es un archivo de puntos");
    expect(() => leerPuntosImportados(archivo(), 500, 500)).toThrow("otra radiografía");
    expect(() => leerPuntosImportados(archivo({ puntos: {} }), 500, 400)).toThrow("faltan");
  });
});
