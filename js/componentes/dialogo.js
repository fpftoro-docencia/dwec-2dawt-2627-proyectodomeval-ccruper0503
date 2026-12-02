/**
 * Componente reutilizable para controlar elementos nativos `<dialog>` de forma accesible
 * tanto en navegadores reales (`showModal` / `close`) como en entornos simulados de test.
 *
 * @module componentes/dialogo
 */

/**
 * Objeto controlador con métodos propios sobre un elemento `<dialog>`.
 *
 * @typedef {Object} ControladorDialogo
 * @property {function(): void} abrir Muestra el diálogo modal atrapando el foco.
 * @property {function(): void} cerrar Cierra el diálogo modal.
 * @property {function(): boolean} estaAbierto Indica si el diálogo se encuentra abierto.
 */

/**
 * Crea un controlador con métodos `abrir`, `cerrar` y `estaAbierto` para un `<dialog>`.
 *
 * @param {HTMLDialogElement|null} dialogo Elemento `<dialog>` del DOM.
 * @returns {ControladorDialogo} Objeto con métodos para operar el diálogo.
 * @example
 * const modal = crearControladorDialogo(document.getElementById('dialogo-borrar'));
 * modal.abrir();
 */
export function crearControladorDialogo(dialogo) {
  return {
    abrir() {
      if (!dialogo) {
        return;
      }
      if (typeof dialogo.showModal === 'function') {
        dialogo.showModal();
      } else {
        dialogo.setAttribute('open', '');
      }
    },
    cerrar() {
      if (!dialogo) {
        return;
      }
      if (typeof dialogo.close === 'function') {
        dialogo.close();
      } else {
        dialogo.removeAttribute('open');
      }
    },
    estaAbierto() {
      if (!dialogo) {
        return false;
      }
      return Boolean(dialogo.open) || dialogo.hasAttribute('open');
    },
  };
}
