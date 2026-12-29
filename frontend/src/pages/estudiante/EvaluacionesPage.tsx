import { type ReactNode, useId, useState } from 'react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Select } from '../../components/Field'
import { Icon, type IconName } from '../../components/Icon'
import { DesktopShell, MobileShell, type NavGroup, type NavItem } from '../../components/Shell'
import { type Column, EmptyState, Table } from '../../components/Table'
import { DESKTOP_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'
import {
  EVALUACIONES_DEMO,
  type EstadoEvaluacion,
  type Evaluacion,
  formatoAcuse,
  formatoFecha,
  formatoNota,
  marcaDeTiempo,
  porConfirmar,
  promedioPonderado,
  proximaEvaluacion,
} from './evaluaciones'

const NBSP = '\u00a0'
const TODAS = 'todas'

const PESTANAS: { estado: EstadoEvaluacion; label: string }[] = [
  { estado: 'pendiente', label: 'Pendientes' },
  { estado: 'realizada', label: 'Realizadas' },
  { estado: 'calificada', label: 'Calificadas' },
]

const usuario = { initials: 'DM', name: 'Daniela Marcano', role: 'Estudiante' }

function navegacion(planPorConfirmar: number) {
  const groups: NavGroup[] = [
    { label: 'General', items: [{ label: 'Inicio', href: '/estudiante', icon: 'home' }] },
    {
      label: 'Gestión',
      items: [
        { label: 'Asistencia', href: '/estudiante/asistencia', icon: 'attendance' },
        { label: 'Evaluaciones', href: '/estudiante/evaluaciones', icon: 'evaluations', current: true },
        { label: 'Notas', href: '/estudiante/notas', icon: 'grades' },
      ],
    },
    {
      label: 'Por atender',
      items: [{ label: 'Plan por confirmar', href: '/estudiante/evaluaciones', icon: 'evaluations', badge: planPorConfirmar }],
    },
  ]
  const items: NavItem[] = [
    { label: 'Inicio', href: '/estudiante', icon: 'home' },
    { label: 'Asistencia', href: '/estudiante/asistencia', icon: 'attendance' },
    { label: 'Evaluaciones', href: '/estudiante/evaluaciones', icon: 'evaluations', current: true, badge: planPorConfirmar },
    { label: 'Notas', href: '/estudiante/notas', icon: 'grades' },
  ]
  return { groups, items }
}

interface EvaluacionesPageProps {
  evaluaciones?: Evaluacion[]
  /** Reloj inyectable para que las pruebas fijen la hora del acuse. */
  now?: () => Date
}

/** HU-EST-03 · Consulta de evaluaciones y confirmación del plan de evaluación. */
export function EvaluacionesPage({ evaluaciones: iniciales = EVALUACIONES_DEMO, now = () => new Date() }: EvaluacionesPageProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [evaluaciones, setEvaluaciones] = useState(iniciales)
  const [pestana, setPestana] = useState<EstadoEvaluacion>('pendiente')
  const [asignatura, setAsignatura] = useState(TODAS)

  const pendientesDeAcuse = porConfirmar(evaluaciones).length
  const asignaturas = [...new Set(evaluaciones.map((e) => e.asignatura))]
  const delFiltro = evaluaciones.filter((e) => asignatura === TODAS || e.asignatura === asignatura)
  const visibles = delFiltro.filter((e) => e.estado === pestana)
  const contar = (estado: EstadoEvaluacion) => delFiltro.filter((e) => e.estado === estado).length

  function confirmar(id: string) {
    const acuse = marcaDeTiempo(now())
    setEvaluaciones((lista) => lista.map((e) => (e.id === id && !e.acuse ? { ...e, acuse } : e)))
  }

  const { groups, items } = navegacion(pendientesDeAcuse)
  const pestanas = (
    <Pestanas
      activa={pestana}
      onChange={setPestana}
      opciones={PESTANAS.map((p) => ({ ...p, label: isDesktop ? `${p.label} (${contar(p.estado)})` : p.label }))}
    />
  )
  const aviso = pestana === 'pendiente' && <AvisoPlan pendientes={pendientesDeAcuse} />
  const vacio = (
    <EmptyState
      icon="evaluations"
      title="No hay evaluaciones aquí"
      description={asignatura === TODAS ? 'Cuando tus docentes publiquen evaluaciones, aparecerán en esta pestaña.' : 'Prueba con otra asignatura.'}
    />
  )

  if (!isDesktop) {
    return (
      <MobileShell title="Evaluaciones" subtitle="Lapso activo" items={items} userInitials={usuario.initials}>
        <div className="flex flex-col gap-4">
          {pestanas}
          {aviso}
          <div role="tabpanel" aria-label={PESTANAS.find((p) => p.estado === pestana)?.label} className="flex flex-col gap-3">
            {visibles.length === 0
              ? vacio
              : visibles.map((e) => <TarjetaEvaluacion key={e.id} evaluacion={e} onConfirmar={confirmar} />)}
          </div>
        </div>
      </MobileShell>
    )
  }

  const proxima = proximaEvaluacion(evaluaciones)
  const promedio = promedioPonderado(evaluaciones)
  const calificadas = evaluaciones.filter((e) => e.estado === 'calificada').length

  return (
    <DesktopShell groups={groups} user={usuario}>
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h1 className="text-h2">Evaluaciones</h1>
          <p className="text-caption text-fg-muted">Evaluaciones publicadas de tus secciones · Lapso 2026-II</p>
        </header>

        <section aria-label="Resumen" className="grid grid-cols-3 gap-4">
          <Indicador
            icon="check-circle"
            titulo="Por confirmar"
            valor={String(pendientesDeAcuse)}
            detalle={pendientesDeAcuse > 0 ? 'Confirma la recepción del plan' : 'Plan confirmado'}
          />
          <Indicador
            icon="evaluations"
            titulo="Próxima evaluación"
            valor={proxima ? formatoFecha(proxima.fecha).slice(0, 5) : '—'}
            detalle={proxima ? `${proxima.titulo.split(' — ')[0]} · ${proxima.asignatura}` : 'Sin evaluaciones pendientes'}
          />
          <Indicador
            icon="grades"
            titulo="Calificadas"
            valor={String(calificadas)}
            detalle={promedio === undefined ? 'Aún sin notas publicadas' : `Promedio ponderado ${formatoNota(promedio)}${NBSP}/${NBSP}20`}
          />
        </section>

        <div className="flex items-end justify-between gap-4">
          {pestanas}
          <div className="w-64">
            <Select label="Asignatura" hideLabel value={asignatura} onChange={(event) => setAsignatura(event.target.value)}>
              <option value={TODAS}>Todas las asignaturas</option>
              {asignaturas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {aviso}

        <div role="tabpanel" aria-label={PESTANAS.find((p) => p.estado === pestana)?.label} className="flex flex-col gap-3">
          <Table
            caption={`Evaluaciones ${PESTANAS.find((p) => p.estado === pestana)?.label.toLowerCase()}`}
            header="soft"
            columns={columnas(pestana, confirmar)}
            rows={visibles}
            rowKey={(e) => e.id}
            empty={vacio}
          />
          {visibles.length > 0 && (
            <p className="text-caption text-fg-muted">
              Mostrando {visibles.length} {visibles.length === 1 ? 'evaluación publicada' : 'evaluaciones publicadas'} de tus secciones
            </p>
          )}
        </div>
      </div>
    </DesktopShell>
  )
}

function columnas(pestana: EstadoEvaluacion, onConfirmar: (id: string) => void): Column<Evaluacion>[] {
  const base: Column<Evaluacion>[] = [
    {
      key: 'evaluacion',
      header: 'Evaluación',
      rowHeader: true,
      cell: (e) => (
        <span className="flex items-center gap-3">
          <IconoEvaluacion />
          <span className="flex flex-col">
            <span>{e.titulo}</span>
            <span className="text-label font-normal text-fg-muted">
              {e.asignatura} · Sec. {e.seccion}
            </span>
          </span>
        </span>
      ),
    },
    { key: 'fecha', header: 'Fecha', width: '9rem', muted: true, cell: (e) => formatoFecha(e.fecha) },
    { key: 'ponderacion', header: 'Ponderación', width: '8rem', cell: (e) => <Ponderacion valor={e.ponderacion} /> },
  ]
  if (pestana === 'pendiente') {
    return [...base, { key: 'acuse', header: 'Acuse de recepción', width: '22rem', cell: (e) => <Acuse evaluacion={e} onConfirmar={onConfirmar} /> }]
  }
  if (pestana === 'realizada') {
    return [...base, { key: 'estado', header: 'Estado', width: '14rem', muted: true, cell: () => 'Nota aún no publicada' }]
  }
  return [
    ...base,
    { key: 'nota', header: 'Nota', width: '7rem', cell: (e) => `${formatoNota(e.nota ?? 0)}${NBSP}/${NBSP}20` },
    { key: 'estado', header: 'Estado', width: '9rem', cell: () => <Badge status="calificada" /> },
  ]
}

function Acuse({ evaluacion, onConfirmar, movil = false }: { evaluacion: Evaluacion; onConfirmar: (id: string) => void; movil?: boolean }) {
  if (evaluacion.acuse) {
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-success-line bg-success-soft px-2.5 text-label font-semibold text-success">
          <Icon name="check-circle" size={14} />
          Confirmado · {formatoAcuse(evaluacion.acuse)}
        </span>
        <span className="inline-flex items-center gap-1 text-label text-fg-muted">
          <Icon name="lock" size={13} />
          Solo lectura
        </span>
      </span>
    )
  }
  return (
    <Button variant="critical" size={movil ? 'lg' : 'md'} fullWidth={movil} onClick={() => onConfirmar(evaluacion.id)}>
      {movil ? 'Confirmar recepción del plan' : 'Confirmar recepción'}
      <span className="sr-only"> de {evaluacion.titulo}</span>
    </Button>
  )
}

function TarjetaEvaluacion({ evaluacion: e, onConfirmar }: { evaluacion: Evaluacion; onConfirmar: (id: string) => void }) {
  return (
    <article aria-label={e.titulo} className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <IconoEvaluacion />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="font-semibold">{e.titulo}</h2>
          <p className="text-label text-fg-muted">
            {e.asignatura} · Sec. {e.seccion} · {formatoFecha(e.fecha)}
          </p>
        </div>
        <Ponderacion valor={e.ponderacion} />
      </div>
      {e.estado === 'pendiente' && <Acuse evaluacion={e} onConfirmar={onConfirmar} movil />}
      {e.estado === 'realizada' && <p className="text-label text-fg-muted">Nota aún no publicada</p>}
      {e.estado === 'calificada' && (
        <div className="flex items-center justify-between">
          <span className="font-semibold">
            {formatoNota(e.nota ?? 0)}
            {NBSP}/{NBSP}20
          </span>
          <Badge status="calificada" />
        </div>
      )}
    </article>
  )
}

function AvisoPlan({ pendientes }: { pendientes: number }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-panel border border-info-line bg-info-soft px-4 py-3 text-info">
      <Icon name="alert-circle" className="mt-0.5 flex-none" />
      <p className="flex flex-col">
        {pendientes > 0 ? (
          <>
            <span className="font-semibold">Confirma la recepción de tu plan de evaluación</span>
            <span className="text-caption text-fg">
              Al confirmar queda constancia de que conoces la fecha y la ponderación. Después queda en solo lectura.
            </span>
          </>
        ) : (
          <>
            <span className="font-semibold">Plan confirmado</span>
            <span className="text-caption text-fg">Todas tus evaluaciones pendientes tienen acuse y quedan en solo lectura.</span>
          </>
        )}
      </p>
    </div>
  )
}

// Piezas locales: el kit en código todavía no tiene pestañas, banner ni tarjeta KPI (pendiente de acordar con P1).

function Pestanas({
  opciones,
  activa,
  onChange,
}: {
  opciones: { estado: EstadoEvaluacion; label: string }[]
  activa: EstadoEvaluacion
  onChange: (estado: EstadoEvaluacion) => void
}) {
  return (
    <div role="tablist" aria-label="Estado de las evaluaciones" className="flex gap-2 overflow-x-auto">
      {opciones.map((o) => {
        const selected = o.estado === activa
        return (
          <button
            key={o.estado}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(o.estado)}
            className={`h-11 flex-none cursor-pointer rounded-full border px-4 text-caption font-medium ${
              selected ? 'border-info-line bg-info-soft text-info' : 'border-line-control bg-surface text-fg hover:bg-raised'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

function Indicador({ icon, titulo, valor, detalle }: { icon: IconName; titulo: string; valor: string; detalle: ReactNode }) {
  const id = useId()
  return (
    <article aria-labelledby={id} className="flex flex-col gap-2 rounded-panel border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 id={id} className="text-caption font-medium">
          {titulo}
        </h2>
        <span className="flex size-8 items-center justify-center rounded-control bg-info-soft text-info">
          <Icon name={icon} size={18} />
        </span>
      </div>
      <p className="text-h2 tabular-nums">{valor}</p>
      <p className="text-label text-fg-muted">{detalle}</p>
    </article>
  )
}

function IconoEvaluacion() {
  return (
    <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-full bg-info-soft text-info">
      <Icon name="evaluations" size={18} />
    </span>
  )
}

function Ponderacion({ valor }: { valor: number }) {
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-raised px-2.5 text-label font-semibold whitespace-nowrap tabular-nums">
      {valor}
      {NBSP}%
    </span>
  )
}
