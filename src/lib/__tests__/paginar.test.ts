import { describe, it, expect } from "vitest";
import { traerTodo } from "@/lib/paginar";

/** Imita a Supabase: nunca entrega más de 1.000 filas por pedido. */
function base(total: number) {
  const filas = Array.from({ length: total }, (_, i) => i);
  const pedidos: number[] = [];
  const consulta = async (desde: number, hasta: number) => {
    pedidos.push(desde);
    return { data: filas.slice(desde, Math.min(hasta + 1, desde + 1000)), error: null };
  };
  return { consulta, pedidos, filas };
}

describe("traerTodo", () => {
  it.each([0, 3, 999, 1000, 1001, 2500])("trae las %i filas completas y sin repetir", async (n) => {
    const { consulta, filas } = base(n);
    const r = await traerTodo(consulta);
    expect(r.data).toEqual(filas);
  });

  it("con pocas filas hace un solo pedido", async () => {
    const { consulta, pedidos } = base(16);
    await traerTodo(consulta);
    expect(pedidos).toEqual([0]);
  });

  it("si una tanda falla, no devuelve una lista a medias", async () => {
    const r = await traerTodo(async (desde: number) =>
      desde === 0
        ? { data: Array(1000).fill(1), error: null }
        : { data: null, error: { message: "sin red" } }
    );
    expect(r.data).toBeNull();
    expect(r.error).toEqual({ message: "sin red" });
  });
});
