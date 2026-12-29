import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AlertasPage } from './AlertasPage'
import { nivelDeRiesgo } from './alertas'

function viewport(desktop: boolean) {
  vi.stubGlobal('matchMedia', (media: string) => ({ matches: desktop, media, addEventListener() {}, removeEventListener() {} }))
}

afterEach(() => vi.unstubAllGlobals())

const ahora = () => new Date(2026, 11, 29, 16, 30)

function contador(nombre: string) {
  return within(screen.getByRole('article', { name: nombre }))
}

describe('nivelDeRiesgo', () => {
  it.each([
    [75, 10, false, null],
    [74, 10, false, 'medio'],
    [75, 9.9, false, 'medio'],
    [74, 9.9, false, 'alto'],
    [76, 10.2, true, 'seguimiento'],
    [58, 8.5, true, 'seguimiento'],
  ])('asistencia %s %% y nota %s con plan %s → %s', (asistencia, nota, planActivo, esperado) => {
    expect(nivelDeRiesgo({ asistencia, nota, planActivo })).toBe(esperado)
  })
})

describe('AlertasPage (HU-COO-03)', () => {
  it('lists the students at risk with a counter per level', () => {
    viewport(true)
    render(<AlertasPage now={ahora} />)
    expect(within(screen.getByRole('table', { name: 'Estudiantes en riesgo' })).getAllByRole('row')).toHaveLength(7)
    expect(contador('Riesgo alto').getByText('3')).toBeInTheDocument()
    expect(contador('Riesgo medio').getByText('2')).toBeInTheDocument()
    expect(contador('En seguimiento').getByText('1')).toBeInTheDocument()
  })

  it('filters by teacher and by level, and says when nobody matches', async () => {
    viewport(true)
    render(<AlertasPage now={ahora} />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Docente' }), 'María Rojas')
    const filas = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(filas.map((fila) => within(fila).getByRole('rowheader').textContent)).toEqual([
      expect.stringContaining('Luis Brito'),
      expect.stringContaining('Sofía Herrera'),
    ])

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Nivel de riesgo' }), 'medio')
    expect(screen.getByText('Ningún estudiante coincide con los filtros elegidos.')).toBeInTheDocument()
  })

  it('asks for the detail before saving a follow-up', async () => {
    viewport(true)
    render(<AlertasPage now={ahora} />)
    await userEvent.click(screen.getByRole('button', { name: 'Seguimiento de Luis Brito' }))
    const panel = within(screen.getByRole('dialog', { name: 'Seguimiento · Luis Brito' }))
    await userEvent.click(panel.getByRole('button', { name: 'Guardar seguimiento' }))
    expect(panel.getByRole('textbox', { name: 'Detalle' })).toHaveAccessibleDescription('Escribe el detalle del seguimiento.')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('saves the follow-up, adds it to the history and moves the student to «en seguimiento»', async () => {
    viewport(true)
    render(<AlertasPage now={ahora} />)
    await userEvent.click(screen.getByRole('button', { name: 'Seguimiento de Luis Brito' }))
    const panel = within(screen.getByRole('dialog'))
    await userEvent.selectOptions(panel.getByRole('combobox', { name: 'Tipo de seguimiento' }), 'Reunión con el estudiante y la docente')
    await userEvent.type(panel.getByRole('textbox', { name: 'Detalle' }), 'Plan de recuperación del taller.')
    await userEvent.click(panel.getByRole('button', { name: 'Guardar seguimiento' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Seguimiento guardado para Luis Brito.')
    expect(screen.getByRole('row', { name: /Luis Brito/ })).toHaveTextContent('En seguimiento')
    expect(contador('Riesgo alto').getByText('2')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Seguimiento de Luis Brito' }))
    const historial = within(screen.getByRole('dialog')).getAllByRole('listitem')
    expect(historial[0]).toHaveTextContent('29/12/2026 · 16:30')
    expect(historial[0]).toHaveTextContent('Reunión con el estudiante y la docente: Plan de recuperación del taller.')
  })

  it('shows the empty state when no student is at risk', () => {
    viewport(true)
    render(<AlertasPage estudiantes={[]} now={ahora} />)
    expect(screen.getByText('Sin estudiantes en riesgo')).toBeInTheDocument()
  })

  it('opens the follow-up from the mobile cards', async () => {
    viewport(false)
    render(<AlertasPage now={ahora} />)
    await userEvent.click(within(screen.getByRole('article', { name: 'Andrea Silva' })).getByRole('button', { name: /Seguimiento/ }))
    expect(screen.getByRole('dialog', { name: 'Seguimiento · Andrea Silva' })).toBeInTheDocument()
  })
})
