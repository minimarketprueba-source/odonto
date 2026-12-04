# Graph Report - Odonto  (2026-12-04)

## Corpus Check
- 269 files · ~221,886 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 3, .css 2, .example 1)

## Summary
- 2142 nodes · 5893 edges · 122 communities (95 shown, 27 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5f9e7f0b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Button
- Citas.tsx
- header.tsx
- periodontograma.ts
- cn
- ui/sidebar.tsx
- odontologia.ts
- hooks/use-toast.ts
- cefalometria-calculos.ts
- signos-vitales.ts
- Odontograma.tsx
- useAuth
- compilerOptions
- Usuarios.tsx
- react
- cefalometria-ajuste.ts
- Reportes.tsx
- main.tsx
- alert-dialog.tsx
- scripts
- auth-context.tsx
- supabase.ts
- instalacion_completa.sql
- App.tsx
- components.json
- devDependencies
- CefalometriaEditor.tsx
- ModalEditarEmpresa.tsx
- menubar.tsx
- respaldo-imagenes.ts
- multiempresa.sql
- citas.ts
- @tanstack/react-query
- dependencies
- Recetas.tsx
- carousel.tsx
- .prettierrc.json
- cefalometria-ia.ts
- anulaciones.ts
- cita-form.tsx
- form.tsx
- with
- drawer.tsx
- compilerOptions
- procedimientos.ts
- empresa.ts
- swal.tsx
- sentry.ts
- Liquidaciones.tsx
- skeleton-dashboard.tsx
- ErrorBoundary.tsx
- context-menu.tsx
- CasoDetalleView.tsx
- app-smoke.spec.ts
- lazy-load.tsx
- setupTests.ts
- collapsible.tsx
- virtualized-list.tsx
- respaldo.ts
- use-intersection-observer.ts
- Los módulos
- vite-env.d.ts
- pacientes.ts
- recalcularTrasGuardar
- auth.users
- vercel.json
- presupuestos-totales.test.ts
- claves-api.ts
- @radix-ui/react-dialog
- PanelBoltonNance.tsx
- supabase
- public.recetas
- CLAUDE.md
- api/cefalometria.ts
- FichaPaciente.tsx
- productividad.ts
- public.pacientes
- esquema.ts
- empresas.ts
- security.ts
- build
- sheet.tsx
- Instalar el sistema para un consultorio nuevo
- armar-instalacion.mjs
- @testing-library/react
- navigation-menu.tsx
- public.pagos_presupuesto
- public.user_roles
- create-user/index.ts
- traerTodo
- base_schema.sql
- AGENTS.md — Reglas y Memoria del Proyecto Sanidad ISEPOL
- use-install-pwa.tsx
- combinedOptions
- cobros.ts
- esquema_completo.sql
- historial_procedimientos_y_archivos.sql
- embla-carousel-react
- @emotion/react@^11.14.0
- public.cefalometria_estudios
- @radix-ui/react-avatar
- react-resizable-panels
- @radix-ui/react-aspect-ratio
- main.cjs

## God Nodes (most connected - your core abstractions)
1. `cn()` - 239 edges
2. `react` - 113 edges
3. `Button` - 101 edges
4. `lucide-react` - 67 edges
5. `FichaPaciente()` - 66 edges
6. `Input` - 58 edges
7. `Label()` - 52 edges
8. `useAuth()` - 47 edges
9. `Card()` - 45 edges
10. `CardContent()` - 45 edges

## Surprising Connections (you probably didn't know these)
- `Suscripciones en Tiempo Real (Supabase Realtime)` --references--> `useRealtimeSubscriptions()`  [INFERRED]
  .agents/AGENTS.md → src/hooks/use-realtime-subscriptions.ts
- `5. Faltan columnas que el código pide` --references--> `avisarEsquemaFaltante()`  [INFERRED]
  CLAUDE.md → src/lib/esquema.ts
- `Lo que se hizo el 2026-08-04/05` --references--> `telefonoParaWhatsApp()`  [INFERRED]
  CLAUDE.md → src/lib/estado-cuenta.ts
- `Copia de seguridad (2026-12-04)` --references--> `traerTodo()`  [INFERRED]
  CLAUDE.md → src/lib/paginar.ts
- `Cefalometría (revisado el 2026-09-30)` --references--> `useUrlImagenCefalometria()`  [INFERRED]
  CLAUDE.md → src/api/cefalometria.ts

## Import Cycles
- None detected.

## Communities (122 total, 27 thin omitted)

### Community 0 - "Button"
Cohesion: 0.25
Nodes (26): cambiarCorreoPropio(), ClavesApiSistema(), Odontograma(), Button, Card(), CardContent(), CardDescription(), CardFooter() (+18 more)

### Community 1 - "Citas.tsx"
Cohesion: 0.16
Nodes (20): resumenPreconsulta(), tienePreconsulta(), turnoDeHora(), useCambiarEstadoCita(), Switch(), DatosRecordatorioCita, enlaceWhatsApp(), EstadoCuenta (+12 more)

### Community 2 - "header.tsx"
Cohesion: 0.07
Nodes (49): react-day-picker@9.8.0, date-fns, react-day-picker, fetchNotificaciones(), marcarLeida(), marcarTodasLeidas(), Notificacion, useMarcarLeida() (+41 more)

### Community 3 - "periodontograma.ts"
Cohesion: 0.15
Nodes (16): calcularNIC(), DatosDiente, DatosPeriodontograma, fetchPeriodontogramas(), guardarPeriodontograma(), GuardarPeriodontogramaInput, MedicionSitio, NOMBRE_SITIO (+8 more)

### Community 4 - "cn"
Cohesion: 0.07
Nodes (32): AccordionContent(), AccordionItem(), AccordionTrigger(), Avatar(), AvatarFallback(), AvatarImage(), BreadcrumbEllipsis(), BreadcrumbItem() (+24 more)

### Community 5 - "ui/sidebar.tsx"
Cohesion: 0.09
Nodes (31): Separator(), SidebarContent(), SidebarContext, SidebarContextProps, SidebarFooter(), SidebarGroup(), SidebarGroupAction(), SidebarGroupContent() (+23 more)

### Community 6 - "odontologia.ts"
Cohesion: 0.08
Nodes (44): ArchivoRadiografiaSubido, ConsentimientoPaciente, createConsentimiento(), createPacienteImagen(), createPresupuesto(), deletePresupuesto(), DetalleRealizadoFila, diaLocal() (+36 more)

### Community 7 - "hooks/use-toast.ts"
Cohesion: 0.08
Nodes (38): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+30 more)

### Community 8 - "cefalometria-calculos.ts"
Cohesion: 0.04
Nodes (59): Actualización cefalométrica estilo WebCeph e IA híbrida (2026-11-23), Cefalometría (revisado el 2026-09-30), ACB_OUTLINE_2, ACB_OUTLINE_3, ACB_REF_NA, ACB_REF_S, ACB_REF_SOR, ANALISIS_DE (+51 more)

### Community 9 - "signos-vitales.ts"
Cohesion: 0.42
Nodes (8): ClaveSigno, conComa(), enteroSignoONull(), numeroSignoONull(), RANGOS_SIGNOS, RangoSigno, validarSignosVitales(), validarSignoVital()

### Community 10 - "Odontograma.tsx"
Cohesion: 0.10
Nodes (26): OdontogramaRegistro, DienteFigura(), DienteFiguraProps, esSuperior(), tipoDeDiente(), TipoDiente, buscarEstado(), CaraDental (+18 more)

### Community 11 - "useAuth"
Cohesion: 0.16
Nodes (15): Ausencia, createAusencia(), CreateAusenciaInput, createHorario(), CreateHorarioInput, deleteAusencia(), deleteHorario(), DIAS_SEMANA (+7 more)

### Community 12 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, isolatedModules, jsx, lib, module (+13 more)

### Community 13 - "Usuarios.tsx"
Cohesion: 0.10
Nodes (25): Checkbox(), detalleDeError(), esRolAsignable(), estadoHttpDe(), FilaListaUsuarios, formatDate(), getInitials(), getRoleLabel() (+17 more)

### Community 14 - "react"
Cohesion: 0.12
Nodes (23): react, react-router-dom, usePresupuestos(), usePerfilProfesional(), ProtectedRouteProps, SinAcceso(), AppLayout(), AppLayoutProps (+15 more)

### Community 15 - "cefalometria-ajuste.ts"
Cohesion: 0.19
Nodes (20): Cefalometría: Importar puntos (2026-12-04), ajustarLineasALaPlaca(), completarConPlantillaDeformada(), crearDeformacion(), desenfocar(), ImagenGris, LINEAS_A_PEGAR, LINEAS_DE_PIEL (+12 more)

### Community 16 - "Reportes.tsx"
Cohesion: 0.12
Nodes (38): fechaLocalISO(), countCie10(), createCie10(), createEspecialidad(), createMedico(), CreateMedicoInput, CuentaVinculable, Especialidad (+30 more)

### Community 17 - "main.tsx"
Cohesion: 0.15
Nodes (14): claveTema(), Theme, ThemeContext, ThemeContextValue, ThemeProvider(), ThemeProviderProps, useTheme(), Toaster() (+6 more)

### Community 18 - "alert-dialog.tsx"
Cohesion: 0.12
Nodes (17): AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription(), AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay(), AlertDialogPortal() (+9 more)

### Community 19 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, build, build:electron, dev, electron:build:win, electron:dev, format, format:check (+11 more)

### Community 20 - "auth-context.tsx"
Cohesion: 0.15
Nodes (18): AuthContext, AuthContextType, AuthProvider(), DEFAULT_PERMISOS_CLINICA, EmpresaDeUsuario, esEstadoActivo(), MODULOS_CLINICA, normalizarRol() (+10 more)

### Community 21 - "supabase.ts"
Cohesion: 0.23
Nodes (11): AuthError, clearProjectStorage(), clearStorageKey(), globalForSupabase, handleAuthError(), initSupabaseClient(), LEGACY_KEYS, migrarClaveDeSesion() (+3 more)

### Community 22 - "instalacion_completa.sql"
Cohesion: 0.07
Nodes (39): clinicas_codigo_acceso_unico, notificaciones_user_idx, public.ausencias_medicos, public.cefalometria_estudios, public.cie10, public.citas, public.clinicas, public.consentimientos_paciente (+31 more)

### Community 23 - "App.tsx"
Cohesion: 0.14
Nodes (21): App(), AuthCallback, AuthRedirect(), Cefalometria, Citas, ConfigurarSupabase, ConfirmarCorreo, Dashboard (+13 more)

### Community 24 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 25 - "devDependencies"
Cohesion: 0.04
Nodes (78): author, description, devDependencies, autoprefixer@^10.4.20, baseline-browser-mapping@^2.10.0, @commitlint/cli@^18.4.3, @commitlint/config-conventional@^18.4.3, concurrently@^8.2.2 (+70 more)

### Community 26 - "CefalometriaEditor.tsx"
Cohesion: 0.12
Nodes (22): CefalometriaEditor(), estudio, Slider(), leerGrises(), alinearPlantillaASNaMe(), calcularSintesisRicketts(), detectarPuntosEnRadiografia(), distanciaPuntos() (+14 more)

### Community 27 - "ModalEditarEmpresa.tsx"
Cohesion: 0.21
Nodes (23): lucide-react, EmpresaDelSistema, useIngresosDueno(), CasoDetalleView(), PreconsultaDialog(), vacio(), ReagendarDialog(), ModalEditarEmpresa() (+15 more)

### Community 28 - "menubar.tsx"
Cohesion: 0.12
Nodes (12): Menubar(), MenubarCheckboxItem(), MenubarContent(), MenubarItem(), MenubarLabel(), MenubarPortal(), MenubarRadioItem(), MenubarSeparator() (+4 more)

### Community 29 - "respaldo-imagenes.ts"
Cohesion: 0.15
Nodes (16): bajar(), BYTES_POR_PARTE, carpeta(), extension(), EXTENSIONES, Fila, leer(), limpiar() (+8 more)

### Community 30 - "multiempresa.sql"
Cohesion: 0.07
Nodes (20): public.dueno_entrar_empresa(), clinicas_codigo_acceso_unico, public.fn_codigo_acceso_clinica(), public.marca_publica(), trg_codigo_acceso_clinica, odontologia_precios_codigo_por_empresa, public.cambiar_empresa(), public.crear_empresa() (+12 more)

### Community 31 - "citas.ts"
Cohesion: 0.11
Nodes (22): admitirCita(), Cita, createCita(), CreateCitaInput, EstadoCita, ESTADOS_CITA, faltaMigracionPreconsulta(), fetchCitasDelDia() (+14 more)

### Community 32 - "@tanstack/react-query"
Cohesion: 0.15
Nodes (16): @tanstack/react-query@^5.90.12, @tanstack/react-query, esColumnaFaltante(), fetchPerfilProfesional(), guardarPerfilPropio(), PerfilProfesional, unirNombre(), canalFalso (+8 more)

### Community 33 - "dependencies"
Cohesion: 0.03
Nodes (78): dependencies, clsx@^2.1.1, cmdk@1.0.4, date-fns@^4.1.0, date-fns-tz@^3.2.0, grapify@^1.0.7, input-otp@1.4.1, lucide-react@^0.454.0 (+70 more)

### Community 34 - "Recetas.tsx"
Cohesion: 0.20
Nodes (14): emitirConNumero(), esConflictoDeNumero(), MAX_INTENTOS_NUMERO, siguienteNumero(), anularReceta(), createReceta(), CreateRecetaInput, FALTA_MIGRACION_RECETAS (+6 more)

### Community 35 - "carousel.tsx"
Cohesion: 0.19
Nodes (13): Carousel(), CarouselApi, CarouselContent(), CarouselContext, CarouselContextProps, CarouselItem(), CarouselNext(), CarouselOptions (+5 more)

### Community 36 - ".prettierrc.json"
Cohesion: 0.18
Nodes (10): arrowParens, bracketSpacing, endOfLine, jsxSingleQuote, plugins, printWidth, semi, singleQuote (+2 more)

### Community 37 - "cefalometria-ia.ts"
Cohesion: 0.20
Nodes (16): llamarGeminiServidor(), calcularBolton(), detectarContornoAnatomicoEnCanvas(), interpolarTablaBolton(), SintesisRicketts, convertirImagenABase64(), detectarPuntosConIA(), detectarPuntosVisionLocal() (+8 more)

### Community 38 - "anulaciones.ts"
Cohesion: 0.26
Nodes (17): anularConsulta(), AnularConsultaInput, anularReceta(), borrarCita(), citaTieneConsulta(), invalidarTodo(), MOTIVOS_ANULACION, restaurarConsulta() (+9 more)

### Community 39 - "cita-form.tsx"
Cohesion: 0.16
Nodes (34): useMedicosActivos(), evaluarDisponibilidad(), useAusencias(), useHorarios(), esPacienteExterno(), labelTipoPaciente(), Paciente, TIPOS_PACIENTE (+26 more)

### Community 40 - "form.tsx"
Cohesion: 0.23
Nodes (10): FormControl(), FormDescription(), FormFieldContext, FormFieldContextValue, FormItem(), FormItemContext, FormItemContextValue, FormLabel() (+2 more)

### Community 41 - "with"
Cohesion: 0.06
Nodes (30): default, description, required, name, runs-on, steps, app_name, url (+22 more)

### Community 42 - "drawer.tsx"
Cohesion: 0.22
Nodes (7): DrawerContent(), DrawerDescription(), DrawerFooter(), DrawerHeader(), DrawerOverlay(), DrawerPortal(), DrawerTitle()

### Community 43 - "compilerOptions"
Cohesion: 0.22
Nodes (8): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, strict, include

### Community 44 - "procedimientos.ts"
Cohesion: 0.28
Nodes (6): fetchProcedimientosPaciente(), NuevoProcedimiento, ProcedimientoSanitario, TipoProcedimiento, TIPOS_PROCEDIMIENTO, useProcedimientosPaciente()

### Community 45 - "empresa.ts"
Cohesion: 0.05
Nodes (81): Convenciones, La marca es igual para TODOS los consultorios (2026-10-12), Los logos, achicarIcono(), achicarLogo(), actualizarEmpresa(), ActualizarEmpresaInput, empresaKeys (+73 more)

### Community 46 - "swal.tsx"
Cohesion: 0.31
Nodes (6): sweetalert2@^11.26.3, sweetalert2, ensureSwal(), sleep(), SwalLib, useSwal()

### Community 47 - "sentry.ts"
Cohesion: 0.14
Nodes (5): @sentry/react@^7.91.0, @sentry/tracing@^7.91.0, @sentry/react, @sentry/tracing, SentryErrorBoundary

### Community 48 - "Liquidaciones.tsx"
Cohesion: 0.26
Nodes (12): createLiquidacion(), fetchLiquidaciones(), Liquidacion, marcarLiquidacionPagada(), useCreateLiquidacion(), useLiquidaciones(), useMarcarLiquidacionPagada(), formatDateDisplay() (+4 more)

### Community 49 - "skeleton-dashboard.tsx"
Cohesion: 0.47
Nodes (8): SidebarMenuSkeleton(), SkeletonDashboard(), SkeletonLineChart(), SkeletonPieChart(), SkeletonStatsCard(), SkeletonTable(), SkeletonTableRow(), Skeleton()

### Community 50 - "ErrorBoundary.tsx"
Cohesion: 0.21
Nodes (8): ErrorBoundary, ErrorBoundaryProps, ErrorBoundaryState, recordAuditAction(), recordUserAdminAction, logger, esErrorDeVersionNueva(), recargarUnaVez()

### Community 51 - "context-menu.tsx"
Cohesion: 0.12
Nodes (9): ContextMenuCheckboxItem(), ContextMenuContent(), ContextMenuItem(), ContextMenuLabel(), ContextMenuRadioItem(), ContextMenuSeparator(), ContextMenuShortcut(), ContextMenuSubContent() (+1 more)

### Community 52 - "CasoDetalleView.tsx"
Cohesion: 0.16
Nodes (13): useUrlImagenCefalometria(), CasoDetalleViewProps, fechaVisible(), IconoMarcador(), ImagenGuardada(), PestanaConfig, PestanaId, PESTANAS (+5 more)

### Community 53 - "app-smoke.spec.ts"
Cohesion: 0.18
Nodes (9): prepararSesion(), responderSupabase(), rutasProtegidas, session, prepararSesion(), responderSupabase(), session, @playwright/test@^1.60.0 (+1 more)

### Community 54 - "lazy-load.tsx"
Cohesion: 0.47
Nodes (5): LazyLoad(), LazyLoadProps, LoadingFallback(), LoadingFallbackProps, withLazyLoad()

### Community 57 - "virtualized-list.tsx"
Cohesion: 0.25
Nodes (6): react-virtualized-auto-sizer@^1.0.26, react-window@^1.8.11, react-virtualized-auto-sizer, react-window, VirtualizedList, VirtualizedListProps

### Community 58 - "respaldo.ts"
Cohesion: 0.21
Nodes (12): aplanar(), armarCsv(), celda(), Fila, generarRespaldo(), PLANILLAS, Respaldo, RESPUESTAS (+4 more)

### Community 59 - "use-intersection-observer.ts"
Cohesion: 0.67
Nodes (3): useInfiniteScroll(), useIntersectionObserver(), UseIntersectionObserverProps

### Community 60 - "Los módulos"
Cohesion: 0.07
Nodes (28): 🫀 Anamnesis, 📐 Cefalometría, 📅 Citas, 📲 Envío por WhatsApp, 📋 Evolución, ✍️ Firmas, 🕐 Horarios, 🖼️ Imágenes (+20 more)

### Community 61 - "vite-env.d.ts"
Cohesion: 0.40
Nodes (4): *.css, ImportMeta, ImportMetaEnv, Window

### Community 62 - "pacientes.ts"
Cohesion: 0.20
Nodes (14): CLINICA_ID_UNICA_LEGADO, createPaciente(), CreatePacienteInput, desactivarPaciente(), fetchPaciente(), mensajeError(), reactivarPaciente(), TipoPaciente (+6 more)

### Community 63 - "recalcularTrasGuardar"
Cohesion: 0.22
Nodes (9): addPresupuestoDetalle(), deletePagoPresupuesto(), deletePresupuestoDetalle(), recalcularTrasGuardar(), updatePresupuestoDetalle(), useAddPresupuestoDetalle(), useDeletePagoPresupuesto(), useDeletePresupuestoDetalle() (+1 more)

### Community 64 - "auth.users"
Cohesion: 0.14
Nodes (15): public.agregar_a_empresa(), trg_crear_perfil_nuevo_usuario, public.es_odonto_admin(), public.fn_crear_perfil_nuevo_usuario(), public.profiles, public.user_roles, trg_crear_perfil_nuevo_usuario, public.estado_claves_api() (+7 more)

### Community 66 - "presupuestos-totales.test.ts"
Cohesion: 0.15
Nodes (12): 1. Los ids son UUID, el código heredado los trata como números, 2. RLS activado sin políticas significa "cerrado para todos", 3. Los totales guardados no se actualizan solos, 4. Módulos que fingían funcionar, 5. Faltan columnas que el código pide, Las cinco trampas de este proyecto, addPagoPresupuesto(), recalcularTotalesPresupuesto() (+4 more)

### Community 67 - "claves-api.ts"
Cohesion: 0.23
Nodes (11): consultarGeminiEnServidor(), EstadoClaveApi, faltaMigracionClavesApi(), guardarClaveApi(), listarEstadoClavesApi(), PayloadGeminiServidor, QUERY_KEY, RespuestaGeminiServidor (+3 more)

### Community 68 - "@radix-ui/react-dialog"
Cohesion: 0.06
Nodes (18): @emotion/styled@^11.14.1, @hookform/resolvers@^3.10.0, @radix-ui/react-accordion@1.2.2, @radix-ui/react-context-menu@2.2.4, @radix-ui/react-dialog@1.1.4, @radix-ui/react-progress@1.1.1, @radix-ui/react-slider@1.2.2, @radix-ui/react-toggle-group@1.1.1 (+10 more)

### Community 69 - "PanelBoltonNance.tsx"
Cohesion: 0.12
Nodes (22): DIENTES_INF_12, DIENTES_INF_6, DIENTES_SUP_12, DIENTES_SUP_6, FilaUap, numOrUndef(), PanelBoltonNance(), PanelBoltonNanceProps (+14 more)

### Community 70 - "supabase"
Cohesion: 0.24
Nodes (8): createEvolucion(), EvolucionClinica, fetchEvoluciones(), useCreateEvolucion(), fetchSillones(), Sillon, useSillones(), supabase

### Community 71 - "public.recetas"
Cohesion: 0.16
Nodes (14): public.evoluciones_clinicas, public.fn_calcular_total_liquidacion(), public.liquidaciones_odontologos, public.periodontogramas, public.sillones_dentales, trg_calcular_total_liquidacion, medicos_user_id_unico, medicos_documento_unico (+6 more)

### Community 72 - "CLAUDE.md"
Cohesion: 0.05
Nodes (37): Cefalometría: líneas corregibles a mano (2026-12-04), Comandos, Copia de seguridad (2026-12-04), Copias separadas (instalación aparte), Cosas que YA NO son pendientes (verificadas el 2026-08-06), Cuentas, Cómo verificar, Datos cargados (2026-08-05) (+29 more)

### Community 73 - "api/cefalometria.ts"
Cohesion: 0.20
Nodes (15): RFC-4122, CefalometriaNoInstaladaError, comprimir(), eliminarEstudioCefalometrico(), esRutaDeposito(), getEstudiosPorPaciente(), guardarEstudioCefalometrico(), obtenerUrlImagen() (+7 more)

### Community 74 - "FichaPaciente.tsx"
Cohesion: 0.13
Nodes (30): sonner, fechaHoyISO(), useMiMedico(), useEvoluciones(), usePacienteAnamnesis(), useProcedimientosRealizadosPaciente(), faltaMigracionRecetas(), EvolucionClinica() (+22 more)

### Community 75 - "productividad.ts"
Cohesion: 0.17
Nodes (14): AtencionProductividad, diaSiguiente(), EvolucionFila, fetchProduccionDental(), FiltrosProductividad, formatSexo(), horaDe(), ProduccionDental (+6 more)

### Community 76 - "public.pacientes"
Cohesion: 0.25
Nodes (14): pacientes_documento_por_empresa, public.ruta_de_mi_empresa(), public.consentimientos_paciente, public.fn_actualizar_saldo_presupuesto(), public.fn_actualizar_total_presupuesto(), public.odontograma_registros, public.odontologia_precios, public.paciente_anamnesis (+6 more)

### Community 77 - "esquema.ts"
Cohesion: 0.47
Nodes (7): avisarEsquemaFaltante(), ErrorSupabase, esColumnaInexistente(), esTablaInexistente(), faltaEnElEsquema(), _resetAvisosEsquema(), yaAvisado

### Community 78 - "empresas.ts"
Cohesion: 0.15
Nodes (19): actualizarEmpresaPorId(), ActualizarEmpresaPorIdInput, clave, darAdministrador(), entrarAEmpresa(), faltaMigracionIngreso(), IngresoDueno, limpiarMarcaYCambiarA() (+11 more)

### Community 79 - "security.ts"
Cohesion: 0.36
Nodes (5): DEV_MODE, requireSanitizedValue(), sanitizeIdentifier(), sanitizeMultilineText(), sanitizeOptionalText()

### Community 80 - "build"
Cohesion: 0.17
Nodes (12): build, appId, directories, files, nsis, productName, win, output (+4 more)

### Community 81 - "sheet.tsx"
Cohesion: 0.26
Nodes (9): Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader(), SheetOverlay(), SheetPortal(), SheetTitle() (+1 more)

### Community 82 - "Instalar el sistema para un consultorio nuevo"
Cohesion: 0.18
Nodes (10): Instalar el sistema para un consultorio nuevo, Mantenimiento: cuando se agregan cambios a la base, Paso 1 — Crear la base de datos, Paso 2 — Instalar las tablas, Paso 3 — Cerrar el registro público, Paso 4 — Crear la cuenta del administrador, Paso 5 — Publicar la función que crea usuarios, Paso 6 — Anotar los datos de conexión (+2 more)

### Community 83 - "armar-instalacion.mjs"
Cohesion: 0.09
Nodes (15): vitest@^1.1.0, vitest, carpeta, destino, existentes, ORDEN, partes, raiz (+7 more)

### Community 84 - "@testing-library/react"
Cohesion: 0.40
Nodes (5): @testing-library/react@^14.1.2, @testing-library/react, ProtectedRoute(), authState, liquidacionesComo()

### Community 85 - "navigation-menu.tsx"
Cohesion: 0.14
Nodes (16): class-variance-authority@^0.7.1, class-variance-authority, NavigationMenu(), NavigationMenuContent(), NavigationMenuIndicator(), NavigationMenuItem(), NavigationMenuLink(), NavigationMenuList() (+8 more)

### Community 86 - "public.pagos_presupuesto"
Cohesion: 0.33
Nodes (9): public.fn_actualizar_saldo_presupuesto(), public.fn_actualizar_total_presupuesto(), public.odontologia_precios, public.pagos_presupuesto, public.presupuesto_detalles, public.presupuestos, trg_actualizar_saldo_presupuesto, trg_actualizar_total_presupuesto (+1 more)

### Community 87 - "public.user_roles"
Cohesion: 0.17
Nodes (11): public.cambiar_empresa(), public.es_odonto_activo(), public.es_odonto_admin(), public.es_odonto_prescriptor(), public.fn_crear_perfil_nuevo_usuario(), public.fn_misma_empresa(), public.mi_clinica_id(), public.mi_rol_en_empresa() (+3 more)

### Community 88 - "create-user/index.ts"
Cohesion: 0.18
Nodes (4): CORS, ROLES_VALIDOS, CORS, CORS

### Community 89 - "traerTodo"
Cohesion: 0.29
Nodes (5): fetchAusencias(), fetchPresupuestos(), fetchPacientes(), FILAS_POR_TANDA, traerTodo()

### Community 90 - "base_schema.sql"
Cohesion: 0.50
Nodes (7): public.ausencias_medicos, public.citas, public.clinicas, public.especialidades, public.horarios_medicos, public.medicos, public.pacientes

### Community 91 - "AGENTS.md — Reglas y Memoria del Proyecto Sanidad ISEPOL"
Cohesion: 0.33
Nodes (5): AGENTS.md — Reglas y Memoria del Proyecto Sanidad ISEPOL, Impresión y Exportación a PDF, Regla de Confidencialidad Gineco-Obstétrica, Roles y Matriz de Permisos Sanitarios, Suscripciones en Tiempo Real (Supabase Realtime)

### Community 92 - "use-install-pwa.tsx"
Cohesion: 0.67
Nodes (3): BeforeInstallPromptEvent, InstallPWAPrompt(), useInstallPWA()

### Community 95 - "cobros.ts"
Cohesion: 0.60
Nodes (4): controlarPago(), controlarProcedimiento(), gs(), ResultadoControl

### Community 96 - "esquema_completo.sql"
Cohesion: 0.40
Nodes (5): medicos_documento_unico, notificaciones_user_idx, public.cie10, public.notificaciones, public.user_admin_audit

### Community 97 - "historial_procedimientos_y_archivos.sql"
Cohesion: 0.60
Nodes (3): idx_presupuesto_detalles_realizados_fecha, public.fn_fijar_fecha_procedimiento_realizado(), trg_fijar_fecha_procedimiento_realizado

### Community 100 - "public.cefalometria_estudios"
Cohesion: 0.83
Nodes (3): idx_cefalometria_fecha, idx_cefalometria_paciente, public.cefalometria_estudios

### Community 157 - "main.cjs"
Cohesion: 0.12
Nodes (10): { app, BrowserWindow, shell }, esDesarrollo, path, { contextBridge }, electron@^28.0.0, vite@^6.0.7, @vitejs/plugin-react@^4.3.4, electron (+2 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4122`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 635 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Button`, `Citas.tsx`, `header.tsx`, `cn`, `ui/sidebar.tsx`, `hooks/use-toast.ts`, `Odontograma.tsx`, `Usuarios.tsx`, `Reportes.tsx`, `main.tsx`, `alert-dialog.tsx`, `auth-context.tsx`, `App.tsx`, `devDependencies`, `CefalometriaEditor.tsx`, `ModalEditarEmpresa.tsx`, `menubar.tsx`, `@tanstack/react-query`, `dependencies`, `carousel.tsx`, `cita-form.tsx`, `form.tsx`, `drawer.tsx`, `empresa.ts`, `swal.tsx`, `Liquidaciones.tsx`, `ErrorBoundary.tsx`, `context-menu.tsx`, `CasoDetalleView.tsx`, `lazy-load.tsx`, `virtualized-list.tsx`, `use-intersection-observer.ts`, `PanelBoltonNance.tsx`, `FichaPaciente.tsx`, `sheet.tsx`, `navigation-menu.tsx`, `use-install-pwa.tsx`, `use-throttle.ts`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **What connects `RFC-4122` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `header.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06784260515603799 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `Button`, `Citas.tsx`, `header.tsx`, `ui/sidebar.tsx`, `hooks/use-toast.ts`, `Odontograma.tsx`, `Usuarios.tsx`, `react`, `Reportes.tsx`, `alert-dialog.tsx`, `CefalometriaEditor.tsx`, `ModalEditarEmpresa.tsx`, `menubar.tsx`, `carousel.tsx`, `cita-form.tsx`, `form.tsx`, `drawer.tsx`, `skeleton-dashboard.tsx`, `context-menu.tsx`, `FichaPaciente.tsx`, `sheet.tsx`, `navigation-menu.tsx`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Should `periodontograma.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14619883040935672 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `ModalEditarEmpresa.tsx` to `Button`, `Citas.tsx`, `header.tsx`, `cn`, `ui/sidebar.tsx`, `hooks/use-toast.ts`, `Odontograma.tsx`, `Usuarios.tsx`, `react`, `Reportes.tsx`, `alert-dialog.tsx`, `App.tsx`, `devDependencies`, `CefalometriaEditor.tsx`, `menubar.tsx`, `dependencies`, `carousel.tsx`, `cita-form.tsx`, `empresa.ts`, `Liquidaciones.tsx`, `ErrorBoundary.tsx`, `context-menu.tsx`, `CasoDetalleView.tsx`, `FichaPaciente.tsx`, `sheet.tsx`, `navigation-menu.tsx`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.07053140096618357 - nodes in this community are weakly interconnected._