import { supabase } from './supabase'

// Chama a API em Python. Junta automaticamente o token do psicólogo, se houver sessão.
//
// Para a navegação entre páginas ser rápida (passo 15):
// - as leituras (GET) iguais que estejam a decorrer ao mesmo tempo partilham um só pedido
//   (ex.: o sino e o ecrã Hoje pedem ambos a lista de pacientes ao abrir);
// - a última resposta de cada leitura fica em memória (nunca no disco), para a página voltar a
//   aparecer logo com o que já tinha enquanto pede dados novos (ver emCache);
// - qualquer alteração (POST, PATCH, DELETE) apaga essa memória, e mudar de utilizador também.
const cache = new Map() // caminho -> resposta
const emCurso = new Map() // caminho -> pedido a decorrer
let utilizador = null

supabase.auth.onAuthStateChange((_evento, sessao) => {
  const id = sessao?.user?.id ?? null
  if (id !== utilizador) limparCache()
  utilizador = id
})

export function emCache(caminho) {
  return cache.get(caminho)
}

export function limparCache() {
  cache.clear()
  emCurso.clear()
}

// semInvalidar: para alterações que normalmente não mudam nada (ex.: o sino a concluir consultas passadas);
// quem chama limpa a memória se a resposta disser que mudou alguma coisa.
export function api(caminho, { semInvalidar = false, ...options } = {}) {
  const leitura = (options.method ?? 'GET').toUpperCase() === 'GET'
  if (!leitura) {
    return pedir(caminho, options).then((resposta) => {
      if (!semInvalidar) limparCache()
      return resposta
    })
  }
  if (emCurso.has(caminho)) return emCurso.get(caminho)
  const pedido = pedir(caminho, options)
    .then((resposta) => {
      if (emCurso.get(caminho) === pedido) cache.set(caminho, resposta)
      return resposta
    })
    .finally(() => {
      if (emCurso.get(caminho) === pedido) emCurso.delete(caminho)
    })
  emCurso.set(caminho, pedido)
  return pedido
}

async function pedir(path, options) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const body = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null

  if (!res.ok) {
    const erro = new Error(mensagemDeErro(body?.detail, res.status))
    erro.status = res.status
    erro.detail = body?.detail
    throw erro
  }
  return body
}

// A API responde com texto, com {mensagem, ...} ou, nos erros de validação, com uma lista.
function mensagemDeErro(detail, status) {
  if (typeof detail === 'string') return detail
  if (detail?.mensagem) return detail.mensagem
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => (d.msg ?? '').replace(/^Value error, /, '')).join(' ')
  }
  return `Erro ${status} ao contactar a API.`
}
