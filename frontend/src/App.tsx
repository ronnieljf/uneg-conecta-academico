import { Navigate, Route, Routes } from 'react-router'
import { BrandPage } from './pages/brand/BrandPage'
import { AlertasPage } from './pages/coordinador/AlertasPage'

export default function App() {
  return (
    <Routes>
      <Route path="/brand" element={<BrandPage />} />
      <Route path="/coordinador/alertas" element={<AlertasPage />} />
      <Route path="*" element={<Navigate to="/brand" replace />} />
    </Routes>
  )
}
