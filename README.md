# SportLog · Diario de Entrenamientos

![Integración continua](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/workflows/ci.yml/badge.svg)

## Mi proyecto

SportLog es una aplicación web para deportistas que permite registrar, planificar y analizar entrenamientos y sesiones deportivas individuales, controlando disciplinas, tiempos, ejercicios y marcas personales.  
**Web publicada:** [https://sportlog-ccruper.vercel.app](https://sportlog-ccruper.vercel.app)

### La entidad

La entidad principal de la aplicación es la **sesión de entrenamiento deportivo** (`ficha.html`), aislada por usuario en `localStorage`. Incluye un bloque condicional (*Competición oficial*) y un grupo dinámico de ejercicios (`1` a `5` filas mediante `<template id="plantilla-ejercicio">`):

| Campo | Control | Obligatorio | Regla de validación | Mensaje si no se cumple |
|-------|---------|:-----------:|---------------------|-------------------------|
| Título del entrenamiento | Texto (`input text`) | Sí | Texto no vacío (`required`) | Este campo es obligatorio. |
| Disciplina deportiva | Desplegable (`select`) | Sí | Opción válida (`running`, `trail`, `ciclismo`, `mtb`, `fuerza`, `natacion`, `hiit`, `otro`) | Selecciona una opción válida. |
| Fecha del entrenamiento | Fecha (`input date`) | Sí | Obligatoria y no posterior a hoy (`max` fijado por código) | Este campo es obligatorio. / El valor máximo permitido es `<hoy>`. |
| Duración (horas y minutos) | Número (`input number` × 2) | Sí | Entero total ≥ 1 min (`duracionTotal` entre `0h`–`24h` y `0`–`59` min) | La duración total debe ser de al menos 1 minuto. |
| Distancia (km) | Número (`input number`, `step="any"`) | No | Número ≥ 0 (`min="0"`) | El valor mínimo permitido es 0. |
| Pulso medio (ppm) | Número (`input number`) | No | `data-validar="pulsaciones"` (`REGEX_FRECUENCIA_CARDIACA` + rango lógico `40`–`240` bpm, `min="40"`, `max="240"` en HTML) | La frecuencia cardíaca debe encontrarse en un rango válido entre 40 y 240 bpm. |
| Ritmo medio (min/km) | Texto (`input text`) | No | `data-validar="ritmo"` (`REGEX_RITMO_CARRERA` + comprobación en código `segundos < 60` y rango `02:00`–`15:00` min/km) | Formato de ritmo no válido. Usa el formato mm:ss (ej: 04:15 o 3:50). / Los segundos del ritmo deben ser inferiores a 60. |
| Calorías (kcal) | Número (`input number`) | No | Número ≥ 0 (`min="0"`) | El valor mínimo permitido es 0. |
| Esfuerzo percibido (RPE) | Deslizador (`input range`) | No | Entero entre `1` y `10` (valor por defecto `7`) | El valor mínimo/máximo permitido es 1 / 10. |
| ¿Competición oficial? | Interruptor (`input checkbox role="switch"`) | No | Booleano que habilita/muestra el bloque condicional | — |
| Nombre del evento / carrera *(condicional)* | Texto (`input text`) | Solo si es competición | Obligatorio (`required`), visible y habilitado solo si `esCompeticion` está marcado | Este campo es obligatorio. |
| Dorsal / Posición *(condicional)* | Texto (`input text`) | No *(solo si es competición)* | Opcional; se limpia, oculta y deshabilita (`hidden` + `disabled`) si no es competición | — |
| Bloque de ejercicios (`1`–`5` filas, grupo dinámico) | Texto (`ejercicioNombre[]`) + Texto (`ejercicioDetalle[]`) | Mín. `1` fila, máx. `5` | Nombre obligatorio (`required`); detalle opcional con `data-validar="ejercicioDetalle"` (`REGEX_SERIES_REPETICIONES` + rangos `1`–`50` series, `1`–`200` reps, `0`–`500` kg) | Este campo es obligatorio. / Formato incorrecto. Usa formato Series x Repeticiones (ej: 4x12 o 3x10@80kg). |
| Notas del atleta | Área de texto (`textarea`) | No | Texto libre normalizado con `.trim()` | — |

### El registro de usuarios

| Campo | Control | Regla | Mensaje |
|-------|---------|-------|---------|
| Nombre de usuario | Texto (`input text`) | Alfanumérico y guiones bajos (`[a-zA-Z0-9_]`, 3-15 caracteres), único | El nombre de usuario debe tener entre 3 y 15 caracteres. / Este nombre de usuario ya está ocupado. |
| Correo electrónico | Email (`input email`) | Formato de correo válido | Introduce un correo electrónico válido. |
| Contraseña | Contraseña (`input password`) | Mínimo 8 caracteres, al menos 1 minúscula (`\p{Ll}`), 1 mayúscula (`\p{Lu}`) y 1 cifra (`\d`) | La contraseña debe tener al menos 8 caracteres / incluir al menos una letra minúscula / mayúscula / un número. |
| Repetir contraseña | Contraseña (`input password`) | Debe coincidir con la contraseña (`data-depende-de="clave"`) | Debes repetir la contraseña. / Las contraseñas no coinciden. |
| Acepto términos | Casilla (`input checkbox`) | Obligatorio marcarla | Debes aceptar los términos y condiciones. |



### Páginas

| Página | Acceso | Qué hace |
|--------|--------|----------|
| `index.html` | Pública | Formulario de inicio de sesión. Si ya hay sesión activa, redirige a `listado.html`. |
| `registro.html` | Pública | Registro de nuevos usuarios con comprobador de contraseña. El primer usuario es administrador. |
| `listado.html` | Usuarios | Pantalla principal privada: listado de entrenamientos con KPIs, filtro por disciplina, buscador con *debounce*, paginación y borrado con `<dialog>`. |
| `ficha.html` | Usuarios | Formulario para crear o editar una sesión de entrenamiento deportivo (incluye campo condicional y grupo dinámico de ejercicios). |
| `usuarios.html` | Administradores | Zona de administración exclusiva para buscar, filtrar, paginar usuarios y gestionar sus roles. |

## Arquitectura y módulos

### Diagrama de dependencias entre módulos

```mermaid
flowchart TD
    LOGIN["js/paginas/login.js"] --> AVISOS["js/avisos.js"]
    LOGIN --> USUARIOS["js/usuarios.js"]
    LOGIN --> SESION["js/sesion.js"]
    LOGIN --> VALFORM["js/validacion-formularios.js"]

    REGISTRO["js/paginas/registro.js"] --> AVISOS
    REGISTRO --> USUARIOS
    REGISTRO --> SESION
    REGISTRO --> VAL["js/validadores.js"]
    REGISTRO --> VALFORM

    LISTADO["js/paginas/listado.js"] --> AVISOS
    LISTADO --> SESION
    LISTADO --> ENTR["js/entrenamientos.js"]
    LISTADO --> PAG["js/paginacion.js"]
    LISTADO --> EST["js/estadisticas-filtros.js"]
    LISTADO --> DIALOG["js/componentes/dialogo.js"]

    FICHA["js/paginas/ficha.js"] --> AVISOS
    FICHA --> SESION
    FICHA --> ENTR
    FICHA --> VALFORM

    USUARIOS_PAG["js/paginas/usuarios.js"] --> AVISOS
    USUARIOS_PAG --> SESION
    USUARIOS_PAG --> USUARIOS
    USUARIOS_PAG --> PAG
    USUARIOS_PAG --> EST
    USUARIOS_PAG --> DIALOG

    SESION --> AVISOS
    USUARIOS --> CLAVE["js/clave.js"]
    VALFORM --> AVISOS
    VALFORM --> VAL
    VALFORM --> VALENT["js/validadores-entidad.js"]
```

### Inventario de módulos

| Módulo | Qué hace | Usa DOM | Exporta |
|--------|----------|:-------:|---------|
| `js/clave.js` | Calcula el hash SHA-256 hexadecimal mediante Web Crypto API (`crypto.subtle.digest`). | No | `resumirClave` |
| `js/avisos.js` | Sistema desacoplado de alertas Bootstrap vía `CustomEvent('aviso')` y persistencia temporal entre páginas. | Sí | `lanzarAviso`, `guardarAvisoParaSiguientePagina`, `iniciarAvisos` |
| `js/usuarios.js` | Persistencia de usuarios en `localStorage`, regla de rol para el primer usuario y verificación de credenciales. | No | `CLAVE_ALMACEN_USUARIOS`, `ROL_ADMINISTRADOR`, `ROL_USUARIO`, `obtenerUsuarios`, `guardarUsuarios`, `buscarUsuarioPorNombre`, `existeUsuario`, `registrarUsuario`, `verificarCredenciales` |
| `js/sesion.js` | Gestión de sesión en `sessionStorage`, guardas de ruta privada/admin y cabecera privada común. | Parcial *(solo en `configurarCabeceraPrivada`)* | `CLAVE_ALMACEN_SESION`, `ROL_ADMINISTRADOR`, `ROL_USUARIO`, `obtenerSesion`, `iniciarSesion`, `cerrarSesion`, `haySesion`, `esAdministrador`, `protegerPaginaPrivada`, `protegerPaginaAdmin`, `configurarCabeceraPrivada` |
| `js/entrenamientos.js` | Operaciones CRUD y persistencia de sesiones deportivas aisladas por usuario en `localStorage`. | No | `PREFIJO_ALMACEN_ENTRENAMIENTOS`, `obtenerClaveEntrenamientos`, `obtenerEntrenamientos`, `guardarEntrenamientos`, `obtenerEntrenamientoPorId`, `obtenerPorId`, `crearEntrenamiento`, `actualizarEntrenamiento`, `borrarEntrenamiento` |
| `js/validadores.js` | Validadores puros para registro (usuario, correo, requisitos de contraseña, repetición y términos). | No | `REGEX_NOMBRE_USUARIO`, `REGEX_CORREO`, `REGEX_MINUSCULA`, `REGEX_MAYUSCULA`, `REGEX_CIFRA`, `validarNombreUsuario`, `validarCorreo`, `comprobarRequisitosClave`, `validarClave`, `validarRepeticionClave`, `validarTerminos` |
| `js/validadores-entidad.js` | Validadores puros con regex y reglas lógicas/fisiológicas para la entidad deportiva. | No | `REGEX_RITMO_CARRERA`, `REGEX_SERIES_REPETICIONES`, `REGEX_FRECUENCIA_CARDIACA`, `validarRitmoCarrera`, `validarSeriesRepeticiones`, `validarFrecuenciaCardiaca`, `validadoresEntidad` |
| `js/paginacion.js` | Función pura `paginar`, sincronización con `?pagina=X`, clonación desde `<template id="plantilla-item-paginacion">` con `DocumentFragment` y delegación de clics. | Parcial *(solo renderizado y escucha de controles)* | `ELEMENTOS_POR_PAGINA_DEFECTO`, `paginar`, `obtenerPaginaDeUrl`, `sincronizarPaginaEnUrl`, `reiniciarPaginaEnUrl`, `renderizarControlesPaginacion`, `manejarClickPaginacion` |
| `js/estadisticas-filtros.js` | Lógica pura de normalización (`NFD`), ordenación, filtrado y agregación con `reduce` (`calcularKpis`, `contarPorDisciplina`). | No | `ETIQUETAS_DISCIPLINA`, `normalizarTexto`, `formatearDuracion`, `formatearFechaAlta`, `ordenarEntrenamientos`, `filtrarEntrenamientos`, `calcularKpis`, `contarPorDisciplina`, `filtrarUsuarios` |
| `js/componentes/dialogo.js` | Componente reutilizable con métodos (`abrir`, `cerrar`, `estaAbierto`) para `<dialog>` nativos. | Sí | `crearControladorDialogo` |
| `js/validacion-formularios.js` | Motor compartido de validación en tiempo real (`novalidate`, `blur` en captura, `input`/`change`, `data-validar`, `data-depende-de`, ARIA, `is-valid`/`is-invalid`). | Sí | `validadoresFormulario`, `iniciarValidacionFormulario` |
| `js/paginas/login.js` | Controlador de `index.html`: redirección si hay sesión, validación, login asíncrono y bloqueo anti-doble envío. | Sí | `iniciarLogin` |
| `js/paginas/registro.js` | Controlador de `registro.html`: feedback en vivo de contraseña, unicidad de usuario y alta continua para admins. | Sí | `iniciarRegistro` |
| `js/paginas/listado.js` | Controlador de `listado.html`: KPIs, tarjetas desde `<template>`, buscador con *debounce*, filtro por disciplina, paginación y borrado con `<dialog>`. | Sí | `RETRASO_DEBOUNCE_DEFECTO`, `normalizarTexto`, `formatearDuracion`, `ordenarEntrenamientos`, `filtrarEntrenamientos`, `calcularKpis`, `iniciarListado` |
| `js/paginas/ficha.js` | Controlador de `ficha.html`: alta/edición (`?id=`), duración horas/min, campo condicional, grupo dinámico (1–5) y `FormData`. | Sí | `MIN_EJERCICIOS`, `MAX_EJERCICIOS`, `iniciarFicha` |
| `js/paginas/usuarios.js` | Controlador de `usuarios.html`: guarda de admin, buscador, filtro por rol, paginación y cambio de rol con `<dialog>`. | Sí | `RETRASO_BUSQUEDA_DEFECTO`, `normalizarTexto`, `filtrarUsuarios`, `iniciarUsuarios` |

### Objetos y patrones de diseño

Los datos de dominio (`usuario`, `sesion`, `entrenamiento`) son objetos serializables a JSON creados mediante funciones fábrica, y la arquitectura encapsula el comportamiento en **objetos con sus propios métodos**:
- `crearRepositorioUsuarios(almacen)` (`js/usuarios.js`) con métodos `listar()`, `guardar()`, `buscarPorNombre()`, `existe()`, `registrar()` y `autenticar()`.
- `crearRepositorioEntrenamientos(usuario, almacen)` (`js/entrenamientos.js`) con métodos `listar()`, `obtenerPorId()`, `crear()`, `actualizar()` y `borrar()`.
- `crearGestorSesion(almacen, navegar)` (`js/sesion.js`) con métodos `obtener()`, `iniciar()`, `cerrar()`, `haySesion()`, `esAdmin()`, `protegerPrivada()`, `protegerAdmin()` y `configurarCabecera()`.
- `crearControladorDialogo(dialogo)` (`js/componentes/dialogo.js`) con métodos `abrir()`, `cerrar()` y `estaAbierto()`.
- `iniciarValidacionFormulario(...)` (`js/validacion-formularios.js`) devuelve un objeto controlador con `validarCampo()`, `validarFormulario()`, `limpiarErrores()` y `destruir()`.

Patrones de diseño empleados:
1. **Publicador–Suscriptor (*Observer* desacoplado) en `js/avisos.js`:** cualquier controlador o el motor de validación dispara `lanzarAviso(elemento, mensaje, tipo)` emitiendo un `CustomEvent('aviso', { bubbles: true })` sin conocer la estructura del contenedor visual; un único oyente registrado en `document` mediante `iniciarAvisos` renderiza la alerta en `#contenedor-avisos`.
2. **Estrategia (*Strategy*) en `js/validacion-formularios.js` y `js/validadores-entidad.js`:** los validadores comparten la firma `(valor, campo, formulario) => { valido, error? }` y se agrupan en el mapa `validadoresFormulario` (que extiende `validadoresEntidad`). El motor selecciona dinámicamente la estrategia leyendo `campo.dataset.validar`, sin condicionales específicos por campo en el núcleo.
3. **Inyección de dependencias en datos y controladores:** todas las funciones de acceso a datos (`usuarios.js`, `sesion.js`, `entrenamientos.js`) y de inicialización de página (`iniciarLogin`, `iniciarRegistro`, `iniciarListado`, `iniciarFicha`, `iniciarUsuarios`) reciben sus dependencias por parámetro con valores por defecto del navegador.

### Cómo reciben las páginas lo que necesitan y por qué se pueden probar

Cada controlador `iniciar*` acepta un objeto de configuración opcional (`{ documento, almacenUsuarios, almacenSesion, almacenEntrenamientos, navegar, ubicacion, historia, ... }`) que toma por defecto los objetos globales del navegador (`document`, `localStorage`, `sessionStorage`, `location.replace`, `window.location`, `window.history`).

Gracias a este desacoplamiento, los tests pueden sustituir los almacenes reales por instancias aisladas de `tests/AlmacenFalso.js`, las redirecciones por espías `vi.fn()` y la ubicación/historial por objetos simulados sin modificar `window` ni contaminar pruebas paralelas.

### Documentación JSDoc

Todos los módulos en `js/` incluyen comentarios JSDoc con `@module`, definiciones de datos con `@typedef`, eventos (`@event`, `@fires` y `@listens`), requisitos HTML de cada controlador de página, `@param`, `@returns` y ejemplos `@example` en las funciones puras. La documentación HTML estática se genera sin errores en `docs/` a partir de `jsdoc.json` y de este `README.md` ejecutando:

```bash
npm run docs
```

## Cómo ejecutarlo

### Abrir el proyecto y ver la web

1. Abre la carpeta del repositorio en VS Code y ejecuta **Dev Containers: Reopen in Container** (`.devcontainer/` configura Node.js 24, instala dependencias con `npm install` y arranca `serve` en el puerto `3901`).
2. Abre la aplicación en `http://localhost:3901` (al usar ES Modules, debe servirse siempre por HTTP; `serve.json` conserva parámetros de consulta como `ficha.html?id=...`).

### Comandos disponibles en el contenedor

- **Pruebas unitarias y de integración:** `npm test` (ejecuta Vitest con `happy-dom`, excluyendo `e2e/`).
- **Cobertura de código:** `npm run coverage` (verifica el umbral mínimo del `90 %` de líneas en funciones puras y genera el informe HTML en `coverage/`).
- **Pruebas de extremo a extremo:** `npm run e2e` (arranca `serve` en el puerto `3901` y ejecuta Playwright en Chromium; con `BASE_URL=... npm run e2e` prueba una URL externa).
- **Linter (ESLint):** `npm run lint`.
- **Comprobación de formato (Prettier):** `npm run format:check` (o `npm run format` para formatear).
- **Documentación JSDoc:** `npm run docs` (genera `docs/`).
- **Compilación para publicación:** `npm run build` (ejecuta `scripts/construir.js` y copia la web y el CSS de Bootstrap a `dist/`).

## Almacenamiento y sesión

### Claves utilizadas

| Clave | Almacén | Qué guarda | Ejemplo de contenido |
|-------|---------|------------|----------------------|
| `sportlog_usuarios` | `localStorage` | Lista JSON de deportistas registrados (la contraseña nunca se guarda en claro, solo su hash SHA-256). | `[{"nombreUsuario":"christian","correo":"c@ejemplo.es","clave":"ba7816bf...","rol":"administrador","creadoEn":"2026-11-10T18:00:00.000Z"}]` |
| `sportlog_entrenamientos_<usuario>` | `localStorage` | Array JSON de sesiones deportivas propias de `<usuario>` (en minúsculas), con `id` UUID v4. | `[{"id":"550e8400-e29b-41d4-a716-446655440000","titulo":"Rodaje 10K","disciplina":"running","fecha":"2026-11-12","duracion":50,"esCompeticion":false,"ejercicios":[{"nombre":"Calentamiento","detalle":"1x10"}]}]` |
| `sportlog_sesion` | `sessionStorage` | Objeto JSON con el usuario autenticado y su rol en la pestaña actual. | `{"nombreUsuario":"christian","rol":"administrador"}` |
| `sportlog_aviso_pendiente` | `sessionStorage` | Aviso temporal que se consume y muestra tras redirigir de una página a otra. | `{"mensaje":"¡Bienvenido de nuevo, christian!","tipo":"success"}` |

Todas las lecturas (`obtenerUsuarios`, `obtenerSesion`, `obtenerEntrenamientos`, `iniciarAvisos`) envuelven `JSON.parse` en bloques `try/catch` y validan tipos (`Array.isArray`, presencia de `nombreUsuario` y `rol`), devolviendo `[]` o `null` si los datos almacenados están corruptos.

### Por qué cada dato va donde va

- **`localStorage` (`sportlog_usuarios`, `sportlog_entrenamientos_<usuario>`):** persiste al cerrar la pestaña o el navegador, necesario para conservar las cuentas registradas y el historial deportivo de cada atleta entre sesiones. Además, usar una clave por usuario (`obtenerClaveEntrenamientos`) garantiza el aislamiento de datos entre deportistas en el mismo navegador.
- **`sessionStorage` (`sportlog_sesion`, `sportlog_aviso_pendiente`):** está acotado a la pestaña activa y se destruye al cerrarla, evitando que una sesión abierta quede permanente al cerrar el navegador y permitiendo transportar mensajes de confirmación entre redirecciones (`location.replace`) sin contaminar otras pestañas.

### Roles y protección de páginas

- El primer usuario registrado en un almacenamiento vacío recibe `rol: 'administrador'` y los siguientes `rol: 'usuario'` (`registrarUsuario` en `js/usuarios.js`). Ese rol se copia en `sportlog_sesion` al iniciar sesión.
- **Páginas públicas (`index.html`):** `iniciarLogin` comprueba `haySesion()` y, si ya existe sesión, redirige directamente a `listado.html`.
- **Páginas privadas (`listado.html`, `ficha.html`):** llaman a `protegerPaginaPrivada()`, que redirige a `index.html` mediante `location.replace` si no hay sesión (evitando que el botón «Atrás» devuelva a la página privada).
- **Zona de administración (`usuarios.html`):** llama a `protegerPaginaAdmin()`, que envía a `index.html` si no hay sesión, o guarda un aviso `danger` y redirige a `listado.html` si el rol no es `'administrador'`. Además, `configurarCabeceraPrivada` mantiene oculto `#menu-usuarios` (`hidden`) para usuarios estándar, y `js/paginas/usuarios.js` impide que un administrador se quite su propio rol o deje menos de un administrador.

### Por qué este inicio de sesión NO es seguro

Al no existir servidor ni backend, tanto la lista de usuarios como la sesión residen en el navegador del cliente. Aunque `resumirClave` calcula un resumen SHA-256 para no guardar la contraseña en texto plano:
1. Cualquiera con acceso a las **DevTools → Application** puede editar `sessionStorage` (`sportlog_sesion`), inventarse una sesión o cambiar `"rol": "usuario"` a `"rol": "administrador"` para acceder a `usuarios.html`.
2. También puede leer o alterar `localStorage` (`sportlog_usuarios` o los entrenamientos de cualquier usuario), e incluso sustituir el hash SHA-256 de otro usuario por uno conocido.
3. En una aplicación real, la autenticación y autorización se validan en un servidor: las contraseñas se almacenan con algoritmos lentos con *salt* (`bcrypt`, `Argon2id`), la sesión se gestiona mediante cookies `HttpOnly` / `Secure` / `SameSite` firmadas (o tokens verificados en cada petición) y las comprobaciones de rol y propiedad de los datos se aplican siempre en el servidor.

## Funcionalidad y formularios

### Sesión y registro (`index.html`, `registro.html`)

- **Registro (`js/paginas/registro.js`):** valida formato y disponibilidad del nombre de usuario (`existeUsuario`), correo, fortaleza de contraseña con feedback visual en tiempo real (`#req-longitud`, `#req-minuscula`, `#req-mayuscula`, `#req-cifra`), coincidencia con la repetición y aceptación de términos. Si se registra un usuario sin sesión previa, inicia sesión automáticamente y redirige a `listado.html` con un aviso pendiente; si quien da de alta es un administrador con sesión activa, conserva su sesión y vuelve a `usuarios.html`.
- **Inicio de sesión (`js/paginas/login.js`):** permite acceder por nombre de usuario o correo (`verificarCredenciales`). Si falla, emite aviso `danger`, vacía `#clave` y le devuelve el foco. Tanto login como registro usan una bandera `enviando` y deshabilitan el botón de envío mientras `await resumirClave(...)` se resuelve para impedir envíos concurrentes.

### Listado y paginación (`listado.html`, `js/paginas/listado.js`, `js/paginacion.js`)

- Calcula KPIs globales (`calcularKpis`), genera píldoras dinámicas de filtro por disciplina con contadores y ordena del entrenamiento más reciente al más antiguo (`ordenarEntrenamientos`).
- Clona `#plantilla-entrenamiento` rellenando exclusivamente con `textContent`, atributos (`href="ficha.html?id=..."`, `dataset.id`, `aria-label`) y `replaceChildren` sobre un `DocumentFragment` para insertar el listado de una sola vez sin `innerHTML`.
- El buscador aplica *debounce* (`250 ms`), normaliza con `NFD` para ignorar mayúsculas y tildes (`normalizarTexto`) y reinicia a la página 1.
- La paginación usa la función pura `paginar(lista, pagina, porPagina)` (6 elementos por página por defecto), corrige páginas fuera de rango, genera botones accesibles (`disabled` en extremos, `aria-current="page"`) y sincroniza `?pagina=X` con `URLSearchParams` y `history.replaceState`.
- El borrado abre el `<dialog id="dialogo-borrar">` nativo (`showModal()` / `close()`) antes de ejecutar `borrarEntrenamiento`.

### Ficha de entrenamiento (`ficha.html`, `js/paginas/ficha.js`)

- **Modo alta / edición:** lee `?id=` mediante `URLSearchParams`. En edición rellena todos los controles (incluido el deslizador RPE y las filas de ejercicios guardadas); si el `id` no existe, guarda aviso de error y redirige a `listado.html`.
- **Atributos por código:** calcula `hoy` en ISO (`YYYY-MM-DD`) y asigna `campoFecha.max = hoy`.
- **Duración:** sincroniza `#duracion-horas` y `#duracion-minutos` en tiempo real hacia `#duracion` (minutos totales).
- **Campo condicional:** la casilla `#es-competicion` alterna `bloqueCondicional.hidden` y `disabled` en `#nombre-competicion` y `#dorsal`; cuando se desactiva, vacía sus valores y limpia su estado de validación para que no se envíen ni validen ocultos.
- **Grupo dinámico de ejercicios (`1` a `5`):** clona `<template id="plantilla-ejercicio">`, numera de forma única `ejercicio-nombre-<n>` y `ejercicio-detalle-<n>` asignando `label.htmlFor`, `id` de la caja de error y `aria-describedby`. Deshabilita los botones de quitar cuando hay `1` fila (`MIN_EJERCICIOS`) y el de añadir al llegar a `5` (`MAX_EJERCICIOS`).
- **Lectura con `FormData`:** extrae campos simples con `formData.get(...)` y las filas dinámicas con `formData.getAll('ejercicioNombre[]')` y `formData.getAll('ejercicioDetalle[]')`, normalizando cadenas con `.trim()` y tipos numéricos antes de guardar.

### Zona de administración (`usuarios.html`, `js/paginas/usuarios.js`)

- Protegida por `protegerPaginaAdmin`. Renderiza la tabla desde `<template id="plantilla-fila-usuario">`, con buscador con *debounce* (nombre o correo sin tildes), filtro por rol (`todos`, `administrador`, `usuario`) y paginación compartida de `js/paginacion.js`.
- El botón de cambio de rol abre `<dialog id="dialogo-confirmar-rol">` y aplica el cambio en `localStorage` (`aplicarCambioRol`), garantizando que el administrador activo tiene su propio botón desactivado (`disabled`) con mensaje explicativo enlazado por `aria-describedby` y que nunca pueda quedar `0` administradores.

### Validación en tiempo real (`js/validacion-formularios.js`)

- **Cuándo:** cada campo se valida por primera vez al salir de él (`blur` en fase de captura en el `<form>`). Una vez tocado o marcado como inválido, se revalida en cada `input` y `change`. Los campos dependientes (`data-depende-de="clave"` en repetir contraseña, o `duracion-horas` → `duracion-minutos`) se revalidan automáticamente cuando cambia el campo del que dependen.
- **Cómo y accesibilidad:** los tres formularios llevan `novalidate`. El motor lee el atributo `data-validar` para aplicar validadores personalizados mediante `setCustomValidity()` y combina el resultado con `ValidityState` (`valueMissing`, `typeMismatch`, `rangeUnderflow`, `rangeOverflow`, etc.). Actualiza las clases Bootstrap `is-invalid` e `is-valid` (en campos tocados válidos), muestra el mensaje en `.invalid-feedback` (`d-block`) enlazada con `aria-describedby` y marca `aria-invalid="true" | "false"`. Al enviar con errores, emite aviso `danger` y mueve el foco al primer campo inválido.
- **Anti-doble envío:** los tres formularios (`login.js`, `registro.js` y `ficha.js`) bloquean envíos concurrentes (`if (enviando) return;`) y desactivan el botón `submit` al iniciar el envío.

### Expresiones regulares

| Expresión regular | Validador / módulo | Ejemplo válido | Partes y *flags* | Qué hace la regex vs. el código |
|-------------------|--------------------|----------------|------------------|--------------------------------|
| `/^[a-zA-Z0-9_]{3,15}$/` | `validarNombreUsuario` (`js/validadores.js`) | `atleta_2026` | `^...$` ancla inicio/fin; `[a-zA-Z0-9_]` letras ASCII, dígitos y `_`; `{3,15}` longitud. Sin *flags*. | La regex valida caracteres permitidos y longitud `3–15`; el código comprueba tipo, `.trim()`, longitud previa y unicidad (`existeUsuario`). |
| `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | `validarCorreo` (`js/validadores.js`) | `ana@sportlog.es` | `[^\s@]+` parte local sin espacios ni `@`; `@`; dominio con al menos un punto `.` y TLD. Sin *flags*. | La regex exige estructura `local@dominio.tld`; el código realiza `.trim()` y comprueba que no sea vacío. |
| `/\p{Ll}/u` | `comprobarRequisitosClave` (`js/validadores.js`) | `a` o `ñ` | `\p{Ll}` categoría Unicode de letra minúscula; *flag* `u` (Unicode). | Detecta cualquier minúscula Unicode (incluidas `ñ`, `á`); el código combina los 4 requisitos (`length >= 8`, minúscula, mayúscula, cifra). |
| `/\p{Lu}/u` | `comprobarRequisitosClave` (`js/validadores.js`) | `A` o `Ñ` | `\p{Lu}` categoría Unicode de letra mayúscula; *flag* `u` (Unicode). | Detecta cualquier mayúscula Unicode (incluidas `Ñ`, `Á`); el código evalúa el cumplimiento conjunto en `validarClave`. |
| `/\d/` | `comprobarRequisitosClave` (`js/validadores.js`) | `7` | `\d` dígito decimal (`0–9`). Sin *flags*. | Verifica presencia de al menos una cifra; el código exige longitud mínima de `8` caracteres. |
| `/^(\d{1,2}):(\d{2})$/` | `validarRitmoCarrera` (`js/validadores-entidad.js`) | `04:15` | `(\d{1,2})` captura 1–2 dígitos de minutos; `:` literal; `(\d{2})` captura 2 dígitos de segundos. Sin *flags*. | La regex valida la sintaxis `m:ss` o `mm:ss` y extrae los grupos; el código comprueba que `segundos < 60` y que el ritmo esté en límites fisiológicos (`120` a `900` s/km, es decir `2:00`–`15:00` min/km). |
| `/^(\d{1,2})\s*[x*]\s*(\d{1,3})(?:\s*@\s*(\d+(?:\.\d+)?)\s*(?:kg)?)?$/i` | `validarSeriesRepeticiones` (`js/validadores-entidad.js`) | `4x12@80.5kg` | `(\d{1,2})` series; `[x*]` separador con espacios opcionales; `(\d{1,3})` repeticiones; grupo opcional `(?:@\s*(\d+(?:\.\d+)?)\s*(?:kg)?)?` para carga decimal. *Flag* `i` (insensible a mayúsculas). | La regex valida la estructura y extrae series, repeticiones y carga; el código verifica los rangos numéricos: series `1–50`, repeticiones `1–200` y carga `0–500` kg. |
| `/^(\d{2,3})(?:\s*(?:bpm|ppm))?$/i` | `validarFrecuenciaCardiaca` (`js/validadores-entidad.js`) | `165 ppm` | `(\d{2,3})` captura 2–3 dígitos; grupo opcional para unidad `bpm` o `ppm`. *Flag* `i`. | La regex acepta número con unidad opcional y extrae las pulsaciones; el código valida el rango cardiológico `40 <= bpm <= 240`. |

## Eventos

### Eventos en el HTML

- **Envío con `Intro`:** al estructurar los formularios con `<form>` y `<button type="submit">`, el navegador dispara nativamente el evento `submit` al pulsar `Intro` dentro de cualquier campo de texto sin escribir oyentes `keydown` adicionales.
- **Atributos de validación + `novalidate`:** los formularios incluyen `novalidate` (reforzado con `formulario.noValidate = true`) junto a atributos semánticos (`required`, `type="email"`, `type="date"`, `type="number"`, `min`, `max`, `step`), de modo que el navegador calcula `ValidityState` automáticamente sin mostrar sus globos nativos, dejando el renderizado accesible a nuestro código.
- **Diálogos nativos (`<dialog>`):** `#dialogo-borrar` y `#dialogo-confirmar-rol` aprovechan la semántica modal del navegador (`showModal()`, cierre con `Esc`, foco atrapado).
- **Accesibilidad con `label for`:** pulsar cualquier `<label for="...">` enfoca su control o alterna casillas e interruptores (`#terminos`, `#es-competicion`) sin JavaScript extra.
- **Sin atributos `on…`:** no se utiliza ningún manejador inline (`onclick`, `onsubmit`, etc.) en el HTML, manteniendo separadas las tres capas (estructura, presentación y comportamiento).

### Tipos de eventos

| Evento | Por qué se elige frente a alternativas parecidas |
|--------|-------------------------------------------------|
| `submit` (vs. `click` en el botón) | Captura tanto el clic en el botón como el envío con la tecla `Intro` desde cualquier campo del formulario, permitiendo cancelar la recarga con `evento.preventDefault()`. |
| `input` (vs. `change` en campos de texto y buscadores) | Se dispara inmediatamente con cada pulsación o pegado, necesario para el feedback en vivo de contraseña, el cálculo de duración, la etiqueta RPE, el *debounce* del buscador y la revalidación tras el primer error. |
| `change` (vs. `input` en checkbox y select) | Garantiza la reacción tras confirmar la selección en `<select>` o conmutar `#es-competicion`. |
| `blur` en captura (vs. `focusout` en burbuja) | `blur` no burbujea; escucharlo en captura permite un único oyente en `<form>` equivalente al comportamiento por campo sin depender de `focusout` y cubriendo campos dinámicos. |
| `aviso` (`CustomEvent` con `bubbles: true`) | Desacopla el origen del mensaje del contenedor visual `#contenedor-avisos`: cualquier componente lanza el evento y sube hasta el único oyente en `document`. |
| `DOMContentLoaded` (vs. `load`) | Inicializa los controladores en cuanto el DOM está parseado sin esperar a hojas de estilo o recursos externos. |

### Propagación

#### Tabla de oyentes registrados

| Evento | Dónde se registra | Fase | Para qué |
|--------|-------------------|------|----------|
| `aviso` | `document` (`js/avisos.js`) | Burbuja | Escucha cualquier `CustomEvent('aviso')` que suba desde formularios o listados y renderiza la alerta Bootstrap en `#contenedor-avisos`. |
| `click` | `#contenedor-avisos` (`js/avisos.js`) | Burbuja (delegado) | Elimina la alerta del DOM al pulsar `.btn-close` (`closest('.btn-close')`). |
| `click` | `#btn-cerrar-sesion` (`js/sesion.js`) | Objetivo / burbuja | Cierra la sesión, guarda aviso pendiente y navega a `index.html`. |
| `click` | Contenedor `<ul>` de paginación (`js/paginacion.js`) | Burbuja (delegado) | Detecta pulsaciones en `.btn-pagina` (`closest`) para cambiar de página. |
| `blur` | `<form>` en los 3 formularios (`js/validacion-formularios.js`) | **Captura (`true`)** | Valida cada campo por primera vez al salir de él (incluidos los campos dinámicos). |
| `input` | `<form>` en los 3 formularios (`js/validacion-formularios.js`) | Burbuja (delegado) | Revalida en tiempo real los campos ya tocados o inválidos y sus dependientes. |
| `change` | `<form>` en los 3 formularios (`js/validacion-formularios.js`) | Burbuja (delegado) | Revalida selects y checkboxes ya tocados o inválidos y sus dependientes. |
| `submit` | `#formulario-login` (`js/paginas/login.js`) | Objetivo / burbuja | Valida, evita doble envío, verifica credenciales con SHA-256 e inicia sesión. |
| `input` | `#clave` (`js/paginas/registro.js`) | Objetivo / burbuja | Actualiza en vivo los 4 indicadores visuales de requisitos de contraseña. |
| `submit` | `#formulario-registro` (`js/paginas/registro.js`) | Objetivo / burbuja | Valida, evita doble envío, registra al usuario y redirige según rol. |
| `DOMContentLoaded` | `document` (`registro.js`, `listado.js`, `ficha.js`, `usuarios.js`) | Objetivo | Arranca cada controlador cuando `document.readyState === 'loading'`. |
| `input` | `#duracion-horas` y `#duracion-minutos` (`js/paginas/ficha.js`) | Objetivo / burbuja | Recalcula en directo el total de minutos en `#duracion` y su texto informativo. |
| `change` | `#es-competicion` (`js/paginas/ficha.js`) | Objetivo / burbuja | Muestra/oculta y habilita/deshabilita los campos condicionales de competición. |
| `input` | `#esfuerzo-rpe` (`js/paginas/ficha.js`) | Objetivo / burbuja | Actualiza la etiqueta descriptiva del nivel de esfuerzo RPE. |
| `click` | `#contenedor-ejercicios` (`js/paginas/ficha.js`) | Burbuja (delegado) | Elimina la fila de ejercicio pulsada (`closest('.boton-quitar-ejercicio')`) respetando el mínimo de 1. |
| `click` | `#btn-anadir-ejercicio` (`js/paginas/ficha.js`) | Objetivo / burbuja | Añade una nueva fila de ejercicio desde `<template>` respetando el máximo de 5. |
| `submit` | `#formulario-ficha` (`js/paginas/ficha.js`) | Objetivo / burbuja | Valida, lee `FormData` (`get` y `getAll`), crea o actualiza el entrenamiento y vuelve al listado. |
| `input` | `#campo-buscar` (`js/paginas/listado.js`) | Objetivo / burbuja | Lanza la búsqueda filtrada con *debounce* (250 ms) y reinicia a página 1. |
| `click` | `#filtros-disciplinas` (`js/paginas/listado.js`) | Burbuja (delegado) | Filtra por disciplina al pulsar cualquier `.pill-filtro` generada dinámicamente. |
| `click` | `#contenedor-entrenamientos` (`js/paginas/listado.js`) | Burbuja (delegado) | Detecta pulsación en `.boton-borrar` (`closest`) y abre `#dialogo-borrar` con el `id` de la tarjeta. |
| `click` | `#btn-cancelar-borrado` y `#btn-confirmar-borrado` (`js/paginas/listado.js`) | Objetivo / burbuja | Cancela o confirma la eliminación del entrenamiento y re-renderiza el listado. |
| `input` | `#campo-buscar-usuarios` (`js/paginas/usuarios.js`) | Objetivo / burbuja | Filtra usuarios por nombre o correo con *debounce* (250 ms) y reinicia a página 1. |
| `click` | `#filtros-rol-usuarios` (`js/paginas/usuarios.js`) | Burbuja (delegado) | Cambia el filtro activo por rol mediante `closest('.pill-filtro')`. |
| `click` | `#cuerpo-tabla-usuarios` (`js/paginas/usuarios.js`) | Burbuja (delegado) | Detecta clics en `.boton-accion-rol` de cada fila y abre `#dialogo-confirmar-rol`. |
| `click` | `#btn-confirmar-rol` y `#btn-cancelar-rol` (`js/paginas/usuarios.js`) | Objetivo / burbuja | Confirma o cancela el cambio de rol de usuario y re-renderiza la tabla. |

#### Delegación de eventos

Se utiliza delegación en fase de burbuja con `evento.target.closest(...)` en todos los contenedores cuyo contenido se crea o reemplaza dinámicamente:
- **Paginación** (`#lista-paginacion` y `#lista-paginacion-usuarios` en `js/paginacion.js`),
- **Listado de tarjetas** (`#contenedor-entrenamientos` y `#filtros-disciplinas` en `js/paginas/listado.js`),
- **Grupo dinámico de ejercicios** (`#contenedor-ejercicios` en `js/paginas/ficha.js`),
- **Tabla y filtros de administración** (`#cuerpo-tabla-usuarios` y `#filtros-rol-usuarios` en `js/paginas/usuarios.js`),
- **Validación en `input`/`change`** sobre el propio `<form>` (`js/validacion-formularios.js`).

Con ello se evita registrar oyentes por cada elemento clonado, se reducen los recursos en memoria y los elementos creados con posterioridad (como nuevas filas de ejercicios o nuevas páginas renderizadas tras filtrar) funcionan automáticamente sin volver a enlazar manejadores.

#### Uso de la fase de captura

En `js/validacion-formularios.js`, `formulario.addEventListener('blur', manejarBlur, true)` registra el oyente en **fase de captura** porque el evento `blur` **no burbujea** en el DOM. Si se registrara en fase de burbuja (`false`), el `<form>` nunca recibiría el evento cuando el usuario sale de un `<input>`, `<select>` o `<textarea>`. Escucharlo en captura permite centralizar la primera validación en el formulario y cubrir automáticamente los campos dinámicos que se añaden después en `ficha.html`.

#### Uso de `stopPropagation`

No se utiliza `stopPropagation()` en ningún módulo: la delegación mediante `closest(...)` y la comprobación explícita del elemento origen garantizan que cada oyente actúe solo cuando el clic o cambio procede del selector esperado, sin interferir con el burbujeo normal de eventos (como el evento propio `aviso`).

## Pruebas y cobertura

### Pirámide de pruebas

| Tipo | Fichero | Qué prueba | Tests | Por qué en este nivel |
|------|---------|------------|:-----:|-----------------------|
| Unitario | `tests/unitarios/clave.test.js` | Resumen SHA-256 de `resumirClave` (`js/clave.js`) con `it.each` | 3 | Función pura criptográfica sin DOM ni almacenamiento. |
| Unitario | `tests/unitarios/estadisticas-filtros.test.js` | Normalización, KPIs con `reduce`, `contarPorDisciplina` y filtros seguros | 4 | Lógica pura de agregación y filtrado aislada del DOM. |
| Unitario | `tests/unitarios/validadores.test.js` | Validadores de registro (`usuario`, `correo`, `clave`, `repetirClave`, `terminos`) con `it.each` | 32 | Reglas puras y tablas de límites sin necesidad de DOM. |
| Unitario | `tests/unitarios/validadores-entidad.test.js` | Validadores deportivos (`ritmo`, `series x reps`, `pulsaciones`) con `it.each` | 52 | Reglas regex + lógica matemática aisladas de la interfaz. |
| Unitario | `tests/unitarios/paginacion.test.js` | Función pura `paginar`, URL (`URLSearchParams`) y controles accesibles | 15 | Lógica matemática de corte y límites verificable al instante. |
| Unitario | `tests/unitarios/avisos.test.js` | Emisión de `CustomEvent('aviso')`, oyente en `document` y aviso diferido | 3 | Comportamiento unitario de un componente de evento propio. |
| Unitario | `tests/unitarios/usuarios.test.js` | CRUD de usuarios, rol admin al primero, SHA-256 y JSON corrupto | 12 | Capa de datos aislada usando `AlmacenFalso`. |
| Unitario | `tests/unitarios/sesion.test.js` | Sesión en `sessionStorage`, guardas de ruta y cabecera privada | 14 | Lógica de acceso y autorización sin navegador real. |
| Unitario | `tests/unitarios/entrenamientos.test.js` | CRUD por usuario en `localStorage` y tolerancia a JSON dañado | 15 | Persistencia y aislamiento por clave de usuario con `AlmacenFalso`. |
| Unitario | `tests/unitarios/validacion-formularios.test.js` | Motor `iniciarValidacionFormulario` (`blur` captura, `input`, ARIA, foco) | 9 | Contrato genérico del motor sobre un `<form>` mínimo. |
| Unitario | `tests/unitarios/login.test.js` | Controlador `iniciarLogin`, redirección con sesión, foco y anti-doble envío | 7 | Lógica del controlador de login con DOM mínimo simulado. |
| Unitario | `tests/unitarios/registro.test.js` | Controlador `iniciarRegistro`, indicadores de clave, unicidad y alta admin | 9 | Lógica de registro y estados de envío con dobles de prueba. |
| Unitario | `tests/unitarios/ficha.test.js` | Controlador `iniciarFicha`, grupo dinámico (1–5), duración y campo condicional | 15 | Reglas del formulario de ficha de forma aislada y rápida. |
| Unitario | `tests/unitarios/listado.test.js` | Controlador `iniciarListado`, KPIs, normalización sin tildes y borrado | 12 | Funciones puras de filtrado/ordenación y controlador aislado. |
| Unitario | `tests/unitarios/usuarios-pagina.test.js` | Controlador `iniciarUsuarios`, bloqueo propio del admin y cambio de rol | 11 | Reglas de gobernanza y renderizado seguro sin `innerHTML`. |
| Integración | `tests/integracion/ficha.test.js` | `ficha.html` real: `salir`/`escribir`, foco en error, `FormData` y edición | 5 | Verifica el encaje real entre los `id`/`name`/`data-validar` del HTML y los módulos JS. |
| Integración | `tests/integracion/listado.test.js` | `listado.html` real: buscador con *debounce* (`vi.useFakeTimers()`), paginación y `<dialog>` | 3 | Comprueba temporizadores, URL y delegación sobre el markup real. |
| Integración | `tests/integracion/usuarios.test.js` | `usuarios.html` real: expulsión con aviso de no-admin, redirección y cambio de rol | 3 | Verifica la protección real de la página administrativa y su tabla `<template>`. |
| Extremo a extremo | `e2e/humo.spec.js` | Prueba de humo: respuesta de `index.html`, título y formulario de login visible | 1 | Comprueba en segundos que la web publicada o local está viva tras el despliegue. |
| Extremo a extremo | `e2e/sesion.spec.js` | Registro de primer usuario (admin), visita a `Usuarios`, cierre de sesión y reentrada | 1 | Prueba el flujo real completo entre páginas, CSS, SHA-256 y `sessionStorage` en Chromium. |
| Extremo a extremo | `e2e/crud.spec.js` | Alta en ficha, recarga, edición, cancelación y confirmación en `<dialog>` de borrado | 1 | Garantiza la persistencia real en `localStorage` y la navegación completa en navegador real. |

En total: **213 tests unitarios** (15 ficheros), **11 tests de integración** (3 ficheros) y **3 pruebas E2E** (3 ficheros).

### Simulación de usuario, servicios y tiempo

- **Usuario en integración:** [tests/pagina.js](tests/pagina.js) carga el `<title>` y `<body>` real de cada HTML en `happy-dom` con `cargarPagina(fichero)`, y simula entradas con `escribir(campo, valor)` (`input` con `bubbles: true`), salidas de campo con `salir(campo)` (`FocusEvent('blur')` sin burbuja para activar la fase de captura), cambios en selects/checkboxes con `Event('change', { bubbles: true })`, clics en botones y envíos con `formulario.requestSubmit()`.
- **Servicios:** el almacenamiento (`localStorage` y `sessionStorage`) se sustituye por instancias limpias de `AlmacenFalso` ([tests/AlmacenFalso.js](tests/AlmacenFalso.js)); la navegación (`location.replace`) se sustituye por espías `vi.fn()`; `ubicacion` e `historia` (`replaceState`) se pasan como objetos simulados; y en `js/clave.js`, Web Crypto funciona nativamente en Node/Happy-DOM (o se usan hashes precalculados en los tests de usuarios/sesión que no ejercitan `resumirClave`).
- **Tiempo:** en `tests/integracion/listado.test.js` se usa `vi.useFakeTimers()` y `vi.advanceTimersByTime(RETRASO_DEBOUNCE_DEFECTO)` para comprobar de forma determinista que el buscador no filtra antes de los `250 ms` y sí lo hace al cumplirse el plazo.

### Ejecución de las pruebas E2E en local y contra despliegue

`playwright.config.js` lee la variable de entorno `BASE_URL`:
- **En local con `serve`:** ejecutando `npm run e2e`, Playwright arranca `serve` en `http://localhost:3901` (o reutiliza el del Dev Container) y ejecuta los recorridos con rutas relativas (`/registro.html`, `/index.html`, `/listado.html`).
- **Contra una web desplegada:** pasando `BASE_URL=https://<proyecto>.vercel.app npm run e2e`, Playwright no arranca ningún servidor local y lanza los mismos recorridos contra la URL indicada.

### Salida de cobertura y E2E

Salida de `npm run coverage` (224 tests en 18 ficheros, umbral de líneas ≥ `90 %`):

```text
> mi-aplicacion@1.0.0 coverage
> vitest run --coverage

 Test Files  18 passed (18)
      Tests  224 passed (224)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   95.22 |    84.68 |   93.26 |   95.35 |                   
 js                |   96.71 |     86.2 |      94 |   96.88 |                   
  clave.js         |     100 |      100 |     100 |     100 |                   
  ...enamientos.js |     100 |    89.58 |     100 |     100 | 56,185-186        
  ...as-filtros.js |    98.3 |    79.31 |     100 |   98.27 | 109               
  paginacion.js    |   93.47 |    80.41 |   86.66 |   94.38 | ...46,226,278,286 
  sesion.js        |   92.42 |    77.77 |   81.81 |   92.42 | ...31,166,170,230 
  usuarios.js      |   95.91 |     90.9 |     100 |   95.83 | 96,168            
  ...es-entidad.js |     100 |      100 |     100 |     100 |                   
  validadores.js   |     100 |      100 |     100 |     100 |                   
 js/componentes    |      50 |    33.33 |      75 |      50 |                   
  dialogo.js       |      50 |    33.33 |      75 |      50 | 30,35,40,45-52    
-------------------|---------|----------|---------|---------|-------------------
```

Salida de `npm run e2e`:

```text
Running 3 tests using 3 workers

  ✓  1 [chromium] › e2e/humo.spec.js:3:1 › humo: la página de inicio responde, carga el título y muestra el formulario de login (973ms)
  ✓  2 [chromium] › e2e/sesion.spec.js:4:1 › sesión y roles: registrarse como primer usuario (admin), cerrar sesión y volver a entrar (2.8s)
  ✓  3 [chromium] › e2e/crud.spec.js:4:1 › CRUD completo: crear entrenamiento, recargar, editar y borrar con confirmación (4.7s)

  3 passed (6.0s)
```

- **Umbral configurado:** en `vitest.config.js` se mide la cobertura sobre los módulos de lógica, datos y utilidades (`js/validadores.js`, `js/validadores-entidad.js`, `js/paginacion.js`, `js/estadisticas-filtros.js`, `js/clave.js`, `js/usuarios.js`, `js/entrenamientos.js`, `js/sesion.js` y `js/componentes/dialogo.js`) con `thresholds: { lines: 90 }`, alcanzando un **95,35 %** de líneas global (`100 %` en `clave.js`, `entrenamientos.js`, `validadores-entidad.js` y `validadores.js`).
- **Qué queda fuera del umbral y por qué:** los controladores de página (`js/paginas/*.js`) y el pegamento de DOM/eventos (`avisos.js`, `validacion-formularios.js`) no se incluyen en el umbral automático de cobertura unitaria porque dependen de interacciones DOM/entorno navegador que se cubren con tests de integración y E2E; las líneas sin cubrir en los módulos medidos corresponden únicamente a guardas defensivas ante parámetros faltantes o ramas de entorno navegador (`dialogo.js`, `!historia || !ubicacion`, etc.).

## Integración continua

### ESLint y Prettier

Para asegurar la máxima calidad de código, coherencia de estilo y prevención temprana de defectos, se han añadido tres reglas adicionales a la configuración plana de `eslint.config.js`:

1. **`camelcase` (`'error'`):**
   - **Qué comprueba:** Obliga a que todos los identificadores de variables, funciones y propiedades sigan la convención `camelCase` estándar de JavaScript.
   - **Por qué la queremos:** Evita mezclas de convenciones (`snake_case` o `PascalCase` inadecuados) y mantiene una nomenclatura homogénea y profesional en todo el repositorio.

2. **`curly` (`'error'`):**
   - **Qué comprueba:** Exige el uso explícito de llaves `{ ... }` en todas las estructuras de control (`if`, `else`, `for`, `while`), prohibiendo sentencias condicionales de una sola línea sin llaves.
   - **Por qué la queremos:** Previene errores de lógica graves provocados por añadir sentencias posteriores pensando que forman parte del bloque condicional cuando en realidad quedan fuera.

3. **`no-console` (`['error', { allow: ['warn', 'error'] }]`):**
   - **Qué comprueba:** Prohíbe el uso de `console.log` en el código fuente de la aplicación, permitiendo únicamente `console.warn` y `console.error` para situaciones anómalas justificadas. Además, se define una excepción en la configuración para ficheros de utilidades de construcción (`scripts/**/*.js`).
   - **Por qué la queremos:** Asegura que no queden llamadas residuales de depuración en producción que ensucien la consola del navegador del usuario o expongan información interna.

#### Salida de verificación de ESLint (`npm run lint`):
```text
> mi-aplicacion@1.0.0 lint
> eslint .
```

#### Salida de comprobación de estilo con Prettier (`npm run format:check`):
```text
> mi-aplicacion@1.0.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
```

#### Problema real identificado y resuelto con el depurador de las DevTools:
Durante la implementación de la autenticación asíncrona con la Web Crypto API (`crypto.subtle.digest`), al probar el envío del formulario con el teclado (pulsaciones rápidas de `Enter`), descubrimos en la pestaña **Sources** y **Event Listener Breakpoints** de las DevTools que el evento `submit` se disparaba repetidamente antes de completarse el hashing de la contraseña. Esto provocaba ejecuciones concurrentes de `verificarCredenciales` e intentos de doble inserción en el almacenamiento.  
**Solución aplicada:** Se introdujo una bandera de control de estado en el ciclo de vida del formulario (`let enviando = false;`) y la desactivación inmediata del botón (`botonLogin.disabled = true;`), ignorando cualquier envío concurrente hasta que la promesa criptográfica se resuelva.

### El workflow

El flujo de integración continua está configurado en `.github/workflows/ci.yml`. Se ejecuta automáticamente ante cada `push` y en cada `pull_request` dirigido a la rama `main`, garantizando que ningún código roto o con estilo no conforme entre en el tronco principal. Cuenta con permisos restringidos de solo lectura (`permissions: contents: read`) y control de concurrencia (`concurrency` por `${{ github.workflow }}-${{ github.ref }}` con `cancel-in-progress: true`) para cancelar ejecuciones obsoletas si se suben varios commits seguidos en la misma rama.

| Trabajo | Espera a | Pasos | Artefacto |
|---------|----------|-------|-----------|
| `Calidad` | — | 1. Checkout del repositorio (`actions/checkout@v4`).<br>2. Configuración de Node.js 24 con caché npm (`actions/setup-node@v4`).<br>3. Instalación limpia (`npm ci`).<br>4. Verificación de reglas de ESLint (`npm run lint`).<br>5. Verificación de formateo con Prettier (`npm run format:check`). | — |
| `Tests` | `Calidad` | 1. Checkout del código.<br>2. Configuración de Node.js 24 y caché npm.<br>3. Instalación de dependencias (`npm ci`).<br>4. Ejecución de tests unitarios e integración y comprobación del umbral del `90 %` (`npm run coverage`).<br>5. Subida del informe HTML como artefacto (`actions/upload-artifact@v4`). | `coverage/` |
| `E2E` | `Tests` | 1. Checkout del código.<br>2. Configuración de Node.js 24 y caché npm.<br>3. Instalación de dependencias (`npm ci`).<br>4. Instalación de Chromium (`npx playwright install --with-deps chromium`).<br>5. Ejecución de Playwright (`npm run e2e`).<br>6. Subida del informe si falla (`if: failure()`). | `playwright-report/` *(solo si falla)* |

**¿Por qué están en este orden?**  
`Calidad` tarda unos pocos segundos y descarta fallos sintácticos, variables sin uso o infracciones de estilo antes de ejecutar pruebas. `Tests` depende de `Calidad` (`needs: Calidad`) para no gastar cómputo si el código no cumple el linter/formateo, y valida tanto la lógica como el umbral de cobertura. Por último, `E2E` depende de `Tests` (`needs: Tests`) porque instalar Chromium y levantar el servidor con `serve` es el paso más costoso y no tiene sentido ejecutarlo si han fallado las pruebas unitarias o de integración.

**Ejecución en verde con artefacto de cobertura:** [Workflow CI en verde (run #44506503417)](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/44506503417)

## Despliegue continuo

### Configuración de Vercel

El proyecto está conectado a Vercel mediante su aplicación de GitHub en [https://sportlog-ccruper.vercel.app](https://sportlog-ccruper.vercel.app):

- **Build y carpeta de salida:** *Framework Preset* `Other`, *Build Command* `npm run build` (ejecuta `scripts/construir.js`, copiando las páginas HTML, `css/`, `js/`, `img/` y `node_modules/bootstrap/dist/css/bootstrap.min.css` a `dist/`) y *Output Directory* `dist`.
- **Protección de despliegues:** se desactivó *Vercel Authentication* (`Require Log In`) en *Settings → Deployment Protection* para que las URLs de vista previa y producción sean accesibles sin iniciar sesión en Vercel y Playwright pueda probarlas automáticamente.
- **Eventos Git:** en *Settings → Git* están activados `Pull Request Comments`, `deployment_status Events` (para las vistas previas y el estado final de cada despliegue) y `repository_dispatch Events` (`vercel.deployment.ready`, necesario para que Vercel dispare las pruebas contra despliegues *Production Staged* retenidos antes de promoverlos).
- **Deployment Checks:** en *Settings → Build and Deployment → Deployment Checks* se exigen los 4 checks de GitHub (`Calidad de código y formato`, `Pruebas unitarias, integración y cobertura`, `Pruebas de extremo a extremo con Playwright` y `E2E desplegado`). Ningún cambio de `main` se promueve al dominio de producción hasta que los cuatro pasan en verde.

### Workflows de despliegue y prueba de humo

- **`.github/workflows/despliegue.yml` (`E2E desplegado`):** se ejecuta automáticamente ante `deployment_status` (cuando `state == 'success'`, pasando `BASE_URL: ${{ github.event.deployment_status.environment_url }}`) y ante `repository_dispatch` (`vercel.deployment.ready` en `environment == 'production'`, pasando `BASE_URL: ${{ github.event.client_payload.url }}`). Instala Node 24, dependencias limpias (`npm ci`), Chromium (`npx playwright install --with-deps chromium`) y lanza `npm run e2e` contra la URL real desplegada por Vercel (subiendo `playwright-report/` como artefacto si falla).
- **`e2e/humo.spec.js` (prueba de humo):** prueba breve que navega a `/index.html`, verifica que el servidor responde con estado `ok`, comprueba el título `SportLog · Iniciar sesión`, el encabezado `Bienvenido de nuevo` y que los campos y botón del formulario de acceso son visibles.
- **`.github/workflows/release.yml` (`Publicar Release`):** se activa al subir etiquetas `v*` (`on: push: tags: ['v*']`) con `permissions: contents: write` y encadena tres trabajos con `needs`:
  1. `Comprobar`: `npm ci`, `npm run lint`, `npm run format:check` y `npm test`.
  2. `Humo`: espera a `Comprobar`, instala Chromium y ejecuta únicamente `npx playwright test e2e/humo.spec.js` con `BASE_URL: https://sportlog-ccruper.vercel.app`.
  3. `Release`: espera a `Humo`, instala dependencias (`npm ci`), construye `dist/` (`npm run build`), comprime la carpeta en `${{ github.ref_name }}.zip` (`zip -r "${{ github.ref_name }}.zip" dist`) y crea la Release de GitHub con `gh release create --generate-notes` adjuntando el `.zip` mediante `GH_TOKEN: ${{ github.token }}`.

### Evidencias del despliegue continuo

**Web publicada:** [https://sportlog-ccruper.vercel.app](https://sportlog-ccruper.vercel.app)

| Evidencia | Enlace | Captura |
|-----------|--------|---------|
| *Pull request* con su vista previa y `E2E desplegado` | [PR #25](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/25) · [Vista previa](https://dwec-2dawt-2627-proyectodomeval-ccruper0503-k9gehaj69-ccruper.vercel.app) · [Run `E2E desplegado`](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/46724302601) | [img/pr-comprobaciones.png](img/pr-comprobaciones.png) |
| Versión retenida por Vercel | [CI en rojo (`#51`)](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/46732931465) · [E2E desplegado en rojo (`#11`)](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/46732966544) | [img/vercel-retenido.png](img/vercel-retenido.png) |
| Release de prueba `v0.9` | [Release `v0.9`](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/releases/tag/v0.9) · [Run #46730586404](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/46730586404) | — |
| Release final `v1.0` | [Release `v1.0`](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/releases/tag/v1.0) | — |

![Comprobaciones de la PR #25 con E2E desplegado en verde](img/pr-comprobaciones.png)

**Demostración de versión retenida:**  
En la rama `sprint-3-simulacion-retenido` (fusionada temporalmente en `main` con la PR [#28](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/28), commit `20e730c`) se modificó a propósito una expectativa de texto en `e2e/sesion.spec.js` cambiando `'Bienvenido de nuevo'` por `'Bienvenido de nuevo (prueba retenida)'`. Al llegar a `main`, `Calidad` y `Tests` pasaron en verde, pero fallaron tanto `Pruebas de extremo a extremo con Playwright` ([run #46732931465](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/46732931465)) como `E2E desplegado` ([run #46732966544](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/actions/runs/46732966544)). En Vercel, el nuevo despliegue quedó bloqueado como **`Checks Failed`** en **`Production Staged`** (con 2 checks verdes y 2 fallidos, sin asignarse a `sportlog-ccruper.vercel.app`), mientras que al abrir `https://sportlog-ccruper.vercel.app/` la aplicación pública seguía sirviendo intacta la versión anterior (`HTTP 200`, `"Bienvenido de nuevo"`). Tras recoger la evidencia, se revirtió la línea en `e2e/sesion.spec.js` en la PR final para devolver todo el pipeline a verde y promover la versión `v1.0`.

![Despliegue retenido en Vercel por fallo de checks](img/vercel-retenido.png)

### El camino de un cambio

1. **Desarrollo en rama y apertura de Pull Request:** cada cambio nace en una rama propia desde `main` y se sube a GitHub para abrir una Pull Request hacia `main`.
2. **Integración continua en la PR (`ci.yml`):** GitHub Actions ejecuta en cascada `Calidad` (ESLint + Prettier) → `Tests` (Vitest + cobertura ≥ 90 %) → `E2E` (Playwright contra `serve`). Si falla algún paso, se detienen los siguientes y se corrige en la misma rama.
3. **Vista previa y `E2E desplegado` (`despliegue.yml`):** en paralelo, Vercel construye con `npm run build` la carpeta `dist/` en una URL temporal de vista previa, la comenta en la PR y notifica a GitHub (`deployment_status`), disparando `E2E desplegado` contra esa vista previa real.
4. **Fusión a `main` y retención previa a producción:** solo cuando todas las comprobaciones de la PR están en verde se fusiona con Merge Commit. En `main` vuelven a ejecutarse `ci.yml` y `E2E desplegado` (vía `repository_dispatch` sobre el despliegue `Production Staged`). Vercel retiene la versión nueva sin tocar `sportlog-ccruper.vercel.app` hasta que los 4 *Deployment Checks* confirman el verde; si algo falla, los usuarios siguen viendo la última versión estable.
5. **Etiqueta y Release (`release.yml`):** al crear y subir un *tag* como `v1.0`, GitHub ejecuta `Comprobar` → `Humo` (contra `https://sportlog-ccruper.vercel.app`) → `Release`, adjuntando `v1.0.zip` generado a partir de `dist/`.

## Organización del trabajo

### Definición de Hecho

Para dar una tarea por terminada en el tablero y poder fusionar su rama a main:
- [x] El código pasa `npm run lint` y `npm run format:check` sin avisos ni errores.
- [x] La funcionalidad está probada con Vitest (`npm test` / `npm run coverage` ≥ 90 %) y con Playwright (`npm run e2e`) en verde.
- [x] No se utilizan librerías de terceros en JavaScript ni APIs remotas.
- [x] Se comprueba la seguridad de sesión y los permisos de usuario/administrador.
- [x] La Pull Request en GitHub tiene el workflow de integración continua en verde y, en despliegue continuo, pasa `E2E desplegado`.

### Sprints

| Sprint | *Tag* | Qué incluye | Reflexión |
|--------|-------|-------------|-----------|
| 1 | `v0.1` | Gestión de usuarios en `localStorage`, roles (`administrador` para el primer usuario), resumen SHA-256 (`js/clave.js`), control de sesión en `sessionStorage`, avisos por `CustomEvent`, formularios de registro y login con validaciones en tiempo real y anti-doble envío, suite de 74 tests unitarios y workflow de CI (Calidad + Tests). | La modularización en ES Modules con inyección de dependencias (`AlmacenFalso`) ha permitido alcanzar más de un 90% de cobertura sin tocar el navegador. Fue clave entender el asincronismo de la Web Crypto API y resolver las condiciones de carrera con banderas de estado en el formulario. Para el Sprint 2 planificaremos con mayor antelación el modelado de la entidad y la paginación. |
| 2 | `v0.2` | Entidad deportiva en `localStorage` aislada por usuario, validadores con regex y reglas fisiológicas, paginación pura sincronizada con URL, ficha con campo condicional y grupo dinámico (1–5), validación en tiempo real en captura/burbuja en los 3 formularios, listado con *debounce* y `<dialog>`, zona de administración de roles, tests de integración en `happy-dom`, cobertura ≥ 90 %, recorridos E2E con Playwright y pipeline CI completo de 3 trabajos (`Calidad` → `Tests` → `E2E`). | Centralizar la validación en `js/validacion-formularios.js` usando `blur` en captura y `data-validar` evitó duplicar lógica en los 3 formularios, aunque las pruebas de integración sobre HTML real destaparon sutiles diferencias como el falso `stepMismatch` de `happy-dom` con `step="0.01"`. Completar la pirámide (203 unitarios + 11 integración + 2 E2E) con un `97,76 %` de cobertura en funciones puras da una base muy sólida para afrontar el despliegue continuo en Vercel en el Sprint 3. |
| 3 | `v1.0` | Despliegue automático en Vercel con *Deployment Checks* (`Calidad`, `Tests`, `E2E`, `E2E desplegado`), corrección de condición de carrera por latencia en `ficha.js`/`ayudas.js`, workflow `despliegue.yml` (`deployment_status` + `repository_dispatch`), prueba de humo `e2e/humo.spec.js`, workflow `release.yml` validado con `v0.9` y `v1.0`, demostración de versión retenida, JSDoc completo (`npm run docs`), blog y evidencias. | Probar contra una URL real en Vercel sacó a la luz fallos invisibles en local: la latencia de carga de los módulos ES frente a la velocidad de Playwright en `ficha.html`, la diferencia entre `serve` con `cleanUrls: false` (`/index.html`) y Vercel, y el bloqueo mutuo entre *Deployment Checks* y `deployment_status` en producción resuelto con `repository_dispatch`. El resultado es una cadena completa donde nada roto llega a los usuarios y la Definición de Hecho se ha cumplido al 100 %. |

**Tablero de Trello:**
https://trello.com/invite/b/6aec9ce9063c16b7c0047ea8/ATTI178831c6a60f25f26ec0e00a2054500d26E02A60/dwec-sportlog

**Blog del proyecto:** [blog/README.md](blog/README.md)

### Ramas y versiones

Cada funcionalidad se desarrolla en una rama independiente y se integra en `main` exclusivamente mediante **Pull Request con Merge Commit**. Se utiliza merge commit en lugar de rebase o squash porque preserva la historia fidedigna del proyecto, vincula cada cambio con su revisión en GitHub y asocia los informes de ejecución de GitHub Actions a cada commit de integración de forma inmutable.

El archivo `.gitignore` excluye `node_modules/`, `dist/`, `docs/`, `coverage/`, `playwright-report/`, `test-results/` y archivos propios del sistema operativo (`.DS_Store`, `Thumbs.db`), ya que son dependencias instalables o artefactos compilados/generados automáticamente que no deben contaminar el control de versiones.

| Rama | Funcionalidad | *Pull request* |
|------|---------------|----------------|
| `sprint-1-documentacion` | Documentación inicial, entidad y tablas | [#1](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/1) |
| `sprint-1-maquetacion` | Maquetación base de las 5 páginas y estilos Dark Pro | [#2](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/2) |
| `sprint-1-avisos` | Módulo desacoplado de avisos con CustomEvent | [#3](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/3) |
| `sprint-1-usuarios` | Módulo de usuarios, roles, hash SHA-256 y resiliencia | [#4](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/4) |
| `sprint-1-registro` | Formulario de Registro interactivo y feedback en vivo | [#5](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/5) |
| `sprint-1-login` | Formulario de Login, redirecciones y anti-doble envío | [#6](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/6) |
| `sprint-1-calidad` | Reglas adicionales de ESLint, Prettier y documentación | [#7](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/7) |
| `sprint-1-tests` | Suite consolidada de tests unitarios (74 tests) | [#8](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/8) |
| `sprint-1-ci` | Workflow de GitHub Actions (Calidad + Tests) | [#9](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/9) |
| `sprint-1-cierre` | Entrada del blog, reflexión y cierre de Sprint 1 | [#10](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/10) |
| `actualizacion-vistas-y-registro` | Dinamización de vistas y registro continuo para admins | [#11](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/11) |
| `sprint-2-entidades` | Módulo de datos de entrenamientos y aislamiento por usuario (S2-01) | [#12](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/12) |
| `sprint-2-validadores` | Validadores de entidad deportiva con regex y tests it.each (S2-02) | [#13](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/13) |
| `sprint-2-paginacion` | Módulo de paginación pura y sincronización con URL (S2-03) | [#14](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/14) |
| `sprint-2-ficha-base` | Formulario de ficha con modo alta/edición y campo condicional (S2-04) | [#15](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/15) |
| `sprint-2-ficha-dinamica` | Grupo dinámico de ejercicios y duración horas/min (S2-05) | [#16](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/16) |
| `sprint-2-validacion-tiempo-real` | Sistema de validación en tiempo real en los 3 formularios (S2-06) | [#17](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/17) |
| `sprint-2-listado` | Listado con buscador con debounce, paginación y borrado modal (S2-07) | [#18](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/18) |
| `sprint-2-usuarios` | Zona de administración de usuarios y gestión de roles (S2-08) | [#19](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/19) |
| `sprint-2-readme` | Actualización de documentación del README hasta S2-08 | [#20](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/20) |
| `sprint-2-integracion` | Tests de integración de páginas y umbral de cobertura (S2-09) | [#21](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/21) |
| `sprint-2-e2e` | Recorridos End-to-End con Playwright (S2-10) | [#22](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/22) |
| `sprint-2-cierre` | Pipeline CI Paso 2, blog, documentación y cierre de Sprint 2 (S2-11) | [#23](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/23) |
| `sprint-3-despliegue` | Corrección latencia en ficha/E2E y workflow `despliegue.yml` (S3-02) | [#24](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/24) |
| `sprint-3-release` | Prueba de humo `e2e/humo.spec.js` y workflow `release.yml` (S3-03) | [#25](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/25) |
| `sprint-3-despliegue-prod` | Soporte `repository_dispatch` en `despliegue.yml` para producción (S3-02) | [#26](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/26) |
| `sprint-3-jsdoc` | JSDoc completo (`npm run docs`) y captura `img/pr-comprobaciones.png` (S3-04) | [#27](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/27) |
| `sprint-3-simulacion-retenido` | Simulación intencionada de fallo E2E para evidenciar versión retenida (S3-04) | [#28](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/28) |
| `sprint-3-cierre` | Reversión de prueba retenida, evidencias, blog, README y cierre `v1.0` (S3-04) | [#29](https://github.com/fpftoro-docencia/dwec-2dawt-2627-proyectodomeval-ccruper0503/pull/29) |

**Versión de entrega actual:** `v1.1`
