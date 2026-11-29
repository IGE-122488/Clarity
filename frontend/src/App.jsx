import { createBrowserRouter, RouterProvider } from 'react-router'
import { ComSessao } from './components/ComSessao'
import { Layout } from './components/Layout'
import { Inicio } from './pages/Inicio'
import { Estado } from './pages/Estado'
import { Entrar } from './pages/Entrar'
import { NovaPalavraPasse } from './pages/NovaPalavraPasse'
import { Pacientes } from './pages/Pacientes'
import { Paciente } from './pages/Paciente'
import { Agenda } from './pages/Agenda'
import { NaoEncontrado } from './pages/NaoEncontrado'
import { appEnv } from './lib/supabase'

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Inicio /> },
      {
        path: '/agenda',
        element: (
          <ComSessao>
            <Agenda />
          </ComSessao>
        ),
      },
      {
        path: '/pacientes',
        element: (
          <ComSessao>
            <Pacientes />
          </ComSessao>
        ),
      },
      {
        path: '/pacientes/:id',
        element: (
          <ComSessao>
            <Paciente />
          </ComSessao>
        ),
      },
      // Página técnica para a equipa (API, ambiente, versão): não existe na versão online.
      ...(appEnv === 'production' ? [] : [{ path: '/estado', element: <Estado /> }]),
      { path: '/entrar', element: <Entrar /> },
      { path: '/nova-palavra-passe', element: <NovaPalavraPasse /> },
      { path: '*', element: <NaoEncontrado /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
