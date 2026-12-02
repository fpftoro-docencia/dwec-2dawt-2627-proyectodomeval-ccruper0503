/**
 * Sistema desacoplado de avisos accesibles para la aplicación SportLog.
 *
 * Requiere en el HTML un contenedor con `id="contenedor-avisos"` y `role="status"`.
 *
 * @module avisos
 */

const CLAVE_AVISO_PENDIENTE = 'sportlog_aviso_pendiente';
const documentosConOyente = new WeakSet();
const contenedoresConDelegacion = new WeakSet();

/**
 * Carga útil de un evento personalizado `aviso`.
 *
 * @typedef {Object} DetalleAviso
 * @property {string} mensaje Texto descriptivo a mostrar al usuario.
 * @property {'success'|'danger'|'warning'|'info'} [tipo='info'] Variante visual de alerta Bootstrap.
 */

/**
 * Evento personalizado que burbujea hasta `document` para mostrar alertas accesibles.
 *
 * @event aviso
 * @type {CustomEvent}
 * @property {DetalleAviso} detail Mensaje y tipo de alerta.
 */

/**
 * Lanza un aviso personalizado en el elemento especificado que sube mediante burbuja.
 *
 * @param {HTMLElement} elemento Elemento desde donde se dispara el evento.
 * @param {string} mensaje Texto descriptivo del aviso.
 * @param {'success'|'danger'|'warning'|'info'} [tipo='info'] Tipo de alerta de Bootstrap.
 * @fires aviso
 * @example
 * lanzarAviso(formulario, 'Operación completada.', 'success');
 */
export function lanzarAviso(elemento, mensaje, tipo = 'info') {
  const evento = new CustomEvent('aviso', {
    bubbles: true,
    detail: { mensaje, tipo },
  });
  elemento.dispatchEvent(evento);
}

/**
 * Guarda un aviso en el almacenamiento de sesión para mostrarlo tras navegar a otra página.
 *
 * @param {string} mensaje Texto del aviso.
 * @param {'success'|'danger'|'warning'|'info'} [tipo='info'] Tipo de alerta.
 * @param {Storage} [almacen=sessionStorage] Objeto de almacenamiento a utilizar.
 * @example
 * guardarAvisoParaSiguientePagina('Sesión cerrada.', 'info', sessionStorage);
 */
export function guardarAvisoParaSiguientePagina(mensaje, tipo = 'info', almacen = sessionStorage) {
  almacen.setItem(CLAVE_AVISO_PENDIENTE, JSON.stringify({ mensaje, tipo }));
}

/**
 * Construye y sustituye de una sola vez una alerta accesible en el contenedor indicado.
 *
 * @param {string} mensaje Mensaje a mostrar.
 * @param {string} tipo Tipo de alerta Bootstrap.
 * @param {HTMLElement} contenedor Elemento contenedor donde pintar la alerta.
 */
function renderizarAlerta(mensaje, tipo, contenedor) {
  const doc = contenedor.ownerDocument;
  const alerta = doc.createElement('div');
  alerta.className = `alert alert-${tipo} alert-dismissible fade show`;
  alerta.setAttribute('role', 'alert');

  const texto = doc.createElement('span');
  texto.textContent = String(mensaje);
  alerta.appendChild(texto);

  const botonCerrar = doc.createElement('button');
  botonCerrar.type = 'button';
  botonCerrar.className = 'btn-close';
  botonCerrar.setAttribute('aria-label', 'Cerrar aviso');
  alerta.appendChild(botonCerrar);

  // Sustitución atómica en el DOM de una sola vez
  contenedor.replaceChildren(alerta);
}

/**
 * Inicia el sistema de avisos:
 * 1. Registra delegación de cierre `.btn-close` en `#contenedor-avisos`.
 * 2. Comprueba si había un aviso diferido de la página anterior y lo muestra.
 * 3. Registra un único oyente global en `documento` para el evento propio `aviso`.
 *
 * @param {Document} [documento=document] Documento en el que escuchar los eventos.
 * @param {Storage} [almacen=sessionStorage] Almacenamiento donde consultar avisos pendientes.
 * @listens document#aviso
 * @listens HTMLElement#click
 * @example
 * iniciarAvisos(document, sessionStorage);
 */
export function iniciarAvisos(documento = document, almacen = sessionStorage) {
  const contenedor = documento.getElementById('contenedor-avisos');
  if (!contenedor) {
    return;
  }

  if (!contenedoresConDelegacion.has(contenedor)) {
    contenedoresConDelegacion.add(contenedor);
    contenedor.addEventListener('click', (evento) => {
      const botonCerrar = evento.target.closest('.btn-close');
      if (!botonCerrar) {
        return;
      }
      const alerta = botonCerrar.closest('.alert');
      if (alerta) {
        alerta.remove();
      }
    });
  }

  try {
    const guardado = almacen.getItem(CLAVE_AVISO_PENDIENTE);
    if (guardado) {
      almacen.removeItem(CLAVE_AVISO_PENDIENTE);
      const datos = JSON.parse(guardado);
      const tieneMensaje =
        Boolean(datos) &&
        typeof datos === 'object' &&
        typeof datos.mensaje === 'string' &&
        datos.mensaje.length > 0;
      if (tieneMensaje) {
        renderizarAlerta(datos.mensaje, datos.tipo || 'info', contenedor);
      }
    }
  } catch {
    almacen.removeItem(CLAVE_AVISO_PENDIENTE);
  }

  if (!documentosConOyente.has(documento)) {
    documentosConOyente.add(documento);
    documento.addEventListener('aviso', (evento) => {
      const contenedorActual = documento.getElementById('contenedor-avisos');
      const { mensaje, tipo } = evento.detail || {};
      if (contenedorActual && mensaje) {
        renderizarAlerta(mensaje, tipo || 'info', contenedorActual);
      }
    });
  }
}
