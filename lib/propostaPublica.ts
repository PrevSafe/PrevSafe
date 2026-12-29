import { hashDoDocumento, sha256Hex } from '@/lib/documentoHash';
import type { Proposal } from '@/types';

/**
 * Regras do link publico de aceite da proposta (CRM-3).
 *
 * O token tem 256 bits aleatorios e so o SHA-256 dele fica gravado na
 * proposta (share_token_hash, dentro do JSONB de prevsafe_records - sem
 * migration). O conteudo aceito e amarrado por hash: se a proposta mudar
 * depois do aceite, o hash recalculado nao bate com o registrado.
 */

export const VALIDADE_PADRAO_LINK_DIAS = 30;
export const VALIDADES_LINK_DIAS = [7, 15, 30] as const;

/** Token base64url de 32 bytes: 43 caracteres, nao enumeravel. */
export function tokenValido(token: string): boolean {
  return /^[A-Za-z0-9_-]{40,64}$/.test(token || '');
}

export function hashDoToken(token: string): string {
  return sha256Hex(`prevsafe-proposta:${token}`);
}

/** Conteudo que o cliente ve e aceita, na forma canonica do hash. */
export function conteudoDaProposta(p: Proposal, clienteNome?: string) {
  return {
    numero: p.proposal_number,
    titulo: p.title,
    cliente: clienteNome || p.client_id,
    descricao: p.description || '',
    itens: (p.items || []).map((it) => ({
      servico: it.service_name,
      descricao: it.description || '',
      quantidade: it.quantity,
      preco_unitario: it.unit_price,
      desconto: it.discount || 0,
      total: it.total,
    })),
    subtotal: p.subtotal,
    desconto: p.discount,
    total: p.total,
    plano_pagamento: p.payment_plan || null,
    validade: p.valid_until,
  };
}

export function hashDoConteudo(p: Proposal, clienteNome?: string): string {
  return hashDoDocumento(conteudoDaProposta(p, clienteNome));
}

export function hashDaAssinaturaDoAceite(dados: {
  contentHash: string;
  nome: string;
  documento?: string;
  email?: string;
  acao: 'APPROVED' | 'REJECTED';
  dataHora: string;
  ip: string;
}): string {
  return hashDoDocumento({
    conteudo: dados.contentHash,
    signatario: dados.nome,
    documento: dados.documento || null,
    email: dados.email || null,
    acao: dados.acao,
    data_hora: dados.dataHora,
    ip: dados.ip,
  });
}

/** Link vencido: expiracao do link ou validade da proposta, o que vier antes. */
export function linkExpirado(p: Proposal, agora = new Date()): boolean {
  if (p.status === 'APPROVED' || p.status === 'REJECTED') return false;
  const limites = [p.share_expires_at, p.valid_until]
    .map((v) => (v ? new Date(v).getTime() : NaN))
    .filter((n) => Number.isFinite(n));
  return limites.length > 0 && agora.getTime() > Math.min(...limites);
}

export function statusEfetivo(p: Proposal, agora = new Date()): Proposal['status'] {
  return linkExpirado(p, agora) ? 'EXPIRED' : p.status;
}
