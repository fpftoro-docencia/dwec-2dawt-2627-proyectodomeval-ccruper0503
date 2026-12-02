import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    exclude: [...configDefaults.exclude, 'e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'js/validadores.js',
        'js/validadores-entidad.js',
        'js/paginacion.js',
        'js/estadisticas-filtros.js',
        'js/clave.js',
        'js/usuarios.js',
        'js/entrenamientos.js',
        'js/sesion.js',
        'js/componentes/dialogo.js',
      ],
      thresholds: {
        lines: 90,
      },
    },
  },
});
