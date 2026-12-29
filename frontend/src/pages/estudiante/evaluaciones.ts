// HU-EST-03 · Datos de prueba locales mientras no exista la API ni el contrato acordado en #🔗-integracion.

export type EstadoEvaluacion = 'pendiente' | 'realizada' | 'calificada'

export interface Evaluacion {
  id: string
  titulo: string
  asignatura: string
  seccion: string
  /** Fecha de la evaluación en formato AAAA-MM-DD. */
  fecha: string
  /** Porcentaje del plan, de 0 a 100. */
  ponderacion: number
  estado: EstadoEvaluacion
  /** Nota sobre 20; solo en evaluaciones calificadas. */
  nota?: number
  /** Fecha y hora del acuse de recepción (AAAA-MM-DDTHH:mm). Sin valor, el plan está por confirmar. */
  acuse?: string
}

export const EVALUACIONES_DEMO: Evaluacion[] = [
  { id: 'prog2-p2', titulo: 'Parcial 2 — Listas enlazadas', asignatura: 'Programación II', seccion: '01', fecha: '2027-01-13', ponderacion: 25, estado: 'pendiente' },
  { id: 'bd1-pf', titulo: 'Proyecto final — Modelo relacional', asignatura: 'Base de datos I', seccion: '01', fecha: '2027-01-20', ponderacion: 30, estado: 'pendiente' },
  { id: 'mat1-ef', titulo: 'Examen final', asignatura: 'Matemática I', seccion: '01', fecha: '2027-01-27', ponderacion: 30, estado: 'pendiente', acuse: '2026-12-18T09:40' },
  { id: 'prog2-t', titulo: 'Taller — Recursividad', asignatura: 'Programación II', seccion: '01', fecha: '2026-12-16', ponderacion: 15, estado: 'realizada' },
  { id: 'bd1-q2', titulo: 'Quiz 2 — Consultas SQL', asignatura: 'Base de datos I', seccion: '01', fecha: '2026-12-18', ponderacion: 10, estado: 'realizada' },
  { id: 'prog2-p1', titulo: 'Parcial 1 — Punteros', asignatura: 'Programación II', seccion: '01', fecha: '2026-10-28', ponderacion: 25, estado: 'calificada', nota: 17 },
  { id: 'bd1-p1', titulo: 'Parcial 1 — Álgebra relacional', asignatura: 'Base de datos I', seccion: '01', fecha: '2026-11-04', ponderacion: 25, estado: 'calificada', nota: 15.5 },
  { id: 'mat1-p1', titulo: 'Parcial 1 — Límites', asignatura: 'Matemática I', seccion: '01', fecha: '2026-11-11', ponderacion: 20, estado: 'calificada', nota: 12 },
  { id: 'bd1-q1', titulo: 'Quiz 1 — SQL básico', asignatura: 'Base de datos I', seccion: '01', fecha: '2026-11-25', ponderacion: 10, estado: 'calificada', nota: 18 },
]

const pad = (n: number) => String(n).padStart(2, '0')

/** 2027-01-13 → 13/01/2027 */
export function formatoFecha(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

/** 2026-12-18T09:40 → 18/12/2026, 9:40 */
export function formatoAcuse(iso: string) {
  const [h, min] = iso.slice(11, 16).split(':')
  return `${formatoFecha(iso)}, ${Number(h)}:${min}`
}

export function marcaDeTiempo(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 15.5 → "15,5"; 17 → "17" */
export function formatoNota(n: number) {
  return String(Math.round(n * 10) / 10).replace('.', ',')
}

export function porConfirmar(lista: Evaluacion[]) {
  return lista.filter((e) => e.estado === 'pendiente' && !e.acuse)
}

export function proximaEvaluacion(lista: Evaluacion[]) {
  return lista.filter((e) => e.estado === 'pendiente').sort((a, b) => a.fecha.localeCompare(b.fecha))[0]
}

/** Promedio de las notas publicadas, ponderado por el peso de cada evaluación. Sin notas no hay promedio. */
export function promedioPonderado(lista: Evaluacion[]) {
  const calificadas = lista.filter((e) => e.estado === 'calificada' && e.nota !== undefined)
  const peso = calificadas.reduce((total, e) => total + e.ponderacion, 0)
  if (peso === 0) return undefined
  return calificadas.reduce((total, e) => total + (e.nota ?? 0) * e.ponderacion, 0) / peso
}
