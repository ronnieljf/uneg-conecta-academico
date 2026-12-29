import { type FormEvent, type ReactNode, useId, useState } from 'react'
import { Button } from '../../components/Button'
import { Select, Textarea } from '../../components/Field'
import { Icon } from '../../components/Icon'
import { Drawer } from '../../components/Overlay'
import { DesktopShell, MobileShell, type NavGroup, type NavItem } from '../../components/Shell'
import { type Column, EmptyState, Table } from '../../components/Table'
import { DESKTOP_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'
import {
  ASISTENCIA_MINIMA,
  ESTUDIANTES_DEMO,
  type EstudianteSeguido,
  NOTA_MINIMA,
  type NivelRiesgo,
  formatoFechaHora,
  formatoNota,
  iniciales,
  marcaDeTiempo,
  nivelDeRiesgo,
} from './alertas'

const NBSP = '\u00a0'
const TODOS = 'todos'

const NIVELES: Record<NivelRiesgo, { label: string; corto: string; detalle: string; className: string; franja: string }> = {
  alto: {
    label: 'Riesgo alto',
    corto: 'Alto',
    detalle: 'Contactar esta semana',
    className: 'border-danger-line bg-danger-soft text-danger',
    franja: 'bg-prusia',
  },
  medio: {
    label: 'Riesgo medio',
    corto: 'Medio',
    detalle: 'Revisar en 15 días',
    className: 'border-warning-line bg-warning-soft text-warning',
    franja: 'bg-accent',
  },
  seguimiento: {
    label: 'En seguimiento',
    corto: 'Seguim.',
    detalle: 'Con plan de acción activo',
    className: 'border-info-line bg-info-soft text-info',
    franja: 'bg-aciano',
  },
}
const ORDEN: NivelRiesgo[] = ['alto', 'medio', 'seguimiento']

const TIPOS = [
  'Llamada con el estudiante',
  'Reunión con el estudiante y la docente',
  'Correo a la docente de la sección',
  'Remisión a orientación',
]
const RESPONSABLES = ['Coordinación', 'Docente de la sección']

const usuario = { initials: 'JS', name: 'José Salazar', role: 'Coordinador' }

function navegacion(alertas: number) {
  const groups: NavGroup[] = [
    { label: 'General', items: [{ label: 'Dashboard', href: '/coordinador', icon: 'panel' }] },
    {
      label: 'Gestión',
      items: [
        { label: 'Planificación', href: '/coordinador/planificacion', icon: 'evaluations' },
        { label: 'Alertas', href: '/coordinador/alertas', icon: 'alert-triangle', current: true },
        { label: 'Observaciones', href: '/coordinador/observaciones', icon: 'message' },
      ],
    },
    {
      label: 'Por atender',
      items: [{ label: 'Alertas de riesgo', href: '/coordinador/alertas', icon: 'alert-triangle', badge: alertas }],
    },
  ]
  const items: NavItem[] = [
    { label: 'Dashboard', href: '/coordinador', icon: 'panel' },
    { label: 'Planificación', href: '/coordinador/planificacion', icon: 'evaluations' },
    { label: 'Alertas', href: '/coordinador/alertas', icon: 'alert-triangle', current: true, badge: alertas },
    { label: 'Observaciones', href: '/coordinador/observaciones', icon: 'message' },
  ]
  return { groups, items }
}

type Fila = EstudianteSeguido & { nivel: NivelRiesgo }

interface AlertasPageProps {
  estudiantes?: EstudianteSeguido[]
  /** Reloj inyectable para que las pruebas fijen la fecha del seguimiento. */
  now?: () => Date
}

/** HU-COO-03 · Alertas de riesgo académico y seguimiento con el docente. */
export function AlertasPage({ estudiantes: datos = ESTUDIANTES_DEMO, now = () => new Date() }: AlertasPageProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [estudiantes, setEstudiantes] = useState(datos)
  const [seccion, setSeccion] = useState(TODOS)
  const [docente, setDocente] = useState(TODOS)
  const [nivel, setNivel] = useState<NivelRiesgo | typeof TODOS>(TODOS)
  const [abiertoId, setAbiertoId] = useState<string>()
  const [aviso, setAviso] = useState('')

  const enRiesgo: Fila[] = estudiantes
    .map((e) => ({ ...e, nivel: nivelDeRiesgo(e) }))
    .filter((e): e is Fila => e.nivel !== null)
    .sort((a, b) => ORDEN.indexOf(a.nivel) - ORDEN.indexOf(b.nivel) || a.asistencia - b.asistencia)

  const nombreSeccion = (e: EstudianteSeguido) => `${e.asignatura} · Sec. ${e.seccion}`
  const secciones = [...new Set(estudiantes.map(nombreSeccion))]
  const docentes = [...new Set(estudiantes.map((e) => e.docente))]
  const porContexto = enRiesgo.filter((e) => (seccion === TODOS || nombreSeccion(e) === seccion) && (docente === TODOS || e.docente === docente))
  const visibles = porContexto.filter((e) => nivel === TODOS || e.nivel === nivel)
  const contar = (n: NivelRiesgo) => porContexto.filter((e) => e.nivel === n).length
  const abierto = enRiesgo.find((e) => e.id === abiertoId)
  const alertasActivas = enRiesgo.filter((e) => e.nivel !== 'seguimiento').length

  function guardarSeguimiento(id: string, tipo: string, detalle: string, responsable: string) {
    const entrada = { fecha: marcaDeTiempo(now()), detalle: `${tipo}: ${detalle}`, responsable }
    setEstudiantes((lista) => lista.map((e) => (e.id === id ? { ...e, planActivo: true, historial: [entrada, ...e.historial] } : e)))
    setAviso(`Seguimiento guardado para ${estudiantes.find((e) => e.id === id)?.nombre}.`)
    setAbiertoId(undefined)
  }

  const { groups, items } = navegacion(alertasActivas)
  const filtros = (
    <div className={isDesktop ? 'flex gap-3' : 'grid grid-cols-1 gap-2'}>
      <Filtro label="Sección" value={seccion} onChange={setSeccion} todos="Todas mis secciones" opciones={secciones} />
      <Filtro label="Docente" value={docente} onChange={setDocente} todos="Todos los docentes" opciones={docentes} />
      <Filtro
        label="Nivel de riesgo"
        value={nivel}
        onChange={(v) => setNivel(v as NivelRiesgo | typeof TODOS)}
        todos="Todos los niveles"
        opciones={ORDEN.map((n) => ({ value: n, label: NIVELES[n].label }))}
      />
    </div>
  )
  const contadores = (
    <section aria-label="Resumen de alertas" className="grid grid-cols-3 gap-3">
      {ORDEN.map((n) => (
        <Contador key={n} nivel={n} valor={contar(n)} compacto={!isDesktop} />
      ))}
    </section>
  )
  const sinAlertas = (
    <EmptyState
      icon="check-circle"
      title="Sin estudiantes en riesgo"
      description={
        enRiesgo.length === 0
          ? `Tus secciones asignadas tienen asistencia de ${ASISTENCIA_MINIMA}${NBSP}% o más y nota acumulada de ${NOTA_MINIMA}${NBSP}/${NBSP}20 o más.`
          : 'Ningún estudiante coincide con los filtros elegidos.'
      }
    />
  )
  const estado = (
    <p role="status" className="sr-only">
      {aviso}
    </p>
  )
  const panel = abierto && (
    <PanelSeguimiento key={abierto.id} estudiante={abierto} onCancelar={() => setAbiertoId(undefined)} onGuardar={guardarSeguimiento} />
  )

  if (!isDesktop) {
    return (
      <MobileShell title="Alertas" subtitle="Lapso activo" items={items} userInitials={usuario.initials}>
        <div className="flex flex-col gap-4">
          {filtros}
          {contadores}
          {visibles.length === 0 ? (
            <div className="rounded-panel border border-line bg-surface">{sinAlertas}</div>
          ) : (
            visibles.map((e) => <TarjetaAlerta key={e.id} estudiante={e} onSeguimiento={() => setAbiertoId(e.id)} />)
          )}
        </div>
        {estado}
        {panel}
      </MobileShell>
    )
  }

  const columnas: Column<Fila>[] = [
    {
      key: 'estudiante',
      header: 'Estudiante',
      rowHeader: true,
      cell: (e) => (
        <span className="flex items-center gap-3">
          <Avatar nombre={e.nombre} />
          <span className="flex flex-col">
            <span>{e.nombre}</span>
            <span className="text-label font-normal text-fg-muted">{e.cedula}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'seccion',
      header: 'Sección',
      cell: (e) => (
        <span className="flex flex-col">
          <span>{nombreSeccion(e)}</span>
          <span className="text-label font-normal text-fg-muted">{e.docente}</span>
        </span>
      ),
    },
    {
      key: 'asistencia',
      header: 'Asistencia',
      width: '10rem',
      cell: (e) => <Barra valor={e.asistencia} maximo={100} texto={`${e.asistencia}${NBSP}%`} riesgo={e.asistencia < ASISTENCIA_MINIMA} />,
    },
    {
      key: 'nota',
      header: 'Nota acumulada',
      width: '10rem',
      cell: (e) => <Barra valor={e.nota} maximo={20} texto={`${formatoNota(e.nota)}${NBSP}/${NBSP}20`} riesgo={e.nota < NOTA_MINIMA} />,
    },
    { key: 'riesgo', header: 'Riesgo', width: '9rem', cell: (e) => <EtiquetaNivel nivel={e.nivel} /> },
    {
      key: 'accion',
      header: 'Acción',
      width: '9rem',
      align: 'right',
      cell: (e) => (
        <button
          type="button"
          onClick={() => setAbiertoId(e.id)}
          className="inline-flex h-11 cursor-pointer items-center gap-1 rounded-control px-2 font-medium text-accent hover:bg-raised"
        >
          Seguimiento
          <span className="sr-only"> de {e.nombre}</span>
          <Icon name="chevron-right" size={16} />
        </button>
      ),
    },
  ]

  return (
    <DesktopShell groups={groups} user={usuario}>
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h1 className="text-h2">Alertas de riesgo</h1>
          <p className="text-caption text-fg-muted">
            Estudiantes de tus secciones con asistencia menor a {ASISTENCIA_MINIMA}
            {NBSP}% o nota acumulada menor a {NOTA_MINIMA}
            {NBSP}/{NBSP}20 · Lapso 2026-II
          </p>
        </header>
        {filtros}
        {contadores}
        <div className="flex flex-col gap-3">
          <Table
            caption="Estudiantes en riesgo"
            header="soft"
            columns={columnas}
            rows={visibles}
            rowKey={(e) => e.id}
            selectedKey={abiertoId}
            empty={sinAlertas}
          />
          {visibles.length > 0 && (
            <p className="text-caption text-fg-muted">
              {visibles.length} {visibles.length === 1 ? 'estudiante' : 'estudiantes'} en riesgo en {secciones.length} secciones asignadas · se actualiza al
              publicar asistencia y notas
            </p>
          )}
        </div>
      </div>
      {estado}
      {panel}
    </DesktopShell>
  )
}

function PanelSeguimiento({
  estudiante: e,
  onCancelar,
  onGuardar,
}: {
  estudiante: Fila
  onCancelar: () => void
  onGuardar: (id: string, tipo: string, detalle: string, responsable: string) => void
}) {
  const formId = useId()
  const [tipo, setTipo] = useState(TIPOS[0])
  const [detalle, setDetalle] = useState('')
  const [responsable, setResponsable] = useState(RESPONSABLES[0])
  const [error, setError] = useState('')

  function enviar(event: FormEvent) {
    event.preventDefault()
    if (!detalle.trim()) {
      setError('Escribe el detalle del seguimiento.')
      return
    }
    onGuardar(e.id, tipo, detalle.trim(), responsable)
  }

  return (
    <Drawer
      open
      onClose={onCancelar}
      title={`Seguimiento · ${e.nombre}`}
      footer={
        <>
          <Button variant="secondary" onClick={onCancelar}>
            Cancelar
          </Button>
          <Button type="submit" form={formId}>
            Guardar seguimiento
          </Button>
        </>
      }
    >
      <section aria-label="Resumen del estudiante" className="flex flex-col gap-3 rounded-panel bg-raised p-4">
        <div className="flex items-center gap-3">
          <Avatar nombre={e.nombre} fuerte />
          <p className="flex flex-col">
            <span className="font-semibold">
              {e.nombre} · {e.cedula}
            </span>
            <span className="text-label text-fg-muted">
              {e.asignatura} · Sec. {e.seccion} · Prof. {e.docente}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <EtiquetaNivel nivel={e.nivel} />
          <Dato>
            Asistencia {e.asistencia}
            {NBSP}%
          </Dato>
          <Dato>
            Nota {formatoNota(e.nota)}
            {NBSP}/{NBSP}20
          </Dato>
        </div>
      </section>

      <section aria-labelledby={`${formId}-historial`} className="flex flex-col gap-2">
        <h3 id={`${formId}-historial`} className="text-caption font-semibold">
          Historial de seguimiento
        </h3>
        {e.historial.length === 0 ? (
          <p className="text-caption text-fg-muted">Aún no hay seguimientos registrados.</p>
        ) : (
          <ol className="flex flex-col gap-3 border-l border-line pl-4">
            {e.historial.map((h) => (
              <li key={h.fecha + h.detalle} className="relative flex flex-col gap-0.5">
                <span aria-hidden="true" className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-accent" />
                <span className="text-label font-semibold text-accent">{formatoFechaHora(h.fecha)}</span>
                <span className="text-caption">{h.detalle}</span>
                <span className="text-label text-fg-muted">Responsable: {h.responsable}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <form id={formId} onSubmit={enviar} noValidate className="flex flex-col gap-4">
        <Select label="Tipo de seguimiento" value={tipo} onChange={(event) => setTipo(event.target.value)}>
          {TIPOS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <Textarea
          label="Detalle"
          value={detalle}
          error={error}
          onChange={(event) => {
            setDetalle(event.target.value)
            if (error) setError('')
          }}
        />
        <Select label="Responsable" value={responsable} onChange={(event) => setResponsable(event.target.value)}>
          {RESPONSABLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </Select>
      </form>
    </Drawer>
  )
}

function TarjetaAlerta({ estudiante: e, onSeguimiento }: { estudiante: Fila; onSeguimiento: () => void }) {
  return (
    <article aria-label={e.nombre} className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <Avatar nombre={e.nombre} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="font-semibold">{e.nombre}</h2>
          <p className="text-label text-fg-muted">
            {e.asignatura} · Sec. {e.seccion}
          </p>
        </div>
        <EtiquetaNivel nivel={e.nivel} corto />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-label text-fg-muted">Asistencia</span>
          <Barra valor={e.asistencia} maximo={100} texto={`${e.asistencia}${NBSP}%`} riesgo={e.asistencia < ASISTENCIA_MINIMA} />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-label text-fg-muted">Nota</span>
          <Barra valor={e.nota} maximo={20} texto={`${formatoNota(e.nota)}${NBSP}/${NBSP}20`} riesgo={e.nota < NOTA_MINIMA} />
        </div>
      </div>
      <Button variant="secondary" size="lg" fullWidth onClick={onSeguimiento}>
        Seguimiento
        <span className="sr-only"> de {e.nombre}</span>
      </Button>
    </article>
  )
}

// Piezas locales: el kit en código todavía no tiene avatar, etiqueta, barra de progreso ni contador (pendiente de acordar con P1).

function Filtro({
  label,
  value,
  onChange,
  todos,
  opciones,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  todos: string
  opciones: (string | { value: string; label: string })[]
}) {
  return (
    <div className="min-w-52">
      <Select label={label} hideLabel value={value} onChange={(event) => onChange(event.target.value)}>
        <option value={TODOS}>{todos}</option>
        {opciones.map((o) => {
          const { value: v, label: l } = typeof o === 'string' ? { value: o, label: o } : o
          return (
            <option key={v} value={v}>
              {l}
            </option>
          )
        })}
      </Select>
    </div>
  )
}

function Contador({ nivel, valor, compacto }: { nivel: NivelRiesgo; valor: number; compacto: boolean }) {
  const { label, corto, detalle, franja } = NIVELES[nivel]
  return (
    <article aria-label={label} className="relative flex flex-col gap-1 overflow-hidden rounded-panel border border-line bg-surface py-3 pr-3 pl-5">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${franja}`} />
      <span className="text-caption font-medium">{compacto ? corto : label}</span>
      <span className="text-h2 tabular-nums">{valor}</span>
      {!compacto && <span className="text-label text-fg-muted">{detalle}</span>}
    </article>
  )
}

function EtiquetaNivel({ nivel, corto = false }: { nivel: NivelRiesgo; corto?: boolean }) {
  const { label, corto: abreviado, className } = NIVELES[nivel]
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-label font-semibold whitespace-nowrap ${className}`}>
      {nivel !== 'seguimiento' && <Icon name="alert-triangle" size={13} />}
      {corto ? abreviado : label}
    </span>
  )
}

function Barra({ valor, maximo, texto, riesgo }: { valor: number; maximo: number; texto: string; riesgo: boolean }) {
  return (
    <span className="flex flex-col gap-1">
      <span className={`text-right text-caption font-semibold tabular-nums ${riesgo ? 'text-danger' : ''}`}>{texto}</span>
      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-raised">
        <span className={`block h-full rounded-full ${riesgo ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${Math.min(100, (valor / maximo) * 100)}%` }} />
      </span>
    </span>
  )
}

function Avatar({ nombre, fuerte = false }: { nombre: string; fuerte?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-9 flex-none items-center justify-center rounded-full text-label font-semibold ${fuerte ? 'bg-oceano text-white' : 'bg-raised text-fg-muted'}`}
    >
      {iniciales(nombre)}
    </span>
  )
}

function Dato({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-6 items-center rounded-full border border-line bg-surface px-2.5 text-label font-semibold">{children}</span>
}
