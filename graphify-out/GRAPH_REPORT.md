# Graph Report - Odonto  (2026-12-04)

## Corpus Check
- 264 files · ~217,470 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 3, .css 2, .example 1)

## Summary
- 2115 nodes · 5802 edges · 120 communities (95 shown, 25 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 85 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `68d523f0`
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
- preconsulta-dialog.tsx
- Odontograma.tsx
- useAuth
- compilerOptions
- Usuarios.tsx
- react
- cefalometria-ajuste.ts
- Mantenimiento.tsx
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
- layout/sidebar.tsx
- @tanstack/react-query
- dependencies
- Recetas.tsx
- carousel.tsx
- .prettierrc.json
- cefalometria-ia.ts
- Periodontograma.tsx
- cita-form.tsx
- form.tsx
- with
- drawer.tsx
- compilerOptions
- procedimientos.ts
- imprimir.ts
- swal.tsx
- sentry.ts
- Liquidaciones.tsx
- skeleton-dashboard.tsx
- ErrorBoundary.tsx
- Reportes.tsx
- medicamentos.ts
- app-smoke.spec.ts
- lazy-load.tsx
- setupTests.ts
- collapsible.tsx
- virtualized-list.tsx
- respaldo.ts
- use-intersection-observer.ts
- Los módulos
- vite-env.d.ts
- empresa.ts
- recalcularTrasGuardar
- auth.users
- vercel.json
- CLAUDE.md
- class-variance-authority
- embla-carousel-react
- PanelBoltonNance.tsx
- icono-desde-logo.ts
- public.recetas
- ⚖️ Control de Peso — Sistema de Gestión Antropométrica
- Badge
- FichaPaciente.tsx
- productividad.ts
- public.pacientes
- esquema.ts
- empresas.ts
- pagination.tsx
- build
- sheet.tsx
- Instalar el sistema para un consultorio nuevo
- armar-instalacion.mjs
- supabase
- navigation-menu.tsx
- public.pagos_presupuesto
- public.es_odonto_activo
- create-user/index.ts
- traerTodo
- base_schema.sql
- accordion.tsx
- respaldo-imagenes.test.ts
- hover-card.tsx
- combinedOptions
- cobros.ts
- esquema_completo.sql
- historial_procedimientos_y_archivos.sql
- useSaveOdontogramaRegistro
- public.ruta_de_mi_empresa
- public.cefalometria_estudios
- @radix-ui/react-aspect-ratio
- main.cjs

## God Nodes (most connected - your core abstractions)
1. `cn()` - 239 edges
2. `react` - 112 edges
3. `Button` - 99 edges
4. `lucide-react` - 66 edges
5. `FichaPaciente()` - 66 edges
6. `Input` - 56 edges
7. `Label()` - 50 edges
8. `useAuth()` - 47 edges
9. `Card()` - 43 edges
10. `CardContent()` - 43 edges

## Surprising Connections (you probably didn't know these)
- `3. Los totales guardados no se actualizan solos` --references--> `recalcularTotalesPresupuesto()`  [INFERRED]
  CLAUDE.md → src/api/odontologia.ts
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

## Communities (120 total, 25 thin omitted)

### Community 0 - "Button"
Cohesion: 0.27
Nodes (25): cambiarCorreoPropio(), Odontograma(), Button, Card(), CardContent(), CardDescription(), CardFooter(), CardHeader() (+17 more)

### Community 1 - "Citas.tsx"
Cohesion: 0.06
Nodes (58): anularConsulta(), AnularConsultaInput, anularReceta(), borrarCita(), citaTieneConsulta(), invalidarTodo(), MOTIVOS_ANULACION, restaurarConsulta() (+50 more)

### Community 2 - "header.tsx"
Cohesion: 0.07
Nodes (44): date-fns, fetchNotificaciones(), marcarLeida(), marcarTodasLeidas(), Notificacion, useMarcarLeida(), useMarcarTodasLeidas(), useNotificaciones() (+36 more)

### Community 3 - "periodontograma.ts"
Cohesion: 0.10
Nodes (17): DatosDiente, DatosPeriodontograma, fetchPeriodontogramas(), guardarPeriodontograma(), GuardarPeriodontogramaInput, MedicionSitio, NOMBRE_SITIO, periodoKeys (+9 more)

### Community 4 - "cn"
Cohesion: 0.06
Nodes (37): Avatar(), AvatarFallback(), AvatarImage(), BreadcrumbEllipsis(), BreadcrumbItem(), BreadcrumbLink(), BreadcrumbList(), BreadcrumbPage() (+29 more)

### Community 5 - "ui/sidebar.tsx"
Cohesion: 0.09
Nodes (31): Separator(), SidebarContent(), SidebarContext, SidebarContextProps, SidebarFooter(), SidebarGroup(), SidebarGroupAction(), SidebarGroupContent() (+23 more)

### Community 6 - "odontologia.ts"
Cohesion: 0.08
Nodes (43): ArchivoRadiografiaSubido, ConsentimientoPaciente, createConsentimiento(), createPacienteImagen(), createPresupuesto(), deletePresupuesto(), DetalleRealizadoFila, diaLocal() (+35 more)

### Community 7 - "hooks/use-toast.ts"
Cohesion: 0.08
Nodes (38): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+30 more)

### Community 8 - "cefalometria-calculos.ts"
Cohesion: 0.04
Nodes (60): Actualización cefalométrica estilo WebCeph e IA híbrida (2026-11-23), Cefalometría (revisado el 2026-09-30), ACB_OUTLINE_2, ACB_OUTLINE_3, ACB_REF_NA, ACB_REF_S, ACB_REF_SOR, ANALISIS_DE (+52 more)

### Community 9 - "preconsulta-dialog.tsx"
Cohesion: 0.17
Nodes (20): Cita, useGuardarPreconsulta(), PreconsultaDialog(), PreconsultaDialogProps, vacio(), ReagendarDialogProps, DEV_MODE, requireSanitizedValue() (+12 more)

### Community 10 - "Odontograma.tsx"
Cohesion: 0.10
Nodes (24): OdontogramaRegistro, DienteFiguraProps, tipoDeDiente(), TipoDiente, buscarEstado(), CaraDental, CARAS_DENTALES, EstadoDental (+16 more)

### Community 11 - "useAuth"
Cohesion: 0.16
Nodes (15): Ausencia, createAusencia(), CreateAusenciaInput, createHorario(), CreateHorarioInput, deleteAusencia(), deleteHorario(), DIAS_SEMANA (+7 more)

### Community 12 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, isolatedModules, jsx, lib, module (+13 more)

### Community 13 - "Usuarios.tsx"
Cohesion: 0.09
Nodes (28): Checkbox(), recordAuditAction(), recordUserAdminAction, logger, detalleDeError(), esRolAsignable(), estadoHttpDe(), FilaListaUsuarios (+20 more)

### Community 14 - "react"
Cohesion: 0.11
Nodes (26): lucide-react, react, AppLayout(), AppLayoutProps, ClinicalLayout(), clinicalNavigation, clinicalTools, getLogoPath() (+18 more)

### Community 15 - "cefalometria-ajuste.ts"
Cohesion: 0.20
Nodes (19): ajustarLineasALaPlaca(), completarConPlantillaDeformada(), crearDeformacion(), desenfocar(), ImagenGris, LINEAS_A_PEGAR, LINEAS_DE_PIEL, mediana() (+11 more)

### Community 16 - "Mantenimiento.tsx"
Cohesion: 0.18
Nodes (22): @tanstack/react-query, countCie10(), createCie10(), createEspecialidad(), createMedico(), CreateMedicoInput, CuentaVinculable, Especialidad (+14 more)

### Community 17 - "main.tsx"
Cohesion: 0.17
Nodes (12): claveTema(), Theme, ThemeContext, ThemeContextValue, ThemeProvider(), ThemeProviderProps, useTheme(), Toaster() (+4 more)

### Community 18 - "alert-dialog.tsx"
Cohesion: 0.20
Nodes (9): AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription(), AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay(), AlertDialogPortal() (+1 more)

### Community 19 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, build, build:electron, dev, electron:build:win, electron:dev, format, format:check (+11 more)

### Community 20 - "auth-context.tsx"
Cohesion: 0.13
Nodes (19): @testing-library/react, AuthContext, AuthContextType, AuthProvider(), DEFAULT_PERMISOS_CLINICA, EmpresaDeUsuario, esEstadoActivo(), MODULOS_CLINICA (+11 more)

### Community 21 - "supabase.ts"
Cohesion: 0.21
Nodes (14): AuthError, clearProjectStorage(), clearStorageKey(), getSupabaseAnonKey(), getSupabaseUrl(), globalForSupabase, handleAuthError(), initSupabaseClient() (+6 more)

### Community 22 - "instalacion_completa.sql"
Cohesion: 0.08
Nodes (43): clinicas_codigo_acceso_unico, notificaciones_user_idx, public.ausencias_medicos, public.cambiar_empresa(), public.cefalometria_estudios, public.cie10, public.citas, public.clinicas (+35 more)

### Community 23 - "App.tsx"
Cohesion: 0.18
Nodes (21): App(), AuthCallback, AuthRedirect(), Cefalometria, Citas, ConfigurarSupabase, ConfirmarCorreo, Dashboard (+13 more)

### Community 24 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 25 - "devDependencies"
Cohesion: 0.04
Nodes (80): author, description, devDependencies, autoprefixer@^10.4.20, baseline-browser-mapping@^2.10.0, @commitlint/cli@^18.4.3, @commitlint/config-conventional@^18.4.3, concurrently@^8.2.2 (+72 more)

### Community 26 - "CefalometriaEditor.tsx"
Cohesion: 0.13
Nodes (20): vitest, CefalometriaEditor(), estudio, Slider(), leerGrises(), alinearPlantillaASNaMe(), calcularSintesisRicketts(), detectarPuntosEnRadiografia() (+12 more)

### Community 27 - "ModalEditarEmpresa.tsx"
Cohesion: 0.23
Nodes (20): EmpresaDelSistema, useIngresosDueno(), ReagendarDialog(), ModalEditarEmpresa(), ModalEditarEmpresaProps, CommandDialog(), Dialog(), DialogContent() (+12 more)

### Community 28 - "menubar.tsx"
Cohesion: 0.12
Nodes (12): Menubar(), MenubarCheckboxItem(), MenubarContent(), MenubarItem(), MenubarLabel(), MenubarPortal(), MenubarRadioItem(), MenubarSeparator() (+4 more)

### Community 29 - "respaldo-imagenes.ts"
Cohesion: 0.17
Nodes (17): bajar(), BYTES_POR_PARTE, carpeta(), extension(), EXTENSIONES, Fila, leer(), limpiar() (+9 more)

### Community 30 - "multiempresa.sql"
Cohesion: 0.08
Nodes (17): public.dueno_entrar_empresa(), clinicas_codigo_acceso_unico, public.fn_codigo_acceso_clinica(), public.marca_publica(), trg_codigo_acceso_clinica, odontologia_precios_codigo_por_empresa, public.cambiar_empresa(), public.crear_empresa() (+9 more)

### Community 31 - "layout/sidebar.tsx"
Cohesion: 0.23
Nodes (14): achicarIcono(), achicarLogo(), procesarImagen(), useActualizarEmpresa(), DatosConsultorio(), armados, armar(), placas (+6 more)

### Community 32 - "@tanstack/react-query"
Cohesion: 0.14
Nodes (13): AGENTS.md — Reglas y Memoria del Proyecto Sanidad ISEPOL, Impresión y Exportación a PDF, Regla de Confidencialidad Gineco-Obstétrica, Roles y Matriz de Permisos Sanitarios, Suscripciones en Tiempo Real (Supabase Realtime), canalFalso, abrirCanal(), avisar (+5 more)

### Community 33 - "dependencies"
Cohesion: 0.02
Nodes (87): dependencies, clsx@^2.1.1, cmdk@1.0.4, date-fns@^4.1.0, date-fns-tz@^3.2.0, @emotion/react@^11.14.0, @emotion/styled@^11.14.1, @hookform/resolvers@^3.10.0 (+79 more)

### Community 34 - "Recetas.tsx"
Cohesion: 0.16
Nodes (14): emitirConNumero(), esConflictoDeNumero(), MAX_INTENTOS_NUMERO, siguienteNumero(), anularReceta(), createReceta(), CreateRecetaInput, FALTA_MIGRACION_RECETAS (+6 more)

### Community 35 - "carousel.tsx"
Cohesion: 0.19
Nodes (13): Carousel(), CarouselApi, CarouselContent(), CarouselContext, CarouselContextProps, CarouselItem(), CarouselNext(), CarouselOptions (+5 more)

### Community 36 - ".prettierrc.json"
Cohesion: 0.18
Nodes (10): arrowParens, bracketSpacing, endOfLine, jsxSingleQuote, plugins, printWidth, semi, singleQuote (+2 more)

### Community 37 - "cefalometria-ia.ts"
Cohesion: 0.19
Nodes (16): calcularBolton(), detectarContornoAnatomicoEnCanvas(), interpolarTablaBolton(), SintesisRicketts, convertirImagenABase64(), detectarPuntosConIA(), detectarPuntosVisionLocal(), generarInformeClinicoExpertoLocal() (+8 more)

### Community 38 - "Periodontograma.tsx"
Cohesion: 0.21
Nodes (13): calcularNIC(), resumirPeriodontograma(), DienteFigura(), esSuperior(), colorPS(), dienteVacio(), INF, Periodontograma() (+5 more)

### Community 39 - "cita-form.tsx"
Cohesion: 0.11
Nodes (42): evaluarDisponibilidad(), useAusencias(), useHorarios(), createPaciente(), CreatePacienteInput, desactivarPaciente(), esPacienteExterno(), fetchPacientes() (+34 more)

### Community 40 - "form.tsx"
Cohesion: 0.19
Nodes (12): @radix-ui/react-slot@1.1.1, @radix-ui/react-slot, FormControl(), FormDescription(), FormFieldContext, FormFieldContextValue, FormItem(), FormItemContext (+4 more)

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

### Community 45 - "imprimir.ts"
Cohesion: 0.13
Nodes (24): FILAS_NANCE, aclararColor(), getEmpresa(), DatosComprobantePagos, DatosImpresionPeriodontograma, DatosImpresionPresupuesto, DatosImpresionProductividad, DatosImpresionReceta (+16 more)

### Community 46 - "swal.tsx"
Cohesion: 0.31
Nodes (6): sweetalert2@^11.26.3, sweetalert2, ensureSwal(), sleep(), SwalLib, useSwal()

### Community 47 - "sentry.ts"
Cohesion: 0.14
Nodes (5): @sentry/react@^7.91.0, @sentry/tracing@^7.91.0, @sentry/react, @sentry/tracing, SentryErrorBoundary

### Community 48 - "Liquidaciones.tsx"
Cohesion: 0.24
Nodes (13): useMedicosActivos(), createLiquidacion(), fetchLiquidaciones(), Liquidacion, marcarLiquidacionPagada(), useCreateLiquidacion(), useLiquidaciones(), useMarcarLiquidacionPagada() (+5 more)

### Community 49 - "skeleton-dashboard.tsx"
Cohesion: 0.47
Nodes (8): SidebarMenuSkeleton(), SkeletonDashboard(), SkeletonLineChart(), SkeletonPieChart(), SkeletonStatsCard(), SkeletonTable(), SkeletonTableRow(), Skeleton()

### Community 50 - "ErrorBoundary.tsx"
Cohesion: 0.32
Nodes (5): ErrorBoundary, ErrorBoundaryProps, ErrorBoundaryState, esErrorDeVersionNueva(), recargarUnaVez()

### Community 51 - "Reportes.tsx"
Cohesion: 0.16
Nodes (20): fechaHoyISO(), fechaLocalISO(), esColumnaFaltante(), fetchPerfilProfesional(), guardarPerfilPropio(), PerfilProfesional, unirNombre(), usePerfilProfesional() (+12 more)

### Community 52 - "medicamentos.ts"
Cohesion: 0.26
Nodes (10): Lo que se hizo el 2026-08-06, fetchMiMedico(), alergiasEnConflicto(), buscarMedicamentos(), MedicamentoFrecuente, MEDICAMENTOS_FRECUENTES, normalizarTexto(), obtenerCategoriasMedicamentos() (+2 more)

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
Cohesion: 0.27
Nodes (10): CopiaSeguridad(), aplanar(), armarCsv(), celda(), descargarRespaldo(), Fila, generarRespaldo(), PLANILLAS (+2 more)

### Community 59 - "use-intersection-observer.ts"
Cohesion: 0.67
Nodes (3): useInfiniteScroll(), useIntersectionObserver(), UseIntersectionObserverProps

### Community 60 - "Los módulos"
Cohesion: 0.07
Nodes (28): 🫀 Anamnesis, 📐 Cefalometría, 📅 Citas, 📲 Envío por WhatsApp, 📋 Evolución, ✍️ Firmas, 🕐 Horarios, 🖼️ Imágenes (+20 more)

### Community 61 - "vite-env.d.ts"
Cohesion: 0.40
Nodes (4): *.css, ImportMeta, ImportMetaEnv, Window

### Community 62 - "empresa.ts"
Cohesion: 0.21
Nodes (19): ActualizarEmpresaInput, empresaKeys, fetchEmpresa(), guardarCache(), idEmpresaActiva(), leerCache(), marcaPublica(), recordarCodigoDe() (+11 more)

### Community 63 - "recalcularTrasGuardar"
Cohesion: 0.11
Nodes (18): Edge Functions: cambio de otra sesión, corregido (2026-10-12), El dueño entra a cada consultorio UNA vez (2026-10-12) — LEER, Revisión del 2026-10-12, addPagoPresupuesto(), addPresupuestoDetalle(), deletePagoPresupuesto(), deletePresupuestoDetalle(), recalcularTotalesPresupuesto() (+10 more)

### Community 64 - "auth.users"
Cohesion: 0.15
Nodes (14): public.agregar_a_empresa(), trg_crear_perfil_nuevo_usuario, public.es_odonto_admin(), public.fn_crear_perfil_nuevo_usuario(), public.profiles, public.user_roles, trg_crear_perfil_nuevo_usuario, public.agregar_a_empresa() (+6 more)

### Community 66 - "CLAUDE.md"
Cohesion: 0.08
Nodes (24): 1. Los ids son UUID, el código heredado los trata como números, 2. RLS activado sin políticas significa "cerrado para todos", 3. Los totales guardados no se actualizan solos, 4. Módulos que fingían funcionar, 5. Faltan columnas que el código pide, Cefalometría: Importar puntos (2026-12-04), Cefalometría: líneas corregibles a mano (2026-12-04), Comandos (+16 more)

### Community 67 - "class-variance-authority"
Cohesion: 0.33
Nodes (7): class-variance-authority@^0.7.1, class-variance-authority, ToggleGroup(), ToggleGroupContext, ToggleGroupItem(), Toggle(), toggleVariants

### Community 68 - "embla-carousel-react"
Cohesion: 0.06
Nodes (18): embla-carousel-react@8.5.1, grapify@^1.0.7, pg@^8.22.0, @radix-ui/react-context-menu@2.2.4, @radix-ui/react-popover@1.1.4, @radix-ui/react-slider@1.2.2, @radix-ui/react-toggle@1.1.1, tailwind-merge@^2.5.5 (+10 more)

### Community 69 - "PanelBoltonNance.tsx"
Cohesion: 0.12
Nodes (22): DIENTES_INF_12, DIENTES_INF_6, DIENTES_SUP_12, DIENTES_SUP_6, FilaUap, numOrUndef(), PanelBoltonNance(), PanelBoltonNanceProps (+14 more)

### Community 70 - "icono-desde-logo.ts"
Cohesion: 0.20
Nodes (18): buscarSimbolo(), cargarImagen(), finDelPrimerBloque(), fondoQueContrasta(), iconoConInicial(), iconoDesdeLogo(), ImagenRGBA, inicialDe() (+10 more)

### Community 71 - "public.recetas"
Cohesion: 0.15
Nodes (15): public.evoluciones_clinicas, public.fn_calcular_total_liquidacion(), public.liquidaciones_odontologos, public.periodontogramas, public.sillones_dentales, trg_calcular_total_liquidacion, medicos_user_id_unico, medicos_documento_unico (+7 more)

### Community 72 - "⚖️ Control de Peso — Sistema de Gestión Antropométrica"
Cohesion: 0.12
Nodes (10): 📜 Comandos, ⚖️ Control de Peso — Sistema de Gestión Antropométrica, 🔐 Datos sensibles, 📦 Despliegue, 📚 Documentación, 🧩 Módulos, 🚀 Puesta en marcha, 🛠️ Stack (+2 more)

### Community 73 - "Badge"
Cohesion: 0.11
Nodes (33): RFC-4122, CefalometriaNoInstaladaError, comprimir(), eliminarEstudioCefalometrico(), esRutaDeposito(), getEstudiosPorPaciente(), guardarEstudioCefalometrico(), obtenerUrlImagen() (+25 more)

### Community 74 - "FichaPaciente.tsx"
Cohesion: 0.15
Nodes (30): sonner, useMiMedico(), createEvolucion(), EvolucionClinica, fetchEvoluciones(), useCreateEvolucion(), useEvoluciones(), uploadImagenFile() (+22 more)

### Community 75 - "productividad.ts"
Cohesion: 0.17
Nodes (14): AtencionProductividad, diaSiguiente(), EvolucionFila, fetchProduccionDental(), FiltrosProductividad, formatSexo(), horaDe(), ProduccionDental (+6 more)

### Community 76 - "public.pacientes"
Cohesion: 0.25
Nodes (14): pacientes_documento_por_empresa, public.ruta_de_mi_empresa(), public.consentimientos_paciente, public.fn_actualizar_saldo_presupuesto(), public.fn_actualizar_total_presupuesto(), public.odontograma_registros, public.odontologia_precios, public.paciente_anamnesis (+6 more)

### Community 77 - "esquema.ts"
Cohesion: 0.42
Nodes (8): actualizarEmpresa(), avisarEsquemaFaltante(), ErrorSupabase, esColumnaInexistente(), esTablaInexistente(), faltaEnElEsquema(), _resetAvisosEsquema(), yaAvisado

### Community 78 - "empresas.ts"
Cohesion: 0.16
Nodes (16): actualizarEmpresaPorId(), ActualizarEmpresaPorIdInput, clave, darAdministrador(), entrarAEmpresa(), faltaMigracionIngreso(), IngresoDueno, limpiarMarcaYCambiarA() (+8 more)

### Community 79 - "pagination.tsx"
Cohesion: 0.28
Nodes (7): Pagination(), PaginationContent(), PaginationEllipsis(), PaginationLink(), PaginationLinkProps, PaginationNext(), PaginationPrevious()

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
Cohesion: 0.12
Nodes (12): carpeta, destino, existentes, ORDEN, partes, raiz, sinClasificar, SOLO_MOVA_DENT (+4 more)

### Community 84 - "supabase"
Cohesion: 0.22
Nodes (7): react-router-dom, ProtectedRoute(), ProtectedRouteProps, SinAcceso(), authState, liquidacionesComo(), supabase

### Community 85 - "navigation-menu.tsx"
Cohesion: 0.24
Nodes (9): NavigationMenu(), NavigationMenuContent(), NavigationMenuIndicator(), NavigationMenuItem(), NavigationMenuLink(), NavigationMenuList(), NavigationMenuTrigger(), navigationMenuTriggerStyle (+1 more)

### Community 86 - "public.pagos_presupuesto"
Cohesion: 0.33
Nodes (9): public.fn_actualizar_saldo_presupuesto(), public.fn_actualizar_total_presupuesto(), public.odontologia_precios, public.pagos_presupuesto, public.presupuesto_detalles, public.presupuestos, trg_actualizar_saldo_presupuesto, trg_actualizar_total_presupuesto (+1 more)

### Community 87 - "public.es_odonto_activo"
Cohesion: 0.32
Nodes (3): public.es_odonto_activo(), public.es_odonto_prescriptor(), public.fn_misma_empresa()

### Community 88 - "create-user/index.ts"
Cohesion: 0.25
Nodes (3): CORS, ROLES_VALIDOS, CORS

### Community 89 - "traerTodo"
Cohesion: 0.40
Nodes (3): fetchAusencias(), FILAS_POR_TANDA, traerTodo()

### Community 90 - "base_schema.sql"
Cohesion: 0.50
Nodes (7): public.ausencias_medicos, public.citas, public.clinicas, public.especialidades, public.horarios_medicos, public.medicos, public.pacientes

### Community 91 - "accordion.tsx"
Cohesion: 0.40
Nodes (3): AccordionContent(), AccordionItem(), AccordionTrigger()

### Community 92 - "respaldo-imagenes.test.ts"
Cohesion: 0.40
Nodes (3): paciente, ROTAS, TABLAS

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
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 629 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Button`, `Citas.tsx`, `header.tsx`, `periodontograma.ts`, `cn`, `ui/sidebar.tsx`, `hooks/use-toast.ts`, `preconsulta-dialog.tsx`, `Odontograma.tsx`, `Usuarios.tsx`, `Mantenimiento.tsx`, `main.tsx`, `alert-dialog.tsx`, `auth-context.tsx`, `App.tsx`, `devDependencies`, `CefalometriaEditor.tsx`, `ModalEditarEmpresa.tsx`, `menubar.tsx`, `layout/sidebar.tsx`, `@tanstack/react-query`, `dependencies`, `carousel.tsx`, `Periodontograma.tsx`, `cita-form.tsx`, `form.tsx`, `drawer.tsx`, `swal.tsx`, `Liquidaciones.tsx`, `ErrorBoundary.tsx`, `Reportes.tsx`, `lazy-load.tsx`, `virtualized-list.tsx`, `respaldo.ts`, `use-intersection-observer.ts`, `empresa.ts`, `class-variance-authority`, `PanelBoltonNance.tsx`, `Badge`, `FichaPaciente.tsx`, `pagination.tsx`, `sheet.tsx`, `supabase`, `navigation-menu.tsx`, `accordion.tsx`, `hover-card.tsx`?**
  _High betweenness centrality (0.154) - this node is a cross-community bridge._
- **What connects `RFC-4122` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Citas.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06196291270918137 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `Button`, `Citas.tsx`, `header.tsx`, `ui/sidebar.tsx`, `hooks/use-toast.ts`, `Odontograma.tsx`, `Usuarios.tsx`, `react`, `alert-dialog.tsx`, `CefalometriaEditor.tsx`, `ModalEditarEmpresa.tsx`, `menubar.tsx`, `carousel.tsx`, `cita-form.tsx`, `form.tsx`, `drawer.tsx`, `skeleton-dashboard.tsx`, `Reportes.tsx`, `class-variance-authority`, `Badge`, `FichaPaciente.tsx`, `pagination.tsx`, `sheet.tsx`, `navigation-menu.tsx`, `accordion.tsx`, `hover-card.tsx`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Should `header.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07431693989071038 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `CefalometriaEditor.tsx` to `Citas.tsx`, `periodontograma.ts`, `preconsulta-dialog.tsx`, `Odontograma.tsx`, `cefalometria-ajuste.ts`, `auth-context.tsx`, `devDependencies`, `ModalEditarEmpresa.tsx`, `main.cjs`, `@tanstack/react-query`, `Recetas.tsx`, `cefalometria-ia.ts`, `imprimir.ts`, `Liquidaciones.tsx`, `ErrorBoundary.tsx`, `medicamentos.ts`, `setupTests.ts`, `respaldo.ts`, `empresa.ts`, `recalcularTrasGuardar`, `icono-desde-logo.ts`, `productividad.ts`, `esquema.ts`, `empresas.ts`, `armar-instalacion.mjs`, `supabase`, `traerTodo`, `respaldo-imagenes.test.ts`, `cobros.ts`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `periodontograma.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09782608695652174 - nodes in this community are weakly interconnected._