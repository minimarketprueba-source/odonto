import { useState } from "react";
import { KeyRound, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEstadoClavesApi, useGuardarClaveApi } from "@/api/claves-api";

export function ClavesApiSistema() {
  const { data: claves = [], isLoading, error } = useEstadoClavesApi(true);
  const guardar = useGuardarClaveApi();

  const [geminiValor, setGeminiValor] = useState("");
  const [otraClave, setOtraClave] = useState("");
  const [otraDescripcion, setOtraDescripcion] = useState("");
  const [otroValor, setOtroValor] = useState("");
  const [valoresEdicion, setValoresEdicion] = useState<Record<string, string>>({});

  const geminiEstado = claves.find((c) => c.clave === "gemini");
  const otrasClaves = claves.filter((c) => c.clave !== "gemini");

  const guardarGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!geminiValor.trim()) {
      toast.error("Pegá la clave de Google Gemini antes de guardar.");
      return;
    }
    try {
      await guardar.mutateAsync({
        clave: "gemini",
        valor: geminiValor.trim(),
        descripcion: "Cefalometría con IA e informes clínicos",
      });
      setGeminiValor("");
      toast.success("Clave de Gemini guardada en Supabase para todos los consultorios.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar la clave.");
    }
  };

  const quitarClave = async (clave: string, etiqueta: string) => {
    try {
      await guardar.mutateAsync({ clave, valor: "" });
      toast.success(`Se quitó la clave de ${etiqueta} de Supabase.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo quitar la clave.");
    }
  };

  const guardarOtra = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = otraClave.trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,64}$/.test(id)) {
      toast.error("El nombre debe tener entre 2 y 64 letras o números (ej: openai).");
      return;
    }
    if (!otroValor.trim()) {
      toast.error("Pegá el valor de la clave.");
      return;
    }
    try {
      await guardar.mutateAsync({
        clave: id,
        valor: otroValor.trim(),
        descripcion: otraDescripcion.trim() || undefined,
      });
      setOtraClave("");
      setOtraDescripcion("");
      setOtroValor("");
      toast.success(`Clave "${id}" guardada en Supabase.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar la clave.");
    }
  };

  const actualizarExistente = async (clave: string) => {
    const val = (valoresEdicion[clave] ?? "").trim();
    if (!val) {
      toast.error("Pegá la nueva clave antes de actualizar.");
      return;
    }
    try {
      await guardar.mutateAsync({ clave, valor: val });
      setValoresEdicion((prev) => ({ ...prev, [clave]: "" }));
      toast.success(`Clave "${clave}" actualizada en Supabase.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar la clave.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <KeyRound className="h-4 w-4 text-primary" /> Claves de API del sistema (Supabase)
        </CardTitle>
        <CardDescription>
          Se guardan una sola vez en Supabase, ocultas en el servidor. Ninguna computadora ni usuario
          puede ver la clave ni tiene que cargarla en su navegador.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading && <p className="text-sm text-muted-foreground">Consultando estado de claves…</p>}

        {error && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            {error instanceof Error ? error.message : "No se pudo consultar el estado de las claves."}
          </div>
        )}

        {/* Google Gemini (principal) */}
        <form onSubmit={guardarGemini} className="space-y-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">Google Gemini (Cefalometría IA)</p>
              <p className="text-xs text-muted-foreground">
                Usada por Autodigitalizar IA y los informes clínicos desde cualquier equipo o celular.
              </p>
            </div>
            {geminiEstado?.configurada ? (
              <Badge className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-xs">
                <ShieldCheck className="h-3 w-3" />
                Configurada{geminiEstado.pista ? ` · ${geminiEstado.pista}` : ""}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs text-muted-foreground">
                Sin configurar
              </Badge>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="password"
              autoComplete="off"
              placeholder={
                geminiEstado?.configurada
                  ? "Pegá otra clave si querés reemplazar la actual…"
                  : "AIza... (API Key de Google AI Studio)"
              }
              value={geminiValor}
              onChange={(e) => setGeminiValor(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={guardar.isPending} className="gap-1.5 whitespace-nowrap">
                {guardar.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {geminiEstado?.configurada ? "Reemplazar clave" : "Guardar clave"}
              </Button>
              {geminiEstado?.configurada && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={guardar.isPending}
                  onClick={() => quitarClave("gemini", "Google Gemini")}
                  className="gap-1 text-destructive hover:text-destructive"
                  title="Quitar clave de Supabase"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Quitar
                </Button>
              )}
            </div>
          </div>
        </form>

        {/* Otras claves cargadas */}
        {otrasClaves.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Otras claves guardadas
            </p>
            {otrasClaves.map((c) => (
              <div key={c.clave} className="space-y-2 rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-semibold">{c.clave}</span>
                    {c.descripcion && (
                      <span className="ml-2 text-xs text-muted-foreground">{c.descripcion}</span>
                    )}
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {c.pista || "Configurada"}
                  </Badge>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    type="password"
                    autoComplete="off"
                    placeholder="Nueva clave para reemplazar…"
                    value={valoresEdicion[c.clave] ?? ""}
                    onChange={(e) =>
                      setValoresEdicion((prev) => ({ ...prev, [c.clave]: e.target.value }))
                    }
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={guardar.isPending}
                      onClick={() => actualizarExistente(c.clave)}
                    >
                      Actualizar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={guardar.isPending}
                      onClick={() => quitarClave(c.clave, c.clave)}
                      className="gap-1 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Quitar
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Agregar otra clave */}
        <form onSubmit={guardarOtra} className="space-y-3 rounded-xl border border-dashed p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Plus className="h-3.5 w-3.5" /> Agregar otra clave de API (opcional)
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="otra-clave-id" className="text-xs">
                Nombre identificador
              </Label>
              <Input
                id="otra-clave-id"
                placeholder="ej: openai"
                value={otraClave}
                onChange={(e) => setOtraClave(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="otra-clave-desc" className="text-xs">
                Uso (opcional)
              </Label>
              <Input
                id="otra-clave-desc"
                placeholder="ej: Respaldo o mensajería"
                value={otraDescripcion}
                onChange={(e) => setOtraDescripcion(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="otra-clave-val" className="text-xs">
                Valor secreto
              </Label>
              <Input
                id="otra-clave-val"
                type="password"
                autoComplete="off"
                placeholder="Pegá la clave…"
                value={otroValor}
                onChange={(e) => setOtroValor(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" size="sm" variant="outline" disabled={guardar.isPending} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Guardar nueva clave
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
