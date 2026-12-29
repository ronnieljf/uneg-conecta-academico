import { Navigate, Route, Routes } from 'react-router'
import { BrandPage } from './pages/brand/BrandPage'
import { EvaluacionesPage } from './pages/estudiante/EvaluacionesPage'

export default function App() {
  return (
    <Routes>
      <Route path="/brand" element={<BrandPage />} />
      <Route path="/estudiante/evaluaciones" element={<EvaluacionesPage />} />
      <Route path="*" element={<Navigate to="/brand" replace />} />
    </Routes>
  )
}
