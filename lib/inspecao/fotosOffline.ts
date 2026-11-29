/**
 * Fotos da inspecao de campo, com o aparelho sem sinal.
 *
 * O cache do app vai para o localStorage (alguns MB), onde foto nao cabe. A
 * foto vai para o IndexedDB deste aparelho e o registro da inspecao guarda so
 * os metadados, com pendente_envio = true. Quando a conexao volta,
 * enviarFotosPendentes() sobe cada arquivo para o bucket privado
 * prevsafe-evidencias e devolve o caminho, que substitui a marca de pendente.
 *
 * O arquivo so sai do aparelho depois de o envio ser confirmado. Se o
 * aparelho for formatado antes disso, a foto se perde - a tela avisa quantas
 * estao pendentes.
 */

import { sha256Hex } from '@/lib/evidenciasFotograficas';
import { uploadEvidencePhoto } from '@/lib/supabaseSync';

const DB_NOME = 'PrevSafeInspecaoFotos';
const DB_VERSAO = 1;
const LOJA = 'fotos';
const CHAVE_DISPOSITIVO = 'prevsafe_inspecao_dispositivo';

/**
 * Lado maior guardado. 1600 px imprime nitido numa foto de meia pagina A4 e
 * mostra o detalhe ampliado na tela; acima disso so cresce o arquivo.
 */
const LADO_MAXIMO_PX = 1600;

/** Fotos por item: evidencia suficiente sem estourar o armazenamento do celular. */
export const MAX_FOTOS_POR_ITEM = 6;

/** Extensao do arquivo no bucket pelo tipo. */
export function extensaoDoTipo(mime: string): string {
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/png') return 'png';
  return 'jpg';
}

interface FotoGuardada {
  id: string;
  inspecaoId: string;
  blob: Blob;
  mime: string;
  criadaEm: string;
}

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('Este navegador não guarda fotos sem conexão (IndexedDB indisponível).'));
      return;
    }
    const pedido = window.indexedDB.open(DB_NOME, DB_VERSAO);
    pedido.onupgradeneeded = () => {
      const db = pedido.result;
      if (!db.objectStoreNames.contains(LOJA)) {
        const loja = db.createObjectStore(LOJA, { keyPath: 'id' });
        loja.createIndex('por_inspecao', 'inspecaoId', { unique: false });
      }
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function emTransacao<T>(modo: IDBTransactionMode, acao: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(LOJA, modo);
        const pedido = acao(tx.objectStore(LOJA));
        let resultado: T;
        pedido.onsuccess = () => {
          resultado = pedido.result;
        };
        tx.oncomplete = () => {
          db.close();
          resolve(resultado);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || pedido.error);
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error || new Error('Gravação cancelada (armazenamento cheio?).'));
        };
      })
  );
}

/** Identifica o aparelho que guarda a foto pendente, para a tela dizer onde ela esta. */
export function idDoDispositivo(): string {
  if (typeof window === 'undefined') return 'servidor';
  try {
    let id = localStorage.getItem(CHAVE_DISPOSITIVO);
    if (!id) {
      id = `disp-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CHAVE_DISPOSITIVO, id);
    }
    return id;
  } catch {
    return 'desconhecido';
  }
}

/**
 * Reduz a 1600 px e regrava em WebP (qualidade 0,80); onde o navegador nao
 * gera WebP (Safari antigo), em JPEG (0,82). Celulares geram fotos de 4 a
 * 12 MB; assim ficam entre 150 e 400 KB - o WebP sai uns 30% menor que o JPEG
 * de mesma qualidade. O PDF converte qualquer dos dois na emissao.
 */
export async function prepararFoto(arquivo: File | Blob): Promise<Blob> {
  if (typeof document === 'undefined') return arquivo;
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
      el.src = url;
    });
    const largura0 = img.naturalWidth || img.width;
    const altura0 = img.naturalHeight || img.height;
    const escala = Math.min(1, LADO_MAXIMO_PX / Math.max(largura0, altura0));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(largura0 * escala));
    canvas.height = Math.max(1, Math.round(altura0 * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) return arquivo;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const comoBlob = (tipo: string, qualidade: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, qualidade));
    // Navegador sem codificador WebP devolve PNG: confere o tipo e cai para JPEG.
    const webp = await comoBlob('image/webp', 0.8);
    if (webp && webp.type === 'image/webp') return webp;
    const jpeg = await comoBlob('image/jpeg', 0.82);
    return jpeg || arquivo;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function guardarFoto(id: string, inspecaoId: string, blob: Blob): Promise<{ sha256: string }> {
  const registro: FotoGuardada = { id, inspecaoId, blob, mime: blob.type || 'image/jpeg', criadaEm: new Date().toISOString() };
  await emTransacao('readwrite', (loja) => loja.put(registro));
  const sha256 = await sha256Hex(await blob.arrayBuffer());
  return { sha256 };
}

export async function lerFoto(id: string): Promise<Blob | null> {
  try {
    const registro = await emTransacao<FotoGuardada | undefined>('readonly', (loja) => loja.get(id) as IDBRequest<FotoGuardada | undefined>);
    return registro?.blob || null;
  } catch {
    return null;
  }
}

export async function apagarFoto(id: string): Promise<void> {
  try {
    await emTransacao('readwrite', (loja) => loja.delete(id));
  } catch {
    // ja nao existe, ou o navegador nao tem IndexedDB: nada a apagar.
  }
}

export interface FotoPendente {
  inspecaoId: string;
  areaId: string;
  itemId: string;
  fotoId: string;
}

export interface ResultadoDoEnvio {
  inspecaoId: string;
  areaId: string;
  itemId: string;
  fotoId: string;
  storagePath?: string;
  erro?: string;
  /** O arquivo nao esta neste aparelho: foi tirada em outro. */
  emOutroAparelho?: boolean;
}

/**
 * Sobe as fotos pendentes que estao neste aparelho. Nunca lanca: cada foto
 * volta com o caminho no bucket ou com o erro.
 */
export async function enviarFotosPendentes(organizationId: string, pendentes: FotoPendente[]): Promise<ResultadoDoEnvio[]> {
  const resultados: ResultadoDoEnvio[] = [];
  for (const p of pendentes) {
    const blob = await lerFoto(p.fotoId);
    if (!blob) {
      resultados.push({ ...p, emOutroAparelho: true });
      continue;
    }
    const envio = await uploadEvidencePhoto(organizationId, `inspecao-${p.inspecaoId}`, blob, `${p.fotoId}.${extensaoDoTipo(blob.type)}`);
    if (envio.ok && envio.evidence?.path) {
      resultados.push({ ...p, storagePath: envio.evidence.path });
      await apagarFoto(p.fotoId);
    } else {
      resultados.push({ ...p, erro: envio.message || 'Falha no envio.' });
      // Sem conexao: as proximas tambem falhariam.
      if (/conex/i.test(envio.message || '')) break;
    }
  }
  return resultados;
}
