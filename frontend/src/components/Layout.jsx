import { NavLink, Outlet } from 'react-router'
import { Logo } from './Logo'
import { SessaoInativa } from './SessaoInativa'
import { Sino } from './Sino'
import { TemaBotao } from './TemaBotao'
import { esquecerAtividade } from '../lib/inatividade'
import { appEnv, supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'

export function Layout() {
  const session = useSession()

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
