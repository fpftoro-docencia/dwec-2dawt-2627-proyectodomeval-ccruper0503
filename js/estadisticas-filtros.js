/**
 * Funciones puras de normalización, ordenación, filtrado y agregación estadística con `reduce`.
 * Separa la lógica de negocio pura de los controladores del DOM.
 *
 * @module estadisticas-filtros
 */

/**
 * Diccionario de etiquetas legibles por clave de disciplina deportiva.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const ETIQUETAS_DISCIPLINA = Object.freeze({
  running: 'Running',
  trail: 'Trail',
  ciclismo: 'Ciclismo',
  mtb: 'MTB',
  fuerza: 'Fuerza',
  natacion: 'Natación',
  hiit: 'HIIT',
  otro: 'Otro',
});

/**
 * Resumen de indicadores globales calculados para el listado de entrenamientos.
 *
 * @typedef {Object} KpisEntrenamientos
 * @property {number} totalSesiones Total de sesiones registradas.
 * @property {number} horasActivas Parte entera de horas acumuladas.
 * @property {number} minutosRestantes Minutos restantes de duración acumulada.
 * @property {number} distanciaTotal Distancia total acumulada en km.
 * @property {number} caloriasTotales Calorías totales acumuladas.
 */

/**
 * Normaliza un texto eliminando tildes/diacríticos y convirtiendo a minúsculas.
 *
 * @param {string} [texto=''] Texto de entrada.
 * @returns {string} Texto normalizado sin tildes ni mayúsculas.
 * @example
 * normalizarTexto('Maratón Épica'); // 'maraton epica'
 */
export function normalizarTexto(texto = '') {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Formatea una duración expresada en minutos totales.
 *
 * @param {number|string} minutosTotales Duración en minutos.
 * @returns {string} Duración legible (ej. `'1h 15m'` o `'45 min'`).
 * @example
 * formatearDuracion(75); // '1h 15m'
 * formatearDuracion(45); // '45 min'
 */
export function formatearDuracion(minutosTotales) {
  const numero = Number.parseInt(String(minutosTotales), 10);
  const minutosSeguros = Number.isNaN(numero) ? 0 : Math.max(0, numero);
  if (minutosSeguros < 60) {
    return `${minutosSeguros} min`;
  }
  const horas = Math.floor(minutosSeguros / 60);
  const minutos = minutosSeguros % 60;
  return `${horas}h ${minutos}m`;
}

/**
 * Formatea una fecha ISO 8601 en formato local español o devuelve `'—'` si no es válida.
 *
 * @param {string} fechaIso Cadena de fecha ISO.
 * @returns {string} Fecha formateada.
 * @example
 * formatearFechaAlta(''); // '—'
 */
export function formatearFechaAlta(fechaIso) {
  if (!fechaIso || typeof fechaIso !== 'string') {
    return '—';
  }
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return '—';
  }
  return fecha.toLocaleDateString('es-ES');
}

/**
 * Ordena los entrenamientos del más reciente al más antiguo sin mutar el array original.
 *
 * @param {Array<Object>} [lista=[]] Lista de entrenamientos.
 * @returns {Array<Object>} Copia ordenada de la lista.
 * @example
 * ordenarEntrenamientos([{ fecha: '2026-11-01' }, { fecha: '2026-11-10' }]);
 */
export function ordenarEntrenamientos(lista = []) {
  const coleccion = Array.isArray(lista)
    ? lista.filter((item) => Boolean(item) && typeof item === 'object')
    : [];

  return [...coleccion].sort((a, b) => {
    const fechaA = String(a.fecha ?? '');
    const fechaB = String(b.fecha ?? '');
    if (fechaB !== fechaA) {
      return fechaB.localeCompare(fechaA);
    }
    const creacionA = String(a.creadoEn ?? a.fechaCreacion ?? '');
    const creacionB = String(b.creadoEn ?? b.fechaCreacion ?? '');
    return creacionB.localeCompare(creacionA);
  });
}

/**
 * Filtra los entrenamientos por término de búsqueda (insensible a mayúsculas y tildes)
 * y por disciplina seleccionada.
 *
 * @param {Array<Object>} [lista=[]] Lista de entrenamientos.
 * @param {string} [termino=''] Término de búsqueda.
 * @param {string} [disciplina='todas'] Disciplina activa o `'todas'`.
 * @returns {Array<Object>} Lista filtrada.
 * @example
 * filtrarEntrenamientos([{ titulo: 'Maratón', disciplina: 'running' }], 'maraton', 'todas');
 */
export function filtrarEntrenamientos(lista = [], termino = '', disciplina = 'todas') {
  const coleccion = Array.isArray(lista)
    ? lista.filter((item) => Boolean(item) && typeof item === 'object')
    : [];
  const terminoNormalizado = normalizarTexto(termino);

  return coleccion.filter((item) => {
    if (disciplina && disciplina !== 'todas' && item.disciplina !== disciplina) {
      return false;
    }

    if (!terminoNormalizado) {
      return true;
    }

    const etiqueta = ETIQUETAS_DISCIPLINA[item.disciplina] || item.disciplina || '';
    const campos = [
      item.titulo,
      item.disciplina,
      etiqueta,
      item.notas,
      item.nombreCompeticion,
      item.ritmo,
    ];

    return campos.some((campo) => normalizarTexto(campo).includes(terminoNormalizado));
  });
}

/**
 * Calcula las métricas globales (KPIs) agregando los entrenamientos mediante `Array.prototype.reduce`.
 *
 * @param {Array<Object>} [lista=[]] Lista completa de entrenamientos del usuario.
 * @returns {KpisEntrenamientos} Totales agregados de sesiones, tiempo, distancia y calorías.
 * @example
 * calcularKpis([{ duracion: 90, distancia: 15, calorias: 800 }]);
 * // { totalSesiones: 1, horasActivas: 1, minutosRestantes: 30, distanciaTotal: 15, caloriasTotales: 800 }
 */
export function calcularKpis(lista = []) {
  const coleccion = Array.isArray(lista)
    ? lista.filter((item) => Boolean(item) && typeof item === 'object')
    : [];

  const acumulados = coleccion.reduce(
    (acc, item) => ({
      minutosTotales: acc.minutosTotales + (Number(item.duracion) || 0),
      distanciaTotal: acc.distanciaTotal + (Number(item.distancia) || 0),
      caloriasTotales: acc.caloriasTotales + (Number(item.calorias) || 0),
    }),
    { minutosTotales: 0, distanciaTotal: 0, caloriasTotales: 0 },
  );

  return {
    totalSesiones: coleccion.length,
    horasActivas: Math.floor(acumulados.minutosTotales / 60),
    minutosRestantes: acumulados.minutosTotales % 60,
    distanciaTotal: acumulados.distanciaTotal,
    caloriasTotales: acumulados.caloriasTotales,
  };
}

/**
 * Agrupa y cuenta cuántos entrenamientos pertenecen a cada disciplina usando `reduce`.
 *
 * @param {Array<Object>} [lista=[]] Lista completa de entrenamientos.
 * @returns {Map<string, number>} Mapa de disciplina a número de sesiones.
 * @example
 * contarPorDisciplina([{ disciplina: 'running' }, { disciplina: 'running' }]).get('running'); // 2
 */
export function contarPorDisciplina(lista = []) {
  const coleccion = Array.isArray(lista)
    ? lista.filter((item) => Boolean(item) && typeof item === 'object')
    : [];

  return coleccion.reduce((mapa, item) => {
    if (typeof item.disciplina === 'string' && item.disciplina.trim() !== '') {
      mapa.set(item.disciplina, (mapa.get(item.disciplina) || 0) + 1);
    }
    return mapa;
  }, new Map());
}

/**
 * Filtra la lista de usuarios por término de búsqueda (nombre o correo sin tildes) y por rol.
 *
 * @param {Array<Object>} usuarios Lista completa de usuarios.
 * @param {Object} [filtros={}] Criterios de filtrado.
 * @param {string} [filtros.termino=''] Texto de búsqueda.
 * @param {string} [filtros.filtroRol='todos'] Rol seleccionado (`'todos'`, `'administrador'`, `'usuario'`).
 * @returns {Array<Object>} Lista filtrada de usuarios.
 * @example
 * filtrarUsuarios([{ nombreUsuario: 'ana', correo: 'a@s.es', rol: 'usuario' }], { termino: 'ana' });
 */
export function filtrarUsuarios(usuarios, { termino = '', filtroRol = 'todos' } = {}) {
  const lista = Array.isArray(usuarios)
    ? usuarios.filter(
        (u) => Boolean(u) && typeof u === 'object' && typeof u.nombreUsuario === 'string',
      )
    : [];
  const busqueda = normalizarTexto(termino);

  return lista.filter((usuario) => {
    if (filtroRol !== 'todos' && usuario.rol !== filtroRol) {
      return false;
    }

    if (!busqueda) {
      return true;
    }

    const nombreNormalizado = normalizarTexto(usuario.nombreUsuario);
    const correoNormalizado = normalizarTexto(usuario.correo ?? '');
    return nombreNormalizado.includes(busqueda) || correoNormalizado.includes(busqueda);
  });
}
