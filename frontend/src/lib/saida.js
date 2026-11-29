// Porque é que a sessão terminou, para a página Entrar o dizer (passo 15).
// Quem termina a sessão marca o motivo; o Layout, ao ver a sessão desaparecer, leva para Entrar.
let motivo = null

export function marcarSaida(texto, { voltarAqui = false } = {}) {
  motivo = { texto, voltarAqui }
}

export function lerSaida() {
  const atual = motivo
  motivo = null
  return atual ?? { texto: 'Sessão terminada.', voltarAqui: false }
}

// Só caminhos desta app ("/agenda?..."), nunca endereços de outros sites (ex.: "//exemplo.com").
export function caminhoSeguro(caminho) {
  return typeof caminho === 'string' && caminho.startsWith('/') && !caminho.startsWith('//') ? caminho : '/'
}
