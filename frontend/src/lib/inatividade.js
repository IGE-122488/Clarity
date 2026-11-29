// Requisito 034: a sessão termina sozinha ao fim de 30 min sem atividade.
// A última atividade fica no localStorage para valer entre separadores: trabalhar num separador
// mantém os outros abertos, e voltar à app no dia seguinte já encontra a sessão terminada.
import { appEnv } from './supabase'

const LIMITE_NORMAL_MS = 30 * 60 * 1000
const AVISO_NORMAL_MS = 2 * 60 * 1000 // o aviso aparece 2 min antes
const CHAVE_TESTE = 'clarity:inatividade-teste-min'
const CHAVE = 'clarity:ultima-atividade'
const INTERVALO_ESCRITA_MS = 15 * 1000 // não escrever no localStorage a cada movimento do rato

let ultimaEscrita = 0

// Para testar ou demonstrar sem esperar 30 min (só em local e nas pré-visualizações, nunca na versão online):
// na consola do browser, localStorage.setItem('clarity:inatividade-teste-min', '3') e recarregar a página.
// Com 3, a sessão termina ao fim de 3 min e o aviso aparece 1 min antes. Para voltar ao normal: removeItem.
export function limites() {
  if (appEnv !== 'production') {
    try {
      const minutos = Number(globalThis.localStorage.getItem(CHAVE_TESTE))
      if (minutos >= 2) return { limite: minutos * 60 * 1000, aviso: 60 * 1000 }
    } catch {
      // sem localStorage: valores normais
    }
  }
  return { limite: LIMITE_NORMAL_MS, aviso: AVISO_NORMAL_MS }
}

export function lerUltimaAtividade() {
  try {
    const valor = Number(globalThis.localStorage.getItem(CHAVE))
    return Number.isFinite(valor) && valor > 0 ? valor : null
  } catch {
    return null
  }
}

export function marcarAtividade(forcar = false) {
  const agora = Date.now()
  if (!forcar && agora - ultimaEscrita < INTERVALO_ESCRITA_MS) return
  ultimaEscrita = agora
  try {
    globalThis.localStorage.setItem(CHAVE, String(agora))
  } catch {
    // Sem localStorage (modo privado): conta só a atividade deste separador, guardada em memória.
  }
}

export function esquecerAtividade() {
  ultimaEscrita = 0
  try {
    globalThis.localStorage.removeItem(CHAVE)
  } catch {
    // nada a limpar
  }
}

// Última atividade conhecida: a do localStorage ou, se for mais recente, o início desta sessão
// (ex.: entrou agora pela ligação de recuperação, depois de ontem ter deixado a app aberta).
export function ultimaAtividade(inicioDaSessao) {
  const guardada = lerUltimaAtividade() ?? 0
  const inicio = inicioDaSessao ? Date.parse(inicioDaSessao) || 0 : 0
  return Math.max(guardada, inicio, ultimaEscrita)
}
