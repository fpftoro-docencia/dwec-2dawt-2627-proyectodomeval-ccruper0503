/**
 * Módulo para la gestión y persistencia de entrenamientos en SportLog.
 * Cumple con el Requisito 14 del Sprint 2:
 * - Aislamiento de datos por usuario en localStorage (sportlog_entrenamientos_<nombreUsuario>).
 * - Identificador único por registro mediante crypto.randomUUID().
 * - Resiliencia y tolerancia a fallos ante JSON ausente o dañado.
 * - Operaciones CRUD puras con inyección de dependencias para tests.
 *
 * @module entrenamientos
 */

/**
 * Elemento individual del bloque dinámico de ejercicios de una sesión.
 *
 * @typedef {Object} EjercicioEntrenamiento
 * @property {string} nombre Nombre del ejercicio o intervalo.
 * @property {string} detalle Series, repeticiones y carga opcional (ej. `4x12@80kg`).
 */

/**
 * Sesión deportiva almacenada por usuario en `localStorage`.
 *
 * @typedef {Object} Entrenamiento
 * @property {string} id Identificador UUID v4 único.
 * @property {string} titulo Título descriptivo de la sesión.
 * @property {string} disciplina Clave de disciplina (`running`, `fuerza`, etc.).
 * @property {string} fecha Fecha de la sesión (`YYYY-MM-DD`).
 * @property {number} duracion Duración total en minutos.
 * @property {number} [duracionHoras] Horas completas introducidas en la ficha.
 * @property {number} [duracionMinutos] Minutos adicionales introducidos en la ficha.
 * @property {number|null} [distancia] Distancia en kilómetros o null.
 * @property {string|null} [ritmo] Ritmo medio de carrera en formato `mm:ss` o null.
 * @property {number|null} [frecuenciaCardiaca] Pulso medio en ppm o null.
 * @property {number|null} [calorias] Gasto calórico estimado o null.
 * @property {number} [esfuerzoRpe] Esfuerzo percibido (1-10).
 * @property {boolean} [esCompeticion] Indica si fue competición oficial.
 * @property {string|null} [nombreCompeticion] Nombre del evento si `esCompeticion` es true.
 * @property {string|null} [dorsal] Dorsal o posición si `esCompeticion` es true.
 * @property {Array<EjercicioEntrenamiento>} [ejercicios] Lista de ejercicios asociados.
 * @property {string} [notas] Observaciones del atleta.
 * @property {string} creadoEn Fecha de creación ISO 8601.
 * @property {string} [modificadoEn] Fecha de última edición ISO 8601.
 */

export const PREFIJO_ALMACEN_ENTRENAMIENTOS = 'sportlog_entrenamientos_';

/**
 * Genera la clave de almacenamiento normalizada para un usuario específico.
 *
 * @param {string} nombreUsuario Nombre del usuario propietario.
 * @returns {string} Clave en el almacenamiento.
 * @example
 * obtenerClaveEntrenamientos('Ana'); // 'sportlog_entrenamientos_ana'
 */
export function obtenerClaveEntrenamientos(nombreUsuario) {
  const normalizado = (nombreUsuario || '').trim().toLowerCase();
  return `${PREFIJO_ALMACEN_ENTRENAMIENTOS}${normalizado}`;
}

/**
 * Obtiene la lista completa de entrenamientos de un usuario.
 * Si el almacén está vacío, el JSON está dañado o contiene elementos corruptos, devuelve `[]`.
 *
 * @param {string} nombreUsuario Nombre del usuario.
 * @param {Storage} [almacen=localStorage] Almacén a consultar.
 * @returns {Array<Entrenamiento>} Lista de entrenamientos válidos del usuario.
 * @example
 * obtenerEntrenamientos('ana', almacen); // []
 */
export function obtenerEntrenamientos(nombreUsuario, almacen = localStorage) {
  if (!nombreUsuario || typeof nombreUsuario !== 'string') {
    return [];
  }
  const clave = obtenerClaveEntrenamientos(nombreUsuario);
  try {
    const raw = almacen.getItem(clave);
    if (!raw) {
      return [];
    }
    const datos = JSON.parse(raw);
    if (!Array.isArray(datos)) {
      return [];
    }
    return datos.filter(
      (item) => Boolean(item) && typeof item === 'object' && !Array.isArray(item),
    );
  } catch {
    return [];
  }
}

/**
 * Guarda la colección de entrenamientos de un usuario en el almacenamiento.
 *
 * @param {string} nombreUsuario Nombre del usuario.
 * @param {Array<Object>} entrenamientos Lista de sesiones a guardar.
 * @param {Storage} [almacen=localStorage] Almacén donde persistir.
 */
export function guardarEntrenamientos(nombreUsuario, entrenamientos, almacen = localStorage) {
  if (!nombreUsuario) {
    return;
  }
  const clave = obtenerClaveEntrenamientos(nombreUsuario);
  almacen.setItem(clave, JSON.stringify(entrenamientos));
}

/**
 * Busca una sesión de entrenamiento por su identificador único.
 *
 * @param {string} nombreUsuario Nombre del usuario.
 * @param {string} id Identificador único del entrenamiento.
 * @param {Storage} [almacen=localStorage] Almacén a consultar.
 * @returns {Entrenamiento|null} El entrenamiento encontrado o null si no existe.
 */
export function obtenerEntrenamientoPorId(nombreUsuario, id, almacen = localStorage) {
  if (!nombreUsuario || !id) {
    return null;
  }
  const lista = obtenerEntrenamientos(nombreUsuario, almacen);
  return lista.find((item) => item.id === id) || null;
}

// Alias para compatibilidad con nomenclaturas cortas
export const obtenerPorId = obtenerEntrenamientoPorId;

/**
 * Crea un nuevo registro de entrenamiento para el usuario, asignándole un id único
 * y marca de tiempo de creación.
 *
 * @param {string} nombreUsuario Nombre del usuario.
 * @param {Object} datosEntrenamiento Datos de la sesión deportiva.
 * @param {Storage} [almacen=localStorage] Almacén donde persistir.
 * @returns {Entrenamiento} El entrenamiento creado con su id y fechas.
 */
export function crearEntrenamiento(nombreUsuario, datosEntrenamiento, almacen = localStorage) {
  if (!nombreUsuario) {
    throw new Error('El nombre de usuario es obligatorio para registrar un entrenamiento');
  }

  const lista = obtenerEntrenamientos(nombreUsuario, almacen);
  const ahora = new Date().toISOString();
  const nuevo = {
    ...datosEntrenamiento,
    id: crypto.randomUUID(),
    creadoEn: ahora,
    fechaCreacion: ahora,
  };

  lista.push(nuevo);
  guardarEntrenamientos(nombreUsuario, lista, almacen);
  return nuevo;
}

/**
 * Actualiza un entrenamiento existente conservando su id y fecha de creación original.
 *
 * @param {string} nombreUsuario Nombre del usuario.
 * @param {string} id Identificador único del entrenamiento a actualizar.
 * @param {Object} datosActualizados Campos actualizados del entrenamiento.
 * @param {Storage} [almacen=localStorage] Almacén donde persistir.
 * @returns {Entrenamiento|null} El entrenamiento actualizado o null si no se encuentra.
 */
export function actualizarEntrenamiento(
  nombreUsuario,
  id,
  datosActualizados,
  almacen = localStorage,
) {
  if (!nombreUsuario || !id) {
    return null;
  }

  const lista = obtenerEntrenamientos(nombreUsuario, almacen);
  const indice = lista.findIndex((item) => item.id === id);
  if (indice === -1) {
    return null;
  }

  const anterior = lista[indice];
  const ahora = new Date().toISOString();
  const actualizado = {
    ...anterior,
    ...datosActualizados,
    id: anterior.id,
    creadoEn: anterior.creadoEn || anterior.fechaCreacion || ahora,
    fechaCreacion: anterior.fechaCreacion || anterior.creadoEn || ahora,
    modificadoEn: ahora,
  };

  lista[indice] = actualizado;
  guardarEntrenamientos(nombreUsuario, lista, almacen);
  return actualizado;
}

/**
 * Elimina un entrenamiento de la lista del usuario.
 *
 * @param {string} nombreUsuario Nombre del usuario.
 * @param {string} id Identificador único del entrenamiento a eliminar.
 * @param {Storage} [almacen=localStorage] Almacén donde persistir.
 * @returns {boolean} True si se encontró y eliminó, false en caso contrario.
 */
export function borrarEntrenamiento(nombreUsuario, id, almacen = localStorage) {
  if (!nombreUsuario || !id) {
    return false;
  }

  const lista = obtenerEntrenamientos(nombreUsuario, almacen);
  const longitudOriginal = lista.length;
  const filtrados = lista.filter((item) => item.id !== id);

  if (filtrados.length === longitudOriginal) {
    return false;
  }

  guardarEntrenamientos(nombreUsuario, filtrados, almacen);
  return true;
}

/**
 * Objeto repositorio con métodos propios para gestionar los entrenamientos de un deportista.
 *
 * @typedef {Object} RepositorioEntrenamientos
 * @property {function(): Array<Entrenamiento>} listar Obtiene todas las sesiones del usuario.
 * @property {function(string): (Entrenamiento|null)} obtenerPorId Busca una sesión por UUID.
 * @property {function(Object): Entrenamiento} crear Crea y persiste una nueva sesión.
 * @property {function(string, Object): (Entrenamiento|null)} actualizar Edita una sesión existente.
 * @property {function(string): boolean} borrar Elimina una sesión por UUID.
 */

/**
 * Crea un repositorio ligado a un usuario y a un `Storage`, exponiendo el CRUD mediante métodos.
 *
 * @param {string} nombreUsuario Identificador del deportista propietario.
 * @param {Storage} [almacen=localStorage] Almacenamiento subyacente.
 * @returns {RepositorioEntrenamientos} Objeto con métodos CRUD aislados por usuario.
 * @example
 * const repo = crearRepositorioEntrenamientos('ana', almacen);
 * repo.listar(); // []
 */
export function crearRepositorioEntrenamientos(nombreUsuario, almacen = localStorage) {
  return {
    listar() {
      return obtenerEntrenamientos(nombreUsuario, almacen);
    },
    obtenerPorId(id) {
      return obtenerEntrenamientoPorId(nombreUsuario, id, almacen);
    },
    crear(datosEntrenamiento) {
      return crearEntrenamiento(nombreUsuario, datosEntrenamiento, almacen);
    },
    actualizar(id, datosActualizados) {
      return actualizarEntrenamiento(nombreUsuario, id, datosActualizados, almacen);
    },
    borrar(id) {
      return borrarEntrenamiento(nombreUsuario, id, almacen);
    },
  };
}
