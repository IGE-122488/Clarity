import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Logo } from './Logo'
import { SessaoInativa } from './SessaoInativa'
import { Sino } from './Sino'
import { TemaBotao } from './TemaBotao'
import { esquecerAtividade } from '../lib/inatividade'
import { lerSaida, marcarSaida } from '../lib/saida'
import { appEnv, supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'

export function Layout() {
  const session = useSession()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const sessaoAnterior = useRef(session)

  // Sempre que a sessão termina (botão, inatividade, nova palavra-passe ou noutro separador),
  // vai para Entrar, com o motivo e, se fizer sentido, a página para onde voltar depois de entrar.
  useEffect(() => {
    const tinhaSessao = Boolean(sessaoAnterior.current)
    sessaoAnterior.current = session
    if (!tinhaSessao || session !== null) return
    const { texto, voltarAqui } = lerSaida()
    const state = { aviso: texto, ...(voltarAqui ? { voltar: pathname + search } : {}) }
    navigate('/entrar', { replace: true, state })
  }, [session, navigate, pathname, search])

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" aria-label="Clarity — início">
          <Logo />
        </NavLink>
        <nav aria-label="Navegação principal" className={session ? 'nav-principal' : 'nav-principal sem-sessao'}>
          <NavLink to="/" end>
            {session ? 'Hoje' : 'Início'}
          </NavLink>
          {session && <NavLink to="/agenda">Agenda</NavLink>}
          {session && <NavLink to="/pacientes">Pacientes</NavLink>}
          {/* Página técnica para a equipa: não aparece na versão online. */}
          {appEnv !== 'production' && <NavLink to="/estado">Estado</NavLink>}
        </nav>
        <div className="topbar-right">
          {appEnv !== 'production' && (
            <span className="env-badge" title="Ambiente de testes: apenas dados fictícios">
              {appEnv === 'preview' ? 'Pré-visualização' : 'Desenvolvimento'} · dados fictícios
            </span>
          )}
          <TemaBotao />
          {session && <Sino key={session.user.id} session={session} />}
          {session ? (
            <button
              type="button"
              className="link-button"
              onClick={() => {
                esquecerAtividade()
                marcarSaida('Sessão terminada.')
                supabase.auth.signOut().catch(() => {})
              }}
            >
              Terminar sessão
            </button>
          ) : (
            <NavLink to="/entrar">Iniciar sessão</NavLink>
          )}
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
      {session && <SessaoInativa key={session.user.id} session={session} />}
    </div>
  )
}
