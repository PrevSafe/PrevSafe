import { getSupabaseClient } from '@/lib/supabase';

/**
 * Seguranca da conta (Fase A das permissoes, 29/12/2026): MFA TOTP real do
 * Supabase Auth, cache local por conta e reautenticacao (step-up) para acao
 * destrutiva.
 *
 * O que isto NAO e:
 * - Nao e imposicao no servidor. Quem confere o codigo e o Supabase Auth
 *   (challenge/verify), mas a trava de "so libera o app depois do codigo" e
 *   do cliente; RLS e rotas admin ainda nao exigem `aal2` no JWT. Um token
 *   AAL1 roubado continua valendo na API ate a Fase B fechar isso no banco.
 * - Depende de MFA TOTP habilitado no painel do Supabase Auth do projeto.
 *   O repositorio nao prova o estado do painel: se estiver desligado, o
 *   enroll falha e a tela diz isso, sem fingir protecao.
 * - O TOTP do Supabase nao tem codigos de recuperacao nativos. Perder o
 *   autenticador sem um segundo fator cadastrado significa recuperar pelo
 *   painel do Supabase (remover o fator) - por isso a tela orienta guardar
 *   o segredo/QR em lugar seguro ou cadastrar um segundo fator.
 */

export interface FatorTotp {
  id: string;
  friendlyName?: string;
  status: string;
  createdAt?: string;
}

const semCliente = { success: false as const, message: 'Serviço de autenticação indisponível no momento.' };

function mensagemMfa(erro: { message?: string } | null, padrao: string): string {
  const msg = erro?.message || '';
  if (/mfa|factor|totp/i.test(msg) && /disabled|not enabled|not allowed/i.test(msg)) {
    return 'O MFA não está habilitado no painel do Supabase Auth deste projeto. Habilite o TOTP em Authentication > MFA e tente de novo.';
  }
  if (/invalid.*code|code.*invalid|expired/i.test(msg)) {
    return 'Código incorreto ou expirado. Confira o relógio do celular e digite o código atual do autenticador.';
  }
  if (/rate limit|too many/i.test(msg)) {
    return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.';
  }
  return padrao;
}

/** Fatores TOTP da conta logada, lidos do Supabase Auth (nunca de cadastro). */
export async function listarFatoresTotp(): Promise<{ success: boolean; fatores: FatorTotp[]; message?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { success: false, fatores: [], message: semCliente.message };
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return { success: false, fatores: [], message: mensagemMfa(error, 'Não foi possível consultar os fatores desta conta.') };
  const fatores = (data?.totp || []).map((f: any) => ({
    id: f.id,
    friendlyName: f.friendly_name,
    status: f.status,
    createdAt: f.created_at,
  }));
  return { success: true, fatores };
}

export const fatorVerificado = (fatores: FatorTotp[]) => fatores.find((f) => f.status === 'verified');

/**
 * A sessao atual precisa do codigo? `precisa` so e verdadeiro com fator
 * TOTP verificado e nivel atual abaixo de AAL2. Sem fator, login segue como
 * sempre foi - ninguem fica trancado fora por nao ter ativado o 2FA.
 *
 * Falha de rede ao conferir: tenta listar os fatores; se tambem falhar,
 * libera (declarado: preferimos nao trancar o dono fora a fingir certeza).
 */
export async function sessaoPrecisaDeCodigo(): Promise<{ precisa: boolean; factorId?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { precisa: false };
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!error && data) {
      if (data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') {
        const { fatores } = await listarFatoresTotp();
        const fator = fatorVerificado(fatores);
        return fator ? { precisa: true, factorId: fator.id } : { precisa: false };
      }
      return { precisa: false };
    }
  } catch {
    /* cai para a listagem abaixo */
  }
  const { success, fatores } = await listarFatoresTotp();
  if (!success) return { precisa: false };
  const fator = fatorVerificado(fatores);
  return fator ? { precisa: true, factorId: fator.id } : { precisa: false };
}

/** Confere um codigo TOTP (challenge + verify). Eleva a sessao para AAL2. */
export async function verificarCodigoTotp(factorId: string, code: string): Promise<{ success: boolean; message?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return semCliente;
  const codigo = code.replace(/\D/g, '');
  if (codigo.length !== 6) return { success: false, message: 'Digite os 6 dígitos do aplicativo autenticador.' };
  const { data: desafio, error: erroDesafio } = await supabase.auth.mfa.challenge({ factorId });
  if (erroDesafio || !desafio?.id) {
    return { success: false, message: mensagemMfa(erroDesafio, 'Não foi possível iniciar a verificação. Tente novamente.') };
  }
  const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: desafio.id, code: codigo });
  if (error) return { success: false, message: mensagemMfa(error, 'Código não aceito. Tente o código atual do autenticador.') };
  return { success: true };
}

/**
 * Comeca o cadastro de um fator: devolve QR (SVG em data URI, gerado pelo
 * Supabase) e o segredo para digitar a mao. Fator nao verificado de uma
 * tentativa abandonada e removido antes, senao o Supabase recusa o novo.
 */
export async function iniciarCadastroTotp(friendlyName: string): Promise<{
  success: boolean;
  factorId?: string;
  qrCode?: string;
  secret?: string;
  message?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return semCliente;
  const { fatores } = await listarFatoresTotp();
  for (const pendente of fatores.filter((f) => f.status !== 'verified')) {
    await supabase.auth.mfa.unenroll({ factorId: pendente.id }).catch(() => undefined);
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName });
  if (error || !data?.id) {
    return { success: false, message: mensagemMfa(error, 'Não foi possível iniciar o cadastro do autenticador.') };
  }
  return { success: true, factorId: data.id, qrCode: data.totp?.qr_code, secret: data.totp?.secret };
}

/** Remove um fator. Para fator verificado o Supabase exige sessao AAL2. */
export async function removerFatorTotp(factorId: string): Promise<{ success: boolean; message?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return semCliente;
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    return {
      success: false,
      message: /aal|assurance/i.test(error.message || '')
        ? 'Para remover o autenticador, confirme primeiro um código válido dele nesta sessão.'
        : mensagemMfa(error, 'Não foi possível remover o autenticador.'),
    };
  }
  return { success: true };
}

/**
 * Step-up para acao destrutiva: com 2FA ativo, exige o codigo do
 * autenticador (e mantem/eleva a sessao para AAL2). Sem 2FA, exige a senha
 * da conta de novo. Nunca pede senha quando ha fator verificado: entrar de
 * novo com senha derrubaria a sessao para AAL1.
 */
export async function verificarStepUp(credencial: string): Promise<{ success: boolean; message?: string; viaCodigo: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ...semCliente, viaCodigo: false };
  const { fatores } = await listarFatoresTotp();
  const fator = fatorVerificado(fatores);
  if (fator) {
    const resultado = await verificarCodigoTotp(fator.id, credencial);
    return { ...resultado, viaCodigo: true };
  }
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;
  if (!email) return { success: false, message: 'Sessão não encontrada. Faça login novamente.', viaCodigo: false };
  if (!credencial) return { success: false, message: 'Digite sua senha para confirmar.', viaCodigo: false };
  const { error } = await supabase.auth.signInWithPassword({ email, password: credencial });
  if (error) return { success: false, message: 'Senha incorreta. A ação foi cancelada.', viaCodigo: false };
  return { success: true, viaCodigo: false };
}

/** A conta tem 2FA ativo? Decide se o step-up pede codigo ou senha. */
export async function contaTemTotpVerificado(): Promise<boolean> {
  const { fatores } = await listarFatoresTotp();
  return Boolean(fatorVerificado(fatores));
}

/* ------------------------------------------------------------------ */
/* Cache local por conta                                               */
/* ------------------------------------------------------------------ */

/**
 * O cache integral era uma chave unica (`prevsafe_sst_v2_database`), sem
 * conta nem organizacao, e sobrevivia ao logout: a conta seguinte abria
 * vendo o dado da anterior. Agora a chave carrega usuario + organizacao,
 * o cache antigo e apagado sem ser lido, e sair limpa tudo.
 */
export const PREFIXO_CACHE = 'prevsafe_sst_v3_database:';
export const CHAVES_CACHE_ANTIGAS = ['prevsafe_sst_v1_database', 'prevsafe_sst_v2_database'];

export const chaveCacheDaConta = (authUserId: string, organizationId: string) =>
  `${PREFIXO_CACHE}${authUserId}:${organizationId}`;

export function apagarCacheAntigo(): void {
  try {
    CHAVES_CACHE_ANTIGAS.forEach((chave) => localStorage.removeItem(chave));
  } catch {
    /* sem acesso ao armazenamento: nada a apagar */
  }
}

/** Apaga todo cache de dados deste navegador (todas as contas). */
export function limparCachesLocais(): void {
  try {
    const chaves: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i);
      if (chave && (chave.startsWith(PREFIXO_CACHE) || CHAVES_CACHE_ANTIGAS.includes(chave))) chaves.push(chave);
    }
    chaves.forEach((chave) => localStorage.removeItem(chave));
  } catch {
    /* idem */
  }
}
