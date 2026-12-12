/**
 * Identidade visual do PrevSafe, em um lugar so.
 *
 * Ate a remocao da tela 630 estes textos vinham de `tenantTheme`, que cada
 * assinante podia trocar. A decisao agora e identidade unica: o sistema se
 * apresenta sempre como PrevSafe, no portal do cliente e no PWA de campo.
 * Quem precisar mudar isso muda aqui, nao em cada tela.
 */
export const IDENTIDADE = {
  nomeDoPortal: 'PrevSafe',
  chamadaDoPortal: 'Gestão de Segurança e Saúde no Trabalho',
  tituloDoAppDeCampo: 'PrevSafe Campo',
  /** Mantido como estava na tela: trocar por icone vetorial e tarefa a parte. */
  simboloDoPortal: '🛡️',
} as const;
