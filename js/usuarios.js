/**
 * Módulo para la gestión y persistencia de usuarios en SportLog.
 * Cumple los Requisitos 3 y 4 del Sprint 1.
 *
 * @module usuarios
 */

import { resumirClave } from './clave.js';

/**
 * Registro completo de usuario almacenado en `localStorage`.
 *
 * @typedef {Object} UsuarioRegistrado
 * @property {string} nombreUsuario Nombre identificador único del deportista.
 * @property {string} correo Correo electrónico normalizado en minúsculas.
 * @property {string} clave Hash SHA-256 hexadecimal de la contraseña.
 * @property {'administrador'|'usuario'} rol Rol asignado dentro de la aplicación.
 * @property {string} creadoEn Fecha de alta en formato ISO 8601.
 */

/**
 * Datos públicos del usuario autenticado devueltos tras verificar credenciales.
 *
 * @typedef {Object} UsuarioAutenticado
 * @property {string} nombreUsuario Nombre identificador del deportista.
 * @property {string} correo Correo electrónico.
 * @property {'administrador'|'usuario'} rol Rol del usuario.
 */

export const CLAVE_ALMACEN_USUARIOS = 'sportlog_usuarios';
export const ROL_ADMINISTRADOR = 'administrador';
export const ROL_USUARIO = 'usuario';

/**
 * Comprueba que un elemento leído del almacenamiento tenga estructura mínima válida de usuario.
 *
 * @param {unknown} candidato Valor a inspeccionar.
 * @returns {boolean} Verdadero si posee `nombreUsuario` en texto no vacío.
 */
function esRegistroUsuarioValido(candidato) {
  return (
    Boolean(candidato) &&
    typeof candidato === 'object' &&
    !Array.isArray(candidato) &&
    typeof candidato.nombreUsuario === 'string' &&
    candidato.nombreUsuario.trim() !== ''
  );
}

/**
 * Obtiene la lista completa de usuarios registrados en el almacenamiento.
 * Si el almacén está vacío o los datos guardados están estropeados (JSON corrupto o elementos dañados),
 * devuelve un array limpio de forma segura sin romper las páginas.
 *
 * @param {Storage} [almacen=localStorage] Almacenamiento a consultar (por defecto localStorage).
 * @returns {Array<UsuarioRegistrado>} Lista de usuarios válidos registrados.
 * @example
 * obtenerUsuarios(almacen); // []
 */
export function obtenerUsuarios(almacen = localStorage) {
  try {
    const raw = almacen.getItem(CLAVE_ALMACEN_USUARIOS);
    if (!raw) {
      return [];
    }
    const datos = JSON.parse(raw);
    return Array.isArray(datos) ? datos.filter(esRegistroUsuarioValido) : [];
  } catch {
    return [];
  }
}

/**
 * Guarda la lista de usuarios en el almacenamiento serializada en JSON.
 *
 * @param {Array<Object>} usuarios Lista de usuarios a guardar.
 * @param {Storage} [almacen=localStorage] Almacenamiento donde persistir.
 * @example
 * guardarUsuarios([{ nombreUsuario: 'ana', rol: 'administrador' }], almacen);
 */
export function guardarUsuarios(usuarios, almacen = localStorage) {
  almacen.setItem(CLAVE_ALMACEN_USUARIOS, JSON.stringify(usuarios));
}

/**
 * Busca un usuario por su nombre de usuario (sin distinguir mayúsculas ni minúsculas).
 *
 * @param {string} nombreUsuario Nombre a buscar.
 * @param {Storage} [almacen=localStorage] Almacenamiento a consultar.
 * @returns {UsuarioRegistrado|null} El usuario encontrado o null si no existe.
 * @example
 * buscarUsuarioPorNombre('ana', almacen); // null
 */
export function buscarUsuarioPorNombre(nombreUsuario, almacen = localStorage) {
  if (!nombreUsuario || typeof nombreUsuario !== 'string') {
    return null;
  }
  const lista = obtenerUsuarios(almacen);
  const busqueda = nombreUsuario.trim().toLowerCase();
  return lista.find((u) => u.nombreUsuario.toLowerCase() === busqueda) || null;
}

/**
 * Comprueba si un nombre de usuario ya está registrado en el sistema.
 *
 * @param {string} nombreUsuario Nombre a comprobar.
 * @param {Storage} [almacen=localStorage] Almacenamiento a consultar.
 * @returns {boolean} Verdadero si ya está ocupado.
 * @example
 * existeUsuario('ana', almacen); // false
 */
export function existeUsuario(nombreUsuario, almacen = localStorage) {
  return buscarUsuarioPorNombre(nombreUsuario, almacen) !== null;
}

/**
 * Registra un nuevo deportista en el sistema:
 * - El primer usuario registrado recibe automáticamente el rol de 'administrador'.
 * - Los usuarios posteriores reciben el rol de 'usuario'.
 * - La contraseña se guarda ÚNICAMENTE como su resumen SHA-256 (mediante resumirClave).
 *
 * @param {Object} datos
 * @param {string} datos.nombreUsuario Nombre de usuario único.
 * @param {string} datos.correo Correo electrónico.
 * @param {string} datos.clave Contraseña en texto plano.
 * @param {Storage} [almacen=localStorage] Almacenamiento donde guardar.
 * @returns {Promise<UsuarioRegistrado>} El usuario registrado con su hash y rol.
 * @throws {Error} Si el nombre de usuario ya existe.
 */
export async function registrarUsuario({ nombreUsuario, correo, clave }, almacen = localStorage) {
  if (existeUsuario(nombreUsuario, almacen)) {
    throw new Error('El nombre de usuario ya está ocupado.');
  }

  const usuarios = obtenerUsuarios(almacen);
  // Regla del enunciado: el primer usuario registrado es administrador
  const rol = usuarios.length === 0 ? ROL_ADMINISTRADOR : ROL_USUARIO;

  // Calculamos el hash asíncrono de la contraseña
  const hashClave = await resumirClave(clave);

  const nuevoUsuario = {
    nombreUsuario: nombreUsuario.trim(),
    correo: correo.trim().toLowerCase(),
    clave: hashClave,
    rol,
    creadoEn: new Date().toISOString(),
  };

  usuarios.push(nuevoUsuario);
  guardarUsuarios(usuarios, almacen);

  return nuevoUsuario;
}

/**
 * Verifica las credenciales de inicio de sesión:
 * Permite identificarse con el nombre de usuario o con el correo electrónico.
 * Compara el hash de la clave introducida con el hash guardado.
 *
 * @param {string} identificador Nombre de usuario o correo.
 * @param {string} clave Contraseña en texto plano.
 * @param {Storage} [almacen=localStorage] Almacenamiento a consultar.
 * @returns {Promise<UsuarioAutenticado|null>} El usuario autenticado (sin su hash) o null si falla.
 */
export async function verificarCredenciales(identificador, clave, almacen = localStorage) {
  if (!identificador || !clave) {
    return null;
  }

  const usuarios = obtenerUsuarios(almacen);
  const idLimpio = identificador.trim().toLowerCase();

  const usuario = usuarios.find((u) => {
    const coincideNombre = u.nombreUsuario.toLowerCase() === idLimpio;
    const coincideCorreo = typeof u.correo === 'string' && u.correo.toLowerCase() === idLimpio;
    return coincideNombre || coincideCorreo;
  });

  if (!usuario || typeof usuario.clave !== 'string') {
    return null;
  }

  const hashClave = await resumirClave(clave);
  if (hashClave === usuario.clave) {
    return {
      nombreUsuario: usuario.nombreUsuario,
      correo: usuario.correo ?? '',
      rol: usuario.rol === ROL_ADMINISTRADOR ? ROL_ADMINISTRADOR : ROL_USUARIO,
    };
  }

  return null;
}

/**
 * Objeto repositorio con métodos propios para gestionar los usuarios sobre un `Storage` inyectado.
 *
 * @typedef {Object} RepositorioUsuarios
 * @property {function(): Array<UsuarioRegistrado>} listar Devuelve los usuarios válidos.
 * @property {function(Array<Object>): void} guardar Persiste la colección completa.
 * @property {function(string): (UsuarioRegistrado|null)} buscarPorNombre Busca sin distinguir mayúsculas.
 * @property {function(string): boolean} existe Indica si el identificador ya está ocupado.
 * @property {function(Object): Promise<UsuarioRegistrado>} registrar Da de alta un nuevo deportista.
 * @property {function(string, string): Promise<UsuarioAutenticado|null>} autenticar Verifica credenciales.
 */

/**
 * Crea un repositorio de usuarios encapsulando el almacenamiento y exponiendo sus operaciones como métodos.
 *
 * @param {Storage} [almacen=localStorage] Almacenamiento subyacente.
 * @returns {RepositorioUsuarios} Objeto con métodos de dominio sobre usuarios.
 * @example
 * const repo = crearRepositorioUsuarios(almacen);
 * repo.existe('ana'); // false
 */
export function crearRepositorioUsuarios(almacen = localStorage) {
  return {
    listar() {
      return obtenerUsuarios(almacen);
    },
    guardar(usuarios) {
      guardarUsuarios(usuarios, almacen);
    },
    buscarPorNombre(nombreUsuario) {
      return buscarUsuarioPorNombre(nombreUsuario, almacen);
    },
    existe(nombreUsuario) {
      return existeUsuario(nombreUsuario, almacen);
    },
    registrar(datos) {
      return registrarUsuario(datos, almacen);
    },
    autenticar(identificador, clave) {
      return verificarCredenciales(identificador, clave, almacen);
    },
  };
}
