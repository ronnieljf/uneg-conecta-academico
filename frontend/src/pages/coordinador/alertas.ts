// HU-COO-03 · Reglas de riesgo y datos de prueba locales mientras no exista la API ni el contrato acordado en #🔗-integracion.

export const ASISTENCIA_MINIMA = 75
export const NOTA_MINIMA = 10

export type NivelRiesgo = 'alto' | 'medio' | 'seguimiento'

export interface EntradaSeguimiento {
  /** AAAA-MM-DDTHH:mm */
  fecha: string
  detalle: string
  responsable: string
}

export interface EstudianteSeguido {
  id: string
  nombre: string
  cedula: string
  asignatura: string
  seccion: string
  docente: string
  /** Porcentaje de asistencia, de 0 a 100. */
  asistencia: number
  /** Nota acumulada sobre 20. */
  nota: number
  /** Hay un plan de acción en curso acordado con la coordinación. */
  planActivo: boolean
  historial: EntradaSeguimiento[]
}

/**
 * Alto: asistencia menor a 75 % y nota menor a 10 / 20. Medio: solo una de las dos.
 * Con un plan de acción activo pasa a «en seguimiento» aunque ya no cumpla las condiciones.
 * Sin plan y sin condiciones no hay alerta.
 */
export function nivelDeRiesgo({ asistencia, nota, planActivo }: Pick<EstudianteSeguido, 'asistencia' | 'nota' | 'planActivo'>): NivelRiesgo | null {
  if (planActivo) return 'seguimiento'
  const condiciones = Number(asistencia < ASISTENCIA_MINIMA) + Number(nota < NOTA_MINIMA)
  if (condiciones === 2) return 'alto'
  if (condiciones === 1) return 'medio'
  return null
}

export const ESTUDIANTES_DEMO: EstudianteSeguido[] = [
  {
    id: 'lb',
    nombre: 'Luis Brito',
    cedula: 'V-00.000.004',
    asignatura: 'Programación II',
    seccion: '02',
    docente: 'María Rojas',
    asistencia: 58,
    nota: 8.5,
    planActivo: false,
    historial: [
      {
        fecha: '2026-12-15T10:20',
        detalle: 'Llamada con el estudiante: reporta problemas de transporte. Se acuerda revisar asistencia la próxima semana.',
        responsable: 'Coordinación',
      },
      { fecha: '2026-12-02T07:00', detalle: 'Alerta automática: 3 inasistencias consecutivas en Programación II.', responsable: 'Sistema' },
    ],
  },
  { id: 'cm', nombre: 'Carlos Mata', cedula: 'V-00.000.008', asignatura: 'Base de datos I', seccion: '01', docente: 'Pedro Mata', asistencia: 64, nota: 9.2, planActivo: false, historial: [] },
  { id: 'as', nombre: 'Andrea Silva', cedula: 'V-00.000.007', asignatura: 'Matemática I', seccion: '01', docente: 'Juan León', asistencia: 70, nota: 9.8, planActivo: false, historial: [] },
  { id: 'vo', nombre: 'Valeria Ortiz', cedula: 'V-00.000.012', asignatura: 'Física I', seccion: '01', docente: 'Elena Ruiz', asistencia: 73, nota: 11.5, planActivo: false, historial: [] },
  { id: 'gl', nombre: 'Gabriel Lugo', cedula: 'V-00.000.011', asignatura: 'Base de datos I', seccion: '02', docente: 'Rosa Díaz', asistencia: 81, nota: 9.6, planActivo: false, historial: [] },
  {
    id: 'sh',
    nombre: 'Sofía Herrera',
    cedula: 'V-00.000.013',
    asignatura: 'Programación II',
    seccion: '01',
    docente: 'María Rojas',
    asistencia: 76,
    nota: 10.2,
    planActivo: true,
    historial: [{ fecha: '2026-12-10T14:00', detalle: 'Reunión con la estudiante y la docente: plan de recuperación del Parcial 1.', responsable: 'Coordinación' }],
  },
]

const pad = (n: number) => String(n).padStart(2, '0')

export function marcaDeTiempo(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 2026-12-15T10:20 → 15/12/2026 · 10:20 */
export function formatoFechaHora(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y} · ${iso.slice(11, 16)}`
}

/** 8.5 → "8,5" */
export function formatoNota(n: number) {
  return String(Math.round(n * 10) / 10).replace('.', ',')
}

export function iniciales(nombre: string) {
  return nombre
    .split(' ')
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
}
