/**
 * Controlador de la página de administración de usuarios (`usuarios.html`).
 *
 * Protege la ruta para administradores, renderiza la tabla desde `<template>`,
 * filtra con *debounce* insensible a mayúsculas y tildes, sincroniza `?pagina=X` en la URL
 * y gestiona el cambio de roles mediante `<dialog>` nativo accesible.
 *
 * @module paginas/usuarios
 */

import { iniciarAvisos, lanzarAviso } from '../avisos.js';
import {
  ELEMENTOS_POR_PAGINA_DEFECTO,
  manejarClickPaginacion,
  obtenerPaginaDeUrl,
  paginar,
  reiniciarPaginaEnUrl,
  renderizarControlesPaginacion,
  sincronizarPaginaEnUrl,
} from '../paginacion.js';
import { crearGestorSesion } from '../sesion.js';
import { crearRepositorioUsuarios, ROL_ADMINISTRADOR, ROL_USUARIO } from '../usuarios.js';
import { normalizarTexto, filtrarUsuarios, formatearFechaAlta } from '../estadisticas-filtros.js';
import { crearControladorDialogo } from '../componentes/dialogo.js';

export { normalizarTexto, filtrarUsuarios };

export const RETRASO_BUSQUEDA_DEFECTO = 250;

/**
 * Crea una fila `<tr>` clonando `<template id="plantilla-fila-usuario">` y rellenándola
 * exclusivamente con `textContent` y atributos.
 *
 * @param {HTMLTemplateElement} plantilla Plantilla de fila de usuario.
 * @param {Object} usuario Datos del usuario.
 * @param {Object|null} sesion Sesión activa actual.
 * @returns {Node} Nodo `<tr>` listo para insertar.
 */
function crearFilaUsuario(plantilla, usuario, sesion) {
  const trPlantilla = plantilla.content.querySelector('tr');
  const fragmento = trPlantilla ? trPlantilla.cloneNode(true) : plantilla.content.cloneNode(true);
  const esAdmin = usuario.rol === ROL_ADMINISTRADOR;
  const esElMismo =
    Boolean(sesion) &&
    sesion.nombreUsuario.toLowerCase() === String(usuario.nombreUsuario || '').toLowerCase();

  const avatar = fragmento.querySelector('.usuario-avatar-chico');
  if (avatar) {
    avatar.textContent = String(usuario.nombreUsuario || '?')
      .slice(0, 2)
      .toUpperCase();
    avatar.classList.add(esAdmin ? 'bg-warning' : 'bg-info', 'text-dark');
  }

  const nombre = fragmento.querySelector('.usuario-nombre');
  if (nombre) {
    nombre.textContent = usuario.nombreUsuario;
  }

  const tag = fragmento.querySelector('.usuario-tag');
  if (tag) {
    tag.textContent = esAdmin ? '👑 Administrador' : 'Atleta SportLog';
  }

  const correo = fragmento.querySelector('.usuario-correo');
  if (correo) {
    correo.textContent = usuario.correo || '';
  }

  const badge = fragmento.querySelector('.badge-rol');
  if (badge) {
    badge.className = `badge-rol ${esAdmin ? 'admin' : 'usuario'}`;
    badge.textContent = esAdmin ? 'Administrador' : 'Usuario';
  }

  const fecha = fragmento.querySelector('.usuario-fecha');
  if (fecha) {
    fecha.textContent = formatearFechaAlta(usuario.creadoEn);
  }

  const boton = fragmento.querySelector('.boton-accion-rol');
  const motivoBloqueo = fragmento.querySelector('.usuario-motivo-bloqueo');

  if (boton) {
    boton.dataset.usuario = usuario.nombreUsuario;

    if (esElMismo) {
      boton.disabled = true;
      boton.className = 'btn btn-outline-secondary btn-sm boton-accion-rol';
      boton.title = 'No puedes quitarte el rol de administrador a ti mismo';
      boton.textContent = 'Quitar rol (desactivado)';

      if (motivoBloqueo) {
        const idMotivo = `motivo-bloqueo-${normalizarTexto(usuario.nombreUsuario).replace(/[^a-z0-9_-]/g, '') || 'actual'}`;
        motivoBloqueo.id = idMotivo;
        motivoBloqueo.hidden = false;
        motivoBloqueo.textContent = '🔒 Tu usuario actual: no puedes quitarte el rol';
        boton.setAttribute('aria-describedby', idMotivo);
      }
    } else {
      boton.disabled = false;
      boton.className = esAdmin
        ? 'btn btn-outline-danger btn-sm boton-accion-rol'
        : 'btn btn-outline-warning btn-sm boton-accion-rol';
      boton.textContent = esAdmin ? 'Quitar Administrador' : 'Hacer Administrador';

      if (motivoBloqueo) {
        motivoBloqueo.hidden = true;
        motivoBloqueo.textContent = '';
      }
    }
  }

  return fragmento;
}

/**
 * Ejecuta el cambio de rol de un usuario si cumple las reglas de gobernanza.
 *
 * @param {Object} params Parámetros de actualización.
 * @param {string} params.nombreObjetivo Nombre del usuario a modificar.
 * @param {Object} params.repoUsuarios Repositorio de usuarios.
 * @param {Object|null} params.sesion Sesión activa actual.
 * @param {HTMLElement} params.origenAviso Elemento desde el que lanzar el aviso.
 * @fires aviso
 * @returns {boolean} Verdadero si el rol fue actualizado.
 */
function aplicarCambioRol({ nombreObjetivo, repoUsuarios, sesion, origenAviso }) {
  if (
    !sesion ||
    sesion.nombreUsuario.toLowerCase() === String(nombreObjetivo || '').toLowerCase()
  ) {
    return false;
  }

  const listaActual = repoUsuarios.listar();
  const objetivo = listaActual.find(
    (u) => u.nombreUsuario.toLowerCase() === String(nombreObjetivo || '').toLowerCase(),
  );

  if (!objetivo) {
    return false;
  }

  const totalAdmins = listaActual.filter((u) => u.rol === ROL_ADMINISTRADOR).length;
  if (objetivo.rol === ROL_ADMINISTRADOR && totalAdmins <= 1) {
    if (origenAviso) {
      lanzarAviso(
        origenAviso,
        'Debe permanecer al menos un administrador en la plataforma.',
        'warning',
      );
    }
    return false;
  }

  objetivo.rol = objetivo.rol === ROL_ADMINISTRADOR ? ROL_USUARIO : ROL_ADMINISTRADOR;
  repoUsuarios.guardar(listaActual);

  if (origenAviso) {
    lanzarAviso(
      origenAviso,
      `Rol de ${objetivo.nombreUsuario} actualizado a ${objetivo.rol}.`,
      'success',
    );
  }
  return true;
}

/**
 * Inicializa la página de administración de usuarios (`usuarios.html`).
 *
 * @param {Object} [opciones={}] Dependencias inyectables.
 * @param {Document} [opciones.documento=document] Documento DOM.
 * @param {Storage} [opciones.almacenUsuarios=localStorage] Almacén de usuarios.
 * @param {Storage} [opciones.almacenSesion=sessionStorage] Almacén de sesión activa.
 * @param {Function} [opciones.navegar] Función de navegación.
 * @param {Location|null} [opciones.ubicacion] Objeto Location para leer/sincronizar URL.
 * @param {History|null} [opciones.historia] Objeto History para replaceState.
 * @param {number} [opciones.porPagina=ELEMENTOS_POR_PAGINA_DEFECTO] Usuarios por página.
 * @param {number} [opciones.retrasoDebounce=RETRASO_BUSQUEDA_DEFECTO] Retraso del buscador en ms.
 * @listens HTMLInputElement#input
 * @listens HTMLElement#click
 * @fires aviso
 */
export function iniciarUsuarios({
  documento = document,
  almacenUsuarios = localStorage,
  almacenSesion = sessionStorage,
  navegar = (url) => location.replace(url),
  ubicacion = typeof window !== 'undefined' ? window.location : null,
  historia = typeof window !== 'undefined' ? window.history : null,
  porPagina = ELEMENTOS_POR_PAGINA_DEFECTO,
  retrasoDebounce = RETRASO_BUSQUEDA_DEFECTO,
} = {}) {
  iniciarAvisos(documento, almacenSesion);

  const gestorSesion = crearGestorSesion(almacenSesion, navegar);
  if (!gestorSesion.protegerAdmin()) {
    return;
  }

  gestorSesion.configurarCabecera(documento);
  const repoUsuarios = crearRepositorioUsuarios(almacenUsuarios);

  const cuerpoTabla = documento.getElementById('cuerpo-tabla-usuarios');
  const plantilla = documento.getElementById('plantilla-fila-usuario');
  const panelVacio = documento.getElementById('panel-vacio-usuarios');
  const contador = documento.getElementById('contador-usuarios');
  const elTotal = documento.getElementById('kpi-total-usuarios');
  const elAdmins = documento.getElementById('kpi-admins-usuarios');
  const campoBuscar = documento.getElementById('campo-buscar-usuarios');
  const contenedorFiltros = documento.getElementById('filtros-rol-usuarios');
  const pills = documento.querySelectorAll('.pill-filtro');
  const navPaginacion = documento.getElementById('paginacion-usuarios');
  const resumenPaginacion = documento.getElementById('resumen-paginacion-usuarios');
  const listaPaginacion = documento.getElementById('lista-paginacion-usuarios');

  const dialogoEl = documento.getElementById('dialogo-confirmar-rol');
  const modalRol = crearControladorDialogo(dialogoEl);
  const descripcionDialogo = documento.getElementById('dialogo-rol-descripcion');
  const btnConfirmarRol = documento.getElementById('btn-confirmar-rol');
  const btnCancelarRol = documento.getElementById('btn-cancelar-rol');

  const estado = {
    termino: '',
    filtroRol: 'todos',
    paginaActual: obtenerPaginaDeUrl(ubicacion),
    totalPaginas: 1,
    usuarioPendiente: null,
  };

  function actualizarCabeceraContadores(total, admins) {
    const deportistas = total - admins;
    if (elTotal) {
      elTotal.textContent = String(total);
    }
    if (elAdmins) {
      elAdmins.textContent = String(admins);
    }

    if (pills && pills.length >= 3) {
      pills[0].textContent = `Todos (${total})`;
      pills[1].textContent = `👑 Administradores (${admins})`;
      pills[2].textContent = `🏃 Deportistas (${deportistas})`;

      pills.forEach((pill) => {
        const activo = (pill.dataset.filtro || 'todos') === estado.filtroRol;
        pill.classList.toggle('activo', activo);
        pill.setAttribute('aria-pressed', String(activo));
      });
    }
  }

  function renderizarVista() {
    const sesion = gestorSesion.obtener();
    const usuarios = repoUsuarios.listar();
    const admins = usuarios.filter((u) => u.rol === ROL_ADMINISTRADOR).length;

    actualizarCabeceraContadores(usuarios.length, admins);

    const filtrados = filtrarUsuarios(usuarios, {
      termino: estado.termino,
      filtroRol: estado.filtroRol,
    });

    const resultadoPaginacion = paginar(filtrados, estado.paginaActual, porPagina);
    estado.totalPaginas = resultadoPaginacion.totalPaginas;

    if (resultadoPaginacion.paginaCorregida !== estado.paginaActual) {
      estado.paginaActual = resultadoPaginacion.paginaCorregida;
      sincronizarPaginaEnUrl(estado.paginaActual, { historia, ubicacion });
    }

    if (contador) {
      if (filtrados.length === 0) {
        contador.textContent = 'Mostrando 0 deportistas';
      } else {
        const sufijo = filtrados.length === 1 ? 'deportista' : 'deportistas';
        contador.textContent = `Mostrando ${resultadoPaginacion.elementos.length} de ${filtrados.length} ${sufijo}`;
      }
    }

    if (cuerpoTabla) {
      if (resultadoPaginacion.elementos.length > 0 && plantilla) {
        const fragmentoTabla = documento.createDocumentFragment();
        resultadoPaginacion.elementos
          .map((usuario) => crearFilaUsuario(plantilla, usuario, sesion))
          .forEach((fila) => fragmentoTabla.appendChild(fila));
        cuerpoTabla.replaceChildren(fragmentoTabla);
      } else {
        cuerpoTabla.replaceChildren();
      }
    }

    if (panelVacio) {
      panelVacio.hidden = filtrados.length > 0;
    }

    if (navPaginacion) {
      navPaginacion.hidden = filtrados.length === 0;
    }

    if (resumenPaginacion) {
      resumenPaginacion.textContent = `Página ${resultadoPaginacion.paginaCorregida} de ${resultadoPaginacion.totalPaginas} · Mostrando ${resultadoPaginacion.elementos.length} de ${filtrados.length} deportistas`;
    }

    if (listaPaginacion) {
      renderizarControlesPaginacion(listaPaginacion, {
        paginaActual: resultadoPaginacion.paginaCorregida,
        totalPaginas: resultadoPaginacion.totalPaginas,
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
        renderizarVista();
      },
      () => ({ paginaActual: estado.paginaActual, totalPaginas: estado.totalPaginas }),
    );
  }

  if (campoBuscar) {
    let temporizador = null;
    campoBuscar.addEventListener('input', () => {
      if (temporizador) {
        clearTimeout(temporizador);
      }
      temporizador = setTimeout(() => {
        estado.termino = campoBuscar.value;
        estado.paginaActual = 1;
        reiniciarPaginaEnUrl({ historia, ubicacion });
        renderizarVista();
      }, retrasoDebounce);
    });
  }

  contenedorFiltros?.addEventListener('click', (evento) => {
    const pill = evento.target.closest('.pill-filtro');
    if (!pill) {
      return;
    }
    const nuevoFiltro = pill.dataset.filtro || 'todos';
    if (nuevoFiltro === estado.filtroRol) {
      return;
    }
    estado.filtroRol = nuevoFiltro;
    estado.paginaActual = 1;
    reiniciarPaginaEnUrl({ historia, ubicacion });
    renderizarVista();
  });

  cuerpoTabla?.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.boton-accion-rol');
    if (!boton || boton.disabled) {
      return;
    }

    const nombreObjetivo = boton.dataset.usuario;
    if (!nombreObjetivo) {
      return;
    }

    const sesion = gestorSesion.obtener();
    if (sesion && sesion.nombreUsuario.toLowerCase() === nombreObjetivo.toLowerCase()) {
      return;
    }

    const objetivo = repoUsuarios.buscarPorNombre(nombreObjetivo);
    if (!objetivo) {
      return;
    }

    if (dialogoEl) {
      const nuevoRol = objetivo.rol === ROL_ADMINISTRADOR ? 'usuario estándar' : 'administrador';
      estado.usuarioPendiente = objetivo.nombreUsuario;
      if (descripcionDialogo) {
        descripcionDialogo.textContent = `¿Confirmas cambiar el rol de ${objetivo.nombreUsuario} a ${nuevoRol}?`;
      }
      modalRol.abrir();
    } else if (
      aplicarCambioRol({
        nombreObjetivo: objetivo.nombreUsuario,
        repoUsuarios,
        sesion,
        origenAviso: cuerpoTabla,
      })
    ) {
      renderizarVista();
    }
  });

  if (btnConfirmarRol && dialogoEl) {
    btnConfirmarRol.addEventListener('click', () => {
      const nombreObjetivo = estado.usuarioPendiente;
      estado.usuarioPendiente = null;
      modalRol.cerrar();

      if (
        nombreObjetivo &&
        aplicarCambioRol({
          nombreObjetivo,
          repoUsuarios,
          sesion: gestorSesion.obtener(),
          origenAviso: cuerpoTabla,
        })
      ) {
        renderizarVista();
      }
    });
  }

  if (btnCancelarRol && dialogoEl) {
    btnCancelarRol.addEventListener('click', () => {
      estado.usuarioPendiente = null;
      modalRol.cerrar();
    });
  }

  renderizarVista();
}

// Iniciar automáticamente en el navegador
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => iniciarUsuarios());
  } else {
    iniciarUsuarios();
  }
}
