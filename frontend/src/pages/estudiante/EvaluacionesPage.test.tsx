import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EvaluacionesPage } from './EvaluacionesPage'
import { type Evaluacion, promedioPonderado } from './evaluaciones'

function viewport(desktop: boolean) {
  vi.stubGlobal('matchMedia', (media: string) => ({ matches: desktop, media, addEventListener() {}, removeEventListener() {} }))
}

afterEach(() => vi.unstubAllGlobals())

const ahora = () => new Date(2026, 11, 29, 8, 5)

function renderPage() {
  render(<EvaluacionesPage now={ahora} />)
}

describe('EvaluacionesPage (HU-EST-03)', () => {
  it('lists the pending evaluations and how many still need the plan confirmed', () => {
    viewport(true)
    renderPage()
    const tabla = screen.getByRole('table', { name: 'Evaluaciones pendientes' })
    expect(within(tabla).getAllByRole('row')).toHaveLength(4)
    expect(within(screen.getByRole('article', { name: 'Por confirmar' })).getByText('2')).toBeInTheDocument()
    expect(screen.getByText('Confirma la recepción de tu plan de evaluación')).toBeInTheDocument()
  })

  it('confirms the plan once and leaves the evaluation read-only with the time of the receipt', async () => {
    viewport(true)
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recepción de Parcial 2 — Listas enlazadas' }))

    const fila = screen.getByRole('row', { name: /Parcial 2 — Listas enlazadas/ })
    expect(within(fila).getByText('Confirmado · 29/12/2026, 8:05')).toBeInTheDocument()
    expect(within(fila).getByText('Solo lectura')).toBeInTheDocument()
    expect(within(fila).queryByRole('button')).not.toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: 'Por confirmar' })).getByText('1')).toBeInTheDocument()
  })

  it('announces the plan as confirmed when no evaluation is left without a receipt', async () => {
    viewport(true)
    renderPage()
    for (const button of screen.getAllByRole('button', { name: /^Confirmar recepción de/ })) await userEvent.click(button)

    expect(screen.getByRole('status')).toHaveTextContent('Plan confirmado')
    expect(screen.queryByRole('button', { name: /^Confirmar recepción/ })).not.toBeInTheDocument()
  })

  it('shows the published grades in the graded tab and filters by subject', async () => {
    viewport(true)
    renderPage()
    await userEvent.click(screen.getByRole('tab', { name: 'Calificadas (4)' }))
    expect(screen.getByRole('row', { name: /Parcial 1 — Álgebra relacional/ })).toHaveTextContent('15,5 / 20')

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Asignatura' }), 'Matemática I')
    const filas = within(screen.getByRole('table', { name: 'Evaluaciones calificadas' })).getAllByRole('row')
    expect(filas).toHaveLength(2)
    expect(filas[1]).toHaveTextContent('Parcial 1 — Límites')
  })

  it('confirms the plan from the mobile cards', async () => {
    viewport(false)
    renderPage()
    const tarjeta = screen.getByRole('article', { name: 'Proyecto final — Modelo relacional' })
    await userEvent.click(within(tarjeta).getByRole('button', { name: /Confirmar recepción del plan/ }))
    expect(within(tarjeta).getByText('Confirmado · 29/12/2026, 8:05')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Evaluaciones/ })).toHaveTextContent('1')
  })
})

describe('promedioPonderado', () => {
  const evaluacion = (nota: number, ponderacion: number): Evaluacion => ({
    id: `${nota}-${ponderacion}`,
    titulo: 'Parcial',
    asignatura: 'Programación II',
    seccion: '01',
    fecha: '2026-10-28',
    ponderacion,
    estado: 'calificada',
    nota,
  })

  it.each([
    ['without grades', [], undefined],
    ['with one grade', [evaluacion(17, 25)], 17],
    ['with several grades, weighting each one', [evaluacion(20, 30), evaluacion(10, 10)], 17.5],
  ])('averages %s', (_, lista, esperado) => {
    expect(promedioPonderado(lista)).toBe(esperado)
  })
})
