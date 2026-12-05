import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  PUNTOS_CEFALOMETRICOS,
  PUNTOS_FRONTAL_RICKETTS,
  SECUENCIA_RICKETTS,
  SECUENCIA_FRONTAL_RICKETTS,
  SEGMENTOS_CEFALOMETRICOS,
  SEGMENTOS_FRONTAL_RICKETTS,
  calcularAnalisisCefalometrico,
  calcularAnalisisFrontalRicketts,
  calcularSintesisRicketts,
  distanciaPuntos,
  alinearPlantillaASNaMe,
  detectarPuntosEnRadiografia,
  generarContornosAnatomicosSvg,
  GRUPOS_DE_LINEAS,
  indicesArrastrables,
  moverNodoDeContorno,
  generarPlantillaCanonica,
  generarPlantillaWebCeph,
} from '@/lib/cefalometria-calculos';
import {
  detectarPuntosConIA,
  generarInformeClinicoIA,
  guardarGeminiApiKey,
  obtenerGeminiApiKey,
} from '@/lib/cefalometria-ia';
import { leerPuntosImportados } from '@/lib/importar-puntos';
import { ajustarLineasALaPlaca, leerGrises } from '@/lib/cefalometria-ajuste';
import {
  EstudioCefalometrico,
  PuntosCefalometricosMap,
  CalibracionRegla,
  CoordenadaPunto,
} from '@/types/cefalometria';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Save,
  CheckCircle2,
  Ruler,
  Printer,
  PenLine,
  Eye,
  Undo2,
  Move,
  FileCheck,
  ChevronRight,
  ChevronLeft,
  Upload,
  Trash2,
  Hand,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Search,
  Sparkles,
  KeyRound,
  Loader2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { toast } from 'sonner';
import { consultarGeminiEnServidor, guardarClaveApi } from '@/api/claves-api';
import { esRutaDeposito, useUrlImagenCefalometria } from '@/api/cefalometria';
import { imprimirInformeCefalometrico } from '@/lib/imprimir';
import { showSwal } from '@/components/ui/swal';
import { PanelBoltonNance } from './PanelBoltonNance';

interface CefalometriaEditorProps {
  estudio: EstudioCefalometrico;
  pacienteNombre?: string;
  pacienteDocumento?: string;
  onGuardar: (estudioActualizado: EstudioCefalometrico) => Promise<EstudioCefalometrico | void> | void;
  onEliminar?: () => void;
  onVolver?: () => void;
  /** Solo el dueño del sistema: el modelo que genera los puntos es de uso no comercial. */
  permiteImportarPuntos?: boolean;
}

export function CefalometriaEditor({
  estudio,
  pacienteNombre = 'Paciente',
  pacienteDocumento = '',
  onGuardar,
  onEliminar,
  onVolver,
  permiteImportarPuntos = false,
}: CefalometriaEditorProps) {
  // URL de imagen (local para poder reemplazarla sin recargar la página)
  const [imagenUrl, setImagenUrl] = useState<string>(estudio.imagen_url);
  const fileInputImagenRef = useRef<HTMLInputElement>(null);
  const fileInputPuntosRef = useRef<HTMLInputElement>(null);
  // Guardada: es una ruta del depósito privado y hay que pedir un enlace.
  // Recién elegida del disco: es un data URL y se muestra tal cual.
  const { data: urlFirmada, isError: errorImagen } = useUrlImagenCefalometria(
    esRutaDeposito(imagenUrl) ? imagenUrl : null
  );
  const srcImagenRemota = esRutaDeposito(imagenUrl) ? urlFirmada : imagenUrl;
  const [srcImagenSegura, setSrcImagenSegura] = useState<string | undefined>(() =>
    srcImagenRemota && !/^https?:\/\//i.test(srcImagenRemota) ? srcImagenRemota : undefined
  );

  // Convertir URLs remotas firmadas (Supabase Storage) a blob: same-origin para
  // evitar que la caché CORS del navegador contamine el <canvas> al leer píxeles en Vercel.
  useEffect(() => {
    if (!srcImagenRemota) {
      setSrcImagenSegura(undefined);
      return;
    }
    if (!/^https?:\/\//i.test(srcImagenRemota)) {
      setSrcImagenSegura(srcImagenRemota);
      return;
    }
    let cancelado = false;
    let objectUrl: string | null = null;
    setSrcImagenSegura(undefined);
    fetch(srcImagenRemota, { mode: 'cors', cache: 'no-store' })
      .then((resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return resp.blob();
      })
      .then((blob) => {
        if (cancelado) return;
        objectUrl = URL.createObjectURL(blob);
        setSrcImagenSegura(objectUrl);
      })
      .catch(() => {
        if (!cancelado) setSrcImagenSegura(srcImagenRemota);
      });
    return () => {
      cancelado = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [srcImagenRemota]);

  const srcImagen = srcImagenSegura;

  // Estado de los puntos anatómicos
  const [puntos, setPuntos] = useState<PuntosCefalometricosMap>(estudio.puntos || {});

  // Eliminar un punto individual por su id
  const handleEliminarPunto = React.useCallback((id: string) => {
    setPuntos((prev) => {
      const n = { ...prev };
      delete n[id];
      return n;
    });
    setGuardadoStatus('cambios');
    toast.info(`Punto ${id} eliminado.`);
  }, []);

  // Calibración
  const [calibracion, setCalibracion] = useState<CalibracionRegla>(
    estudio.calibracion || { distanciaRealMm: 10 }
  );
  const [distanciaInput, setDistanciaInput] = useState<string>(
    String(estudio.calibracion?.distanciaRealMm || 10)
  );
  const [historialPuntos, setHistorialPuntos] = useState<string[]>([]);
  const [modoCalibracion, setModoCalibracion] = useState(false);
  const [pasoCalibracion, setPasoCalibracion] = useState<1 | 2>(1);

  // Filtros de imagen
  const [brillo, setBrillo] = useState(100);
  const [contraste, setContraste] = useState(100);
  const [invertirColor, setInvertirColor] = useState(false);

  // Vista (Zoom y desplazamiento)
  const [zoom, setZoom] = useState(1);
  const [modoMoverVista, setModoMoverVista] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });
  const [arrastrandoRegla, setArrastrandoRegla] = useState<'A' | 'B' | null>(null);
  // La guía no debe tapar una referencia anatómica. Se puede llevar a
  // cualquier zona libre del visor desde su barra superior.
  const [guiaPosicion, setGuiaPosicion] = useState<{ x: number; y: number } | null>(null);
  const [moviendoGuia, setMoviendoGuia] = useState(false);
  const [inicioMovimientoGuia, setInicioMovimientoGuia] = useState({ x: 0, y: 0 });
  const [guiaVisible, setGuiaVisible] = useState(true);

  // Punto seleccionado para colocar o inspeccionar
  // Asistente de marcado: guía punto por punto en el orden de Ricketts (o por
  // todos los puntos si se apaga). Cada clic coloca el punto que toca y pasa
  // solo al siguiente que falte. No coloca nada por su cuenta: cada punto lo
  // marca el profesional sobre ESTA radiografía.
  const esFrontal = estudio.tipo === 'radiografia_pa';
  const catalogoPuntos = esFrontal ? PUNTOS_FRONTAL_RICKETTS : PUNTOS_CEFALOMETRICOS;
  const catalogoSegmentos = esFrontal ? SEGMENTOS_FRONTAL_RICKETTS : SEGMENTOS_CEFALOMETRICOS;
  const secuenciaRicketts = esFrontal ? SECUENCIA_FRONTAL_RICKETTS : SECUENCIA_RICKETTS;

  const [guiaRicketts, setGuiaRicketts] = useState(true);
  const secuencia = useMemo(
    () => (guiaRicketts ? secuenciaRicketts : catalogoPuntos.map((p) => p.id)),
    [guiaRicketts, secuenciaRicketts, catalogoPuntos]
  );
  const siguienteSinMarcar = (desde: string | null, marcados: PuntosCefalometricosMap): string => {
    const i = desde ? secuencia.indexOf(desde) : -1;
    const orden = [...secuencia.slice(i + 1), ...secuencia.slice(0, Math.max(i + 1, 0))];
    return orden.find((id) => !marcados[id]) ?? '';
  };
  const [puntoActivoId, setPuntoActivoId] = useState<string>(
    () => secuenciaRicketts.find((id) => !(estudio.puntos || {})[id]) ?? ''
  );
  const [mostrarEtiquetas, setMostrarEtiquetas] = useState(true);
  const [mostrarContornos, setMostrarContornos] = useState(true);
  const [ajustandoLineas, setAjustandoLineas] = useState(false);
  const [mostrarLineas, setMostrarLineas] = useState(false);
  const [lupaVisible, setLupaVisible] = useState(true);
  const [ocultarEdicion, setOcultarEdicion] = useState(false);
  const [cursorImgPos, setCursorImgPos] = useState<CoordenadaPunto | null>(null);
  const [filtroTipoPunto, setFiltroTipoPunto] = useState<'todos' | 'esqueletico' | 'dental' | 'blando'>('todos');

  // Arrastre de puntos
  const [arrastrandoPuntoId, setArrastrandoPuntoId] = useState<string | null>(null);
  const [puntoArrastrePos, setPuntoArrastrePos] = useState<CoordenadaPunto | null>(null);
  const [anclarSNaMe, setAnclarSNaMe] = useState<boolean>(false);
  const [puntosAjustadosManual, setPuntosAjustadosManual] = useState<Set<string>>(() => new Set());

  // Paneles e IA
  const [tabDerecho, setTabDerecho] = useState<'herramientas' | 'puntos' | 'analisis' | 'modelos'>('herramientas');
  const [panelDerechoAbierto, setPanelDerechoAbierto] = useState(true);
  const [guardadoStatus, setGuardadoStatus] = useState<'guardado' | 'guardando' | 'cambios'>('guardado');
  const [procesandoIA, setProcesandoIA] = useState(false);
  const [metodoDeteccionIA, setMetodoDeteccionIA] = useState<'gemini-vision' | 'vision-local' | null>(null);
  const [mostrarConfigIA, setMostrarConfigIA] = useState(false);
  const [geminiEnServidor, setGeminiEnServidor] = useState(false);
  const [guardandoClaveServidor, setGuardandoClaveServidor] = useState(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>(() => obtenerGeminiApiKey());

  const handleGuardarClaveEnSupabase = async (valor: string) => {
    const limpia = valor.trim();
    if (!limpia) {
      toast.error('Pegá primero la clave de Google Gemini.');
      return;
    }
    setGuardandoClaveServidor(true);
    try {
      await guardarClaveApi({
        clave: 'gemini',
        valor: limpia,
        descripcion: 'Cefalometría con IA e informes clínicos',
      });
      setGeminiEnServidor(true);
      guardarGeminiApiKey('');
      setGeminiKeyInput('');
      setMostrarConfigIA(false);
      toast.success('Clave de Gemini guardada en Supabase para todos los equipos.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la clave en Supabase.');
    } finally {
      setGuardandoClaveServidor(false);
    }
  };
  const [informeIA, setInformeIA] = useState<string>(estudio.notas || '');
  const [generandoInformeIA, setGenerandoInformeIA] = useState(false);

  useEffect(() => {
    let activo = true;
    consultarGeminiEnServidor().then((disponible) => {
      if (activo) setGeminiEnServidor(disponible);
    });
    return () => {
      activo = false;
    };
  }, []);

  // Dimensiones de la imagen
  const [imgDimensions, setImgDimensions] = useState<{ width: number; height: number }>({
    width: 800,
    height: 800,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const guiaRef = useRef<HTMLDivElement>(null);
  // Punto bajo el mouse: muestra un cartel con su nombre y qué es.
  const [hoverPunto, setHoverPunto] = useState<{ id: string; x: number; y: number } | null>(null);
  const mostrarCartel = (id: string, e: React.MouseEvent) => {
    const caja = containerRef.current?.getBoundingClientRect();
    if (!caja) return;
    setHoverPunto({ id, x: e.clientX - caja.left, y: e.clientY - caja.top });
  };
  const imgRef = useRef<HTMLImageElement>(null);

  // Al cargar la imagen, adaptar automáticamente el trazado al contorno de la radiografía
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const naturalW = e.currentTarget.naturalWidth || 800;
    const naturalH = e.currentTarget.naturalHeight || 800;
    setImgDimensions({ width: naturalW, height: naturalH });

    const coincidePlantilla = (ref: typeof puntos) =>
      (['S', 'N', 'Me', 'Pn'] as const).every(
        (id) =>
          Boolean(puntos[id] && ref[id]) &&
          distanciaPuntos(puntos[id]!, ref[id]!) <= 4
      );

    const esPlantillaEstaticaSinEditar = Boolean(
      !esFrontal &&
        (coincidePlantilla(generarPlantillaCanonica(naturalW, naturalH, esFrontal)) ||
          coincidePlantilla(generarPlantillaWebCeph(naturalW, naturalH, esFrontal)))
    );

    if (Object.keys(puntos).length < 10 || esPlantillaEstaticaSinEditar) {
      const autoMarcados = detectarPuntosEnRadiografia(e.currentTarget, esFrontal);
      if (Object.keys(autoMarcados).length > 0) {
        setPuntos(autoMarcados);
        setPuntoActivoId('');
        setPuntosAjustadosManual(new Set());
      }
    }

    if (!calibracion.puntoA || !calibracion.puntoB) {
      const puntoA = { x: Math.round(naturalW * 0.85), y: Math.round(naturalH * 0.14) };
      const puntoB = { x: Math.round(naturalW * 0.85), y: Math.round(naturalH * 0.34) };
      const distReal = calibracion.distanciaRealMm || 30;
      const distPx = distanciaPuntos(puntoA, puntoB);
      const pxPorMm = distPx > 0 ? Number((distPx / distReal).toFixed(2)) : undefined;
      setCalibracion((prev) => ({
        ...prev,
        puntoA,
        puntoB,
        distanciaRealMm: distReal,
        pixelesPorMm: prev.pixelesPorMm ?? pxPorMm,
      }));
      setDistanciaInput(String(distReal));
    }
  };

  // Sincronizar estado local cuando cambia el estudio activo
  useEffect(() => {
    setImagenUrl(estudio.imagen_url || '');
    setPuntos(estudio.puntos || {});
    setCalibracion(estudio.calibracion || { distanciaRealMm: 10 });
    setDistanciaInput(String(estudio.calibracion?.distanciaRealMm || 10));
    setHistorialPuntos([]);
    setPuntosAjustadosManual(new Set());
    setAnclarSNaMe(false);
    setModoCalibracion(false);
    setPasoCalibracion(1);
    setZoom(1);
    setFiltroTipoPunto('todos');
    setGuardadoStatus('guardado');
    setInformeIA(estudio.notas || '');
    setAjustandoLineas(false);
    setNodoArrastrado(null);
    setMetodoDeteccionIA(null);
    setPuntoActivoId(secuenciaRicketts.find((id) => !(estudio.puntos || {})[id]) ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estudio.id]);

  const deshacerUltimoPunto = useCallback(() => {
    setHistorialPuntos((prev) => {
      if (!prev.length) return prev;
      const ultimoId = prev[prev.length - 1];
      setPuntos((actuales) => {
        const copia = { ...actuales };
        delete copia[ultimoId];
        return copia;
      });
      setPuntoActivoId(ultimoId);
      setGuardadoStatus('cambios');
      return prev.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ocultarEdicion) {
        setOcultarEdicion(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        // Ajustando líneas, Ctrl+Z no debe borrar puntos que no se están viendo.
        if (!ajustandoLineas && historialPuntos.length > 0) {
          e.preventDefault();
          deshacerUltimoPunto();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historialPuntos.length, deshacerUltimoPunto, ocultarEdicion, ajustandoLineas]);

  // Listener nativo no-pasivo para zoom con Ctrl/Cmd + rueda sin advertencia de navegador
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!srcImagen) return;
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const paso = e.deltaY < 0 ? 0.15 : -0.15;
      setZoom((actual) => Math.max(0.4, Math.min(3.5, Number((actual + paso).toFixed(2)))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [srcImagen]);

  // Convertir coordenadas de pantalla (clientX, clientY) a coordenadas reales de la imagen
  const getCoordenadaImagen = useCallback(
    (clientX: number, clientY: number): CoordenadaPunto | null => {
      if (!imgRef.current) return null;
      const rect = imgRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      const xRel = clientX - rect.left;
      const yRel = clientY - rect.top;

      const x = Math.round((xRel / rect.width) * imgDimensions.width);
      const y = Math.round((yRel / rect.height) * imgDimensions.height);

      return {
        x: Math.max(0, Math.min(imgDimensions.width, x)),
        y: Math.max(0, Math.min(imgDimensions.height, y)),
      };
    },
    [imgDimensions]
  );

  // Cálculos cefalométricos en vivo
  const mediciones = useMemo(() => {
    return esFrontal
      ? calcularAnalisisFrontalRicketts(puntos, calibracion)
      : calcularAnalisisCefalometrico(puntos, calibracion);
  }, [esFrontal, puntos, calibracion]);

  const sintesisRicketts = useMemo(() => {
    return calcularSintesisRicketts(mediciones);
  }, [mediciones]);

  const contornosAnatomicos = useMemo(() => {
    if (esFrontal || !mostrarContornos) return [];
    return generarContornosAnatomicosSvg(puntos, calibracion.contornos);
  }, [esFrontal, mostrarContornos, puntos, calibracion.contornos]);

  // Corrección a mano de las líneas (perfil y mandíbula).
  const [nodoArrastrado, setNodoArrastrado] = useState<{ id: string; indice: number } | null>(null);
  const [grupoLineas, setGrupoLineas] = useState(GRUPOS_DE_LINEAS[0].id);
  const idsDelGrupo = GRUPOS_DE_LINEAS.find((g) => g.id === grupoLineas)?.contornos ?? [];
  const lineasEditables = contornosAnatomicos.filter((c) => idsDelGrupo.includes(c.id) && c.nodos);
  const hayLineasAjustadas = Object.keys(calibracion.contornos ?? {}).length > 0;

  const moverNodo = (id: string, indice: number, coords: { x: number; y: number }) => {
    const contorno = contornosAnatomicos.find((c) => c.id === id);
    if (!contorno?.nodos) return;
    const actuales = contorno.nodos;
    setCalibracion((prev) => {
      const guardados = prev.contornos?.[id];
      const base = guardados?.length === actuales.length ? guardados : actuales;
      const nodos = moverNodoDeContorno(contorno, base, indice, coords);
      return { ...prev, contornos: { ...prev.contornos, [id]: nodos } };
    });
    setGuardadoStatus('cambios');
  };

  /** Al rehacer el trazado, las líneas corregidas ya no corresponden. */
  const sinAjustesDeLineas = (c: CalibracionRegla): CalibracionRegla => {
    const copia = { ...c };
    delete copia.contornos;
    return copia;
  };

  const confirmarPerderLineas = async (): Promise<boolean> => {
    if (!hayLineasAjustadas) return true;
    const { isConfirmed } = await showSwal({
      icon: 'warning',
      title: '¿Descartar las líneas corregidas?',
      text: 'Al rehacer el trazado se pierden las correcciones que hizo a mano en las líneas.',
      showCancelButton: true,
      confirmButtonText: 'Descartar y seguir',
      cancelButtonText: 'Cancelar',
    });
    return isConfirmed;
  };

  const volverLineasAutomaticas = async () => {
    const { isConfirmed } = await showSwal({
      icon: 'warning',
      title: '¿Volver a las líneas automáticas?',
      text: 'Se descartan las correcciones hechas a mano en todas las líneas. Los puntos no cambian.',
      showCancelButton: true,
      confirmButtonText: 'Volver a automáticas',
      cancelButtonText: 'Cancelar',
    });
    if (!isConfirmed) return;
    setCalibracion(sinAjustesDeLineas);
    setGuardadoStatus('cambios');
  };

  // Manejo de clic sobre el lienzo (colocar punto o calibración)
  const handleCanvasClick = (e: React.MouseEvent<SVGElement>) => {
    if (isPanning || !srcImagen || ajustandoLineas) return;

    const coords = getCoordenadaImagen(e.clientX, e.clientY);
    if (!coords) return;

    if (modoCalibracion) {
      if (pasoCalibracion === 1) {
        setCalibracion((prev) => ({ ...prev, puntoA: coords }));
        setPasoCalibracion(2);
        toast.info('Marque el segundo punto en la regla milimetrada.');
      } else {
        const pA = calibracion.puntoA || coords;
        const distPx = distanciaPuntos(pA, coords);
        if (distPx < 5) {
          toast.warning('Los dos puntos están demasiado cerca. Marque los extremos de la regla.');
          return;
        }
        const distReal = calibracion.distanciaRealMm || 10;
        const pxPorMm = distPx / distReal;

        setCalibracion((prev) => ({
          ...prev,
          puntoB: coords,
          pixelesPorMm: Number(pxPorMm.toFixed(2)),
        }));
        setModoCalibracion(false);
        setPasoCalibracion(1);
        setGuardadoStatus('cambios');
        toast.success(`Calibración completada: 1 mm = ${pxPorMm.toFixed(2)} px.`);
      }
      return;
    }

    // Colocar el punto activo y pasar al siguiente que falte
    if (puntoActivoId) {
      const nuevos = { ...puntos, [puntoActivoId]: coords };
      setPuntos(nuevos);
      setHistorialPuntos((prev) => [...prev.filter((id) => id !== puntoActivoId), puntoActivoId]);
      setGuardadoStatus('cambios');

      const siguiente = siguienteSinMarcar(puntoActivoId, nuevos);
      setPuntoActivoId(siguiente);
      if (!siguiente) {
        toast.success(
          guiaRicketts
            ? 'Puntos de Ricketts completos. Revise el diagnóstico y guarde.'
            : 'Todos los puntos marcados. Revise el diagnóstico y guarde.'
        );
        setTabDerecho('analisis');
      }
    }
  };

  // Inicio de arrastre de un punto
  const handlePointMouseDown = (id: string, e: React.MouseEvent) => {
    // Shift + clic o botón central queda reservado para desplazarse (paneo)
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) return;
    e.stopPropagation();
    setArrastrandoPuntoId(id);
    setPuntoActivoId(id);
    const coords = getCoordenadaImagen(e.clientX, e.clientY);
    if (coords) setPuntoArrastrePos(coords);
  };

  // Movimiento del ratón (lupa en vivo, arrastrar punto o paneo)
  const handleMouseMove = (e: React.MouseEvent) => {
    const hoverCoords = getCoordenadaImagen(e.clientX, e.clientY);
    if (hoverCoords) {
      setCursorImgPos(hoverCoords);
    }

    if (moviendoGuia) {
      const contenedor = containerRef.current;
      const guia = guiaRef.current;
      if (!contenedor || !guia) return;
      const caja = contenedor.getBoundingClientRect();
      setGuiaPosicion({
        x: Math.max(0, Math.min(caja.width - guia.offsetWidth, e.clientX - caja.left - inicioMovimientoGuia.x)),
        y: Math.max(0, Math.min(caja.height - guia.offsetHeight, e.clientY - caja.top - inicioMovimientoGuia.y)),
      });
      return;
    }

    if (arrastrandoRegla) {
      const coords = getCoordenadaImagen(e.clientX, e.clientY);
      if (coords) {
        setCalibracion((prev) => {
          const pA = arrastrandoRegla === 'A' ? coords : prev.puntoA || coords;
          const pB = arrastrandoRegla === 'B' ? coords : prev.puntoB || coords;
          const distPx = distanciaPuntos(pA, pB);
          const distReal = prev.distanciaRealMm || 30;
          return {
            ...prev,
            puntoA: pA,
            puntoB: pB,
            pixelesPorMm: distPx >= 5 ? Number((distPx / distReal).toFixed(2)) : prev.pixelesPorMm,
          };
        });
        setGuardadoStatus('cambios');
      }
      return;
    }

    if (nodoArrastrado) {
      if (hoverCoords) moverNodo(nodoArrastrado.id, nodoArrastrado.indice, hoverCoords);
      return;
    }

    if (arrastrandoPuntoId) {
      const coords = getCoordenadaImagen(e.clientX, e.clientY);
      if (coords) {
        setPuntoArrastrePos(coords);
        if (
          !esFrontal &&
          anclarSNaMe &&
          (arrastrandoPuntoId === 'S' || arrastrandoPuntoId === 'N' || arrastrandoPuntoId === 'Me')
        ) {
          setPuntos((prev) => {
            const S = arrastrandoPuntoId === 'S' ? coords : prev.S;
            const N = arrastrandoPuntoId === 'N' ? coords : prev.N;
            const Me = arrastrandoPuntoId === 'Me' ? coords : prev.Me;
            if (S && N && Me) {
              return alinearPlantillaASNaMe(
                prev,
                imgDimensions.width,
                imgDimensions.height,
                { S, N, Me },
                puntosAjustadosManual
              );
            }
            return { ...prev, [arrastrandoPuntoId]: coords };
          });
        } else {
          setPuntosAjustadosManual((prev) => {
            if (prev.has(arrastrandoPuntoId)) return prev;
            const next = new Set(prev);
            next.add(arrastrandoPuntoId);
            return next;
          });
          setPuntos((prev) => ({
            ...prev,
            [arrastrandoPuntoId]: coords,
          }));
        }
        setGuardadoStatus('cambios');
      }
      return;
    }

    if (isPanning && scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = startPan.scrollLeft - (e.clientX - startPan.x);
      scrollContainerRef.current.scrollTop = startPan.scrollTop - (e.clientY - startPan.y);
    }
  };

  // Fin de arrastre
  const handleMouseUp = () => {
    if (moviendoGuia) setMoviendoGuia(false);
    if (nodoArrastrado) setNodoArrastrado(null);
    if (arrastrandoRegla) setArrastrandoRegla(null);
    if (arrastrandoPuntoId) {
      setArrastrandoPuntoId(null);
      setPuntoArrastrePos(null);
    }
    if (isPanning) {
      setIsPanning(false);
    }
  };

  // Inicio de paneo
  const handlePanStart = (e: React.MouseEvent) => {
    // El clic normal coloca puntos salvo si el modo mano está activo.
    if (e.button === 1 || (e.button === 0 && (e.shiftKey || modoMoverVista))) {
      e.preventDefault();
      const scroller = scrollContainerRef.current;
      setIsPanning(true);
      setStartPan({
        x: e.clientX,
        y: e.clientY,
        scrollLeft: scroller?.scrollLeft ?? 0,
        scrollTop: scroller?.scrollTop ?? 0,
      });
    }
  };

  const desplazarScroll = (dx: number, dy: number) => {
    if (!scrollContainerRef.current) return;
    scrollContainerRef.current.scrollLeft += dx;
    scrollContainerRef.current.scrollTop += dy;
  };

  const handleInicioMovimientoGuia = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !containerRef.current || !guiaRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const cajaContenedor = containerRef.current.getBoundingClientRect();
    const cajaGuia = guiaRef.current.getBoundingClientRect();
    setGuiaPosicion({ x: cajaGuia.left - cajaContenedor.left, y: cajaGuia.top - cajaContenedor.top });
    setInicioMovimientoGuia({ x: e.clientX - cajaGuia.left, y: e.clientY - cajaGuia.top });
    setMoviendoGuia(true);
  };

  /** Puntos y calibración con las líneas del perfil y la mandíbula pegadas a la placa. */
  const pegarLineasALaPlaca = (
    nuevos: PuntosCefalometricosMap,
    detectados: string[],
    muestraPiel?: string[]
  ): { puntos: PuntosCefalometricosMap; calibracion: CalibracionRegla } => {
    const limpia = sinAjustesDeLineas(calibracion);
    const gris = imgRef.current ? leerGrises(imgRef.current) : null;
    if (!gris) return { puntos: nuevos, calibracion: limpia };
    const ajuste = ajustarLineasALaPlaca(
      gris,
      nuevos,
      new Set(detectados),
      muestraPiel ? new Set(muestraPiel) : undefined
    );
    return { puntos: ajuste.puntos, calibracion: { ...limpia, contornos: ajuste.contornos } };
  };

  // Puntos generados por el programa de análisis de la computadora.
  const handleImportarPuntos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    try {
      const img = imgRef.current;
      if (!img?.naturalWidth) throw new Error('Espere a que cargue la radiografía.');
      const { puntos: nuevos, dudoso, detectados } = leerPuntosImportados(
        await archivo.text(),
        img.naturalWidth,
        img.naturalHeight
      );
      if (Object.keys(puntos).length) {
        const { isConfirmed } = await showSwal({
          icon: 'warning',
          title: '¿Reemplazar el trazado actual?',
          text: 'Los puntos y las líneas corregidas a mano se cambian por los del archivo.',
          showCancelButton: true,
          confirmButtonText: 'Reemplazar',
          cancelButtonText: 'Cancelar',
        });
        if (!isConfirmed) return;
      }
      const pegado = pegarLineasALaPlaca(nuevos, detectados);
      setPuntos(pegado.puntos);
      setCalibracion(pegado.calibracion);
      setHistorialPuntos([]);
      setPuntosAjustadosManual(new Set());
      setPuntoActivoId('');
      setMostrarContornos(true);
      setGuardadoStatus('cambios');
      toast[dudoso ? 'warning' : 'success'](
        `${dudoso ? 'El análisis fue dudoso. ' : ''}Puntos importados (CephTrace, solo uso académico). Revise cada uno y guarde.`
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo leer el archivo.');
    }
  };

  // Cambiar imagen de radiografía desde disco
  const handleCambiarImagen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        setImagenUrl(dataUrl);
        setPuntos({});  // Resetear puntos al cambiar radiografía
        // La escala también: la regla de la radiografía vieja no mide la nueva.
        setCalibracion((prev) => ({ distanciaRealMm: prev.distanciaRealMm || 10 }));
        setGuardadoStatus('cambios');
        toast.success('Imagen cargada. Ajuste los puntos anatómicos y guarde.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const persistirTrazado = async (
    nuevosPuntos: PuntosCefalometricosMap,
    nuevaCalibracion: CalibracionRegla = calibracion,
    nuevasNotas: string = informeIA
  ) => {
    setGuardadoStatus('guardando');
    const nuevasMediciones = esFrontal
      ? calcularAnalisisFrontalRicketts(nuevosPuntos, nuevaCalibracion)
      : calcularAnalisisCefalometrico(nuevosPuntos, nuevaCalibracion);
    const actualizado: EstudioCefalometrico = {
      ...estudio,
      imagen_url: imagenUrl,
      puntos: nuevosPuntos,
      calibracion: nuevaCalibracion,
      mediciones: nuevasMediciones,
      notas: nuevasNotas,
      progreso: estudio.progreso ?? 'digitalizacion',
      updated_at: new Date().toISOString(),
    };
    const guardado = await onGuardar(actualizado);
    // La imagen recién elegida ya se subió: de acá en más se usa su ruta.
    if (guardado) setImagenUrl(guardado.imagen_url);
    setGuardadoStatus('guardado');
  };

  // Eliminar todos los puntos del trazado anterior y guardar el estado limpio
  const handleLimpiarTrazado = async () => {
    const { isConfirmed } = await showSwal({
      icon: 'warning',
      title: '¿Eliminar todo el trazado?',
      text: 'Se eliminarán todos los puntos anteriores y la calibración.',
      showCancelButton: true,
      confirmButtonText: 'Eliminar trazado',
      cancelButtonText: 'Cancelar',
    });
    if (!isConfirmed) return;
    const calLimpia: CalibracionRegla = { distanciaRealMm: 10 };
    setPuntos({});
    setAjustandoLineas(false);
    setHistorialPuntos([]);
    setPuntosAjustadosManual(new Set());
    setMetodoDeteccionIA(null);
    setCalibracion(calLimpia);
    setDistanciaInput('10');
    setPuntoActivoId(secuenciaRicketts[0] ?? '');
    try {
      await persistirTrazado({}, calLimpia);
      toast.info('Trazado anterior eliminado y guardado.');
    } catch (error) {
      setGuardadoStatus('cambios');
      toast.error(
        error instanceof Error ? error.message : 'No se pudo guardar la limpieza del trazado.'
      );
    }
  };

  const handleIniciarDigitalizacion = async () => {
    if (!srcImagen) {
      toast.warning('Cargue primero una radiografía para digitalizar.');
      return;
    }
    if (!(await confirmarPerderLineas())) return;
    setCalibracion(sinAjustesDeLineas);
    setAjustandoLineas(false);
    setModoCalibracion(false);
    setModoMoverVista(false);
    setMostrarContornos(true);
    const autoMarcados = imgRef.current
      ? detectarPuntosEnRadiografia(imgRef.current, esFrontal)
      : generarPlantillaWebCeph(imgDimensions.width, imgDimensions.height, esFrontal);
    setPuntos(autoMarcados);
    setPuntosAjustadosManual(new Set());
    setPuntoActivoId('');

    if (!calibracion.puntoA || !calibracion.puntoB) {
      const puntoA = { x: Math.round(imgDimensions.width * 0.85), y: Math.round(imgDimensions.height * 0.14) };
      const puntoB = { x: Math.round(imgDimensions.width * 0.85), y: Math.round(imgDimensions.height * 0.34) };
      const distReal = calibracion.distanciaRealMm || 30;
      const distPx = distanciaPuntos(puntoA, puntoB);
      setCalibracion((prev) => ({
        ...prev,
        puntoA,
        puntoB,
        distanciaRealMm: distReal,
        pixelesPorMm: distPx > 0 ? Number((distPx / distReal).toFixed(2)) : prev.pixelesPorMm,
      }));
      setDistanciaInput(String(distReal));
    }

    setGuardadoStatus('cambios');
    setTabDerecho('analisis');
    toast.success('Cefalometría digitalizada. Arrastre cualquier punto para ajustarlo manualmente.');
  };

  // Autodigitalización asistida por IA híbrida: reemplaza el trazado anterior y guarda automáticamente
  const handleAutodigitalizarIA = async () => {
    if (!srcImagen) {
      toast.warning('Cargue primero una radiografía para digitalizar.');
      return;
    }
    // Re-consultar Supabase por si el dueño cargó la clave en otra pestaña.
    const disponibleServidor = geminiEnServidor || (await consultarGeminiEnServidor());
    if (disponibleServidor && !geminiEnServidor) {
      setGeminiEnServidor(true);
    }

    // Antes de que la placa salga del equipo hay que preguntar.
    let usarGemini = false;
    if (!esFrontal && (disponibleServidor || obtenerGeminiApiKey())) {
      const respuesta = await showSwal({
        icon: 'warning',
        title: '¿Enviar la radiografía a Google?',
        text: 'Gemini necesita recibir una copia de la imagen. Antes de enviarla, la app tapa en negro el borde superior y las esquinas inferiores (donde suele ir el nombre, logo o foto), sin modificar tu radiografía original. Con el detector local la imagen no sale de este equipo.',
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: 'Enviar a Google',
        denyButtonText: 'Usar detector local',
        cancelButtonText: 'Cancelar',
      });
      if (!respuesta.isConfirmed && !respuesta.isDenied) return;
      usarGemini = respuesta.isConfirmed;
    }
    if (!(await confirmarPerderLineas())) return;
    setAjustandoLineas(false);
    setProcesandoIA(true);
    try {
      setModoCalibracion(false);
      setModoMoverVista(false);
      setMostrarContornos(true);
      const res = await detectarPuntosConIA(
        imgRef.current,
        imgDimensions.width,
        imgDimensions.height,
        esFrontal,
        usarGemini
      );
      const finales = !esFrontal
        ? pegarLineasALaPlaca(
            res.puntos,
            ['S', 'N', 'Me', 'Go', 'Ar', 'Co', 'Po'],
            ['Pn', 'Sn', 'UL', 'Em', 'LL', 'Pog_b']
          )
        : { puntos: res.puntos, calibracion: sinAjustesDeLineas(calibracion) };
      setHistorialPuntos([]);
      setPuntosAjustadosManual(new Set());
      setPuntoActivoId('');
      setPuntos(finales.puntos);
      setCalibracion(finales.calibracion);
      setMetodoDeteccionIA(res.metodo);
      try {
        await persistirTrazado(finales.puntos, finales.calibracion);
        if (res.metodo === 'vision-local') {
          toast.warning(`${res.detalle} Trazado guardado.`);
        } else {
          toast.success(`${res.detalle} Trazado guardado automáticamente.`);
        }
      } catch {
        setGuardadoStatus('cambios');
        toast.warning(`${res.detalle} No se pudo guardar automáticamente; presione Guardar Trazado.`);
      }
    } catch {
      toast.error('No se pudo ejecutar la detección IA. Se mantuvo el trazado actual.');
    } finally {
      setProcesandoIA(false);
    }
  };

  const handleGenerarInformeIA = async () => {
    setGenerandoInformeIA(true);
    try {
      const res = await generarInformeClinicoIA(
        mediciones,
        sintesisRicketts,
        calibracion
      );
      setInformeIA(res.texto);
      setGuardadoStatus('cambios');
      toast.success(
        res.metodo === 'gemini'
          ? 'Diagnóstico redactado con Gemini AI. Recuerde guardar el trazado.'
          : 'Diagnóstico clínico generado a partir de las mediciones cefalométricas.'
      );
    } finally {
      setGenerandoInformeIA(false);
    }
  };

  // Guardar estudio
  const handleGuardar = async () => {
    try {
      await persistirTrazado(puntos, calibracion, informeIA);
      toast.success('Trazado cefalométrico guardado con éxito.');
    } catch (error) {
      setGuardadoStatus('cambios');
      toast.error(error instanceof Error ? error.message : 'Error al guardar el trazado.');
    }
  };

  // Restablecer puntos adaptados a la radiografía actual
  const handleRestablecerPuntos = async () => {
    const { isConfirmed } = await showSwal({
      icon: 'warning',
      title: '¿Recolocar plantilla guía?',
      text:
        'Detectará el perfil de esta radiografía y colocará los puntos anatómicos iniciales. Podrá mover S, Na y Me para ajustar todo en bloque o mover punto por punto.',
      showCancelButton: true,
      confirmButtonText: 'Usar plantilla',
      cancelButtonText: 'Cancelar',
    });
    if (!isConfirmed || !(await confirmarPerderLineas())) return;
    setCalibracion(sinAjustesDeLineas);
    setAjustandoLineas(false);
    const sugeridos = imgRef.current
      ? detectarPuntosEnRadiografia(imgRef.current, esFrontal)
      : generarPlantillaWebCeph(imgDimensions.width, imgDimensions.height, esFrontal);
    setPuntos(sugeridos);
    setPuntosAjustadosManual(new Set());
    setGuardadoStatus('cambios');
    toast.info('Plantilla ajustada a la placa. Arrastre manualmente cualquier punto que necesite corregir.');
  };

  const handleAlinearSNaMe = async () => {
    if (esFrontal) return;
    if (!puntos.S || !puntos.N || !puntos.Me) {
      toast.warning('Marque primero S, Na y Me para alinear el resto de los puntos.');
      return;
    }
    if (!(await confirmarPerderLineas())) return;
    setCalibracion(sinAjustesDeLineas);
    const alineados = alinearPlantillaASNaMe(
      puntos,
      imgDimensions.width,
      imgDimensions.height,
      { S: puntos.S, N: puntos.N, Me: puntos.Me }
    );
    setPuntos(alineados);
    setPuntosAjustadosManual(new Set());
    setGuardadoStatus('cambios');
    toast.success('Todos los puntos se alinearon al triángulo S – Na – Me.');
  };

  // Radiografía con el trazado dibujado encima, para el informe impreso.
  const componerImagenTrazado = async (): Promise<string | null> => {
    if (!srcImagen) return null;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = srcImagen;
    await img.decode();
    const ancho = img.naturalWidth;
    const alto = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    // Grosor proporcional al tamaño de la imagen, así se ve igual en papel.
    const k = Math.max(1, ancho / 800);
    if (!esFrontal && mostrarContornos && typeof Path2D !== 'undefined') {
      generarContornosAnatomicosSvg(puntos, calibracion.contornos).forEach((c) => {
        const path = new Path2D(c.d);
        if (c.fill) {
          ctx.fillStyle = c.fill;
          ctx.fill(path);
        }
        ctx.strokeStyle = c.color;
        ctx.lineWidth = (c.grosor || 1.5) * k;
        ctx.stroke(path);
      });
    }
    if (mostrarLineas) {
      catalogoSegmentos.forEach((seg) => {
        const p1 = puntos[seg.de];
        const p2 = puntos[seg.a];
        if (!p1 || !p2) return;
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = (seg.grosor || 1.5) * k;
        ctx.setLineDash(seg.dash ? [4 * k, 4 * k] : []);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      });
    }
    ctx.setLineDash([]);
    ctx.font = `bold ${Math.round(10 * k)}px Arial`;
    catalogoPuntos.forEach((def) => {
      const p = puntos[def.id];
      if (!p) return;
      ctx.fillStyle = def.tipo === 'blando' ? '#22c55e' : '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2 * k;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.8 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillText(def.simbolo, p.x + 6 * k, p.y - 4 * k);
    });
    return canvas.toDataURL('image/jpeg', 0.85);
  };

  const handleImprimir = async () => {
    let imagenTrazado: string | null = null;
    try {
      imagenTrazado = await componerImagenTrazado();
    } catch {
      toast.warning('No se pudo incluir la radiografía en el informe; se imprime solo la tabla.');
    }
    imprimirInformeCefalometrico({
      pacienteNombre,
      pacienteDocumento,
      fecha: estudio.fecha,
      imagenTrazado,
      calibrado: Boolean(calibracion.pixelesPorMm),
      puntosColocados: Object.keys(puntos).length,
      mediciones,
      bolton: calibracion.bolton,
      nance: calibracion.nance,
    });
  };

  const handleVolver = async () => {
    if (guardadoStatus === 'cambios') {
      const { isConfirmed } = await showSwal({
        icon: 'warning',
        title: 'Hay cambios sin guardar',
        text: 'Si sale ahora, se perderán los cambios del trazado.',
        showCancelButton: true,
        confirmButtonText: 'Salir sin guardar',
        cancelButtonText: 'Seguir editando',
      });
      if (!isConfirmed) return;
    }
    onVolver?.();
  };

  // Puntos filtrados según la selección
  const puntosFiltrados = useMemo(() => {
    if (filtroTipoPunto === 'todos') return catalogoPuntos;
    return catalogoPuntos.filter((p) => p.tipo === filtroTipoPunto);
  }, [filtroTipoPunto, catalogoPuntos]);

  return (
    <div
      className={
        ocultarEdicion
          ? 'fixed inset-0 z-50 flex flex-col h-screen w-screen bg-black text-slate-100 overflow-hidden select-none'
          : 'flex flex-col h-[calc(100vh-4.5rem)] bg-slate-950 text-slate-100 overflow-hidden select-none'
      }
    >
      {/* Input oculto para reemplazar la imagen de radiografía */}
      <input
        ref={fileInputImagenRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCambiarImagen}
      />

      {/* Barra superior de herramientas en dos filas limpias (oculta en modo Solo Rayos X) */}
      {!ocultarEdicion && (
        <div className="bg-slate-900 border-b border-slate-800 text-xs">
          {/* Fila 1: Cabecera principal y acciones clínicas */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {onVolver && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleVolver}
                  className="text-slate-300 hover:text-white hover:bg-slate-800 h-8 gap-1.5 px-2.5 flex-shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" /> Volver a Registros
                </Button>
              )}
              <div className="h-4 w-px bg-slate-700 flex-shrink-0" />
              <div className="min-w-0 truncate">
                <span className="font-semibold text-white text-sm">{pacienteNombre}</span>
                <span className="text-slate-400 ml-2">
                  • {estudio.titulo || 'Teleradiografía Lateral'} ({estudio.fecha})
                </span>
              </div>
              {guardadoStatus === 'guardado' ? (
                <Badge className="bg-emerald-950 text-emerald-300 border-emerald-800 gap-1 font-normal py-1 flex-shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Guardado
                </Badge>
              ) : guardadoStatus === 'guardando' ? (
                <Badge className="bg-blue-950 text-blue-300 border-blue-800 animate-pulse font-normal py-1 flex-shrink-0">
                  Guardando...
                </Badge>
              ) : (
                <Badge className="bg-amber-950 text-amber-300 border-amber-800 font-normal py-1 flex-shrink-0">
                  Cambios sin guardar
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                onClick={handleGuardar}
                disabled={guardadoStatus === 'guardando'}
                className="bg-primary hover:bg-primary/90 text-white gap-1.5 h-8 font-medium shadow-md"
              >
                <Save className="w-3.5 h-3.5" /> Guardar Trazado
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={!srcImagen || procesandoIA}
                onClick={handleAutodigitalizarIA}
                className="border-fuchsia-500/70 bg-fuchsia-950/40 text-fuchsia-200 hover:bg-fuchsia-900/60 hover:text-white gap-1.5 h-8 font-medium"
                title="Detectar hitos automáticamente con IA híbrida, reemplazar el trazado anterior y guardar"
              >
                {procesandoIA ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
                )}
                Autodigitalizar IA
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={handleIniciarDigitalizacion}
                className="border-cyan-600/80 bg-cyan-950/50 text-cyan-200 hover:bg-cyan-900/70 hover:text-white gap-1.5 h-8 font-medium"
                title="Iniciar o retomar el trazado cefalométrico guiado"
              >
                <PenLine className="w-3.5 h-3.5" /> Digitalización
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleImprimir}
                className="border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 h-8 gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir Informe
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setOcultarEdicion(true)}
                className="border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-100 h-8 gap-1.5"
                title="Ocultar edición y ver rayos X en pantalla completa"
              >
                <Maximize2 className="w-3.5 h-3.5 text-cyan-300" /> Solo Rayos X
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPanelDerechoAbierto(!panelDerechoAbierto)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 h-8 w-8"
                title={panelDerechoAbierto ? 'Ocultar panel lateral' : 'Mostrar panel lateral'}
              >
                {panelDerechoAbierto ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          {/* Fila 2: Subbarra de capas visuales y gestión de archivo (siempre visible y organizada) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5 bg-slate-950/60 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center gap-1.5">
              {!esFrontal && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setMostrarContornos((v) => !v)}
                  className={`h-7 px-2.5 text-[11px] ${
                    mostrarContornos
                      ? 'border-blue-500/80 bg-blue-950/60 text-blue-200 hover:bg-blue-900/70'
                      : 'border-slate-700 bg-slate-800/80 text-slate-400 hover:bg-slate-700'
                  }`}
                  title="Mostrar u ocultar contornos anatómicos azules estilo WebCeph"
                >
                  Contornos
                </Button>
              )}
              {!esFrontal && (
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={ajustandoLineas}
                  onClick={() => {
                    setAjustandoLineas((v) => !v);
                    setMostrarContornos(true);
                    setModoCalibracion(false);
                    setModoMoverVista(false);
                  }}
                  className={`h-7 px-2.5 text-[11px] ${
                    ajustandoLineas
                      ? 'border-amber-400 bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Corregir a mano las líneas del trazado"
                >
                  {ajustandoLineas ? 'Terminar ajuste' : 'Ajustar líneas'}
                </Button>
              )}
              {ajustandoLineas && (
                <>
                  <select
                    aria-label="Líneas a corregir"
                    value={grupoLineas}
                    onChange={(e) => setGrupoLineas(e.target.value)}
                    className="h-7 rounded-md border border-amber-400 bg-slate-900 px-2 text-[11px] text-white"
                  >
                    {GRUPOS_DE_LINEAS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nombre}
                      </option>
                    ))}
                  </select>
                  {hayLineasAjustadas && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={volverLineasAutomaticas}
                      className="h-7 px-2.5 text-[11px] border-slate-700 bg-slate-800/80 text-slate-200"
                    >
                      Volver a automáticas
                    </Button>
                  )}
                  <span className="text-[11px] text-amber-300" role="status">
                    {lineasEditables.length
                      ? 'Arrastre los círculos amarillos y luego presione Guardar Trazado.'
                      : 'Primero marque los puntos o use Autodigitalizar.'}
                  </span>
                </>
              )}

              <Button
                size="sm"
                variant="outline"
                onClick={() => setMostrarLineas((v) => !v)}
                className={`h-7 px-2.5 text-[11px] ${
                  mostrarLineas
                    ? 'border-emerald-500/80 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70'
                    : 'border-slate-700 bg-slate-800/80 text-slate-400 hover:bg-slate-700'
                }`}
                title="Mostrar u ocultar planos y líneas de medición cefalométrica"
              >
                Planos
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setGuiaVisible((v) => !v)}
                className={`h-7 px-2.5 text-[11px] ${
                  guiaVisible
                    ? 'border-cyan-500/70 bg-cyan-950/50 text-cyan-200 hover:bg-cyan-900/60'
                    : 'border-slate-700 bg-slate-800/80 text-slate-400 hover:bg-slate-700'
                }`}
                title="Mostrar u ocultar asistente de guía Ricketts"
              >
                Guía
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setLupaVisible((v) => !v)}
                className={`h-7 px-2.5 text-[11px] ${
                  lupaVisible
                    ? 'border-cyan-500/70 bg-cyan-950/50 text-cyan-200 hover:bg-cyan-900/60'
                    : 'border-slate-700 bg-slate-800/80 text-slate-400 hover:bg-slate-700'
                }`}
                title="Mostrar u ocultar lupa de precisión"
              >
                Lupa
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {permiteImportarPuntos && !esFrontal && (
                <>
                  <input
                    ref={fileInputPuntosRef}
                    type="file"
                    accept=".json,application/json"
                    aria-label="Archivo de puntos"
                    className="hidden"
                    onChange={handleImportarPuntos}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputPuntosRef.current?.click()}
                    className="border-slate-700 bg-slate-800/70 text-slate-200 hover:text-white hover:bg-slate-700 h-7 px-2.5 text-[11px]"
                    title="Cargar el archivo .puntos.json generado en esta computadora (uso académico)"
                  >
                    Importar puntos
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputImagenRef.current?.click()}
                className="border-slate-700 bg-slate-800/70 text-slate-200 hover:text-white hover:bg-slate-700 h-7 px-2.5 text-[11px] gap-1.5"
                title="Cargar nueva radiografía (reemplaza la actual)"
              >
                <Upload className="w-3.5 h-3.5" /> Cambiar imagen
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleLimpiarTrazado}
                className="border-amber-600/60 bg-amber-950/40 text-amber-300 hover:text-amber-200 hover:bg-amber-900/50 h-7 px-2.5 text-[11px] gap-1.5"
                title="Eliminar todos los puntos del trazado anterior"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Limpiar trazado
              </Button>

              {onEliminar && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onEliminar}
                  className="border-red-700/60 bg-red-950/30 text-red-300 hover:text-red-200 hover:bg-red-900/50 h-7 px-2.5 text-[11px] gap-1.5"
                  title="Eliminar este registro cefalométrico permanentemente"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Eliminar registro
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Área central dividida: Lienzo (izq) y Panel de Herramientas (der) */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* LIENZO DE TRABAJO (VISOR DE RADIOGRAFÍA) */}
        {/* Lienzo de dibujo: se maneja con el mouse por definición (colocar y
            arrastrar puntos); no tiene equivalente de teclado. */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div
          ref={containerRef}
          onMouseDown={handlePanStart}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`flex-1 bg-black relative overflow-hidden ${
            isPanning ? 'cursor-grabbing' : modoMoverVista ? 'cursor-grab' : 'cursor-crosshair'
          }`}
        >
          {/* Barra flotante mínima en modo Solo Rayos X para restaurar controles */}
          {ocultarEdicion && (
            <div className="absolute top-3 right-3 z-50 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-lg border border-slate-700 shadow-2xl">
              {!esFrontal && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setMostrarContornos((v) => !v)}
                  className={`h-7 px-2.5 text-[11px] ${
                    mostrarContornos
                      ? 'border-blue-500/80 bg-blue-950/60 text-blue-200'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  Contornos
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setMostrarLineas((v) => !v)}
                className={`h-7 px-2.5 text-[11px] ${
                  mostrarLineas
                    ? 'border-emerald-500/80 bg-emerald-950/60 text-emerald-200'
                    : 'border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                Planos
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.2).toFixed(2))))}
                className="h-7 w-7 text-slate-200 hover:bg-slate-800"
                title="Alejar (Zoom Out)"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
              <span className="px-1 text-[11px] font-medium text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.2).toFixed(2))))}
                className="h-7 w-7 text-slate-200 hover:bg-slate-800"
                title="Acercar (Zoom In)"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                onClick={() => setOcultarEdicion(false)}
                className="h-7 px-2.5 text-[11px] bg-primary hover:bg-primary/90 text-white gap-1.5 font-medium"
                title="Mostrar edición (Esc)"
              >
                <Minimize2 className="w-3.5 h-3.5" /> Mostrar edición
              </Button>
            </div>
          )}

          {/* Controles flotantes sobre el visor (ocultos en modo Solo Rayos X) */}
          {!ocultarEdicion && (
          <div className="absolute top-4 left-4 z-30 flex flex-col gap-1.5 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-lg border border-slate-700 shadow-xl">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setZoom((z) => Math.min(3.5, z + 0.2))}
              className="h-7 w-7 text-slate-200 hover:bg-slate-800 hover:text-white"
              title="Acercar (Zoom In)"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setZoom((z) => Math.max(0.4, z - 0.2))}
              className="h-7 w-7 text-slate-200 hover:bg-slate-800 hover:text-white"
              title="Alejar (Zoom Out)"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setZoom(1);
                if (scrollContainerRef.current) {
                  scrollContainerRef.current.scrollLeft = 0;
                  scrollContainerRef.current.scrollTop = 0;
                }
              }}
              className="h-7 w-7 text-slate-200 hover:bg-slate-800 hover:text-white text-[10px] font-bold"
              title="Restablecer vista 100% y posición"
            >
              1:1
            </Button>
            <span className="px-0.5 text-center text-[9px] font-medium text-slate-400" title="Use Ctrl + rueda del mouse para acercar o alejar">
              {Math.round(zoom * 100)}%
            </span>
            {!guiaVisible && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setGuiaVisible(true)}
                className="h-7 w-7 text-cyan-300 hover:bg-slate-800 hover:text-white text-[10px] font-bold"
                title="Mostrar guía de marcado"
                aria-label="Mostrar guía de marcado"
              >
                ?
              </Button>
            )}
            <div className="h-px bg-slate-700 my-0.5" />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMostrarLineas(!mostrarLineas)}
              className={`h-7 w-7 ${mostrarLineas ? 'text-blue-400' : 'text-slate-500'} hover:bg-slate-800`}
              title="Alternar planos cefalométricos"
            >
              <Eye className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLupaVisible((v) => !v)}
              className={`h-7 w-7 ${lupaVisible ? 'text-cyan-400' : 'text-slate-500'} hover:bg-slate-800`}
              title="Mostrar u ocultar lupa de precisión"
            >
              <Search className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMostrarEtiquetas(!mostrarEtiquetas)}
              className={`h-7 w-7 ${mostrarEtiquetas ? 'text-emerald-400' : 'text-slate-500'} hover:bg-slate-800 text-[10px] font-bold`}
              title="Alternar nombres de puntos"
            >
              ABC
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={historialPuntos.length === 0}
              onClick={deshacerUltimoPunto}
              className="h-7 w-7 text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-30"
              title="Deshacer último punto (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setModoMoverVista((m) => !m)}
              className={`h-7 w-7 ${modoMoverVista ? 'bg-primary text-white' : 'text-slate-200 hover:bg-slate-800 hover:text-white'}`}
              title={modoMoverVista ? 'Volver al modo marcar/editar puntos' : 'Mover vista (arrastrar radiografía)'}
            >
              <Hand className="w-3.5 h-3.5" />
            </Button>
            <div className="h-px bg-slate-700 my-0.5" />
            {/* Cruceta direccional para mover la radiografía con precisión */}
            <div className="grid grid-cols-3 gap-0.5 w-[54px] mx-auto">
              <div />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => desplazarScroll(0, -80)}
                className="h-4 w-4 p-0 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="Subir vista"
                aria-label="Subir vista"
              >
                <ArrowUp className="w-3 h-3" />
              </Button>
              <div />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => desplazarScroll(-80, 0)}
                className="h-4 w-4 p-0 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="Mover a la izquierda"
                aria-label="Mover a la izquierda"
              >
                <ArrowLeft className="w-3 h-3" />
              </Button>
              <div />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => desplazarScroll(80, 0)}
                className="h-4 w-4 p-0 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="Mover a la derecha"
                aria-label="Mover a la derecha"
              >
                <ArrowRight className="w-3 h-3" />
              </Button>
              <div />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => desplazarScroll(0, 80)}
                className="h-4 w-4 p-0 text-slate-300 hover:bg-slate-800 hover:text-white"
                title="Bajar vista"
                aria-label="Bajar vista"
              >
                <ArrowDown className="w-3 h-3" />
              </Button>
              <div />
            </div>
          </div>
          )}

          {/* Cartel del punto bajo el mouse */}
          {hoverPunto && !arrastrandoPuntoId && (() => {
            const def = catalogoPuntos.find((p) => p.id === hoverPunto.id);
            if (!def) return null;
            const ancho = containerRef.current?.clientWidth ?? 0;
            const izquierda = hoverPunto.x + 290 > ancho ? hoverPunto.x - 284 : hoverPunto.x + 14;
            return (
              <div
                className="pointer-events-none absolute z-40 w-[270px] rounded-lg border border-slate-600 bg-slate-900/95 px-3 py-2 text-xs shadow-2xl"
                style={{ left: izquierda, top: hoverPunto.y + 14 }}
              >
                <p className="font-bold text-white">
                  <span style={{ color: def.color }}>●</span> {def.simbolo}
                  <span className="font-normal text-slate-300"> · {def.nombre}</span>
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{def.descripcion}</p>
                <p className="mt-1 text-[10px] text-slate-500">Arrastre para moverlo · clic derecho para borrarlo</p>
              </div>
            );
          })()}

          {/* Asistente: qué punto toca, qué es y dónde buscarlo */}
          {!ocultarEdicion && !modoCalibracion && srcImagen && guiaVisible && !ajustandoLineas && (() => {
            const def = catalogoPuntos.find((p) => p.id === puntoActivoId);
            const hechos = secuencia.filter((id) => puntos[id]).length;
            const posicion = def ? secuencia.indexOf(def.id) : -1;
            const irA = (paso: number) => {
              if (posicion < 0) return;
              const n = secuencia.length;
              setPuntoActivoId(secuencia[(posicion + paso + n) % n]);
            };
            return (
              <div
                ref={guiaRef}
                className={`absolute z-30 w-[min(640px,calc(100%-6rem))] rounded-xl border border-cyan-500/40 bg-slate-900/95 px-4 py-2.5 text-xs shadow-2xl backdrop-blur ${moviendoGuia ? 'cursor-grabbing' : ''}`}
                style={
                  guiaPosicion
                    ? { left: guiaPosicion.x, top: guiaPosicion.y }
                    : { left: '50%', top: '0.75rem', transform: 'translateX(-50%)' }
                }
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <button
                      type="button"
                      onMouseDown={handleInicioMovimientoGuia}
                      className="flex h-6 w-6 flex-shrink-0 cursor-grab items-center justify-center rounded text-cyan-300 hover:bg-slate-800 hover:text-white active:cursor-grabbing"
                      title="Arrastre para mover la guía y despejar la radiografía"
                      aria-label="Mover guía"
                    >
                      <Move className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-semibold text-cyan-300">
                      {guiaRicketts ? 'Guía Ricketts' : 'Todos los puntos'} · {hechos} de {secuencia.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px] text-slate-300 hover:bg-slate-800"
                      onClick={() => irA(-1)} disabled={!def}>
                      Anterior
                    </Button>
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px] text-slate-300 hover:bg-slate-800"
                      onClick={() => setPuntoActivoId(siguienteSinMarcar(puntoActivoId, puntos))} disabled={!def}>
                      Saltar
                    </Button>
                    <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px] text-slate-400 hover:bg-slate-800"
                      onClick={() => {
                        setGuiaRicketts((g) => !g);
                        setPuntoActivoId('');
                      }}
                      title="Cambiar entre los puntos de Ricketts y todos los puntos">
                      {guiaRicketts ? 'Ver todos' : 'Solo Ricketts'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-white"
                      onClick={() => setGuiaVisible(false)}
                      title="Ocultar la guía para ver y marcar la radiografía"
                    >
                      Ocultar
                    </Button>
                  </div>
                </div>
                {def ? (
                  <p className="mt-1 text-slate-200">
                    Marque <span className="font-bold text-white">{def.simbolo}</span>
                    <span className="text-slate-400"> · {def.nombre}</span>
                    <span className="block text-[11px] text-slate-400">{def.descripcion}</span>
                  </p>
                ) : hechos < secuencia.length ? (
                  <button type="button" className="mt-1 text-cyan-300 underline"
                    onClick={() => setPuntoActivoId(siguienteSinMarcar(null, puntos))}>
                    Seguir marcando los puntos que faltan
                  </button>
                ) : (
                  <p className="mt-1 text-emerald-300">
                    {!esFrontal && anclarSNaMe
                      ? 'Listo. Arrastrar S, Na o Me ajusta todo el trazado en bloque; los demás puntos se editan uno a uno.'
                      : 'Listo. Para corregir un punto, arrástrelo o elíjalo en la pestaña Puntos.'}
                  </p>
                )}
              </div>
            );
          })()}

          {/* Banner de Calibración activa */}
          {modoCalibracion && (
            <div className="absolute top-4 z-30 bg-amber-500 text-slate-950 px-4 py-2 rounded-full font-bold text-xs shadow-2xl flex items-center gap-2 animate-bounce">
              <Ruler className="w-4 h-4" />
              {pasoCalibracion === 1
                ? 'Paso 1: Haga clic en el inicio de la regla milimetrada'
                : 'Paso 2: Haga clic en la marca de los 10mm o 20mm'}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setModoCalibracion(false)}
                className="h-5 px-1.5 text-xs text-slate-950 hover:bg-amber-600 rounded"
              >
                Cancelar
              </Button>
            </div>
          )}

          {/* Lupa de precisión flotante mientras se arrastra un punto */}
          {arrastrandoPuntoId && puntoArrastrePos && (
            <div className="absolute bottom-4 left-4 z-30 bg-slate-900/90 border border-primary p-2 rounded-lg shadow-2xl flex items-center gap-3">
              <div className="text-xs">
                <span className="font-bold text-primary text-sm">
                  {catalogoPuntos.find((p) => p.id === arrastrandoPuntoId)?.simbolo || arrastrandoPuntoId}
                </span>
                <p className="text-[11px] text-slate-300">
                  X: {puntoArrastrePos.x}px | Y: {puntoArrastrePos.y}px
                </p>
              </div>
            </div>
          )}

          {/* CONTENEDOR CON SCROLL BIDIRECCIONAL Y ZOOM */}
          <div
            ref={scrollContainerRef}
            className="w-full h-full overflow-auto flex"
          >
            <div className={ocultarEdicion ? 'm-auto p-2 flex-shrink-0' : 'm-auto p-6 flex-shrink-0'}>
              <div
                style={
                  srcImagen
                    ? (() => {
                        const baseW = ocultarEdicion
                          ? typeof window !== 'undefined'
                            ? Math.max(
                                320,
                                Math.min(
                                  window.innerWidth - 32,
                                  Math.round(
                                    (window.innerHeight - 32) *
                                      (imgDimensions.width / Math.max(imgDimensions.height, 1))
                                  )
                                )
                              )
                            : Math.min(imgDimensions.width, 1200)
                          : Math.min(imgDimensions.width, 850);
                        return {
                          width: Math.round(baseW * zoom),
                          height: Math.round(
                            baseW *
                              (imgDimensions.height / Math.max(imgDimensions.width, 1)) *
                              zoom
                          ),
                        };
                      })()
                    : undefined
                }
                className="relative inline-block"
              >
                {/* Imagen Radiográfica con filtros CSS en tiempo real */}
                {!srcImagen && (
                  <div className="w-[600px] max-w-full h-[400px] flex items-center justify-center text-slate-400 text-sm">
                    {errorImagen
                      ? 'No se pudo abrir la radiografía. Revise la conexión.'
                      : imagenUrl
                      ? 'Cargando radiografía…'
                      : 'Este registro todavía no tiene radiografía: use «Cambiar imagen» para cargarla.'}
                  </div>
                )}
                <img
                  ref={imgRef}
                  src={srcImagen || undefined}
                  crossOrigin="anonymous"
                  alt={esFrontal ? 'Radiografía frontal (PA)' : 'Teleradiografía lateral de cráneo'}
                  onLoad={handleImageLoad}
                  style={{
                    filter: `brightness(${brillo}%) contrast(${contraste}%) ${
                      invertirColor ? 'invert(100%)' : ''
                    }`,
                    width: '100%',
                    height: '100%',
                    display: srcImagen ? 'block' : 'none',
                    userSelect: 'none',
                    pointerEvents: 'none',
                  }}
                  className="rounded shadow-2xl"
                />

            {/* Capa SVG sobrepuesta para trazar líneas y puntos anatómicos */}
            <svg
              viewBox={`0 0 ${imgDimensions.width} ${imgDimensions.height}`}
              className="absolute inset-0 w-full h-full cursor-crosshair"
              style={{ overflow: 'visible', pointerEvents: 'all' }}
              onMouseDown={(e) => {
                // Solo el botón izquierdo coloca puntos (salvo modo mano o Shift+arrastre).
                if (e.button === 0 && !e.shiftKey && !modoMoverVista) handleCanvasClick(e);
              }}
            >
              {/* Superficie de captura: responde al primer clic sobre cualquier
                  parte de la radiografía, aun sin puntos. */}
              <rect
                x="0"
                y="0"
                width={imgDimensions.width}
                height={imgDimensions.height}
                fill="#000000"
                fillOpacity="0.001"
                pointerEvents="all"
              />

              {/* Contornos Anatómicos Curvos estilo WebCeph */}
              {contornosAnatomicos.map((c) => (
                <path
                  key={c.id}
                  d={c.d}
                  fill={c.fill || 'none'}
                  stroke={c.color}
                  strokeWidth={c.grosor || 1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.92}
                  style={{ pointerEvents: 'none' }}
                />
              ))}

              {/* Líneas y Planos Cefalométricos */}
              {mostrarLineas &&
                catalogoSegmentos.map((seg) => {
                  const p1 = puntos[seg.de];
                  const p2 = puntos[seg.a];
                  if (!p1 || !p2) return null;

                  return (
                    <line
                      key={seg.id}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={seg.color}
                      strokeWidth={seg.grosor || 1.5}
                      strokeDasharray={seg.dash ? '4,4' : undefined}
                      opacity={0.85}
                    >
                      <title>{seg.etiqueta ?? `${seg.de} – ${seg.a}`}</title>
                    </line>
                  );
                })}

              {/* Regla de Calibración Roja interactiva estilo WebCeph */}
              {calibracion.puntoA && calibracion.puntoB && (() => {
                const pA = calibracion.puntoA;
                const pB = calibracion.puntoB;
                const dx = pB.x - pA.x;
                const dy = pB.y - pA.y;
                const len = Math.sqrt(dx * dx + dy * dy) || 1;
                const nx = -dy / len;
                const ny = dx / len;
                const ticks = [0.2, 0.4, 0.6, 0.8];
                return (
                  <g style={{ pointerEvents: 'all' }}>
                    <line
                      x1={pA.x}
                      y1={pA.y}
                      x2={pB.x}
                      y2={pB.y}
                      stroke="#ef4444"
                      strokeWidth="3"
                    />
                    {ticks.map((t) => {
                      const tx = pA.x + dx * t;
                      const ty = pA.y + dy * t;
                      return (
                        <line
                          key={t}
                          x1={tx}
                          y1={ty}
                          x2={tx + nx * 6}
                          y2={ty + ny * 6}
                          stroke="#ef4444"
                          strokeWidth="1.5"
                        />
                      );
                    })}
                    {(['A', 'B'] as const).map((ext) => {
                      const pt = ext === 'A' ? pA : pB;
                      return (
                        <circle
                          key={ext}
                          cx={pt.x}
                          cy={pt.y}
                          r="7"
                          fill="#ef4444"
                          stroke="#ffffff"
                          strokeWidth="2"
                          className="cursor-grab active:cursor-grabbing"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setArrastrandoRegla(ext);
                          }}
                        >
                          <title>Arrastre el extremo de la regla ({calibracion.distanciaRealMm} mm)</title>
                        </circle>
                      );
                    })}
                    <text
                      x={(pA.x + pB.x) / 2 + nx * 16}
                      y={(pA.y + pB.y) / 2 + ny * 16}
                      fill="#fca5a5"
                      fontSize="11"
                      fontWeight="bold"
                      textAnchor="middle"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)', userSelect: 'none' }}
                    >
                      {calibracion.distanciaRealMm} mm
                      {calibracion.pixelesPorMm ? ` (${calibracion.pixelesPorMm} px/mm)` : ''}
                    </text>
                  </g>
                );
              })()}

              {/* Lectura visual del ángulo incisivo sobre el trazado */}
              {mostrarLineas && !esFrontal && puntos['U1I'] && puntos['L1I'] && (() => {
                const interinc = mediciones.find((m) => m.sigla === 'Interincisivo');
                const u1pp = mediciones.find((m) => m.sigla === '1-Plano Maxilar');
                const l1pm = mediciones.find((m) => m.sigla === '1 Plano Mandib.');
                if (!interinc && !u1pp && !l1pm) return null;
                const pU = puntos['U1I'];
                return (
                  <g style={{ pointerEvents: 'none' }}>
                    {interinc && (
                      <text
                        x={pU.x + 22}
                        y={pU.y - 6}
                        fill="#38bdf8"
                        fontSize="10"
                        fontWeight="bold"
                        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)', userSelect: 'none' }}
                      >
                        ∠ Interinc: {interinc.valor}°
                      </text>
                    )}
                    {u1pp && (
                      <text
                        x={pU.x + 22}
                        y={pU.y + 6}
                        fill="#a7f3d0"
                        fontSize="9"
                        fontWeight="bold"
                        style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)', userSelect: 'none' }}
                      >
                        1-PP: {u1pp.valor}°{l1pm ? ` · 1-PM: ${l1pm.valor}°` : ''}
                      </text>
                    )}
                  </g>
                );
              })()}

              {/* Puntos Cefalométricos Interactivos (estilo WebCeph: rojo óseo/dental, verde tejido blando, etiqueta amarilla) */}
              {catalogoPuntos.map((def) => {
                const pos = puntos[def.id];
                if (!pos) return null;

                const esActivo = puntoActivoId === def.id;
                const color = def.tipo === 'blando' ? '#22c55e' : '#ef4444';

                return (
                  <g
                    key={def.id}
                    onMouseDown={(e) => handlePointMouseDown(def.id, e)}
                    onClick={(e) => e.stopPropagation()}
                    onMouseEnter={(e) => mostrarCartel(def.id, e)}
                    onMouseLeave={() => setHoverPunto(null)}
                    onContextMenu={(e) => {
                      // Clic derecho: eliminar el punto
                      e.preventDefault();
                      e.stopPropagation();
                      handleEliminarPunto(def.id);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                    style={{
                      pointerEvents: ajustandoLineas ? 'none' : 'all',
                      opacity: ajustandoLineas ? 0.25 : 1,
                    }}
                  >
                    {/* Anillo de punto activo o seleccionado */}
                    {esActivo && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r="9"
                        fill="none"
                        stroke="#facc15"
                        strokeWidth="1.8"
                        className="animate-ping opacity-75"
                      />
                    )}

                    {/* Punto principal con borde */}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={esActivo ? '5' : '3.6'}
                      fill={color}
                      stroke="#0f172a"
                      strokeWidth="1"
                    />

                    {/* Nombre del punto */}
                    {mostrarEtiquetas && (
                      <text
                        x={pos.x + 6}
                        y={pos.y - 4}
                        fill="#facc15"
                        fontSize="10"
                        fontWeight="bold"
                        style={{
                          textShadow: '0 1px 3px rgba(0,0,0,0.95), 0 0 2px #000000',
                          userSelect: 'none',
                        }}
                      >
                        {def.simbolo}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Puntitos de las líneas editables (por encima de todo) */}
              {ajustandoLineas &&
                lineasEditables.map((c) =>
                  indicesArrastrables(c).map((indice) => (
                    <circle
                      key={`${c.id}-${indice}`}
                      data-nodo={`${c.id}:${indice}`}
                      cx={c.nodos![indice].x}
                      cy={c.nodos![indice].y}
                      r={5 / Math.sqrt(zoom)}
                      fill="#facc15"
                      fillOpacity={0.55}
                      stroke="#facc15"
                      strokeWidth={1.2 / Math.sqrt(zoom)}
                      className="cursor-grab active:cursor-grabbing"
                      onMouseDown={(e) => {
                        if (e.button !== 0 || e.shiftKey || modoMoverVista) return;
                        e.stopPropagation();
                        setNodoArrastrado({ id: c.id, indice });
                      }}
                    />
                  ))
                )}
            </svg>
              </div>
            </div>
          </div>
        </div>

        {/* PANEL LATERAL DERECHO ESTILO WEBCEPH */}
        {panelDerechoAbierto && !ocultarEdicion && (
          <div className="w-80 lg:w-96 bg-slate-900 border-l border-slate-800 flex flex-col h-full shadow-2xl z-20">
            {/* Selector de Pestañas del Panel */}
            <div className="flex border-b border-slate-800 text-xs font-semibold">
              <button
                onClick={() => setTabDerecho('herramientas')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${
                  tabDerecho === 'herramientas'
                    ? 'border-primary text-primary bg-slate-800/40'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Herramientas
              </button>
              <button
                onClick={() => setTabDerecho('puntos')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${
                  tabDerecho === 'puntos'
                    ? 'border-primary text-primary bg-slate-800/40'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Puntos ({Object.keys(puntos).length})
              </button>
              <button
                onClick={() => setTabDerecho('analisis')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${
                  tabDerecho === 'analisis'
                    ? 'border-primary text-primary bg-slate-800/40'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Diagnóstico ({mediciones.length})
              </button>
              <button
                onClick={() => setTabDerecho('modelos')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${
                  tabDerecho === 'modelos'
                    ? 'border-primary text-primary bg-slate-800/40'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                UAP / Modelos
              </button>
            </div>

            {/* CONTENIDO DEL PANEL */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
              {/* TAB 1: HERRAMIENTAS Y AJUSTES DE IMAGEN */}
              {tabDerecho === 'herramientas' && (
                <>
                  {/* Botones superiores estilo WebCeph */}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setModoMoverVista(false);
                        toast.info('Arrastre cualquier punto directamente sobre la imagen para modificarlo.');
                      }}
                      className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 gap-1.5 h-9"
                    >
                      <Move className="w-3.5 h-3.5 text-blue-400" /> Modificar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!srcImagen}
                      onClick={handleRestablecerPuntos}
                      className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 gap-1.5 h-9"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" /> Plantilla guía
                    </Button>
                  </div>

                  {/* Módulo de IA Híbrida (Gemini Vision + Visión Local) */}
                  <div className="bg-slate-800/60 p-3 rounded-xl border border-fuchsia-500/30 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-fuchsia-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" /> Inteligencia Artificial
                      </span>
                      {metodoDeteccionIA && (
                        <Badge
                          variant="outline"
                          className="text-[10px] border-fuchsia-500/40 text-fuchsia-200 bg-fuchsia-950/40"
                        >
                          {metodoDeteccionIA === 'gemini-vision' ? 'Gemini Vision' : 'Visión Local'}
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!srcImagen || procesandoIA}
                      onClick={handleAutodigitalizarIA}
                      className="w-full h-8 text-[11px] border-fuchsia-500/50 bg-fuchsia-950/40 hover:bg-fuchsia-900/60 text-fuchsia-100 gap-1.5"
                    >
                      {procesandoIA ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      Autodigitalizar con IA
                    </Button>
                    {geminiEnServidor && (
                      <p className="text-[10px] text-emerald-300/90">
                        Clave compartida activa (Supabase)
                      </p>
                    )}
                    {permiteImportarPuntos && !geminiEnServidor && geminiKeyInput.trim() && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={guardandoClaveServidor}
                        onClick={() => handleGuardarClaveEnSupabase(geminiKeyInput)}
                        className="w-full h-7 text-[10px] border-emerald-500/50 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-200 gap-1"
                      >
                        {guardandoClaveServidor && <Loader2 className="w-3 h-3 animate-spin" />}
                        Subir mi clave a Supabase (para todos)
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMostrarConfigIA((v) => !v)}
                      className="text-[10px] text-slate-400 hover:text-fuchsia-200 flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      {mostrarConfigIA
                        ? 'Ocultar clave local'
                        : geminiEnServidor
                          ? 'Clave local de respaldo (opcional)'
                          : 'Configurar clave Gemini local (opcional)'}
                    </button>
                    {mostrarConfigIA && (
                      <div className="space-y-1.5 pt-1 border-t border-slate-700/60">
                        <Input
                          type="password"
                          placeholder="AIza... (API Key de Google AI Studio)"
                          value={geminiKeyInput}
                          onChange={(e) => setGeminiKeyInput(e.target.value)}
                          className="h-7 bg-slate-900 border-slate-700 text-[11px]"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              guardarGeminiApiKey(geminiKeyInput);
                              toast.success(
                                geminiKeyInput.trim()
                                  ? 'Clave de Gemini guardada localmente en este navegador.'
                                  : 'Clave de Gemini eliminada.'
                              );
                            }}
                            className="h-6 px-2 text-[10px] border-slate-600 bg-slate-900 text-slate-200"
                          >
                            Guardar local
                          </Button>
                          {permiteImportarPuntos && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={guardandoClaveServidor || !geminiKeyInput.trim()}
                              onClick={() => handleGuardarClaveEnSupabase(geminiKeyInput)}
                              className="h-6 px-2 text-[10px] border-emerald-600/60 bg-emerald-950/60 text-emerald-200"
                            >
                              {guardandoClaveServidor ? 'Subiendo…' : 'Guardar en Supabase'}
                            </Button>
                          )}
                          <span className="text-[10px] text-slate-500 self-center">
                            Sin clave usa detector local.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {!esFrontal && (
                    <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/70 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="anclar-sname" className="text-[11px] font-semibold text-slate-200 cursor-pointer">
                          Mover en bloque desde S / Na / Me
                        </Label>
                        <Switch
                          id="anclar-sname"
                          checked={anclarSNaMe}
                          onCheckedChange={setAnclarSNaMe}
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!puntos.S || !puntos.N || !puntos.Me}
                        onClick={handleAlinearSNaMe}
                        className="w-full h-8 text-[11px] border-cyan-500/40 bg-cyan-950/30 hover:bg-cyan-900/40 text-cyan-200"
                      >
                        Alinear todo a S-Na-Me
                      </Button>
                      <p className="text-[10px] text-slate-400 leading-snug">
                        Ubique S, Na y Me en la placa y todo el trazado se reacomoda proporcionalmente; luego retoque solo los puntos necesarios.
                      </p>
                    </div>
                  )}

                  {/* Sección Calibración Milimétrica */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70 space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <Ruler className="w-4 h-4 text-amber-400" /> Calibración de Escala (mm)
                      </Label>
                      {calibracion.pixelesPorMm ? (
                        <Badge variant="outline" className="bg-emerald-950 text-emerald-400 border-emerald-800 text-[10px]">
                          Calibrado
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-800 text-slate-400 border-slate-700 text-[10px]">
                          Sin calibrar
                        </Badge>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400">
                      Marque 2 puntos en la regla radiográfica milimetrada para calibrar la escala real.
                    </p>

                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        value={distanciaInput}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setDistanciaInput(raw);
                          const val = Number(raw);
                          if (val > 0) {
                            setCalibracion((prev) => {
                              const distPx =
                                prev.puntoA && prev.puntoB ? distanciaPuntos(prev.puntoA, prev.puntoB) : 0;
                              return {
                                ...prev,
                                distanciaRealMm: val,
                                pixelesPorMm:
                                  distPx >= 5 ? Number((distPx / val).toFixed(2)) : prev.pixelesPorMm,
                              };
                            });
                            setGuardadoStatus('cambios');
                          }
                        }}
                        onBlur={() => {
                          const val = Number(distanciaInput);
                          const corregido = val > 0 ? val : 10;
                          setDistanciaInput(String(corregido));
                          setCalibracion((prev) => {
                            const distPx =
                              prev.puntoA && prev.puntoB ? distanciaPuntos(prev.puntoA, prev.puntoB) : 0;
                            return {
                              ...prev,
                              distanciaRealMm: corregido,
                              pixelesPorMm:
                                distPx >= 5 ? Number((distPx / corregido).toFixed(2)) : prev.pixelesPorMm,
                            };
                          });
                        }}
                        className="h-8 bg-slate-900 border-slate-700 text-xs w-24 text-center font-bold"
                      />
                      <span className="text-slate-400 text-xs">mm</span>

                      <Button
                        size="sm"
                        disabled={!srcImagen}
                        onClick={() => {
                          setModoCalibracion(true);
                          setPasoCalibracion(1);
                          toast.info('Haga clic en el inicio de la regla milimetrada en la radiografía.');
                        }}
                        className="flex-1 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold h-8 text-xs"
                      >
                        {modoCalibracion ? 'Calibrando...' : 'Calibrar Regla'}
                      </Button>
                    </div>

                    {calibracion.pixelesPorMm && (
                      <p className="text-[10px] text-emerald-400">
                        1 mm = {calibracion.pixelesPorMm} px (Escala 1:{calibracion.pixelesPorMm.toFixed(1)})
                      </p>
                    )}
                  </div>

                  {/* Filtros de Imagen (Brillo y Contraste) */}
                  <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/70 space-y-4">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-slate-200">Ajustes de Imagen</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setBrillo(100);
                          setContraste(100);
                          setInvertirColor(false);
                        }}
                        className="h-5 px-1.5 text-[10px] text-slate-400 hover:text-white"
                      >
                        Reiniciar
                      </Button>
                    </div>

                    {/* Slider de Brillo */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-300">
                        <span>Brillo</span>
                        <span className="font-mono text-primary">{brillo}%</span>
                      </div>
                      <Slider
                        value={[brillo]}
                        min={30}
                        max={180}
                        step={1}
                        onValueChange={(vals) => setBrillo(vals[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Slider de Contraste */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-300">
                        <span>Contraste</span>
                        <span className="font-mono text-primary">{contraste}%</span>
                      </div>
                      <Slider
                        value={[contraste]}
                        min={40}
                        max={200}
                        step={1}
                        onValueChange={(vals) => setContraste(vals[0])}
                        className="py-1"
                      />
                    </div>

                    {/* Modo Rayos X Negativo / Invertido */}
                    <div className="flex items-center justify-between pt-1">
                      <Label className="text-[11px] text-slate-300 cursor-pointer" htmlFor="inv-switch">
                        Invertir Negativo (Rayos X)
                      </Label>
                      <Switch
                        id="inv-switch"
                        checked={invertirColor}
                        onCheckedChange={setInvertirColor}
                      />
                    </div>
                  </div>

                  {/* Resumen Rápido Diagnóstico */}
                  {!esFrontal && (
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-700/50 space-y-2">
                    <span className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                      <FileCheck className="w-3.5 h-3.5 text-primary" /> Diagnóstico Esquelético Principal
                    </span>
                    {(() => {
                      const anb = mediciones.find((m) => m.sigla === 'ANB');
                      const fma = mediciones.find((m) => m.sigla === 'FMA');
                      const faltanAnb = ['S', 'N', 'A', 'B'].filter((id) => !puntos[id]);
                      const faltanFma = ['Po', 'Or', 'Go', 'Me'].filter((id) => !puntos[id]);
                      return (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400">Patrón Sagital:</span>
                            <Badge
                              className="bg-blue-900/60 text-blue-200 border-blue-700"
                              title={anb ? undefined : `Marque: ${faltanAnb.join(', ')}`}
                            >
                              {anb?.interpretacion ?? `Faltan: ${faltanAnb.join(', ')}`}
                            </Badge>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400">Patrón Vertical:</span>
                            <Badge
                              className="bg-purple-900/60 text-purple-200 border-purple-700"
                              title={fma ? undefined : `Marque: ${faltanFma.join(', ')}`}
                            >
                              {fma?.interpretacion ?? `Faltan: ${faltanFma.join(', ')}`}
                            </Badge>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  )}
                </>
              )}

              {/* TAB 2: TABLA Y SELECCIÓN DE PUNTOS */}
              {tabDerecho === 'puntos' && (
                <div className="space-y-3">
                  {/* Filtro por categoría */}
                  <div className="flex gap-1 bg-slate-800 p-1 rounded-lg">
                    {(esFrontal ? (['todos', 'esqueletico', 'dental'] as const) : (['todos', 'esqueletico', 'dental', 'blando'] as const)).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setFiltroTipoPunto(cat)}
                        className={`flex-1 py-1 rounded text-[10px] capitalize transition-colors ${
                          filtroTipoPunto === cat
                            ? 'bg-primary text-white font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Lista de puntos */}
                  <div className="space-y-1 max-h-[550px] overflow-y-auto pr-1">
                    {puntosFiltrados.map((def) => {
                      const pos = puntos[def.id];
                      const esActivo = puntoActivoId === def.id;

                      return (
                        <div
                          key={def.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setPuntoActivoId(def.id);
                            if (pos) setCursorImgPos(pos);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') setPuntoActivoId(def.id);
                          }}
                          className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                            esActivo
                              ? 'bg-primary/20 border-primary shadow-sm'
                              : 'bg-slate-800/50 border-slate-700/50 hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-3.5 h-3.5 rounded-full border border-white/50 flex-shrink-0"
                              style={{ backgroundColor: def.color || '#3b82f6' }}
                            />
                            <div>
                              <div className="font-bold text-slate-100 flex items-center gap-1.5">
                                <span>{def.simbolo}</span>
                                <span className="text-[11px] font-normal text-slate-400">({def.nombre})</span>
                              </div>
                              <p className="text-[10px] text-slate-400 line-clamp-1">{def.descripcion}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {pos ? (
                              <span className="font-mono text-[10px] text-emerald-400">
                                {pos.x}, {pos.y}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">Pendiente</span>
                            )}
                            {/* Botón eliminar punto individual */}
                            {pos && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEliminarPunto(def.id);
                                }}
                                title={`Eliminar punto ${def.simbolo}`}
                                className="w-5 h-5 rounded-full bg-red-900/40 hover:bg-red-600 text-red-400 hover:text-white flex items-center justify-center transition-all ml-1"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: ANÁLISIS CEFALOMÉTRICO Y VALORES */}
              {tabDerecho === 'analisis' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-200">Resultados Cefalométricos</span>
                    <Badge variant="outline" className="text-[10px] text-slate-400 border-slate-700">
                      {mediciones.length} medidas
                    </Badge>
                  </div>
                  {!calibracion.pixelesPorMm && (
                    <p className="rounded-md border border-amber-700/50 bg-amber-950/40 p-2 text-[11px] text-amber-300">
                      {esFrontal
                        ? 'Sin calibrar: faltan los factores en milímetros del análisis frontal (relación molar, dimensiones transversales, línea media y plano oclusal). Calibre con la regla de la radiografía.'
                        : 'Sin calibrar: faltan los factores en milímetros (relación molar/canina, overjet/overbite, A6-PTV, convexidad, incisivos a A-Pog, labios, McNamara, Wits, CC-N, Go-CF, Xi-PM). Calibre con la regla de la radiografía.'}
                    </p>
                  )}

                  {/* Síntesis Ricketts (Lateral 33 Factores o Frontal 18 Factores) */}
                  {!esFrontal ? (
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-cyan-500/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-300 text-xs">
                          Ricketts · 33 Factores
                        </span>
                        <Badge variant="outline" className="text-[10px] border-cyan-500/40 text-cyan-200">
                          {sintesisRicketts.factoresMedidos} / {sintesisRicketts.totalFactores}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-[11px]">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Biotipo (VERT):</span>
                          <span className="font-semibold text-slate-100 text-right">
                            {sintesisRicketts.vert !== null
                              ? `${sintesisRicketts.biotipo} (${sintesisRicketts.vert > 0 ? '+' : ''}${sintesisRicketts.vert})`
                              : sintesisRicketts.biotipo}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Clase esquelética:</span>
                          <span className="font-semibold text-slate-100 text-right">
                            {sintesisRicketts.claseEsqueletica}
                          </span>
                        </div>
                      </div>
                      {sintesisRicketts.sugerenciasPlan.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-700/60 space-y-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            Orientación Plan de Tratamiento
                          </p>
                          <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-3.5">
                            {sintesisRicketts.sugerenciasPlan.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-cyan-500/30 flex items-center justify-between">
                      <span className="font-bold text-cyan-300 text-xs">
                        Ricketts Frontal · 18 Factores
                      </span>
                      <Badge variant="outline" className="text-[10px] border-cyan-500/40 text-cyan-200">
                        {mediciones.length} / 18
                      </Badge>
                    </div>
                  )}

                  {/* Redacción de Informe Clínico y Plan de Tratamiento con IA */}
                  <div className="p-3 rounded-xl bg-slate-800/70 border border-fuchsia-500/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-fuchsia-200 text-xs flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" /> Informe Clínico (IA)
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={generandoInformeIA || mediciones.length === 0}
                        onClick={handleGenerarInformeIA}
                        className="h-7 px-2 text-[10px] border-fuchsia-500/60 bg-fuchsia-950/50 text-fuchsia-100 hover:bg-fuchsia-900/60 gap-1"
                      >
                        {generandoInformeIA ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        Redactar Diagnóstico con IA
                      </Button>
                    </div>
                    <Textarea
                      value={informeIA}
                      onChange={(e) => {
                        setInformeIA(e.target.value);
                        setGuardadoStatus('cambios');
                      }}
                      placeholder="Pulse «Redactar Diagnóstico con IA» para generar la síntesis clínica editable o escriba sus observaciones..."
                      rows={5}
                      className="bg-slate-950/70 border-slate-700 text-[11px] leading-relaxed text-slate-200 resize-y"
                    />
                  </div>

                  {(['Ricketts', 'Ricketts Frontal', 'McNamara', 'Steiner', 'Tweed', 'Wits'] as const).map((grupo) => {
                    const delGrupo = mediciones
                      .filter((m) => (m.analisis ?? 'Ricketts') === grupo)
                      .sort((a, b) => (a.factorNumero ?? 99) - (b.factorNumero ?? 99));
                    if (!delGrupo.length) return null;

                    const campos =
                      grupo === 'Ricketts'
                        ? [
                            'Campo I · Problema Dentario',
                            'Campo II · Relación Maxilo-Mandibular',
                            'Campo III · Dentoesquelético',
                            'Campo IV · Problema Estético',
                            'Campo V · Relación Craneofacial',
                            'Campo VI · Estructuras Internas',
                          ]
                        : grupo === 'Ricketts Frontal'
                        ? [
                            'Campo I · Problemas Dentarios',
                            'Campo II · Problemas Esqueléticos',
                            'Campo III · Problemas Dento-Esqueléticos',
                            'Campo V · Relación Craneofacial',
                            'Campo VI · Estructuras Internas',
                          ]
                        : [null];

                    return (
                  <div key={grupo} className="space-y-2">
                    <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      {grupo} {grupo === 'Ricketts' ? `(${delGrupo.filter((m) => m.factorNumero != null).length}/33)` : grupo === 'Ricketts Frontal' ? `(${delGrupo.length}/18)` : ''}
                    </p>
                    {campos.map((campoNombre) => {
                      const items = campoNombre
                        ? delGrupo.filter((m) => m.campo === campoNombre)
                        : delGrupo;
                      if (!items.length) return null;
                      return (
                        <div key={campoNombre ?? grupo} className="space-y-1.5">
                          {campoNombre && (
                            <p className="text-[10px] font-semibold text-slate-400 pt-1">
                              {campoNombre}
                            </p>
                          )}
                          {items.map((m, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-700/60 space-y-1"
                            >
                              <div className="flex justify-between items-center gap-2">
                                <span className="font-bold text-slate-200">
                                  {m.factorNumero ? (
                                    <span className="text-cyan-400 font-mono mr-1">#{m.factorNumero}</span>
                                  ) : null}
                                  {m.sigla}
                                </span>
                                <span className="text-base font-extrabold text-primary font-mono flex-shrink-0">
                                  {m.valor} {m.unidad}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400">{m.nombre}</p>
                              <div className="flex justify-between items-center pt-1 border-t border-slate-700/40 text-[10px] gap-2">
                                <span className="text-slate-400">Norma: {m.norma}</span>
                                <span
                                  className={`font-semibold text-right ${
                                    (m.enNorma !== undefined ? !m.enNorma : Math.abs(m.desviacion || 0) > 3)
                                      ? 'text-amber-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {m.interpretacion || 'Normal'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 4: APARTADO UAP / BOLTON / NANCE */}
              {tabDerecho === 'modelos' && (
                <PanelBoltonNance
                  mediciones={mediciones}
                  bolton={calibracion.bolton}
                  nance={calibracion.nance}
                  onChangeBolton={(nextBolton) => {
                    setCalibracion((prev) => ({ ...prev, bolton: nextBolton }));
                    setGuardadoStatus('cambios');
                  }}
                  onChangeNance={(nextNance) => {
                    setCalibracion((prev) => ({ ...prev, nance: nextNance }));
                    setGuardadoStatus('cambios');
                  }}
                  tema="dark"
                />
              )}
            </div>

            {/* LUPA DE PRECISIÓN EN TIEMPO REAL ESTILO WEBCEPH */}
            {srcImagen && (() => {
              const foco =
                (arrastrandoPuntoId && puntoArrastrePos) ||
                cursorImgPos ||
                (puntoActivoId ? puntos[puntoActivoId] : undefined) || {
                  x: Math.round(imgDimensions.width * 0.72),
                  y: Math.round(imgDimensions.height * 0.45),
                };
              const magSize = Math.max(
                80,
                Math.round(Math.min(imgDimensions.width, imgDimensions.height) / 2.8)
              );
              const vx = foco.x - magSize / 2;
              const vy = foco.y - magSize / 2;
              const kLupa = magSize / 260;

              return (
                <div className="border-t border-slate-800 bg-slate-950/90 flex-shrink-0">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/80 border-b border-slate-800/80 text-[11px]">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-cyan-400" />
                      Lupa en vivo 2.8×
                      {arrastrandoPuntoId && (
                        <span className="text-amber-300 font-bold">
                          ({catalogoPuntos.find((p) => p.id === arrastrandoPuntoId)?.simbolo || arrastrandoPuntoId})
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-400">
                        {foco.x}, {foco.y}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setLupaVisible((v) => !v)}
                        className="text-[10px] text-cyan-300 hover:text-white px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700"
                      >
                        {lupaVisible ? 'Ocultar' : 'Mostrar'}
                      </button>
                    </div>
                  </div>

                  {lupaVisible && (
                    <div className="p-2 flex justify-center bg-black/70">
                      <div className="w-full max-w-[228px] aspect-square rounded-lg border border-slate-700 overflow-hidden bg-black shadow-inner">
                        <svg
                          viewBox={`${vx} ${vy} ${magSize} ${magSize}`}
                          className="w-full h-full select-none"
                        >
                          <image
                            href={srcImagen}
                            crossOrigin="anonymous"
                            x={0}
                            y={0}
                            width={imgDimensions.width}
                            height={imgDimensions.height}
                            preserveAspectRatio="none"
                            style={{
                              filter: `brightness(${brillo}%) contrast(${contraste}%) ${
                                invertirColor ? 'invert(100%)' : ''
                              }`,
                            }}
                          />
                          {contornosAnatomicos.map((c) => (
                            <path
                              key={`lupa-${c.id}`}
                              d={c.d}
                              fill={c.fill || 'none'}
                              stroke={c.color}
                              strokeWidth={(c.grosor || 1.6) * kLupa * 0.85}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              opacity={0.95}
                            />
                          ))}
                          {mostrarLineas &&
                            catalogoSegmentos.map((seg) => {
                              const p1 = puntos[seg.de];
                              const p2 = puntos[seg.a];
                              if (!p1 || !p2) return null;
                              return (
                                <line
                                  key={`lupa-${seg.id}`}
                                  x1={p1.x}
                                  y1={p1.y}
                                  x2={p2.x}
                                  y2={p2.y}
                                  stroke={seg.color}
                                  strokeWidth={(seg.grosor || 1.5) * kLupa * 0.75}
                                  strokeDasharray={seg.dash ? `${4 * kLupa},${4 * kLupa}` : undefined}
                                  opacity={0.85}
                                />
                              );
                            })}
                          {catalogoPuntos.map((def) => {
                            const pos = puntos[def.id];
                            if (!pos) return null;
                            const colorPt = def.tipo === 'blando' ? '#22c55e' : '#ef4444';
                            return (
                              <g key={`lupa-pt-${def.id}`}>
                                <circle
                                  cx={pos.x}
                                  cy={pos.y}
                                  r={4 * kLupa}
                                  fill={colorPt}
                                  stroke="#0f172a"
                                  strokeWidth={1 * kLupa}
                                />
                                {mostrarEtiquetas && (
                                  <text
                                    x={pos.x + 6 * kLupa}
                                    y={pos.y - 4 * kLupa}
                                    fill="#facc15"
                                    fontSize={12 * kLupa}
                                    fontWeight="bold"
                                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                                  >
                                    {def.simbolo}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                          {/* Cruz reticular roja central estilo WebCeph */}
                          <line
                            x1={foco.x - 10 * kLupa}
                            y1={foco.y}
                            x2={foco.x + 10 * kLupa}
                            y2={foco.y}
                            stroke="#ef4444"
                            strokeWidth={1.5 * kLupa}
                          />
                          <line
                            x1={foco.x}
                            y1={foco.y - 10 * kLupa}
                            x2={foco.x}
                            y2={foco.y + 10 * kLupa}
                            stroke="#ef4444"
                            strokeWidth={1.5 * kLupa}
                          />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
