import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabaseUrl } from '@/lib/supabase';
import { ehPapelDeCliente } from '@/lib/acessoPorPapel';

/**
 * Autorizacao das rotas administrativas.
 *
 * Regra central: o papel do usuario NAO pode ser lido de user_metadata. Esse
 * campo e gravavel pelo proprio dono da conta (supabase.auth.updateUser), entao
 * qualquer autenticado poderia se declarar ADMIN. A fonte de verdade e a tabela
 * public.prevsafe_members, que so a service role escreve e cuja RLS deixa o
 * usuario apenas LER as proprias linhas.
 *
 * Schema real (supabase/migrations/20260917000000_prevsafe_records_store.sql):
 *   prevsafe_members(auth_user_id uuid, organization_id text, role text,
 *                    created_at timestamptz, primary key (auth_user_id, organization_id))
 */

export interface AdminAutorizado {
  ok: true;
  /** id do chamador em auth.users, extraido do token (nao do corpo da requisicao). */
  authUserId: string;
  /** Organizacoes em que o chamador e ADMIN. Sempre com ao menos um item. */
  organizationIds: string[];
  /** Cliente service role ja instanciado, para a rota reaproveitar. */
  supabaseAdmin: SupabaseClient;
}

export interface AdminNegado {
  ok: false;
  /** Resposta pronta para a rota devolver sem acrescentar nada. */
  resposta: NextResponse;
}

export type ResultadoAutorizacao = AdminAutorizado | AdminNegado;

/**
 * Type guard explicito: com "strict: false" o TypeScript nao estreita a uniao
 * so pelo campo ok, entao a rota usa esta funcao para separar os dois casos.
 */
export function autorizacaoNegada(
  resultado: ResultadoAutorizacao | ResultadoAutorizacaoEquipe
): resultado is AdminNegado {
  return !resultado.ok;
}

/**
 * Papeis que a rota aceita gravar em prevsafe_members. A mesma lista da
 * restricao prevsafe_members_papel_conhecido (migracao 20261005120000).
 */
export const PAPEIS_DO_VINCULO = [
  'ADMIN', 'GESTOR', 'COMERCIAL', 'TÉCNICO', 'FINANCEIRO', 'SAUDE', 'CLIENTE_ADMIN', 'CLIENTE_USER',
] as const;

function negar(message: string, status: number): AdminNegado {
  return { ok: false, resposta: NextResponse.json({ success: false, message }, { status }) };
}

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O banco compara auth_user_id como uuid: texto livre derruba a consulta. */
export function ehUuid(valor: string): boolean {
  return REGEX_UUID.test(valor.trim());
}

interface ChamadorAutenticado {
  authUserId: string;
  supabaseAdmin: SupabaseClient;
  vinculos: Array<{ organization_id: string; role: string }>;
}

/**
 * Valida o token Bearer e le os vinculos do chamador em prevsafe_members.
 * Falha fechada em qualquer etapa: sem token, sessao invalida ou vinculo
 * ilegivel, a rota nao executa.
 */
type ResultadoAutenticacao = { ok: true; chamador: ChamadorAutenticado } | AdminNegado;

/** Type guard explicito, pelo mesmo motivo de autorizacaoNegada (strict: false). */
function chamadorNegado(resultado: ResultadoAutenticacao): resultado is AdminNegado {
  return !resultado.ok;
}

async function autenticarChamador(req: NextRequest): Promise<ResultadoAutenticacao> {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!serviceRoleKey || !anonKey) {
    return negar('Supabase não está configurado no servidor.', 500);
  }

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return negar('Não autenticado.', 401);
  }

  const supabaseAuth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: userError } = await supabaseAuth.auth.getUser(token);
  if (userError || !userData?.user) {
    return negar('Sessão inválida ou expirada.', 401);
  }

  const authUserId = userData.user.id;
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

  // Consulta com a service role: o vinculo precisa ser lido da tabela mesmo
  // quando a RLS do proprio usuario esconderia a linha.
  const { data: vinculos, error: vinculoError } = await supabaseAdmin
    .from('prevsafe_members')
    .select('organization_id, role')
    .eq('auth_user_id', authUserId);

  if (vinculoError) {
    // Falha fechada: sem conseguir ler o vinculo nao da para afirmar o papel.
    return negar('Não foi possível verificar suas permissões agora. Tente novamente.', 503);
  }

  return {
    ok: true,
    chamador: {
      authUserId,
      supabaseAdmin,
      vinculos: (vinculos || []).map(v => ({
        organization_id: String(v.organization_id),
        role: String(v.role || '').trim().toUpperCase(),
      })),
    },
  };
}

/**
 * Valida o token Bearer e exige que o chamador seja ADMIN em prevsafe_members.
 * Devolve as organizacoes em que ele e ADMIN — a rota decide o que fazer com elas.
 */
export async function exigirAdminDaOrganizacao(req: NextRequest): Promise<ResultadoAutorizacao> {
  const resultado = await autenticarChamador(req);
  if (chamadorNegado(resultado)) return resultado;
  const { authUserId, supabaseAdmin, vinculos } = resultado.chamador;

  const organizationIds = vinculos
    .filter(v => v.role === 'ADMIN')
    .map(v => v.organization_id)
    .filter(id => id.length > 0);

  if (organizationIds.length === 0) {
    return negar(
      'Apenas administradores podem executar esta ação. Sua conta não está registrada como ADMIN em nenhuma organização.',
      403
    );
  }

  return { ok: true, authUserId, organizationIds, supabaseAdmin };
}

export interface EquipeAutorizada {
  ok: true;
  authUserId: string;
  /** Organizacoes em que o chamador e membro da equipe (papel nao-cliente). */
  organizationIds: string[];
  /** Papeis de equipe do chamador, sem repeticao. */
  papeis: string[];
  supabaseAdmin: SupabaseClient;
}

export type ResultadoAutorizacaoEquipe = EquipeAutorizada | AdminNegado;

/**
 * Exige sessao valida e papel de EQUIPE (conhecido e nao-cliente) em
 * prevsafe_members. E a trava das rotas que consomem recurso pago ou geram
 * texto tecnico -- /api/gemini era publica: qualquer um na internet fazia
 * POST, consumia a chave do modelo e recebia um parecer-modelo.
 *
 * Papel desconhecido nao conta como equipe aqui (diferente da RLS de
 * leitura, que o trata como equipe sem saude): quem gasta a chave precisa
 * de um papel que o sistema reconhece.
 */
export async function exigirMembroDaEquipe(req: NextRequest): Promise<ResultadoAutorizacaoEquipe> {
  const resultado = await autenticarChamador(req);
  if (chamadorNegado(resultado)) return resultado;
  const { authUserId, supabaseAdmin, vinculos } = resultado.chamador;

  const daEquipe = vinculos.filter(
    v => (PAPEIS_DO_VINCULO as readonly string[]).includes(v.role) && !ehPapelDeCliente(v.role)
  );

  if (daEquipe.length === 0) {
    return negar('Esta ação é restrita à equipe da consultoria.', 403);
  }

  return {
    ok: true,
    authUserId,
    organizationIds: [...new Set(daEquipe.map(v => v.organization_id).filter(id => id.length > 0))],
    papeis: [...new Set(daEquipe.map(v => v.role))],
    supabaseAdmin,
  };
}

/**
 * Reduz as organizacoes do admin a uma unica, para acoes que precisam escolher
 * onde gravar. Com mais de uma o sistema nao tem como adivinhar qual — declara
 * a ambiguidade em vez de escolher a primeira.
 */
export function organizacaoUnica(auth: AdminAutorizado): { organizationId: string } | { erro: NextResponse } {
  if (auth.organizationIds.length > 1) {
    return {
      erro: NextResponse.json(
        {
          success: false,
          message:
            'Sua conta é administradora em mais de uma organização e o sistema não tem como saber em qual esta ação deve ser aplicada. Peça para deixar o vínculo ADMIN em apenas uma organização.',
          organizations: auth.organizationIds,
        },
        { status: 409 }
      ),
    };
  }
  return { organizationId: auth.organizationIds[0] };
}

export type ConferenciaDoVinculo =
  | { ok: true; role: string; clientId: string | null }
  | { ok: false; resposta: NextResponse };

/**
 * Confere papel e cliente antes de gravar o vinculo.
 *
 * O client_id de prevsafe_members e o que a RLS usa para isolar a conta de
 * cliente: ele so e gravado aqui, com a service role, e so com um cliente
 * vivo da propria organizacao. Conta de cliente sem cliente nao e criada (o
 * banco tambem recusa); membro da equipe nao leva cliente.
 */
export async function conferirPapelECliente(
  supabaseAdmin: SupabaseClient,
  organizationId: string,
  role: unknown,
  clientId: unknown
): Promise<ConferenciaDoVinculo> {
  const papel = String(role || '').trim().toUpperCase();
  if (!(PAPEIS_DO_VINCULO as readonly string[]).includes(papel)) {
    return negar('Perfil de acesso inválido.', 400);
  }

  if (!ehPapelDeCliente(papel)) return { ok: true, role: papel, clientId: null };

  const cliente = String(clientId || '').trim();
  if (!cliente) {
    return negar('Conta de cliente precisa da empresa cliente vinculada: é ela que limita o que a conta vê.', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('prevsafe_records')
    .select('record_id')
    .eq('organization_id', organizationId)
    .eq('collection', 'clients')
    .eq('record_id', cliente)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) {
    // Falha fechada: sem confirmar o cliente, o vinculo nao e gravado.
    return negar('Não foi possível confirmar a empresa cliente agora. Tente novamente.', 503);
  }
  if (!data) {
    return negar('Empresa cliente não encontrada nesta organização.', 400);
  }
  return { ok: true, role: papel, clientId: cliente };
}

/** Type guard da conferencia, pelo mesmo motivo de autorizacaoNegada. */
export function conferenciaRecusada(c: ConferenciaDoVinculo): c is { ok: false; resposta: NextResponse } {
  return !c.ok;
}
