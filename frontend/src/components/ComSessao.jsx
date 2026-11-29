import { Navigate, useLocation } from 'react-router'
import { useSession } from '../lib/useSession'

// Páginas que só fazem sentido com sessão (Agenda, Pacientes, ficha): sem sessão, vai para Entrar
// e, depois de entrar, volta à página pedida (ex.: a ligação de uma notificação).
export function ComSessao({ children }) {
  const session = useSession()
  const { pathname, search } = useLocation()
  if (session === undefined) return <p>A carregar…</p>
  if (!session) return <Navigate to="/entrar" replace state={{ voltar: pathname + search }} />
  return children
}
