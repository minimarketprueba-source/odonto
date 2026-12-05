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

  it("reconstruye nariz, labios y mentón blando sobre el borde real piel-aire ignorando apoyo nasal y cadena metálica", () => {
    const ancho = 1100;
    const alto = 850;
    const datos = new Float32Array(ancho * alto).fill(28);

    // Perfil facial continuo de referencia (y -> x)
    const nodosReal: Array<[number, number]> = [
      [150, 790],
      [215, 798], // G_b
      [255, 786], // Na_b
      [415, 880], // Pn
      [465, 830], // Sn
      [505, 848], // UL
      [530, 826], // Em
      [555, 842], // LL
      [600, 812], // B_b
      [660, 824], // Pog_b
      [705, 800],
      [720, 760], // Me_b
    ];
    const xPerfil = (y: number): number => {
      if (y <= nodosReal[0][0]) return nodosReal[0][1];
      if (y >= nodosReal[nodosReal.length - 1][0]) return -1;
      for (let i = 0; i < nodosReal.length - 1; i++) {
        const [y0, x0] = nodosReal[i];
        const [y1, x1] = nodosReal[i + 1];
        if (y >= y0 && y <= y1) {
          return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
        }
      }
      return -1;
    };

    for (let y = 140; y < 721; y++) {
      const xLim = xPerfil(y);
      if (xLim < 0) continue;
      for (let x = 250; x <= Math.round(xLim); x++) {
        // Hueso más brillante atrás, tejido blando adelante (~125)
        datos[y * ancho + x] = x < 775 && y >= 220 && y <= 705 ? 185 : 125;
      }
    }
    // Apoyo plástico del cefalostato flotando en el aire frente a la frente
    for (let y = 160; y <= 240; y++) {
      for (let x = 820; x <= 836; x++) datos[y * ancho + x] = 120;
    }
    // Cadena metálica calibradora vertical muy a la derecha en el aire
    for (let y = 140; y <= 760; y++) {
      if (y % 18 < 9) {
        for (let x = 980; x <= 992; x++) datos[y * ancho + x] = 225;
      }
    }

    const g: ImagenGris = { datos, ancho, alto };
    const plantilla = generarPlantillaWebCeph(ancho, alto);
    const puntos = {
      ...plantilla,
      S: { x: 450, y: 270 },
      N: { x: 760, y: 240 },
      ANS: { x: 800, y: 450 },
      A: { x: 792, y: 472 },
      U1I: { x: 805, y: 515 },
      L1I: { x: 798, y: 530 },
      B: { x: 780, y: 605 },
      Pog: { x: 782, y: 665 },
      Me: { x: 760, y: 705 },
      // Hitos blandos inicialmente desfasados (como Pn ~38px abajo)
      Pn: { x: 895, y: 453 },
      Sn: { x: 845, y: 480 },
      UL: { x: 868, y: 520 },
      Em: { x: 848, y: 545 },
      LL: { x: 862, y: 570 },
      Pog_b: { x: 844, y: 675 },
      Me_b: { x: 760, y: 735 },
    };

    const res = ajustarLineasALaPlaca(
      g,
      puntos,
      new Set(["S", "N", "Me", "Go", "Ar", "Co", "Po"]),
      new Set(["Pn", "Sn", "UL", "Em", "LL", "Pog_b"])
    );

    expect(Math.hypot(res.puntos.Pn.x - 880, res.puntos.Pn.y - 415)).toBeLessThanOrEqual(4);
    expect(Math.hypot(res.puntos.Sn.x - 830, res.puntos.Sn.y - 465)).toBeLessThanOrEqual(4);
    expect(Math.hypot(res.puntos.UL.x - 848, res.puntos.UL.y - 505)).toBeLessThanOrEqual(4);
    expect(Math.hypot(res.puntos.Em.x - 826, res.puntos.Em.y - 530)).toBeLessThanOrEqual(4);
    expect(Math.hypot(res.puntos.LL.x - 842, res.puntos.LL.y - 555)).toBeLessThanOrEqual(4);
    expect(Math.hypot(res.puntos.B_b.x - 812, res.puntos.B_b.y - 600)).toBeLessThanOrEqual(4);
    expect(Math.hypot(res.puntos.Pog_b.x - 824, res.puntos.Pog_b.y - 660)).toBeLessThanOrEqual(4);
    expect(Math.abs(res.puntos.Me_b.y - 720)).toBeLessThanOrEqual(4);
    // La frente no se va al apoyo plástico (820) ni al metal (980)
    expect(res.puntos.Na_b.x).toBeLessThan(800);
    expect(res.contornos.perfil_blando?.length).toBeGreaterThanOrEqual(6);
    expect(res.contornos.perfil_blando_inf?.length).toBeGreaterThanOrEqual(4);
  });
});
