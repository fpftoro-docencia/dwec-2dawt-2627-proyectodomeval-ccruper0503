/**
 * Controlador de la página de alta y edición de entrenamientos (`ficha.html`).
 *
 * Gestiona modo alta/edición (`?id=`), duración horas/minutos, campo condicional con `hidden` + `disabled`,
 * grupo dinámico de ejercicios desde `<template>` (1–5 filas), lectura con `FormData.getAll()`,
 * validación accesible en tiempo real y prevención de doble envío.
 *
 * @module paginas/ficha
 */

import { iniciarAvisos, guardarAvisoParaSiguientePagina } from '../avisos.js';
import { crearGestorSesion } from '../sesion.js';
import { crearRepositorioEntrenamientos } from '../entrenamientos.js';
import { iniciarValidacionFormulario } from '../validacion-formularios.js';

export const MIN_EJERCICIOS = 1;
export const MAX_EJERCICIOS = 5;

const TEXTOS_RPE = Object.freeze({
  1: 'RPE 1 · Muy suave',
  2: 'RPE 2 · Fácil',
  3: 'RPE 3 · Moderado bajo',
  4: 'RPE 4 · Moderado',
  5: 'RPE 5 · Aeróbico cómodo',
  6: 'RPE 6 · Tempo constante',
  7: 'RPE 7 · Duro / Umbral',
  8: 'RPE 8 · Muy duro',
  9: 'RPE 9 · Esfuerzo extremo submáximo',
  10: 'RPE 10 · Esfuerzo Máximo absoluto',
});

/**
 * Construye una fila de ejercicio clonando `<template id="plantilla-ejercicio">` y asignando
 * identificadores únicos, `htmlFor` y `aria-describedby`.
 *
 * @param {HTMLTemplateElement} plantilla Plantilla HTML de fila de ejercicio.
 * @param {number} indice Índice incremental único de la fila.
 * @param {Object} [valores={}] Valores iniciales opcionales.
 * @returns {DocumentFragment} Fragmento DOM listo para insertar.
 */
function construirFilaEjercicio(plantilla, indice, { nombre = '', detalle = '' } = {}) {
  const fragmento = plantilla.content.cloneNode(true);
  const fila = fragmento.querySelector('.fila-ejercicio') || fragmento.firstElementChild;

  const idNombre = `ejercicio-nombre-${indice}`;
  const idDetalle = `ejercicio-detalle-${indice}`;
  const idErrorNombre = `error-${idNombre}`;
  const idErrorDetalle = `error-${idDetalle}`;

  const inputNombre = fila.querySelector('.campo-ejercicio-nombre');
  const labelNombre = fila.querySelector('.etiqueta-ejercicio-nombre');
  const errorNombre = fila.querySelector('.caja-error-ejercicio-nombre');

  const inputDetalle = fila.querySelector('.campo-ejercicio-detalle');
  const labelDetalle = fila.querySelector('.etiqueta-ejercicio-detalle');
  const errorDetalle = fila.querySelector('.caja-error-ejercicio-detalle');

  if (inputNombre) {
    inputNombre.id = idNombre;
    inputNombre.value = String(nombre);
    if (labelNombre) {
      labelNombre.htmlFor = idNombre;
    }
    if (errorNombre) {
      errorNombre.id = idErrorNombre;
      inputNombre.setAttribute('aria-describedby', idErrorNombre);
    }
  }

  if (inputDetalle) {
    inputDetalle.id = idDetalle;
    inputDetalle.value = String(detalle);
    if (labelDetalle) {
      labelDetalle.htmlFor = idDetalle;
    }
    if (errorDetalle) {
      errorDetalle.id = idErrorDetalle;
      inputDetalle.setAttribute('aria-describedby', idErrorDetalle);
    }
  }

  return fragmento;
}

/**
 * Extrae y normaliza los datos del formulario usando `FormData` (`get` y `getAll`).
 *
 * @param {HTMLFormElement} formulario Formulario validado.
 * @param {boolean} esCompeticionActiva Estado del interruptor de competición.
 * @returns {Object} Objeto entrenamiento normalizado listo para persistir.
 */
function construirDatosDesdeFormulario(formulario, esCompeticionActiva) {
  const formData = new FormData(formulario);

  const horas = Number.parseInt(String(formData.get('duracionHoras') ?? '0'), 10) || 0;
  const minutos = Number.parseInt(String(formData.get('duracionMinutos') ?? '0'), 10) || 0;
  const totalMinutos =
    horas * 60 + minutos || Number.parseFloat(String(formData.get('duracion') ?? '0')) || 0;

  const nombresEjercicios = formData.getAll('ejercicioNombre[]');
  const detallesEjercicios = formData.getAll('ejercicioDetalle[]');

  const ejercicios = nombresEjercicios
    .map((nombre, idx) => ({
      nombre: String(nombre ?? '').trim(),
      detalle: String(detallesEjercicios[idx] ?? '').trim(),
    }))
    .filter((ej) => ej.nombre.length > 0);

  const distanciaRaw = String(formData.get('distancia') ?? '').trim();
  const frecuenciaRaw = String(formData.get('frecuenciaCardiaca') ?? '').trim();
  const ritmoRaw = String(formData.get('ritmo') ?? '').trim();
  const caloriasRaw = String(formData.get('calorias') ?? '').trim();
  const rpeRaw = String(formData.get('esfuerzoRpe') ?? '').trim();

  return {
    titulo: String(formData.get('titulo') ?? '').trim(),
    disciplina: String(formData.get('disciplina') ?? ''),
    fecha: String(formData.get('fecha') ?? ''),
    duracion: totalMinutos,
    duracionHoras: horas,
    duracionMinutos: minutos,
    distancia: distanciaRaw !== '' ? Number.parseFloat(distanciaRaw) : null,
    ritmo: ritmoRaw !== '' ? ritmoRaw : null,
    frecuenciaCardiaca: frecuenciaRaw !== '' ? Number.parseInt(frecuenciaRaw, 10) : null,
    calorias: caloriasRaw !== '' ? Number.parseInt(caloriasRaw, 10) : null,
    esfuerzoRpe: rpeRaw !== '' ? Number.parseInt(rpeRaw, 10) : 7,
    esCompeticion: esCompeticionActiva,
    nombreCompeticion: esCompeticionActiva
      ? String(formData.get('nombreCompeticion') ?? '').trim()
      : null,
    dorsal: esCompeticionActiva ? String(formData.get('dorsal') ?? '').trim() : null,
    ejercicios,
    notas: String(formData.get('notas') ?? '').trim(),
  };
}

/**
 * Inicializa el comportamiento de la página `ficha.html`.
 *
 * @param {Object} [opciones={}] Dependencias inyectables de navegador y almacenamiento.
 * @param {Document} [opciones.documento=document] Documento DOM.
 * @param {Storage} [opciones.almacenSesion=sessionStorage] Almacén de sesión activa.
 * @param {Storage} [opciones.almacenEntrenamientos=localStorage] Almacén de entrenamientos.
 * @param {Function} [opciones.navegar] Función de navegación.
 * @param {Location|Object} [opciones.ubicacion] Objeto de ubicación para leer `?id=`.
 * @listens HTMLInputElement#input
 * @listens HTMLInputElement#change
 * @listens HTMLElement#click
 * @listens HTMLFormElement#submit
 * @fires aviso
 */
export function iniciarFicha({
  documento = document,
  almacenSesion = sessionStorage,
  almacenEntrenamientos = localStorage,
  navegar = (url) => location.replace(url),
  ubicacion = typeof window !== 'undefined' ? window.location : null,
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

  const formulario = documento.getElementById('formulario-ficha');
  if (!formulario) {
    return;
  }

  const tituloFicha = documento.getElementById('titulo-ficha');
  const campoFecha = documento.getElementById('fecha');
  const campoHoras = documento.getElementById('duracion-horas');
  const campoMinutos = documento.getElementById('duracion-minutos');
  const campoDuracion = documento.getElementById('duracion');
  const textoTotalDuracion = documento.getElementById('duracion-total-texto');
  const checkCompeticion = documento.getElementById('es-competicion');
  const bloqueCondicional = documento.getElementById('campo-condicional-competicion');
  const campoNombreCompeticion = documento.getElementById('nombre-competicion');
  const campoDorsal = documento.getElementById('dorsal');
  const rpeInput = documento.getElementById('esfuerzo-rpe');
  const rpeValor = documento.getElementById('valor-rpe');
  const btnAnadirEjercicio = documento.getElementById('btn-anadir-ejercicio');
  const contenedorEjercicios = documento.getElementById('contenedor-ejercicios');
  const plantillaEjercicio = documento.getElementById('plantilla-ejercicio');
  const btnGuardar = documento.getElementById('btn-guardar-ficha');

  const validacion = iniciarValidacionFormulario(formulario, {
    validadores: {
      duracionTotal: () => {
        const horas = Number.parseInt(String(campoHoras?.value ?? '0'), 10) || 0;
        const minutos = Number.parseInt(String(campoMinutos?.value ?? '0'), 10) || 0;
        if (horas * 60 + minutos < 1) {
          return {
            valido: false,
            error: 'La duración total debe ser de al menos 1 minuto.',
          };
        }
        return { valido: true };
      },
    },
    dependencias: {
      'duracion-horas': 'duracion-minutos',
    },
  });

  if (campoFecha) {
    campoFecha.max = new Date().toISOString().split('T')[0];
  }

  function actualizarDuracionTotal() {
    const horas = Number.parseInt(String(campoHoras?.value ?? '0'), 10) || 0;
    const minutos = Number.parseInt(String(campoMinutos?.value ?? '0'), 10) || 0;
    const totalMinutos = horas * 60 + minutos;

    if (campoDuracion) {
      campoDuracion.value = String(totalMinutos);
    }
    if (textoTotalDuracion) {
      textoTotalDuracion.textContent = `Tiempo total: ${totalMinutos} min (${horas}h ${minutos}m)`;
    }
  }

  function actualizarCampoCondicional(activo) {
    if (bloqueCondicional) {
      bloqueCondicional.hidden = !activo;
    }
    if (campoNombreCompeticion) {
      campoNombreCompeticion.disabled = !activo;
      if (!activo) {
        campoNombreCompeticion.value = '';
        validacion?.validarCampo(campoNombreCompeticion);
      }
    }
    if (campoDorsal) {
      campoDorsal.disabled = !activo;
      if (!activo) {
        campoDorsal.value = '';
        validacion?.validarCampo(campoDorsal);
      }
    }
  }

  let contadorEjercicios = 0;

  function actualizarLimitesEjercicios() {
    if (!contenedorEjercicios) {
      return;
    }
    const botonesQuitar = contenedorEjercicios.querySelectorAll('.boton-quitar-ejercicio');
    const total = botonesQuitar.length;
    botonesQuitar.forEach((btn) => {
      btn.disabled = total <= MIN_EJERCICIOS;
    });
    if (btnAnadirEjercicio) {
      btnAnadirEjercicio.disabled = total >= MAX_EJERCICIOS;
    }
  }

  function agregarFilaEjercicio(valores = {}) {
    if (!plantillaEjercicio || !contenedorEjercicios) {
      return;
    }
    contadorEjercicios += 1;
    const fragmento = construirFilaEjercicio(plantillaEjercicio, contadorEjercicios, valores);
    contenedorEjercicios.appendChild(fragmento);
    actualizarLimitesEjercicios();
  }

  function cargarRegistroEnFormulario(registro) {
    if (tituloFicha) {
      tituloFicha.textContent = 'Editar sesión deportiva';
    }
    if (btnGuardar) {
      btnGuardar.textContent = 'Guardar cambios';
    }

    const asignarValor = (id, valor) => {
      const el = documento.getElementById(id);
      if (el && valor !== undefined && valor !== null) {
        el.value = String(valor);
      }
    };

    asignarValor('titulo-sesion', registro.titulo || '');
    asignarValor('disciplina', registro.disciplina || '');
    asignarValor('fecha', registro.fecha || '');
    asignarValor('distancia', registro.distancia);
    asignarValor('ritmo', registro.ritmo);
    asignarValor('frecuencia-cardiaca', registro.frecuenciaCardiaca);
    asignarValor('calorias', registro.calorias);
    asignarValor('notas', registro.notas || '');

    const durTotal = Number(registro.duracion) || 0;
    const h =
      registro.duracionHoras !== undefined ? registro.duracionHoras : Math.floor(durTotal / 60);
    const m = registro.duracionMinutos !== undefined ? registro.duracionMinutos : durTotal % 60;
    asignarValor('duracion-horas', h);
    asignarValor('duracion-minutos', m);
    actualizarDuracionTotal();

    if (rpeInput && registro.esfuerzoRpe !== undefined) {
      rpeInput.value = String(registro.esfuerzoRpe);
      if (rpeValor) {
        rpeValor.textContent = TEXTOS_RPE[registro.esfuerzoRpe] || `RPE ${registro.esfuerzoRpe}`;
      }
    }

    const esComp = Boolean(registro.esCompeticion);
    if (checkCompeticion) {
      checkCompeticion.checked = esComp;
    }
    actualizarCampoCondicional(esComp);
    if (esComp) {
      asignarValor('nombre-competicion', registro.nombreCompeticion || '');
      asignarValor('dorsal', registro.dorsal || '');
    }

    if (contenedorEjercicios && plantillaEjercicio) {
      const listaEjercicios =
        Array.isArray(registro.ejercicios) && registro.ejercicios.length > 0
          ? registro.ejercicios
          : [{}];
      const fragmento = documento.createDocumentFragment();
      listaEjercicios.forEach((ej) => {
        contadorEjercicios += 1;
        fragmento.appendChild(construirFilaEjercicio(plantillaEjercicio, contadorEjercicios, ej));
      });
      // Sustitución atómica de todas las filas de una sola vez
      contenedorEjercicios.replaceChildren(fragmento);
      actualizarLimitesEjercicios();
    }
  }

  campoHoras?.addEventListener('input', actualizarDuracionTotal);
  campoMinutos?.addEventListener('input', actualizarDuracionTotal);

  checkCompeticion?.addEventListener('change', () => {
    actualizarCampoCondicional(checkCompeticion.checked);
  });

  rpeInput?.addEventListener('input', () => {
    if (rpeValor) {
      rpeValor.textContent = TEXTOS_RPE[rpeInput.value] || `RPE ${rpeInput.value}`;
    }
  });

  contenedorEjercicios?.addEventListener('click', (evento) => {
    const btnQuitar = evento.target.closest('.boton-quitar-ejercicio');
    if (!btnQuitar || btnQuitar.disabled) {
      return;
    }
    const fila = btnQuitar.closest('.fila-ejercicio');
    const totalFilas = contenedorEjercicios.querySelectorAll('.boton-quitar-ejercicio').length;
    if (fila && totalFilas > MIN_EJERCICIOS) {
      fila.remove();
      actualizarLimitesEjercicios();
    }
  });

  btnAnadirEjercicio?.addEventListener('click', () => {
    const totalFilas = contenedorEjercicios.querySelectorAll('.boton-quitar-ejercicio').length;
    if (totalFilas < MAX_EJERCICIOS) {
      agregarFilaEjercicio();
    }
  });

  const idEntrenamiento = ubicacion?.search
    ? new URLSearchParams(ubicacion.search).get('id')
    : null;
  let esEdicion = false;

  if (idEntrenamiento) {
    const registro = repoEntrenamientos.obtenerPorId(idEntrenamiento);
    if (!registro) {
      guardarAvisoParaSiguientePagina(
        'El entrenamiento solicitado no existe o fue eliminado.',
        'danger',
        almacenSesion,
      );
      navegar('listado.html');
      return;
    }
    esEdicion = true;
    cargarRegistroEnFormulario(registro);
  } else {
    actualizarCampoCondicional(Boolean(checkCompeticion?.checked));
    if (contenedorEjercicios && contenedorEjercicios.children.length === 0) {
      agregarFilaEjercicio();
    }
    actualizarDuracionTotal();
  }

  let enviando = false;

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();

    if (enviando) {
      return;
    }

    if (validacion ? !validacion.validarFormulario() : !formulario.checkValidity()) {
      return;
    }

    enviando = true;
    if (btnGuardar) {
      btnGuardar.disabled = true;
    }

    const esCompeticionActiva = Boolean(checkCompeticion?.checked);
    const datos = construirDatosDesdeFormulario(formulario, esCompeticionActiva);

    if (esEdicion) {
      repoEntrenamientos.actualizar(idEntrenamiento, datos);
      guardarAvisoParaSiguientePagina(
        'Sesión de entrenamiento actualizada con éxito.',
        'success',
        almacenSesion,
      );
    } else {
      repoEntrenamientos.crear(datos);
      guardarAvisoParaSiguientePagina(
        'Nueva sesión de entrenamiento registrada con éxito.',
        'success',
        almacenSesion,
      );
    }

    navegar('listado.html');
  });
}

// Inicialización automática en navegador
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => iniciarFicha());
  } else {
    iniciarFicha();
  }
}
