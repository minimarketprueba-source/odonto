# CLAUDE.md

Guía para Claude Code (claude.ai/code) al trabajar en este repositorio.

> **El usuario prefiere respuestas en español. No es programador**: espera que Claude implemente, pruebe y publique los cambios por él, con explicaciones claras y sin jerga. Trabaja también desde el celular.

**CONSULTORIO ODONTOLÓGICO MOVA DENT** — sistema de gestión dental: pacientes, odontograma, periodontograma, agenda, presupuestos, pagos, recetas y reportes. SPA React desplegada en Vercel sobre Supabase.

**El nombre y los datos del consultorio salen de la base** (tabla `clinicas`) y se editan en Mantenimiento → Consultorio. Antes estaban escritos a mano en 13 lugares y cambiarlos obligaba a encontrarlos todos. No volver a escribir el nombre literal en ningún archivo:

- En componentes de React: `useEmpresa()` de `src/api/empresa.ts`.
- En código que no es React (los impresos): `getEmpresa()` de `src/lib/clinica.ts`.
- `EMPRESA_PREDETERMINADA` es solo el respaldo mientras la consulta no contestó.

**Es odontología pura.** Nació como clon de un sistema médico policial (Sanidad ISEPOL) que a su vez venía de otro de control de peso, y arrastra restos de ambos. Cuando aparezca algo de enfermería, reposos, cadetes, salvoconductos o urgencias: **es herencia, no funcionalidad**. El usuario lo confirmó expresamente el 2026-08-05.

---

## Estado actual (2026-08-05) — LEER PRIMERO

### Dónde está todo

- **App en vivo**: https://odonto-pied.vercel.app
- **Base de datos**: proyecto Supabase `othuhgapvnpdjhartrut` (URL y anon key por defecto en `src/lib/supabase.ts`; no hacen falta variables de entorno en Vercel).
- **Repositorios** — hay **dos**, y hay que empujar a los dos:
  - `Hmoreno2023/odonto` → **es el que despliega Vercel** (remoto `vercel`)
  - `minimarketprueba-source/odonto` → remoto `origin`
- **Proyecto en Vercel**: `minimarketprueba-2203s-projects/odonto`.

### Cuentas

| Correo | Rol |
|---|---|
| `medico@odonto.com` | Odontólogo |
| `admin@odonto.com` | Administrador |
| `recepcion@odonto.com` | Recepción |
| `asistente@odonto.com` | Asistente dental |

**Las contraseñas ya no son las de prueba.** El 2026-08-05 se cambiaron por API admin y se le pasaron al usuario por chat; la de admin la cambió él antes. **No van en este archivo**: es un repositorio de GitHub. Si hace falta reponer una, se resetea por API admin con la service_role key (se la pide al usuario, no se guarda en ningún archivo).

**Registro público**: cerrado por los dos lados. En la app (sin enlace, y `/auth/sign-up` redirige al login) y en Supabase. Verificado el 2026-08-06 sin tocar nada:

```bash
curl -s "https://othuhgapvnpdjhartrut.supabase.co/auth/v1/settings" -H "apikey: <anon key>"
# disable_signup: true   → cerrado
# mailer_autoconfirm: false → la confirmación de correo sigue pedida
```

Ese endpoint es la forma de comprobar la configuración de autenticación sin abrir el panel y sin crear ninguna cuenta de prueba.

**Las cuentas nuevas se crean con la Edge Function `create-user`**, que las marca como confirmadas (`email_confirm: true`). Por eso la confirmación de correo, que sigue activada, ya no traba nada: los correos son de un dominio inventado (`@odonto.com`) y el mail nunca llegaría.

### Datos cargados (2026-08-05)

3 pacientes reales, 8 especialidades odontológicas, 1 clínica, **32 tarifas propias de la clínica** (cargadas por la usuaria el 2026-08-05), 3 sillones. **0 odontólogos**: el usuario todavía no cargó su ficha, y de eso dependen la firma de la agenda y de los registros.

### Migraciones (`supabase/migrations/`)

Se aplican pegándolas en el SQL Editor del panel de Supabase; todas son idempotentes.

| Archivo | Qué hace | Estado |
|---|---|---|
| `base_schema.sql`, `odontologia_setup.sql`, `dentalink_upgrade.sql` | Tablas clínicas dentales | Aplicadas |
| `auth_roles_setup.sql` | `profiles`, `user_roles`, RLS y `es_odonto_admin()` | Aplicada |
| `esquema_completo.sql` | Columnas y tablas que el código pedía y no existían | Aplicada |
| `rls_completo.sql` | Permisos de acceso a los datos | Aplicada |
| `recetas.sql` | `recetas` + `receta_items`, correlativo único y `es_odonto_prescriptor()` | Aplicada 2026-08-06 |
| `empresa.sql` | `ruc` y `logo_url` en `clinicas`, lectura pública, escritura solo admin | Aplicada 2026-08-06 |
| `empresa_nombre_inicial.sql` | Corrige el nombre viejo que había quedado en la fila | Aplicada 2026-08-06 |
| `medicos_vinculo_unico.sql` | Índice único: una cuenta, una sola ficha de odontólogo | Aplicada 2026-08-06 |
| `cefalometria_setup.sql` | `cefalometria_estudios` + depósito PRIVADO `cefalometria` para radiografías y fotos | Aplicada 2026-09-30 |
| `historial_procedimientos_y_archivos.sql` | `fecha_realizado` en tratamientos + depósito PRIVADO `radiografias` (imágenes y PDF de la ficha) | Aplicada 2026-09-30 |
| `marca_mova_dent_icono.sql` | **Solo Mova Dent**: guarda su ícono en su base (el de fábrica pasó a ser genérico) | Aplicada 2026-10-02 (por API) |
| `reparar_cuentas_rotas.sql` | Pone '' en columnas de `auth.users` que estaban en NULL (cuentas creadas con INSERT directo) | Aplicada 2026-10-02 |
| `multiempresa.sql` | Varias empresas en una sola base: `clinica_id` obligatorio en todo, reglas por empresa, `sistema_duenos` | Aplicada 2026-10-02 |
| `tiempo_real.sql` | Agrega las 9 tablas dentales a la publicación `supabase_realtime` (avisos en vivo entre computadoras) | Aplicada 2026-10-12 (las 9 confirmadas) |
| `liquidaciones_solo_admin.sql` | Liquidaciones de honorarios: solo el administrador lee y escribe (reemplaza la regla común de multiempresa) | Aplicada 2026-10-12 (4 reglas confirmadas) |
| `marca_publica.sql` | Código de acceso por consultorio (`?c=movadent`) y `marca_publica()`: logo en la pantalla de ingreso para todos | Aplicada 2026-10-12 (movadent, sonrisas; probada en vivo) |
| `dueno_ingreso_unico.sql` | El dueño entra a cada consultorio UNA vez (`dueno_entrar_empresa` / `dueno_salir_empresas`); redefine `agregar_a_empresa` | Aplicada 2026-10-12 (0 membresías del dueño; funciones cerradas a anon) |
| `dueno_ingreso_permanente.sql` | Corrige la anterior: al entrar, el dueño queda como admin PERMANENTE; `dueno_salir_empresas()` sin efecto; anota ingresos faltantes | Aplicada 2026-10-14 (Sonrisas admin, sin ingreso anotado: entró por la create-user vieja). Falta re-correrla para anotarlo |
| `claves_api_sistema.sql` | Tabla cerrada `sistema_claves_api` + RPCs `guardar_clave_api` (solo dueño) y `estado_claves_api` (enmascarada) para compartir claves API sin exponerlas al navegador | Aplicada 2026-12-04 (tabla cerrada, RLS y RPCs verificados; Edge Function `gemini-proxy` publicada y activa) |

---

## Las cinco trampas de este proyecto

Todo lo que se rompió esta sesión salió de estas cinco cosas. Antes de tocar algo, revisar si aplica.

### 1. Los ids son UUID, el código heredado los trata como números

`Number(id)` o `parseInt(id)` sobre un UUID da **NaN**, y `Number(x) || null` da **null**. Eso rompía agendar citas, elegir sillón, cargar tratamientos, los filtros de Reportes y la página de Horarios entera.

**El caso más grave**: `CLINICA_ID` valía `1` y la columna es UUID → la base rechazaba **todo** intento de guardar un paciente o una cita con `invalid input syntax for type uuid: "1"`. Hoy vale el UUID de la clínica única (`src/api/pacientes.ts`); si se cambia allá, cambiarlo en `esquema_completo.sql`.

**Nunca convertir un id a número.** Comparar con `String(a) === String(b)`.

### 2. RLS activado sin políticas significa "cerrado para todos"

Las tablas quedaron con Row Level Security prendido y **sin ninguna regla**: la app entraba, no veía nada y no podía guardar. En Postgres eso no es "abierto", es "cerrado".

Y al revés: las migraciones dentales habían creado políticas `FOR ALL TO authenticated USING (true)`, que significan **cualquiera que esté logueado**, sin rol ni estado. Como las reglas se SUMAN, anulaban el criterio real. **Verificado**: una cuenta sin ningún rol podía escribir en las tablas clínicas. `rls_completo.sql` las quitó y dejó 4 reglas por tabla (`es_odonto_activo()` para leer y escribir, admin para borrar).

Al agregar una tabla, agregarla también a la lista de `rls_completo.sql`.

⚠️ **`recetas` y `receta_items` son la excepción**: no van en esa lista. Sus reglas están en `recetas.sql` y el INSERT es más estricto que el genérico — solo el rol `medico` (`es_odonto_prescriptor()`), porque la receta lleva firma y registro profesional. Si se las agrega al bucle de `rls_completo.sql`, recepción pasaría a poder emitir recetas.

### 3. Los totales guardados no se actualizan solos

`presupuestos.total` y `saldo_pendiente` son columnas guardadas. Nadie las recalculaba: un pago de 250.000 ₲ figuraba en el historial y "Total Abonado" seguía en 0 ₲.

`recalcularTotalesPresupuesto()` (`src/api/odontologia.ts`) corre al agregar, editar o borrar un procedimiento o un pago. **Recalcula desde cero**, no suma sobre lo anterior, para que un borrado no desfase el saldo para siempre. La pantalla además calcula los totales de lo que muestra, así lo de arriba siempre coincide con las listas de abajo.

### 4. Módulos que fingían funcionar

El periodontograma tenía un `setTimeout` que avisaba *"guardado correctamente"* **sin escribir nada**. Reportes consultaba tablas de un sistema médico que en esta base no existen, así que salía vacío para siempre.

Si una pantalla parece funcionar, verificar que **de verdad escriba en la base**.

### 5. Faltan columnas que el código pide

El código viene de un sistema con más campos. `src/lib/esquema.ts` distingue **tabla** faltante (`PGRST205`/`42P01`) de **columna** faltante (`PGRST204`/`42703`) — se diferencian en un dígito y confundirlos manda a crear algo que ya existe. `avisarEsquemaFaltante()` avisa **una vez** por problema, no una por consulta.

---

## Lo que se hizo el 2026-08-04/05

Arrancó con "no puedo iniciar sesión" y terminó con el sistema funcionando de punta a punta. 16 commits.

**Acceso y despliegue**
- La app apuntaba a la base de Sanidad, donde no existe ninguna tabla dental. Se la conectó a la propia.
- Faltaban `profiles` y `user_roles`: sin ellas se entraba y aparecía "Sin acceso".
- Vercel desplegaba desde otro repositorio y bloqueaba los commits porque el correo del autor (`dev@odonto.com`) no correspondía a ninguna cuenta de GitHub. **Corrección 2026-09-30**: el plan Hobby de Vercel SOLO publica commits cuyo autor es la cuenta de GitHub vinculada a Vercel, que es `minimarketprueba-source` (Account Settings → Authentication). Firmando como `Hmoreno2023` quedaron bloqueadas todas las publicaciones del 15 al 30 de septiembre sin que nadie lo notara. Git local firma ahora con `312532996+minimarketprueba-source@users.noreply.github.com`. Después de cada push, confirmar con `gh api repos/Hmoreno2023/odonto/commits/<sha>/status` que diga `success`.

**Odontograma** (`src/components/odontograma/`)
- Barra de herramientas con estado activo: se elige una vez y se marca con un clic, como con el lápiz rojo en el papel.
- Dientes con forma anatómica según el tipo (`diente-figura.tsx`); las raíces apuntan como en la boca y la arcada inferior está espejada.
- **Nada se guarda hasta apretar Guardar**: antes cada clic escribía en la historia clínica y un error quedaba asentado. Las marcas pendientes se ven punteadas, se deshacen volviendo a marcar, y avisa si se sale sin guardar.

**Presupuestos y pagos**
- El pago no bajaba el saldo (ver trampa 3).
- **Importe editable**: el costo se tomaba fijo de la tarifa. El usuario cobra distinto según el paciente (una extracción de diente de leche a 120, 150 o 180). Ahora la tarifa se propone y el importe se cambia.
- Botón **Imprimir** del presupuesto: la función existía pero ningún botón la llamaba.
- **Comprobante de pagos** y **envío por WhatsApp** (`src/lib/estado-cuenta.ts`): abre el chat del paciente con el estado de cuenta escrito. `telefonoParaWhatsApp()` pasa `0983559700` a `595983559700`; un número corto se descarta en vez de abrir un chat ajeno. **Ninguno de los dos lleva datos clínicos**: un WhatsApp puede terminar en cualquier pantalla.

**Periodontograma** (`src/api/periodontograma.ts`)
- Registro real con el protocolo de **seis sitios por diente**; sondear menos subregistra la enfermedad.
- Índices que se miran para decidir el tratamiento: % de sangrado y de placa, bolsas 4-5 y ≥6 mm, PS promedio. **Los dientes ausentes no entran en los porcentajes**: contarlos bajaría el índice y el paciente parecería más sano.
- Cada guardado crea un registro nuevo y el sondaje de hoy arranca con el anterior, que es como se controla la evolución.

**Otros**
- **Reportes** reescrito sobre `evoluciones_clinicas`, `presupuestos` y `pagos_presupuesto`. Se corrigieron tres errores de fondo: faltaba el último día del período, un plan rechazado contaba como deuda, y la planilla impresa salía mal numerada al filtrar.
- **Alta de odontólogos**: faltaban columnas en `medicos` y no había forma de vincular la ficha con la cuenta. De ese vínculo dependen la firma fija en la agenda y "Mi perfil".
- **Mi perfil**: teléfono y cambio de correo. El campo de teléfono existía pero solo dentro de una tarjeta que aparece si hay ficha de odontólogo, que administración no tiene.
- **Limpieza**: se quitaron 1.249 líneas de 10 impresos del sistema médico anterior que no usaba ninguna pantalla.

---

## Lo que se hizo el 2026-08-06

**Recetario** (`src/api/recetas.ts`, `src/components/pacientes/Recetas.tsx`)

El módulo existía desde el clon del sistema policial pero **nunca funcionó**:
las tablas no existían en esta base (verificado, `PGRST205`) y ningún
componente lo importaba. Además declaraba los ids como `number` cuando son
UUID. Tres decisiones que no conviene deshacer sin entender por qué:

1. **El aviso de alergias** (`alergiasEnConflicto` en `src/lib/medicamentos.ts`)
   cruza lo recetado con la anamnesis antes de emitir. El caso que lo justifica
   es la amoxicilina: no dice "penicilina" en ninguna parte del nombre, pero lo
   es, y esa alergia se cargó meses atrás en otra pestaña. **Avisa, no bloquea**:
   la decisión es del profesional.
2. **Se anula, no se borra.** La receta anulada conserva su número, como el
   talonario de papel. Si desapareciera, el correlativo quedaría con un hueco
   imposible de explicar.
3. **Emitir es solo del rol `medico`**, y eso lo hace cumplir la base, no la
   pantalla (ver la trampa 2).

**Datos del consultorio editables** (`src/api/empresa.ts`)

Se pidió "una tabla `empresa` nueva" y **no se hizo**: `clinicas` ya existía con
nombre, dirección, teléfono y email, y todas las tablas apuntan a ella por
`clinica_id`. Una tabla paralela dejaría dos lugares diciendo cuál es el
consultorio. Se le agregaron `ruc` y `logo_url`.

`clinicas` se lee **sin haber iniciado sesión** (política `TO anon`): el nombre
y el logo se muestran en el login, que es anterior a tener cuenta. No hay
ningún dato de pacientes en esa tabla.

**Alta de usuarios**: no funcionaba por dos motivos independientes — la pantalla
armaba la URL con `import.meta.env.VITE_SUPABASE_URL`, que en Vercel no está
definida, y la Edge Function `create-user` nunca existió (`404`). Se arregló lo
primero y se escribió la función; falta publicarla desde el panel.

**Vínculo ficha ↔ cuenta**: la pantalla ya impedía reasignar una cuenta tomada,
pero la base no. Con dos fichas apuntando a la misma cuenta, `fetchMiMedico()`
reventaba y el odontólogo quedaba sin recetas, sin firma y sin «Mi perfil».
Se agregó un índice único y la consulta ya no usa `.maybeSingle()`.


## MULTIEMPRESA en una sola base (2026-10-01) — LEER ANTES DE TOCAR PERMISOS

El mismo día el usuario primero eligió "una copia por consultorio" y después lo
cambió: **varias empresas en la MISMA base**, con todo atado a la empresa
(usuarios, pacientes, todo). Lo de las copias separadas (instalador, guía) sigue
sirviendo para una instalación aparte, pero lo normal es sumar empresas desde la
pantalla **Empresas**. Decisiones del usuario:

- **Las empresas las crea solo el dueño del sistema** (`sistema_duenos`,
  pantalla `/empresas`). El usuario pidió que sea una cuenta APARTE de la de
  Karen: el único dueño es **superadmin1@odonto.com**, y se la sacó de Mova
  Dent (no ve pacientes). superadmin2 sigue como superadmin de Mova Dent.
  Karen (`karynair91@gmail.com`) es admin de Mova Dent.
- **Cuentas creadas con INSERT directo en `auth.users` quedan rotas**
  ("Database error loading user") y además rompen la lista de usuarios del
  panel entera. Las superadmin1/2 estaban así hasta el 2026-10-02. Crear
  cuentas SIEMPRE con la API admin o la Edge Function `create-user`.
- **El dueño NO ve pacientes.** Ser dueño solo permite crear empresas y darles
  administrador. Ver fichas exige ser miembro de la empresa.
- **Una persona puede trabajar en varias empresas** con un rol en cada una:
  `user_roles` tiene una fila por persona Y empresa (clave
  `(user_id, clinica_id)`). La empresa activa está en
  `profiles.clinica_activa`; se cambia con `cambiar_empresa()` y la app se
  recarga entera.
- **Login genérico**: `clinicas` ya no se lee sin sesión; el login muestra la
  última marca guardada en esa computadora (`odonto-empresa-v1`) o la neutra.

Cómo funciona (`supabase/migrations/multiempresa.sql`):

- **`mi_clinica_id()`** es la empresa activa. Todas las reglas son
  `clinica_id = (SELECT mi_clinica_id()) AND es_odonto_activo()` (borrar:
  `es_odonto_admin()`). `es_odonto_activo/admin/prescriptor` miran el rol EN
  LA EMPRESA ACTIVA. La regla de `user_roles` deja ver solo la fila de la
  empresa activa: por eso la app sigue leyendo "mi rol" con `.maybeSingle()`.
- **`clinica_id` lo pone la BASE** (`DEFAULT mi_clinica_id()`). La app NO lo
  manda en ningún insert. `CLINICA_ID_UNICA_LEGADO` existe solo como respaldo
  de lectura para una base sin multiempresa: NUNCA usarlo en un insert.
- **`fn_misma_empresa`** (trigger): un registro no puede apuntar a otro de
  otra empresa (un pago a un presupuesto ajeno, etc.). Las FK de Postgres no
  miran empresas.
- **Únicos por empresa**: cédula del paciente, número de receta (cada empresa
  su talonario), código de arancel, ficha de odontólogo por cuenta.
- **Archivos**: `ruta_de_mi_empresa(name)`: la primera carpeta es un paciente
  de mi empresa o el id de mi empresa.
- **Al crear una empresa** (`crear_empresa()` → trigger) se cargan las 8
  especialidades y un sillón. Los aranceles no.
- **Edge Functions**: `create-user` crea en la empresa activa (o en la que
  diga `clinica_id` si llama un dueño); si el correo ya tiene cuenta, la SUMA
  sin tocar su contraseña. `update-user-password` solo cambia contraseñas de
  gente de la empresa del admin y que NO trabaje en otra (si no, el admin de un
  consultorio podría tomar una cuenta de otro). `gemini-proxy` lee la clave
  `gemini` de `sistema_claves_api` (sin exponerla al navegador) y ejecuta las
  consultas de cefalometría e informes para usuarios activos y dueño.

⚠️ **Las migraciones anteriores a esta tienen un FRENO** al principio: se niegan
a correr si existe `sistema_duenos`, porque recrearían reglas sin empresa
(`USING (true)` en `odontologia_setup.sql`, `es_odonto_activo()` vieja en
`rls_completo.sql`…) y, como las reglas se SUMAN, abrirían los pacientes de
todas las empresas. Un cambio de permisos nuevo va en una migración NUEVA que
respete `mi_clinica_id()`, nunca reeditando las viejas.

**Probado en vivo** el 2026-10-02: el dueño entra, no ve pacientes y crea
empresas desde la pantalla; una persona en dos empresas ve solo la activa y
el selector cambia lo que ve; Karen y el odontólogo de Mova Dent siguen
viendo sus 16 pacientes y nada de las empresas de prueba (borradas después).

**Probado** el 2026-10-01 con PGlite (Postgres en memoria): actualización de
una base con datos como la de Mova Dent (no se pierde nada, todos siguen
entrando), ~40 intentos de una empresa de ver o tocar lo de otra (todos
rechazados) e instalador desde cero dos veces. El script está en el scratchpad
de esa sesión; lo esencial: crear dos empresas, gente en cada una y una persona
en ambas, y probar ver/insertar/modificar/borrar cruzado como cada una.

### Copias separadas (instalación aparte)

Guía: `docs/INSTALAR-NUEVO-CONSULTORIO.md`.

- **Nada de Mova Dent en el código.** La marca de cada consultorio vive en SU
  tabla `clinicas`. Los valores de fábrica (`EMPRESA_PREDETERMINADA`,
  `ICONO_PREDETERMINADO` = `public/icono-consultorio.svg`) son neutros: sin
  logo, los papeles salen solo con el nombre. Las pruebas de
  `clinica.test.ts` controlan que no se cuele "mova" ni su teléfono, que
  hasta el 2026-10-01 salía escrito a mano en el encabezado de TODOS los
  impresos, ignorando el teléfono cargado.
- **`CLINICA_ID` fijo sirve para todos**: cada copia tiene su base, así que
  el mismo UUID no choca. No hace falta cambiarlo por consultorio.
- **La base se elige con `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`** en
  el proyecto de Vercel de cada copia. Sin ellas, `src/lib/supabase.ts` cae a
  la base de Mova Dent; por eso `vite.config.ts` hace FALLAR la publicación
  en Vercel si faltan, salvo en el dominio de Mova Dent.
- **Instalador**: `supabase/instalacion_completa.sql`, GENERADO con
  `npm run instalacion` (`scripts/armar-instalacion.mjs`). Al agregar una
  migración, sumarla a ORDEN (o a SOLO_MOVA_DENT si es un dato de Mova Dent) y
  regenerar; el script se niega a seguir si hay una sin clasificar. Probado el
  2026-10-01 sobre un Postgres vacío (PGlite) con stubs de auth y storage:
  corre dos veces sin error, 27 tablas, ninguna sin RLS ni sin reglas, un
  admin carga pacientes y una cuenta sin rol no ve nada. `rls_completo.sql`
  va dos veces: antes de `esquema_completo.sql` (que ya usa
  `es_odonto_activo()`) y al final (para las tablas creadas después).
- **Las migraciones NO llegan solas**: cada archivo nuevo de
  `supabase/migrations/` hay que ejecutarlo en la base de CADA consultorio.

## Revisión del 2026-10-12

- **Liquidaciones nunca pudo guardar**: hacía `Number(medicoId)` sobre un UUID
  (trampa 1). Además "Imprimir recibo" era `window.print()` (salía la pantalla
  entera); ahora hay un recibo de verdad (`imprimirReciboLiquidacion`).
  La producción se sigue escribiendo a mano.
- **Recálculo de saldos** (trampa 3): si fallaba la lectura de procedimientos o
  pagos, se grababa total 0 y saldo 0 encima del plan. Ahora no escribe nada.
  Y si el pago se guarda pero el recálculo falla, ya NO se informa como error
  (`recalcularTrasGuardar`): la gente volvía a apretar y el pago quedaba doble.
- **OJO, sin verificar**: `odontologia_setup.sql` también crea triggers que
  recalculan los totales en la base (`trg_actualizar_saldo_presupuesto`,
  `trg_actualizar_total_presupuesto`). Si están activos en vivo, el cálculo
  se hace dos veces (da lo mismo, pero sobra uno).
- `handleDbError` de `odontologia.ts` decía "la tabla no existe" también
  cuando faltaba una columna (trampa 5). Ahora usa `src/lib/esquema.ts`.

- **Avisos en vivo** (`use-realtime-subscriptions.ts`): se escuchaban 6 tablas
  del sistema policial y solo `citas` existía; Supabase rechaza el canal ENTERO
  si falta una, así que probablemente nunca llegó ningún aviso. Ahora escucha
  las 9 dentales (`TABLAS_EN_VIVO`) y la migración `tiempo_real.sql` las agrega a
  la publicación `supabase_realtime` (ninguna migración lo hacía). Una prueba
  controla que cada tabla escuchada exista y esté en esa migración.
  Red de seguridad: `staleTime` 1 minuto y `refetchOnWindowFocus: true`.
- **Cobros** (`src/lib/cobros.ts`): rechaza pago de 0 y descuento mayor al
  importe; un pago mayor al saldo o sobre un plan sin procedimientos pide
  confirmación diciendo cuánto sobra (no se bloquea: la seña es un caso real).

- **Liquidaciones solo para el administrador** (decisión por defecto de Claude;
  el usuario no contestó): la pantalla usa `soloAdmin` en `ProtectedRoute` y el
  menú, y la base lo hace cumplir con `liquidaciones_solo_admin.sql`. NO es un
  módulo repartible en Usuarios a propósito: si se le diera a recepción, la base
  igual le negaría los datos. ⚠️ Si alguna vez se vuelve a correr
  `multiempresa.sql`, hay que volver a correr `liquidaciones_solo_admin.sql`.
  Probado en PGlite con el instalador completo: admin ve y crea lo de su
  empresa; recepción y odontólogo no ven ni crean; el admin de otra empresa no
  puede cargar una liquidación para un odontólogo ajeno.
- **Rol `asistente`**: `normalizarRol()` lo convierte en `enfermeria` al leerlo
  (auth-context y la lista de Usuarios). Antes entraba y veía "Sin acceso".
- Se quitaron los logos de la Policía (`public/logos/`), el encabezado
  institucional y las pantallas de registro público, que nadie usaba.
  Los logos de Mova Dent en `public/` se dejaron: `mova-dent-icono.png` lo usa
  la base (`clinicas.icono_url`) y los otros podrían estar referenciados ahí.

- **Reportes y la hora** (`productividad.ts`): las columnas con hora se
  comparaban contra "2026-08-31" a secas, que la base lee como medianoche UTC
  (21:00 en Paraguay): lo cargado de 21 a 24 caía en el período siguiente, y
  la planilla mostraba el día UTC con la hora local. Ahora se compara contra la
  medianoche local convertida a instante; los pagos (columna de solo fecha)
  siguen comparando días. Las pruebas corren con `TZ=America/Asuncion`
  (`vitest.config.ts`).
- **Contraseñas**: mínimo 8 en todas las pantallas, desde `src/lib/contrasena.ts`.
  ⚠️ Las Edge Functions todavía aceptan 6 (estaban siendo editadas por otra
  sesión y no se tocaron). Las contraseñas existentes siguen sirviendo.

- **`npm run lint` pasa con 0 avisos** (antes 94). En las pruebas se apagó
  `no-explicit-any` (dobles de Supabase armados a mano); en el resto se
  declararon los tipos. Se quitó `src/types/sweetalert2.d.ts`: la librería trae
  los suyos, más precisos. Mantenerlo en 0: un aviso nuevo es una señal.
  Al tipar aparecieron dos errores de verdad:
  - **Mi perfil BORRABA el registro profesional y el teléfono del odontólogo**
    al guardar: `fetchMiMedico` no pedía esas columnas, el campo salía vacío y
    se guardaba vacío. El registro es el que firma las recetas.
  - Un procedimiento "realizado" sin `fecha_realizado` (marcado antes de que
    existiera la columna) salía como "Invalid Date" en el historial. Ahora usa
    la fecha de carga.
  - Supabase-js, sin el esquema generado, tipa las relaciones anidadas como
    listas; PostgREST las devuelve como objeto. Por eso hay `as unknown as`
    con un tipo de fila declarado en `odontologia.ts` y `productividad.ts`.
- **Página en blanco** (`ErrorBoundary` en `App.tsx` + `recarga-por-version.ts`
  + `vite:preloadError` en `main.tsx`): no había ningún ErrorBoundary. Si se
  publica con la app abierta, al abrir una pantalla su archivo ya no existe:
  ahora recarga sola (una vez por minuto como máximo) y, si sigue fallando,
  muestra un aviso con "Recargar". Probado en Chrome borrando un archivo de
  `dist/`.
- Se quitaron restos sin uso del sistema anterior: `api/consultas.ts`,
  `api/lista-espera.ts`, `api/index.ts`, `lib/utils/imc-utils.ts`,
  `types/peso.ts`. Quedan componentes de `ui/` sin usar: son de la plantilla
  shadcn y no llegan al sitio.
- **`presupuesto_detalles.realizado_por` ya se llena solo** (trigger de
  `historial_procedimientos_y_archivos.sql`, desde el 2026-09-30) con la CUENTA
  que marcó "realizado", que puede ser recepción y no quien atendió. Sirve para
  calcular la producción de Liquidaciones (vía `medicos.user_id`), pero falta
  que el usuario decida a quién se le atribuye cada procedimiento.

### El dueño entra a cada consultorio UNA vez (2026-10-12) — LEER

> **Corregido el 2026-10-14** (`dueno_ingreso_permanente.sql`): el usuario
> aclaró que al entrar el dueño tiene que quedar como **administrador normal y
> permanente** de ese consultorio. Ya no hay visita que se cierre: se quitó el
> botón "Salir del consultorio" y la salida automática en login/logout, y
> `dueno_salir_empresas()` quedó sin efecto. Sigue valiendo "una vez": si el
> admin del consultorio lo saca, no puede volver a entrar solo. Lo de abajo
> describe la versión anterior. Probado en PGlite: entra y ve; "salir" no
> quita nada; vuelve sin gastar; sacado por el admin, no puede volver.

Cambia la decisión del 2026-10-02 ("el dueño no ve pacientes"). Otra sesión
agregó un botón "Entrar" en Empresas y el selector del menú, que sumaban al
dueño como admin PERMANENTE de cualquier consultorio. El usuario eligió
"una vez por consultorio" (para dejarlo configurado). Cómo quedó:

- `dueno_ingreso_unico.sql`: tabla `dueno_ingresos` y dos funciones.
  `dueno_entrar_empresa(id)` lo suma como admin y anota el ingreso; un
  segundo ingreso al mismo consultorio lo RECHAZA LA BASE.
  `dueno_salir_empresas()` le quita el rol y cierra la visita.
- La visita termina al apretar "Salir del consultorio" (menú lateral, solo
  para el dueño adentro de uno), al cerrar sesión (`logout`) o, a más tardar,
  al volver a iniciar sesión (`login`).
- `agregar_a_empresa()` y `create-user` ya no dejan que el dueño se sume a sí
  mismo (si no, la regla se salteaba).
- El selector del menú vuelve a mostrar solo las empresas donde la persona es
  miembro (la otra sesión le mostraba todas al dueño y lo sumaba al elegir).
- Si el dueño ya era miembro por otra vía (lo sumó el admin del consultorio),
  entrar no gasta el ingreso y salir no le quita ese rol.
- La migración QUITA las membresías que el dueño tuviera sin ingreso abierto
  (las del botón anterior).
- Probado en PGlite (0.3.16; las versiones 0.2.17 y 0.3.4 se caen con
  cualquier RAISE de plpgsql): no puede sumarse solo; entra y ve 1 paciente;
  sale y ve 0; segundo ingreso rechazado; otro consultorio sí; un admin común
  no puede usar la entrada del dueño.

### Edge Functions: cambio de otra sesión, corregido (2026-10-12)

Otra sesión reemplazó en `create-user` y `update-user-password` las consultas
a la base hechas "como quien llama" (`mi_clinica_id()`, `es_odonto_admin()`) por
la misma lógica escrita a mano con el cliente admin (probablemente porque con
las claves nuevas de Supabase la consulta con la anon key fallaba). El usuario
eligió conservar ese enfoque y corregir los problemas (opción A):

- **Grave, corregido**: `create-user` buscaba la cuenta existente con
  `ilike(email)` sin escapar: `_` y `%` son comodines y crear
  `juan_perez@x.com` SUMABA A LA EMPRESA a `juanXperez@x.com`. Ahora se escapan
  (probado en Postgres: antes coincidía, ahora no).
- Vuelve a borrarse la cuenta RECIÉN creada si falla asignar perfil o rol (una
  que ya existía no se toca).
- `listUsers()` se recorre por páginas (antes miraba solo la primera).
- Mínimo de contraseña 8, igual que la app.
- `update-user-password`: se quitó el paso libre del dueño del sistema (no
  funcionaba: el control siguiente lo frenaba igual).
- ⚠️ La regla de "empresa activa" queda REPETIDA en la base y en las dos
  funciones (comentado en el código): si cambia en `multiempresa.sql`,
  cambiarla también acá. Mismo orden de desempate que `mi_clinica_id()`.
- `create-user` además rechaza que el dueño se sume a sí mismo.
- **Publicadas el 2026-12-04** (versión 2) por la API de administración de
  Supabase, con `verify_jwt: true`:
  `POST /v1/projects/<ref>/functions/deploy?slug=<nombre>`.

## Cefalometría (revisado el 2026-09-30)

El módulo se publicó sin su tabla en la base y **fingía guardar** en el
localStorage del navegador (trampa 4). Se quitó ese respaldo: si falta la
tabla, la pantalla lo dice. Otras decisiones:

- **Imágenes en el depósito privado `cefalometria`**, no como data URL en la
  fila. En la tabla va la ruta; la pantalla pide un enlace firmado de una hora
  (`useUrlImagenCefalometria`). Se achican a 2400 px antes de subir.
- **Ningún punto se coloca solo.** Antes, al abrir una radiografía se ponían
  los puntos de una plantilla genérica y aparecía un diagnóstico de algo que
  nadie había trazado. La plantilla queda como botón opcional, con aviso.
- **Sin calibrar no hay milímetros.** Venía un `pixelesPorMm` inventado.
- **Ángulos con sentido** (`anguloEntreVectores`): el interincisivo, IMPA y
  el eje facial pasan de 90°, y con el ángulo agudo salían siempre mal. Las
  distancias a la línea E conservan el signo según hacia dónde mira el perfil.
  Probado en `src/lib/__tests__/cefalometria-calculos.test.ts`.
- **Fechas sin hora** (`2026-09-30`): mostrarlas con `formatDateDisplay` de
  `src/lib/utils.ts`. `new Date("2026-09-30")` es medianoche UTC y en Paraguay
  se ve como el día ANTERIOR: pagos e imágenes salían con un día menos.

### Actualización cefalométrica estilo WebCeph e IA híbrida (2026-11-23)

- **Contornos anatómicos y siluetas dentarias** (`src/lib/cefalometria-calculos.ts`): `generarContornosAnatomicosSvg` traza contornos curvos estilo WebCeph (perfil blando completo de frente, dorso/suprapunta/punta/subpunta/columela nasal, labios superior e inferior con `comisura_labial` separada y mentón `Pog' -> stGn -> Me'`), base craneal, órbita, maxilar, mandíbula y siluetas vectoriales de incisivos/molares.
- **Motor de autodigitalización híbrida** (`src/lib/cefalometria-ia.ts` y `detectarContornoAnatomicoEnCanvas` en `cefalometria-calculos.ts`): visión local en dos etapas (cortical ósea `xHueso` + tejido blando con banda de Mach `xBlando`, rechazo de cadenas metálicas, ventanas autocalibradas respecto a `yChinMax`, centroides de meseta para `Pn`, `Sn`, `A'`, `UL`, `Em`, `LL`, `B'`, `Pog'`, escaneo vertical submentoniano para `Me'` y detector de anillo auricular `Po` con transformación afín `(Po, N, Me)`). Si hay clave `VITE_GEMINI_API_KEY` o en `localStorage`, consulta Gemini Vision validando los puntos contra el contorno local como respaldo.
- **Editor y experiencia de uso** (`src/components/cefalometria/CefalometriaEditor.tsx`): lupa en vivo `2.8×`, autoguardado al ejecutar **Autodigitalizar IA** o **Limpiar trazado**, barra superior organizada en dos filas (`Cambiar imagen`, `Limpiar trazado`, `Eliminar registro`), modo pantalla completa **Solo Rayos X** (`Esc` para salir) y protección de trazados manuales al recargar imagen.
- **Compatibilidad Vercel / CORS / CSP**: conversión automática de URLs firmadas remotas de Supabase a `blob:` *same-origin* en `CefalometriaEditor.tsx` (con `revokeObjectURL` al desmontar), `crossOrigin="anonymous"` en `CasoDetalleView.tsx` y en la lupa SVG para evitar contaminación del `<canvas>`, y `https://generativelanguage.googleapis.com` habilitado en `connect-src` en `vercel.json` y `vite.config.ts`.
- **Pruebas**: 26 pruebas en `src/lib/__tests__/cefalometria-calculos.test.ts` + 4 en `src/components/cefalometria/__tests__/CefalometriaEditor.test.tsx`.

## Copia de seguridad (2026-12-04)

Mantenimiento → Consultorio → **Descargar copia** (solo admin): zip con CSV de
pacientes, presupuestos, procedimientos, pagos, anamnesis, historia clínica,
odontogramas, periodontogramas y recetas de la empresa activa
(`src/lib/respaldo.ts`). Es todo o nada. **Descargar imágenes** va aparte
(`src/lib/respaldo-imagenes.ts`): radiografías y cefalometría en partes de
150 MB con `indice.csv`; lo que no baja queda anotado. **No** incluye
consentimientos, citas ni trazados, y no hay pantalla para restaurar.
Las listas grandes se traen con `traerTodo` (`src/lib/paginar.ts`): Supabase
corta en 1.000 filas sin avisar.

## Cefalometría: líneas corregibles a mano (2026-12-04)

Los contornos son **plantillas estiradas entre los puntos**, no lo que se ve en
la placa. Se decidió no seguir retocando números del detector: botón **Ajustar
líneas** para arrastrar cualquier línea, por grupos (`GRUPOS_DE_LINEAS`). Se
guarda en `calibracion.contornos` (sin migración). Una línea corregida deja de
seguir a los puntos; rehacer el trazado la descarta, previa confirmación.
El usuario quiere que **Autodigitalizar** deje todo bien solo: el detector
actual no lo logra (ver arriba). El editor usa solo eventos de mouse.

## Cefalometría: Importar puntos (2026-12-04)

Para los estudios de posgrado de una persona. Un programa **fuera del repo**
(`D:\cephtrace-estudio`, arrastrar la placa sobre `Analizar radiografia.bat`)
corre CephTrace v4 y genera `*.puntos.json`; el botón **Importar puntos** lo
carga (`src/lib/importar-puntos.ts`). Licencia **CC BY-NC-SA / BY-NC: solo uso
no comercial**. No subir modelo ni código al repo y no abrir el botón a los
consultorios: solo lo ve el dueño del sistema. ANS y Pm salen mal y no se
importan. Probado con UNA sola placa; sus contornos no sirven, solo los puntos.

**Autodigitalizar IA** (independiente de la PC, disponible para todas las cuentas incluidas la del dueño en Vercel): usa **Gemini Vision API** (si hay clave guardada y la persona acepta enviarla) + el **detector anatómico del navegador** (`detectarContornoAnatomicoEnCanvas` + deformación TPS en `validarYCompletarPuntosIA`) + `ajustarLineasALaPlaca` para pegar perfil y mandíbula en el navegador.
**Cambio (2026-12-04)**: el usuario pidió que Vercel **no** dependa de esta computadora ni del `.bat` local (`http://127.0.0.1:8765`), por lo que se quitó `analisis-local.ts` y `127.0.0.1:8765` de la CSP, manteniendo únicamente **Importar puntos** como carga manual opcional de un archivo `.json`.

**Ajuste a la placa** (`src/lib/cefalometria-ajuste.ts`, 2026-12-04): con los
puntos del modelo, (1) la plantilla entera se deforma con thin-plate spline
para pasar por TODOS los detectados (antes solo S-Na-Me: R1-R4 no coincidían
con Go/Ar y la rama hacía un pico), y (2) perfil blando y mandíbula se pegan
al borde claro→oscuro de la imagen y se guardan como líneas corregidas
(`calibracion.contornos`); los puntos de plantilla sobre esas líneas (G', Na',
R2, R4…) se mueven con ellas. Límite: el apoyo nasal del cefalostato es un
borde fuerte y puede llevarse G'. Molares e incisivos siguen siendo plantilla.
Las líneas de PIEL (2026-12-04, probado con 2 placas de personas distintas)
solo aceptan un borde con tejido adentro y aire afuera (tonos medidos junto a
Pn, labios y Pog' del modelo), el PRIMERO saliendo desde adentro, a no más de
6 mm hacia afuera, y en frente/nasion a no más de 13 mm delante de N (escala:
S-Na = 70 mm). Sin eso la piel se pegaba al hueso (Me' sobre Me) o al apoyo
nasal (Na' a 20 mm). Para depurar sin navegador: `npx vite-node` con un script
que lea la placa en grises y llame a `ajustarLineasALaPlaca`.

## Los logos

| Archivo | Para qué | Dónde se usa |
|---|---|---|
| `public/mova-dent-logo-transparente.png` | El original, cian claro | Login (fondo oscuro) |
| `public/mova-dent-icono.png` | La muela recortada en 512x512 sobre fondo oscuro propio | Ícono del navegador y menú lateral |
| `public/mova-dent-logo-impresion.png` | Versión oscurecida | Los impresos |
| `src/lib/logo-impresion-base64.ts` | El anterior incrustado en base64 | Lo que consume `imprimir.ts` |

Tres cosas que no son obvias:

1. **El logo original es para fondo oscuro.** Su color más usado es `#60F0F0`,
   cian claro, y sobre papel blanco se lava. Por eso existe la versión de
   impresión: se le bajó la luminancia al cian y el relleno casi blanco de las
   letras pasó a azul oscuro.
2. **El de impresión va incrustado en base64, no como `<img src="/archivo.png">`.**
   Los impresos se arman en un iframe y se manda a imprimir 250 ms después: con
   una URL, si la imagen no bajó a tiempo, el papel sale sin logo. Mismo motivo
   que el viejo `header-logos-base64.ts`.
3. **Es solo el valor de fábrica.** El logo que el admin suba en Mantenimiento →
   Consultorio (columna `clinicas.logo_url`, data URL) le gana en todos lados.

Los íconos cuadrados se generaron midiendo la muela sobre un canvas
(x 0..118, y 2..123 de un logo de 457x124) y recortándola con Playwright. No
hay Pillow ni ImageMagick en este equipo: para procesar imágenes se usa el
Chrome del sistema vía Playwright.

### La marca es igual para TODOS los consultorios (2026-10-12)

El usuario pidió que "la presentación del logo quede para todos, no solo para
Mova Dent". Mova Dent tenía su ícono recortado a mano y cargado con una
migración exclusiva; cualquier otro consultorio con logo veía el diente
genérico en el menú y la pestaña. Ahora (`src/lib/icono-desde-logo.ts`):

- **El ícono se arma solo desde el logo**: busca el símbolo (primer bloque
  separado por una franja vacía, a la izquierda o arriba, con forma de
  símbolo) y lo recorta. Con el logo de Mova Dent encuentra exactamente
  x 0..118, y 2..123, lo mismo que se midió a mano. Logo de solo texto → la
  INICIAL del consultorio sobre su color (se saltea "Clínica", "Dr."…).
- **Fondo**: si el logo trae fondo propio, ese color; si es transparente, el
  que más contraste (cociente WCAG): logo claro → `#0f172a`, oscuro → blanco.
- `useIconoEmpresa()`: ícono subido > armado desde el logo > genérico. Lo usan
  el menú lateral y la pestaña. En Mantenimiento → Consultorio se ve la vista
  previa y **se guarda al apretar Guardar**, así es igual en todos los
  equipos. Al cambiar el logo, si el ícono era el armado del anterior se
  rehace; uno subido a mano no se toca.
- **Pantalla de acceso**: `usePlacaLogo()` pone el logo sobre una placa que
  contraste. El cian de Mova Dent se lavaba en el tema claro ("DENT" casi no
  se leía); un logo oscuro desaparecería en el tema oscuro.
- Probado en Chrome con los 3 logos de Mova Dent y 3 inventados (símbolo +
  nombre en JPG, solo texto, símbolo arriba), y la pantalla de acceso en los
  dos temas. Sin sesión no se pudo ver el menú lateral en vivo.
- **Enlace de ingreso por consultorio** (`marca_publica.sql`,
  `src/lib/codigo-acceso.ts`): el usuario mostró la pantalla de ingreso y
  pidió que el logo salga "para todos". Antes salía solo en equipos donde
  alguien ya había entrado (caché `odonto-empresa-v1`). Ahora cada consultorio
  tiene `clinicas.codigo_acceso` (Mova Dent → `movadent`, generado sin
  acentos y sin repetir por un trigger) y su enlace `/?c=movadent`.
  `marca_publica(codigo)` (anon) devuelve SOLO nombre, logo, ícono y color con
  el código EXACTO: no lista consultorios ni toca pacientes. El equipo recuerda
  el código (`odonto-codigo-acceso`) y, al entrar, guarda el de la empresa
  activa. El admin ve el enlace en Mantenimiento → Consultorio con "Copiar" y
  "Enviar por WhatsApp". Probado en PGlite (códigos, comodines, anon no lista)
  y en Chrome (equipo nuevo: neutra; con `?c=`: logo; visita siguiente sin
  `?c=`: lo recuerda).

## Comandos

```bash
npm run dev          # Vite (puerto 5173)
npm run build        # tsc && vite build (el type-check bloquea el build)
npm run test:run     # Vitest una corrida (337 tests)
npm run lint         # eslint --max-warnings 0
npm run type-check   # tsc --noEmit
npm run instalacion  # regenera supabase/instalacion_completa.sql
```

Publicar: `git push vercel main && git push origin main`. Vercel despliega solo desde `vercel`.

**Nota sobre el deploy**: los cambios de una pantalla van a un archivo aparte (`Reportes-*.js`), así que comparar el hash del `index-*.js` NO sirve para saber si salió. Verificar abriendo la pantalla.

---

## Convenciones

- **Capa de datos** en `src/api/<dominio>.ts`: funciones `fetch*` + hooks de React Query. Páginas en `src/pages/`, componentes en `src/components/`.
- **Baja lógica** (`activo: false`), no borrado: la historia clínica no se pierde. Borrar de verdad es solo de admin.
- **`retry: 0`** en las mutaciones que crean algo: el reintento de React Query duplicaba pacientes y consultas.
- **Impresión**: `src/lib/imprimir.ts`, todo pasa por `ejecutarImpresionIframe`. Quedan 5 impresos, todos odontológicos.
- **Ancho de los diálogos**: el `DialogContent` base usa `w-[calc(100%-2rem)] max-w-lg` **sin prefijo de media query**. tailwind-merge no ve conflicto entre variantes distintas, así que un `sm:max-w-lg` gana siempre y deja todos los modales a 512px. Antes de pelear con un layout, revisar si la clase la está pisando el componente base de `ui/`.
- **SweetAlert2 dentro de un modal**: `ui/dialog.tsx` ignora los clics nacidos en `.swal2-container`; si no, aceptar el aviso cerraba el formulario de atrás con todo cargado. Los handlers van **después** del spread `{...props}`.

## Cómo verificar

El usuario no puede revisar el código: la verificación es responsabilidad de Claude. Lo que funcionó bien esta sesión:

1. **Probar en el navegador con Playwright** usando el Chrome del sistema (`channel: 'chrome'`; los binarios de Playwright no están descargados). Los scripts van al scratchpad.
2. **Preparar datos por API** con la service_role key y **borrar SOLO lo que se creó**, guardando los ids devueltos por el insert:

   ```js
   const creados = [];
   const [p] = await (await fetch(SB + '/rest/v1/presupuestos', {método POST...})).json();
   creados.push(p.id);
   // al terminar:
   for (const id of creados) await fetch(SB + '/rest/v1/presupuestos?id=eq.' + id, { method: 'DELETE', ... });
   ```

   ⛔ **NUNCA** un DELETE con filtro amplio (`?id=not.is.null`, `?id=neq.<algo>`, `?id=gt.0`). Eso borra la tabla entera.

   **Pasó de verdad el 2026-08-05**: los scripts de prueba limpiaban con
   `presupuestos?id=not.is.null` y **borraron el plan de tratamiento que la
   usuaria estaba cargando**, con su pago incluido. Lo notó porque el
   Dashboard le quedó en cero. Esta es una base en uso, no un entorno de
   pruebas: cada fila puede ser el trabajo de alguien.

   Si de verdad hace falta partir de cero, preguntarle antes.
3. **Verificar contra la base**, no solo contra la pantalla: que el registro quede escrito es lo que importa.
4. Cuando un control falla, **confirmar si es la app o la prueba** antes de anunciar un error. Varias veces fue el selector o una expresión de búsqueda.

Trampas de los scripts de prueba: PostgREST exige que todos los objetos de un lote tengan **las mismas claves**; `presupuesto_detalles.tratamiento_id` es obligatorio; `innerText` no incluye los textos de marcador de posición y sí aplica `text-transform: uppercase`.

---

## Pendientes

1. **Cargar los odontólogos reales** en Mantenimiento → Médicos, vinculando cada uno a su cuenta. **Bloquea las recetas**: sin ficha vinculada no se puede emitir ninguna, porque el documento se firma con ese nombre y su `numero_colegiatura`. Al 2026-08-06 sigue habiendo 0.
2. ~~Publicar las Edge Functions~~ → **publicadas el 2026-10-02** (`create-user` y `update-user-password`). Ojo: el editor del panel propone un nombre AL AZAR (`rapid-task`…); hay que escribir el nombre exacto antes de Deploy, porque después no se puede renombrar. Probadas en vivo: el dueño crea el admin de una empresa nueva, el admin crea y cambia la contraseña de su gente, y no puede crear gente en otra empresa ni tocar contraseñas ajenas (403).
3. **Completar los datos del consultorio** en Mantenimiento → Consultorio: el nombre ya está, faltan RUC, dirección y teléfono. Salen en todos los impresos.
4. ~~Revisar las tarifas~~ → la usuaria cargó 32 propias.
5. Sin revisar: los impresos de odontograma y consentimiento, cómo se ve en celular, y **emitir una receta de punta a punta** (no se pudo por el punto 1).
6. ~~El PDF del recetario en `public/`~~ → ya no está (verificado el 2026-10-12).

### Cosas que YA NO son pendientes (verificadas el 2026-08-06)

- ~~Apagar el registro público en Supabase~~ → **ya está cerrado**. Se comprueba
  sin tocar nada en `GET /auth/v1/settings` (`disable_signup: true`).
- ~~Confirmación de correo trabando cuentas nuevas~~ → resuelto de raíz: la
  Edge Function crea las cuentas con `email_confirm: true`. Mejor que apagar la
  confirmación en el panel, que la dejaría apagada si algún día se reabre el
  registro.
- ~~Botones "Accesos Rápidos de Prueba / Demo" a la vista en el login~~ →
  **falsa alarma**. Están dentro de `{import.meta.env.DEV && ...}`, así que no
  llegan al sitio publicado. Verificado buscando "Accesos R" y los correos de
  las cuentas en `dist/assets/*.js`: no aparecen. Si se ven, es porque se está
  mirando `npm run dev`.
- ~~Falta el logo de Mova Dent~~ → cargado. Ver la sección de logos más abajo.
