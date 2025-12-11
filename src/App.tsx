import './App.css'
import type { ReactNode } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom'
// CadastroProjetoPage convertido em modal, não é mais uma rota
// Removida a página de pesquisa; busca fica na listagem
import ChecklistPage from './pages/ChecklistPage'
import KanbanPage from './pages/KanbanPage'
import CRUDTiposProjetoPage from './pages/CRUDTiposProjetoPage'
import CRUDAssessoriasPage from './pages/CRUDAssessoriasPage'
import ProjetosListPage from './pages/ProjetosListPage'
import LoginPage from './pages/LoginPage'

function RequireAuth({ children }: { children: ReactNode }) {
  const raw = typeof window !== 'undefined' ? localStorage.getItem('auth_user') : null
  const user = raw ? (() => { try { return JSON.parse(raw) } catch { return null } })() : null
  if (!user) return <Navigate to="/login" replace />
  return children
}

function Sidebar() {
  const navigate = useNavigate()
  const raw = typeof window !== 'undefined' ? localStorage.getItem('auth_user') : null
  const user = raw ? (() => { try { return JSON.parse(raw) } catch { return null } })() : null

  function logout() {
    try { localStorage.removeItem('auth_user') } catch {}
    navigate('/login', { replace: true })
  }

  return (
    <aside className="sidebar">
      <NavLink to="/projetos" end title="Projetos">📋</NavLink>
      <NavLink to="/kanban" title="Kanban">🗂️</NavLink>
      <NavLink to="/tipos-projeto" title="Tipos de Projeto">🧩</NavLink>
      <NavLink to="/assessorias" title="Assessorias">🤝</NavLink>
      {user ? (
        <button onClick={logout} title="Sair" style={{ marginTop: 'auto', fontSize: 12 }}>
          Sair
        </button>
      ) : null}
    </aside>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="layout">
        <Sidebar />
        <main className="container">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RequireAuth><ProjetosListPage /></RequireAuth>} />
            <Route path="/projetos" element={<RequireAuth><ProjetosListPage /></RequireAuth>} />
            <Route path="/checklist" element={<RequireAuth><ChecklistPage /></RequireAuth>} />
            <Route path="/kanban" element={<RequireAuth><KanbanPage /></RequireAuth>} />
            <Route path="/tipos-projeto" element={<RequireAuth><CRUDTiposProjetoPage /></RequireAuth>} />
            <Route path="/assessorias" element={<RequireAuth><CRUDAssessoriasPage /></RequireAuth>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
