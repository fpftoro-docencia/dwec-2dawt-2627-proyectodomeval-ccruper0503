/**
 * Módulo de paginación pura y gestión de controles accesibles desde `<template>` en SportLog.
 *
 * Características:
 * - Función pura `paginar()` que devuelve elementos, página corregida y total de páginas.
 * - Corrección de páginas inválidas o fuera de límites a la más cercana.
 * - Clonación desde `<template>` y sustitución de una sola vez con `DocumentFragment` y `replaceChildren`.
 * - Sincronización en la URL (`?pagina=X`) con `URLSearchParams` y `history.replaceState`.
 * - Delegación de eventos permanente mediante `closest('.btn-pagina')`.
 *
 * @module paginacion
 */

/**
 * Resultado devuelto por la función pura `paginar`.
 *
 * @typedef {Object} ResultadoPaginacion
 * @property {Array} elementos Subconjunto de elementos de la página actual.
 * @property {number} paginaCorregida Número de página válido ajustado a límites.
 * @property {number} totalPaginas Número total de páginas (mínimo 1).
 * @property {number} totalElementos Cantidad total de elementos recibidos.
 * @property {number} porPagina Tamaño de página aplicado.
 */

export const ELEMENTOS_POR_PAGINA_DEFECTO = 6;

/**
 * Función pura que calcula la porción de elementos correspondiente a una página,
 * corrigiendo automáticamente valores fuera de límites.
 *
 * @param {Array} [lista=[]] Colección completa de elementos a paginar.
 * @param {number|string} [pagina=1] Número de página solicitado.
 * @param {number} [porPagina=ELEMENTOS_POR_PAGINA_DEFECTO] Elementos por página.
 * @returns {ResultadoPaginacion} Subconjunto paginado y metadatos de paginación.
 * @example
 * paginar(['a', 'b', 'c'], 2, 2);
 * // { elementos: ['c'], paginaCorregida: 2, totalPaginas: 2, totalElementos: 3, porPagina: 2 }
 */
export function paginar(lista = [], pagina = 1, porPagina = ELEMENTOS_POR_PAGINA_DEFECTO) {
  const elementosTotales = Array.isArray(lista) ? lista : [];
  const total = elementosTotales.length;

  const limiteParseado = Number.parseInt(String(porPagina), 10);
  const limiteSeguro = Math.max(1, limiteParseado || ELEMENTOS_POR_PAGINA_DEFECTO);
  const totalPaginas = Math.max(1, Math.ceil(total / limiteSeguro));

  // Si la página solicitada es <= 0, NaN o supera totalPaginas, se ajusta al extremo válido
  const paginaSolicitada = Number.parseInt(String(pagina), 10);
  let paginaCorregida = 1;

  if (Number.isInteger(paginaSolicitada)) {
    if (paginaSolicitada < 1) {
      paginaCorregida = 1;
    } else if (paginaSolicitada > totalPaginas) {
      paginaCorregida = totalPaginas;
    } else {
      paginaCorregida = paginaSolicitada;
    }
  }

  const inicio = (paginaCorregida - 1) * limiteSeguro;
  const fin = inicio + limiteSeguro;
  const elementos = total === 0 ? [] : elementosTotales.slice(inicio, fin);

  return {
    elementos,
    paginaCorregida,
    totalPaginas,
    totalElementos: total,
    porPagina: limiteSeguro,
  };
}

/**
 * Obtiene el número de página actual desde los parámetros de la URL (`?pagina=X`).
 *
 * @param {Location|null} [ubicacion=window.location] Objeto de ubicación del navegador.
 * @returns {number} Página parseada o 1 por defecto.
 * @example
 * obtenerPaginaDeUrl({ search: '?pagina=3' }); // 3
 */
export function obtenerPaginaDeUrl(
  ubicacion = typeof window !== 'undefined' ? window.location : null,
) {
  if (!ubicacion || !ubicacion.search) {
    return 1;
  }
  const params = new URLSearchParams(ubicacion.search);
  const valor = Number.parseInt(String(params.get('pagina') ?? ''), 10);
  return Number.isInteger(valor) && valor >= 1 ? valor : 1;
}

/**
 * Sincroniza la página activa en los parámetros de la URL sin recargar la página,
 * empleando `URLSearchParams` y `history.replaceState`.
 *
 * @param {number} pagina Número de página a reflejar.
 * @param {Object} [opciones={}] Objetos de navegador inyectables.
 * @param {History|null} [opciones.historia=window.history] Historial de navegación.
 * @param {Location|null} [opciones.ubicacion=window.location] Ubicación actual.
 * @example
 * sincronizarPaginaEnUrl(2, { historia, ubicacion });
 */
export function sincronizarPaginaEnUrl(
  pagina,
  {
    historia = typeof window !== 'undefined' ? window.history : null,
    ubicacion = typeof window !== 'undefined' ? window.location : null,
  } = {},
) {
  if (!historia || !ubicacion) {
    return;
  }

  const url = new URL(ubicacion.href);
  if (pagina > 1) {
    url.searchParams.set('pagina', String(pagina));
  } else {
    url.searchParams.delete('pagina');
  }

  historia.replaceState({}, '', url.toString());
}

/**
 * Reinicia la página a 1 en la URL (por ejemplo, al ejecutar un filtro o búsqueda).
 *
 * @param {Object} [opciones={}] Objetos de navegador inyectables.
 * @example
 * reiniciarPaginaEnUrl({ historia, ubicacion });
 */
export function reiniciarPaginaEnUrl(opciones = {}) {
  sincronizarPaginaEnUrl(1, opciones);
}

/**
 * Obtiene la plantilla `<template id="plantilla-item-paginacion">` del documento o construye
 * una `<template>` equivalente con métodos del DOM cuando se ejecuta en un test aislado.
 *
 * @param {Document} documento Documento propietario.
 * @param {HTMLTemplateElement|null} [plantillaExplicita=null] Plantilla opcional inyectada.
 * @returns {HTMLTemplateElement} Plantilla lista para clonar con `cloneNode(true)`.
 */
function resolverPlantillaItemPaginacion(documento, plantillaExplicita = null) {
  if (plantillaExplicita && plantillaExplicita.content) {
    return plantillaExplicita;
  }
  const existente = documento.getElementById('plantilla-item-paginacion');
  if (existente && existente.content) {
    return existente;
  }

  const plantilla = documento.createElement('template');
  const li = documento.createElement('li');
  li.className = 'paginacion-item';
  const boton = documento.createElement('button');
  boton.type = 'button';
  boton.className = 'btn-pagina';
  li.appendChild(boton);
  plantilla.content.appendChild(li);
  return plantilla;
}

/**
 * Clona un elemento de paginación desde la `<template>` y rellena sus atributos y `textContent`.
 *
 * @param {HTMLTemplateElement} plantilla Plantilla base del ítem.
 * @param {Object} config Configuración del botón.
 * @param {string} config.texto Texto visible del botón.
 * @param {string} [config.accion] Acción (`'anterior'` o `'siguiente'`).
 * @param {number} [config.pagina] Número de página si es botón numérico.
 * @param {string} [config.ariaLabel] Etiqueta accesible opcional.
 * @param {boolean} [config.deshabilitado=false] Si el botón está inactivo.
 * @param {boolean} [config.activo=false] Si corresponde a la página actual (`aria-current="page"`).
 * @returns {DocumentFragment} Fragmento clonado listo para acumular.
 */
function crearItemDesdePlantilla(
  plantilla,
  { texto, accion, pagina, ariaLabel, deshabilitado = false, activo = false },
) {
  const clon = plantilla.content.cloneNode(true);
  const boton = clon.querySelector('.btn-pagina');

  if (boton) {
    boton.textContent = texto;
    boton.disabled = Boolean(deshabilitado);
    if (accion) {
      boton.dataset.accion = accion;
    }
    if (pagina !== undefined) {
      boton.dataset.pagina = String(pagina);
    }
    if (ariaLabel) {
      boton.setAttribute('aria-label', ariaLabel);
    }
    if (activo) {
      boton.classList.add('activo');
      boton.setAttribute('aria-current', 'page');
    }
  }

  return clon;
}

/**
 * Renderiza los controles accesibles de paginación (Anterior, números y Siguiente) clonando
 * `<template>` y sustituyendo el contenido de `<ul class="paginacion-lista">` de una sola vez.
 *
 * @param {HTMLElement} contenedorLista Elemento `<ul>` donde inyectar los ítems.
 * @param {Object} opciones Configuración de renderizado.
 * @param {number} opciones.paginaActual Página activa.
 * @param {number} opciones.totalPaginas Total de páginas.
 * @param {Document} [opciones.documento=document] Documento DOM.
 * @param {HTMLTemplateElement|null} [opciones.plantilla=null] Plantilla `<template>` opcional.
 */
export function renderizarControlesPaginacion(
  contenedorLista,
  {
    paginaActual,
    totalPaginas,
    documento = typeof document !== 'undefined' ? document : null,
    plantilla = null,
  },
) {
  if (!contenedorLista || !documento) {
    return;
  }

  const plantillaResuelta = resolverPlantillaItemPaginacion(documento, plantilla);
  const fragmento = documento.createDocumentFragment();

  fragmento.appendChild(
    crearItemDesdePlantilla(plantillaResuelta, {
      texto: '← Anterior',
      accion: 'anterior',
      ariaLabel: 'Página anterior',
      deshabilitado: paginaActual <= 1,
    }),
  );

  const numeros = Array.from({ length: totalPaginas }, (_, idx) => idx + 1);
  numeros
    .map((numero) =>
      crearItemDesdePlantilla(plantillaResuelta, {
        texto: String(numero),
        pagina: numero,
        activo: numero === paginaActual,
      }),
    )
    .forEach((nodo) => fragmento.appendChild(nodo));

  fragmento.appendChild(
    crearItemDesdePlantilla(plantillaResuelta, {
      texto: 'Siguiente →',
      accion: 'siguiente',
      ariaLabel: 'Página siguiente',
      deshabilitado: paginaActual >= totalPaginas,
    }),
  );

  // Sustitución única sobre el DOM vivo
  contenedorLista.replaceChildren(fragmento);
}

/**
 * Conecta un único oyente delegado en el contenedor de paginación usando `closest('.btn-pagina')`.
 * Acepta tanto un objeto `{ paginaActual, totalPaginas }` como una función lectora de estado
 * para no tener que re-registrar el oyente en cada renderizado.
 *
 * @param {HTMLElement} contenedorLista Elemento contenedor `<ul>` de la paginación.
 * @param {Function} onCambiarPagina Callback invocado con el nuevo número de página.
 * @param {Object|Function} estadoOGetter Objeto `{ paginaActual, totalPaginas }` o función que lo devuelve.
 * @listens HTMLElement#click
 * @returns {Function} Función para desuscribir el evento si fuera necesario.
 */
export function manejarClickPaginacion(contenedorLista, onCambiarPagina, estadoOGetter) {
  if (!contenedorLista || typeof onCambiarPagina !== 'function') {
    return () => {};
  }

  const leerEstado = typeof estadoOGetter === 'function' ? estadoOGetter : () => estadoOGetter;

  const manejador = (evento) => {
    const boton = evento.target.closest('.btn-pagina');
    if (!boton || boton.disabled) {
      return;
    }

    const { paginaActual, totalPaginas } = leerEstado() || { paginaActual: 1, totalPaginas: 1 };

    if (boton.dataset.pagina) {
      const nuevaPagina = Number.parseInt(boton.dataset.pagina, 10);
      if (Number.isInteger(nuevaPagina) && nuevaPagina !== paginaActual) {
        onCambiarPagina(nuevaPagina);
      }
    } else if (boton.dataset.accion === 'anterior' && paginaActual > 1) {
      onCambiarPagina(paginaActual - 1);
    } else if (boton.dataset.accion === 'siguiente' && paginaActual < totalPaginas) {
      onCambiarPagina(paginaActual + 1);
    }
  };

  contenedorLista.addEventListener('click', manejador);
  return () => contenedorLista.removeEventListener('click', manejador);
}
