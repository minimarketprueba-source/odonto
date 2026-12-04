import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/use-permissions";
import { descargarRespaldo, generarRespaldo } from "@/lib/respaldo";

/** Botón de copia de seguridad. Solo lo ve el administrador. */
export function CopiaSeguridad() {
  const { isAdmin } = usePermissions();
  const [generando, setGenerando] = useState(false);
  const [resumen, setResumen] = useState("");

  if (!isAdmin) return null;

  const descargar = async () => {
    setGenerando(true);
    setResumen("");
    try {
      const respaldo = await generarRespaldo();
      descargarRespaldo(respaldo);
      const c = respaldo.cantidades;
      setResumen(
        `${respaldo.nombre}: ${c.pacientes} pacientes, ${c.presupuestos} presupuestos, ` +
          `${c.procedimientos_de_presupuestos} procedimientos y ${c.pagos} pagos.`
      );
      toast.success("Copia de seguridad descargada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo hacer la copia.");
    } finally {
      setGenerando(false);
    }
  };

  return (
    <section className="rounded-xl border bg-card p-4 space-y-3">
      <h3 className="font-semibold">Copia de seguridad</h3>
      <p className="text-sm text-muted-foreground">
        Descarga un archivo con los pacientes, presupuestos y pagos en planillas de Excel. No incluye
        odontogramas, historia clínica, recetas ni imágenes. Tiene datos personales: guárdelo en un
        lugar seguro.
      </p>
      <Button onClick={descargar} disabled={generando} className="gap-2">
        {generando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        {generando ? "Preparando…" : "Descargar copia"}
      </Button>
      {resumen && <p className="text-sm" role="status">{resumen}</p>}
    </section>
  );
}
