import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { esquecerAtividade, limites, marcarAtividade, ultimaAtividade } from '../lib/inatividade'
import { supabase } from '../lib/supabase'

// Requisito 034: termina a sessão ao fim de 30 min sem atividade, com aviso 2 min antes.
// Conta como atividade: escrever, clicar, tocar e deslocar a página. Os pedidos automáticos (ex.: o sino) não contam.
// O simples movimento do rato não conta: o browser gera movimentos falsos quando o conteúdo muda por baixo do cursor
// (por exemplo, quando este aviso aparece), o que fazia o aviso desaparecer sozinho.
const EVENTOS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']
const VERIFICAR_MS = 10 * 1000

function mmss(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function SessaoInativa({ session }) {
  const navigate = useNavigate()
  const [{ limite, aviso }] = useState(limites)
  const inicioDaSessao = session.user.last_sign_in_at
  const [restante, setRestante] = useState(null) // ms até terminar, só enquanto o aviso está visível
  const continuar = useRef(null)
  const aSair = useRef(false)

  const sair = useCallback(() => {
    if (aSair.current) return
    aSair.current = true
    esquecerAtividade()
    // Mesmo que o pedido ao Supabase falhe (sem rede), a sessão local é apagada e segue para Entrar.
    supabase.auth
      .signOut({ scope: 'local' })
      .finally(() =>
        navigate('/entrar', {
          replace: true,
          state: { aviso: 'A sessão terminou por falta de atividade. Entre novamente.' },
        }),
      )
      .catch(() => {})
  }, [navigate])

  const verificar = useCallback(() => {
    const ultima = ultimaAtividade(inicioDaSessao)
    if (!ultima) {
      marcarAtividade(true) // sem nenhuma referência (não devia acontecer): conta a partir de agora
      return
    }
    const falta = limite - (Date.now() - ultima)
    if (falta <= 0) sair()
    else setRestante(falta <= aviso ? falta : null)
  }, [inicioDaSessao, sair, limite, aviso])

  useEffect(() => {
    const aoMexer = () => marcarAtividade()
    EVENTOS.forEach((e) => globalThis.addEventListener(e, aoMexer, { passive: true }))
    // Ao voltar ao separador (ou acordar o computador) verifica logo, sem esperar pelo próximo intervalo.
    const aoVoltar = () => document.visibilityState === 'visible' && verificar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      EVENTOS.forEach((e) => globalThis.removeEventListener(e, aoMexer))
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [verificar])

  // Verifica logo ao abrir a app (se a última atividade foi há mais de 30 min, termina já) e depois:
  // fora do aviso a cada 10 s; durante o aviso a cada segundo, para a contagem.
  useEffect(() => {
    verificar()
    const id = setInterval(verificar, restante === null ? VERIFICAR_MS : 1000)
    return () => clearInterval(id)
  }, [verificar, restante])

  const avisoVisivel = restante !== null
  useEffect(() => {
    if (avisoVisivel) continuar.current?.focus({ preventScroll: true })
  }, [avisoVisivel])

  if (!avisoVisivel) return null

  return (
    <div className="inatividade-fundo">
      <div
        className="inatividade-caixa"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="inatividade-titulo"
        aria-describedby="inatividade-texto"
      >
        <h2 id="inatividade-titulo">Ainda está aí?</h2>
        <p id="inatividade-texto">
          Por segurança, a sessão termina dentro de <strong className="contagem">{mmss(restante)}</strong> por falta
          de atividade. O que
          não tiver guardado perde-se.
        </p>
        <div className="painel-acoes">
          <button
            type="button"
            ref={continuar}
            onClick={() => {
              marcarAtividade(true)
              setRestante(null)
            }}
          >
            Continuar sessão
          </button>
          <button type="button" className="botao-secundario" onClick={sair}>
            Terminar agora
          </button>
        </div>
      </div>
    </div>
  )
}
