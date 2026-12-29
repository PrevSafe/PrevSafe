import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabaseUrl } from '@/lib/supabase';
import { hashDoToken, tokenValido, hashDoConteudo, hashDaAssinaturaDoAceite, linkExpirado } from '@/lib/propostaPublica';
import { montarTermosDoContrato, resumirServicos } from '@/lib/contratoTermos';
import { planoInformado, recorrenciaDoPlano, descreverPlano } from '@/lib/planoDePagamento';
import { dataDeHoje, dataEmDias } from '@/lib/datas';
import type { Proposal, Contract } from '@/types';

export const dynamic = 'force-dynamic';

/**
 * Pipeline publica da proposta (CRM-3): o cliente abre /proposta/<token>,
 * ve a proposta real, aceita ou recusa com assinatura eletronica simples.
 *
 * Seguranca:
 * - Token de 256 bits; no banco so o SHA-256 dele (share_token_hash).
 * - Service role no servidor, como /api/validar e /api/leads; a resposta
 *   traz so esta proposta, o nome do cliente dela e o da organizacao.
 * - Throttle por IP em memoria da instancia (sem migration): token longo
 *   ja torna enumeracao inviavel; o limite barra abuso repetido.
 * - Aceite/recusa idempotentes: repetir devolve o registro ja feito, sem
 *   duplicar contrato, oportunidade ou notificacao (ids deterministicos).
 */

const JANELA_MS = 60_000;
const LIMITE_JANELA = 30;
const acessos = new Map<string, number[]>();

function throttled(ip: string): boolean {
  const agora = Date.now();
  const lista = (acessos.get(ip) || []).filter((t) => agora - t < JANELA_MS);
  lista.push(agora);
  acessos.set(ip, lista);
  if (acessos.size > 5000) acessos.clear();
  return lista.length > LIMITE_JANELA;
}

function texto(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// Cliente sem schema tipado, como nas rotas /api/leads e /api/validar:
// ReturnType<typeof createClient> vira never[] no upsert.
type Supabase = any;

async function buscarRegistro(supabase: Supabase, collection: string, organizationId: string, recordId: string) {
  const { data } = await supabase
    .from('prevsafe_records')
    .select('data')
    .eq('organization_id', organizationId)
    .eq('collection', collection)
    .eq('record_id', recordId)
    .is('deleted_at', null)
    .maybeSingle();
  return (data as any)?.data || null;
}

async function gravarRegistro(supabase: Supabase, organizationId: string, collection: string, record: any) {
  const { error } = await supabase.from('prevsafe_records').upsert(
    { organization_id: organizationId, collection, record_id: record.id, data: record, deleted_at: null },
    { onConflict: 'organization_id,collection,record_id' }
  );
  if (error) throw new Error(error.message);
}

function proximoNumero(prefixo: string, existentes: (string | undefined)[]): string {
  const maior = existentes.reduce((max, n) => {
    const sufixo = Number((n || '').split('-').pop());
    return Number.isFinite(sufixo) && sufixo > max ? sufixo : max;
  }, 0);
  return `${prefixo}-${new Date().getFullYear()}-${String(maior + 1).padStart(6, '0')}`;
}

/** Mesmo contrato que createContractFromProposal gera na tela, no servidor. */
async function garantirContrato(supabase: Supabase, proposal: Proposal, client: any, organization: any): Promise<Contract> {
  const { data: contratos } = await supabase
    .from('prevsafe_records')
    .select('data')
    .eq('organization_id', proposal.organization_id)
    .eq('collection', 'contracts')
    .is('deleted_at', null)
    .limit(1000);
  const lista = (contratos || []).map((r: any) => r.data as Contract);
  const existente = lista.find((c) => c.proposal_id === proposal.id);
  if (existente) return existente;

  const inicio = dataDeHoje();
  const fim = dataEmDias(365);
  const contrato: Contract = {
    id: `cont-proposta-${proposal.id}`,
    organization_id: proposal.organization_id,
    client_id: proposal.client_id,
    proposal_id: proposal.id,
    contract_number: proximoNumero('CONT', lista.map((c) => c.contract_number)),
    title: `Contrato de Prestação de Serviços SST - ${proposal.title}`,
    status: 'SENT',
    recurrence: recorrenciaDoPlano(proposal.payment_plan) || 'CUSTOM',
    total_value: proposal.total,
    start_date: inicio,
    end_date: fim,
    services_summary: resumirServicos(proposal),
    payment_plan: planoInformado(proposal.payment_plan)
      ? JSON.parse(JSON.stringify(proposal.payment_plan))
      : undefined,
    terms: montarTermosDoContrato({
      client,
      organization,
      proposal,
      valorTotal: proposal.total,
      inicioVigencia: inicio,
      fimVigencia: fim,
      plano: proposal.payment_plan,
    }),
    signatures: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  await gravarRegistro(supabase, proposal.organization_id, 'contracts', contrato);
  return contrato;
}

async function notificar(supabase: Supabase, proposal: Proposal, titulo: string, mensagem: string) {
  const id = `notif-proposta-${proposal.status.toLowerCase()}-${proposal.id}`;
  const existente = await buscarRegistro(supabase, 'notifications', proposal.organization_id, id);
  if (existente) return;
  await gravarRegistro(supabase, proposal.organization_id, 'notifications', {
    id,
    organization_id: proposal.organization_id,
    recipient_user_id: proposal.created_by,
    recipient_name: 'PrevSafe',
    event_type: proposal.status === 'APPROVED' ? 'proposal.approved' : 'proposal.rejected',
    title: titulo,
    message: mensagem,
    channel: 'PORTAL',
    status: 'UNREAD',
    related_entity_type: 'PROPOSAL',
    related_entity_id: proposal.id,
    deliveries: [],
    sent_at: new Date().toISOString(),
  });
}

function visaoPublica(proposal: Proposal, client: any, organization: any, contrato?: Contract | null) {
  const expirada = linkExpirado(proposal);
  return {
    numero: proposal.proposal_number,
    titulo: proposal.title,
    descricao: proposal.description || '',
    cliente: client?.trade_name || client?.legal_name || '',
    organizacao: organization?.name || 'PrevSafe',
    itens: (proposal.items || []).map((it) => ({
      servico: it.service_name,
      descricao: it.description || '',
      quantidade: it.quantity,
      preco_unitario: it.unit_price,
      desconto: it.discount || 0,
      total: it.total,
    })),
    subtotal: proposal.subtotal,
    desconto: proposal.discount,
    total: proposal.total,
    pagamento: planoInformado(proposal.payment_plan) ? descreverPlano(proposal.payment_plan) : [],
    validade: proposal.valid_until,
    status: expirada ? 'EXPIRED' : proposal.status,
    visualizada_em: proposal.share_viewed_at || null,
    decisao: proposal.approval_details
      ? {
          acao: proposal.approval_details.action,
          nome: proposal.approval_details.client_name,
          em: proposal.approval_details.created_at,
          hash_conteudo: proposal.approval_details.content_hash || null,
          hash_assinatura: proposal.approval_details.signature_hash || null,
        }
      : null,
    contrato_numero: contrato?.contract_number || null,
  };
}

export async function POST(req: NextRequest) {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return NextResponse.json({ ok: false, message: 'Serviço indisponível no momento.' }, { status: 503 });
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip')?.trim() || 'desconhecido';
  if (throttled(ip)) {
    return NextResponse.json({ ok: false, message: 'Muitas tentativas. Aguarde um minuto e tente de novo.' }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, message: 'Requisição inválida.' }, { status: 400 });
  }
  const token = texto((body as any).token, 100);
  const acao = texto((body as any).acao, 20);
  if (!tokenValido(token) || !['view', 'accept', 'reject'].includes(acao)) {
    return NextResponse.json({ ok: false, message: 'Link inválido.' }, { status: 404 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
  const { data: linhas, error } = await supabase
    .from('prevsafe_records')
    .select('organization_id, data')
    .eq('collection', 'proposals')
    .is('deleted_at', null)
    .filter('data->>share_token_hash', 'eq', hashDoToken(token))
    .limit(2);
  if (error) {
    console.error('[proposta] consulta falhou:', error.message);
    return NextResponse.json({ ok: false, message: 'Não foi possível abrir a proposta agora.' }, { status: 502 });
  }
  const linha = (linhas || [])[0] as any;
  if (!linha) {
    return NextResponse.json({ ok: false, message: 'Link inválido ou revogado. Peça um novo link a quem enviou a proposta.' }, { status: 404 });
  }
  const proposal = linha.data as Proposal;
  const organizationId = linha.organization_id as string;
  const [client, organization] = await Promise.all([
    buscarRegistro(supabase, 'clients', organizationId, proposal.client_id),
    buscarRegistro(supabase, 'organization', organizationId, '__singleton__'),
  ]);
  const clienteNome = client?.trade_name || client?.legal_name || '';
  const agora = new Date().toISOString();

  try {
    if (acao === 'view') {
      if (linkExpirado(proposal) && proposal.status !== 'EXPIRED') {
        proposal.status = 'EXPIRED';
        proposal.updated_at = agora;
        await gravarRegistro(supabase, organizationId, 'proposals', proposal);
      } else if (proposal.status === 'DRAFT' || proposal.status === 'SENT') {
        proposal.status = 'VIEWED';
        proposal.share_viewed_at = proposal.share_viewed_at || agora;
        proposal.share_view_count = (proposal.share_view_count || 0) + 1;
        proposal.updated_at = agora;
        await gravarRegistro(supabase, organizationId, 'proposals', proposal);
      } else if (proposal.status === 'VIEWED') {
        proposal.share_view_count = (proposal.share_view_count || 0) + 1;
        await gravarRegistro(supabase, organizationId, 'proposals', proposal);
      }
      return NextResponse.json({ ok: true, proposta: visaoPublica(proposal, client, organization) });
    }

    // Aceite / recusa
    if (proposal.status === 'APPROVED' || proposal.status === 'REJECTED') {
      // Idempotente: repetir a mesma decisao devolve o registro feito.
      const contrato = proposal.status === 'APPROVED'
        ? await garantirContrato(supabase, proposal, client, organization)
        : null;
      return NextResponse.json({ ok: true, jaRegistrado: true, proposta: visaoPublica(proposal, client, organization, contrato) });
    }
    if (linkExpirado(proposal)) {
      proposal.status = 'EXPIRED';
      proposal.updated_at = agora;
      await gravarRegistro(supabase, organizationId, 'proposals', proposal);
      return NextResponse.json(
        { ok: false, message: 'Esta proposta venceu. Peça uma nova proposta a quem a enviou.', proposta: visaoPublica(proposal, client, organization) },
        { status: 410 }
      );
    }

    const nome = texto((body as any).nome, 160);
    const documento = texto((body as any).documento, 30);
    const cargo = texto((body as any).cargo, 120);
    const email = texto((body as any).email, 160).toLowerCase();
    const motivo = texto((body as any).motivo, 1000);
    if (nome.length < 3) {
      return NextResponse.json({ ok: false, message: 'Informe seu nome completo.' }, { status: 400 });
    }
    const digitos = documento.replace(/\D/g, '');
    if (documento && digitos.length !== 11 && digitos.length !== 14) {
      return NextResponse.json({ ok: false, message: 'Documento inválido: informe CPF (11 dígitos) ou CNPJ (14 dígitos), ou deixe em branco.' }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ ok: false, message: 'Informe um e-mail válido ou deixe em branco.' }, { status: 400 });
    }
    if (acao === 'accept' && (body as any).aceite !== true) {
      return NextResponse.json({ ok: false, message: 'Confirme o aceite para assinar.' }, { status: 400 });
    }

    const acaoRegistro = acao === 'accept' ? 'APPROVED' as const : 'REJECTED' as const;
    const contentHash = hashDoConteudo(proposal, clienteNome);
    proposal.approval_details = {
      id: `appr-link-${proposal.id}`,
      proposal_id: proposal.id,
      client_user_id: 'link-publico',
      client_name: nome,
      action: acaoRegistro,
      comment: acao === 'reject' ? motivo || undefined : undefined,
      ip_address: ip,
      user_agent: (req.headers.get('user-agent') || '').slice(0, 300),
      created_at: agora,
      signer_document: documento || undefined,
      signer_role: cargo || undefined,
      signer_email: email || undefined,
      content_hash: contentHash,
      signature_hash: hashDaAssinaturaDoAceite({
        contentHash, nome, documento: documento || undefined, email: email || undefined,
        acao: acaoRegistro, dataHora: agora, ip,
      }),
      origin: 'PUBLIC_LINK',
    };
    proposal.status = acaoRegistro;
    proposal.updated_at = agora;
    if (acao === 'accept') {
      proposal.approved_at = agora;
    } else {
      proposal.rejected_at = agora;
      proposal.rejection_reason = motivo || undefined;
    }
    await gravarRegistro(supabase, organizationId, 'proposals', proposal);

    let contrato: Contract | null = null;
    if (acao === 'accept') {
      contrato = await garantirContrato(supabase, proposal, client, organization);
      if (proposal.opportunity_id) {
        const opp = await buscarRegistro(supabase, 'opportunities', organizationId, proposal.opportunity_id);
        if (opp && opp.stage !== 'CLOSED_WON') {
          opp.stage = 'CLOSED_WON';
          opp.probability = 100;
          await gravarRegistro(supabase, organizationId, 'opportunities', opp);
        }
      }
      await notificar(supabase, proposal,
        `Proposta ${proposal.proposal_number} aceita pelo cliente`,
        `${nome} aceitou a proposta ${proposal.title} pelo link. Contrato ${contrato.contract_number} gerado para revisão e assinatura.`);
    } else {
      if (proposal.opportunity_id) {
        const opp = await buscarRegistro(supabase, 'opportunities', organizationId, proposal.opportunity_id);
        if (opp && opp.stage !== 'CLOSED_WON' && opp.stage !== 'CLOSED_LOST') {
          opp.stage = 'CLOSED_LOST';
          await gravarRegistro(supabase, organizationId, 'opportunities', opp);
        }
      }
      await notificar(supabase, proposal,
        `Proposta ${proposal.proposal_number} recusada pelo cliente`,
        `${nome} recusou a proposta ${proposal.title} pelo link.${motivo ? ` Motivo: ${motivo}` : ''}`);
    }

    return NextResponse.json({ ok: true, proposta: visaoPublica(proposal, client, organization, contrato) });
  } catch (err: any) {
    console.error('[proposta] falha:', err?.message || err);
    return NextResponse.json({ ok: false, message: 'Não foi possível concluir agora. Tente novamente.' }, { status: 502 });
  }
}
