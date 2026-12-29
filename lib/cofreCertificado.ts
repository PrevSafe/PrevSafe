/**
 * Cofre do certificado digital A1 guardado (tela 630).
 *
 * Desenho (decisao do Gean em 29/12/2026: guardar e digitar a senha uma
 * vez por sessao):
 *
 * - O arquivo .pfx/.p12 e cifrado NO NAVEGADOR com AES-GCM-256, chave
 *   derivada da SENHA DO PROPRIO CERTIFICADO via PBKDF2-SHA-256
 *   (600 mil iteracoes, sal aleatorio de 16 bytes, IV aleatorio de 12).
 * - O servidor/banco guarda so o texto cifrado + metadados publicos
 *   (titular, validade, tipo). A senha nunca e guardada, nunca vai ao
 *   servidor, nunca entra em log nem em localStorage.
 * - Desbloquear = digitar a senha uma vez; o certificado decifrado e a
 *   senha vivem SO em memoria deste modulo. Fechar/recarregar a aba,
 *   sair da conta ou a sessao expirar por inatividade bloqueia de novo
 *   (o contexto chama bloquearCofreCertificado nesses pontos).
 * - Senha errada nao abre: o AES-GCM autentica o conteudo e a
 *   decifragem falha antes de qualquer uso.
 *
 * Limite honesto: quem tiver o texto cifrado pode tentar senhas fora do
 * sistema, sem limite de tentativas. A protecao e a forca da senha do
 * certificado + o custo do PBKDF2. Por isso a colecao digitalCertificates
 * so e acessivel ao ADMIN (tela, espelho de gravacao e migration RLS).
 */

export interface CertificadoCifrado {
  /** Base64 do AES-GCM (ciphertext + tag). */
  cipher_text_b64: string;
  salt_b64: string;
  iv_b64: string;
  kdf: 'PBKDF2-SHA-256';
  kdf_iterations: number;
  cipher: 'AES-GCM-256';
}

const ITERACOES = 600_000;

function paraBase64(bytes: Uint8Array): string {
  let bin = '';
  const passo = 0x8000;
  for (let i = 0; i < bytes.length; i += passo) {
    bin += String.fromCharCode(...bytes.subarray(i, i + passo));
  }
  return btoa(bin);
}

function deBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function derivarChave(senha: string, salt: Uint8Array, iteracoes: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(senha),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: iteracoes, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/** Dados associados autenticados: amarra o cifrado ao tenant e ao tipo. */
function aad(organizationId: string, tipo: string): Uint8Array {
  return new TextEncoder().encode(`prevsafe-certificado:${organizationId}:${tipo}`);
}

export async function cifrarCertificado(
  bytes: Uint8Array,
  senha: string,
  organizationId: string,
  tipo: string
): Promise<CertificadoCifrado> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chave = await derivarChave(senha, salt, ITERACOES);
  const cifrado = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: aad(organizationId, tipo) as BufferSource },
    chave,
    bytes as BufferSource
  );
  return {
    cipher_text_b64: paraBase64(new Uint8Array(cifrado)),
    salt_b64: paraBase64(salt),
    iv_b64: paraBase64(iv),
    kdf: 'PBKDF2-SHA-256',
    kdf_iterations: ITERACOES,
    cipher: 'AES-GCM-256',
  };
}

/** Lanca erro se a senha estiver errada ou o conteudo tiver sido alterado. */
export async function decifrarCertificado(
  guardado: CertificadoCifrado,
  senha: string,
  organizationId: string,
  tipo: string
): Promise<Uint8Array> {
  const chave = await derivarChave(senha, deBase64(guardado.salt_b64), guardado.kdf_iterations);
  try {
    const aberto = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: deBase64(guardado.iv_b64) as BufferSource,
        additionalData: aad(organizationId, tipo) as BufferSource,
      },
      chave,
      deBase64(guardado.cipher_text_b64) as BufferSource
    );
    return new Uint8Array(aberto);
  } catch {
    throw new Error('Senha do certificado incorreta: o cofre nao abriu e nada foi assinado.');
  }
}

/* ------------------------------------------------------------------ */
/* Sessao desbloqueada: so memoria, nunca persistida.                  */
/* ------------------------------------------------------------------ */

export type TipoCofre = 'e-CPF' | 'e-CNPJ';

interface CertificadoDesbloqueado {
  bytes: Uint8Array;
  senha: string;
  /** Id do registro guardado que foi aberto (troca/remocao invalida). */
  registroId: string;
}

const desbloqueados = new Map<TipoCofre, CertificadoDesbloqueado>();
const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach((fn) => {
    try { fn(); } catch { /* ouvinte quebrado nao trava o cofre */ }
  });
}

export function assinarMudancasDoCofre(fn: () => void): () => void {
  ouvintes.add(fn);
  return () => { ouvintes.delete(fn); };
}

export function guardarDesbloqueado(tipo: TipoCofre, registroId: string, bytes: Uint8Array, senha: string) {
  const anterior = desbloqueados.get(tipo);
  if (anterior) anterior.bytes.fill(0);
  desbloqueados.set(tipo, { bytes: new Uint8Array(bytes), senha, registroId });
  avisar();
}

/** Copia dos bytes + senha, ou null se bloqueado. Copia: quem usa pode zerar a sua. */
export function certificadoDesbloqueado(
  tipo: TipoCofre,
  registroId?: string
): { bytes: Uint8Array; senha: string } | null {
  const aberto = desbloqueados.get(tipo);
  if (!aberto) return null;
  if (registroId && aberto.registroId !== registroId) return null;
  return { bytes: new Uint8Array(aberto.bytes), senha: aberto.senha };
}

export function cofreDesbloqueado(tipo: TipoCofre, registroId?: string): boolean {
  return certificadoDesbloqueado(tipo, registroId) !== null;
}

/** Bloqueia um tipo ou todos, zerando os bytes em memoria. */
export function bloquearCofreCertificado(tipo?: TipoCofre) {
  if (tipo) {
    const aberto = desbloqueados.get(tipo);
    if (aberto) {
      aberto.bytes.fill(0);
      desbloqueados.delete(tipo);
    }
  } else {
    desbloqueados.forEach((aberto) => aberto.bytes.fill(0));
    desbloqueados.clear();
  }
  avisar();
}
