import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from '../components/Layout/Layout'
import HomePage from '../pages/HomePages/HomePage'
import UsuarioPage from '../pages/UsuarioPages/UsuarioPage'
import AcademicoPage from '../pages/AcademicoPages/AcademicoPage'
import ConteudoPage from '../pages/ConteudoPages/ConteudoPage'
import TrilhaPage from '../pages/TrilhaPages/TrilhaPage'
import CertificadoPage from '../pages/CertificadoPages/CertificadoPage'
import FinanceiroPage from '../pages/FinanceiroPages/FinanceiroPage'

function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/"             element={<HomePage />}       />
        <Route path="/usuarios"     element={<UsuarioPage />}    />
        <Route path="/academico"    element={<AcademicoPage />}  />
        <Route path="/conteudo"     element={<ConteudoPage />}   />
        <Route path="/trilhas"      element={<TrilhaPage />}     />
        <Route path="/certificados" element={<CertificadoPage />}/>
        <Route path="/financeiro"   element={<FinanceiroPage />} />
        <Route path="*"             element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default AppRoutes
