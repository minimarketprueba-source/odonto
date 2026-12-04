/**
 * Arma un .zip sin comprimir, para bajar varias planillas en un solo archivo.
 * Es lo mínimo del formato: no hace falta sumar una librería para esto.
 */
const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(datos: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of datos) c = TABLA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export type ArchivoZip = { nombre: string } & ({ texto: string } | { datos: Uint8Array });

export function armarZip(archivos: ArchivoZip[], fecha = new Date()): Uint8Array<ArrayBuffer> {
  const codificar = new TextEncoder();
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | (fecha.getSeconds() >> 1);
  const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate();
  const partes: Uint8Array[] = [];
  const indice: Uint8Array[] = [];
  let posicion = 0;

  for (const archivo of archivos) {
    const nombre = codificar.encode(archivo.nombre);
    const datos = "datos" in archivo ? archivo.datos : codificar.encode(archivo.texto);
    // Campos comunes: versión, marca UTF-8, sin comprimir, fecha, CRC y tamaños.
    const comunes = (v: DataView, en: number) => {
      v.setUint16(en, 20, true);
      v.setUint16(en + 2, 0x0800, true);
      v.setUint16(en + 4, 0, true);
      v.setUint16(en + 6, hora, true);
      v.setUint16(en + 8, dia, true);
      v.setUint32(en + 10, crc32(datos), true);
      v.setUint32(en + 14, datos.length, true);
      v.setUint32(en + 18, datos.length, true);
      v.setUint16(en + 22, nombre.length, true);
    };

    const local = new Uint8Array(30 + nombre.length);
    const vl = new DataView(local.buffer);
    vl.setUint32(0, 0x04034b50, true);
    comunes(vl, 4);
    local.set(nombre, 30);

    const central = new Uint8Array(46 + nombre.length);
    const vc = new DataView(central.buffer);
    vc.setUint32(0, 0x02014b50, true);
    vc.setUint16(4, 20, true);
    comunes(vc, 6);
    vc.setUint32(42, posicion, true);
    central.set(nombre, 46);

    partes.push(local, datos);
    indice.push(central);
    posicion += local.length + datos.length;
  }

  const tamanoIndice = indice.reduce((n, p) => n + p.length, 0);
  const fin = new Uint8Array(22);
  const vf = new DataView(fin.buffer);
  vf.setUint32(0, 0x06054b50, true);
  vf.setUint16(8, archivos.length, true);
  vf.setUint16(10, archivos.length, true);
  vf.setUint32(12, tamanoIndice, true);
  vf.setUint32(16, posicion, true);

  const todo = [...partes, ...indice, fin];
  const salida = new Uint8Array(todo.reduce((n, p) => n + p.length, 0));
  let en = 0;
  for (const p of todo) {
    salida.set(p, en);
    en += p.length;
  }
  return salida;
}
