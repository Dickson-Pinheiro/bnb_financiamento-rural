import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import type { AuthUser } from '../types'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const saveUser = (user: AuthUser) => {
    try {
      localStorage.setItem('auth_user', JSON.stringify(user))
    } catch {}
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (!email && !username) {
        setError('Informe email ou username para login')
        return
      }
      const user = await api.authLogin({ email, username, password })
      if (!user) {
        setError('Credenciais inválidas')
        return
      }
      saveUser(user)
      navigate('/projetos')
      return
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <h2>Login</h2>
      <small>Cadastros são feitos diretamente na planilha.</small>
      {error ? <div style={{ color: 'crimson', marginTop: 8, marginBottom: 8 }}>{error}</div> : null}
      <form onSubmit={onSubmit}>
        <div className="card" style={{ display: 'grid', gap: 12, maxWidth: 720 }}>
          <input className="input" type="email" placeholder="Email (opcional)" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} />
          <input className="input" type="text" placeholder="Username (opcional)" value={username} onChange={(e) => setUsername(e.target.value)} disabled={loading} />
          <input className="input" type="password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn" type="submit" disabled={loading}>
              {loading ? 'Processando...' : 'Entrar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}