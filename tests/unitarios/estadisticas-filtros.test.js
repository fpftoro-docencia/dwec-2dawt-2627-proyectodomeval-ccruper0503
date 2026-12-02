import { describe, it, expect } from 'vitest';
import {
  normalizarTexto,
  formatearDuracion,
  formatearFechaAlta,
  ordenarEntrenamientos,
  filtrarEntrenamientos,
  calcularKpis,
  contarPorDisciplina,
  filtrarUsuarios,
} from '../../js/estadisticas-filtros.js';

describe('Módulo de lógica pura: estadisticas-filtros', () => {
  it('normaliza texto eliminando diacríticos y mayúsculas', () => {
    expect(normalizarTexto('  Maratón Épica  ')).toBe('maraton epica');
    expect(normalizarTexto(null)).toBe('');
  });

  it('formatea duraciones y fechas de alta de forma segura', () => {
    expect(formatearDuracion(45)).toBe('45 min');
    expect(formatearDuracion(125)).toBe('2h 5m');
    expect(formatearDuracion('no-num')).toBe('0 min');
    expect(formatearFechaAlta('')).toBe('—');
    expect(formatearFechaAlta('fecha-invalida')).toBe('—');
    expect(formatearFechaAlta('2026-11-10T10:00:00.000Z')).not.toBe('—');
  });

  it('calcula KPIs y cuenta disciplinas usando reduce tolerando elementos nulos', () => {
    const lista = [
      null,
      { disciplina: 'running', duracion: 75, distancia: 12.5, calorias: 600 },
      { disciplina: 'running', duracion: 45, distancia: 8, calorias: 400 },
      { disciplina: 'fuerza', duracion: 60, distancia: null, calorias: 350 },
    ];

    expect(calcularKpis(lista)).toEqual({
      totalSesiones: 3,
      horasActivas: 3,
      minutosRestantes: 0,
      distanciaTotal: 20.5,
      caloriasTotales: 1350,
    });

    const conteo = contarPorDisciplina(lista);
    expect(conteo.get('running')).toBe(2);
    expect(conteo.get('fuerza')).toBe(1);
  });

  it('ordena y filtra entrenamientos y usuarios ignorando elementos corruptos', () => {
    const sesiones = [
      null,
      { titulo: 'Rodaje', disciplina: 'running', fecha: '2026-11-01', ritmo: '04:30' },
      { titulo: 'Fuerza', disciplina: 'fuerza', fecha: '2026-11-10' },
    ];
    expect(ordenarEntrenamientos(sesiones).map((s) => s.titulo)).toEqual(['Fuerza', 'Rodaje']);
    expect(filtrarEntrenamientos(sesiones, '04:30', 'todas')).toHaveLength(1);
    expect(
      filtrarUsuarios([null, { nombreUsuario: 'Ána', correo: 'a@s.es', rol: 'usuario' }], {
        termino: 'ana',
      }),
    ).toHaveLength(1);
  });
});
