import type { Client } from '@/types';

/**
 * Empresa principal do tenant: a empresa contratante do sistema (a
 * consultoria dona da conta), nao um cliente dela.
 *
 * A marcacao mora em Organization.principal_client_id -- um unico id, entao
 * so existe uma principal por tenant por construcao. A organizacao e um
 * registro singleton em prevsafe_records (data jsonb), logo o campo nao
 * pede migration.
 *
 * Antes, o campo existia e a janela "Localizar empresas" ate marcava, mas
 * nada lia a marcacao ao entrar: a empresa em uso caia no primeiro cliente
 * ativo da lista, que muda sozinho quando um cliente novo e cadastrado
 * (addClient entra no topo). Principal marcada e nao assumida e so um selo.
 */

/** A principal valida: marcada, existente e ativa. Fora disso, nenhuma. */
export function empresaPrincipalDe(
  clients: Client[] | undefined,
  principalClientId: string | undefined
): Client | undefined {
  if (!principalClientId) return undefined;
  const marcada = (clients || []).find((c) => c.id === principalClientId);
  return marcada && marcada.status === 'ACTIVE' ? marcada : undefined;
}

/**
 * Empresa em uso para exibir/filtrar: a escolhida na sessao; sem escolha, a
 * principal; sem principal, a primeira ativa (ultimo recurso, para a tela
 * nao ficar vazia num tenant que ainda nao marcou a contratante).
 */
export function empresaEmUsoDe(
  clients: Client[] | undefined,
  activeClientId: string | undefined,
  principalClientId: string | undefined
): Client | undefined {
  const lista = clients || [];
  return (
    lista.find((c) => c.id === activeClientId) ||
    empresaPrincipalDe(lista, principalClientId) ||
    lista.find((c) => c.status === 'ACTIVE')
  );
}

/**
 * No cadastro, a contratante nasce principal: se o tenant ainda nao tem
 * principal valida, a primeira empresa cadastrada assume o posto. Com
 * principal ja marcada, cadastrar cliente novo nunca rouba o posto --
 * trocar e ato explicito do ADMIN.
 */
export function deveNascerPrincipal(
  clients: Client[] | undefined,
  principalClientId: string | undefined,
  novoStatus: Client['status']
): boolean {
  return novoStatus === 'ACTIVE' && !empresaPrincipalDe(clients, principalClientId);
}
