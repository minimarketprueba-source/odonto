/**
 * Trae TODAS las filas de una consulta, por tandas.
 *
 * Supabase entrega como máximo 1.000 filas por pedido aunque se le pida
 * `.limit(5000)`, y no avisa: la lista de pacientes quedaría incompleta y los
 * totales de Reportes saldrían más bajos.
 *
 * `consulta` tiene que armar una consulta NUEVA cada vez y ordenar por algo que
 * no se repita (agregar `.order("id")` al final); si no, entre tanda y tanda se
 * pueden repetir o saltear filas.
 */
export const FILAS_POR_TANDA = 1000;

export async function traerTodo<E>(
  consulta: (desde: number, hasta: number) => PromiseLike<{ data: unknown; error: E | null }>
): Promise<{ data: unknown[] | null; error: E | null }> {
  const filas: unknown[] = [];
  for (let desde = 0; ; desde += FILAS_POR_TANDA) {
    const { data, error } = await consulta(desde, desde + FILAS_POR_TANDA - 1);
    // Con un error no se devuelve lo juntado: un total a medias parece correcto.
    if (error) return { data: null, error };
    const tanda = (data as unknown[] | null) ?? [];
    filas.push(...tanda);
    if (tanda.length < FILAS_POR_TANDA) return { data: filas, error: null };
  }
}
