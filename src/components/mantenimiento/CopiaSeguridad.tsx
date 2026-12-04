import { useState } from "react";
import { Download, ImageDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/use-permissions";
import { descargarRespaldo, generarRespaldo } from "@/lib/respaldo";
import { respaldarImagenes } from "@/lib/respaldo-imagenes";

/** Botón de copia de seguridad. Solo lo ve el administrador. */
export function CopiaSeguridad() {
  const { isAdmin } = usePermissions();
  const [generando, setGenerando] = useState(false);
  const [resumen, setResumen] = useState("");

  const [avance, setAvance] = useState("");
  const [resumenImagenes, setResumenImagenes] = useState("");

  if (!isAdmin) return null;

  const descargarImagenes = async () => {
    setAvance("Preparando…");
    setResumenImagenes("");
    try {
      const r = await respaldarImagenes(descargarRespaldo, (hechas, total) =>
        setAvance(`Descargando ${hechas} de ${total}…`)
      );
      if (!r.total) {
        setResumenImagenes("Todavía no hay imágenes cargadas.");
        return;
      }
      const texto = `${r.descargadas} de ${r.total} imágenes en ${r.partes} archivo(s).`;
      if (r.fallidas) {
        setResumenImagenes(`${texto} Faltan ${r.fallidas}: están marcadas en indice.csv.`);
        toast.warning(`La copia está incompleta: faltan ${r.fallidas} imágenes.`);
      } else {
        setResumenImagenes(texto);
        toast.success("Imágenes descargadas.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron descargar las imágenes.");
    } finally {
      setAvance("");
    }
  };

  const descargar = async () => {
    setGenerando(true);
    setResumen("");
    try {
      const respaldo = await generarRespaldo();
      descargarRespaldo(respaldo);
      const c = respaldo.cantidades;
      setResumen(
        `${respaldo.nombre}: ${c.pacientes} pacientes, ${c.presupuestos} presupuestos, ` +
          `${c.pagos} pagos, ${c.historia_clinica} notas de historia clínica, ` +
          `${c.odontogramas} marcas de odontograma y ${c.recetas} recetas.`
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
        Descarga un archivo con planillas de Excel: pacientes, anamnesis, historia clínica,
        odontogramas, periodontogramas, recetas, presupuestos y pagos. No incluye consentimientos,
        citas ni trazados de cefalometría. Tiene datos de salud: guárdelo en un lugar seguro.
      </p>
      <Button onClick={descargar} disabled={generando} className="gap-2">
        {generando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        {generando ? "Preparando…" : "Descargar copia"}
      </Button>
      {resumen && <p className="text-sm" role="status">{resumen}</p>}

      <div className="border-t pt-3 space-y-2">
        <p className="text-sm text-muted-foreground">
          Las imágenes y radiografías van aparte porque pesan mucho. Conviene usar la computadora y
          wifi, y no salir de esta pantalla hasta que termine. Si el navegador pregunta, permita las
          descargas múltiples.
        </p>
        <Button variant="outline" onClick={descargarImagenes} disabled={!!avance} className="gap-2">
          {avance ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageDown className="w-4 h-4" />}
          {avance || "Descargar imágenes"}
        </Button>
        {resumenImagenes && <p className="text-sm" role="status">{resumenImagenes}</p>}
      </div>
    </section>
  );
}
