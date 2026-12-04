import { describe, it, expect } from "vitest";
import {
  ajustarLineasALaPlaca,
  crearDeformacion,
  completarConPlantillaDeformada,
  pegarAlBorde,
  type ImagenGris,
} from "@/lib/cefalometria-ajuste";
import { generarPlantillaWebCeph } from "@/lib/cefalometria-calculos";

describe("deformación de la plantilla", () => {
  it("pasa exactamente por los puntos de control", () => {
    const origen = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 100 },
      { x: 100, y: 100 },
      { x: 50, y: 50 },
    ];
    const destino = origen.map((p, i) => ({ x: p.x * 2 + (i === 4 ? 15 : 0), y: p.y + 10 }));
    const f = crearDeformacion(origen, destino)!;
    origen.forEach((p, i) => {
      expect(f(p).x).toBeCloseTo(destino[i].x, 4);
      expect(f(p).y).toBeCloseTo(destino[i].y, 4);
    });
  });

  it("los puntos de la plantilla siguen a los detectados (sin el pico de la rama)", () => {
    const plantilla = generarPlantillaWebCeph(1000, 800);
    // La placa está corrida 40 px a la derecha y la rama 25 px más atrás.
    const detectados: Record<string, { x: number; y: number }> = {};
    for (const id of ["S", "N", "Me", "Pog", "B", "A", "PNS", "Or", "Po", "Ba"]) {
      detectados[id] = { x: plantilla[id].x + 40, y: plantilla[id].y };
    }
    for (const id of ["Go", "Ar", "Co"]) detectados[id] = { x: plantilla[id].x + 15, y: plantilla[id].y };
    const r = completarConPlantillaDeformada(detectados, 1000, 800)!;
    expect(r.S).toEqual(detectados.S);
    expect(r.Go).toEqual(detectados.Go);
    // R2 (borde posterior de la rama) acompaña a Go y Ar, no a la plantilla vieja.
    expect(r.R2.x - plantilla.R2.x).toBeLessThan(30);
    expect(r.R2.x - plantilla.R2.x).toBeGreaterThan(5);
    // ANS acompaña al maxilar.
    expect(r.ANS.x - plantilla.ANS.x).toBeGreaterThan(30);
  });
});

describe("pegar las líneas al borde", () => {
  it("lleva los nodos libres al borde de un disco claro", () => {
    const ancho = 200;
    const alto = 200;
    const datos = new Float32Array(ancho * alto);
    for (let y = 0; y < alto; y++)
      for (let x = 0; x < ancho; x++) datos[y * ancho + x] = Math.hypot(x - 100, y - 100) < 60 ? 200 : 40;
    const g: ImagenGris = { datos, ancho, alto };
    // Arco de radio 45 (adentro del disco); los extremos están fijos.
    const nodos = [-60, -30, 0, 30, 60].map((a) => {
      const r = (a * Math.PI) / 180;
      return { x: 100 + 45 * Math.cos(r), y: 100 + 45 * Math.sin(r) };
    });
    const fijo = [true, false, false, false, true];
    const r = pegarAlBorde(g, nodos, fijo, { x: 100, y: 100 }, 25);
    expect(r[0]).toEqual({ x: Math.round(nodos[0].x * 10) / 10, y: Math.round(nodos[0].y * 10) / 10 });
    for (const i of [1, 2, 3]) {
      expect(Math.abs(Math.hypot(r[i].x - 100, r[i].y - 100) - 60)).toBeLessThan(3);
    }
  });

  it("no se mueve si no hay borde cerca", () => {
    const g: ImagenGris = { datos: new Float32Array(100 * 100).fill(120), ancho: 100, alto: 100 };
    const nodos = [
      { x: 20, y: 50 },
      { x: 50, y: 50 },
      { x: 80, y: 50 },
    ];
    expect(pegarAlBorde(g, nodos, [true, false, true], { x: 50, y: 90 }, 15)).toEqual(nodos);
  });
});

describe("la línea de la piel no se va al hueso", () => {
  it("con tonos de piel, elige el borde piel-aire aunque el del hueso contraste más", () => {
    // Columnas: hueso (220) hasta x=40, piel (110) hasta x=70, aire (40) después.
    const ancho = 120;
    const alto = 60;
    const datos = new Float32Array(ancho * alto);
    for (let y = 0; y < alto; y++)
      for (let x = 0; x < ancho; x++) datos[y * ancho + x] = x < 40 ? 220 : x < 70 ? 110 : 40;
    const g: ImagenGris = { datos, ancho, alto };
    // Línea vertical en x=45, más cerca del borde del hueso que del de la piel.
    const nodos = [4, 17, 30, 43, 56].map((y) => ({ x: 45, y }));
    const fijo = [true, false, false, false, true];
    const sinTonos = pegarAlBorde(g, nodos, fijo, { x: 0, y: 30 }, 30);
    const conTonos = pegarAlBorde(g, nodos, fijo, { x: 0, y: 30 }, 30, { piel: { tejido: 110, aire: 40 } });
    expect(Math.abs(sinTonos[2].x - 40)).toBeLessThan(3);
    expect(Math.abs(conTonos[2].x - 70)).toBeLessThan(3);
  });
});

describe("el apoyo nasal no se confunde con la piel", () => {
  it("se queda con el primer borde piel-aire saliendo desde adentro", () => {
    // Piel (110) hasta x=40, aire (40) hasta x=70, apoyo de plástico (115) hasta x=85, aire después.
    const ancho = 120;
    const alto = 60;
    const datos = new Float32Array(ancho * alto);
    for (let y = 0; y < alto; y++)
      for (let x = 0; x < ancho; x++) datos[y * ancho + x] = x < 40 ? 110 : x < 70 ? 40 : x < 85 ? 115 : 40;
    const g: ImagenGris = { datos, ancho, alto };
    // La línea arranca cerca del apoyo (x=75).
    const nodos = [4, 17, 30, 43, 56].map((y) => ({ x: 75, y }));
    const r = pegarAlBorde(g, nodos, [true, false, false, false, true], { x: 0, y: 30 }, 40, {
      piel: { tejido: 110, aire: 40 },
    });
    expect(Math.abs(r[2].x - 40)).toBeLessThan(3);
  });
});

describe("ajuste de puntos blandos con muestra de piel separada", () => {
  it("mueve labios y pogonion blando hacia el borde piel-aire cuando no quedan bloqueados como fijos", () => {
    const ancho = 900;
    const alto = 800;
    const bordeX = 700;
    const datos = new Float32Array(ancho * alto);
    for (let y = 0; y < alto; y++) {
      for (let x = 0; x < ancho; x++) {
        datos[y * ancho + x] = x < bordeX ? 130 : 30;
      }
    }
    const g: ImagenGris = { datos, ancho, alto };
    const plantilla = generarPlantillaWebCeph(ancho, alto);
    const puntos = {
      ...plantilla,
      S: { x: 420, y: 240 },
      N: { x: 640, y: 190 },
      Me: { x: 630, y: 690 },
      Pn: { x: 702, y: 400 },
      Sn: { x: 700, y: 465 },
      UL: { x: 716, y: 500 },
      Em: { x: 698, y: 525 },
      LL: { x: 714, y: 550 },
      B_b: { x: 706, y: 590 },
      Pog_b: { x: 716, y: 640 },
      Me_b: { x: 696, y: 705 },
    };

    const sinLiberar = ajustarLineasALaPlaca(
      g,
      puntos,
      new Set(["S", "N", "Me", "Go", "Ar", "Co", "Po", "Pn", "Sn", "UL", "Em", "LL", "Pog_b"])
    );
    const liberandoBlandos = ajustarLineasALaPlaca(
      g,
      puntos,
      new Set(["S", "N", "Me", "Go", "Ar", "Co", "Po"]),
      new Set(["Pn", "Sn", "UL", "Em", "LL", "Pog_b"])
    );

    expect(sinLiberar.puntos.UL).toEqual(puntos.UL);
    expect(Math.abs(liberandoBlandos.puntos.UL.x - bordeX)).toBeLessThan(Math.abs(puntos.UL.x - bordeX));
    expect(Math.abs(liberandoBlandos.puntos.Pog_b.x - bordeX)).toBeLessThan(Math.abs(puntos.Pog_b.x - bordeX));
  });
});
