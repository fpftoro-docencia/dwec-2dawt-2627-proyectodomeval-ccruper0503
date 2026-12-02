/**
 * Controlador de la página principal de listado de entrenamientos (`listado.html`).
 *
 * Orquesta la vista privada: KPIs, tarjetas desde `<template>` sin `innerHTML`,
 * buscador con *debounce* insensible a mayúsculas y tildes, filtro por disciplina,
 * paginación sincronizada en URL y borrado con confirmación en `<dialog>`.
 *
 * @module paginas/listado
 */

import { iniciarAvisos, lanzarAviso } from '../avisos.js';
import { crearGestorSesion } from '../sesion.js';
import { crearRepositorioEntrenamientos } from '../entrenamientos.js';
import { crearControladorDialogo } from '../componentes/dialogo.js';
import {
  ETIQUETAS_DISCIPLINA,
  normalizarTexto,
  formatearDuracion,
  ordenarEntrenamientos,
  filtrarEntrenamientos,
  calcularKpis,
  contarPorDisciplina,
} from '../estadisticas-filtros.js';
import {
  ELEMENTOS_POR_PAGINA_DEFECTO,
  paginar,
  obtenerPaginaDeUrl,
  sincronizarPaginaEnUrl,
  reiniciarPaginaEnUrl,
  renderizarControlesPaginacion,
  manejarClickPaginacion,
} from '../paginacion.js';

export {
  normalizarTexto,
  formatearDuracion,
  ordenarEntrenamientos,
  filtrarEntrenamientos,
  calcularKpis,
};

export const RETRASO_DEBOUNCE_DEFECTO = 250;

const CLASES_DISCIPLINA = Object.freeze({
  running: 'running',
  trail: 'running',
  ciclismo: 'ciclismo',
  mtb: 'ciclismo',
  fuerza: 'fuerza',
  hiit: 'fuerza',
  natacion: 'natacion',
});

/**
 * Formatea la métrica combinada de ritmo y frecuencia cardíaca para la tarjeta.
 *
 * @param {Object} entrenamiento Datos de la sesión.
 * @returns {string} Texto formateado o `'—'`.
 */
function formatearRitmoYFrecuencia(entrenamiento) {
  const partes = [];
  if (entrenamiento.ritmo) {
    partes.push(`${entrenamiento.ritmo}/km`);
  }
  if (entrenamiento.frecuenciaCardiaca) {
    partes.push(`${entrenamiento.frecuenciaCardiaca} ppm`);
  }
  return partes.length > 0 ? partes.join(' · ') : '—';
}

/**
 * Crea un nodo de tarjeta de entrenamiento clonando `<template id="plantilla-entrenamiento">`.
 *
 * @param {HTMLTemplateElement} plantilla Plantilla HTML de tarjeta.
 * @param {Object} entrenamiento Registro de entrenamiento.
 * @returns {DocumentFragment|null} Fragmento listo para insertar.
 */
function crearTarjetaEntrenamiento(plantilla, entrenamiento) {
  if (!plantilla) {
    return null;
  }

  const fragmento = plantilla.content.cloneNode(true);
  const tarjeta = fragmento.querySelector('.tarjeta-entrenamiento');
  if (tarjeta) {
    tarjeta.dataset.id = String(entrenamiento.id ?? '');
  }

  const badgeDisciplina = fragmento.querySelector('.badge-disciplina');
  if (badgeDisciplina) {
    const claveDisciplina = entrenamiento.disciplina || 'otro';
    badgeDisciplina.textContent = ETIQUETAS_DISCIPLINA[claveDisciplina] || claveDisciplina;
    const claseExtra = CLASES_DISCIPLINA[claveDisciplina];
    if (claseExtra) {
      badgeDisciplina.classList.add(claseExtra);
    }
  }

  const elFecha = fragmento.querySelector('.tarjeta-fecha');
  if (elFecha) {
    elFecha.textContent = entrenamiento.fecha || '—';
  }

  const elTitulo = fragmento.querySelector('.tarjeta-titulo');
  if (elTitulo) {
    elTitulo.textContent = entrenamiento.titulo || 'Entrenamiento sin título';
  }

  const elSensaciones = fragmento.querySelector('.tarjeta-sensaciones');
  if (elSensaciones) {
    elSensaciones.textContent = entrenamiento.notas || 'Sin sensaciones registradas.';
  }

  const elDistancia = fragmento.querySelector('.distancia-num');
  if (elDistancia) {
    elDistancia.textContent =
      entrenamiento.distancia !== null && entrenamiento.distancia !== undefined
        ? `${entrenamiento.distancia} km`
        : '—';
  }

  const elDuracion = fragmento.querySelector('.duracion-num');
  if (elDuracion) {
    elDuracion.textContent = formatearDuracion(entrenamiento.duracion);
  }

  const elRitmo = fragmento.querySelector('.ritmo-num');
  if (elRitmo) {
    elRitmo.textContent = formatearRitmoYFrecuencia(entrenamiento);
  }

  const elRpe = fragmento.querySelector('.badge-rpe');
  if (elRpe) {
    elRpe.textContent = `RPE ${entrenamiento.esfuerzoRpe ?? '—'}/10`;
  }

  const enlaceEditar = fragmento.querySelector('.enlace-editar');
  if (enlaceEditar) {
    enlaceEditar.href = `ficha.html?id=${encodeURIComponent(entrenamiento.id || '')}`;
  }

  const botonBorrar = fragmento.querySelector('.boton-borrar');
  if (botonBorrar) {
    botonBorrar.dataset.id = String(entrenamiento.id ?? '');
    botonBorrar.dataset.titulo = String(entrenamiento.titulo ?? '');
    botonBorrar.setAttribute(
      'aria-label',
      `Borrar entrenamiento ${entrenamiento.titulo || ''}`.trim(),
    );
  }

  return fragmento;
}

/**
 * Actualiza los KPIs superiores del listado.
 *
 * @param {Document} documento Documento DOM.
 * @param {Object} elementos Referencias a nodos KPI.
 * @param {Array<Object>} todos Lista completa de entrenamientos.
 */
function actualizarKpisDom(documento, elementos, todos) {
  const kpis = calcularKpis(todos);

  if (elementos.kpiSesiones) {
    elementos.kpiSesiones.textContent = String(kpis.totalSesiones);
  }
  if (elementos.kpiTiempo) {
    elementos.kpiTiempo.textContent = `${kpis.horasActivas}h ${kpis.minutosRestantes}m`;
  }
  if (elementos.kpiDistancia) {
    const unidad = documento.createElement('small');
    unidad.className = 'unidad-kpi';
    unidad.textContent = ' km';
    elementos.kpiDistancia.replaceChildren(
      documento.createTextNode(kpis.distanciaTotal.toFixed(1)),
      unidad,
    );
  }
  if (elementos.kpiCalorias) {
    const unidad = documento.createElement('small');
    unidad.className = 'unidad-kpi';
    unidad.textContent = ' kcal';
    elementos.kpiCalorias.replaceChildren(
      documento.createTextNode(String(kpis.caloriasTotales)),
      unidad,
    );
  }
}

/**
 * Actualiza el texto resumen de la paginación sin usar `innerHTML`.
 *
 * @param {Document} documento Documento DOM.
 * @param {HTMLElement|null} resumenPaginacion Elemento resumen.
 * @param {number} pagina Página actual.
 * @param {number} totalPaginas Total de páginas.
 * @param {number} mostrados Registros mostrados en la página.
 */
function actualizarResumenPaginacion(
  documento,
  resumenPaginacion,
  pagina,
  totalPaginas,
  mostrados,
) {
  if (!resumenPaginacion) {
    return;
  }

  const strongPagina = documento.createElement('strong');
  strongPagina.textContent = String(pagina);

  const strongTotal = documento.createElement('strong');
  strongTotal.textContent = String(totalPaginas);

  const strongMostrados = documento.createElement('strong');
  strongMostrados.textContent = String(mostrados);

  resumenPaginacion.replaceChildren(
    documento.createTextNode('Página '),
    strongPagina,
    documento.createTextNode(' de '),
    strongTotal,
    documento.createTextNode(' · Mostrando '),
    strongMostrados,
    documento.createTextNode(' registros'),
  );
}

/**
 * Inicializa la página del listado de entrenamientos (`listado.html`).
 *
 * @param {Object} [opciones={}] Dependencias inyectables de navegador y almacenamiento.
 * @param {Document} [opciones.documento=document] Documento DOM.
 * @param {Storage} [opciones.almacenSesion=sessionStorage] Almacén de sesión activa.
 * @param {Storage} [opciones.almacenEntrenamientos=localStorage] Almacén de entrenamientos.
 * @param {Function} [opciones.navegar] Función de navegación.
 * @param {Location|Object} [opciones.ubicacion] Objeto de ubicación para leer la URL.
 * @param {History|Object} [opciones.historia] Objeto history para sincronizar la URL.
 * @param {number} [opciones.porPagina=ELEMENTOS_POR_PAGINA_DEFECTO] Registros por página.
 * @param {number} [opciones.retrasoDebounce=RETRASO_DEBOUNCE_DEFECTO] Retraso del buscador en ms.
 * @listens HTMLInputElement#input
 * @listens HTMLElement#click
 * @fires aviso
 */
export function iniciarListado({
  documento = document,
  almacenSesion = sessionStorage,
  almacenEntrenamientos = localStorage,
  navegar = (url) => location.replace(url),
  ubicacion = typeof window !== 'undefined' ? window.location : null,
  historia = typeof window !== 'undefined' ? window.history : null,
  porPagina = ELEMENTOS_POR_PAGINA_DEFECTO,
  retrasoDebounce = RETRASO_DEBOUNCE_DEFECTO,
} = {}) {
  iniciarAvisos(documento, almacenSesion);

  const gestorSesion = crearGestorSesion(almacenSesion, navegar);
  if (!gestorSesion.protegerPrivada()) {
    return;
  }

  gestorSesion.configurarCabecera(documento);
  const sesion = gestorSesion.obtener();
  const repoEntrenamientos = crearRepositorioEntrenamientos(
    sesion?.nombreUsuario,
    almacenEntrenamientos,
  );

  const contenedor = documento.getElementById('contenedor-entrenamientos');
  const plantilla = documento.getElementById('plantilla-entrenamiento');
  const panelVacio = documento.getElementById('panel-vacio');
  const panelVacioTitulo = documento.getElementById('panel-vacio-titulo');
  const panelVacioTexto = documento.getElementById('panel-vacio-texto');
  const campoBuscar = documento.getElementById('campo-buscar');
  const filtrosDisciplinas = documento.getElementById('filtros-disciplinas');
  const contadorResultados = documento.getElementById('contador-resultados');
  const paginacionNav = documento.getElementById('paginacion-entrenamientos');
  const resumenPaginacion = documento.getElementById('resumen-paginacion');
  const listaPaginacion = documento.getElementById('lista-paginacion');
  const elementosKpi = {
    kpiSesiones: documento.getElementById('kpi-sesiones'),
    kpiTiempo: documento.getElementById('kpi-tiempo'),
    kpiDistancia: documento.getElementById('kpi-distancia'),
    kpiCalorias: documento.getElementById('kpi-calorias'),
  };

  const dialogoEl = documento.getElementById('dialogo-borrar');
  const modalBorrar = crearControladorDialogo(dialogoEl);
  const dialogoBorrarNombre = documento.getElementById('dialogo-borrar-nombre');
  const btnCancelarBorrado = documento.getElementById('btn-cancelar-borrado');
  const btnConfirmarBorrado = documento.getElementById('btn-confirmar-borrado');

  const estado = {
    terminoBusqueda: '',
    disciplinaActiva: 'todas',
    paginaActual: obtenerPaginaDeUrl(ubicacion),
    totalPaginas: 1,
    idPendienteBorrado: null,
    temporizadorDebounce: null,
  };

  function renderizarPillsDisciplinas(todos) {
    if (!filtrosDisciplinas) {
      return;
    }

    const conteo = contarPorDisciplina(todos);
    if (estado.disciplinaActiva !== 'todas' && !conteo.has(estado.disciplinaActiva)) {
      estado.disciplinaActiva = 'todas';
    }

    const crearPill = (clave, texto) => {
      const btn = documento.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-filtro';
      btn.dataset.disciplina = clave;
      btn.textContent = texto;
      const activa = estado.disciplinaActiva === clave;
      if (activa) {
        btn.classList.add('activo');
      }
      btn.setAttribute('aria-pressed', String(activa));
      return btn;
    };

    const botones = [
      crearPill('todas', `Todos (${todos.length})`),
      ...Array.from(conteo.entries()).map(([clave, cantidad]) =>
        crearPill(clave, `${ETIQUETAS_DISCIPLINA[clave] || clave} (${cantidad})`),
      ),
    ];

    filtrosDisciplinas.replaceChildren(...botones);
  }

  function renderizar() {
    const todos = ordenarEntrenamientos(repoEntrenamientos.listar());
    actualizarKpisDom(documento, elementosKpi, todos);
    renderizarPillsDisciplinas(todos);

    const filtrados = filtrarEntrenamientos(todos, estado.terminoBusqueda, estado.disciplinaActiva);
    const resultado = paginar(filtrados, estado.paginaActual, porPagina);
    estado.totalPaginas = resultado.totalPaginas;

    if (resultado.paginaCorregida !== estado.paginaActual) {
      estado.paginaActual = resultado.paginaCorregida;
      sincronizarPaginaEnUrl(estado.paginaActual, { historia, ubicacion });
    }

    if (contadorResultados) {
      if (resultado.totalElementos === 0) {
        contadorResultados.textContent = 'Mostrando 0 entrenamientos';
      } else {
        const sufijo = resultado.totalElementos === 1 ? 'entrenamiento' : 'entrenamientos';
        contadorResultados.textContent = `Mostrando ${resultado.elementos.length} de ${resultado.totalElementos} ${sufijo}`;
      }
    }

    if (resultado.totalElementos === 0) {
      if (contenedor) {
        contenedor.hidden = true;
        contenedor.replaceChildren();
      }
      if (panelVacio) {
        panelVacio.hidden = false;
      }
      if (panelVacioTitulo && panelVacioTexto) {
        panelVacioTitulo.textContent =
          todos.length === 0
            ? 'Aún no hay entrenamientos guardados'
            : 'No se encontraron entrenamientos';
        panelVacioTexto.textContent =
          todos.length === 0
            ? 'Registra tu primera sesión para comenzar a visualizar tus métricas y progreso.'
            : 'Prueba con otros términos de búsqueda o cambia el filtro de disciplina.';
      }
    } else {
      if (panelVacio) {
        panelVacio.hidden = true;
      }
      if (contenedor) {
        contenedor.hidden = false;
        const fragmento = documento.createDocumentFragment();
        resultado.elementos
          .map((item) => crearTarjetaEntrenamiento(plantilla, item))
          .filter(Boolean)
          .forEach((tarjeta) => fragmento.appendChild(tarjeta));
        contenedor.replaceChildren(fragmento);
      }
    }

    if (paginacionNav) {
      paginacionNav.hidden = resultado.totalPaginas <= 1;
    }

    actualizarResumenPaginacion(
      documento,
      resumenPaginacion,
      resultado.paginaCorregida,
      resultado.totalPaginas,
      resultado.elementos.length,
    );

    if (listaPaginacion) {
      renderizarControlesPaginacion(listaPaginacion, {
        paginaActual: resultado.paginaCorregida,
        totalPaginas: resultado.totalPaginas,
        documento,
      });
    }
  }

  // Delegación permanente de paginación (un único oyente)
  if (listaPaginacion) {
    manejarClickPaginacion(
      listaPaginacion,
      (nuevaPagina) => {
        estado.paginaActual = nuevaPagina;
        sincronizarPaginaEnUrl(estado.paginaActual, { historia, ubicacion });
        renderizar();
      },
      () => ({ paginaActual: estado.paginaActual, totalPaginas: estado.totalPaginas }),
    );
  }

  campoBuscar?.addEventListener('input', () => {
    if (estado.temporizadorDebounce) {
      clearTimeout(estado.temporizadorDebounce);
    }
    estado.temporizadorDebounce = setTimeout(() => {
      estado.terminoBusqueda = campoBuscar.value;
      estado.paginaActual = 1;
      reiniciarPaginaEnUrl({ historia, ubicacion });
      renderizar();
    }, retrasoDebounce);
  });

  filtrosDisciplinas?.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.pill-filtro');
    if (!boton) {
      return;
    }
    const nuevaDisciplina = boton.dataset.disciplina || 'todas';
    if (nuevaDisciplina !== estado.disciplinaActiva) {
      estado.disciplinaActiva = nuevaDisciplina;
      estado.paginaActual = 1;
      reiniciarPaginaEnUrl({ historia, ubicacion });
      renderizar();
    }
  });

  if (contenedor && dialogoEl) {
    contenedor.addEventListener('click', (evento) => {
      const botonBorrar = evento.target.closest('.boton-borrar');
      if (!botonBorrar) {
        return;
      }
      estado.idPendienteBorrado = botonBorrar.dataset.id || null;
      if (!estado.idPendienteBorrado) {
        return;
      }
      if (dialogoBorrarNombre) {
        const titulo = botonBorrar.dataset.titulo || '';
        dialogoBorrarNombre.textContent = titulo;
        dialogoBorrarNombre.hidden = !titulo;
      }
      modalBorrar.abrir();
    });
  }

  btnCancelarBorrado?.addEventListener('click', () => {
    estado.idPendienteBorrado = null;
    modalBorrar.cerrar();
  });

  btnConfirmarBorrado?.addEventListener('click', () => {
    const id = estado.idPendienteBorrado;
    estado.idPendienteBorrado = null;
    modalBorrar.cerrar();
    if (!id) {
      return;
    }
    const eliminado = repoEntrenamientos.borrar(id);
    renderizar();
    if (eliminado) {
      lanzarAviso(
        contenedor || documento.body,
        'Entrenamiento eliminado correctamente.',
        'success',
      );
    }
  });

  renderizar();
}

// Iniciar automáticamente en el navegador
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => iniciarListado());
  } else {
    iniciarListado();
  }
}
